/* ============================================================
   EDUCORE — Homework view (assignments, submissions, grading)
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

  var ui = { groupId: "" };

  function filtered() {
    return DB.homework()
      .filter(function (h) { return !ui.groupId || h.groupId === ui.groupId; })
      .sort(function (a, b) { return a.dueDate < b.dueDate ? 1 : -1; });
  }

  function render(root) {
    var groups = DB.groups();
    var rows = filtered();
    var today = U.todayISO();

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("homework.title")) + "</h2><p>" + esc(t("homework.sub")) + "</p></div>" +
        '<div class="page-actions">' +
          '<button class="btn btn-primary" type="button" id="addHomework"><i class="fa-solid fa-plus"></i>' + esc(t("homework.add")) + "</button>" +
        "</div>" +
      "</div>" +

      '<div class="card mb-16"><div class="table-toolbar" style="padding:16px 22px">' +
        '<select class="select" id="hwGroupFilter" style="width:auto;min-width:220px">' +
          '<option value="">' + esc(t("common.allGroups")) + "</option>" +
          App.options(groups, ui.groupId, "id", "name") +
        "</select>" +
        '<div class="spacer"></div>' +
        '<span class="chip"><i class="fa-solid fa-book-open"></i>' + rows.length + "</span>" +
      "</div></div>" +

      (rows.length
        ? '<div class="grid grid-2">' + rows.map(function (h) {
            var subs = DB.submissionsFor(h.id);
            var graded = subs.filter(function (s) { return s.status === "graded"; }).length;
            var total = DB.groupStudents(h.groupId).length;
            var overdue = h.dueDate < today;
            return (
              '<div class="card">' +
                '<div class="card-head">' +
                  '<div style="min-width:0">' +
                    '<h3 class="truncate">' + esc(h.title) + "</h3>" +
                    '<p class="truncate">' + esc(DB.groupName(h.groupId)) + " · " + esc(DB.teacherName(h.teacherId)) + "</p>" +
                  "</div>" +
                  (overdue ? '<span class="badge badge-amber">' + esc(t("homework.deadlinePassed")) + "</span>"
                           : '<span class="badge badge-blue">' + esc(t("homework.dueSoon")) + "</span>") +
                "</div>" +
                '<div class="card-body">' +
                  '<p class="text-sm text-soft" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' +
                    esc(h.description) + "</p>" +
                  '<div class="row mt-16" style="gap:8px">' +
                    '<span class="chip"><i class="fa-regular fa-calendar"></i>' + esc(t("common.due")) + ": " + esc(U.formatDate(h.dueDate)) + "</span>" +
                    '<span class="chip"><i class="fa-solid fa-paperclip"></i>' + subs.length + "/" + total + " " + esc(t("homework.submittedCount")) + "</span>" +
                  "</div>" +
                  '<div class="progress-row mt-16">' +
                    '<div class="progress"><div class="progress-bar green" style="width:' + (total ? Math.round((graded / total) * 100) : 0) + '%"></div></div>' +
                    '<span class="progress-val">' + graded + "/" + total + "</span>" +
                  "</div>" +
                "</div>" +
                '<div class="card-foot">' +
                  '<button class="btn btn-sm" type="button" data-subs="' + h.id + '">' +
                    '<i class="fa-regular fa-eye"></i>' + esc(t("homework.viewSubmissions")) +
                  "</button>" +
                  '<div class="row-end">' +
                    '<button class="btn-icon" type="button" data-edit="' + h.id + '" title="' + esc(t("common.edit")) + '"><i class="fa-solid fa-pen"></i></button>' +
                    '<button class="btn-icon danger" type="button" data-del="' + h.id + '" title="' + esc(t("common.delete")) + '"><i class="fa-solid fa-trash"></i></button>' +
                  "</div>" +
                "</div>" +
              "</div>"
            );
          }).join("") + "</div>"
        : '<div class="card">' + App.empty(t("dash.noHomework")) + "</div>");

    bind(root);
  }

  function bind(root) {
    var gf = root.querySelector("#hwGroupFilter");
    if (gf) gf.addEventListener("change", function () { ui.groupId = gf.value; App.refresh(); });
    var add = root.querySelector("#addHomework");
    if (add) add.addEventListener("click", function () { openForm(); });
    Array.prototype.forEach.call(root.querySelectorAll("[data-subs]"), function (btn) {
      btn.addEventListener("click", function () { openSubmissions(btn.getAttribute("data-subs")); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-edit]"), function (btn) {
      btn.addEventListener("click", function () { openForm(btn.getAttribute("data-edit")); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-del]"), function (btn) {
      btn.addEventListener("click", function () { askDelete(btn.getAttribute("data-del")); });
    });
  }

  function openForm(id) {
    var item = id ? Store.find("homework", id) : null;
    var groups = DB.groups();
    if (!groups.length) { App.toast("attendance.noGroup", "warning"); return; }

    App.modal({
      title: item ? t("homework.edit") : t("homework.add"),
      sub: t("homework.sub"),
      icon: "fa-book-open",
      iconTone: "info",
      body:
        '<div class="form-grid">' +
          App.field(t("homework.titleLabel"), '<input class="input" name="title" type="text" value="' + esc(item ? item.title : "") + '">', { required: true, name: "title", span2: true }) +
          App.field(t("common.group"), '<select class="select" name="groupId">' + App.options(groups, item ? item.groupId : groups[0].id, "id", "name") + "</select>", { required: true, name: "groupId" }) +
          App.field(t("homework.dueLabel"), '<input class="input" name="dueDate" type="date" value="' + esc(item ? item.dueDate : U.addDays(U.todayISO(), 7)) + '">', { required: true, name: "dueDate" }) +
          App.field(t("homework.maxScore"), '<input class="input" name="maxScore" type="number" min="1" max="100" value="' + (item ? item.maxScore : 100) + '">', { name: "maxScore" }) +
          App.field(t("common.teacher"), '<select class="select" name="teacherId">' + App.options(DB.teachers(), item ? item.teacherId : DB.teachers()[0] && DB.teachers()[0].id, "id", "name") + "</select>", { name: "teacherId" }) +
          App.field(t("homework.description"), '<textarea class="textarea" name="description" rows="5">' + esc(item ? item.description : "") + "</textarea>", { required: true, name: "description", span2: true }) +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.cancel")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="saveHomework"><i class="fa-solid fa-check"></i>' + esc(t("common.save")) + "</button>",
      onMount: function (layer) {
        layer.querySelector("#saveHomework").addEventListener("click", function () { save(layer, id); });
      }
    });
  }

  function save(layer, id) {
    App.clearErrors(layer);
    var title = App.value(layer, "title");
    var description = App.value(layer, "description");
    var dueDate = App.value(layer, "dueDate");
    var groupId = App.value(layer, "groupId");
    var ok = true;
    if (!title) { App.fieldError(layer, "title", t("common.required")); ok = false; }
    if (!description) { App.fieldError(layer, "description", t("common.required")); ok = false; }
    if (!dueDate) { App.fieldError(layer, "dueDate", t("common.required")); ok = false; }
    if (!groupId) { App.fieldError(layer, "groupId", t("common.required")); ok = false; }
    if (!ok) return;

    var group = DB.findGroup(groupId);
    var payload = {
      title: title,
      description: description,
      groupId: groupId,
      teacherId: App.value(layer, "teacherId") || (group ? group.teacherId : null),
      dueDate: dueDate,
      maxScore: Math.max(1, Number(App.value(layer, "maxScore")) || 100)
    };

    if (id) {
      Store.update("homework", id, payload);
      App.toast("homework.updated", "success");
    } else {
      payload.createdAt = new Date().toISOString();
      Store.insert("homework", payload);
      App.toast("homework.created", "success");
    }
    Store.commit("homework");
    App.closeModal();
    App.refresh();
  }

  function askDelete(id) {
    App.confirm({
      title: t("homework.deleteTitle"),
      text: t("homework.deleteMsg"),
      confirmLabel: t("common.delete"),
      onConfirm: function () {
        Store.remove("homework", id);
        Store.removeWhere("submissions", function (s) { return s.homeworkId === id; });
        Store.commit("homework");
        App.toast("common.deleted", "success");
        App.refresh();
      }
    });
  }

  function openSubmissions(id) {
    var item = Store.find("homework", id);
    if (!item) return;
    var students = DB.groupStudents(item.groupId);
    var submitted = DB.submissionsFor(id);

    if (!submitted.length) {
      App.modal({
        title: t("homework.reviewTitle"),
        sub: item.title,
        icon: "fa-book-open",
        iconTone: "info",
        body: App.empty(t("homework.reviewEmpty")),
        foot: '<button class="btn" type="button" data-modal-close>' + esc(t("common.close")) + "</button>"
      });
      return;
    }

    var rowsHtml = students.map(function (student) {
      var sub = DB.submissionFor(id, student.id);
      if (!sub) {
        return (
          '<tr>' +
            '<td><div class="cell-strong truncate">' + esc(student.name) + "</div></td>" +
            '<td><span class="badge badge-gray">' + esc(t("status.notSubmitted")) + "</span></td>" +
            '<td colspan="3" class="text-sm text-muted">' + esc(t("homework.noAnswer")) + "</td>" +
          "</tr>"
        );
      }
      return (
        '<tr data-sub="' + sub.id + '">' +
          '<td><div class="cell-strong truncate">' + esc(student.name) + "</div>" +
            '<div class="list-sub">' + esc(U.formatDate(String(sub.submittedAt).slice(0, 10))) + "</div></td>" +
          "<td>" + (sub.status === "graded"
            ? '<span class="badge badge-green">' + esc(t("homework.graded")) + "</span>"
            : '<span class="badge badge-blue">' + esc(t("status.submitted")) + "</span>") + "</td>" +
          '<td style="max-width:260px"><span class="text-sm text-soft">' + esc(sub.answer || t("homework.noAnswer")) + "</span></td>" +
          '<td><input class="input" type="number" min="0" max="' + item.maxScore + '" value="' + (sub.score == null ? "" : sub.score) + '" data-score style="width:88px" placeholder="0–' + item.maxScore + '"></td>' +
          '<td><input class="input" type="text" value="' + esc(sub.feedback || "") + '" data-feedback placeholder="' + esc(t("homework.feedbackPlaceholder")) + '" style="min-width:180px"></td>' +
        "</tr>"
      );
    }).join("");

    App.modal({
      title: t("homework.reviewTitle"),
      sub: item.title + " · " + DB.groupName(item.groupId),
      size: "modal-lg",
      icon: "fa-book-open",
      iconTone: "info",
      body:
        '<div class="table-wrap"><table class="data-table" style="min-width:720px"><thead><tr>' +
          "<th>" + esc(t("common.student")) + "</th>" +
          "<th>" + esc(t("common.status")) + "</th>" +
          "<th>" + esc(t("homework.studentAnswer")) + "</th>" +
          "<th>" + esc(t("common.score")) + "</th>" +
          "<th>" + esc(t("homework.feedback")) + "</th>" +
        "</tr></thead><tbody>" + rowsHtml + "</tbody></table></div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.close")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="saveReviews"><i class="fa-solid fa-check"></i>' + esc(t("common.save")) + "</button>",
      onMount: function (layer) {
        layer.querySelector("#saveReviews").addEventListener("click", function () {
          var saved = 0;
          Array.prototype.forEach.call(layer.querySelectorAll("tr[data-sub]"), function (tr) {
            var scoreInput = tr.querySelector("[data-score]");
            var feedbackInput = tr.querySelector("[data-feedback]");
            var raw = scoreInput ? String(scoreInput.value).trim() : "";
            if (!raw) return;
            var score = Math.max(0, Math.min(item.maxScore, Number(raw) || 0));
            Store.update("submissions", tr.getAttribute("data-sub"), {
              score: score,
              feedback: feedbackInput ? feedbackInput.value : "",
              status: "graded"
            });
            saved++;
          });
          if (!saved) { App.toast("common.required", "warning"); return; }
          Store.commit("submissions");
          App.toast("homework.reviewSuccess", "success");
          App.closeModal();
          App.refresh();
        });
      }
    });
  }

  global.Views = global.Views || {};
  global.Views.homework = {
    title: "homework.title",
    sub: "homework.sub",
    render: render,
    onAdd: function () { openForm(); }
  };
})(window);
