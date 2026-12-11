/* ============================================================
   EDUCORE — Students management view (full CRUD)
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

  var ui = { q: "", group: "", status: "", page: 1, per: 10 };

  function filtered() {
    var q = ui.q.toLowerCase();
    return DB.students()
      .filter(function (s) {
        if (ui.group && s.groupId !== ui.group) return false;
        if (ui.status && s.status !== ui.status) return false;
        if (!q) return true;
        return (s.name + " " + s.email + " " + s.phone).toLowerCase().indexOf(q) !== -1;
      })
      .sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
  }

  function avatarCell(student) {
    return (
      '<div class="student-cell">' +
        U.avatar(student.name, "sm") +
        '<div class="txt" style="min-width:0">' +
          '<div class="cell-strong truncate">' + esc(student.name) + "</div>" +
          '<div class="list-sub truncate">' + esc(student.email || "—") + "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function progressCell(rate) {
    var tone = rate >= 85 ? "green" : rate >= 70 ? "" : "amber";
    return (
      '<div class="progress-row" style="min-width:120px">' +
        '<div class="progress"><div class="progress-bar ' + tone + '" style="width:' + rate + '%"></div></div>' +
        '<span class="progress-val">' + rate + "%</span>" +
      "</div>"
    );
  }

  function render(root) {
    var rows = filtered();
    var total = rows.length;
    var pages = Math.max(1, Math.ceil(total / ui.per));
    if (ui.page > pages) ui.page = pages;
    var start = (ui.page - 1) * ui.per;
    var pageRows = rows.slice(start, start + ui.per);
    var groups = DB.groups();

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("students.title")) + "</h2><p>" + esc(t("students.sub")) + "</p></div>" +
        '<div class="page-actions">' +
          '<button class="btn" type="button" id="exportStudents"><i class="fa-solid fa-file-csv"></i>' + esc(t("common.export")) + "</button>" +
          '<button class="btn btn-primary" type="button" id="addStudent"><i class="fa-solid fa-user-plus"></i>' + esc(t("students.add")) + "</button>" +
        "</div>" +
      "</div>" +

      '<div class="card">' +
        '<div class="table-toolbar">' +
          '<div class="search-box"><i class="fa-solid fa-magnifying-glass"></i>' +
            '<input type="search" id="studentSearch" placeholder="' + esc(t("common.searchPlaceholder")) + '" value="' + esc(ui.q) + '"></div>' +
          '<select class="select" id="studentGroupFilter" style="width:auto;min-width:180px">' +
            '<option value="">' + esc(t("common.allGroups")) + "</option>" +
            App.options(groups, ui.group, "id", "name") +
          "</select>" +
          '<select class="select" id="studentStatusFilter" style="width:auto;min-width:150px">' +
            '<option value="">' + esc(t("common.allStatuses")) + "</option>" +
            '<option value="active"' + (ui.status === "active" ? " selected" : "") + ">" + esc(t("status.active")) + "</option>" +
            '<option value="inactive"' + (ui.status === "inactive" ? " selected" : "") + ">" + esc(t("status.inactive")) + "</option>" +
            '<option value="paused"' + (ui.status === "paused" ? " selected" : "") + ">" + esc(t("status.paused")) + "</option>" +
          "</select>" +
          '<div class="spacer"></div>' +
          '<span class="chip"><i class="fa-solid fa-users"></i>' + total + "</span>" +
        "</div>" +

        (pageRows.length
          ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
              "<th>" + esc(t("common.student")) + "</th>" +
              "<th>" + esc(t("students.group")) + "</th>" +
              "<th>" + esc(t("students.parent")) + "</th>" +
              "<th>" + esc(t("students.attendance")) + "</th>" +
              "<th>" + esc(t("common.average")) + "</th>" +
              "<th>" + esc(t("common.status")) + "</th>" +
              '<th style="text-align:right">' + esc(t("common.actions")) + "</th>" +
            "</tr></thead><tbody>" +
            pageRows.map(function (s) {
              var att = DB.attendanceSummary(s.id);
              var avg = DB.studentAverage(s.id);
              return (
                "<tr>" +
                  "<td>" + avatarCell(s) + "</td>" +
                  '<td><span class="badge badge-blue plain">' + esc(DB.groupName(s.groupId)) + "</span></td>" +
                  '<td><span class="text-sm">' + esc(DB.parentName(s.parentId)) + "</span></td>" +
                  "<td>" + progressCell(att.rate) + "</td>" +
                  '<td><span class="badge ' + App.scoreClass(avg, 100) + '">' + avg + "</span></td>" +
                  "<td>" + App.badge("record", s.status) + "</td>" +
                  '<td><div class="cell-actions">' +
                    '<button class="btn-icon" type="button" data-view="' + s.id + '" title="' + esc(t("common.view")) + '"><i class="fa-regular fa-eye"></i></button>' +
                    '<button class="btn-icon" type="button" data-edit="' + s.id + '" title="' + esc(t("common.edit")) + '"><i class="fa-solid fa-pen"></i></button>' +
                    '<button class="btn-icon danger" type="button" data-del="' + s.id + '" title="' + esc(t("common.delete")) + '"><i class="fa-solid fa-trash"></i></button>' +
                  "</div></td>" +
                "</tr>"
              );
            }).join("") +
            "</tbody></table></div>"
          : App.empty(t("common.noData"))) +

        '<div class="table-foot">' +
          '<span class="info">' + (total ? (start + 1) + "–" + Math.min(start + ui.per, total) + " " + esc(t("common.of")) + " " + total : "0") + "</span>" +
          '<div class="pagination">' +
            '<button type="button" data-page="prev"' + (ui.page === 1 ? " disabled" : "") + '><i class="fa-solid fa-chevron-left"></i></button>' +
            pageList(pages) +
            '<button type="button" data-page="next"' + (ui.page === pages ? " disabled" : "") + '><i class="fa-solid fa-chevron-right"></i></button>' +
          "</div>" +
        "</div>" +
      "</div>";

    bind(root);
  }

  function pageList(pages) {
    var out = "";
    for (var i = 1; i <= pages; i++) {
      out += '<button type="button" data-page="' + i + '" class="' + (i === ui.page ? "active" : "") + '">' + i + "</button>";
    }
    return out;
  }

  function bind(root) {
    var search = root.querySelector("#studentSearch");
    if (search) {
      search.addEventListener("input", U.debounce(function () {
        ui.q = search.value;
        ui.page = 1;
        App.refresh();
      }, 220));
    }
    var gf = root.querySelector("#studentGroupFilter");
    if (gf) gf.addEventListener("change", function () { ui.group = gf.value; ui.page = 1; App.refresh(); });
    var sf = root.querySelector("#studentStatusFilter");
    if (sf) sf.addEventListener("change", function () { ui.status = sf.value; ui.page = 1; App.refresh(); });

    var add = root.querySelector("#addStudent");
    if (add) add.addEventListener("click", function () { openForm(); });

    var exp = root.querySelector("#exportStudents");
    if (exp) {
      exp.addEventListener("click", function () {
        App.exportCsv("educore-students.csv",
          [
            { label: t("common.name"), value: function (s) { return s.name; } },
            { label: t("students.group"), value: function (s) { return DB.groupName(s.groupId); } },
            { label: t("students.parent"), value: function (s) { return DB.parentName(s.parentId); } },
            { label: t("common.phone"), value: function (s) { return s.phone; } },
            { label: t("common.email"), value: function (s) { return s.email; } },
            { label: t("students.attendance"), value: function (s) { return DB.attendanceSummary(s.id).rate + "%"; } },
            { label: t("common.average"), value: function (s) { return DB.studentAverage(s.id); } }
          ],
          filtered()
        );
        App.toast("common.saved", "success");
      });
    }

    Array.prototype.forEach.call(root.querySelectorAll("[data-page]"), function (btn) {
      btn.addEventListener("click", function () {
        var p = btn.getAttribute("data-page");
        var pages = Math.max(1, Math.ceil(filtered().length / ui.per));
        if (p === "prev") ui.page = Math.max(1, ui.page - 1);
        else if (p === "next") ui.page = Math.min(pages, ui.page + 1);
        else ui.page = Number(p) || 1;
        App.refresh();
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-view]"), function (btn) {
      btn.addEventListener("click", function () { openDetail(btn.getAttribute("data-view")); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-edit]"), function (btn) {
      btn.addEventListener("click", function () { openForm(btn.getAttribute("data-edit")); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-del]"), function (btn) {
      btn.addEventListener("click", function () { askDelete(btn.getAttribute("data-del")); });
    });
  }

  /* -------------------- Detail -------------------- */
  function openDetail(id) {
    var s = DB.findStudent(id);
    if (!s) return;
    var att = DB.attendanceSummary(id);
    var grades = DB.studentGrades(id).slice(0, 5);
    var payments = DB.paymentsFor(id);
    var unpaid = DB.unpaidBalance(id);
    var rank = DB.studentsRanking(s.groupId).find(function (r) { return r.student.id === id; });

    App.modal({
      title: s.name,
      sub: s.email,
      size: "modal-lg",
      icon: "fa-user-graduate",
      iconTone: "info",
      body:
        '<div class="detail-grid">' +
          detailItem(t("students.group"), DB.groupName(s.groupId)) +
          detailItem(t("students.parent"), DB.parentName(s.parentId)) +
          detailItem(t("common.phone"), s.phone) +
          detailItem(t("common.birthDate"), U.formatDate(s.birthDate)) +
          detailItem(t("common.gender"), s.gender === "female" ? t("common.female") : t("common.male")) +
          detailItem(t("common.status"), DB.statusMeta("record", s.status).label) +
          detailItem(t("students.createdAt"), U.formatDate(s.joinedAt)) +
          detailItem(t("grades.rankInGroup"), rank ? "#" + rank.rank : "—") +
        "</div>" +

        '<div class="detail-section">' +
          "<h4>" + esc(t("students.attendance")) + "</h4>" +
          '<div class="mini-stats">' +
            miniStat(t("attendance.rate"), att.rate + "%") +
            miniStat(t("status.present"), att.present) +
            miniStat(t("status.late"), att.late) +
            miniStat(t("status.absent"), att.absent) +
            miniStat(t("common.average"), DB.studentAverage(id)) +
            miniStat(t("payments.debtAmount"), U.shortMoney(unpaid)) +
          "</div>" +
        "</div>" +

        '<div class="detail-section">' +
          "<h4>" + esc(t("grades.latest")) + "</h4>" +
          (grades.length
            ? '<div class="list">' + grades.map(function (g) {
                return (
                  '<div class="list-item" style="padding-left:0;padding-right:0">' +
                    '<div class="grow"><div class="list-title">' + esc(g.comment || DB.statusMeta("gradeType", g.type).label) + "</div>" +
                    '<div class="list-sub">' + esc(DB.groupName(g.groupId)) + " · " + esc(U.formatDate(g.date)) + "</div></div>" +
                    '<span class="badge ' + App.scoreClass(g.score, g.maxScore) + '">' + g.score + "</span>" +
                  "</div>"
                );
              }).join("") + "</div>"
            : '<p class="text-sm text-muted">' + esc(t("grades.noGrades")) + "</p>") +
        "</div>" +

        '<div class="detail-section">' +
          "<h4>" + esc(t("payments.historyTitle")) + "</h4>" +
          (payments.length
            ? '<div class="list">' + payments.slice(0, 4).map(function (p) {
                return (
                  '<div class="list-item" style="padding-left:0;padding-right:0">' +
                    '<div class="grow"><div class="list-title">' + esc(U.monthLabel(p.month)) + "</div>" +
                    '<div class="list-sub">' + esc(p.status === "paid" ? U.formatDate(p.paidDate) : U.formatDate(p.dueDate)) + "</div></div>" +
                    '<span class="list-meta">' + U.money(p.amount) + "</span>" +
                    App.badge("payment", p.status) +
                  "</div>"
                );
              }).join("") + "</div>"
            : '<p class="text-sm text-muted">' + esc(t("payments.noPayments")) + "</p>") +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.close")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="detailEdit"><i class="fa-solid fa-pen"></i>' + esc(t("common.edit")) + "</button>",
      onMount: function (layer) {
        var edit = layer.querySelector("#detailEdit");
        if (edit) edit.addEventListener("click", function () { App.closeModal(); openForm(id); });
      }
    });
  }

  function detailItem(label, value) {
    return '<div class="detail-item"><div class="k">' + esc(label) + '</div><div class="v">' + esc(value || "—") + "</div></div>";
  }

  function miniStat(label, value) {
    return '<div class="mini-stat"><div class="k">' + esc(label) + '</div><div class="v">' + esc(value) + "</div></div>";
  }

  /* -------------------- Create / edit -------------------- */
  function openForm(id) {
    var student = id ? DB.findStudent(id) : null;
    var groups = DB.groups();
    var parents = DB.parents();
    var isEdit = !!student;

    if (!groups.length) {
      App.toast("attendance.noGroup", "warning");
      return;
    }

    var initialGroup = student ? student.groupId : (ui.group || groups[0].id);

    var layer = App.modal({
      title: isEdit ? t("students.edit") : t("students.add"),
      sub: t("students.sub"),
      icon: "fa-user-graduate",
      iconTone: "info",
      body:
        '<div class="form-grid">' +
          App.field(t("common.name") + " (ism)", '<input class="input" name="firstName" type="text" value="' + esc(student ? student.firstName : "") + '" autocomplete="off">', { required: true, name: "firstName" }) +
          App.field(t("common.name") + " (familiya)", '<input class="input" name="lastName" type="text" value="' + esc(student ? student.lastName : "") + '" autocomplete="off">', { required: true, name: "lastName" }) +
          App.field(t("common.email"), '<input class="input" name="email" type="email" value="' + esc(student ? student.email : "") + '" autocomplete="off">', { name: "email", hint: t("students.emailHint") }) +
          App.field(t("common.phone"), '<input class="input" name="phone" type="text" value="' + esc(student ? student.phone : "") + '" autocomplete="off">', { name: "phone" }) +
          App.field(t("students.group"), '<select class="select" name="groupId">' + App.options(groups, initialGroup, "id", "name") + "</select>", { required: true, name: "groupId" }) +
          App.field(t("students.parent"), '<select class="select" name="parentId"><option value="">' + esc(t("common.select")) + "</option>" + App.options(parents, student ? student.parentId : "", "id", "name") + "</select>", { name: "parentId" }) +
          App.field(t("common.birthDate"), '<input class="input" name="birthDate" type="date" value="' + esc(student ? String(student.birthDate || "").slice(0, 10) : "") + '">', { name: "birthDate" }) +
          App.field(t("common.gender"), '<select class="select" name="gender">' +
            '<option value="male"' + (student && student.gender === "male" ? " selected" : "") + ">" + esc(t("common.male")) + "</option>" +
            '<option value="female"' + (student && student.gender === "female" ? " selected" : "") + ">" + esc(t("common.female")) + "</option>" +
          "</select>", { name: "gender" }) +
          App.field(t("common.status"), '<select class="select" name="status">' +
            '<option value="active"' + (!student || student.status === "active" ? " selected" : "") + ">" + esc(t("status.active")) + "</option>" +
            '<option value="inactive"' + (student && student.status === "inactive" ? " selected" : "") + ">" + esc(t("status.inactive")) + "</option>" +
            '<option value="paused"' + (student && student.status === "paused" ? " selected" : "") + ">" + esc(t("status.paused")) + "</option>" +
          "</select>", { name: "status" }) +
          App.field(t("common.address"), '<input class="input" name="address" type="text" value="' + esc(student ? student.address : "") + '">', { name: "address", span2: true }) +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.cancel")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="saveStudent"><i class="fa-solid fa-check"></i>' + esc(t("common.save")) + "</button>",
      onMount: function (modalEl) {
        var btn = modalEl.querySelector("#saveStudent");
        btn.addEventListener("click", function () { save(modalEl, id); });
        modalEl.addEventListener("keydown", function (e) {
          if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") save(modalEl, id);
        });
      }
    });
    return layer;
  }

  function save(layer, id) {
    App.clearErrors(layer);
    var first = App.value(layer, "firstName");
    var last = App.value(layer, "lastName");
    var email = App.value(layer, "email");
    var groupId = App.value(layer, "groupId");

    var ok = true;
    if (!first) { App.fieldError(layer, "firstName", t("common.required")); ok = false; }
    if (!last) { App.fieldError(layer, "lastName", t("common.required")); ok = false; }
    if (!groupId) { App.fieldError(layer, "groupId", t("students.badGroup")); ok = false; }
    if (email && !App.isEmail(email)) { App.fieldError(layer, "email", t("common.invalidEmail")); ok = false; }
    if (!ok) return;

    var payload = {
      firstName: first,
      lastName: last,
      name: (first + " " + last).trim(),
      email: email,
      phone: App.value(layer, "phone"),
      groupId: groupId,
      parentId: App.value(layer, "parentId") || null,
      birthDate: App.value(layer, "birthDate"),
      gender: App.value(layer, "gender") || "male",
      status: App.value(layer, "status") || "active",
      address: App.value(layer, "address")
    };

    if (id) {
      Store.update("students", id, payload);
      App.toast("students.updated", "success");
    } else {
      payload.joinedAt = U.todayISO();
      Store.insert("students", payload);
      App.toast("students.created", "success");
    }
    Store.commit("students");
    App.closeModal();
    App.refresh();
  }

  function askDelete(id) {
    var s = DB.findStudent(id);
    if (!s) return;
    App.confirm({
      title: t("students.deleteTitle"),
      text: t("students.deleteMsg"),
      confirmLabel: t("common.delete"),
      onConfirm: function () {
        Store.remove("students", id);
        Store.removeWhere("attendance", function (a) { return a.studentId === id; });
        Store.removeWhere("grades", function (g) { return g.studentId === id; });
        Store.removeWhere("payments", function (p) { return p.studentId === id; });
        Store.removeWhere("submissions", function (sub) { return sub.studentId === id; });
        Store.commit("students");
        App.toast("common.deleted", "success");
        App.refresh();
      }
    });
  }

  global.Views = global.Views || {};
  global.Views.students = {
    title: "students.title",
    sub: "students.sub",
    render: render,
    onAdd: function () { openForm(); }
  };
})(window);
