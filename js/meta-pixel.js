/* Tracking for The Hospitality House Co.
   Loaded by js/site.js on every public page. This is the only install.

   Paste real IDs into the slots below. An empty string does not load that
   tag and does not send a hit. Do not put placeholders (GTM-XXXX, YOUR_ID)
   in these strings.

   GOOGLE_TAG_ID is the live GA4 measurement ID. gtag.js loads on every page,
   config sends page_view, and lead, swatch, trade, and phone/WhatsApp
   contact events call gtag as well. Leave GTM_CONTAINER_ID empty unless the
   container is meant to replace this tag. A GTM GA4 tag on All Pages already
   records the page view, so do not run both or the page_view hit doubles.

   LinkedIn conversion IDs are optional. The partner ID alone loads the
   Insight tag for retargeting. A conversion fires only when its ID is set. */
(function () {
  var META_PIXEL_ID = "1165271472537261";

  var GTM_CONTAINER_ID = "";
  var GOOGLE_TAG_ID = "G-GTSHXC4N0L";
  var LINKEDIN_PARTNER_ID = "";
  var PINTEREST_TAG_ID = "";

  var LINKEDIN_CONVERSION_IDS = {
    lead: "",
    swatch_request: "",
    trade_inquiry: "",
    contact: ""
  };

  function configuredId(value, pattern) {
    if (typeof value !== "string") return "";
    var id = value.trim();
    if (!id || !pattern.test(id)) return "";
    if (/X{3,}/i.test(id)) return "";
    if (/placeholder|your[_-]?id|todo|changeme/i.test(id)) return "";
    return id;
  }

  function pushDataLayer(eventName, params) {
    window.dataLayer = window.dataLayer || [];
    var payload = { event: eventName };
    if (params) {
      for (var key in params) {
        if (Object.prototype.hasOwnProperty.call(params, key) && params[key] !== "") {
          payload[key] = params[key];
        }
      }
    }
    window.dataLayer.push(payload);
  }

  function meta(eventName, params, custom) {
    try {
      if (typeof window.fbq !== "function") return;
      var args = [custom ? "trackCustom" : "track", eventName];
      if (params) args.push(params);
      window.fbq.apply(window, args);
    } catch (err) {
      if (window.console && console.error) console.error(err);
    }
  }

  function gtagEvent(eventName, params) {
    try {
      if (typeof window.gtag !== "function") return;
      window.gtag("event", eventName, params || {});
    } catch (err) {
      if (window.console && console.error) console.error(err);
    }
  }

  function pinterest(eventName, params) {
    try {
      if (typeof window.pintrk !== "function") return;
      if (params) window.pintrk("track", eventName, params);
      else window.pintrk("track", eventName);
    } catch (err) {
      if (window.console && console.error) console.error(err);
    }
  }

  function linkedIn(slot) {
    try {
      var id = configuredId(LINKEDIN_CONVERSION_IDS[slot] || "", /^\d{4,12}$/);
      if (!id || typeof window.lintrk !== "function") return;
      window.lintrk("track", { conversion_id: Number(id) });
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

  function installGtm(containerId) {
    if (window.__msdGtmId === containerId) return;
    window.__msdGtmId = containerId;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(containerId);
    (document.head || document.documentElement).appendChild(script);
  }

  function installGoogleTag(tagId) {
    if (window.__msdGoogleTagId === tagId) return;
    window.__msdGoogleTagId = tagId;
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }
    window.gtag("js", new Date());
    window.gtag("config", tagId);
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(tagId);
    (document.head || document.documentElement).appendChild(script);
  }

  function installLinkedIn(partnerId) {
    if (window.__msdLinkedInId === partnerId) return;
    window.__msdLinkedInId = partnerId;
    window._linkedin_partner_id = partnerId;
    window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
    window._linkedin_data_partner_ids.push(partnerId);
    if (typeof window.lintrk !== "function") {
      window.lintrk = function (a, b) {
        window.lintrk.q.push([a, b]);
      };
      window.lintrk.q = [];
    }
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
    (document.head || document.documentElement).appendChild(script);
  }

  function installPinterest(tagId) {
    if (window.__msdPinterestId === tagId) return;
    window.__msdPinterestId = tagId;
    if (typeof window.pintrk !== "function") {
      window.pintrk = function () {
        window.pintrk.queue.push(Array.prototype.slice.call(arguments));
      };
      window.pintrk.queue = [];
      window.pintrk.version = "3.0";
      var script = document.createElement("script");
      script.async = true;
      script.src = "https://s.pinimg.com/ct/core.js";
      (document.head || document.documentElement).appendChild(script);
    }
    window.pintrk("load", tagId);
    window.pintrk("page");
  }

  function recordPageView() {
    if (window.__msdPageView) return;
    window.__msdPageView = true;
    pushDataLayer("page_view", {
      page_location: window.location.href,
      page_path: window.location.pathname + window.location.search,
      page_title: document.title
    });
  }

  function trackContact(method) {
    var params = { content_name: method, method: method };
    meta("Contact", { content_name: method });
    pushDataLayer("contact", params);
    gtagEvent("contact", { method: method });
    pinterest("custom", { event_name: "Contact", method: method });
    linkedIn("contact");
  }

  function trackLead(detail) {
    var type = (detail && detail.lead_type) || "estimate";
    var formId = (detail && detail.form_id) || "";
    var content = { content_name: type, content_category: type };
    meta("Lead", content);
    var layerParams = { lead_type: type, form_id: formId, content_name: type };
    if (type === "swatches") {
      meta("SwatchRequest", layerParams, true);
      pushDataLayer("swatch_request", layerParams);
      gtagEvent("swatch_request", layerParams);
      pinterest("lead", { lead_type: "swatches" });
      linkedIn("swatch_request");
      return;
    }
    if (type === "trade") {
      meta("TradeInquiry", layerParams, true);
      pushDataLayer("trade_inquiry", layerParams);
      gtagEvent("trade_inquiry", layerParams);
      pinterest("lead", { lead_type: "trade" });
      linkedIn("trade_inquiry");
      return;
    }
    pushDataLayer("generate_lead", layerParams);
    gtagEvent("generate_lead", layerParams);
    pinterest("lead", { lead_type: type });
    linkedIn("lead");
  }

  window.msdTrack = function (detail) {
    try {
      if (!detail) return;
      if (detail.kind === "contact") {
        trackContact(detail.method || "phone");
        return;
      }
      trackLead(detail);
    } catch (err) {
      if (window.console && console.error) console.error(err);
    }
  };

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
      trackContact(channel);
    } catch (err) {
      if (window.console && console.error) console.error(err);
    }
  }

  function leadName(form) {
    if (!form) return "";
    if (form.id === "estimate-form") return "estimate";
    if (form.id === "trade-form") return "trade";
    if (form.id === "swatch-form") return "swatches";
    if (form.classList && form.classList.contains("list-signup_form")) return "newsletter";
    return "";
  }

  var listWatches = typeof WeakMap === "function" ? new WeakMap() : null;

  function armNewsletterLead(form) {
    var status = form.querySelector(".list-signup_status");
    if (!status || typeof MutationObserver !== "function" || !listWatches) {
      trackLead({ lead_type: "newsletter", form_id: form.id || "newsletter" });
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
      trackLead({ lead_type: "newsletter", form_id: form.id || "newsletter" });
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
      if (form.getAttribute("data-track-on") === "success") return;
      var name = leadName(form);
      if (!name) return;
      if (typeof form.checkValidity === "function" && !form.checkValidity()) return;
      if (name === "newsletter") {
        armNewsletterLead(form);
        return;
      }
      trackLead({ lead_type: name, form_id: form.id || "" });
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

  recordPageView();
  installPixel();

  var gtmId = configuredId(GTM_CONTAINER_ID, /^GTM-[A-Z0-9]+$/);
  var googleId = configuredId(GOOGLE_TAG_ID, /^(?:G|AW)-[A-Z0-9]+$/i);
  var linkedInId = configuredId(LINKEDIN_PARTNER_ID, /^\d{4,12}$/);
  var pinterestId = configuredId(PINTEREST_TAG_ID, /^\d{4,15}$/);
  if (gtmId) installGtm(gtmId);
  if (googleId) installGoogleTag(googleId);
  if (linkedInId) installLinkedIn(linkedInId);
  if (pinterestId) installPinterest(pinterestId);

  installListeners();

  if (window.__msdTrackQueue && window.__msdTrackQueue.length) {
    var queued = window.__msdTrackQueue.splice(0, window.__msdTrackQueue.length);
    for (var q = 0; q < queued.length; q++) window.msdTrack(queued[q]);
  }
})();
