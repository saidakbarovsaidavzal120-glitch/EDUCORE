/* ============================================================
   EDUCORE — Attendance view (mark sheet + history, persisted)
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

  var ui = { groupId: null, date: U.todayISO(), historyStatus: "", historyMonth: "" };

  function groups() { return DB.groups(); }

  function ensureGroup() {
    var list = groups();
    if (!ui.groupId && list.length) ui.groupId = list[0].id;
    return ui.groupId;
  }

  function findMark(studentId) {
    return Store.get().attendance.find(function (a) {
      return a.studentId === studentId && a.date === ui.date && a.groupId === ui.groupId;
    });
  }

  function summaryFor(students) {
    var counts = { present: 0, late: 0, absent: 0, marked: 0 };
    students.forEach(function (s) {
      var mark = findMark(s.id);
      if (!mark) return;
      counts[mark.status] = (counts[mark.status] || 0) + 1;
      counts.marked++;
    });
    counts.total = students.length;
    counts.rate = students.length ? Math.round(((counts.present + counts.late) / students.length) * 100) : 0;
    return counts;
  }

  function render(root) {
    var list = groups();
    ensureGroup();
    var group = ui.groupId ? DB.findGroup(ui.groupId) : null;
    var students = group ? DB.groupStudents(ui.groupId) : [];
    var summary = summaryFor(students);
    var months = monthOptions();

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("attendance.title")) + "</h2><p>" + esc(t("attendance.sub")) + "</p></div>" +
        '<div class="page-actions">' +
          '<button class="btn" type="button" id="attExport"><i class="fa-solid fa-file-csv"></i>' + esc(t("common.export")) + "</button>" +
        "</div>" +
      "</div>" +

      (list.length
        ? '<div class="card mb-16"><div class="card-body" style="padding:16px 22px">' +
            '<div class="row" style="gap:12px">' +
              '<div class="field" style="min-width:220px;flex:1">' +
                '<label for="attGroup">' + esc(t("attendance.groupLabel")) + "</label>" +
                '<select class="select" id="attGroup">' + App.options(list, ui.groupId, "id", "name") + "</select>" +
              "</div>" +
              '<div class="field" style="min-width:170px">' +
                '<label for="attDate">' + esc(t("attendance.dateLabel")) + "</label>" +
                '<input class="input" id="attDate" type="date" value="' + esc(ui.date) + '">' +
              "</div>" +
              '<div class="field" style="flex:1;min-width:220px">' +
                "<label>" + esc(t("attendance.markAllPresent")) + "</label>" +
                '<button class="btn btn-success" type="button" id="attAllPresent"><i class="fa-solid fa-check-double"></i>' + esc(t("attendance.markAllPresent")) + "</button>" +
              "</div>" +
            "</div>" +
            '<p class="field-hint mt-8">' + esc(t("attendance.markHint")) + "</p>" +
          "</div></div>"
        : '<div class="card mb-16"><div class="card-body">' + App.empty(t("attendance.noGroup")) + "</div></div>") +

      (group
        ? '<div class="grid grid-side mb-16">' +
            '<div class="card">' +
              '<div class="card-head">' +
                "<div><h3>" + esc(t("attendance.sheetTitle")) + "</h3><p>" + esc(group.name) + " · " + esc(U.formatDate(ui.date, "long")) + "</p></div>" +
                '<span class="badge badge-blue plain">' + students.length + " " + esc(t("dash.studentsShort")) + "</span>" +
              "</div>" +
              '<div class="card-body flush">' +
                (students.length
                  ? '<div class="table-wrap"><table class="data-table" style="min-width:520px"><thead><tr>' +
                      "<th>" + esc(t("common.student")) + "</th>" +
                      "<th>" + esc(t("common.status")) + "</th>" +
                      "<th style=\"text-align:right\">" + esc(t("attendance.rate")) + "</th>" +
                    "</tr></thead><tbody>" +
                    students.map(function (s) {
                      var mark = findMark(s.id);
                      var status = mark ? mark.status : "";
                      var rate = DB.attendanceSummary(s.id).rate;
                      return (
                        "<tr>" +
                          '<td><div class="student-cell">' + U.avatar(s.name, "sm") +
                            '<div class="txt"><div class="cell-strong truncate">' + esc(s.name) + "</div>" +
                            '<div class="list-sub">' + esc(s.phone) + "</div></div></div></td>" +
                          '<td><div class="status-pick" data-for="' + s.id + '">' +
                            pickBtn("present", status) + pickBtn("late", status) + pickBtn("absent", status) +
                          "</div></td>" +
                          '<td style="text-align:right"><span class="badge ' + (rate >= 85 ? "badge-green" : rate >= 70 ? "badge-amber" : "badge-red") + '">' + rate + "%</span></td>" +
                        "</tr>"
                      );
                    }).join("") +
                    "</tbody></table></div>"
                  : '<div class="card-body">' + App.empty(t("groups.emptyStudents")) + "</div>") +
              "</div>" +
            "</div>" +

            '<div class="card" style="align-self:start">' +
              '<div class="card-head"><h3>' + esc(t("attendance.summary")) + "</h3></div>" +
              '<div class="card-body">' +
                '<div class="mini-stats" style="grid-template-columns:1fr 1fr">' +
                  mini(t("attendance.presentCount"), summary.present, "text-success") +
                  mini(t("attendance.lateCount"), summary.late, "text-warning") +
                  mini(t("attendance.absentCount"), summary.absent, "text-danger") +
                  mini(t("attendance.totalCount"), summary.total, "") +
                "</div>" +
                '<div class="progress-row mt-16">' +
                  '<div class="progress"><div class="progress-bar green" style="width:' + summary.rate + '%"></div></div>' +
                  '<span class="progress-val">' + summary.rate + "%</span>" +
                "</div>" +
                '<p class="field-hint mt-8">' + esc(t("attendance.rate")) + "</p>" +
              "</div>" +
            "</div>" +
          "</div>"
        : "") +

      '<div class="card">' +
        '<div class="card-head">' +
          "<h3>" + esc(t("attendance.historyTitle")) + "</h3>" +
          '<div class="row" style="gap:8px">' +
            '<select class="select" id="attHistMonth" style="width:auto;min-width:150px">' +
              '<option value="">' + esc(t("common.allMonths")) + "</option>" +
              months.map(function (m) {
                return '<option value="' + m + '"' + (ui.historyMonth === m ? " selected" : "") + ">" + esc(U.monthLabel(m)) + "</option>";
              }).join("") +
            "</select>" +
            '<select class="select" id="attHistStatus" style="width:auto;min-width:150px">' +
              '<option value="">' + esc(t("common.allStatuses")) + "</option>" +
              option("present", t("status.present")) + option("late", t("status.late")) + option("absent", t("status.absent")) +
            "</select>" +
          "</div>" +
        "</div>" +
        '<div class="card-body flush" id="attHistory">' + historyHtml() + "</div>" +
      "</div>";

    bind(root);
  }

  function option(value, label) {
    return '<option value="' + value + '"' + (ui.historyStatus === value ? " selected" : "") + ">" + esc(label) + "</option>";
  }

  function pickBtn(status, current) {
    return '<button type="button" data-status="' + status + '" class="' + (current === status ? "on" : "") + '">' +
      esc(t("status." + status)) + "</button>";
  }

  function mini(label, value, cls) {
    return '<div class="mini-stat"><div class="k">' + esc(label) + '</div><div class="v ' + cls + '">' + value + "</div></div>";
  }

  function monthOptions() {
    var seen = {};
    Store.get().attendance.forEach(function (a) {
      if (a.groupId === ui.groupId && a.date) seen[String(a.date).slice(0, 7)] = true;
    });
    return Object.keys(seen).sort().reverse();
  }

  function historyRows() {
    return DB.attendance()
      .filter(function (a) {
        if (ui.groupId && a.groupId !== ui.groupId) return false;
        if (ui.historyMonth && String(a.date).slice(0, 7) !== ui.historyMonth) return false;
        if (ui.historyStatus && a.status !== ui.historyStatus) return false;
        return true;
      })
      .sort(function (a, b) {
        if (a.date === b.date) return String(a.studentId).localeCompare(String(b.studentId));
        return a.date < b.date ? 1 : -1;
      });
  }

  function historyHtml() {
    var rows = historyRows().slice(0, 60);
    if (!rows.length) return '<div class="card-body">' + App.empty(t("common.noData")) + "</div>";
    return (
      '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        "<th>" + esc(t("common.date")) + "</th>" +
        "<th>" + esc(t("common.student")) + "</th>" +
        "<th>" + esc(t("attendance.groupLabel")) + "</th>" +
        "<th>" + esc(t("common.status")) + "</th>" +
        "<th>" + esc(t("common.teacher")) + "</th>" +
      "</tr></thead><tbody>" +
      rows.map(function (a) {
        return (
          "<tr>" +
            '<td class="nowrap">' + esc(U.formatDate(a.date)) + "</td>" +
            '<td><div class="cell-strong truncate">' + esc(DB.studentName(a.studentId)) + "</div></td>" +
            '<td class="text-sm">' + esc(DB.groupName(a.groupId)) + "</td>" +
            "<td>" + App.badge("attendance", a.status) + "</td>" +
            '<td class="text-sm">' + esc(DB.teacherName(a.markedBy)) + "</td>" +
          "</tr>"
        );
      }).join("") +
      "</tbody></table></div>" +
      '<div class="table-foot"><span class="info">' + rows.length + " / " + historyRows().length + "</span></div>"
    );
  }

  function bind(root) {
    var gs = root.querySelector("#attGroup");
    if (gs) gs.addEventListener("change", function () { ui.groupId = gs.value; ui.historyMonth = ""; App.refresh(); });

    var date = root.querySelector("#attDate");
    if (date) date.addEventListener("change", function () { ui.date = date.value || U.todayISO(); App.refresh(); });

    var all = root.querySelector("#attAllPresent");
    if (all) {
      all.addEventListener("click", function () {
        DB.groupStudents(ui.groupId).forEach(function (s) { persist(s, "present"); });
        App.refresh();
        App.toast("attendance.changesSaved", "success");
      });
    }

    Array.prototype.forEach.call(root.querySelectorAll(".status-pick button"), function (btn) {
      btn.addEventListener("click", function () {
        var holder = btn.parentNode;
        var studentId = holder.getAttribute("data-for");
        var student = DB.findStudent(studentId);
        if (!student) return;
        persist(student, btn.getAttribute("data-status"));
        Array.prototype.forEach.call(holder.querySelectorAll("button"), function (b) {
          b.classList.toggle("on", b === btn);
        });
        updateSummary(root);
      });
    });

    var hm = root.querySelector("#attHistMonth");
    if (hm) hm.addEventListener("change", function () {
      ui.historyMonth = hm.value;
      var box = root.querySelector("#attHistory");
      if (box) box.innerHTML = historyHtml();
      bindHistory();
    });
    var hs = root.querySelector("#attHistStatus");
    if (hs) hs.addEventListener("change", function () {
      ui.historyStatus = hs.value;
      var box = root.querySelector("#attHistory");
      if (box) box.innerHTML = historyHtml();
      bindHistory();
    });

    var exp = root.querySelector("#attExport");
    if (exp) {
      exp.addEventListener("click", function () {
        var rows = historyRows();
        if (!rows.length) { App.toast("common.noData", "info"); return; }
        App.exportCsv("educore-attendance.csv",
          [
            { label: t("common.date"), value: function (a) { return a.date; } },
            { label: t("common.student"), value: function (a) { return DB.studentName(a.studentId); } },
            { label: t("attendance.groupLabel"), value: function (a) { return DB.groupName(a.groupId); } },
            { label: t("common.status"), value: function (a) { return DB.statusMeta("attendance", a.status).label; } },
            { label: t("common.teacher"), value: function (a) { return DB.teacherName(a.markedBy); } }
          ],
          rows);
        App.toast("attendance.exportDone", "success");
      });
    }

    bindHistory();
  }

  function bindHistory() {
    var btn = document.querySelector("#attExport");
    if (btn) btn.disabled = false;
  }

  function updateSummary(root) {
    var students = DB.groupStudents(ui.groupId);
    var summary = summaryFor(students);
    var vals = root.querySelectorAll(".mini-stat .v");
    if (vals.length >= 4) {
      vals[0].textContent = summary.present;
      vals[1].textContent = summary.late;
      vals[2].textContent = summary.absent;
      vals[3].textContent = summary.total;
    }
    var bar = root.querySelector(".progress-bar.green");
    var val = root.querySelector(".progress-row .progress-val");
    if (bar) bar.style.width = summary.rate + "%";
    if (val) val.textContent = summary.rate + "%";
  }

  function persist(student, status) {
    var existing = findMark(student.id);
    var markedBy = App.state.session ? App.state.session.refId : null;
    if (existing) {
      Store.update("attendance", existing.id, { status: status, markedBy: markedBy });
    } else {
      Store.insert("attendance", {
        studentId: student.id,
        groupId: student.groupId,
        date: ui.date,
        status: status,
        markedBy: markedBy,
        createdAt: ui.date + " " + new Date().toTimeString().slice(0, 5)
      });
    }
    Store.commit("attendance");
  }

  global.Views = global.Views || {};
  global.Views.attendance = {
    title: "attendance.title",
    sub: "attendance.sub",
    render: render
  };
})(window);
