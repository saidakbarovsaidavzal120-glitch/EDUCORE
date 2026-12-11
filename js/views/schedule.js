/* ============================================================
   EDUCORE — Weekly schedule view (derived from groups)
   ============================================================ */
(function (global) {
  "use strict";

  var U = global.U;
  var DB = global.DB;
  var I18n = global.I18n;
  var App = global.App;

  function t(key, fallback) { return I18n.t(key, fallback); }
  var esc = U.esc;

  var ui = { teacherId: "", groupId: "" };
  var DAYS = [1, 2, 3, 4, 5, 6];
  var TONES = ["", "l2", "l3", "l4", "l5", "l6"];

  function weekDates() {
    var now = new Date();
    var dow = now.getDay() || 7;
    var monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dow - 1));
    var map = {};
    DAYS.forEach(function (d) {
      var date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + (d - 1));
      map[d] = date;
    });
    return map;
  }

  function scopedGroups() {
    return DB.groups().filter(function (g) {
      if (ui.groupId) return g.id === ui.groupId;
      if (ui.teacherId) return g.teacherId === ui.teacherId;
      return true;
    });
  }

  function render(root) {
    var teachers = DB.teachers();
    var groups = DB.groups();
    var list = scopedGroups();
    var dates = weekDates();
    var today = U.todayISO();

    var times = [];
    list.forEach(function (g) {
      (g.days || []).forEach(function (d) {
        if (DAYS.indexOf(d) === -1) return;
        if (times.indexOf(g.startTime) === -1) times.push(g.startTime);
      });
    });
    times.sort();

    var cellMap = {};
    list.forEach(function (g) {
      (g.days || []).forEach(function (d) {
        var key = d + "|" + g.startTime;
        (cellMap[key] = cellMap[key] || []).push(g);
      });
    });

    var totalLessons = list.reduce(function (acc, g) { return acc + (g.days || []).filter(function (d) { return DAYS.indexOf(d) !== -1; }).length; }, 0);

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("schedule.title")) + "</h2><p>" + esc(t("schedule.sub")) + "</p></div>" +
        '<div class="page-actions">' +
          '<button class="btn" type="button" id="printSchedule"><i class="fa-solid fa-print"></i>' + esc(t("schedule.print")) + "</button>" +
        "</div>" +
      "</div>" +

      '<div class="card mb-16 no-print"><div class="table-toolbar" style="padding:16px 22px">' +
        '<select class="select" id="schTeacher" style="width:auto;min-width:210px">' +
          '<option value="">' + esc(t("common.allTeachers")) + "</option>" +
          App.options(teachers, ui.teacherId, "id", "name") +
        "</select>" +
        '<select class="select" id="schGroup" style="width:auto;min-width:210px">' +
          '<option value="">' + esc(t("common.allGroups")) + "</option>" +
          App.options(groups, ui.groupId, "id", "name") +
        "</select>" +
        '<div class="spacer"></div>' +
        '<span class="chip"><i class="fa-solid fa-calendar-days"></i>' + totalLessons + " " + esc(t("dash.lessonShort")) + "</span>" +
      "</div></div>" +

      '<div class="card">' +
        '<div class="card-head">' +
          "<div><h3>" + esc(t("schedule.weekView")) + "</h3><p>" + esc(t("schedule.tag")) + "</p></div>" +
          '<span class="chip"><i class="fa-regular fa-calendar"></i>' +
            esc(U.formatDate(U.toISO(dates[1]))) + " – " + esc(U.formatDate(U.toISO(dates[6]))) +
          "</span>" +
        "</div>" +
        '<div class="card-body flush" style="padding-top:16px">' +
          (times.length
            ? '<div class="week-scroll"><div class="week-grid">' +
                '<div class="wg-head"></div>' +
                DAYS.map(function (d) {
                  var iso = U.toISO(dates[d]);
                  var isToday = iso === today;
                  return '<div class="wg-head">' + esc(U.weekdayName(d)) +
                    "<b" + (isToday ? ' style="color:var(--brand-blue)"' : "") + ">" + dates[d].getDate() + " " + esc(U.monthLabel(U.monthKey(dates[d]), true).split(" ")[0]) + "</b>" +
                    (isToday ? '<span class="badge badge-blue plain" style="margin-top:4px">' + esc(t("common.today")) + "</span>" : "") +
                  "</div>";
                }).join("") +

                times.map(function (time) {
                  var html = '<div class="wg-time">' + esc(time) + "</div>";
                  DAYS.forEach(function (d) {
                    var lessons = cellMap[d + "|" + time] || [];
                    html += '<div class="wg-cell">';
                    lessons.forEach(function (g, idx) {
                      var tone = TONES[idx % TONES.length];
                      html +=
                        '<button class="lesson ' + tone + ' schedule-cell-lesson" type="button" data-group="' + g.id + '" ' +
                          'style="border-top:0;border-right:0;border-bottom:0;text-align:left;width:100%" ' +
                          'title="' + esc(DB.teacherName(g.teacherId)) + ' · ' + esc(t("common.room")) + " " + esc(g.room) + '">' +
                          "<b>" + esc(g.name) + "</b>" +
                          "<span>" + esc(g.startTime) + "–" + esc(g.endTime) + " · " + esc(g.room) + "</span>" +
                          "<span>" + esc(DB.teacherName(g.teacherId)) + "</span>" +
                        "</button>";
                    });
                    html += "</div>";
                  });
                  return html;
                }).join("") +
              "</div></div>"
            : '<div class="card-body">' + App.empty(t("dash.noLessons")) + "</div>") +
        "</div>" +
      "</div>";

    bind(root);
  }

  function bind(root) {
    var ts = root.querySelector("#schTeacher");
    if (ts) ts.addEventListener("change", function () { ui.teacherId = ts.value; ui.groupId = ""; App.refresh(); });
    var gs = root.querySelector("#schGroup");
    if (gs) gs.addEventListener("change", function () { ui.groupId = gs.value; App.refresh(); });

    var print = root.querySelector("#printSchedule");
    if (print) print.addEventListener("click", function () { window.print(); });

    Array.prototype.forEach.call(root.querySelectorAll("[data-group]"), function (btn) {
      btn.addEventListener("click", function () { openGroup(btn.getAttribute("data-group")); });
    });
  }

  function openGroup(id) {
    var g = DB.findGroup(id);
    if (!g) return;
    var students = DB.groupStudents(id);
    App.modal({
      title: g.name,
      sub: t("schedule.lessonInfo"),
      icon: "fa-layer-group",
      iconTone: "info",
      body:
        '<div class="detail-grid">' +
          '<div class="detail-item"><div class="k">' + esc(t("schedule.teacherLabel")) + '</div><div class="v">' + esc(DB.teacherName(g.teacherId)) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("schedule.roomLabel")) + '</div><div class="v">' + esc(g.room) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("schedule.timeLabel")) + '</div><div class="v">' + esc(g.startTime) + "–" + esc(g.endTime) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("common.days")) + '</div><div class="v">' +
            esc((g.days || []).slice().sort().map(function (d) { return U.weekdayName(d); }).join(", ")) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("common.students")) + '</div><div class="v">' + students.length + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("common.subject")) + '</div><div class="v">' + esc(g.subject) + "</div></div>" +
        "</div>" +
        '<div class="detail-section"><h4>' + esc(t("groups.studentsList")) + "</h4>" +
          (students.length
            ? '<div class="row" style="gap:6px">' + students.slice(0, 12).map(function (s) {
                return '<span class="chip"><i class="fa-solid fa-user"></i>' + esc(s.name) + "</span>";
              }).join("") + "</div>"
            : '<p class="text-sm text-muted">' + esc(t("groups.emptyStudents")) + "</p>") +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.close")) + "</button>" +
        '<a class="btn btn-primary" href="#/groups">' + esc(t("dash.openGroup")) + "</a>"
    });
  }

  global.Views = global.Views || {};
  global.Views.schedule = {
    title: "schedule.title",
    sub: "schedule.sub",
    render: render
  };
})(window);
