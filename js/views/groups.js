/* ============================================================
   EDUCORE — Groups view (cards, full CRUD, group details)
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

  var ui = { q: "", teacher: "" };

  function filtered() {
    var q = ui.q.toLowerCase();
    return DB.groups().filter(function (g) {
      if (ui.teacher && g.teacherId !== ui.teacher) return false;
      if (!q) return true;
      return (g.name + " " + g.subject + " " + g.room + " " + DB.teacherName(g.teacherId)).toLowerCase().indexOf(q) !== -1;
    });
  }

  function dayNames(g) {
    return (g.days || []).slice().sort().map(function (d) { return U.weekdayName(d); }).join(", ");
  }

  function render(root) {
    var rows = filtered();
    var teachers = DB.teachers();
    var totalStudents = DB.students().length;

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("groups.title")) + "</h2><p>" + esc(t("groups.sub")) + "</p></div>" +
        '<div class="page-actions">' +
          '<a class="btn" href="#/schedule"><i class="fa-solid fa-calendar-days"></i>' + esc(t("dash.viewSchedule")) + "</a>" +
          '<button class="btn btn-primary" type="button" id="addGroup"><i class="fa-solid fa-plus"></i>' + esc(t("groups.add")) + "</button>" +
        "</div>" +
      "</div>" +

      '<div class="card mb-16">' +
        '<div class="table-toolbar" style="padding:16px 22px">' +
          '<div class="search-box"><i class="fa-solid fa-magnifying-glass"></i>' +
            '<input type="search" id="groupSearch" placeholder="' + esc(t("common.searchPlaceholder")) + '" value="' + esc(ui.q) + '"></div>' +
          '<select class="select" id="groupTeacherFilter" style="width:auto;min-width:200px">' +
            '<option value="">' + esc(t("common.allTeachers")) + "</option>" +
            App.options(teachers, ui.teacher, "id", "name") +
          "</select>" +
          '<div class="spacer"></div>' +
          '<span class="chip"><i class="fa-solid fa-layer-group"></i>' + rows.length + "</span>" +
          '<span class="chip"><i class="fa-solid fa-users"></i>' + totalStudents + "</span>" +
        "</div>" +
      "</div>" +

      (rows.length
        ? '<div class="grid grid-3">' + rows.map(card).join("") + "</div>"
        : '<div class="card">' + App.empty(t("common.noData")) + "</div>");

    bind(root);
  }

  function card(g) {
    var students = DB.groupStudents(g.id);
    var capacity = Number(g.capacity) || 16;
    var pct = Math.min(100, Math.round((students.length / capacity) * 100));
    var avg = DB.groupAverage(g.id);
    var att = DB.groupAttendanceRate(g.id);
    var full = students.length >= capacity;

    return (
      '<div class="card group-card">' +
        '<div class="card-head">' +
          '<div style="min-width:0">' +
            '<h3 class="truncate">' + esc(g.name) + "</h3>" +
            '<p class="truncate">' + esc(g.subject) + " · " + esc(DB.teacherName(g.teacherId)) + "</p>" +
          "</div>" +
          App.badge("record", g.status) +
        "</div>" +
        '<div class="card-body">' +
          '<div class="group-meta">' +
            '<span class="chip"><i class="fa-regular fa-clock"></i>' + esc(g.startTime) + "–" + esc(g.endTime) + "</span>" +
            '<span class="chip"><i class="fa-solid fa-door-open"></i>' + esc(g.room) + "</span>" +
          "</div>" +
          '<div class="list-sub mb-16" style="font-size:0.72rem">' + esc(dayNames(g)) + "</div>" +
          '<div class="progress-row">' +
            '<div class="progress"><div class="progress-bar ' + (full ? "amber" : "") + '" style="width:' + pct + '%"></div></div>' +
            '<span class="progress-val">' + students.length + "/" + capacity + "</span>" +
          "</div>" +
          '<div class="row" style="justify-content:space-between;margin-top:14px">' +
            '<span class="text-xs text-muted">' + esc(t("common.monthlyFee")) + "</span>" +
            '<span class="text-sm fw-700">' + U.money(g.monthlyFee) + "</span>" +
          "</div>" +
          '<div class="row" style="justify-content:space-between;margin-top:6px">' +
            '<span class="text-xs text-muted">' + esc(t("groups.avgScore")) + "</span>" +
            '<span class="row" style="gap:6px"><span class="badge ' + App.scoreClass(avg, 100) + '">' + avg + '</span>' +
            '<span class="badge badge-gray plain">' + att + "%</span></span>" +
          "</div>" +
        "</div>" +
        '<div class="card-foot">' +
          '<button class="btn btn-sm btn-ghost" type="button" data-view="' + g.id + '">' +
            '<i class="fa-regular fa-eye"></i>' + esc(t("common.details")) +
          "</button>" +
          '<div class="group-actions">' +
            '<button class="btn-icon" type="button" data-edit="' + g.id + '" title="' + esc(t("common.edit")) + '"><i class="fa-solid fa-pen"></i></button>' +
            '<button class="btn-icon danger" type="button" data-del="' + g.id + '" title="' + esc(t("common.delete")) + '"><i class="fa-solid fa-trash"></i></button>' +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function bind(root) {
    var search = root.querySelector("#groupSearch");
    if (search) {
      search.addEventListener("input", U.debounce(function () {
        ui.q = search.value;
        App.refresh();
      }, 220));
    }
    var tf = root.querySelector("#groupTeacherFilter");
    if (tf) tf.addEventListener("change", function () { ui.teacher = tf.value; App.refresh(); });
    var add = root.querySelector("#addGroup");
    if (add) add.addEventListener("click", function () { openForm(); });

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

  function openDetail(id) {
    var g = DB.findGroup(id);
    if (!g) return;
    var students = DB.groupStudents(id);
    var att = DB.groupAttendanceRate(id);
    var avg = DB.groupAverage(id);
    var homework = DB.homeworkForGroup(id);

    App.modal({
      title: g.name,
      sub: g.subject + " · " + t("common.room") + " " + g.room,
      size: "modal-lg",
      icon: "fa-layer-group",
      iconTone: "info",
      body:
        '<div class="detail-grid">' +
          '<div class="detail-item"><div class="k">' + esc(t("common.teacher")) + '</div><div class="v">' + esc(DB.teacherName(g.teacherId)) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("groups.daysLabel")) + '</div><div class="v">' + esc(dayNames(g)) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("groups.timeLabel")) + '</div><div class="v">' + esc(g.startTime) + "–" + esc(g.endTime) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("common.monthlyFee")) + '</div><div class="v">' + U.money(g.monthlyFee) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("groups.enrollment")) + '</div><div class="v">' + students.length + " / " + g.capacity + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("groups.avgScore")) + '</div><div class="v">' + avg + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("groups.attendance")) + '</div><div class="v">' + att + "%</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("common.status")) + '</div><div class="v">' + esc(DB.statusMeta("record", g.status).label) + "</div></div>" +
        "</div>" +
        (g.description ? '<div class="detail-section"><h4>' + esc(t("common.readMore")) + '</h4><p class="text-sm text-soft">' + esc(g.description) + "</p></div>" : "") +
        '<div class="detail-section">' +
          "<h4>" + esc(t("groups.studentsList")) + " (" + students.length + ")</h4>" +
          (students.length
            ? '<div class="list">' + students.map(function (s) {
                var summary = DB.attendanceSummary(s.id);
                return (
                  '<div class="list-item" style="padding-left:0;padding-right:0">' +
                    '<div class="student-cell grow">' + U.avatar(s.name, "sm") +
                      '<div class="txt"><div class="list-title truncate">' + esc(s.name) + "</div>" +
                      '<div class="list-sub">' + summary.rate + "% " + esc(t("common.progress")) + "</div></div></div>" +
                    '<span class="badge ' + App.scoreClass(DB.studentAverage(s.id), 100) + '">' + DB.studentAverage(s.id) + "</span>" +
                  "</div>"
                );
              }).join("") + "</div>"
            : '<p class="text-sm text-muted">' + esc(t("groups.emptyStudents")) + "</p>") +
        "</div>" +
        '<div class="detail-section">' +
          "<h4>" + esc(t("common.homework")) + " (" + homework.length + ")</h4>" +
          (homework.length
            ? '<div class="list">' + homework.slice(0, 3).map(function (h) {
                return (
                  '<div class="list-item" style="padding-left:0;padding-right:0">' +
                    '<div class="grow"><div class="list-title truncate">' + esc(h.title) + "</div>" +
                    '<div class="list-sub">' + esc(t("common.due")) + ": " + esc(U.formatDate(h.dueDate)) + "</div></div>" +
                    '<span class="badge badge-gray plain">' + DB.submissionsFor(h.id).length + "</span>" +
                  "</div>"
                );
              }).join("") + "</div>"
            : '<p class="text-sm text-muted">' + esc(t("dash.noHomework")) + "</p>") +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.close")) + "</button>" +
        '<a class="btn" href="#/attendance">' + esc(t("nav.attendance")) + "</a>" +
        '<button class="btn btn-primary" type="button" id="groupEdit"><i class="fa-solid fa-pen"></i>' + esc(t("common.edit")) + "</button>",
      onMount: function (layer) {
        layer.querySelector("#groupEdit").addEventListener("click", function () { App.closeModal(); openForm(id); });
      }
    });
  }

  function dayCheckboxes(selected) {
    return (
      '<div class="row" style="gap:6px">' +
        [1, 2, 3, 4, 5, 6].map(function (d) {
          var on = (selected || []).indexOf(d) !== -1;
          return (
            '<label class="checkbox-row" style="border:1px solid var(--border);border-radius:9px;padding:7px 10px">' +
              '<input type="checkbox" name="day-' + d + '"' + (on ? " checked" : "") + ">" +
              "<span>" + esc(U.weekdayName(d)) + "</span>" +
            "</label>"
          );
        }).join("") +
      "</div>"
    );
  }

  function openForm(id) {
    var group = id ? DB.findGroup(id) : null;
    var teachers = DB.teachers();
    if (!teachers.length) {
      App.toast("teachers.title", "warning");
      return;
    }

    App.modal({
      title: group ? t("groups.edit") : t("groups.add"),
      sub: t("groups.sub"),
      icon: "fa-layer-group",
      iconTone: "info",
      body:
        '<div class="form-grid">' +
          App.field(t("groups.nameLabel"), '<input class="input" name="name" type="text" value="' + esc(group ? group.name : "") + '">', { required: true, name: "name" }) +
          App.field(t("groups.subjectLabel"), '<input class="input" name="subject" type="text" value="' + esc(group ? group.subject : "") + '">', { required: true, name: "subject" }) +
          App.field(t("groups.teacherLabel"), '<select class="select" name="teacherId">' + App.options(teachers, group ? group.teacherId : teachers[0].id, "id", "name") + "</select>", { required: true, name: "teacherId" }) +
          App.field(t("groups.roomLabel"), '<input class="input" name="room" type="text" value="' + esc(group ? group.room : "") + '">', { name: "room" }) +
          App.field(t("groups.timeLabel"), '<div class="row" style="gap:8px;flex-wrap:nowrap">' +
            '<input class="input" name="startTime" type="time" value="' + esc(group ? group.startTime : "09:00") + '">' +
            '<input class="input" name="endTime" type="time" value="' + esc(group ? group.endTime : "10:30") + '">' +
          "</div>", { span2: true, name: "time" }) +
          App.field(t("groups.daysLabel"), dayCheckboxes(group ? group.days : [1, 3, 5]), { span2: true, name: "days" }) +
          App.field(t("groups.feeLabel"), '<input class="input" name="monthlyFee" type="number" min="0" step="1000" value="' + (group ? group.monthlyFee : 500000) + '">', { name: "monthlyFee" }) +
          App.field(t("groups.capacityLabel"), '<input class="input" name="capacity" type="number" min="1" max="100" value="' + (group ? group.capacity : 16) + '">', { name: "capacity" }) +
          App.field(t("common.status"), '<select class="select" name="status">' +
            '<option value="active"' + (!group || group.status === "active" ? " selected" : "") + ">" + esc(t("status.active")) + "</option>" +
            '<option value="paused"' + (group && group.status === "paused" ? " selected" : "") + ">" + esc(t("status.paused")) + "</option>" +
            '<option value="inactive"' + (group && group.status === "inactive" ? " selected" : "") + ">" + esc(t("status.inactive")) + "</option>" +
          "</select>", { name: "status" }) +
          App.field(t("common.notes"), '<textarea class="textarea" name="description">' + esc(group ? group.description : "") + "</textarea>", { name: "description", span2: true }) +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.cancel")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="saveGroup"><i class="fa-solid fa-check"></i>' + esc(t("common.save")) + "</button>",
      onMount: function (layer) {
        layer.querySelector("#saveGroup").addEventListener("click", function () { save(layer, id); });
      }
    });
  }

  function save(layer, id) {
    App.clearErrors(layer);
    var name = App.value(layer, "name");
    var subject = App.value(layer, "subject");
    var teacherId = App.value(layer, "teacherId");
    var startTime = App.value(layer, "startTime");
    var endTime = App.value(layer, "endTime");

    var days = [];
    [1, 2, 3, 4, 5, 6].forEach(function (d) {
      if (App.checked(layer, "day-" + d)) days.push(d);
    });

    var ok = true;
    if (!name) { App.fieldError(layer, "name", t("common.required")); ok = false; }
    if (!subject) { App.fieldError(layer, "subject", t("common.required")); ok = false; }
    if (!teacherId) { App.fieldError(layer, "teacherId", t("common.required")); ok = false; }
    if (!days.length) { App.fieldError(layer, "days", t("common.required")); ok = false; }
    if (!startTime || !endTime) { App.fieldError(layer, "time", t("common.required")); ok = false; }
    if (!ok) return;

    var payload = {
      name: name,
      subject: subject,
      teacherId: teacherId,
      room: App.value(layer, "room"),
      startTime: startTime,
      endTime: endTime,
      days: days,
      monthlyFee: Math.max(0, Number(App.value(layer, "monthlyFee")) || 0),
      capacity: Math.max(1, Number(App.value(layer, "capacity")) || 16),
      status: App.value(layer, "status") || "active",
      description: App.value(layer, "description")
    };

    if (id) {
      Store.update("groups", id, payload);
      App.toast("groups.updated", "success");
    } else {
      Store.insert("groups", payload);
      App.toast("groups.created", "success");
    }
    Store.commit("groups");
    App.closeModal();
    App.refresh();
  }

  function askDelete(id) {
    var g = DB.findGroup(id);
    if (!g) return;
    if (DB.groupStudents(id).length) {
      App.toast("groups.hasStudents", "warning");
      return;
    }
    App.confirm({
      title: t("groups.deleteTitle"),
      text: t("groups.deleteMsg"),
      confirmLabel: t("common.delete"),
      onConfirm: function () {
        Store.remove("groups", id);
        Store.removeWhere("attendance", function (a) { return a.groupId === id; });
        Store.removeWhere("grades", function (gr) { return gr.groupId === id; });
        Store.removeWhere("payments", function (p) { return p.groupId === id; });
        Store.removeWhere("homework", function (h) { return h.groupId === id; });
        Store.commit("groups");
        App.toast("common.deleted", "success");
        App.refresh();
      }
    });
  }

  global.Views = global.Views || {};
  global.Views.groups = {
    title: "groups.title",
    sub: "groups.sub",
    render: render
  };
})(window);
