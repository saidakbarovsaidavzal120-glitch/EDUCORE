/* ============================================================
   EDUCORE — Admin dashboard view
   ============================================================ */
(function (global) {
  "use strict";

  var U = global.U;
  var DB = global.DB;
  var I18n = global.I18n;
  var App = global.App;

  function t(key, fallback) { return I18n.t(key, fallback); }
  var esc = U.esc;

  function svgBars(series) {
    var max = Math.max.apply(null, series.map(function (s) { return s.total; }).concat([1]));
    var count = series.length;
    var gap = 3.5;
    var bw = (100 - gap * (count - 1)) / count;
    var grid = [0, 0.25, 0.5, 0.75, 1].map(function (p) {
      var y = 58 - p * 54;
      return '<line x1="0" y1="' + y + '" x2="100" y2="' + y + '" stroke="rgba(148,163,204,0.16)" stroke-width="0.3" vector-effect="non-scaling-stroke"></line>';
    }).join("");
    var bars = series.map(function (item, i) {
      var h = Math.max(item.total > 0 ? 1.5 : 0.6, (item.total / max) * 54);
      var x = i * (bw + gap);
      return (
        '<rect x="' + x.toFixed(2) + '" y="' + (58 - h).toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + h.toFixed(2) + '" rx="1.4" fill="url(#dashBarGrad)">' +
          "<title>" + esc(item.label + " — " + U.money(item.total)) + "</title>" +
        "</rect>"
      );
    }).join("");

    return (
      '<svg class="chart-svg" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs><linearGradient id="dashBarGrad" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#6f9bff"></stop><stop offset="100%" stop-color="#2f6bff"></stop>' +
        "</linearGradient></defs>" +
        grid + bars +
      "</svg>"
    );
  }

  function svgDonut(rate) {
    var radius = 42;
    var circ = 2 * Math.PI * radius;
    var offset = circ * (1 - Math.max(0, Math.min(100, rate)) / 100);
    return (
      '<svg class="donut-svg" viewBox="0 0 100 100" aria-hidden="true">' +
        '<circle class="donut-track" cx="50" cy="50" r="' + radius + '"></circle>' +
        '<circle cx="50" cy="50" r="' + radius + '" stroke="#2f6bff" stroke-dasharray="' + circ.toFixed(1) +
          '" stroke-dashoffset="' + offset.toFixed(1) + '"></circle>' +
      "</svg>"
    );
  }

  function legend(color, label, value) {
    return (
      '<span><span class="legend-dot" style="background:' + color + '"></span>' +
      esc(label) + ' <b class="text-soft">' + value + "</b></span>"
    );
  }

  function render(root) {
    var overview = DB.overview();
    var user = App.state.user || {};
    var session = App.state.session || {};
    var series = DB.revenueSeries(6);
    var today = DB.todayAttendance();
    var revenue = DB.paymentTotals();
    var unpaid = DB.unpaidBalance ? U.sum(DB.students(), function (s) { return DB.unpaidBalance(s.id); }) : 0;

    var recentPayments = DB.payments()
      .filter(function (p) { return p.status === "paid" && p.paidDate; })
      .sort(function (a, b) { return String(a.paidDate) < String(b.paidDate) ? 1 : -1; })
      .slice(0, 6);

    var activity = DB.recentActivity(6);
    var lessons = DB.todayLessons();
    var debtors = DB.debtors().slice(0, 5);

    var activityIcon = { payment: ["fa-wallet", "green"], grade: ["fa-star", "purple"], homework: ["fa-book-open", "amber"] };

    root.innerHTML =
      '<div class="page-title">' +
        "<div>" +
          "<h2>" + esc(t("dash.welcome")) + ", " + esc((user.name || session.name || "").split(" ")[0] || "") + "</h2>" +
          "<p>" + esc(t("dash.adminSub")) + "</p>" +
        "</div>" +
        '<div class="page-actions">' +
          '<span class="chip"><i class="fa-regular fa-calendar" aria-hidden="true"></i>' + esc(U.formatDate(U.todayISO(), "long")) + "</span>" +
          '<a class="btn" href="#/reports"><i class="fa-solid fa-chart-line" aria-hidden="true"></i>' + esc(t("dash.viewReports")) + "</a>" +
          '<a class="btn btn-primary" href="#/attendance"><i class="fa-solid fa-calendar-check" aria-hidden="true"></i>' + esc(t("dash.markAttendance")) + "</a>" +
        "</div>" +
      "</div>" +

      '<div class="grid stats-grid mb-16">' +
        App.statCard({
          label: t("dash.statStudents"),
          value: U.num(overview.students),
          icon: "fa-user-graduate",
          meta: '<span class="trend up"><i class="fa-solid fa-layer-group"></i>' + overview.groups + " " + esc(t("dash.activeGroupsHint")) + "</span>"
        }) +
        App.statCard({
          label: t("dash.statRevenue"),
          value: U.shortMoney(revenue.paid) + " <small>" + esc(t("dash.paid")) + "</small>",
          icon: "fa-wallet",
          tone: "green",
          meta: "<span>" + esc(t("payments.pendingTotal")) + ": " + U.shortMoney(revenue.pending + revenue.overdue) + "</span>"
        }) +
        App.statCard({
          label: t("dash.statAttendance"),
          value: overview.attendanceRate + "<small>%</small>",
          icon: "fa-calendar-check",
          tone: "cyan",
          meta: "<span>" + today.present + " " + esc(t("status.present")).toLowerCase() + " · " + today.absent + " " + esc(t("status.absent")).toLowerCase() + "</span>"
        }) +
        App.statCard({
          label: t("payments.debtors"),
          value: overview.debtors,
          icon: "fa-user-clock",
          tone: "amber",
          meta: "<span>" + U.shortMoney(unpaid) + " " + esc(t("dash.debt")) + "</span>"
        }) +
      "</div>" +

      '<div class="grid grid-side mb-16">' +
        '<div class="card">' +
          '<div class="card-head">' +
            "<div><h3>" + esc(t("dash.revenueChart")) + "</h3><p>" + esc(t("dash.revenueChartSub")) + "</p></div>" +
            '<a class="card-link" href="#/payments">' + esc(t("dash.viewPayments")) + ' <i class="fa-solid fa-arrow-right"></i></a>' +
          "</div>" +
          '<div class="card-body">' +
            '<div class="chart-box sm" style="height:230px">' + svgBars(series) + "</div>" +
            '<div class="chart-legend" style="justify-content:space-between;margin-top:12px">' +
              series.map(function (s) {
                return '<span style="flex:1;text-align:center">' + esc(s.label) + '<br><b class="text-soft">' + U.shortMoney(s.total) + "</b></span>";
              }).join("") +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="stack">' +
          '<div class="card">' +
            '<div class="card-head">' +
              "<div><h3>" + esc(t("dash.attendanceChart")) + "</h3><p>" + esc(t("dash.attendanceChartSub")) + "</p></div>" +
            "</div>" +
            '<div class="card-body">' +
              '<div class="donut-wrap">' + svgDonut(today.rate) +
                '<div class="donut-center"><span class="val">' + today.rate + "%</span><span class=\"lbl\">" + esc(t("attendance.rate")) + "</span></div>" +
              "</div>" +
              '<div class="chart-legend" style="justify-content:center;margin-top:14px;gap:12px">' +
                legend("#10b981", t("status.present"), today.present) +
                legend("#f59e0b", t("status.late"), today.late) +
                legend("#ef4655", t("status.absent"), today.absent) +
              "</div>" +
            "</div>" +
          "</div>" +

          '<div class="card">' +
            '<div class="card-head"><h3>' + esc(t("dash.quickActions")) + "</h3></div>" +
            '<div class="card-body">' +
              '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">' +
                '<a class="btn" href="#/students?add=1"><i class="fa-solid fa-user-plus"></i>' + esc(t("dash.addStudent")) + "</a>" +
                '<a class="btn" href="#/payments?add=1"><i class="fa-solid fa-money-bill-wave"></i>' + esc(t("dash.addPayment")) + "</a>" +
                '<a class="btn" href="#/homework?add=1"><i class="fa-solid fa-book-open"></i>' + esc(t("dash.createHomework")) + "</a>" +
                '<a class="btn" href="#/schedule"><i class="fa-solid fa-calendar-days"></i>' + esc(t("dash.viewSchedule")) + "</a>" +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="grid grid-2 mb-16">' +
        '<div class="card">' +
          '<div class="card-head">' +
            "<h3>" + esc(t("dash.recentPayments")) + "</h3>" +
            '<a class="card-link" href="#/payments">' + esc(t("common.viewAll")) + ' <i class="fa-solid fa-arrow-right"></i></a>' +
          "</div>" +
          '<div class="card-body flush">' +
            (recentPayments.length
              ? '<div class="list">' + recentPayments.map(function (p) {
                  var student = DB.findStudent(p.studentId);
                  return (
                    '<div class="list-item">' +
                      U.avatar(DB.studentName(p.studentId), "sm") +
                      '<div class="grow"><div class="list-title truncate">' + esc(DB.studentName(p.studentId)) + "</div>" +
                      '<div class="list-sub truncate">' + esc(DB.groupName(p.groupId)) + " · " + esc(U.formatDate(p.paidDate)) + "</div></div>" +
                      '<div class="list-meta text-success">' + U.money(p.amount) + "</div>" +
                    "</div>"
                  );
                }).join("") + "</div>"
              : App.empty(t("dash.noPayments"))) +
          "</div>" +
        "</div>" +

        '<div class="card">' +
          '<div class="card-head"><h3>' + esc(t("dash.recentActivity")) + "</h3></div>" +
          '<div class="card-body">' +
            (activity.length
              ? activity.map(function (item) {
                  var meta = activityIcon[item.type] || ["fa-circle-info", ""];
                  return (
                    '<div class="activity-item">' +
                      '<span class="activity-icon ' + meta[1] + '"><i class="fa-solid ' + meta[0] + '"></i></span>' +
                      '<div style="min-width:0;flex:1">' +
                        '<div class="list-title">' + esc(item.text) + "</div>" +
                        '<div class="list-sub truncate">' + esc(item.meta || "") + "</div>" +
                      "</div>" +
                      '<span class="text-xs text-muted nowrap">' + esc(U.relativeTime(item.at)) + "</span>" +
                    "</div>"
                  );
                }).join("")
              : App.empty(t("common.noData"))) +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="grid grid-2">' +
        '<div class="card">' +
          '<div class="card-head">' +
            "<h3>" + esc(t("dash.todaySchedule")) + "</h3>" +
            '<a class="card-link" href="#/schedule">' + esc(t("common.viewAll")) + ' <i class="fa-solid fa-arrow-right"></i></a>' +
          "</div>" +
          '<div class="card-body flush">' +
            (lessons.length
              ? '<div class="list">' + lessons.map(function (g) {
                  return (
                    '<div class="list-item">' +
                      '<span class="chip plain" style="font-variant-numeric:tabular-nums">' + esc(g.startTime) + "</span>" +
                      '<div class="grow"><div class="list-title truncate">' + esc(g.name) + "</div>" +
                      '<div class="list-sub truncate">' + esc(DB.teacherName(g.teacherId)) + " · " + esc(t("common.room")) + " " + esc(g.room) + "</div></div>" +
                      '<span class="badge badge-blue">' + DB.groupStudents(g.id).length + " " + esc(t("dash.studentsShort")) + "</span>" +
                    "</div>"
                  );
                }).join("") + "</div>"
              : App.empty(t("dash.noLessons"))) +
          "</div>" +
        "</div>" +

        '<div class="card">' +
          '<div class="card-head">' +
            "<h3>" + esc(t("dash.debtorsList")) + "</h3>" +
            '<a class="card-link" href="#/payments">' + esc(t("common.viewAll")) + ' <i class="fa-solid fa-arrow-right"></i></a>' +
          "</div>" +
          '<div class="card-body flush">' +
            (debtors.length
              ? '<div class="list">' + debtors.map(function (d) {
                  return (
                    '<div class="list-item">' +
                      U.avatar(d.student.name, "sm") +
                      '<div class="grow"><div class="list-title truncate">' + esc(d.student.name) + "</div>" +
                      '<div class="list-sub truncate">' + esc(DB.groupName(d.student.groupId)) + " · " + d.count + " " + esc(t("common.month")) + "</div></div>" +
                      '<div class="list-meta text-danger">' + U.money(d.amount) + "</div>" +
                    "</div>"
                  );
                }).join("") + "</div>"
              : '<div class="card-body">' + App.empty(t("dash.noDebtors"), t("payments.noDebts")) + "</div>") +
          "</div>" +
        "</div>" +
      "</div>";
  }

  global.Views = global.Views || {};
  global.Views.dashboard = {
    title: "nav.dashboard",
    sub: "dash.adminSub",
    render: render
  };
})(window);
