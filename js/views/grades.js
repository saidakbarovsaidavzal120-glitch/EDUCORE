/* ============================================================
   EDUCORE — Grades view (entries, analytics, full CRUD)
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

  var ui = { groupId: null, type: "" };
  var TYPES = ["test", "homework", "oral"];

  function ensureGroup() {
    var list = DB.groups();
    if (!ui.groupId && list.length) ui.groupId = list[0].id;
    return ui.groupId;
  }

  function filtered() {
    return DB.grades()
      .filter(function (g) {
        if (ui.groupId && g.groupId !== ui.groupId) return false;
        if (ui.type && g.type !== ui.type) return false;
        return true;
      })
      .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }

  function buckets(rows) {
    var defs = [
      { label: "90–100", min: 90, max: 100, cls: "green" },
      { label: "80–89", min: 80, max: 89, cls: "" },
      { label: "70–79", min: 70, max: 79, cls: "" },
      { label: "60–69", min: 60, max: 69, cls: "amber" },
      { label: "0–59", min: 0, max: 59, cls: "red" }
    ];
    return defs.map(function (b) {
      var count = rows.filter(function (g) { return g.score >= b.min && g.score <= b.max; }).length;
      return {
        label: b.label,
        cls: b.cls,
        count: count,
        pct: rows.length ? Math.round((count / rows.length) * 100) : 0
      };
    });
  }

  function render(root) {
    var groups = DB.groups();
    ensureGroup();
    var rows = filtered();
    var avg = rows.length ? Math.round(U.avg(rows, function (g) { return g.score; })) : 0;
    var highest = rows.length ? Math.max.apply(null, rows.map(function (g) { return g.score; })) : 0;
    var lowest = rows.length ? Math.min.apply(null, rows.map(function (g) { return g.score; })) : 0;
    var dist = buckets(rows);
    var visible = rows.slice(0, 60);

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("grades.title")) + "</h2><p>" + esc(t("grades.sub")) + "</p></div>" +
        '<div class="page-actions">' +
          '<button class="btn" type="button" id="gradesExport"><i class="fa-solid fa-file-csv"></i>' + esc(t("common.export")) + "</button>" +
          '<button class="btn btn-primary" type="button" id="addGrade"><i class="fa-solid fa-plus"></i>' + esc(t("grades.add")) + "</button>" +
        "</div>" +
      "</div>" +

      '<div class="grid grid-side mb-16">' +
        '<div class="card">' +
          '<div class="card-head">' +
            "<h3>" + esc(t("grades.distribution")) + "</h3>" +
            '<div class="row" style="gap:8px">' +
              '<select class="select" id="gradeGroup" style="width:auto;min-width:190px">' + App.options(groups, ui.groupId, "id", "name") + "</select>" +
              '<select class="select" id="gradeType" style="width:auto;min-width:150px">' +
                '<option value="">' + esc(t("common.allSubjects")) + "</option>" +
                TYPES.map(function (type) {
                  return '<option value="' + type + '"' + (ui.type === type ? " selected" : "") + ">" + esc(t("type." + type)) + "</option>";
                }).join("") +
              "</select>" +
            "</div>" +
          "</div>" +
          '<div class="card-body">' +
            '<div class="mini-stats mb-16">' +
              '<div class="mini-stat"><div class="k">' + esc(t("grades.averageScore")) + '</div><div class="v">' + avg + "</div></div>" +
              '<div class="mini-stat"><div class="k">' + esc(t("grades.highest")) + '</div><div class="v text-success">' + highest + "</div></div>" +
              '<div class="mini-stat"><div class="k">' + esc(t("grades.lowest")) + '</div><div class="v text-danger">' + lowest + "</div></div>" +
              '<div class="mini-stat"><div class="k">' + esc(t("grades.count")) + '</div><div class="v">' + rows.length + "</div></div>" +
            "</div>" +
            dist.map(function (b) {
              return (
                '<div class="progress-row" style="margin-bottom:10px">' +
                  '<span class="text-xs text-muted" style="min-width:56px">' + b.label + "</span>" +
                  '<div class="progress"><div class="progress-bar ' + b.cls + '" style="width:' + b.pct + '%"></div></div>' +
                  '<span class="progress-val">' + b.count + "</span>" +
                "</div>"
              );
            }).join("") +
          "</div>" +
        "</div>" +

        '<div class="card">' +
          '<div class="card-head"><h3>' + esc(t("grades.latest")) + "</h3></div>" +
          '<div class="card-body" style="padding-top:14px">' +
            (rows.length
              ? rows.slice(0, 5).map(function (g) {
                  return (
                    '<div class="activity-item">' +
                      U.avatar(DB.studentName(g.studentId), "sm") +
                      '<div style="min-width:0;flex:1">' +
                        '<div class="list-title truncate">' + esc(DB.studentName(g.studentId)) + "</div>" +
                        '<div class="list-sub">' + esc(t("type." + g.type)) + " · " + esc(U.formatDate(g.date)) + "</div>" +
                      "</div>" +
                      '<span class="badge ' + App.scoreClass(g.score, g.maxScore) + '">' + g.score + "</span>" +
                    "</div>"
                  );
                }).join("")
              : '<p class="text-sm text-muted">' + esc(t("grades.noGrades")) + "</p>") +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="card">' +
        '<div class="card-head"><h3>' + esc(t("grades.title")) + "</h3>" +
          '<span class="chip">' + esc(DB.groupName(ui.groupId)) + "</span>" +
        "</div>" +
        '<div class="card-body flush">' +
          (visible.length
            ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
                "<th>" + esc(t("common.student")) + "</th>" +
                "<th>" + esc(t("common.type")) + "</th>" +
                "<th>" + esc(t("common.score")) + "</th>" +
                "<th>" + esc(t("common.date")) + "</th>" +
                "<th>" + esc(t("common.comment")) + "</th>" +
                '<th style="text-align:right">' + esc(t("common.actions")) + "</th>" +
              "</tr></thead><tbody>" +
              visible.map(function (g) {
                return (
                  "<tr>" +
                    '<td><div class="student-cell">' + U.avatar(DB.studentName(g.studentId), "sm") +
                      '<div class="txt"><div class="cell-strong truncate">' + esc(DB.studentName(g.studentId)) + "</div>" +
                      '<div class="list-sub">' + esc(DB.groupName(g.groupId)) + "</div></div></div></td>" +
                    '<td><span class="badge badge-purple plain">' + esc(t("type." + g.type)) + "</span></td>" +
                    '<td><span class="badge ' + App.scoreClass(g.score, g.maxScore) + '">' + g.score + " / " + g.maxScore + "</span></td>" +
                    '<td class="text-sm nowrap">' + esc(U.formatDate(g.date)) + "</td>" +
                    '<td><span class="text-sm text-muted truncate" style="display:inline-block;max-width:220px">' + esc(g.comment || "—") + "</span></td>" +
                    '<td><div class="cell-actions">' +
                      '<button class="btn-icon" type="button" data-edit="' + g.id + '" title="' + esc(t("common.edit")) + '"><i class="fa-solid fa-pen"></i></button>' +
                      '<button class="btn-icon danger" type="button" data-del="' + g.id + '" title="' + esc(t("common.delete")) + '"><i class="fa-solid fa-trash"></i></button>' +
                    "</div></td>" +
                  "</tr>"
                );
              }).join("") +
              "</tbody></table></div>"
            : '<div class="card-body">' + App.empty(t("grades.noGrades")) + "</div>") +
        "</div>" +
        '<div class="table-foot"><span class="info">' + visible.length + " / " + rows.length + "</span></div>" +
      "</div>";

    bind(root);
  }

  function bind(root) {
    var gs = root.querySelector("#gradeGroup");
    if (gs) gs.addEventListener("change", function () { ui.groupId = gs.value; App.refresh(); });
    var ts = root.querySelector("#gradeType");
    if (ts) ts.addEventListener("change", function () { ui.type = ts.value; App.refresh(); });

    var add = root.querySelector("#addGrade");
    if (add) add.addEventListener("click", function () { openForm(); });

    Array.prototype.forEach.call(root.querySelectorAll("[data-edit]"), function (btn) {
      btn.addEventListener("click", function () { openForm(btn.getAttribute("data-edit")); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-del]"), function (btn) {
      btn.addEventListener("click", function () { askDelete(btn.getAttribute("data-del")); });
    });

    var exp = root.querySelector("#gradesExport");
    if (exp) {
      exp.addEventListener("click", function () {
        var rows = filtered();
        if (!rows.length) { App.toast("common.noData", "info"); return; }
        App.exportCsv("educore-grades.csv",
          [
            { label: t("common.student"), value: function (g) { return DB.studentName(g.studentId); } },
            { label: t("common.group"), value: function (g) { return DB.groupName(g.groupId); } },
            { label: t("common.type"), value: function (g) { return t("type." + g.type); } },
            { label: t("common.score"), value: function (g) { return g.score + "/" + g.maxScore; } },
            { label: t("common.date"), value: function (g) { return g.date; } },
            { label: t("common.comment"), value: function (g) { return g.comment; } }
          ],
          rows);
        App.toast("common.saved", "success");
      });
    }
  }

  function studentOptions(groupId, selected) {
    return App.options(DB.groupStudents(groupId), selected, "id", "name");
  }

  function openForm(id) {
    var grade = id ? Store.find("grades", id) : null;
    var groups = DB.groups();
    if (!groups.length) { App.toast("attendance.noGroup", "warning"); return; }

    var groupId = grade ? grade.groupId : (ui.groupId || groups[0].id);
    var students = DB.groupStudents(groupId);
    if (!students.length) {
      App.toast("groups.emptyStudents", "warning");
      return;
    }

    App.modal({
      title: grade ? t("grades.edit") : t("grades.add"),
      sub: t("grades.sub"),
      icon: "fa-star",
      iconTone: "info",
      body:
        '<div class="form-grid">' +
          App.field(t("common.group"), '<select class="select" name="groupId">' + App.options(groups, groupId, "id", "name") + "</select>", { required: true, name: "groupId" }) +
          App.field(t("grades.studentLabel"), '<select class="select" name="studentId">' + studentOptions(groupId, grade ? grade.studentId : students[0].id) + "</select>", { required: true, name: "studentId" }) +
          App.field(t("grades.typeLabel"), '<select class="select" name="type">' +
            TYPES.map(function (type) {
              return '<option value="' + type + '"' + (grade && grade.type === type ? " selected" : "") + ">" + esc(t("type." + type)) + "</option>";
            }).join("") +
          "</select>", { name: "type" }) +
          App.field(t("common.date"), '<input class="input" name="date" type="date" value="' + esc(grade ? grade.date : U.todayISO()) + '">', { name: "date" }) +
          App.field(t("grades.scoreLabel"), '<input class="input" name="score" type="number" min="0" max="100" value="' + (grade ? grade.score : 80) + '">', { required: true, name: "score" }) +
          App.field(t("homework.maxScore"), '<input class="input" name="maxScore" type="number" min="1" max="100" value="' + (grade ? grade.maxScore : 100) + '">', { name: "maxScore" }) +
          App.field(t("common.comment"), '<textarea class="textarea" name="comment" placeholder="' + esc(t("grades.commentPlaceholder")) + '">' + esc(grade ? grade.comment : "") + "</textarea>", { name: "comment", span2: true }) +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.cancel")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="saveGrade"><i class="fa-solid fa-check"></i>' + esc(t("common.save")) + "</button>",
      onMount: function (layer) {
        var groupSelect = layer.querySelector('[name="groupId"]');
        var studentSelect = layer.querySelector('[name="studentId"]');
        groupSelect.addEventListener("change", function () {
          studentSelect.innerHTML = studentOptions(groupSelect.value, null);
        });
        layer.querySelector("#saveGrade").addEventListener("click", function () { save(layer, id); });
      }
    });
  }

  function save(layer, id) {
    App.clearErrors(layer);
    var groupId = App.value(layer, "groupId");
    var studentId = App.value(layer, "studentId");
    var score = Number(App.value(layer, "score"));
    var maxScore = Number(App.value(layer, "maxScore")) || 100;

    var ok = true;
    if (!groupId) { App.fieldError(layer, "groupId", t("common.required")); ok = false; }
    if (!studentId) { App.fieldError(layer, "studentId", t("common.required")); ok = false; }
    if (isNaN(score) || score < 0 || score > maxScore) {
      App.fieldError(layer, "score", t("common.required"));
      ok = false;
    }
    if (!ok) return;

    var group = DB.findGroup(groupId);
    var payload = {
      studentId: studentId,
      groupId: groupId,
      teacherId: group ? group.teacherId : null,
      type: App.value(layer, "type") || "test",
      score: Math.round(score),
      maxScore: maxScore,
      comment: App.value(layer, "comment"),
      date: App.value(layer, "date") || U.todayISO()
    };

    if (id) {
      Store.update("grades", id, payload);
      App.toast("grades.updated", "success");
    } else {
      payload.createdAt = new Date().toISOString();
      Store.insert("grades", payload);
      App.toast("grades.created", "success");
    }
    Store.commit("grades");
    App.closeModal();
    App.refresh();
  }

  function askDelete(id) {
    App.confirm({
      title: t("grades.deleteTitle"),
      text: t("grades.deleteMsg"),
      confirmLabel: t("common.delete"),
      onConfirm: function () {
        Store.remove("grades", id);
        Store.commit("grades");
        App.toast("common.deleted", "success");
        App.refresh();
      }
    });
  }

  global.Views = global.Views || {};
  global.Views.grades = {
    title: "grades.title",
    sub: "grades.sub",
    render: render,
    onAdd: function () { openForm(); }
  };
})(window);
