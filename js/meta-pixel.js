/* Meta Pixel for The Hospitality House Co. (dataset "The Hospitality House Co.").
   Loaded by js/site.js. Every public page includes that file, so this is the
   only install — no per-page snippet and no second fbq('init').

   Google tag: set GOOGLE_TAG_ID to a real GA4 (G-…) or Google Ads (AW-…) ID.
   Leave it empty until then. An empty value does not load gtag.js and does
   not send a hit. */
(function () {
  var META_PIXEL_ID = "1165271472537261";

  // Paste Natalie's measurement ID here when she has one, for example the
  // value from GA4 Admin or Google Ads. Do not put a placeholder in this string.
  var GOOGLE_TAG_ID = "";

  function track(eventName, params) {
    try {
      if (typeof window.fbq !== "function") return;
      if (params) window.fbq("track", eventName, params);
      else window.fbq("track", eventName);
    } catch (err) {
      if (window.console && console.error) console.error(err);
    }
  }

  function pixelAlreadyActive(id) {
    if (window.__msdMetaPixelId === id) return true;
    var fbq = window.fbq;
    if (typeof fbq !== "function") return false;
    var queue = fbq.queue;
    if (queue) {
      for (var i = 0; i < queue.length; i++) {
        var call = queue[i];
        if (call && call[0] === "init" && String(call[1]) === id) return true;
      }
    }
    if (typeof fbq.getState === "function") {
      try {
        var state = fbq.getState();
        var pixels = state && state.pixels;
        if (pixels) {
          for (var p = 0; p < pixels.length; p++) {
            if (pixels[p] && String(pixels[p].id) === id) return true;
          }
        }
      } catch (err) {}
    }
    return false;
  }

  function installPixel() {
    if (pixelAlreadyActive(META_PIXEL_ID)) {
      window.__msdMetaPixelId = META_PIXEL_ID;
      return;
    }
    if (typeof window.fbq !== "function") {
      !(function (f, b, e, v, n, t, s) {
        if (f.fbq) return;
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = !0;
        n.version = "2.0";
        n.queue = [];
        t = b.createElement(e);
        t.async = !0;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t, s);
      })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    }
    window.fbq("init", META_PIXEL_ID);
    window.fbq("track", "PageView");
    window.__msdMetaPixelId = META_PIXEL_ID;
  }

  function googleTagIdIsReal(tagId) {
    if (typeof tagId !== "string") return false;
    var id = tagId.trim();
    if (!/^(?:G|AW)-[A-Z0-9]+$/i.test(id)) return false;
    if (/^(?:G|AW)-X+$/i.test(id)) return false;
    return true;
  }

  function installGoogleTag(tagId) {
    if (!googleTagIdIsReal(tagId)) return;
    var id = tagId.trim();
    if (window.__msdGoogleTagId === id) return;
    window.__msdGoogleTagId = id;
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }
    window.gtag("js", new Date());
    window.gtag("config", id);
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    (document.head || document.documentElement).appendChild(script);
  }

  function phoneDigits(href) {
    return String(href).replace(/\D/g, "");
  }

  function contactChannel(href) {
    var value = String(href || "");
    if (/^tel:/i.test(value) && phoneDigits(value).indexOf("3059510485") !== -1) return "phone";
    if (/^https?:\/\/(?:www\.)?wa\.me\/13059510485(?:[/?#]|$)/i.test(value)) return "whatsapp";
    return "";
  }

  function linkFromEvent(event) {
    var node = event.target;
    if (node && node.nodeType === 3) node = node.parentNode;
    if (!node || typeof node.closest !== "function") return null;
    return node.closest("a[href]");
  }

  function onClick(event) {
    try {
      var link = linkFromEvent(event);
      if (!link) return;
      var channel = contactChannel(link.getAttribute("href"));
      if (!channel) return;
      track("Contact", { content_name: channel });
    } catch (err) {
      if (window.console && console.error) console.error(err);
    }
  }

  function leadName(form) {
    if (!form) return "";
    if (form.id === "estimate-form") return "estimate";
    if (form.id === "trade-form") return "trade";
    if (form.classList && form.classList.contains("list-signup_form")) return "newsletter";
    return "";
  }

  var listWatches = typeof WeakMap === "function" ? new WeakMap() : null;

  function armNewsletterLead(form) {
    var status = form.querySelector(".list-signup_status");
    if (!status || typeof MutationObserver !== "function" || !listWatches) {
      track("Lead", { content_name: "newsletter" });
      return;
    }
    var previous = listWatches.get(form);
    if (previous) previous.disconnect();
    var fired = false;
    var observer = new MutationObserver(function () {
      if (fired || !status.classList.contains("is-success")) return;
      fired = true;
      observer.disconnect();
      listWatches.delete(form);
      track("Lead", { content_name: "newsletter" });
    });
    listWatches.set(form, observer);
    observer.observe(status, {
      attributes: true,
      attributeFilter: ["class"],
      childList: true
    });
  }

  function onSubmit(event) {
    try {
      var form = event.target;
      if (!form || form.nodeName !== "FORM") return;
      var name = leadName(form);
      if (!name) return;
      if (typeof form.checkValidity === "function" && !form.checkValidity()) return;
      if (name === "newsletter") {
        armNewsletterLead(form);
        return;
      }
      track("Lead", { content_name: name });
    } catch (err) {
      if (window.console && console.error) console.error(err);
    }
  }

  function installListeners() {
    if (window.__msdMetaPixelListeners) return;
    window.__msdMetaPixelListeners = true;
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
  }

  installPixel();
  installGoogleTag(GOOGLE_TAG_ID);
  installListeners();
})();
