/* Every public page loads this file. Tracking lives in meta-pixel.js.
   Lead forms post to MSD_FORM_ENDPOINT, directly under this comment.

   Default is FormSubmit AJAX, which emails hhospitalityco@gmail.com.
   Confirm the first FormSubmit activation email before later leads deliver.

   Swap MSD_FORM_ENDPOINT to move providers. Leave it empty to skip the
   network post and show the email fallback instead.
   - Formspree:  "https://formspree.io/f/xxxxxxxx"
   - Web3Forms:  "https://api.web3forms.com/submit"
     and set MSD_WEB3FORMS_ACCESS_KEY to the access key. */
var MSD_FORM_ENDPOINT = "https://formsubmit.co/ajax/hhospitalityco@gmail.com";
var MSD_WEB3FORMS_ACCESS_KEY = "";

/* The Meta Pixel loader stays above the UI. A failure here must not block it. */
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
  var UI = {
    en: {
      menuOpen: "Open menu",
      menuClose: "Close menu",
      formInvalid: "Please check the form and try again.",
      fieldFallback: "This field",
      categoryInvalid: "Select at least one product category.",
      categoryLegend: "Product categories",
      sendFail: "We couldn't send that just now. ",
      sending: "Sending… please keep this page open.",
      emailInstead: "Email it instead",
      orCall: ", or call ",
      listUnreachable: "We couldn't reach the list just now.",
      listThanks:
        "Thank you. You're on the list, and we'll follow up with a free in-home measure and estimate.",
      listCouldnt: "We couldn't add you just now.",
      hostedSignup: "Use the hosted sign-up page",
      success: {
        estimate:
          "Thank you. Your estimate request is in. We will follow up at the email or phone you sent. For anything sooner, call 305-951-0485.",
        trade: "Thank you. Your trade inquiry is in. We will reply with next steps for the project.",
        swatches:
          "Thank you. Your swatch request is in. We will mail the samples to the address you sent and write if we need one more detail.",
        order:
          "Order request received. We'll send your secure payment link within 1 business day."
      }
    },
    es: {
      menuOpen: "Abrir menú",
      menuClose: "Cerrar menú",
      formInvalid: "Revise el formulario e inténtelo de nuevo.",
      fieldFallback: "Este campo",
      categoryInvalid: "Seleccione al menos una categoría.",
      categoryLegend: "Categorías de producto",
      sendFail: "No pudimos enviar el formulario en este momento. ",
      sending: "Enviando… por favor no cierre esta página.",
      emailInstead: "Envíelo por correo",
      orCall: ", o llame al ",
      listUnreachable: "No pudimos conectar con la lista en este momento.",
      listThanks:
        "Gracias. Quedó en la lista y le escribiremos para coordinar una medida y un presupuesto sin costo.",
      listCouldnt: "No pudimos añadirlo en este momento.",
      hostedSignup: "Use la página de registro",
      success: {
        estimate:
          "Gracias. Recibimos su solicitud de presupuesto. Le escribiremos al correo o al teléfono que envió. Si lo necesita antes, llame al 305-951-0485.",
        trade:
          "Gracias. Recibimos su consulta para el programa trade. Le responderemos con los siguientes pasos del proyecto.",
        swatches:
          "Gracias. Recibimos su solicitud de muestras. Las enviaremos a la dirección indicada y le escribiremos si falta algún detalle.",
        order:
          "Recibimos su pedido. Le enviaremos el enlace de pago seguro en el plazo de 1 día hábil."
      }
    }
  };

  function ui(key) {
    var lang = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
    var pack = lang.indexOf("es") === 0 ? UI.es : UI.en;
    return pack[key];
  }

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
    hamburger.setAttribute("aria-label", open ? ui("menuClose") : ui("menuOpen"));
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
    if (!hamburger.hasAttribute("aria-label")) hamburger.setAttribute("aria-label", ui("menuOpen"));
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

  function validityText(invalid) {
    var lang = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
    if (lang.indexOf("es") !== 0) return invalid.validationMessage || "";
    var state = invalid.validity;
    if (!state) return "";
    if (state.valueMissing) return "Complete este campo.";
    if (state.typeMismatch && invalid.type === "email") return "Escriba un correo válido.";
    if (state.typeMismatch) return "Use un formato válido.";
    if (state.patternMismatch) return "Use el formato indicado.";
    if (state.tooLong) return "El texto es demasiado largo.";
    if (state.customError) return invalid.validationMessage || ui("categoryInvalid");
    return "Revise este campo.";
  }

  function fieldMessage(form) {
    var invalid = form.querySelector("input:invalid, select:invalid, textarea:invalid");
    if (!invalid) return ui("formInvalid");
    var label = invalid.id ? form.querySelector('label[for="' + invalid.id + '"]') : null;
    var name = label ? label.textContent.replace(/\s+/g, " ").trim() : "";
    if (!name && invalid.name === "Product categories") {
      var legend = invalid.closest("fieldset") && invalid.closest("fieldset").querySelector("legend");
      name = legend ? legend.textContent.replace(/\s+/g, " ").trim() : ui("categoryLegend");
    }
    if (!name) name = ui("fieldFallback");
    return name + ": " + (validityText(invalid) || ui("formInvalid"));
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

  function formSuccess(kind) {
    var messages = ui("success");
    return messages[kind] || messages.estimate;
  }

  function trackConversion(detail) {
    if (typeof window.msdTrack === "function") {
      window.msdTrack(detail);
      return;
    }
    window.__msdTrackQueue = window.__msdTrackQueue || [];
    window.__msdTrackQueue.push(detail);
  }

  function formKind(form) {
    return form.getAttribute("data-form-kind") || "";
  }

  function emailValue(form) {
    var field = form.querySelector('input[type="email"]');
    return field ? String(field.value).trim() : "";
  }

  function appendField(payload, key, value) {
    var text = String(value).trim();
    if (!text || key.charAt(0) === "_") return;
    if (payload[key]) payload[key] += ", " + text;
    else payload[key] = text;
  }

  function payloadFromForm(form) {
    var payload = {};
    new FormData(form).forEach(function (value, key) {
      appendField(payload, key, value);
    });
    payload._subject = form.getAttribute("data-subject") || "Website request — The Hospitality House Co.";
    payload._template = "table";
    payload._captcha = "false";
    payload.Page = window.location.href;
    var reply = emailValue(form);
    if (reply) payload._replyto = reply;
    var endpoint = String(MSD_FORM_ENDPOINT || "").trim();
    if (endpoint.indexOf("web3forms.com") !== -1 && MSD_WEB3FORMS_ACCESS_KEY) {
      payload.access_key = MSD_WEB3FORMS_ACCESS_KEY;
      payload.subject = payload._subject;
    }
    return payload;
  }

  function honeypotTripped(form) {
    var trap = form.querySelector('input[name="_honey"], input[name="_gotcha"]');
    return !!(trap && String(trap.value).trim());
  }

  function mailtoHref(form) {
    var to = form.getAttribute("data-mailto") || "hhospitalityco@gmail.com";
    var subject = form.getAttribute("data-subject") || "Website request — The Hospitality House Co.";
    var lines = [];
    new FormData(form).forEach(function (value, key) {
      if (key.charAt(0) === "_") return;
      var text = String(value).trim();
      if (!text) return;
      lines.push(key + ": " + text);
    });
    lines.push("");
    lines.push("Sent from " + window.location.href);
    return (
      "mailto:" +
      to +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(lines.join("\n"))
    );
  }

  function showStatus(status, ok, build) {
    if (!status) return;
    prepareStatus(status);
    status.hidden = false;
    status.classList.toggle("is-error", !ok);
    status.classList.toggle("is-success", ok);
    status.replaceChildren();
    build(status);
    if (typeof status.focus === "function") status.focus();
  }

  function showThanks(form, status) {
    var kind = formKind(form);
    var message = formSuccess(kind);
    showStatus(status, true, function (node) {
      node.appendChild(document.createTextNode(message));
    });
    form.classList.add("is-done");
  }

  /* Delivery reliability (staged Dec 23, 2026):
     FormSubmit is often slow (measured 26 to 55 s per response on Dec 23).
     The old 12 s abort cancelled requests before FormSubmit answered, so the
     visitor saw the error and, when the wait happened during the CORS
     preflight, the POST was never sent. Each attempt now gets 60 s, and a
     failed attempt is retried once after 2 s. A retry reuses the same
     submission_id so a later lead log can spot duplicates. */
  var FORM_ATTEMPT_TIMEOUT_MS = 60000;
  var FORM_MAX_ATTEMPTS = 2;
  var FORM_RETRY_DELAY_MS = 2000;

  function newSubmissionId() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    } catch (err) {}
    return "s-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function showSending(status) {
    showStatus(status, true, function (node) {
      node.appendChild(document.createTextNode(ui("sending")));
    });
    if (status) status.classList.remove("is-success");
  }

  function postLead(endpoint, payload) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (controller) controller.abort();
    }, FORM_ATTEMPT_TIMEOUT_MS);
    return fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    })
      .then(function (response) {
        return response.json().catch(function () {
          return {};
        }).then(function (data) {
          window.clearTimeout(timer);
          if (!endpointAccepts(endpoint, data, response.ok)) {
            var refused = new Error("endpoint refused");
            refused.refused = true;
            throw refused;
          }
          return true;
        });
      })
      .catch(function (err) {
        window.clearTimeout(timer);
        throw err;
      });
  }

  function postLeadWithRetry(endpoint, payload, attempt) {
    attempt = attempt || 1;
    return postLead(endpoint, payload).catch(function (err) {
      if (attempt >= FORM_MAX_ATTEMPTS) throw err;
      return new Promise(function (resolve) {
        window.setTimeout(resolve, FORM_RETRY_DELAY_MS);
      }).then(function () {
        return postLeadWithRetry(endpoint, payload, attempt + 1);
      });
    });
  }

  function showFallback(form, status) {
    showStatus(status, false, function (node) {
      node.appendChild(document.createTextNode(ui("sendFail")));
      var mail = document.createElement("a");
      mail.href = mailtoHref(form);
      mail.textContent = ui("emailInstead");
      node.appendChild(mail);
      node.appendChild(document.createTextNode(ui("orCall")));
      var phone = document.createElement("a");
      phone.href = "tel:+13059510485";
      phone.textContent = "305-951-0485";
      node.appendChild(phone);
      node.appendChild(document.createTextNode("."));
    });
  }

  function endpointAccepts(endpoint, data, responseOk) {
    if (!data || typeof data !== "object") return responseOk;
    if (endpoint.indexOf("formsubmit.co") !== -1) {
      return data.success === true || data.success === "true";
    }
    if (endpoint.indexOf("web3forms.com") !== -1) return data.success === true;
    if (endpoint.indexOf("formspree.io") !== -1) return responseOk && !data.error;
    return responseOk;
  }

  function prepareCategories(form) {
    var boxes = form.querySelectorAll('input[name="Product categories"]');
    if (!boxes.length) return;
    var any = false;
    for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) any = true;
    var message = any ? "" : ui("categoryInvalid");
    for (var j = 0; j < boxes.length; j++) boxes[j].setCustomValidity(message);
  }

  document.querySelectorAll("form[data-mailto]").forEach(function (form) {
    var status = form.querySelector(".form-mailto-status");
    var button = form.querySelector('[type="submit"]');
    prepareStatus(status);
    watchInvalid(form, status);
    form.addEventListener("change", function (event) {
      if (event.target && event.target.name === "Product categories") prepareCategories(form);
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      prepareCategories(form);
      if (typeof form.reportValidity === "function" && !form.checkValidity()) {
        showFormError(form, status);
        return;
      }
      if (honeypotTripped(form)) {
        showThanks(form, status);
        return;
      }
      var endpoint = String(MSD_FORM_ENDPOINT || "").trim();
      if (!endpoint) {
        showFallback(form, status);
        return;
      }
      if (button) button.disabled = true;
      showSending(status);
      var payload = payloadFromForm(form);
      payload.submission_id = newSubmissionId();
      postLeadWithRetry(endpoint, payload)
        .then(function () {
          if (button) button.disabled = false;
          showThanks(form, status);
          trackConversion({
            kind: "lead",
            lead_type: formKind(form) || "estimate",
            form_id: form.id || ""
          });
        })
        .catch(function () {
          if (button) button.disabled = false;
          showFallback(form, status);
        });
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
      link.textContent = ui("hostedSignup");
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
        showListStatus(status, false, ui("listUnreachable"));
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
            msg || ui("listThanks")
          );
          form.classList.add("is-done");
          form.reset();
          if (status && typeof status.focus === "function") status.focus();
          return;
        }
        showListStatus(status, false, msg || ui("listCouldnt"));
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
            showListStatus(status, false, ui("listUnreachable"));
            return;
          }
          handle(data2);
        });
      });
    });
  });
})();
