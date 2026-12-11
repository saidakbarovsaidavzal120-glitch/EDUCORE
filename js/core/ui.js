/* ============================================================
   EDUCORE — UI helpers (global: UI)
   Toast notifications and small shared UI utilities.
   ============================================================ */
(function (global) {
  "use strict";

  var U = global.U;

  var ICONS = {
    success: "fa-circle-check",
    error: "fa-circle-xmark",
    warning: "fa-triangle-exclamation",
    info: "fa-circle-info"
  };

  function toastStack() {
    var stack = document.getElementById("toastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      stack.id = "toastStack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    return stack;
  }

  function toast(message, type) {
    var kind = ICONS[type] ? type : "info";
    var stack = toastStack();
    var el = document.createElement("div");
    el.className = "toast " + kind;
    el.setAttribute("role", "status");
    el.innerHTML =
      '<span class="toast-icon"><i class="fa-solid ' + ICONS[kind] + '" aria-hidden="true"></i></span>' +
      '<div class="toast-msg">' + U.esc(message) + "</div>";

    stack.appendChild(el);
    setTimeout(function () {
      el.classList.add("out");
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 240);
    }, 3800);
    return el;
  }

  global.UI = {
    toast: toast
  };
})(window);
