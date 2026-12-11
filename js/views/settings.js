/* ============================================================
   EDUCORE — Settings view (center info, prefs, security, data)
   ============================================================ */
(function (global) {
  "use strict";

  var U = global.U;
  var DB = global.DB;
  var Store = global.Store;
  var I18n = global.I18n;
  var App = global.App;

  function t(key, fallback) { return I18n.t(key, fallback); }
  var esc = U.esc;

  function settings() { return Store.get().settings; }

  function render(root) {
    var s = settings();
    var admin = s.admin || {};
    var theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    var lang = I18n.getLang();

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("settings.title")) + "</h2><p>" + esc(t("settings.sub")) + "</p></div>" +
      "</div>" +

      '<div class="grid grid-2 mb-16">' +
        '<div class="card">' +
          '<div class="card-head"><div><h3>' + esc(t("settings.centerTitle")) + "</h3><p>" + esc(t("settings.centerSub")) + "</p></div></div>" +
          '<div class="card-body">' +
            '<div class="form-grid">' +
              App.field(t("settings.centerName"), '<input class="input" name="centerName" type="text" value="' + esc(s.centerName) + '">', { span2: true, name: "centerName" }) +
              App.field(t("settings.academicYear"), '<input class="input" name="academicYear" type="text" value="' + esc(s.academicYear) + '">', { name: "academicYear" }) +
              App.field(t("common.phone"), '<input class="input" name="phone" type="text" value="' + esc(s.phone) + '">', { name: "phone" }) +
              App.field(t("common.email"), '<input class="input" name="email" type="email" value="' + esc(s.email) + '">', { name: "email" }) +
              App.field(t("common.address"), '<input class="input" name="address" type="text" value="' + esc(s.address) + '">', { name: "address" }) +
            "</div>" +
            '<div class="row mt-16" style="justify-content:flex-end">' +
              '<button class="btn btn-primary" type="button" id="saveCenter"><i class="fa-solid fa-check"></i>' + esc(t("common.save")) + "</button>" +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="card">' +
          '<div class="card-head"><div><h3>' + esc(t("settings.prefsTitle")) + "</h3><p>" + esc(t("settings.prefsSub")) + "</p></div></div>" +
          '<div class="card-body">' +
            '<div class="field mb-16">' +
              "<label>" + esc(t("common.theme")) + "</label>" +
              '<div class="segmented" id="themeSeg">' +
                '<button type="button" data-theme-pick="dark" class="' + (theme === "dark" ? "active" : "") + '">' +
                  '<i class="fa-solid fa-moon"></i> ' + esc(t("settings.themeDark")) + "</button>" +
                '<button type="button" data-theme-pick="light" class="' + (theme === "light" ? "active" : "") + '">' +
                  '<i class="fa-solid fa-sun"></i> ' + esc(t("settings.themeLight")) + "</button>" +
              "</div>" +
            "</div>" +
            '<div class="field mb-16">' +
              "<label>" + esc(t("common.language")) + "</label>" +
              '<div class="segmented" id="langSeg">' +
                '<button type="button" data-lang-pick="uz" class="' + (lang === "uz" ? "active" : "") + '">O\'zbekcha</button>' +
                '<button type="button" data-lang-pick="ru" class="' + (lang === "ru" ? "active" : "") + '">Русский</button>' +
              "</div>" +
              '<div class="field-hint">' + esc(t("settings.languageHint")) + "</div>" +
            "</div>" +
            '<div class="list">' +
              toggleRow("notifyPayments", t("settings.notifPayments"), !!s.notifyPayments) +
              toggleRow("notifyHomework", t("settings.notifHomework"), !!s.notifyHomework) +
              toggleRow("weeklyReport", t("settings.weeklyReport"), !!s.weeklyReport) +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="grid grid-2">' +
        '<div class="card">' +
          '<div class="card-head"><div><h3>' + esc(t("settings.securityTitle")) + "</h3><p>" + esc(t("settings.securitySub")) + "</p></div></div>" +
          '<div class="card-body">' +
            '<div class="form-grid">' +
              App.field(t("settings.adminName"), '<input class="input" name="adminName" type="text" value="' + esc(admin.name) + '">', { name: "adminName" }) +
              App.field(t("settings.adminEmail"), '<input class="input" name="adminEmail" type="email" value="' + esc(admin.email) + '">', { name: "adminEmail" }) +
              App.field(t("settings.currentPassword"), '<input class="input" name="currentPassword" type="password" autocomplete="off">', { name: "currentPassword", span2: true }) +
              App.field(t("settings.newPassword"), '<input class="input" name="newPassword" type="password" autocomplete="new-password">', { name: "newPassword" }) +
              App.field(t("settings.confirmPassword"), '<input class="input" name="confirmPassword" type="password" autocomplete="new-password">', { name: "confirmPassword" }) +
            "</div>" +
            '<div class="row mt-16" style="justify-content:space-between">' +
              '<span class="field-hint">' + esc(t("settings.passwordShort")) + "</span>" +
              '<button class="btn" type="button" id="saveSecurity"><i class="fa-solid fa-user-shield"></i>' + esc(t("common.save")) + "</button>" +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="card">' +
          '<div class="card-head"><div><h3>' + esc(t("settings.dataTitle")) + "</h3><p>" + esc(t("settings.dataSub")) + "</p></div></div>" +
          '<div class="card-body">' +
            '<div class="list">' + "</div>" +
            '<div class="row" style="justify-content:space-between;margin-bottom:14px">' +
              "<div><div class=\"list-title\">" + esc(t("settings.backup")) + "</div>" +
              '<div class="list-sub">' + esc(t("settings.dataSub")) + "</div></div>" +
              '<button class="btn" type="button" id="backupBtn"><i class="fa-solid fa-download"></i>' + esc(t("common.download")) + "</button>" +
            "</div>" +
            '<div class="row" style="justify-content:space-between">' +
              "<div><div class=\"list-title\">" + esc(t("settings.reset")) + "</div>" +
              '<div class="list-sub">' + esc(t("settings.resetHint")) + "</div></div>" +
              '<button class="btn btn-danger" type="button" id="resetBtn"><i class="fa-solid fa-rotate-left"></i>' + esc(t("common.reset")) + "</button>" +
            "</div>" +
            '<div class="divider"></div>' +
            '<div class="list">' +
              '<div class="list-item" style="padding-left:0;padding-right:0"><span class="text-sm text-muted">' + esc(t("dash.statStudents")) + '</span><span class="list-meta" style="margin-left:auto">' + DB.students().length + "</span></div>" +
              '<div class="list-item" style="padding-left:0;padding-right:0"><span class="text-sm text-muted">' + esc(t("groups.title")) + '</span><span class="list-meta" style="margin-left:auto">' + DB.groups().length + "</span></div>" +
              '<div class="list-item" style="padding-left:0;padding-right:0"><span class="text-sm text-muted">' + esc(t("attendance.title")) + '</span><span class="list-meta" style="margin-left:auto">' + DB.attendance().length + "</span></div>" +
              '<div class="list-item" style="padding-left:0;padding-right:0"><span class="text-sm text-muted">' + esc(t("payments.title")) + '</span><span class="list-meta" style="margin-left:auto">' + DB.payments().length + "</span></div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    bind(root);
  }

  function toggleRow(name, label, checked) {
    return (
      '<div class="list-item" style="padding-left:0;padding-right:0">' +
        '<span class="text-sm text-soft" style="flex:1">' + esc(label) + "</span>" +
        '<label class="checkbox-row"><input type="checkbox" data-pref="' + name + '"' + (checked ? " checked" : "") + "></label>" +
      "</div>"
    );
  }

  function bind(root) {
    var saveCenter = root.querySelector("#saveCenter");
    if (saveCenter) {
      saveCenter.addEventListener("click", function () {
        var s = settings();
        s.centerName = App.value(root, "centerName") || s.centerName;
        s.academicYear = App.value(root, "academicYear");
        s.phone = App.value(root, "phone");
        s.email = App.value(root, "email");
        s.address = App.value(root, "address");
        Store.commit("settings");
        App.toast("settings.saved", "success");
        App.refresh();
      });
    }

    Array.prototype.forEach.call(root.querySelectorAll("[data-theme-pick]"), function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-theme-pick");
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("educore.theme", next); } catch (e) {}
        Array.prototype.forEach.call(root.querySelectorAll("[data-theme-pick]"), function (b) {
          b.classList.toggle("active", b === btn);
        });
      });
    });

    Array.prototype.forEach.call(root.querySelectorAll("[data-lang-pick]"), function (btn) {
      btn.addEventListener("click", function () {
        I18n.setLang(btn.getAttribute("data-lang-pick"));
      });
    });

    Array.prototype.forEach.call(root.querySelectorAll("[data-pref]"), function (input) {
      input.addEventListener("change", function () {
        var s = settings();
        s[input.getAttribute("data-pref")] = input.checked;
        Store.commit("settings");
        App.toast("settings.saved", "success");
      });
    });

    var saveSecurity = root.querySelector("#saveSecurity");
    if (saveSecurity) {
      saveSecurity.addEventListener("click", function () {
        var s = settings();
        var name = App.value(root, "adminName");
        var email = App.value(root, "adminEmail");
        var current = App.rawValue(root, "currentPassword");
        var next = App.rawValue(root, "newPassword");
        var confirm = App.rawValue(root, "confirmPassword");

        if (!name) { App.toast("common.required", "error"); return; }
        if (email && !App.isEmail(email)) { App.toast("common.invalidEmail", "error"); return; }

        if (next || current || confirm) {
          if (String((s.admin || {}).password) !== String(current)) { App.toast("settings.wrongPassword", "error"); return; }
          if (String(next).length < 6) { App.toast("settings.passwordShort", "error"); return; }
          if (next !== confirm) { App.toast("settings.passwordMismatch", "error"); return; }
          s.admin.password = next;
        }

        s.admin.name = name;
        s.admin.email = email;
        Store.commit("settings");

        App.state.user = global.Auth.record();
        App.toast("settings.saved", "success");
        App.refresh();
      });
    }

    var backup = root.querySelector("#backupBtn");
    if (backup) {
      backup.addEventListener("click", function () {
        U.download("educore-backup-" + U.todayISO() + ".json", JSON.stringify(Store.get(), null, 2), "application/json");
        App.toast("settings.backupDone", "success");
      });
    }

    var reset = root.querySelector("#resetBtn");
    if (reset) {
      reset.addEventListener("click", function () {
        App.confirm({
          title: t("settings.resetTitle"),
          text: t("settings.resetMsg"),
          confirmLabel: t("settings.reset"),
          onConfirm: function () {
            Store.reset();
            App.state.user = global.Auth.record();
            App.toast("settings.resetDone", "success");
            App.refresh();
          }
        });
      });
    }
  }

  global.Views = global.Views || {};
  global.Views.settings = {
    title: "settings.title",
    sub: "settings.sub",
    render: render
  };
})(window);
