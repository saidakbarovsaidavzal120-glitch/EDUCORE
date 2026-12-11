/* ============================================================
   EDUCORE — Reports & analytics view
   ============================================================ */
(function (global) {
  "use strict";

  var U = global.U;
  var DB = global.DB;
  var I18n = global.I18n;
  var App = global.App;

  function t(key, fallback) { return I18n.getLang() ? I18n.t(key, fallback) : key; }
  var esc = U.esc;

  function render(root) {
    var overview = DB.overview();
    var series = DB.revenueSeries(6);
    var groups = DB.groups();
    var teachers = DB.teachers();
    var ranking = DB.studentsRanking();
    var grades = DB.grades();
    var totals = DB.paymentTotals();
    var debt = U.sum(DB.debtors(), function (d) { return d.amount; });

    var maxRevenue = Math.max.apply(null, series.map(function (s) { return s.total; }).concat([1]));
    var maxTeacherLoad = Math.max.apply(null, teachers.map(function (tc) { return DB.teacherStudents(tc.id).length; }).concat([1]));
    var avgAtt = groups.length ? Math.round(U.avg(groups, function (g) { return DB.groupAttendanceRate(g.id); })) : 0;
    var avgGrade = grades.length ? Math.round(U.avg(grades, function (g) { return g.score; })) : 0;

    var dist = [
      { label: "90–100", min: 90, max: 100, cls: "green" },
      { label: "80–89", min: 80, max: 89, cls: "" },
      { label: "70–79", min: 70, max: 79, cls: "" },
      { label: "60–69", min: 60, max: 69, cls: "amber" },
      { label: "0–59", min: 0, max: 59, cls: "red" }
    ].map(function (b) {
      var count = grades.filter(function (g) { return g.score >= b.min && g.score <= b.max; }).length;
      return {
        label: b.label,
        cls: b.cls,
        count: count,
        pct: grades.length ? Math.round((count / grades.length) * 100) : 0
      };
    });

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("reports.title")) + "</h2><p>" + esc(t("reports.sub")) + "</p></div>" +
        '<div class="page-actions">' +
          '<button class="btn btn-primary" type="button" id="reportExport"><i class="fa-solid fa-file-csv"></i>' + esc(t("reports.exportCsv")) + "</button>" +
        "</div>" +
      "</div>" +

      '<div class="grid stats-grid mb-16">' +
        App.statCard({ label: t("reports.monthlyRevenue"), value: U.shortMoney(totals.paid), icon: "fa-wallet", tone: "green", meta: "<span>" + esc(U.monthLabel(totals.month)) + "</span>" }) +
        App.statCard({ label: t("reports.avgAttendance"), value: avgAtt + "<small>%</small>", icon: "fa-calendar-check", tone: "cyan", meta: "<span>" + esc(t("reports.period")) + ": " + esc(t("common.today")) + "</span>" }) +
        App.statCard({ label: t("reports.performance"), value: avgGrade, icon: "fa-star", tone: "purple", meta: "<span>" + grades.length + " " + esc(t("grades.count")) + "</span>" }) +
        App.statCard({ label: t("reports.totalDebt"), value: U.shortMoney(debt), icon: "fa-user-clock", tone: "amber", meta: "<span>" + overview.debtors + " " + esc(t("payments.debtors")) + "</span>" }) +
      "</div>" +

      '<div class="grid grid-2 mb-16">' +
        '<div class="card">' +
          '<div class="card-head"><h3>' + esc(t("reports.revenueByMonth")) + "</h3></div>" +
          '<div class="card-body">' +
            series.map(function (s) {
              return (
                '<div class="progress-row" style="margin-bottom:12px">' +
                  '<span class="text-xs text-muted" style="min-width:70px">' + esc(s.label) + "</span>" +
                  '<div class="progress"><div class="progress-bar ' + (s.total > 0 ? "green" : "") + '" style="width:' + Math.round((s.total / maxRevenue) * 100) + '%"></div></div>' +
                  '<span class="progress-val" style="min-width:78px">' + U.shortMoney(s.total) + "</span>" +
                "</div>"
              );
            }).join("") +
          "</div>" +
        "</div>" +

        '<div class="card">' +
          '<div class="card-head"><h3>' + esc(t("reports.attendanceByGroup")) + "</h3></div>" +
          '<div class="card-body">' +
            (groups.length
              ? groups.map(function (g) {
                  var rate = DB.groupAttendanceRate(g.id);
                  return (
                    '<div class="progress-row" style="margin-bottom:12px">' +
                      '<span class="text-xs text-muted truncate" style="min-width:130px;max-width:130px">' + esc(g.name) + "</span>" +
                      '<div class="progress"><div class="progress-bar ' + (rate >= 85 ? "green" : rate >= 70 ? "" : "amber") + '" style="width:' + rate + '%"></div></div>' +
                      '<span class="progress-val">' + rate + "%</span>" +
                    "</div>"
                  );
                }).join("")
              : '<p class="text-sm text-muted">' + esc(t("common.noData")) + "</p>") +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="grid grid-2 mb-16">' +
        '<div class="card">' +
          '<div class="card-head"><h3>' + esc(t("reports.gradesDist")) + "</h3></div>" +
          '<div class="card-body">' +
            dist.map(function (b) {
              return (
                '<div class="progress-row" style="margin-bottom:12px">' +
                  '<span class="text-xs text-muted" style="min-width:56px">' + b.label + "</span>" +
                  '<div class="progress"><div class="progress-bar ' + b.cls + '" style="width:' + b.pct + '%"></div></div>' +
                  '<span class="progress-val">' + b.count + "</span>" +
                "</div>"
              );
            }).join("") +
          "</div>" +
        "</div>" +

        '<div class="card">' +
          '<div class="card-head"><h3>' + esc(t("reports.teacherLoad")) + "</h3></div>" +
          '<div class="card-body">' +
            teachers.map(function (tc) {
              var count = DB.teacherStudents(tc.id).length;
              return (
                '<div class="progress-row" style="margin-bottom:12px">' +
                  '<span class="text-xs text-muted truncate" style="min-width:130px;max-width:130px">' + esc(tc.name) + "</span>" +
                  '<div class="progress"><div class="progress-bar" style="width:' + Math.round((count / maxTeacherLoad) * 100) + '%"></div></div>' +
                  '<span class="progress-val">' + count + "</span>" +
                "</div>"
              );
            }).join("") +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="grid grid-side">' +
        '<div class="card">' +
          '<div class="card-head">' +
            "<h3>" + esc(t("reports.topStudents")) + "</h3>" +
            '<span class="chip">' + esc(t("reports.summary")) + "</span>" +
          "</div>" +
          '<div class="card-body flush">' +
            '<div class="table-wrap"><table class="data-table"><thead><tr>' +
              "<th>#</th>" +
              "<th>" + esc(t("common.student")) + "</th>" +
              "<th>" + esc(t("common.group")) + "</th>" +
              "<th>" + esc(t("common.average")) + "</th>" +
              "<th>" + esc(t("common.progress")) + "</th>" +
            "</tr></thead><tbody>" +
            ranking.slice(0, 10).map(function (item) {
              return (
                "<tr>" +
                  '<td class="cell-strong">' + item.rank + "</td>" +
                  '<td><div class="student-cell">' + U.avatar(item.student.name, "sm") +
                    '<div class="txt"><div class="cell-strong truncate">' + esc(item.student.name) + "</div>" +
                    '<div class="list-sub truncate">' + esc(item.student.email) + "</div></div></div></td>" +
                  '<td class="text-sm">' + esc(DB.groupName(item.student.groupId)) + "</td>" +
                  '<td><span class="badge ' + App.scoreClass(item.average, 100) + '">' + item.average + "</span></td>" +
                  '<td><div class="progress-row" style="min-width:110px">' +
                    '<div class="progress"><div class="progress-bar green" style="width:' + item.rate + '%"></div></div>' +
                    '<span class="progress-val">' + item.rate + "%</span></div></td>" +
                "</tr>"
              );
            }).join("") +
            "</tbody></table></div>" +
          "</div>" +
        "</div>" +

        '<div class="card">' +
          '<div class="card-head"><h3>' + esc(t("reports.overview")) + "</h3></div>" +
          '<div class="card-body">' +
            '<div class="mini-stats" style="grid-template-columns:1fr 1fr">' +
              '<div class="mini-stat"><div class="k">' + esc(t("reports.teachersCount")) + '</div><div class="v">' + teachers.length + "</div></div>" +
              '<div class="mini-stat"><div class="k">' + esc(t("reports.groupsCount")) + '</div><div class="v">' + groups.length + "</div></div>" +
              '<div class="mini-stat"><div class="k">' + esc(t("dash.statStudents")) + '</div><div class="v">' + DB.students().length + "</div></div>" +
              '<div class="mini-stat"><div class="k">' + esc(t("reports.notPaid")) + '</div><div class="v text-danger">' + U.shortMoney(totals.pending + totals.overdue) + "</div></div>" +
            "</div>" +
            '<div class="divider"></div>' +
            '<div class="list">' +
              listRow(t("payments.paidTotal"), U.money(totals.paid), "text-success") +
              listRow(t("payments.pendingTotal"), U.money(totals.pending), "text-warning") +
              listRow(t("payments.overdueTotal"), U.money(totals.overdue), "text-danger") +
              listRow(t("reports.totalDebt"), U.money(debt), "text-danger") +
            "</div>" +
            '<p class="field-hint mt-16">' + esc(t("payments.payHint")) + "</p>" +
          "</div>" +
        "</div>" +
      "</div>";

    var exp = root.querySelector("#reportExport");
    if (exp) {
      exp.addEventListener("click", function () {
        App.exportCsv("educore-report.csv",
          [
            { label: t("common.rank"), value: function (r) { return r.rank; } },
            { label: t("common.student"), value: function (r) { return r.student.name; } },
            { label: t("common.group"), value: function (r) { return DB.groupName(r.student.groupId); } },
            { label: t("common.average"), value: function (r) { return r.average; } },
            { label: t("students.attendance"), value: function (r) { return r.rate + "%"; } }
          ],
          ranking);
        App.toast("reports.exportDone", "success");
      });
    }
  }

  function listRow(label, value, cls) {
    return (
      '<div class="list-item" style="padding-left:0;padding-right:0">' +
        '<span class="text-sm text-muted">' + esc(label) + "</span>" +
        '<span class="list-meta ' + (cls || "") + '" style="margin-left:auto">' + esc(value) + "</span>" +
      "</div>"
    );
  }

  global.Views = global.Views || {};
  global.Views.reports = {
    title: "reports.title",
    sub: "reports.sub",
    render: render
  };
})(window);
