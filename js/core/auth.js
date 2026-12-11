/* ============================================================
   EDUCORE — Authentication & session (global: Auth)
   ============================================================ */
(function (global) {
  "use strict";
  var S = global.Store;

  var LOCAL_KEY = "educore.session.v1";
  var TEMP_KEY = "educore.session.temp";

  var ROLE_PASSWORDS = {
    teacher: "teacher123",
    student: "student123",
    parent: "parent123"
  };

  function accounts() {
    var db = S.get();
    var list = [];
    var admin = (db.settings && db.settings.admin) || { name: "Administrator", email: "admin@educore.uz", password: "admin123" };
    list.push({
      role: "admin",
      refId: "admin",
      name: admin.name,
      email: admin.email,
      phone: db.settings.phone,
      password: admin.password || "admin123"
    });

    db.teachers.forEach(function (t) {
      list.push({ role: "teacher", refId: t.id, name: t.name, email: t.email, phone: t.phone, password: ROLE_PASSWORDS.teacher, subject: t.subject });
    });
    db.students.forEach(function (st) {
      list.push({ role: "student", refId: st.id, name: st.name, email: st.email, phone: st.phone, password: ROLE_PASSWORDS.student });
    });
    db.parents.forEach(function (p) {
      list.push({ role: "parent", refId: p.id, name: p.name, email: p.email, phone: p.phone, password: ROLE_PASSWORDS.parent });
    });
    return list;
  }

  function normalize(value) {
    return String(value || "").trim().toLowerCase();
  }

  function login(identifier, password, remember) {
    var id = normalize(identifier);
    var pwd = String(password || "");
    if (!id || !pwd) {
      return { ok: false, error: "empty" };
    }

    /* Demo shortcuts */
    var aliasRole = { "teacher@educore.uz": "teacher", "student@educore.uz": "student", "parent@educore.uz": "parent" }[id];
    var all = accounts();
    var account = null;

    if (id === "admin" || id === "administrator") {
      account = all.find(function (a) { return a.role === "admin"; });
    } else if (aliasRole) {
      account = all.find(function (a) { return a.role === aliasRole; });
    } else {
      account = all.find(function (a) {
        return normalize(a.email) === id || normalize(a.phone).replace(/\s+/g, "") === id.replace(/\s+/g, "");
      });
    }

    if (!account || account.password !== pwd) {
      return { ok: false, error: "invalid" };
    }

    var session = {
      role: account.role,
      refId: account.refId,
      name: account.name,
      email: account.email,
      loginAt: new Date().toISOString()
    };
    saveSession(session, remember);
    return { ok: true, session: session };
  }

  function saveSession(session, remember) {
    try {
      if (remember) {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(session));
        sessionStorage.removeItem(TEMP_KEY);
      } else {
        sessionStorage.setItem(TEMP_KEY, JSON.stringify(session));
        localStorage.removeItem(LOCAL_KEY);
      }
    } catch (e) {
      console.error("Sessiyani saqlashda xatolik", e);
    }
  }

  function session() {
    try {
      var raw = localStorage.getItem(LOCAL_KEY) || sessionStorage.getItem(TEMP_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function record() {
    var s = session();
    if (!s) return null;
    if (s.role === "admin") {
      var settings = S.get().settings;
      return {
        id: "admin",
        role: "admin",
        name: (settings.admin && settings.admin.name) || s.name,
        email: (settings.admin && settings.admin.email) || s.email,
        phone: settings.phone
      };
    }
    if (s.role === "teacher") return global.DB.findTeacher(s.refId);
    if (s.role === "student") return global.DB.findStudent(s.refId);
    if (s.role === "parent") return global.DB.findParent(s.refId);
    return null;
  }

  function requireRole() {
    var s = session();
    if (!s) {
      location.replace("index.html");
      return null;
    }
    return s;
  }

  function logout() {
    try {
      localStorage.removeItem(LOCAL_KEY);
      sessionStorage.removeItem(TEMP_KEY);
    } catch (e) {}
    location.replace("index.html");
  }

  function can(role, view) {
    var access = {
      admin: ["dashboard", "students", "teachers", "groups", "attendance", "grades", "payments", "homework", "schedule", "reports", "settings", "announcements"],
      teacher: ["dashboard", "groups", "students", "attendance", "grades", "homework", "schedule", "announcements", "profile"],
      student: ["dashboard", "profile", "grades", "attendance", "homework", "schedule"],
      parent: ["dashboard", "children", "attendance", "grades", "homework", "payments", "announcements", "profile"]
    };
    return (access[role] || []).indexOf(view) !== -1;
  }

  global.Auth = {
    accounts: accounts,
    login: login,
    session: session,
    record: record,
    requireRole: requireRole,
    logout: logout,
    can: can,
    ROLE_PASSWORDS: ROLE_PASSWORDS
  };
})(window);
