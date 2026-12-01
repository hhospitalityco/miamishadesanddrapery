/* Every public page loads this file. The Meta Pixel lives in meta-pixel.js
   so the HTML documents stay untouched. A failure here must not block the UI below. */
(function () {
  try {
    if (window.__msdMetaPixelLoader) return;
    var current = document.currentScript;
    if (!current || !current.src) return;
    window.__msdMetaPixelLoader = true;
    var script = document.createElement("script");
    script.src = new URL("meta-pixel.js", current.src).href;
    script.async = true;
    (document.head || document.documentElement).appendChild(script);
  } catch (err) {
    if (window.console && console.error) console.error(err);
  }
})();

(function () {
  document.querySelectorAll(".work-list_content").forEach(function (content) {
    if (content.querySelector(".work-frame")) return;
    var img = content.querySelector(".work-list_image");
    if (!img) return;
    var frame = document.createElement("div");
    frame.className = "work-frame";
    content.insertBefore(frame, img);
    frame.appendChild(img);
  });

  var hamburger = document.querySelector(".navbar_hamburger-wrap");
  var menu = document.querySelector(".navbar_links");

  function mobileNav() {
    return window.matchMedia("(max-width: 991px)").matches;
  }

  function visibleFocusable(root) {
    if (!root) return [];
    return Array.prototype.filter.call(
      root.querySelectorAll(
        "a[href], button:not([disabled]), input:not([disabled]):not([type='hidden']), select:not([disabled]), textarea:not([disabled]), [role='button']"
      ),
      function (el) {
        if (el.closest("[hidden], [aria-hidden='true']")) return false;
        var style = window.getComputedStyle(el);
        return style.display !== "none" && style.visibility !== "hidden";
      }
    );
  }

  function setOpen(open, options) {
    if (!menu || !hamburger) return;
    var nav = document.querySelector(".navbar");
    if (open && nav) {
      var bottom = Math.max(0, Math.round(nav.getBoundingClientRect().bottom));
      document.documentElement.style.setProperty("--site-nav-top", bottom + "px");
    }
    menu.classList.toggle("is-open", open);
    hamburger.classList.toggle("is-open", open);
    hamburger.setAttribute("aria-expanded", open ? "true" : "false");
    hamburger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("nav-open", open);
    if (!open) {
      menu.querySelectorAll(".navbar_dropdown.is-open").forEach(function (drop) {
        drop.classList.remove("is-open");
        var toggle = drop.querySelector(".navbar_dropdown-toggle");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      });
    }
    if (open && mobileNav()) {
      var first = menu.querySelector("a[href], button");
      if (first) first.focus();
    } else if (!open && options && options.returnFocus) {
      hamburger.focus();
    }
  }

  if (hamburger && menu) {
    if (!hamburger.hasAttribute("aria-controls")) hamburger.setAttribute("aria-controls", "site-nav");
    if (!hamburger.hasAttribute("aria-expanded")) hamburger.setAttribute("aria-expanded", "false");
    if (!hamburger.hasAttribute("aria-label")) hamburger.setAttribute("aria-label", "Open menu");
    hamburger.addEventListener("click", function () {
      setOpen(!menu.classList.contains("is-open"));
    });
    hamburger.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setOpen(!menu.classList.contains("is-open"));
      }
    });
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });
    menu.querySelectorAll(".navbar_dropdown").forEach(function (drop) {
      var button = drop.querySelector(".navbar_dropdown-toggle");
      if (!button) return;
      var panel = drop.querySelector(".navbar_dropdown-panel");
      if (panel && !panel.id) panel.id = "services-menu";
      if (panel && panel.id && !button.hasAttribute("aria-controls")) {
        button.setAttribute("aria-controls", panel.id);
      }
      button.addEventListener("click", function () {
        drop.classList.remove("is-dismissed");
        var open = drop.classList.toggle("is-open");
        button.setAttribute("aria-expanded", open ? "true" : "false");
      });
      drop.addEventListener("focusin", function () {
        if (!drop.classList.contains("is-dismissed")) button.setAttribute("aria-expanded", "true");
      });
      drop.addEventListener("focusout", function () {
        window.setTimeout(function () {
          if (!drop.contains(document.activeElement)) {
            drop.classList.remove("is-dismissed");
            if (!drop.classList.contains("is-open")) button.setAttribute("aria-expanded", "false");
          }
        }, 0);
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        if (menu.classList.contains("is-open")) {
          event.preventDefault();
          setOpen(false, { returnFocus: true });
          return;
        }
        var activeDrop = document.activeElement && document.activeElement.closest(".navbar_dropdown");
        if (activeDrop) {
          event.preventDefault();
          activeDrop.classList.add("is-dismissed");
          activeDrop.classList.remove("is-open");
          var toggle = activeDrop.querySelector(".navbar_dropdown-toggle");
          if (toggle) {
            toggle.setAttribute("aria-expanded", "false");
            toggle.focus();
          }
        }
        return;
      }
      if (event.key !== "Tab" || !menu.classList.contains("is-open") || !mobileNav()) return;
      var bar = document.querySelector(".mobile-contact-bar");
      var items = visibleFocusable(menu);
      if (hamburger) items.unshift(hamburger);
      if (bar) items = items.concat(visibleFocusable(bar));
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      var active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  function prepareStatus(status) {
    if (!status) return;
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    if (!status.hasAttribute("tabindex")) status.setAttribute("tabindex", "-1");
  }

  function fieldMessage(form) {
    var invalid = form.querySelector(":invalid");
    if (!invalid) return "Please check the form and try again.";
    var label = invalid.id ? form.querySelector('label[for="' + invalid.id + '"]') : null;
    var name = label ? label.textContent.replace(/\s+/g, " ").trim() : "This field";
    return name + ": " + (invalid.validationMessage || "Please check this field.");
  }

  function showFormError(form, status) {
    prepareStatus(status);
    if (status) {
      status.hidden = false;
      status.classList.add("is-error");
      status.textContent = fieldMessage(form);
    }
    var invalid = form.querySelector(":invalid");
    if (invalid && typeof invalid.focus === "function") invalid.focus();
  }

  function watchInvalid(form, status) {
    form.addEventListener(
      "invalid",
      function () {
        showFormError(form, status);
      },
      true
    );
  }

  document.querySelectorAll("form[data-mailto]").forEach(function (form) {
    var status = form.querySelector(".form-mailto-status");
    var successHtml = status ? status.innerHTML : "";
    prepareStatus(status);
    watchInvalid(form, status);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (typeof form.reportValidity === "function" && !form.checkValidity()) {
        showFormError(form, status);
        return;
      }
      var to = form.getAttribute("data-mailto");
      var subject = form.getAttribute("data-subject") || "Estimate request";
      var lines = [];
      new FormData(form).forEach(function (value, key) {
        var text = String(value).trim();
        if (!text) return;
        lines.push(key + ": " + text);
      });
      lines.push("");
      lines.push("Sent from " + window.location.href);
      var href =
        "mailto:" +
        to +
        "?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(lines.join("\n"));
      if (status) {
        status.classList.remove("is-error");
        status.innerHTML = successHtml;
        status.hidden = false;
        if (typeof status.focus === "function") status.focus();
      }
      window.location.href = href;
    });
  });

  var listFallback =
    "https://miamishadesanddrapery.us22.list-manage.com/subscribe?u=e6e63503db15eb58eb90d439b&id=2d44676286&legacy_form=1";

  function stripTags(value) {
    return String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }

  function showListStatus(status, ok, message) {
    if (!status) return;
    prepareStatus(status);
    status.hidden = false;
    status.classList.toggle("is-error", !ok);
    status.classList.toggle("is-success", ok);
    status.replaceChildren();
    status.appendChild(document.createTextNode(message));
    if (!ok) {
      status.appendChild(document.createTextNode(" "));
      var link = document.createElement("a");
      link.href = listFallback;
      link.textContent = "Use the hosted sign-up page";
      status.appendChild(link);
      status.appendChild(document.createTextNode("."));
    }
  }

  function loadListJsonp(url, timeoutMs, done) {
    var callbackName =
      "mcListSignup_" +
      Date.now().toString(36) +
      Math.floor(Math.random() * 100000).toString(36);
    var script = document.createElement("script");
    var finished = false;
    var timer = 0;

    function close(err, data) {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      if (script.parentNode) script.parentNode.removeChild(script);
      window.setTimeout(function () {
        try {
          delete window[callbackName];
        } catch (err2) {
          window[callbackName] = undefined;
        }
      }, 1500);
      done(err, data);
    }

    timer = window.setTimeout(function () {
      close(new Error("timeout"));
    }, timeoutMs);
    window[callbackName] = function (data) {
      close(null, data);
    };
    script.async = true;
    script.src =
      url + (url.indexOf("?") === -1 ? "?" : "&") + "c=" + encodeURIComponent(callbackName);
    script.onerror = function () {
      close(new Error("network"));
    };
    document.body.appendChild(script);
  }

  document.querySelectorAll("form.list-signup_form").forEach(function (form) {
    var status = form.querySelector(".list-signup_status");
    prepareStatus(status);
    watchInvalid(form, status);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (typeof form.reportValidity === "function" && !form.checkValidity()) {
        showFormError(form, status);
        return;
      }
      var button = form.querySelector('[type="submit"]');
      var action = form.getAttribute("action") || "";
      if (action.indexOf("/subscribe/post?") === -1) {
        showListStatus(status, false, "We couldn't reach the list just now.");
        return;
      }

      var params = new URLSearchParams();
      new FormData(form).forEach(function (value, key) {
        params.append(key, String(value));
      });
      var query = params.toString();
      // Classic embed forms post JSONP to /subscribe/post-json. This us22 list
      // currently 404s that path and returns the same callback from /subscribe/post.
      var postJson = action.replace("/subscribe/post?", "/subscribe/post-json?");

      function endpoint(base) {
        return base + (base.indexOf("?") === -1 ? "?" : "&") + query;
      }

      function handle(data) {
        var msg = data && data.msg ? stripTags(data.msg).replace(/^\d+\s*-\s*/, "") : "";
        if (button) button.disabled = false;
        if (data && data.result === "success") {
          showListStatus(
            status,
            true,
            msg ||
              "Thank you. You're on the list, and we'll follow up with a free in-home measure and estimate."
          );
          form.classList.add("is-done");
          form.reset();
          if (status && typeof status.focus === "function") status.focus();
          return;
        }
        showListStatus(status, false, msg || "We couldn't add you just now.");
      }

      if (button) button.disabled = true;
      loadListJsonp(endpoint(postJson), 8000, function (err, data) {
        if (!err) {
          handle(data);
          return;
        }
        loadListJsonp(endpoint(action), 8000, function (err2, data2) {
          if (err2) {
            if (button) button.disabled = false;
            showListStatus(status, false, "We couldn't reach the list just now.");
            return;
          }
          handle(data2);
        });
      });
    });
  });
})();
