/* ============================================================
   EDUCORE — Payments view (records, mark paid, receipts, CRUD)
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

  var ui = { month: "", status: "", q: "" };
  var METHODS = ["cash", "card", "bank"];
  var METHOD_LABEL = {
    cash: "payments.methodCash",
    card: "payments.methodCard",
    bank: "payments.methodBank",
    /* Legacy seed values stored as human-readable labels */
    "Naqd": "payments.methodCash",
    "Karta": "payments.methodCard",
    "Bank o'tkazmasi": "payments.methodBank"
  };
  var METHOD_ALIAS = { "Naqd": "cash", "Karta": "card", "Bank o'tkazmasi": "bank" };

  function methodKey(value) {
    return METHOD_ALIAS[value] || value || "";
  }

  function methodLabel(value) {
    if (!value) return "—";
    return t(METHOD_LABEL[value] || "", value);
  }

  function months() {
    var seen = {};
    DB.payments().forEach(function (p) { if (p.month) seen[p.month] = true; });
    return Object.keys(seen).sort().reverse();
  }

  function filtered() {
    var q = ui.q.toLowerCase();
    return DB.payments()
      .filter(function (p) {
        if (ui.month && p.month !== ui.month) return false;
        if (ui.status && p.status !== ui.status) return false;
        if (!q) return true;
        return (DB.studentName(p.studentId) + " " + DB.groupName(p.groupId)).toLowerCase().indexOf(q) !== -1;
      })
      .sort(function (a, b) {
        if (a.month !== b.month) return a.month < b.month ? 1 : -1;
        return String(DB.studentName(a.studentId)).localeCompare(String(DB.studentName(b.studentId)));
      });
  }

  function totals(rows) {
    return {
      paid: U.sum(rows.filter(function (p) { return p.status === "paid"; }), function (p) { return p.amount; }),
      pending: U.sum(rows.filter(function (p) { return p.status === "pending"; }), function (p) { return p.amount; }),
      overdue: U.sum(rows.filter(function (p) { return p.status === "overdue"; }), function (p) { return p.amount; })
    };
  }

  function render(root) {
    var rows = filtered();
    var sums = totals(rows);
    var monthList = months();
    var visible = rows.slice(0, 60);

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("payments.title")) + "</h2><p>" + esc(t("payments.sub")) + "</p></div>" +
        '<div class="page-actions">' +
          '<button class="btn" type="button" id="payExport"><i class="fa-solid fa-file-csv"></i>' + esc(t("common.export")) + "</button>" +
          '<button class="btn btn-primary" type="button" id="addPayment"><i class="fa-solid fa-plus"></i>' + esc(t("payments.add")) + "</button>" +
        "</div>" +
      "</div>" +

      '<div class="grid stats-grid mb-16">' +
        App.statCard({ label: t("payments.paidTotal"), value: U.shortMoney(sums.paid), icon: "fa-circle-check", tone: "green" }) +
        App.statCard({ label: t("payments.pendingTotal"), value: U.shortMoney(sums.pending), icon: "fa-hourglass-half", tone: "amber" }) +
        App.statCard({ label: t("payments.overdueTotal"), value: U.shortMoney(sums.overdue), icon: "fa-triangle-exclamation", tone: "purple" }) +
        App.statCard({ label: t("payments.debtors"), value: DB.debtors().length, icon: "fa-user-clock" }) +
      "</div>" +

      '<div class="card">' +
        '<div class="table-toolbar">' +
          '<div class="search-box"><i class="fa-solid fa-magnifying-glass"></i>' +
            '<input type="search" id="paySearch" placeholder="' + esc(t("common.searchPlaceholder")) + '" value="' + esc(ui.q) + '"></div>' +
          '<select class="select" id="payMonth" style="width:auto;min-width:170px">' +
            '<option value="">' + esc(t("common.allMonths")) + "</option>" +
            monthList.map(function (m) {
              return '<option value="' + m + '"' + (ui.month === m ? " selected" : "") + ">" + esc(U.monthLabel(m)) + "</option>";
            }).join("") +
          "</select>" +
          '<select class="select" id="payStatus" style="width:auto;min-width:160px">' +
            '<option value="">' + esc(t("common.allStatuses")) + "</option>" +
            ["paid", "pending", "overdue"].map(function (s) {
              return '<option value="' + s + '"' + (ui.status === s ? " selected" : "") + ">" + esc(t("status." + s)) + "</option>";
            }).join("") +
          "</select>" +
          '<div class="spacer"></div>' +
          '<span class="chip"><i class="fa-solid fa-receipt"></i>' + rows.length + "</span>" +
        "</div>" +

        (visible.length
          ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
              "<th>" + esc(t("common.student")) + "</th>" +
              "<th>" + esc(t("common.group")) + "</th>" +
              "<th>" + esc(t("common.month")) + "</th>" +
              "<th>" + esc(t("common.amount")) + "</th>" +
              "<th>" + esc(t("common.status")) + "</th>" +
              "<th>" + esc(t("payments.dueDate")) + "</th>" +
              '<th style="text-align:right">' + esc(t("common.actions")) + "</th>" +
            "</tr></thead><tbody>" +
            visible.map(function (p) {
              return (
                "<tr>" +
                  '<td><div class="student-cell">' + U.avatar(DB.studentName(p.studentId), "sm") +
                    '<div class="txt"><div class="cell-strong truncate">' + esc(DB.studentName(p.studentId)) + "</div>" +
                    '<div class="list-sub">' + esc(methodLabel(p.method)) + "</div></div></div></td>" +
                  '<td class="text-sm">' + esc(DB.groupName(p.groupId)) + "</td>" +
                  '<td class="text-sm nowrap">' + esc(U.monthLabel(p.month)) + "</td>" +
                  '<td class="fw-700 nowrap">' + U.money(p.amount) + "</td>" +
                  "<td>" + App.badge("payment", p.status) + "</td>" +
                  '<td class="text-sm nowrap">' + esc(U.formatDate(p.paidDate || p.dueDate)) + "</td>" +
                  '<td><div class="cell-actions">' +
                    (p.status !== "paid"
                      ? '<button class="btn-icon" type="button" data-paid="' + p.id + '" title="' + esc(t("payments.markPaid")) + '"><i class="fa-solid fa-check"></i></button>'
                      : '<button class="btn-icon" type="button" data-receipt="' + p.id + '" title="' + esc(t("payments.receipt")) + '"><i class="fa-solid fa-receipt"></i></button>') +
                    '<button class="btn-icon" type="button" data-edit="' + p.id + '" title="' + esc(t("common.edit")) + '"><i class="fa-solid fa-pen"></i></button>' +
                    '<button class="btn-icon danger" type="button" data-del="' + p.id + '" title="' + esc(t("common.delete")) + '"><i class="fa-solid fa-trash"></i></button>' +
                  "</div></td>" +
                "</tr>"
              );
            }).join("") +
            "</tbody></table></div>"
          : '<div class="card-body">' + App.empty(t("payments.noPayments")) + "</div>") +
        '<div class="table-foot"><span class="info">' + visible.length + " / " + rows.length + "</span>" +
          '<span class="info">' + esc(t("common.total")) + ": " + U.money(sums.paid + sums.pending + sums.overdue) + "</span></div>" +
      "</div>";

    bind(root);
  }

  function bind(root) {
    var search = root.querySelector("#paySearch");
    if (search) {
      search.addEventListener("input", U.debounce(function () {
        ui.q = search.value;
        App.refresh();
      }, 220));
    }
    var ms = root.querySelector("#payMonth");
    if (ms) ms.addEventListener("change", function () { ui.month = ms.value; App.refresh(); });
    var ss = root.querySelector("#payStatus");
    if (ss) ss.addEventListener("change", function () { ui.status = ss.value; App.refresh(); });

    var add = root.querySelector("#addPayment");
    if (add) add.addEventListener("click", function () { openForm(); });

    Array.prototype.forEach.call(root.querySelectorAll("[data-paid]"), function (btn) {
      btn.addEventListener("click", function () { markPaid(btn.getAttribute("data-paid")); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-receipt]"), function (btn) {
      btn.addEventListener("click", function () { openReceipt(btn.getAttribute("data-receipt")); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-edit]"), function (btn) {
      btn.addEventListener("click", function () { openForm(btn.getAttribute("data-edit")); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-del]"), function (btn) {
      btn.addEventListener("click", function () { askDelete(btn.getAttribute("data-del")); });
    });

    var exp = root.querySelector("#payExport");
    if (exp) {
      exp.addEventListener("click", function () {
        var rows = filtered();
        if (!rows.length) { App.toast("common.noData", "info"); return; }
        App.exportCsv("educore-payments.csv",
          [
            { label: t("common.student"), value: function (p) { return DB.studentName(p.studentId); } },
            { label: t("common.group"), value: function (p) { return DB.groupName(p.groupId); } },
            { label: t("common.month"), value: function (p) { return U.monthLabel(p.month); } },
            { label: t("common.amount"), value: function (p) { return p.amount; } },
            { label: t("common.status"), value: function (p) { return DB.statusMeta("payment", p.status).label; } },
            { label: t("payments.dueDate"), value: function (p) { return p.dueDate; } },
            { label: t("payments.paidDate"), value: function (p) { return p.paidDate || ""; } },
            { label: t("payments.methodLabel"), value: function (p) { return methodLabel(p.method); } }
          ],
          rows);
        App.toast("common.saved", "success");
      });
    }
  }

  function markPaid(id) {
    var payment = Store.find("payments", id);
    if (!payment) return;
    App.confirm({
      title: t("payments.markPaidTitle"),
      text: t("payments.markPaidMsg"),
      confirmLabel: t("payments.markPaid"),
      danger: false,
      icon: "fa-circle-check",
      onConfirm: function () {
        Store.update("payments", id, {
          status: "paid",
          paidDate: U.todayISO(),
          method: methodKey(payment.method) || "cash"
        });
        Store.commit("payments");
        App.toast("payments.paidSuccess", "success");
        App.refresh();
      }
    });
  }

  function openReceipt(id) {
    var payment = Store.find("payments", id);
    if (!payment) return;
    var settings = Store.get().settings;
    var lines = [
      settings.centerName,
      t("payments.receiptTitle"),
      "",
      t("common.student") + ": " + DB.studentName(payment.studentId),
      t("common.group") + ": " + DB.groupName(payment.groupId),
      t("payments.paymentFor") + ": " + U.monthLabel(payment.month),
      t("common.amount") + ": " + U.money(payment.amount),
      t("payments.paidDate") + ": " + U.formatDate(payment.paidDate),
      t("payments.methodLabel") + ": " + methodLabel(payment.method),
      t("common.status") + ": " + DB.statusMeta("payment", payment.status).label,
      "",
      "#" + payment.id
    ];

    App.modal({
      title: t("payments.receiptTitle"),
      sub: settings.centerName,
      size: "modal-sm",
      icon: "fa-receipt",
      iconTone: "info",
      body:
        '<div class="list">' +
          receiptRow(t("common.student"), DB.studentName(payment.studentId)) +
          receiptRow(t("common.group"), DB.groupName(payment.groupId)) +
          receiptRow(t("payments.paymentFor"), U.monthLabel(payment.month)) +
          receiptRow(t("common.amount"), U.money(payment.amount)) +
          receiptRow(t("payments.paidDate"), U.formatDate(payment.paidDate)) +
          receiptRow(t("payments.methodLabel"), methodLabel(payment.method)) +
          receiptRow(t("common.status"), DB.statusMeta("payment", payment.status).label) +
        "</div>" +
        '<p class="field-hint mt-16">' + esc(settings.address) + " · " + esc(settings.phone) + "</p>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.close")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="downloadReceipt"><i class="fa-solid fa-download"></i>' + esc(t("common.download")) + "</button>",
      onMount: function (layer) {
        layer.querySelector("#downloadReceipt").addEventListener("click", function () {
          U.download("educore-receipt-" + payment.id + ".txt", lines.join("\n"), "text/plain;charset=utf-8");
        });
      }
    });
  }

  function receiptRow(label, value) {
    return (
      '<div class="list-item" style="padding-left:0;padding-right:0">' +
        '<span class="text-sm text-muted">' + esc(label) + "</span>" +
        '<span class="list-meta" style="margin-left:auto">' + esc(value) + "</span>" +
      "</div>"
    );
  }

  function openForm(id) {
    var payment = id ? Store.find("payments", id) : null;
    var students = DB.students();
    if (!students.length) { App.toast("common.noData", "warning"); return; }

    var studentId = payment ? payment.studentId : students[0].id;
    var student = DB.findStudent(studentId);
    var fee = payment ? payment.amount : (student ? (DB.findGroup(student.groupId) || {}).monthlyFee : 0) || 0;

    App.modal({
      title: payment ? t("payments.edit") : t("payments.add"),
      sub: t("payments.sub"),
      icon: "fa-wallet",
      iconTone: "info",
      body:
        '<div class="form-grid">' +
          App.field(t("common.student"), '<select class="select" name="studentId">' + App.options(students, studentId, "id", "name") + "</select>", { required: true, name: "studentId" }) +
          App.field(t("payments.paymentFor"), '<input class="input" name="month" type="month" value="' + esc(payment ? payment.month : U.monthKey(new Date())) + '">', { required: true, name: "month" }) +
          App.field(t("payments.amountLabel"), '<input class="input" name="amount" type="number" min="0" step="1000" value="' + fee + '">', { required: true, name: "amount" }) +
          App.field(t("common.status"), '<select class="select" name="status">' +
            ["pending", "paid", "overdue"].map(function (s) {
              return '<option value="' + s + '"' + (payment && payment.status === s ? " selected" : "") + ">" + esc(t("status." + s)) + "</option>";
            }).join("") +
          "</select>", { name: "status" }) +
          App.field(t("payments.methodLabel"), '<select class="select" name="method">' +
            '<option value="">' + esc(t("common.select")) + "</option>" +
            METHODS.map(function (m) {
              return '<option value="' + m + '"' + (payment && methodKey(payment.method) === m ? " selected" : "") + ">" + esc(t("payments.method" + m.charAt(0).toUpperCase() + m.slice(1))) + "</option>";
            }).join("") +
          "</select>", { name: "method" }) +
          App.field(t("payments.dueDate"), '<input class="input" name="dueDate" type="date" value="' + esc(payment ? payment.dueDate : U.todayISO()) + '">', { name: "dueDate" }) +
          App.field(t("payments.noteLabel"), '<textarea class="textarea" name="note">' + esc(payment ? payment.note : "") + "</textarea>", { name: "note", span2: true }) +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.cancel")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="savePayment"><i class="fa-solid fa-check"></i>' + esc(t("common.save")) + "</button>",
      onMount: function (layer) {
        var studentSelect = layer.querySelector('[name="studentId"]');
        var amountInput = layer.querySelector('[name="amount"]');
        studentSelect.addEventListener("change", function () {
          var s = DB.findStudent(studentSelect.value);
          var g = s ? DB.findGroup(s.groupId) : null;
          if (g) amountInput.value = g.monthlyFee;
        });
        layer.querySelector("#savePayment").addEventListener("click", function () { save(layer, id); });
      }
    });
  }

  function save(layer, id) {
    App.clearErrors(layer);
    var studentId = App.value(layer, "studentId");
    var month = App.value(layer, "month");
    var amount = Number(App.value(layer, "amount"));
    var ok = true;
    if (!studentId) { App.fieldError(layer, "studentId", t("common.required")); ok = false; }
    if (!month) { App.fieldError(layer, "month", t("common.required")); ok = false; }
    if (isNaN(amount) || amount <= 0) { App.fieldError(layer, "amount", t("common.required")); ok = false; }
    if (!ok) return;

    var student = DB.findStudent(studentId);
    var status = App.value(layer, "status") || "pending";
    var payload = {
      studentId: studentId,
      groupId: student ? student.groupId : null,
      month: month,
      amount: Math.round(amount),
      status: status,
      dueDate: App.value(layer, "dueDate") || month + "-05",
      note: App.value(layer, "note"),
      method: App.value(layer, "method") || null,
      paidDate: status === "paid" ? (Store.find("payments", id) ? Store.find("payments", id).paidDate : null) || U.todayISO() : null
    };

    if (id) {
      Store.update("payments", id, payload);
      App.toast("payments.updated", "success");
    } else {
      payload.createdAt = month + "-01 09:00";
      Store.insert("payments", payload);
      App.toast("payments.added", "success");
    }
    Store.commit("payments");
    App.closeModal();
    App.refresh();
  }

  function askDelete(id) {
    App.confirm({
      title: t("payments.deleteTitle"),
      text: t("payments.deleteMsg"),
      confirmLabel: t("common.delete"),
      onConfirm: function () {
        Store.remove("payments", id);
        Store.commit("payments");
        App.toast("common.deleted", "success");
        App.refresh();
      }
    });
  }

  global.Views = global.Views || {};
  global.Views.payments = {
    title: "payments.title",
    sub: "payments.sub",
    render: render,
    onAdd: function () { openForm(); }
  };
})(window);
