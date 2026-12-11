/* ============================================================
   EDUCORE — Shared utilities (global: U)
   ============================================================ */
(function (global) {
  "use strict";

  var UZ_MONTHS = [
    "yanvar", "fevral", "mart", "aprel", "may", "iyun",
    "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"
  ];
  var UZ_MONTHS_SHORT = ["Yan", "Fev", "Mar", "Apr", "May", "Iyn", "Iyl", "Avg", "Sen", "Okt", "Noy", "Dek"];
  var UZ_WEEKDAYS = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];

  var RU_MONTHS = [
    "января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря"
  ];
  var RU_MONTHS_NOM = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
  ];
  var RU_MONTHS_SHORT = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"];
  var RU_WEEKDAYS = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
  var RU_WEEKDAYS_SHORT = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

  function lang() {
    return global.I18n && global.I18n.getLang && global.I18n.getLang() === "ru" ? "ru" : "uz";
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function initials(name) {
    return String(name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); })
      .join("");
  }

  function hashCode(str) {
    var h = 0;
    for (var i = 0; i < String(str).length; i++) {
      h = (h << 5) - h + String(str).charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  function avatarClass(name) {
    return "c" + ((hashCode(name) % 5) + 1);
  }

  function avatar(name, cls) {
    return '<span class="avatar ' + (cls || avatarClass(name)) + '">' + esc(initials(name)) + "</span>";
  }

  function money(n, withCurrency) {
    var v = Math.round(Number(n) || 0);
    var s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    if (v < 0) s = "-" + s;
    return withCurrency === false ? s : s + " so'm";
  }

  function shortMoney(n) {
    var v = Number(n) || 0;
    if (Math.abs(v) >= 1000000000) return (v / 1000000000).toFixed(1).replace(".0", "") + " mlrd";
    if (Math.abs(v) >= 1000000) return (v / 1000000).toFixed(1).replace(".0", "") + " mln";
    if (Math.abs(v) >= 1000) return (v / 1000).toFixed(0) + " ming";
    return String(v);
  }

  function num(n) {
    return (Number(n) || 0).toLocaleString("ru-RU").replace(/,/g, " ");
  }

  function todayISO() {
    return toISO(new Date());
  }

  function toISO(d) {
    var dt = d instanceof Date ? d : new Date(d);
    return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate());
  }

  function fromISO(iso) {
    if (iso instanceof Date) return iso;
    var parts = String(iso || "").split("-").map(Number);
    return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  }

  function formatDate(iso, style) {
    if (!iso) return "—";
    var d = fromISO(String(iso).slice(0, 10));
    if (isNaN(d.getTime())) return "—";
    if (style === "long") {
      if (lang() === "ru") return d.getDate() + " " + RU_MONTHS[d.getMonth()] + " " + d.getFullYear();
      return d.getDate() + "-" + UZ_MONTHS[d.getMonth()] + ", " + d.getFullYear();
    }
    if (style === "short") return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear();
    return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear();
  }

  function formatDayMonth(iso) {
    var d = fromISO(iso);
    if (isNaN(d.getTime())) return "—";
    if (lang() === "ru") return d.getDate() + " " + RU_MONTHS[d.getMonth()];
    return d.getDate() + "-" + UZ_MONTHS[d.getMonth()];
  }

  function weekday(iso) {
    var d = fromISO(iso);
    if (isNaN(d.getTime())) return "";
    return lang() === "ru" ? RU_WEEKDAYS[d.getDay()] : UZ_WEEKDAYS[d.getDay()];
  }

  function weekdayShort(iso) {
    var d = fromISO(iso);
    if (isNaN(d.getTime())) return "";
    return lang() === "ru"
      ? RU_WEEKDAYS_SHORT[d.getDay()]
      : ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"][d.getDay()];
  }

  function weekdayName(day, short) {
    if (lang() === "ru") return short ? RU_WEEKDAYS_SHORT[day] : RU_WEEKDAYS[day];
    return UZ_WEEKDAYS[day];
  }

  function monthLabel(key, short) {
    var parts = String(key || "").split("-");
    var m = Number(parts[1]) - 1;
    if (isNaN(m) || m < 0 || m > 11) return "—";
    var label = lang() === "ru"
      ? (short ? RU_MONTHS_SHORT[m] : RU_MONTHS_NOM[m])
      : (short ? UZ_MONTHS_SHORT[m] : UZ_MONTHS[m].charAt(0).toUpperCase() + UZ_MONTHS[m].slice(1));
    return label + (parts[0] ? " " + parts[0] : "");
  }

  function monthKey(date) {
    var d = date instanceof Date ? date : new Date(date || Date.now());
    return d.getFullYear() + "-" + pad(d.getMonth() + 1);
  }

  function addDays(iso, days) {
    var d = fromISO(iso);
    d.setDate(d.getDate() + days);
    return toISO(d);
  }

  function diffDays(a, b) {
    return Math.round((fromISO(b) - fromISO(a)) / 86400000);
  }

  function relativeTime(iso) {
    if (!iso) return "";
    var then = new Date(iso).getTime();
    if (isNaN(then)) return "";
    var mins = Math.round((Date.now() - then) / 60000);
    if (mins < 1) return "hozir";
    if (mins < 60) return mins + " daqiqa oldin";
    var hrs = Math.round(mins / 60);
    if (hrs < 24) return hrs + " soat oldin";
    var days = Math.round(hrs / 24);
    if (days === 1) return "kecha";
    if (days < 31) return days + " kun oldin";
    return formatDate(toISO(new Date(then)));
  }

  function uid(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function debounce(fn, wait) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait || 250);
    };
  }

  function sum(list, getter) {
    return (list || []).reduce(function (acc, item) {
      return acc + Number(getter ? getter(item) : item) || acc;
    }, 0);
  }

  function avg(list, getter) {
    if (!list || !list.length) return 0;
    return sum(list, getter) / list.length;
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, Number(n) || 0));
  }

  function pct(part, total) {
    if (!total) return 0;
    return Math.round((part / total) * 100);
  }

  function range(n) {
    return Array.from({ length: n }, function (_, i) { return i; });
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function csv(columns, rows) {
    function cell(v) {
      var s = String(v == null ? "" : v).replace(/"/g, '""');
      return '"' + s + '"';
    }
    var head = columns.map(function (c) { return cell(c.label); }).join(";");
    var body = rows.map(function (r) {
      return columns.map(function (c) { return cell(c.value(r)); }).join(";");
    }).join("\n");
    return "\uFEFF" + head + "\n" + body;
  }

  function initialsColor(name) { return avatarClass(name); }

  function greeting() {
    var h = new Date().getHours();
    if (h < 6) return "Xayrli tun";
    if (h < 12) return "Xayrli tong";
    if (h < 18) return "Xayrli kun";
    return "Xayrli kech";
  }

  global.U = {
    UZ_MONTHS: UZ_MONTHS,
    UZ_MONTHS_SHORT: UZ_MONTHS_SHORT,
    UZ_WEEKDAYS: UZ_WEEKDAYS,
    esc: esc,
    initials: initials,
    avatarClass: avatarClass,
    avatar: avatar,
    hashCode: hashCode,
    money: money,
    shortMoney: shortMoney,
    num: num,
    pad: pad,
    todayISO: todayISO,
    toISO: toISO,
    fromISO: fromISO,
    formatDate: formatDate,
    formatDayMonth: formatDayMonth,
    weekday: weekday,
    weekdayShort: weekdayShort,
    weekdayName: weekdayName,
    monthLabel: monthLabel,
    monthKey: monthKey,
    addDays: addDays,
    diffDays: diffDays,
    relativeTime: relativeTime,
    uid: uid,
    debounce: debounce,
    sum: sum,
    avg: avg,
    clamp: clamp,
    pct: pct,
    range: range,
    download: download,
    csv: csv,
    greeting: greeting,
    initialsColor: initialsColor
  };
})(window);
