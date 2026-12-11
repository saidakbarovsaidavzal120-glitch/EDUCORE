/* ============================================================
   EDUCORE — Login page controller
   Theme, language switcher, password visibility, demo accounts,
   authentication and the forgot-password dialog.
   ============================================================ */
(function () {
  "use strict";

  var THEME_KEY = "educore.theme";

  var form = document.getElementById("loginForm");
  var loginInput = document.getElementById("loginInput");
  var passwordInput = document.getElementById("passwordInput");
  var rememberInput = document.getElementById("rememberInput");
  var submitBtn = document.getElementById("submitBtn");
  var errorBox = document.getElementById("loginError");
  var errorText = document.getElementById("loginErrorText");
  var themeToggle = document.getElementById("themeToggle");
  var pwToggle = document.getElementById("pwToggle");
  var demoGrid = document.getElementById("demoAccounts");
  var forgotBtn = document.getElementById("forgotBtn");
  var forgotModal = document.getElementById("forgotModal");
  var forgotClose = document.getElementById("forgotClose");
  var forgotOk = document.getElementById("forgotOk");

  var langSwitch = document.getElementById("langSwitch");
  var langBtn = document.getElementById("langBtn");
  var langMenu = document.getElementById("langMenu");
  var langFlag = document.getElementById("langFlag");
  var langCode = document.getElementById("langCode");
  var langOptions = langMenu ? langMenu.querySelectorAll("[data-lang]") : [];

  var errorKey = null;
  var passwordVisible = false;
  var lastFocused = null;

  /* -------------------- Language -------------------- */
  function syncLanguageUI() {
    var lang = I18n.getLang();
    if (langFlag) langFlag.className = "flag flag-" + lang;
    if (langCode) langCode.textContent = lang.toUpperCase();
    Array.prototype.forEach.call(langOptions, function (option) {
      option.setAttribute("aria-selected", String(option.getAttribute("data-lang") === lang));
    });
    document.documentElement.lang = lang;
    refreshPasswordLabel();
    refreshError();
  }

  function setLanguage(next) {
    if (next !== "uz" && next !== "ru") return;
    I18n.setLang(next);
    syncLanguageUI();
  }

  function openLangMenu() {
    if (!langMenu) return;
    langMenu.hidden = false;
    langSwitch.classList.add("open");
    langBtn.setAttribute("aria-expanded", "true");
  }

  function closeLangMenu() {
    if (!langMenu) return;
    langMenu.hidden = true;
    langSwitch.classList.remove("open");
    langBtn.setAttribute("aria-expanded", "false");
  }

  function toggleLangMenu() {
    if (langMenu.hidden) openLangMenu();
    else closeLangMenu();
  }

  if (langBtn) {
    langBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleLangMenu();
    });
  }

  Array.prototype.forEach.call(langOptions, function (option) {
    option.addEventListener("click", function () {
      setLanguage(option.getAttribute("data-lang"));
      closeLangMenu();
      langBtn.focus();
    });
  });

  document.addEventListener("click", function (e) {
    if (langSwitch && !langSwitch.contains(e.target)) closeLangMenu();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && langMenu && !langMenu.hidden) {
      closeLangMenu();
      langBtn.focus();
    }
  });

  /* -------------------- Theme -------------------- */
  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  /* -------------------- Password visibility -------------------- */
  function refreshPasswordLabel() {
    if (!pwToggle) return;
    var label = I18n.t(passwordVisible ? "login.hidePassword" : "login.showPassword");
    pwToggle.setAttribute("aria-label", label);
    pwToggle.setAttribute("title", label);
    pwToggle.innerHTML = '<i class="fa-regular ' + (passwordVisible ? "fa-eye-slash" : "fa-eye") + '" aria-hidden="true"></i>';
  }

  if (pwToggle) {
    pwToggle.addEventListener("click", function () {
      passwordVisible = !passwordVisible;
      passwordInput.type = passwordVisible ? "text" : "password";
      refreshPasswordLabel();
      passwordInput.focus();
    });
  }

  /* -------------------- Errors -------------------- */
  function showError(key) {
    errorKey = key;
    if (errorText) errorText.textContent = I18n.t(key);
    if (errorBox) errorBox.classList.add("show");
  }

  function hideError() {
    errorKey = null;
    if (errorBox) errorBox.classList.remove("show");
  }

  function refreshError() {
    if (errorKey && errorText) errorText.textContent = I18n.t(errorKey);
  }

  /* -------------------- Loading state -------------------- */
  function setLoading(loading) {
    if (!submitBtn) return;
    submitBtn.classList.toggle("loading", !!loading);
    submitBtn.disabled = !!loading;
  }

  /* -------------------- Forgot password dialog -------------------- */
  function openForgotModal() {
    if (!forgotModal) return;
    lastFocused = document.activeElement;
    forgotModal.classList.remove("hidden");
    if (forgotClose) forgotClose.focus();
  }

  function closeForgotModal() {
    if (!forgotModal) return;
    forgotModal.classList.add("hidden");
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  if (forgotBtn) forgotBtn.addEventListener("click", openForgotModal);
  if (forgotClose) forgotClose.addEventListener("click", closeForgotModal);
  if (forgotOk) forgotOk.addEventListener("click", closeForgotModal);

  if (forgotModal) {
    forgotModal.addEventListener("click", function (e) {
      if (e.target === forgotModal) closeForgotModal();
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && forgotModal && !forgotModal.classList.contains("hidden")) {
      closeForgotModal();
    }
  });

  /* -------------------- Login -------------------- */
  function goToApp() {
    /* Navigate directly: a fetch() HEAD pre-check fails on file:// origins,
       which would block login when the project is opened from disk. */
    location.assign("app.html");
  }

  if (form) {
    [loginInput, passwordInput].forEach(function (input) {
      if (input) input.addEventListener("input", hideError);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      hideError();

      var identifier = loginInput ? loginInput.value.trim() : "";
      var password = passwordInput ? passwordInput.value : "";

      if (!identifier || !password) {
        showError("login.empty");
        (identifier ? passwordInput : loginInput).focus();
        return;
      }

      setLoading(true);
      setTimeout(function () {
        var result = Auth.login(identifier, password, rememberInput ? rememberInput.checked : true);
        setLoading(false);
        if (!result.ok) {
          showError(result.error === "empty" ? "login.empty" : "login.error");
          passwordInput.focus();
          passwordInput.select();
          return;
        }
        UI.toast(I18n.t("login.success"), "success");
        goToApp();
      }, 550);
    });
  }

  /* -------------------- Demo accounts -------------------- */
  if (demoGrid) {
    demoGrid.addEventListener("click", function (e) {
      var account = e.target.closest ? e.target.closest(".demo-account") : null;
      if (!account) return;
      if (loginInput) loginInput.value = account.getAttribute("data-login") || "";
      if (passwordInput) {
        passwordInput.value = account.getAttribute("data-password") || "";
        passwordVisible = false;
        passwordInput.type = "password";
        refreshPasswordLabel();
      }
      hideError();
      if (passwordInput) passwordInput.focus();
    });
  }

  /* -------------------- Boot -------------------- */
  syncLanguageUI();

  I18n.load().then(function () {
    I18n.apply(document);
    syncLanguageUI();
  }).catch(function () {
    syncLanguageUI();
  });

  I18n.onChange(function () {
    syncLanguageUI();
  });
})();
