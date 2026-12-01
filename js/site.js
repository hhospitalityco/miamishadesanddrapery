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

  function setOpen(open) {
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
  }

  if (hamburger && menu) {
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
    menu.querySelectorAll(".navbar_dropdown-toggle").forEach(function (button) {
      button.addEventListener("click", function () {
        var drop = button.closest(".navbar_dropdown");
        var open = drop.classList.toggle("is-open");
        button.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setOpen(false);
    });
  }

  document.querySelectorAll("form[data-mailto]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (typeof form.reportValidity === "function" && !form.checkValidity()) {
        form.reportValidity();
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
      var status = form.querySelector(".form-mailto-status");
      if (status) status.hidden = false;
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
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (typeof form.reportValidity === "function" && !form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var status = form.querySelector(".list-signup_status");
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
