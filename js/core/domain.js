/* ============================================================
   EDUCORE — Domain helpers over the store (global: DB)
   ============================================================ */
(function (global) {
  "use strict";

  var U = global.U;
  var S = global.Store;

  function T(key, fallback) {
    return global.I18n ? global.I18n.t(key, fallback) : fallback;
  }

  function data() { return S.get(); }
  function students() { return data().students; }
  function teachers() { return data().teachers; }
  function groups() { return data().groups; }
  function parents() { return data().parents; }
  function attendance() { return data().attendance; }
  function grades() { return data().grades; }
  function payments() { return data().payments; }
  function homework() { return data().homework; }
  function submissions() { return data().submissions; }
  function announcements() { return data().announcements; }

  function findStudent(id) { return S.find("students", id); }
  function findTeacher(id) { return S.find("teachers", id); }
  function findGroup(id) { return S.find("groups", id); }
  function findParent(id) { return S.find("parents", id); }

  function studentName(id) {
    var s = findStudent(id);
    return s ? newName(s) : "—";
  }
  function newName(person) {
    if (!person) return "—";
    return person.name || [person.firstName, person.lastName].filter(Boolean).join(" ");
  }
  function teacherName(id) {
    var t = findTeacher(id);
    return t ? t.name : "—";
  }
  function groupName(id) {
    var g = findGroup(id);
    return g ? g.name : "—";
  }
  function parentName(id) {
    var p = findParent(id);
    return p ? p.name : "—";
  }

  function groupStudents(groupId) {
    return students().filter(function (s) { return s.groupId === groupId; });
  }
  function teacherGroups(teacherId) {
    return groups().filter(function (g) { return g.teacherId === teacherId; });
  }
  function teacherStudents(teacherId) {
    var ids = teacherGroups(teacherId).map(function (g) { return g.id; });
    return students().filter(function (s) { return ids.indexOf(s.groupId) !== -1; });
  }
  function parentChildren(parentId) {
    return students().filter(function (s) { return s.parentId === parentId; });
  }

  function attendanceFor(filter) {
    return attendance().filter(function (a) {
      if (filter.studentId && a.studentId !== filter.studentId) return false;
      if (filter.groupId && a.groupId !== filter.groupId) return false;
      if (filter.date && a.date !== filter.date) return false;
      if (filter.from && a.date < filter.from) return false;
      if (filter.to && a.date > filter.to) return false;
      if (filter.status && a.status !== filter.status) return false;
      return true;
    });
  }

  function attendanceSummary(studentId) {
    var rows = attendanceFor({ studentId: studentId });
    var present = rows.filter(function (r) { return r.status === "present"; }).length;
    var late = rows.filter(function (r) { return r.status === "late"; }).length;
    var absent = rows.filter(function (r) { return r.status === "absent"; }).length;
    return {
      total: rows.length,
      present: present,
      late: late,
      absent: absent,
      rate: rows.length ? Math.round(((present + late) / rows.length) * 100) : 0
    };
  }

  function groupAttendanceRate(groupId) {
    var rows = attendanceFor({ groupId: groupId });
    if (!rows.length) return 0;
    var good = rows.filter(function (r) { return r.status !== "absent"; }).length;
    return Math.round((good / rows.length) * 100);
  }

  function todayAttendance() {
    var rows = attendanceFor({ date: U.todayISO() });
    var present = rows.filter(function (r) { return r.status === "present"; }).length;
    var late = rows.filter(function (r) { return r.status === "late"; }).length;
    var absent = rows.filter(function (r) { return r.status === "absent"; }).length;
    return {
      total: rows.length,
      present: present,
      late: late,
      absent: absent,
      rate: rows.length ? Math.round(((present + late) / rows.length) * 100) : 0
    };
  }

  function studentGrades(studentId) {
    return grades()
      .filter(function (g) { return g.studentId === studentId; })
      .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }

  function studentAverage(studentId) {
    var list = studentGrades(studentId);
    if (!list.length) return 0;
    return Math.round(U.sum(list, function (g) { return g.score; }) / list.length);
  }

  function groupAverage(groupId) {
    var list = grades().filter(function (g) { return g.groupId === groupId; });
    if (!list.length) return 0;
    return Math.round(U.sum(list, function (g) { return g.score; }) / list.length);
  }

  function subjectAverages(studentId) {
    var map = {};
    studentGrades(studentId).forEach(function (g) {
      var subject = (findGroup(g.groupId) || {}).subject || "Boshqa";
      if (!map[subject]) map[subject] = { subject: subject, scores: [] };
      map[subject].scores.push(g.score);
    });
    return Object.keys(map).map(function (k) {
      return {
        subject: k,
        average: Math.round(U.avg(map[k].scores)),
        count: map[k].scores.length
      };
    }).sort(function (a, b) { return b.average - a.average; });
  }

  function studentsRanking(groupId) {
    var list = groupId ? groupStudents(groupId) : students();
    return list
      .map(function (s) {
        return { student: s, average: studentAverage(s.id), rate: attendanceSummary(s.id).rate };
      })
      .sort(function (a, b) { return b.average - a.average; })
      .map(function (item, i) { item.rank = i + 1; return item; });
  }

  function paymentsFor(studentId) {
    return payments()
      .filter(function (p) { return p.studentId === studentId; })
      .sort(function (a, b) { return a.month < b.month ? 1 : -1; });
  }

  function unpaidBalance(studentId) {
    return U.sum(
      paymentsFor(studentId).filter(function (p) { return p.status !== "paid"; }),
      function (p) { return p.amount; }
    );
  }

  function monthRevenue(key) {
    return U.sum(
      payments().filter(function (p) { return p.month === key && p.status === "paid"; }),
      function (p) { return p.amount; }
    );
  }

  function revenueSeries(months) {
    var out = [];
    var now = new Date();
    for (var i = months - 1; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var key = U.monthKey(d);
      out.push({ key: key, label: U.monthLabel(key, true), total: monthRevenue(key) });
    }
    return out;
  }

  function paymentTotals() {
    var key = U.monthKey(new Date());
    var rows = payments().filter(function (p) { return p.month === key; });
    return {
      month: key,
      paid: U.sum(rows.filter(function (p) { return p.status === "paid"; }), function (p) { return p.amount; }),
      pending: U.sum(rows.filter(function (p) { return p.status === "pending"; }), function (p) { return p.amount; }),
      overdue: U.sum(rows.filter(function (p) { return p.status === "overdue"; }), function (p) { return p.amount; }),
      paidCount: rows.filter(function (p) { return p.status === "paid"; }).length,
      pendingCount: rows.filter(function (p) { return p.status === "pending"; }).length,
      overdueCount: rows.filter(function (p) { return p.status === "overdue"; }).length
    };
  }

  function debtors() {
    return students()
      .map(function (s) {
        var list = paymentsFor(s.id).filter(function (p) { return p.status !== "paid"; });
        return { student: s, amount: U.sum(list, function (p) { return p.amount; }), count: list.length };
      })
      .filter(function (d) { return d.amount > 0; })
      .sort(function (a, b) { return b.amount - a.amount; });
  }

  function homeworkForGroup(groupId) {
    return homework()
      .filter(function (h) { return h.groupId === groupId; })
      .sort(function (a, b) { return a.dueDate < b.dueDate ? 1 : -1; });
  }

  function homeworkForTeacher(teacherId) {
    return homework()
      .filter(function (h) { return h.teacherId === teacherId; })
      .sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
  }

  function homeworkForStudent(studentId) {
    var s = findStudent(studentId);
    if (!s) return [];
    return homeworkForGroup(s.groupId);
  }

  function submissionFor(homeworkId, studentId) {
    return submissions().find(function (s) {
      return s.homeworkId === homeworkId && s.studentId === studentId;
    }) || null;
  }

  function submissionsFor(homeworkId) {
    return submissions().filter(function (s) { return s.homeworkId === homeworkId; });
  }

  function todayLessons(teacherId) {
    var day = new Date().getDay();
    return groups()
      .filter(function (g) {
        if (teacherId && g.teacherId !== teacherId) return false;
        return Array.isArray(g.days) && g.days.indexOf(day) !== -1;
      })
      .sort(function (a, b) { return a.startTime.localeCompare(b.startTime); });
  }

  function upcomingHomework(items) {
    var today = U.todayISO();
    return (items || homework())
      .filter(function (h) { return h.dueDate >= today; })
      .sort(function (a, b) { return a.dueDate > b.dueDate ? 1 : -1; });
  }

  function statusMeta(kind, value) {
    var map = {
      attendance: {
        present: { label: T("status.present", "Keldi"), cls: "badge-green" },
        late: { label: T("status.late", "Kechikdi"), cls: "badge-amber" },
        absent: { label: T("status.absent", "Kelmadi"), cls: "badge-red" }
      },
      payment: {
        paid: { label: T("status.paid", "To'langan"), cls: "badge-green" },
        pending: { label: T("status.pending", "Kutilmoqda"), cls: "badge-amber" },
        overdue: { label: T("status.overdue", "Muddati o'tgan"), cls: "badge-red" }
      },
      homework: {
        submitted: { label: T("status.submitted", "Tekshirilmoqda"), cls: "badge-blue" },
        graded: { label: T("status.graded", "Baholangan"), cls: "badge-green" },
        late: { label: T("status.late", "Kechikdi"), cls: "badge-amber" }
      },
      record: {
        active: { label: T("status.active", "Faol"), cls: "badge-green" },
        inactive: { label: T("status.inactive", "Nofaol"), cls: "badge-gray" },
        paused: { label: T("status.paused", "To'xtatilgan"), cls: "badge-amber" }
      },
      gradeType: {
        test: { label: T("type.test", "Test"), cls: "badge-blue" },
        homework: { label: T("type.homework", "Uy vazifasi"), cls: "badge-purple" },
        oral: { label: T("type.oral", "Og'zaki"), cls: "badge-amber" }
      }
    };
    var group = map[kind] || {};
    return group[value] || { label: value || "—", cls: "badge-gray" };
  }

  function overview() {
    var att = todayAttendance();
    var pay = paymentTotals();
    return {
      students: students().length,
      teachers: teachers().length,
      groups: groups().filter(function (g) { return g.status === "active"; }).length,
      totalGroups: groups().length,
      today: att,
      payments: pay,
      avgScore: Math.round(U.avg(grades(), function (g) { return g.score; })),
      attendanceRate: att.rate,
      debtors: debtors().length,
      ungraded: submissions().filter(function (s) { return s.status !== "graded"; }).length
    };
  }

  function recentActivity(limit) {
    var items = [];
    payments().filter(function (p) { return p.status === "paid"; }).forEach(function (p) {
      items.push({
        type: "payment",
        text: studentName(p.studentId) + " " + T("activity.paid", "to'lovni amalga oshirdi"),
        meta: U.money(p.amount),
        at: p.paidDate ? new Date(p.paidDate + "T12:00:00").toISOString() : p.createdAt
      });
    });
    grades().forEach(function (g) {
      items.push({
        type: "grade",
        text: studentName(g.studentId) + " " + T("activity.graded", "yangi baho oldi"),
        meta: groupName(g.groupId) + " — " + g.score + " " + T("common.scoreShort", "ball"),
        at: g.createdAt
      });
    });
    submissions().forEach(function (s) {
      items.push({
        type: "homework",
        text: studentName(s.studentId) + " " + T("activity.submitted", "uy vazifasini topshirdi"),
        meta: (homework().find(function (h) { return h.id === s.homeworkId; }) || {}).title || "",
        at: s.submittedAt
      });
    });
    return items
      .filter(function (i) { return !!i.at; })
      .sort(function (a, b) { return a.at < b.at ? 1 : -1; })
      .slice(0, limit || 6);
  }

  function roleLabel(role) {
    return {
      admin: T("role.admin", "Administrator"),
      teacher: T("role.teacher", "O'qituvchi"),
      student: T("role.student", "O'quvchi"),
      parent: T("role.parent", "Ota-ona")
    }[role] || role;
  }

  global.DB = {
    data: data,
    students: students,
    teachers: teachers,
    groups: groups,
    parents: parents,
    attendance: attendance,
    grades: grades,
    payments: payments,
    homework: homework,
    submissions: submissions,
    announcements: announcements,
    findStudent: findStudent,
    findTeacher: findTeacher,
    findGroup: findGroup,
    findParent: findParent,
    studentName: studentName,
    fullName: newName,
    teacherName: teacherName,
    groupName: groupName,
    parentName: parentName,
    groupStudents: groupStudents,
    teacherGroups: teacherGroups,
    teacherStudents: teacherStudents,
    parentChildren: parentChildren,
    attendanceFor: attendanceFor,
    attendanceSummary: attendanceSummary,
    groupAttendanceRate: groupAttendanceRate,
    todayAttendance: todayAttendance,
    studentGrades: studentGrades,
    studentAverage: studentAverage,
    groupAverage: groupAverage,
    subjectAverages: subjectAverages,
    studentsRanking: studentsRanking,
    paymentsFor: paymentsFor,
    unpaidBalance: unpaidBalance,
    monthRevenue: monthRevenue,
    revenueSeries: revenueSeries,
    paymentTotals: paymentTotals,
    debtors: debtors,
    homeworkForGroup: homeworkForGroup,
    homeworkForTeacher: homeworkForTeacher,
    homeworkForStudent: homeworkForStudent,
    submissionFor: submissionFor,
    submissionsFor: submissionsFor,
    todayLessons: todayLessons,
    upcomingHomework: upcomingHomework,
    statusMeta: statusMeta,
    overview: overview,
    recentActivity: recentActivity,
    roleLabel: roleLabel
  };
})(window);
