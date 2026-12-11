/* ============================================================
   EDUCORE — Application shell (global: App)
   Auth guard, role-aware navigation, hash router, modals,
   notifications, theme and language switching.
   ============================================================ */
(function (global) {
  "use strict";

  var U = global.U;
  var DB = global.DB;
  var Auth = global.Auth;
  var I18n = global.I18n;
  var UI = global.UI;

  var THEME_KEY = "educore.theme";

  var NAV = [
    {
      label: "nav.sectionMain",
      items: [{ view: "dashboard", label: "nav.dashboard", icon: "fa-gauge-high" }]
    },
    {
      label: "nav.sectionManage",
      items: [
        { view: "students", label: "nav.students", icon: "fa-user-graduate" },
        { view: "teachers", label: "nav.teachers", icon: "fa-chalkboard-user" },
        { view: "groups", label: "nav.groups", icon: "fa-layer-group" },
        { view: "attendance", label: "nav.attendance", icon: "fa-calendar-check" },
        { view: "grades", label: "nav.grades", icon: "fa-star" },
        { view: "payments", label: "nav.payments", icon: "fa-wallet" },
        { view: "homework", label: "nav.homework", icon: "fa-book-open" },
        { view: "schedule", label: "nav.schedule", icon: "fa-calendar-days" }
      ]
    },
    {
      label: "nav.sectionAnalytics",
      items: [{ view: "reports", label: "nav.reports", icon: "fa-chart-line" }]
    },
    {
      label: "nav.sectionSystem",
      items: [{ view: "settings", label: "nav.settings", icon: "fa-gear" }]
    }
  ];

  var App = {
    state: { view: "dashboard", role: null, query: {}, user: null, session: null }
  };

  /* -------------------- Tiny helpers -------------------- */
  function t(key, fallback) { return I18n.t(key, fallback); }
  var esc = U.esc;

  App.t = t;
  App.esc = esc;
  App.money = U.money;
  App.shortMoney = U.shortMoney;
  App.date = U.formatDate;
  App.today = U.todayISO;

  function sum(list, getter) { return U.sum(list, getter); }

  App.badge = function (kind, value) {
    var meta = DB.statusMeta(kind, value);
    return '<span class="badge ' + meta.cls + '">' + esc(meta.label) + "</span>";
  };

  App.avatar = function (name, cls) { return U.avatar(name, cls); };

  App.person = function (name, sub, avatarCls) {
    return (
      '<div class="person">' +
        U.avatar(name, avatarCls) +
        '<div style="min-width:0">' +
          '<div class="person-name truncate">' + esc(name || "—") + "</div>" +
          (sub ? '<div class="person-sub truncate">' + esc(sub) + "</div>" : "") +
        "</div>" +
      "</div>"
    );
  };

  App.empty = function (text, hint) {
    return (
      '<div class="empty-state">' +
        '<i class="fa-regular fa-folder-open" aria-hidden="true"></i>' +
        "<p>" + esc(text || t("common.noData")) + "</p>" +
        "<small>" + esc(hint || t("common.noDataHint")) + "</small>" +
      "</div>"
    );
  };

  App.statCard = function (o) {
    return (
      '<div class="card stat-card ' + (o.tone ? "tone-" + o.tone : "") + '">' +
        '<div class="stat-top">' +
          "<div>" +
            '<div class="stat-label">' + esc(o.label) + "</div>" +
            '<div class="stat-value">' + o.value + "</div>" +
          "</div>" +
          '<div class="stat-icon"><i class="fa-solid ' + o.icon + '" aria-hidden="true"></i></div>' +
        "</div>" +
        (o.meta ? '<div class="stat-meta">' + o.meta + "</div>" : "") +
      "</div>"
    );
  };

  App.field = function (label, control, opts) {
    opts = opts || {};
    return (
      '<div class="field' + (opts.span2 ? " span-2" : "") + '">' +
        "<label" + (opts.inputId ? ' for="' + opts.inputId + '"' : "") + ">" +
          esc(label) + (opts.required ? '<span class="req">*</span>' : "") +
        "</label>" +
        control +
        (opts.hint ? '<div class="field-hint">' + esc(opts.hint) + "</div>" : "") +
        '<div class="field-error" data-error-for="' + esc(opts.name || "") + '"></div>' +
      "</div>"
    );
  };

  App.options = function (list, selected, valueKey, labelKey) {
    return list.map(function (item) {
      var value = String(item[valueKey]);
      var label = esc(item[labelKey]);
      return '<option value="' + esc(value) + '"' + (String(selected) === value ? " selected" : "") + ">" + label + "</option>";
    }).join("");
  };

  App.fieldError = function (modalEl, name, message) {
    var box = modalEl.querySelector('[data-error-for="' + name + '"]');
    if (!box) return;
    if (message) { box.textContent = message; box.classList.add("show"); }
    else { box.textContent = ""; box.classList.remove("show"); }
  };

  App.clearErrors = function (modalEl) {
    Array.prototype.forEach.call(modalEl.querySelectorAll(".field-error"), function (el) {
      el.classList.remove("show");
      el.textContent = "";
    });
    Array.prototype.forEach.call(modalEl.querySelectorAll(".invalid"), function (el) {
      el.classList.remove("invalid");
    });
  };

  /* -------------------- Router -------------------- */
  function parseHash() {
    var raw = String(location.hash || "").replace(/^#\/?/, "");
    var parts = raw.split("?");
    var query = {};
    if (parts[1]) {
      parts[1].split("&").forEach(function (pair) {
        if (!pair) return;
        var kv = pair.split("=");
        query[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || "1");
      });
    }
    return { name: parts[0] || "dashboard", query: query };
  }

  function setHeading(titleKey, subKey) {
    var h1 = document.getElementById("pageTitle");
    var p = document.getElementById("pageSub");
    if (h1) h1.textContent = t(titleKey);
    if (p) p.textContent = subKey ? t(subKey) : "";
    document.title = "EDUCORE — " + t(titleKey);
  }

  function renderNav() {
    var host = document.getElementById("navScroll");
    if (!host) return;
    var role = App.state.role;
    var ungraded = DB.data().submissions.filter(function (s) { return s.status !== "graded"; }).length;
    var debtors = DB.debtors().length;
    var html = "";

    NAV.forEach(function (section) {
      var items = section.items.filter(function (item) { return Auth.can(role, item.view); });
      if (!items.length) return;
      html += '<div class="nav-group"><div class="nav-label">' + esc(t(section.label)) + "</div>";
      items.forEach(function (item) {
        var badge = "";
        if (item.view === "payments" && debtors) badge = '<span class="nav-badge">' + debtors + "</span>";
        if (item.view === "homework" && ungraded) badge = '<span class="nav-badge">' + ungraded + "</span>";
        var active = App.state.view === item.view ? " active" : "";
        html +=
          '<a class="nav-item' + active + '" href="#/' + item.view + '" data-view="' + item.view + '" data-tip="' + esc(t(item.label)) + '">' +
            '<i class="fa-solid ' + item.icon + '" aria-hidden="true"></i>' +
            "<span>" + esc(t(item.label)) + "</span>" +
            badge +
          "</a>";
      });
      html += "</div>";
    });

    host.innerHTML = html;
  }

  function renderPending(host) {
    setHeading("app.pendingTitle", "");
    host.className = "content view-enter";
    host.innerHTML =
      '<div class="card" style="max-width:620px;margin:8vh auto 0">' +
        '<div class="card-body" style="text-align:center;padding:44px 28px">' +
          '<div class="confirm-icon info" style="margin:0 auto 16px;width:56px;height:56px;font-size:1.4rem">' +
            '<i class="fa-solid fa-user-shield" aria-hidden="true"></i>' +
          "</div>" +
          "<h3>" + esc(t("app.pendingTitle")) + "</h3>" +
          '<p class="text-muted text-sm mt-8">' + esc(t("app.pendingText")) + "</p>" +
          '<div class="row" style="justify-content:center;margin-top:20px">' +
            '<span class="chip"><i class="fa-solid fa-user" aria-hidden="true"></i>' + esc(DB.roleLabel(App.state.role)) + "</span>" +
            '<button class="btn btn-danger" type="button" id="pendingLogout"><i class="fa-solid fa-right-from-bracket"></i>' + esc(t("common.logout")) + "</button>" +
          "</div>" +
        "</div>" +
      "</div>";
    var out = host.querySelector("#pendingLogout");
    if (out) out.addEventListener("click", logout);
  }

  function renderDenied(host) {
    setHeading("app.denied", "");
    host.className = "content view-enter";
    host.innerHTML =
      '<div class="card" style="max-width:560px;margin:8vh auto 0">' +
        '<div class="card-body" style="text-align:center;padding:40px 26px">' +
          '<div class="confirm-icon" style="margin:0 auto 16px"><i class="fa-solid fa-lock" aria-hidden="true"></i></div>' +
          "<h3>" + esc(t("app.denied")) + "</h3>" +
          '<p class="text-muted text-sm mt-8">' + esc(t("app.deniedText")) + "</p>" +
          '<div class="row" style="justify-content:center;margin-top:20px">' +
            '<a class="btn btn-primary" href="#/dashboard">' + esc(t("app.backToDash")) + "</a>" +
          "</div>" +
        "</div>" +
      "</div>";
  }

  function render() {
    var route = parseHash();
    var name = route.name;
    var view = global.Views[name];
    if (!view) {
      name = "dashboard";
      view = global.Views.dashboard;
    }
    App.state.query = route.query;
    App.state.view = name;

    var host = document.getElementById("view");
    if (!host) return;

    if (App.state.role !== "admin") {
      renderPending(host);
      var navHost = document.getElementById("navScroll");
      if (navHost) navHost.innerHTML = "";
      closeMobileNav();
      return;
    }

    if (!Auth.can(App.state.role, name)) {
      renderDenied(host);
      renderNav();
      closeMobileNav();
      return;
    }

    host.className = "content";
    host.innerHTML = "";
    try {
      view.render(host);
    } catch (err) {
      console.error("EDUCORE view error:", err);
      host.innerHTML = '<div class="card"><div class="card-body">' + App.empty(t("common.error")) + "</div></div>";
    }
    host.classList.add("view-enter");

    setHeading(view.title, view.sub);
    renderNav();
    renderNotifications();
    fillUser();

    if (route.query.add && typeof view.onAdd === "function") view.onAdd();
    closeMobileNav();
  }

  App.render = render;
  App.refresh = render;
  App.go = function (view) {
    if (("#/" + view) === String(location.hash)) render();
    else location.hash = "#/" + view;
  };

  /* -------------------- Modals -------------------- */
  function closeModal() {
    var host = document.getElementById("modalHost");
    if (host) host.innerHTML = "";
  }

  function modal(opts) {
    var host = document.getElementById("modalHost");
    var layer = document.createElement("div");
    layer.className = "modal-layer";
    layer.setAttribute("role", "dialog");
    layer.setAttribute("aria-modal", "true");

    var head = "";
    if (opts.icon) {
      head += '<div class="confirm-icon ' + (opts.iconTone || "") + '"><i class="fa-solid ' + opts.icon + '" aria-hidden="true"></i></div>';
    }
    head +=
      '<div style="min-width:0">' +
        "<h3>" + esc(opts.title || "") + "</h3>" +
        (opts.sub ? "<p>" + esc(opts.sub) + "</p>" : "") +
      "</div>";

    layer.innerHTML =
      '<div class="modal ' + (opts.size || "") + '">' +
        '<div class="modal-head">' + head +
          '<button class="icon-btn modal-close" type="button" data-modal-close aria-label="' + esc(t("common.close")) + '" title="' + esc(t("common.close")) + '">' +
            '<i class="fa-solid fa-xmark" aria-hidden="true"></i>' +
          "</button>" +
        "</div>" +
        '<div class="modal-body">' + (opts.body || "") + "</div>" +
        (opts.foot ? '<div class="modal-foot">' + opts.foot + "</div>" : "") +
      "</div>";

    host.innerHTML = "";
    host.appendChild(layer);

    layer.addEventListener("click", function (e) { if (e.target === layer) closeModal(); });
    Array.prototype.forEach.call(layer.querySelectorAll("[data-modal-close]"), function (btn) {
      btn.addEventListener("click", closeModal);
    });
    if (typeof opts.onMount === "function") opts.onMount(layer);
    var focusable = layer.querySelector(".modal-body input, .modal-body select, .modal-body textarea");
    if (focusable) setTimeout(function () { focusable.focus(); }, 40);
    return layer;
  }

  function confirm(opts) {
    var layer = modal({
      title: opts.title,
      sub: opts.sub,
      size: "modal-sm",
      icon: opts.icon || "fa-triangle-exclamation",
      iconTone: opts.tone || "",
      body: '<p class="confirm-text">' + esc(opts.text || t("common.irreversible")) + "</p>",
      foot:
        '<button class="btn" type="button" data-modal-close>' + esc(t("common.cancel")) + "</button>" +
        '<button class="btn ' + (opts.danger === false ? "btn-primary" : "btn-danger") + '" type="button" id="confirmYes">' +
          esc(opts.confirmLabel || t("common.confirm")) +
        "</button>"
    });
    var yes = layer.querySelector("#confirmYes");
    if (yes) {
      yes.addEventListener("click", function () {
        closeModal();
        if (typeof opts.onConfirm === "function") opts.onConfirm();
      });
    }
    return layer;
  }

  App.modal = modal;
  App.closeModal = closeModal;
  App.confirm = confirm;

  /* -------------------- Form helpers -------------------- */
  App.value = function (root, name) {
    var el = root.querySelector('[name="' + name + '"]');
    return el ? String(el.value || "").trim() : "";
  };

  App.rawValue = function (root, name) {
    var el = root.querySelector('[name="' + name + '"]');
    return el ? el.value : "";
  };

  App.checked = function (root, name) {
    var el = root.querySelector('[name="' + name + '"]');
    return !!(el && el.checked);
  };

  App.isEmail = function (value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ""));
  };

  App.toast = function (key, type) {
    return UI.toast(typeof key === "string" ? t(key) : key, type || "success");
  };

  App.exportCsv = function (filename, columns, rows) {
    U.download(filename, U.csv(columns, rows), "text/csv;charset=utf-8");
  };

  App.scoreClass = function (score, max) {
    var pct = max ? (score / max) * 100 : score;
    if (pct >= 85) return "badge-green";
    if (pct >= 70) return "badge-blue";
    if (pct >= 60) return "badge-amber";
    return "badge-red";
  };

  /* -------------------- Topbar -------------------- */
  function syncTheme() {
    var theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", theme);
  }

  function toggleTheme() {
    var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  }

  function syncLang() {
    var lang = I18n.getLang();
    var code = document.getElementById("langCodeApp");
    if (code) code.textContent = lang.toUpperCase();
    document.documentElement.lang = lang;
  }

  function fillUser() {
    var user = App.state.user || {};
    var name = user.name || App.state.session && App.state.session.name || "—";
    var role = DB.roleLabel(App.state.role);
    ["miniAvatar", "chipAvatar"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.textContent = U.initials(name);
        el.className = "avatar" + (id === "chipAvatar" ? " sm" : "") + " " + U.avatarClass(name);
      }
    });
    [["miniName", name], ["chipName", name], ["miniRole", role], ["chipRole", role]].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) el.textContent = pair[1];
    });
  }

  function renderNotifications() {
    var list = document.getElementById("notifList");
    var dot = document.getElementById("notifDot");
    if (!list) return;

    var items = [];
    var overdue = DB.payments().filter(function (p) { return p.status === "overdue"; });
    if (overdue.length) {
      items.push({
        icon: "fa-triangle-exclamation",
        tone: "amber",
        title: t("payments.overdueTotal") + " — " + overdue.length,
        sub: U.money(sum(overdue, function (p) { return p.amount; })),
        view: "payments"
      });
    }
    var pending = DB.submissions().filter(function (s) { return s.status !== "graded"; });
    if (pending.length) {
      items.push({
        icon: "fa-book-open",
        tone: "purple",
        title: t("dash.pendingSubmissions") + " — " + pending.length,
        sub: t("homework.review"),
        view: "homework"
      });
    }
    var lessons = DB.todayLessons();
    if (lessons.length) {
      items.push({
        icon: "fa-calendar-day",
        tone: "green",
        title: t("dash.todaySchedule") + " — " + lessons.length,
        sub: lessons[0].name + " · " + lessons[0].startTime,
        view: "schedule"
      });
    }
    var debtors = DB.debtors();
    if (debtors.length) {
      items.push({
        icon: "fa-user-clock",
        tone: "",
        title: t("payments.debtors") + " — " + debtors.length,
        sub: U.money(sum(debtors, function (d) { return d.amount; })),
        view: "payments"
      });
    }

    if (dot) dot.hidden = items.length === 0;
    list.innerHTML = items.length
      ? items.map(function (item) {
          return (
            '<button class="dd-item" type="button" data-notif-view="' + item.view + '">' +
              '<span class="dd-icon activity-icon ' + item.tone + '"><i class="fa-solid ' + item.icon + '" aria-hidden="true"></i></span>' +
              '<span style="min-width:0"><span class="dd-title" style="display:block">' + esc(item.title) + "</span>" +
              '<span class="dd-sub" style="display:block">' + esc(item.sub) + "</span></span>" +
            "</button>"
          );
        }).join("")
      : '<div class="dd-empty">' + esc(t("common.noNotifications")) + "</div>";

    Array.prototype.forEach.call(list.querySelectorAll("[data-notif-view]"), function (btn) {
      btn.addEventListener("click", function () {
        App.go(btn.getAttribute("data-notif-view"));
        togglePanel("notifPanel", false);
      });
    });
  }

  function togglePanel(id, force) {
    var panel = document.getElementById(id);
    if (!panel) return;
    var open = typeof force === "boolean" ? force : panel.classList.contains("hidden");
    panel.classList.toggle("hidden", !open);
    if (id === "notifPanel") {
      var btn = document.getElementById("notifBtn");
      if (btn) btn.setAttribute("aria-expanded", String(open));
    }
    if (id === "userPanel") {
      var ubtn = document.getElementById("userBtn");
      if (ubtn) ubtn.setAttribute("aria-expanded", String(open));
    }
  }

  function closePanels() {
    togglePanel("notifPanel", false);
    togglePanel("userPanel", false);
  }

  function closeMobileNav() {
    var app = document.getElementById("app");
    if (app) app.classList.remove("is-mobile-open");
  }

  function logout() {
    Auth.logout();
  }

  function bindShell() {
    var menuBtn = document.getElementById("menuBtn");
    var overlay = document.getElementById("sidebarOverlay");
    var app = document.getElementById("app");

    if (menuBtn) {
      menuBtn.addEventListener("click", function () {
        if (window.innerWidth <= 1024) app.classList.toggle("is-mobile-open");
        else app.classList.toggle("is-collapsed");
      });
    }
    if (overlay) overlay.addEventListener("click", closeMobileNav);

    var notifBtn = document.getElementById("notifBtn");
    if (notifBtn) {
      notifBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        togglePanel("userPanel", false);
        togglePanel("notifPanel");
      });
    }

    var userBtn = document.getElementById("userBtn");
    if (userBtn) {
      userBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        togglePanel("notifPanel", false);
        togglePanel("userPanel");
      });
    }

    Array.prototype.forEach.call(document.querySelectorAll("[data-nav]"), function (btn) {
      btn.addEventListener("click", function () {
        App.go(btn.getAttribute("data-nav"));
        closePanels();
      });
    });

    ["logoutBtn", "miniLogout"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", logout);
    });

    var themeBtn = document.getElementById("themeToggleApp");
    if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

    var langBtn = document.getElementById("langBtnApp");
    if (langBtn) {
      langBtn.addEventListener("click", function () {
        I18n.setLang(I18n.getLang() === "uz" ? "ru" : "uz");
      });
    }

    document.addEventListener("click", function (e) {
      var nd = document.getElementById("notifDropdown");
      var ud = document.getElementById("userDropdown");
      if (nd && !nd.contains(e.target)) togglePanel("notifPanel", false);
      if (ud && !ud.contains(e.target)) togglePanel("userPanel", false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var host = document.getElementById("modalHost");
      if (host && host.innerHTML) { closeModal(); return; }
      closePanels();
      closeMobileNav();
    });

    document.addEventListener("educore:lang", function () { syncLang(); });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1024) closeMobileNav();
    });
  }

  /* SPA navigation must not reload the page */
  document.addEventListener("click", function (e) {
    var link = e.target.closest ? e.target.closest('a[href^="#/"]') : null;
    if (!link) return;
    e.preventDefault();
    var hash = link.getAttribute("href");
    if (hash === String(location.hash)) render();
    else location.hash = hash;
  });

  /* -------------------- Boot -------------------- */
  function boot() {
    var session = Auth.session();
    if (!session || !session.role) {
      location.replace("index.html");
      return;
    }
    App.state.session = session;
    App.state.role = session.role;
    App.state.user = Auth.record() || { name: session.name, email: session.email, role: session.role };

    syncTheme();
    bindShell();
    fillUser();

    window.addEventListener("hashchange", render);

    function start() {
      I18n.apply(document);
      syncLang();
      render();
    }

    I18n.load().then(start).catch(start);

    I18n.onChange(function () {
      syncLang();
      fillUser();
      render();
    });
  }

  global.App = App;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
