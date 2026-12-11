/* ============================================================
   EDUCORE — Teachers management view (full CRUD)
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

  var ui = { q: "" };

  function filtered() {
    var q = ui.q.toLowerCase();
    return DB.teachers().filter(function (item) {
      if (!q) return true;
      return (item.name + " " + item.subject + " " + item.email + " " + item.phone).toLowerCase().indexOf(q) !== -1;
    });
  }

  function render(root) {
    var rows = filtered();
    var totalStudents = DB.students().length;

    root.innerHTML =
      '<div class="page-title">' +
        "<div><h2>" + esc(t("teachers.title")) + "</h2><p>" + esc(t("teachers.sub")) + "</p></div>" +
        '<div class="page-actions">' +
          '<button class="btn btn-primary" type="button" id="addTeacher"><i class="fa-solid fa-user-plus"></i>' + esc(t("teachers.add")) + "</button>" +
        "</div>" +
      "</div>" +

      '<div class="card">' +
        '<div class="table-toolbar">' +
          '<div class="search-box"><i class="fa-solid fa-magnifying-glass"></i>' +
            '<input type="search" id="teacherSearch" placeholder="' + esc(t("common.searchPlaceholder")) + '" value="' + esc(ui.q) + '"></div>' +
          '<div class="spacer"></div>' +
          '<span class="chip"><i class="fa-solid fa-chalkboard-user"></i>' + DB.teachers().length + "</span>" +
          '<span class="chip"><i class="fa-solid fa-users"></i>' + totalStudents + "</span>" +
        "</div>" +

        (rows.length
          ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
              "<th>" + esc(t("common.teacher")) + "</th>" +
              "<th>" + esc(t("common.subject")) + "</th>" +
              "<th>" + esc(t("common.phone")) + "</th>" +
              "<th>" + esc(t("teachers.groupsCount")) + "</th>" +
              "<th>" + esc(t("teachers.studentsCount")) + "</th>" +
              "<th>" + esc(t("teachers.experience")) + "</th>" +
              '<th style="text-align:right">' + esc(t("common.actions")) + "</th>" +
            "</tr></thead><tbody>" +
            rows.map(function (teacher) {
              var groups = DB.teacherGroups(teacher.id);
              var students = DB.teacherStudents(teacher.id);
              return (
                "<tr>" +
                  '<td><div class="student-cell">' + U.avatar(teacher.name, "sm") +
                    '<div class="txt" style="min-width:0"><div class="cell-strong truncate">' + esc(teacher.name) + "</div>" +
                    '<div class="list-sub truncate">' + esc(teacher.email) + "</div></div></div></td>" +
                  '<td><span class="badge badge-purple plain">' + esc(teacher.subject) + "</span></td>" +
                  '<td class="text-sm nowrap">' + esc(teacher.phone) + "</td>" +
                  '<td><span class="badge badge-blue">' + groups.length + "</span></td>" +
                  '<td><span class="badge badge-gray plain">' + students.length + "</span></td>" +
                  '<td class="text-sm nowrap">' + teacher.experience + " " + esc(t("common.years")) + "</td>" +
                  '<td><div class="cell-actions">' +
                    '<button class="btn-icon" type="button" data-view="' + teacher.id + '" title="' + esc(t("common.view")) + '"><i class="fa-regular fa-eye"></i></button>' +
                    '<button class="btn-icon" type="button" data-edit="' + teacher.id + '" title="' + esc(t("common.edit")) + '"><i class="fa-solid fa-pen"></i></button>' +
                    '<button class="btn-icon danger" type="button" data-del="' + teacher.id + '" title="' + esc(t("common.delete")) + '"><i class="fa-solid fa-trash"></i></button>' +
                  "</div></td>" +
                "</tr>"
              );
            }).join("") +
            "</tbody></table></div>"
          : App.empty(t("common.noData"))) +

        '<div class="table-foot"><span class="info">' + rows.length + " " + esc(t("common.of")) + " " + DB.teachers().length + "</span></div>" +
      "</div>";

    bind(root);
  }

  function bind(root) {
    var search = root.querySelector("#teacherSearch");
    if (search) {
      search.addEventListener("input", U.debounce(function () {
        ui.q = search.value;
        App.refresh();
      }, 220));
    }
    var add = root.querySelector("#addTeacher");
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
    var teacher = DB.findTeacher(id);
    if (!teacher) return;
    var groups = DB.teacherGroups(id);
    var students = DB.teacherStudents(id);
    var avg = groups.length ? Math.round(U.avg(groups, function (g) { return DB.groupAverage(g.id); })) : 0;

    App.modal({
      title: teacher.name,
      sub: teacher.subject,
      size: "modal-lg",
      icon: "fa-chalkboard-user",
      iconTone: "info",
      body:
        '<div class="detail-grid">' +
          '<div class="detail-item"><div class="k">' + esc(t("common.subject")) + '</div><div class="v">' + esc(teacher.subject) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("common.phone")) + '</div><div class="v">' + esc(teacher.phone) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("common.email")) + '</div><div class="v">' + esc(teacher.email) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("teachers.experience")) + '</div><div class="v">' + teacher.experience + " " + esc(t("common.years")) + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("teachers.groupsCount")) + '</div><div class="v">' + groups.length + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("teachers.studentsCount")) + '</div><div class="v">' + students.length + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("common.average")) + '</div><div class="v">' + avg + "</div></div>" +
          '<div class="detail-item"><div class="k">' + esc(t("common.status")) + '</div><div class="v">' + esc(DB.statusMeta("record", teacher.status).label) + "</div></div>" +
        "</div>" +
        (teacher.bio ? '<div class="detail-section"><h4>' + esc(t("common.readMore")) + '</h4><p class="text-sm text-soft">' + esc(teacher.bio) + "</p></div>" : "") +
        '<div class="detail-section">' +
          "<h4>" + esc(t("teachers.groupsCount")) + "</h4>" +
          (groups.length
            ? '<div class="list">' + groups.map(function (g) {
                return (
                  '<div class="list-item" style="padding-left:0;padding-right:0">' +
                    '<div class="grow"><div class="list-title">' + esc(g.name) + "</div>" +
                    '<div class="list-sub">' + esc(g.startTime) + "–" + esc(g.endTime) + " · " + esc(t("common.room")) + " " + esc(g.room) + "</div></div>" +
                    '<span class="badge badge-gray plain">' + DB.groupStudents(g.id).length + " " + esc(t("dash.studentsShort")) + "</span>" +
                    App.badge("record", g.status) +
                  "</div>"
                );
              }).join("") + "</div>"
            : '<p class="text-sm text-muted">' + esc(t("teachers.noGroups")) + "</p>") +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.close")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="teacherEdit"><i class="fa-solid fa-pen"></i>' + esc(t("common.edit")) + "</button>",
      onMount: function (layer) {
        var edit = layer.querySelector("#teacherEdit");
        if (edit) edit.addEventListener("click", function () { App.closeModal(); openForm(id); });
      }
    });
  }

  function openForm(id) {
    var teacher = id ? DB.findTeacher(id) : null;

    App.modal({
      title: teacher ? t("teachers.edit") : t("teachers.add"),
      sub: t("teachers.sub"),
      icon: "fa-chalkboard-user",
      iconTone: "info",
      body:
        '<div class="form-grid">' +
          App.field(t("common.name"), '<input class="input" name="name" type="text" value="' + esc(teacher ? teacher.name : "") + '" autocomplete="off">', { required: true, name: "name" }) +
          App.field(t("common.subject"), '<input class="input" name="subject" type="text" value="' + esc(teacher ? teacher.subject : "") + '" autocomplete="off">', { required: true, name: "subject" }) +
          App.field(t("common.email"), '<input class="input" name="email" type="email" value="' + esc(teacher ? teacher.email : "") + '" autocomplete="off">', { name: "email" }) +
          App.field(t("common.phone"), '<input class="input" name="phone" type="text" value="' + esc(teacher ? teacher.phone : "") + '" autocomplete="off">', { name: "phone" }) +
          App.field(t("teachers.experience") + " (" + t("common.years") + ")", '<input class="input" name="experience" type="number" min="0" max="60" value="' + (teacher ? teacher.experience : 1) + '">', { name: "experience" }) +
          App.field(t("common.status"), '<select class="select" name="status">' +
            '<option value="active"' + (!teacher || teacher.status === "active" ? " selected" : "") + ">" + esc(t("status.active")) + "</option>" +
            '<option value="inactive"' + (teacher && teacher.status === "inactive" ? " selected" : "") + ">" + esc(t("status.inactive")) + "</option>" +
          "</select>", { name: "status" }) +
          App.field(t("common.notes"), '<textarea class="textarea" name="bio">' + esc(teacher ? teacher.bio : "") + "</textarea>", { name: "bio", span2: true }) +
        "</div>",
      foot:
        '<button class="btn left" type="button" data-modal-close>' + esc(t("common.cancel")) + "</button>" +
        '<button class="btn btn-primary" type="button" id="saveTeacher"><i class="fa-solid fa-check"></i>' + esc(t("common.save")) + "</button>",
      onMount: function (layer) {
        layer.querySelector("#saveTeacher").addEventListener("click", function () { save(layer, id); });
      }
    });
  }

  function save(layer, id) {
    App.clearErrors(layer);
    var name = App.value(layer, "name");
    var subject = App.value(layer, "subject");
    var email = App.value(layer, "email");
    var ok = true;
    if (!name) { App.fieldError(layer, "name", t("common.required")); ok = false; }
    if (!subject) { App.fieldError(layer, "subject", t("common.required")); ok = false; }
    if (email && !App.isEmail(email)) { App.fieldError(layer, "email", t("common.invalidEmail")); ok = false; }
    if (!ok) return;

    var payload = {
      name: name,
      subject: subject,
      email: email,
      phone: App.value(layer, "phone"),
      experience: Math.max(0, Number(App.value(layer, "experience")) || 0),
      status: App.value(layer, "status") || "active",
      bio: App.value(layer, "bio")
    };

    if (id) {
      Store.update("teachers", id, payload);
      App.toast("teachers.updated", "success");
    } else {
      payload.joinedAt = U.todayISO();
      Store.insert("teachers", payload);
      App.toast("teachers.created", "success");
    }
    Store.commit("teachers");
    App.closeModal();
    App.refresh();
  }

  function askDelete(id) {
    var teacher = DB.findTeacher(id);
    if (!teacher) return;
    if (DB.teacherGroups(id).length) {
      App.toast("teachers.hasGroups", "warning");
      return;
    }
    App.confirm({
      title: t("teachers.deleteTitle"),
      text: t("teachers.deleteMsg"),
      confirmLabel: t("common.delete"),
      onConfirm: function () {
        Store.remove("teachers", id);
        Store.removeWhere("homework", function (h) { return h.teacherId === id; });
        Store.commit("teachers");
        App.toast("common.deleted", "success");
        App.refresh();
      }
    });
  }

  global.Views = global.Views || {};
  global.Views.teachers = {
    title: "teachers.title",
    sub: "teachers.sub",
    render: render
  };
})(window);
