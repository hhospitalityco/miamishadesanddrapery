/* Installed roller-shade estimates. Rate constants stay in this file. */
(function () {
  var WIDTH_RATE = 13;
  var MIN_SHADE = 450;
  var BLACKOUT_RATE = 0.15;
  var MOTOR_ADD = 450;
  var RANGE_HIGH = 0.15;
  var OVERSIZE_INCH = 120;
  var MAX_INCH = 400;
  var MAX_WINDOWS = 20;

  var COPY = {
    en: {
      window: "Window",
      remove: "Remove",
      removeName: "Remove window {n}",
      fascia: "Fascia is included.",
      needSize: "Add a width and height to see your estimate.",
      lineNeed: "Add width and height.",
      checkSize: "Check the size on this window.",
      widthFormat: "Enter the width in inches. Eighths are fine, like 36 1/2.",
      heightFormat: "Enter the height in inches. Eighths are fine, like 60 1/4.",
      tooBig: "That size looks off. Check that you used inches.",
      oversize: "Oversized, final price confirmed at measure.",
      rangeJoin: " to ",
      cap: "That's 20 windows. Call us and we will price a larger project.",
      sizeBits: "{w} in wide x {h} in high",
      sizeShort: "{w} in x {h} in",
      intro: "Roller shade price calculator",
      totalLabel: "Estimated installed price",
      note: "Final price confirmed after our free in-home measure. Sales tax not included.",
      whatsappHello: "Hi, I would like a roller shade estimate.",
      whatsappLead: "Hi, here is my roller shade estimate.",
      whatsappMore: "I have more windows than fit in this note. The total is listed above."
    },
    es: {
      window: "Ventana",
      remove: "Quitar",
      removeName: "Quitar ventana {n}",
      fascia: "La cenefa va incluida.",
      needSize: "Anota el ancho y el alto para ver el estimado.",
      lineNeed: "Falta el ancho y el alto.",
      checkSize: "Revisa la medida de esta ventana.",
      widthFormat: "Escribe el ancho en pulgadas. Los octavos valen, como 36 1/2.",
      heightFormat: "Escribe el alto en pulgadas. Los octavos valen, como 60 1/4.",
      tooBig: "Esa medida no cuadra. Revisa que esté en pulgadas.",
      oversize: "Medida grande, el precio final se confirma en la visita.",
      rangeJoin: " a ",
      cap: "Son 20 ventanas. Llámanos y cotizamos un proyecto más grande.",
      sizeBits: "{w} pulg de ancho x {h} pulg de alto",
      sizeShort: "{w} x {h} pulg",
      intro: "Calculadora de persianas enrollables",
      totalLabel: "Precio estimado instalado",
      note: "El precio final se confirma después de nuestra medida gratis en casa. El impuesto de venta no está incluido.",
      whatsappHello: "Hola, quiero un estimado de persianas enrollables.",
      whatsappLead: "Hola, aquí va mi estimado de persianas enrollables.",
      whatsappMore: "Tengo más ventanas de las que caben en esta nota. El total está arriba."
    }
  };

  function copyPack() {
    var lang = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
    return lang.indexOf("es") === 0 ? COPY.es : COPY.en;
  }

  function round5(n) {
    return Math.round(n / 5) * 5;
  }

  function shadePrice(widthInches, fabric, operation) {
    var base = widthInches * WIDTH_RATE;
    if (base < MIN_SHADE) base = MIN_SHADE;
    if (fabric === "blackout") base = base * (1 + BLACKOUT_RATE);
    var total = base;
    if (operation === "motorized") total += MOTOR_ADD;
    return total;
  }

  function toRange(price) {
    return {
      low: round5(price),
      high: round5(price * (1 + RANGE_HIGH))
    };
  }

  function money(amount) {
    var rounded = Math.round(amount);
    var digits = String(Math.abs(rounded));
    var parts = [];
    while (digits.length > 3) {
      parts.unshift(digits.slice(-3));
      digits = digits.slice(0, -3);
    }
    parts.unshift(digits);
    return (rounded < 0 ? "-$" : "$") + parts.join(",");
  }

  var UNICODE_FRACTIONS = {
    "½": " 1/2",
    "¼": " 1/4",
    "¾": " 3/4",
    "⅛": " 1/8",
    "⅜": " 3/8",
    "⅝": " 5/8",
    "⅞": " 7/8"
  };

  function parseInches(raw) {
    var text = String(raw == null ? "" : raw);
    if (!String(text).trim()) return { empty: true };
    Object.keys(UNICODE_FRACTIONS).forEach(function (ch) {
      text = text.split(ch).join(UNICODE_FRACTIONS[ch]);
    });
    text = text.replace(/[″”]/g, '"').replace(/″/g, "");
    text = text.replace(/\s*(?:inches|inch|in\.?|")\s*$/i, "");
    text = text.replace(/\s+/g, " ").trim();
    text = text.replace(/(\d)\s*-\s*(\d)/, "$1 $2");
    var mixed = text.match(/^(\d+(?:\.\d+)?)(?:\s+)(\d+)\s*\/\s*(\d+)$/);
    var only = text.match(/^(\d+)\s*\/\s*(\d+)$/);
    var decimal = text.match(/^(\d+(?:\.\d+)?)$/);
    var value = null;
    if (mixed) {
      var frac = fraction(mixed[2], mixed[3]);
      if (frac == null) return { error: "format" };
      value = parseFloat(mixed[1]) + frac;
    } else if (only) {
      var part = fraction(only[1], only[2]);
      if (part == null) return { error: "format" };
      value = part;
    } else if (decimal) {
      value = parseFloat(decimal[1]);
    } else {
      return { error: "format" };
    }
    if (!isFinite(value) || value <= 0) return { error: "format" };
    if (value > MAX_INCH) return { error: "big" };
    return { value: value };
  }

  function fraction(num, den) {
    var n = parseInt(num, 10);
    var d = parseInt(den, 10);
    if (d !== 2 && d !== 4 && d !== 8) return null;
    if (n < 0 || n >= d) return null;
    return n / d;
  }

  function looksPartial(raw) {
    var text = String(raw == null ? "" : raw);
    if (!text.trim()) return false;
    if (/[.\-/\s]$/.test(text)) return true;
    var trimmed = text.trim();
    if (/^\d+\s+\d+$/.test(trimmed)) return true;
    if (/^\d+\s*-\s*\d+$/.test(trimmed)) return true;
    return false;
  }

  function fieldError(parsed, touched, raw, which, copy) {
    if (parsed.empty) return "";
    if (!parsed.error) return "";
    if (!touched && looksPartial(raw)) return "";
    if (parsed.error === "big") return copy.tooBig;
    return which === "height" ? copy.heightFormat : copy.widthFormat;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      parseInches: parseInches,
      shadePrice: shadePrice,
      toRange: toRange,
      round5: round5,
      money: money
    };
  }

  if (typeof document === "undefined") return;

  function boot() {
    var list = document.getElementById("window-list");
    var template = document.getElementById("window-template");
    var addBtn = document.getElementById("add-window");
    var capNote = document.getElementById("window-cap");
    var linesEl = document.getElementById("calc-lines");
    var totalEl = document.getElementById("project-total");
    var totalLabel = document.getElementById("total-label");
    var oversizeEl = document.getElementById("calc-oversize");
    var form = document.getElementById("calc-lead");
    var messageBox = document.getElementById("calc-message");
    var submitBtn = document.getElementById("calc-submit");
    var whatsapp = document.getElementById("calc-whatsapp");
    var book = document.getElementById("book-measure");
    if (!list || !template || !totalEl) return;

    var copy = copyPack();
    if (capNote) capNote.textContent = copy.cap;

    function rows() {
      return Array.prototype.slice.call(list.querySelectorAll(".price-calc_window"));
    }

    function renumber() {
      rows().forEach(function (row, index) {
        var n = index + 1;
        var legend = row.querySelector("[data-legend]");
        if (legend) legend.textContent = copy.window + " " + n;
        ["width", "height"].forEach(function (field) {
          var input = row.querySelector('[data-field="' + field + '"]');
          var label = row.querySelector('[data-for="' + field + '"]');
          var error = row.querySelector('[data-error="' + field + '"]');
          if (input) input.id = field + "-" + n;
          if (label && input) label.htmlFor = input.id;
          if (error) error.id = field + "-error-" + n;
        });
        ["fabric", "operation"].forEach(function (field) {
          var input = row.querySelector('[data-field="' + field + '"]');
          var label = row.querySelector('[data-for="' + field + '"]');
          if (input) input.id = field + "-" + n;
          if (label && input) label.htmlFor = input.id;
        });
        var remove = row.querySelector("[data-remove]");
        if (remove) {
          remove.textContent = copy.remove;
          remove.setAttribute("aria-label", copy.removeName.replace("{n}", String(n)));
          remove.hidden = rows().length < 2;
        }
      });
      if (addBtn) addBtn.disabled = rows().length >= MAX_WINDOWS;
      if (capNote) capNote.hidden = rows().length < MAX_WINDOWS;
    }

    function addRow(shouldFocus) {
      if (rows().length >= MAX_WINDOWS) return;
      var node = template.content.firstElementChild.cloneNode(true);
      list.appendChild(node);
      renumber();
      render();
      if (shouldFocus === false) return;
      var width = node.querySelector('[data-field="width"]');
      if (width) width.focus();
    }

    function removeRow(row) {
      if (rows().length < 2) return;
      var index = rows().indexOf(row);
      row.remove();
      renumber();
      render();
      var next = rows()[Math.max(0, index - 1)];
      var focus = next && next.querySelector('[data-field="width"]');
      if (focus) focus.focus();
    }

    function selectedText(select) {
      if (!select) return "";
      var opt = select.options[select.selectedIndex];
      return opt ? opt.text.replace(/\s+/g, " ").trim() : "";
    }

    function readRow(row) {
      var widthInput = row.querySelector('[data-field="width"]');
      var heightInput = row.querySelector('[data-field="height"]');
      var fabric = row.querySelector('[data-field="fabric"]');
      var operation = row.querySelector('[data-field="operation"]');
      var widthRaw = widthInput ? widthInput.value : "";
      var heightRaw = heightInput ? heightInput.value : "";
      var widthParsed = parseInches(widthRaw);
      var heightParsed = parseInches(heightRaw);
      var widthMsg = fieldError(widthParsed, widthInput && widthInput.dataset.touched === "1", widthRaw, "width", copy);
      var heightMsg = fieldError(heightParsed, heightInput && heightInput.dataset.touched === "1", heightRaw, "height", copy);
      setFieldError(widthInput, row.querySelector('[data-error="width"]'), widthMsg);
      setFieldError(heightInput, row.querySelector('[data-error="height"]'), heightMsg);
      var started = !!String(widthRaw).trim() || !!String(heightRaw).trim();
      var valid = !!(widthParsed.value && heightParsed.value && !widthMsg && !heightMsg);
      var price = null;
      var range = null;
      var oversized = false;
      if (valid) {
        price = shadePrice(widthParsed.value, fabric ? fabric.value : "light", operation ? operation.value : "manual");
        range = toRange(price);
        oversized = widthParsed.value > OVERSIZE_INCH || heightParsed.value > OVERSIZE_INCH;
      }
      return {
        started: started,
        valid: valid,
        problem: started && !valid && (!!widthMsg || !!heightMsg),
        widthText: String(widthRaw).trim(),
        heightText: String(heightRaw).trim(),
        fabric: selectedText(fabric),
        operation: selectedText(operation),
        range: range,
        oversized: oversized
      };
    }

    function setFieldError(input, errorEl, message) {
      if (!input || !errorEl) return;
      if (message) {
        errorEl.hidden = false;
        errorEl.textContent = message;
        input.setAttribute("aria-invalid", "true");
        input.setAttribute("aria-describedby", "inch-hint " + errorEl.id);
      } else {
        errorEl.hidden = true;
        errorEl.textContent = "";
        input.removeAttribute("aria-invalid");
        input.setAttribute("aria-describedby", "inch-hint");
      }
    }

    function rangeText(range) {
      return money(range.low) + copy.rangeJoin + money(range.high);
    }

    function fillSize(pattern, row) {
      return pattern.replace("{w}", row.widthText).replace("{h}", row.heightText);
    }

    function lineSentence(row, n) {
      var sentence =
        copy.window +
        " " +
        n +
        ": " +
        fillSize(copy.sizeBits, row) +
        ". " +
        row.fabric +
        ". " +
        row.operation +
        ". " +
        copy.fascia +
        " " +
        rangeText(row.range) +
        ".";
      if (row.oversized) sentence += " " + copy.oversize;
      return sentence;
    }

    function render() {
      var data = rows().map(readRow);
      var priced = data.filter(function (row) {
        return row.valid;
      });
      linesEl.replaceChildren();
      data.forEach(function (row, index) {
        if (!row.started && !row.valid) return;
        var item = document.createElement("li");
        var name = document.createElement("span");
        name.className = "price-calc_line-name";
        name.textContent = copy.window + " " + (index + 1);
        var spec = document.createElement("span");
        spec.className = "price-calc_line-spec";
        if (row.valid) {
          spec.textContent =
            fillSize(copy.sizeShort, row) +
            ". " +
            row.fabric +
            ". " +
            row.operation +
            ". " +
            copy.fascia;
        } else if (row.problem) {
          spec.textContent = copy.checkSize;
        } else {
          spec.textContent = copy.lineNeed;
        }
        item.appendChild(name);
        item.appendChild(spec);
        if (row.valid) {
          var price = document.createElement("span");
          price.className = "price-calc_line-price";
          price.textContent = rangeText(row.range);
          item.appendChild(price);
          if (row.oversized) {
            var flag = document.createElement("span");
            flag.className = "price-calc_line-flag";
            flag.textContent = copy.oversize;
            item.appendChild(flag);
          }
        }
        linesEl.appendChild(item);
      });
      linesEl.hidden = linesEl.childElementCount === 0;

      var anyOver = priced.some(function (row) {
        return row.oversized;
      });
      if (oversizeEl) {
        oversizeEl.hidden = !anyOver;
        oversizeEl.textContent = copy.oversize;
      }

      var message;
      if (!priced.length) {
        if (totalLabel) totalLabel.hidden = true;
        totalEl.textContent = copy.needSize;
        totalEl.classList.add("is-prompt");
        message = copy.intro + "\n" + copy.needSize;
      } else {
        if (totalLabel) totalLabel.hidden = false;
        var low = 0;
        var high = 0;
        priced.forEach(function (row) {
          low += row.range.low;
          high += row.range.high;
        });
        totalEl.textContent = money(low) + copy.rangeJoin + money(high);
        totalEl.classList.remove("is-prompt");
        var lines = [copy.intro];
        data.forEach(function (row, index) {
          if (row.valid) lines.push(lineSentence(row, index + 1));
        });
        lines.push(copy.totalLabel + ": " + money(low) + copy.rangeJoin + money(high) + ".");
        if (anyOver) lines.push(copy.oversize);
        lines.push(copy.note);
        message = lines.join("\n");
      }

      if (messageBox) {
        messageBox.readOnly = true;
        messageBox.value = message;
      }
      if (submitBtn) submitBtn.disabled = priced.length === 0;
      if (whatsapp) {
        var waText = priced.length ? copy.whatsappLead + "\n" + message : copy.whatsappHello;
        var href = "https://wa.me/13059510485?text=" + encodeURIComponent(waText);
        if (href.length > 1800 && priced.length) {
          var short = [copy.whatsappLead, copy.intro, totalEl.textContent, anyOver ? copy.oversize : "", copy.note, copy.whatsappMore]
            .filter(Boolean)
            .join("\n");
          href = "https://wa.me/13059510485?text=" + encodeURIComponent(short);
        }
        whatsapp.href = href;
      }
      return { priced: priced.length, message: message };
    }

    if (addBtn) {
      addBtn.addEventListener("click", function () {
        addRow();
      });
    }
    list.addEventListener("input", function (event) {
      if (!event.target || !event.target.closest(".price-calc_window")) return;
      render();
    });
    list.addEventListener("change", function (event) {
      if (!event.target || !event.target.closest(".price-calc_window")) return;
      render();
    });
    list.addEventListener("focusout", function (event) {
      var field = event.target && event.target.closest("[data-field]");
      if (!field || (field.dataset.field !== "width" && field.dataset.field !== "height")) return;
      field.dataset.touched = "1";
      render();
    });
    list.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-remove]");
      if (!btn || !list.contains(btn)) return;
      var row = btn.closest(".price-calc_window");
      if (row) removeRow(row);
    });

    if (form) {
      form.addEventListener(
        "submit",
        function (event) {
          var state = render();
          if (!state.priced) {
            event.preventDefault();
            event.stopPropagation();
            var width = list.querySelector('[data-field="width"]');
            if (width) {
              width.dataset.touched = "1";
              render();
              width.focus();
            }
            return;
          }
          if (messageBox) messageBox.value = state.message;
        },
        true
      );
    }

    if (book) {
      book.addEventListener("toggle", function () {
        if (!book.open) return;
        window.setTimeout(function () {
          var name = document.getElementById("calc-name");
          if (name) name.focus();
        }, 0);
      });
    }

    if (!rows().length) addRow(false);
    else {
      renumber();
      render();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
