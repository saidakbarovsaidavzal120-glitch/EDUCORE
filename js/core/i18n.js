/* ============================================================
   EDUCORE — i18n (global: I18n)
   Lug'atlar: i18n/uz.json va i18n/ru.json
   ============================================================ */
(function (global) {
  "use strict";

  var STORAGE_KEY = "educore.lang";
  var dicts = { uz: {}, ru: {} };
  var available = { uz: false, ru: false };
  var lang = "uz";
  var listeners = [];

  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "ru" || saved === "uz") lang = saved;
  } catch (e) {}

  function t(key, fallback) {
    var dict = dicts[lang] || {};
    if (dict[key] != null && dict[key] !== "") return dict[key];
    var uz = dicts.uz || {};
    if (uz[key] != null && uz[key] !== "") return uz[key];
    return fallback != null ? fallback : key;
  }

  function apply(root) {
    var scope = root || document;
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n]"), function (el) {
      el.textContent = t(el.getAttribute("data-i18n"), el.textContent);
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-html]"), function (el) {
      el.innerHTML = t(el.getAttribute("data-i18n-html"), el.innerHTML);
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-placeholder]"), function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder"), el.getAttribute("placeholder")));
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-title]"), function (el) {
      el.setAttribute("title", t(el.getAttribute("data-i18n-title"), el.getAttribute("title")));
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-content]"), function (el) {
      el.setAttribute("content", t(el.getAttribute("data-i18n-content"), el.getAttribute("content")));
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-aria]"), function (el) {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria"), el.getAttribute("aria-label")));
    });
    if (document.documentElement) document.documentElement.lang = lang === "ru" ? "ru" : "uz";
  }

  function getLang() { return lang; }

  function setLang(next) {
    if (next !== "uz" && next !== "ru") return;
    lang = next;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    apply(document);
    document.dispatchEvent(new CustomEvent("educore:lang", { detail: { lang: lang } }));
    listeners.forEach(function (fn) { try { fn(lang); } catch (e) { console.error(e); } });
  }

  function toggle() {
    setLang(lang === "uz" ? "ru" : "uz");
  }

  function onChange(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (l) { return l !== fn; });
    };
  }

  function loadDict(url) {
    return fetch(url, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  function load() {
    /* Embedded dictionaries are used first so the app also works when
       the HTML files are opened directly from disk (file://), where
       fetch() of local JSON is blocked by the browser. */
    if (global.__EDUCORE_I18N__) {
      var embedded = global.__EDUCORE_I18N__;
      if (embedded.uz) { dicts.uz = embedded.uz; available.uz = true; }
      if (embedded.ru) { dicts.ru = embedded.ru; available.ru = true; }
      if (!available[lang]) lang = "uz";
      return Promise.resolve(lang);
    }

    return Promise.all([
      loadDict("i18n/uz.json").then(function (d) { dicts.uz = d; available.uz = true; }).catch(function () {}),
      loadDict("i18n/ru.json").then(function (d) { dicts.ru = d; available.ru = true; }).catch(function () {})
    ]).then(function () {
      if (!available[lang]) lang = "uz";
      return lang;
    });
  }

  function isAvailable(code) { return !!available[code]; }

  global.I18n = {
    load: load,
    t: t,
    apply: apply,
    getLang: getLang,
    setLang: setLang,
    toggle: toggle,
    onChange: onChange,
    isAvailable: isAvailable
  };
})(window);
