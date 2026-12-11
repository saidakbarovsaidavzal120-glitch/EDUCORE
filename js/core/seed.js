/* ============================================================
   EDUCORE — Demo data generator (global: Seed)
   Deterministik ma'lumotlar: har safar bir xil natija.
   ============================================================ */
(function (global) {
  "use strict";

  var U = global.U;

  function rngFactory(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function slug(name) {
    return String(name)
      .toLowerCase()
      .replace(/[''`]/g, "")
      .replace(/[^a-z0-9]+/g, ".");
  }

  function isoOffset(days) {
    return U.toISO(new Date(Date.now() + days * 86400000));
  }

  function timestampOffset(days, hours) {
    return new Date(Date.now() + days * 86400000 - (hours || 0) * 3600000).toISOString();
  }

  var STUDENT_NAMES = [
    "Bekzod Sultonov", "Malika Rahimova", "Doniyor Qodirov", "Sevinch Abdullayeva",
    "Islom Tursunov", "Madina Yo'ldosheva", "Timur Sattorov", "Shahzoda Mirzayeva",
    "Davron Xolmatov", "Aziza Umarova", "Otabek Sobirov", "Munisa Ismoilova",
    "Kamron Ergashev", "Charos Nizomova", "Mirjalol Tojiyev", "Feruza Jalolova",
    "Abror Muminov", "Laylo Saidova", "Diyor Norqulov", "Mohira Islomova",
    "Nodir Rustamov", "Sabina Komilova", "Sanjar Xudoyberdiyev", "Rayhona Ne'matova"
  ];

  var TEACHER_LIST = [
    { name: "Aziz Karimov", subject: "Matematika" },
    { name: "Dilnoza Yusupova", subject: "Ingliz tili" },
    { name: "Sardor Toshmatov", subject: "Fizika" },
    { name: "Nilufar Rashidova", subject: "Kimyo" },
    { name: "Bobur Aliyev", subject: "Informatika" },
    { name: "Malika Sattorova", subject: "Biologiya" },
    { name: "Javlon Ergashev", subject: "Rus tili" },
    { name: "Gulnora Nazarova", subject: "Tarix" }
  ];

  var PARENT_NAMES = [
    "Rustam Sultonov", "Nargiza Rahimova", "Baxtiyor Qodirov", "Zebo Abdullayeva",
    "Anvar Tursunov", "Dilorom Yo'ldosheva", "Sherzod Sattorov", "Komila Mirzayeva",
    "Ulug'bek Xolmatov", "Fotima Umarova", "Akmal Sobirov", "Nigora Ismoilova",
    "Bahodir Ergashev", "Zulfiya Nizomova"
  ];

  var GROUPS = [
    { name: "Matematika — A1", subject: "Matematika", teacher: 0, room: "201", days: [1, 3, 5], start: "09:00", end: "10:30", fee: 650000, status: "active", students: 4 },
    { name: "Ingliz tili — B2", subject: "Ingliz tili", teacher: 1, room: "202", days: [2, 4, 6], start: "11:00", end: "12:30", fee: 700000, status: "active", students: 3 },
    { name: "Fizika — PRO", subject: "Fizika", teacher: 2, room: "203", days: [1, 3, 5], start: "14:00", end: "15:30", fee: 600000, status: "active", students: 3 },
    { name: "Kimyo — Start", subject: "Kimyo", teacher: 3, room: "101", days: [2, 4, 6], start: "09:00", end: "10:30", fee: 550000, status: "active", students: 3 },
    { name: "Informatika — Frontend", subject: "Informatika", teacher: 4, room: "301", days: [1, 3, 5], start: "16:00", end: "17:30", fee: 800000, status: "active", students: 3 },
    { name: "Biologiya — Intensiv", subject: "Biologiya", teacher: 5, room: "102", days: [2, 4], start: "14:00", end: "15:30", fee: 500000, status: "active", students: 3 },
    { name: "Rus tili — A2", subject: "Rus tili", teacher: 6, room: "202", days: [3, 5], start: "11:00", end: "12:30", fee: 450000, status: "active", students: 3 },
    { name: "Tarix — Prezident maktabi", subject: "Tarix", teacher: 7, room: "101", days: [2, 4, 6], start: "16:00", end: "17:30", fee: 480000, status: "paused", students: 2 }
  ];

  var HOMEWORK_TEMPLATES = {
    "Matematika": [
      { title: "Kvadrat tenglamalar — 20 ta misol", body: "Darslikning 45-betidagi 1–20-misolalarni yeching. Har bir yechim uchun to'liq isbot yozing." },
      { title: "Logarifmik ifodalar", body: "Logarifm xossalaridan foydalanib, 12 ta ifodani soddalashtiring va javoblaringizni tekshiring." },
      { title: "Progressiya masalalari", body: "Arifmetik va geometrik progressiyaga oid 5 ta masalani yeching." }
    ],
    "Ingliz tili": [
      { title: "Writing: My future profession", body: "Write a 150-word essay about your future profession. Use Present Simple and Future Simple." },
      { title: "Listening practice — Unit 6", body: "Listen to the audio track and answer the 10 questions in your workbook." },
      { title: "Vocabulary: Phrasal verbs", body: "Learn 15 phrasal verbs from the list and write one example sentence for each." }
    ],
    "Fizika": [
      { title: "Nyuton qonunlari — masalalar", body: "23-betdagi 4 ta masalani yeching, rasm va kuch vektorlarini chizing." },
      { title: "Elektr zanjiri laboratoriyasi", body: "Ketma-ket va parallel ulanish bo'yicha hisobot tayyorlang." },
      { title: "Optika: linzalar", body: "Yupqa linza formulasi bo'yicha 8 ta masalani yeching." }
    ],
    "Kimyo": [
      { title: "Oksidlanish-qaytarilish reaksiyalari", body: "Elektron balans usuli bilan 10 ta reaksiyani tenglashtiring." },
      { title: "Kislotalar va asoslar", body: "Laboratoriya ishi uchun indikatorlar jadvalini to'ldiring." },
      { title: "Mendeleyev davriy jadvali", body: "Birinchi 20 elementning xossalarini jadval ko'rinishida yozing." }
    ],
    "Informatika": [
      { title: "HTML/CSS — portfolio sahifa", body: "O'zingiz haqingizda shaxsiy sahifa yarating. Flexbox va responsive dizayn qo'llanilsin." },
      { title: "JavaScript: massivlar", body: "Massiv metodlari (map, filter, reduce) yordamida 6 ta mashqni bajaring." },
      { title: "Loyiha: mini kalkulyator", body: "Vanilla JavaScript bilan ishlaydigan kalkulyator yarating va GitHub'ga yuklang." }
    ],
    "Biologiya": [
      { title: "Hujayra tuzilishi", body: "O'simlik va hayvon hujayrasini taqqoslang, diagramma chizing." },
      { title: "Genetika: meros qonunlari", body: "Mendel qonunlari bo'yicha 5 ta masalani yeching." },
      { title: "Ekologik tizimlar", body: "O'zingiz yashaydigan hududning ekotizimi haqida qisqa referat yozing." }
    ],
    "Rus tili": [
      { title: "Сочинение: Мой город", body: "Напишите сочинение из 120 слов о вашем родном городе." },
      { title: "Падежи существительных", body: "Выполните упражнение 12 на странице 34." },
      { title: "Чтение и пересказ", body: "Прочитайте рассказ и подготовьте краткий пересказ." }
    ],
    "Tarix": [
      { title: "Amir Temur davri", body: "Amir Temur davlatining tashkil topishi va boshqaruvi haqida insho yozing." },
      { title: "Buyuk ipak yo'li", body: "Buyuk ipak yo'lining savdo-sotiq va madaniyatga ta'siri haqida jadval tuzing." },
      { title: "Mustaqillik yillari", body: "1991–2000 yillar oralig'idagi asosiy voqealarni xronologik tartibda yozing." }
    ]
  };

  var COMMENTS = [
    "Ajoyib natija, shu tempda davom eting!",
    "Yaxshi tayyorgarlik, ayrim mayda xatolar bor.",
    "Mavzuni yaxshi o'zlashtirgan, amaliyotni kuchaytiring.",
    "Uy vazifasini to'liq bajargan.",
    "Qo'shimcha mashq qilish tavsiya etiladi.",
    "Ijodiy yondashuv uchun alohida rahmat."
  ];

  var ANSWERS = [
    "Assalomu alaykum, vazifani bajardim. Barcha misollarni yechib, daftarga yozdim. Qiyin bo'lgan 3 ta misolga qo'shimcha izoh qo'shdim.",
    "Vazifani bajarish jarayonida formulalarni takrorladim. Natijalarni ilova qilingan rasmda ko'rishingiz mumkin.",
    "Uy vazifasini to'liq bajardim. Tushunmagan 2 ta savolim bor, darsda so'rab olsam bo'ladimi?",
    "Amaliy qismni bajardim va natijalarni jadvalga kiritdim. Xatolarimni tekshirib bering, iltimos.",
    "Barcha topshiriqlar bajarildi. Eng ko'p vaqtni oxirgi masalaga sarfladim, yechim to'g'ri deb o'ylayman."
  ];

  function create() {
    var rand = rngFactory(20261209);
    var pick = function (arr) { return arr[Math.floor(rand() * arr.length)]; };
    var int = function (min, max) { return Math.floor(rand() * (max - min + 1)) + min; };
    var chance = function (p) { return rand() < p; };

    var db = {
      students: [],
      teachers: [],
      parents: [],
      groups: [],
      attendance: [],
      grades: [],
      payments: [],
      homework: [],
      submissions: [],
      announcements: [],
      activity: [],
      settings: {
        centerName: "EDUCORE O'quv markazi",
        academicYear: "2025–2026",
        phone: "+998 71 200 40 40",
        email: "info@educore.uz",
        address: "Toshkent sh., Yunusobod tumani, Amir Temur ko'chasi 12",
        currency: "so'm",
        notifyPayments: true,
        notifyHomework: true,
        weeklyReport: false,
        admin: { name: "Adham Rahimov", email: "admin@educore.uz", password: "admin123" }
      }
    };

    /* ---------- Teachers ---------- */
    TEACHER_LIST.forEach(function (t, i) {
      db.teachers.push({
        id: "tch_" + (i + 1),
        name: t.name,
        subject: t.subject,
        email: slug(t.name) + "@educore.uz",
        phone: "+998 90 " + (100 + i) + " " + (10 + i) + " " + (20 + i),
        experience: int(2, 14),
        status: "active",
        joinedAt: isoOffset(-int(200, 1400)),
        bio: t.subject + " fani bo'yicha tajribali o'qituvchi. Zamonaviy metodikalar asosida dars o'tadi.",
        createdAt: timestampOffset(-200 - i, 0)
      });
    });

    /* ---------- Parents ---------- */
    PARENT_NAMES.forEach(function (name, i) {
      db.parents.push({
        id: "prt_" + (i + 1),
        name: name,
        email: slug(name) + "@mail.uz",
        phone: "+998 91 " + (200 + i) + " " + (30 + i) + " " + (40 + i),
        address: "Toshkent sh., " + (10 + i) + "-mavze",
        status: "active",
        createdAt: timestampOffset(-300 - i, 0)
      });
    });

    /* ---------- Groups ---------- */
    GROUPS.forEach(function (g, i) {
      db.groups.push({
        id: "grp_" + (i + 1),
        name: g.name,
        subject: g.subject,
        teacherId: "tch_" + (g.teacher + 1),
        room: g.room,
        days: g.days,
        startTime: g.start,
        endTime: g.end,
        monthlyFee: g.fee,
        capacity: 16,
        status: g.status,
        description: g.subject + " yo'nalishi bo'yicha " + (g.days.length * 2) + " kunlik intensiv kurs.",
        createdAt: timestampOffset(-150 + i, 0)
      });
    });

    /* ---------- Students ---------- */
    var groupStudentCursor = {};
    STUDENT_NAMES.forEach(function (name, i) {
      /* distribute students across groups according to plan */
      var groupIndex = 0;
      var counted = 0;
      for (var gi = 0; gi < GROUPS.length; gi++) {
        if (counted + GROUPS[gi].students > i) { groupIndex = gi; break; }
        counted += GROUPS[gi].students;
      }
      var group = db.groups[groupIndex];
      var parent = db.parents[i % db.parents.length];
      groupStudentCursor[group.id] = (groupStudentCursor[group.id] || 0) + 1;

      db.students.push({
        id: "std_" + (i + 1),
        firstName: name.split(" ")[0],
        lastName: name.split(" ").slice(1).join(" "),
        name: name,
        email: slug(name) + "@edu.uz",
        phone: "+998 93 " + (300 + i) + " " + (50 + i) + " " + (60 + i),
        birthDate: isoOffset(-int(5, 17) * 365 - int(1, 300)),
        gender: /ova$|yeva$|ova /.test(name.split(" ").slice(-1)[0]) ? "female" : "male",
        groupId: group.id,
        parentId: parent.id,
        status: "active",
        joinedAt: isoOffset(-int(30, 300)),
        address: "Toshkent sh., " + (3 + (i % 20)) + "-uy, " + (i % 8 + 1) + "-xonadon",
        createdAt: timestampOffset(-int(30, 300), 3)
      });
    });

    /* ---------- Attendance: last 24 days ---------- */
    var attendanceId = 1;
    for (var d = 24; d >= 0; d--) {
      var dateISO = isoOffset(-d);
      var dow = new Date(dateISO + "T12:00:00").getDay();
      db.students.forEach(function (s) {
        if (dow === 0 && d !== 0) return; /* yakshanba dam olish */
        var r = rand();
        var status = r < 0.8 ? "present" : r < 0.89 ? "late" : "absent";
        db.attendance.push({
          id: "att_" + attendanceId++,
          studentId: s.id,
          groupId: s.groupId,
          date: dateISO,
          status: status,
          markedBy: db.groups.find(function (g) { return g.id === s.groupId; }).teacherId,
          createdAt: dateISO + " 08:45"
        });
      });
    }

    /* ---------- Grades ---------- */
    var gradeId = 1;
    db.students.forEach(function (s, si) {
      var group = db.groups.find(function (g) { return g.id === s.groupId; });
      var count = int(5, 8);
      for (var k = 0; k < count; k++) {
        var daysAgo = int(1, 55);
        db.grades.push({
          id: "grd_" + gradeId++,
          studentId: s.id,
          groupId: s.groupId,
          teacherId: group.teacherId,
          type: pick(["test", "homework", "oral"]),
          score: int(58, 100),
          maxScore: 100,
          comment: chance(0.55) ? pick(COMMENTS) : "",
          date: isoOffset(-daysAgo),
          createdAt: timestampOffset(-daysAgo, int(1, 8))
        });
      }
    });

    /* ---------- Payments: 3 months ---------- */
    var paymentId = 1;
    var now = new Date();
    for (var m = 2; m >= 0; m--) {
      var monthDate = new Date(now.getFullYear(), now.getMonth() - m, 1);
      var key = U.monthKey(monthDate);
      db.students.forEach(function (s) {
        var group = db.groups.find(function (g) { return g.id === s.groupId; });
        var r = rand();
        var status;
        if (m === 2) status = chance(0.94) ? "paid" : "overdue";
        else if (m === 1) status = r < 0.88 ? "paid" : "overdue";
        else status = r < 0.52 ? "paid" : r < 0.78 ? "pending" : "overdue";
        var due = key + "-05";
        db.payments.push({
          id: "pay_" + paymentId++,
          studentId: s.id,
          groupId: s.groupId,
          month: key,
          amount: group.monthlyFee,
          status: status,
          dueDate: due,
          paidDate: status === "paid" ? key + "-" + U.pad(int(1, 12)) : null,
          method: status === "paid" ? pick(["Naqd", "Karta", "Bank o'tkazmasi"]) : null,
          note: "",
          createdAt: key + "-01 09:00"
        });
      });
    }

    /* ---------- Homework & submissions ---------- */
    var hwId = 1;
    db.groups.forEach(function (group) {
      var templates = HOMEWORK_TEMPLATES[group.subject] || HOMEWORK_TEMPLATES["Matematika"];
      var offsets = [
        { created: -12, due: -3 },
        { created: -4, due: 3 },
        { created: 0, due: 7 }
      ];
      offsets.forEach(function (o, idx) {
        var hw = {
          id: "hw_" + hwId++,
          groupId: group.id,
          teacherId: group.teacherId,
          title: templates[idx].title,
          description: templates[idx].body,
          dueDate: isoOffset(o.due),
          maxScore: 100,
          createdAt: timestampOffset(o.created, int(1, 6))
        };
        db.homework.push(hw);
        var groupStudents = db.students.filter(function (s) { return s.groupId === group.id; });
        groupStudents.forEach(function (s) {
          var shouldSubmit = idx === 0 ? true : idx === 1 ? chance(0.55) : false;
          if (!shouldSubmit) return;
          var graded = idx === 0 ? chance(0.75) : chance(0.4);
          db.submissions.push({
            id: "sub_" + U.uid("x").slice(4),
            homeworkId: hw.id,
            studentId: s.id,
            answer: pick(ANSWERS),
            submittedAt: timestampOffset(idx === 0 ? int(-4, -2) : -1, int(1, 10)),
            score: graded ? int(60, 100) : null,
            feedback: graded ? pick(COMMENTS) : null,
            status: graded ? "graded" : "submitted"
          });
        });
      });
    });

    /* ---------- Announcements ---------- */
    db.announcements = [
      { id: "ann_1", teacherId: "tch_1", groupId: "grp_1", title: "Nazorat ishi: 15-dekabr", body: "Hurmatli o'quvchilar, 15-dekabr kuni kvadrat tenglamalar mavzusidan nazorat ishi bo'lib o'tadi. Tayyorgarlik ko'ring.", date: isoOffset(-1), createdAt: timestampOffset(-1, 2) },
      { id: "ann_2", teacherId: "tch_2", groupId: "grp_2", title: "Speaking club — payshanba", body: "Payshanba kuni soat 15:00 da ingliz tilida suhbat klubi bo'ladi. Ishtirok bepul.", date: isoOffset(-2), createdAt: timestampOffset(-2, 3) },
      { id: "ann_3", teacherId: "tch_5", groupId: "grp_5", title: "Loyiha himoyasi", body: "Portfolio loyihalarini 20-dekabrgacha GitHub'ga yuklashni unutmang. Himoya darsda bo'ladi.", date: isoOffset(-3), createdAt: timestampOffset(-3, 5) },
      { id: "ann_4", teacherId: "tch_3", groupId: "grp_3", title: "Laboratoriya mashg'uloti", body: "Ertaga laboratoriya xonasida elektr zanjiri bo'yicha amaliy mashg'ulot o'tkaziladi.", date: isoOffset(-4), createdAt: timestampOffset(-4, 1) }
    ];

    /* ---------- Recent activity ---------- */
    db.activity = [
      { id: "act_1", type: "payment", text: "Bekzod Sultonov to'lovni amalga oshirdi", meta: "650 000 so'm", at: timestampOffset(0, 1) },
      { id: "act_2", type: "grade", text: "Malika Rahimova yangi baho oldi", meta: "Matematika — 94 ball", at: timestampOffset(0, 3) },
      { id: "act_3", type: "homework", text: "Dilnoza Yusupova uy vazifasini tekshirdi", meta: "Ingliz tili — 3 topshiriq", at: timestampOffset(-1, 2) },
      { id: "act_4", type: "student", text: "Yangi o'quvchi guruhga qo'shildi", meta: "Rayhona Ne'matova — Biologiya", at: timestampOffset(-1, 6) },
      { id: "act_5", type: "attendance", text: "Fizika guruhi davomati belgilandi", meta: "18 o'quvchi — 94% qatnashuv", at: timestampOffset(-2, 1) },
      { id: "act_6", type: "payment", text: "Otabek Sobirov to'lovni amalga oshirdi", meta: "800 000 so'm", at: timestampOffset(-2, 5) }
    ];

    return db;
  }

  global.Seed = { create: create };
})(window);
