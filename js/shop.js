/* Shop UI for shop.html and es/tienda.html.
   Prices come from MiamiMadePricing. Request mode lets site.js post the
   lead form. Stripe mode stops that post and calls the Worker. */
var COPY = {
  en: {
    summaryLabel: "Your price",
    each: "{price} each, qty {qty}",
    subtotal: "Shades",
    drapery: "Drapery",
    items: "Items",
    shipping: "Shipping",
    total: "Total",
    totalPending: "Add a state",
    shippingPending: "Pending",
    order: "Order",
    needState: "Choose a state to see shipping.",
    needSize: "Enter a width and a height.",
    needPolicy: "Confirm the made-to-order policy before sending the order.",
    invalid: "Check the form and try again.",
    pending: "Price updates as you enter the size.",
    call: "Call for a quote.",
    tax: "Florida sales tax applies to Florida orders. It is added on the payment link.",
    pay: "Pay securely",
    noWorker: "Secure checkout is not connected yet. Call 305-951-0485.",
    stripeFail: "We could not open secure checkout. Call 305-951-0485.",
    paid: "Payment received. We are making your shade in Miami.",
    canceled: "Payment was canceled. Your shade is not ordered yet.",
    roomFallback: "Shade",
    defaultRoom: "Living room",
    fabricLight: "light filtering",
    fabricBlackout: "blackout",
    liftManual: "manual",
    liftMotor: "Somfy motorized",
    errors: {
      "width-min": "Minimum width is 12 inches.",
      "width-max": "Over 84 inches wide.",
      "height-min": "Minimum height is 12 inches.",
      "height-max": "Maximum height is 144 inches.",
      quantity: "Quantity has to be between 1 and 20.",
      measurements: "Use whole inches plus eighths.",
      empty: "Add a shade or a drapery panel to see the price.",
      "drape-width-min": "Minimum finished width is 12 inches.",
      "drape-width-max": "Over 120 inches wide.",
      "drape-length-min": "Minimum finished length is 24 inches.",
      "drape-length-max": "Over 130 inches long.",
      "sheer-blackout": "Ivory sheer cannot be blackout lined.",
      "drape-fabric": "Choose a fabric."
    }
  },
  es: {
    summaryLabel: "Su precio",
    each: "{price} cada una, cant. {qty}",
    subtotal: "Persianas",
    drapery: "Cortinas",
    items: "Artículos",
    shipping: "Envío",
    total: "Total",
    totalPending: "Elija un estado",
    shippingPending: "Pendiente",
    order: "Pedir",
    needState: "Elija un estado para ver el envío.",
    needSize: "Escriba el ancho y el alto.",
    needPolicy: "Confirme la política de pedido antes de enviarlo.",
    invalid: "Revise el formulario e inténtelo de nuevo.",
    pending: "El precio se actualiza al escribir la medida.",
    call: "Llame para un presupuesto.",
    tax: "Los pedidos a Florida pagan el impuesto de Florida. Se suma en el enlace de pago.",
    pay: "Pagar de forma segura",
    noWorker: "El pago seguro todavía no está conectado. Llame al 305-951-0485.",
    stripeFail: "No pudimos abrir el pago seguro. Llame al 305-951-0485.",
    paid: "Recibimos el pago. Estamos haciendo su persiana en Miami.",
    canceled: "El pago se canceló. La persiana todavía no está pedida.",
    roomFallback: "Persiana",
    defaultRoom: "Sala",
    fabricLight: "filtrado de luz",
    fabricBlackout: "blackout",
    liftManual: "manual",
    liftMotor: "motorizada Somfy",
    errors: {
      "width-min": "El ancho mínimo es 12 pulgadas.",
      "width-max": "Pasa de 84 pulgadas de ancho.",
      "height-min": "El alto mínimo es 12 pulgadas.",
      "height-max": "El alto máximo es 144 pulgadas.",
      quantity: "La cantidad tiene que estar entre 1 y 20.",
      measurements: "Use pulgadas enteras y octavos.",
      empty: "Agregue una persiana o una cortina para ver el precio.",
      "drape-width-min": "El ancho terminado mínimo es 12 pulgadas.",
      "drape-width-max": "Pasa de 120 pulgadas de ancho.",
      "drape-length-min": "El largo terminado mínimo es 24 pulgadas.",
      "drape-length-max": "Pasa de 130 pulgadas de largo.",
      "sheer-blackout": "El sheer marfil no puede llevar forro blackout.",
      "drape-fabric": "Elija una tela."
    }
  }
};

(function () {
  var pricing = window.MiamiMadePricing;
  if (!pricing) return;
  var form = document.getElementById("shop-order");
  var list = document.getElementById("shade-list");
  var template = document.getElementById("shade-template");
  var drapeList = document.getElementById("drape-list");
  var drapeTemplate = document.getElementById("drape-template");
  if (!form || !list || !template) return;

  var lang = (document.documentElement.getAttribute("lang") || "en").toLowerCase().indexOf("es") === 0 ? "es" : "en";
  var copy = lang === "es" ? COPY.es : COPY.en;
  var summary = document.getElementById("shop-summary");
  var status = form.querySelector(".form-mailto-status");
  var submitButton = document.getElementById("shop-submit");
  var addButton = document.getElementById("add-shade");
  var remoteInput = document.getElementById("has-remote");
  var cutSheet = document.getElementById("cut-sheet");
  var totalField = document.getElementById("order-total");
  var shippingField = document.getElementById("order-shipping");

  function readRow(row) {
    return {
      room: value(row, ".shade-room"),
      widthEighths: measure(row, ".shade-width-whole", ".shade-width-eighth"),
      heightEighths: measure(row, ".shade-height-whole", ".shade-height-eighth"),
      mount: checked(row, ".shade-mount"),
      fabric: checked(row, ".shade-fabric"),
      controlSide: checked(row, ".shade-side"),
      lift: checked(row, ".shade-lift"),
      quantity: integer(row, ".shade-qty")
    };
  }

  function value(row, selector) {
    var el = row.querySelector(selector);
    return el ? el.value : "";
  }

  function integer(row, selector) {
    var el = row.querySelector(selector);
    if (!el || el.value === "") return NaN;
    var number = Number(el.value);
    return number;
  }

  function checked(row, selector) {
    var el = row.querySelector(selector + ":checked");
    return el ? el.value : "";
  }

  function measure(row, wholeSelector, eighthSelector) {
    var whole = Number(value(row, wholeSelector));
    var eighth = Number(value(row, eighthSelector));
    if (!isFinite(whole) || whole % 1 !== 0 || !isFinite(eighth) || eighth % 1 !== 0) return NaN;
    return whole * 8 + eighth;
  }

  function readDrape(row) {
    return {
      room: value(row, ".drape-room"),
      widthEighths: measure(row, ".drape-width-whole", ".drape-width-eighth"),
      lengthEighths: measure(row, ".drape-length-whole", ".drape-length-eighth"),
      quantity: integer(row, ".drape-qty"),
      header: checked(row, ".drape-header"),
      lining: checked(row, ".drape-lining"),
      fullness: Number(checked(row, ".drape-fullness")),
      fabric: checked(row, ".drape-fabric")
    };
  }

  function syncSheer(row) {
    var blackout = row.querySelector('.drape-lining[value="blackout"]');
    if (!blackout) return;
    var sheer = checked(row, ".drape-fabric") === "ivory-sheer";
    blackout.disabled = sheer;
    if (sheer && blackout.checked) {
      var privacy = row.querySelector('.drape-lining[value="privacy"]');
      if (privacy) privacy.checked = true;
    }
  }

  function currentOrder() {
    var rows = list.querySelectorAll(".shade-row");
    var shades = [];
    for (var i = 0; i < rows.length; i += 1) shades.push(readRow(rows[i]));
    var drapes = [];
    if (drapeList) {
      var drapeRows = drapeList.querySelectorAll(".drape-row");
      for (var d = 0; d < drapeRows.length; d += 1) {
        syncSheer(drapeRows[d]);
        drapes.push(readDrape(drapeRows[d]));
      }
    }
    var state = document.getElementById("ship-state");
    return {
      shades: shades,
      drapes: drapes,
      state: state ? state.value : "",
      hasSomfyRemote: !!(remoteInput && remoteInput.checked),
      customer: {
        name: field("customer-name"),
        email: field("customer-email"),
        phone: field("customer-phone")
      },
      shipping: {
        line1: field("ship-line1"),
        line2: field("ship-line2"),
        city: field("ship-city"),
        state: state ? state.value : "",
        postal: field("ship-postal")
      },
      policyAccepted: !!(document.getElementById("policy-accept") && document.getElementById("policy-accept").checked),
      draperyPolicyAccepted: !!(document.getElementById("drapery-policy-accept") && document.getElementById("drapery-policy-accept").checked)
    };
  }

  function field(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  function render() {
    var order = currentOrder();
    var priced = pricing.priceOrder({
      shades: order.shades,
      drapes: order.drapes,
      state: order.state,
      hasSomfyRemote: order.hasSomfyRemote
    });
    var shadePolicy = document.getElementById("policy-accept");
    var drapePolicy = document.getElementById("drapery-policy-accept");
    var drapePolicyBox = document.getElementById("drapery-policy");
    if (shadePolicy) shadePolicy.required = order.shades.length > 0;
    if (drapePolicy) drapePolicy.required = order.drapes.length > 0;
    if (drapePolicyBox) drapePolicyBox.hidden = order.drapes.length === 0;
    paintRows(order.shades, priced);
    paintDrapes(order.drapes, priced);
    paintSummary(priced);
    writeHidden(order, priced);
    if (submitButton) submitButton.disabled = !priced.ok;
    return { order: order, priced: priced };
  }

  function paintRows(shades, priced) {
    var rows = list.querySelectorAll(".shade-row");
    for (var i = 0; i < rows.length; i += 1) {
      var slot = rows[i].querySelector(".shade-line-price");
      var note = rows[i].querySelector(".shade-line-note");
      if (!slot) continue;
      if (!priced.ok && priced.product !== "drape" && priced.index === i) {
        slot.textContent = copy.errors[priced.error] || copy.errors.measurements;
        if (note) note.textContent = priced.error === "width-max" ? copy.call : "";
      } else if (priced.ok) {
        slot.textContent = copy.each.replace("{price}", pricing.money(priced.lines[i].unitCents)).replace("{qty}", String(shades[i].quantity));
        if (note) note.textContent = "";
      } else if (!priced.ok && (priced.index === undefined || priced.index === null)) {
        slot.textContent = copy.errors[priced.error] || copy.needSize;
      } else {
        slot.textContent = copy.pending;
        if (note) note.textContent = "";
      }
    }
  }

  function paintDrapes(drapes, priced) {
    if (!drapeList) return;
    var rows = drapeList.querySelectorAll(".drape-row");
    for (var i = 0; i < rows.length; i += 1) {
      var slot = rows[i].querySelector(".shade-line-price");
      var note = rows[i].querySelector(".shade-line-note");
      if (!slot) continue;
      if (!priced.ok && priced.product === "drape" && priced.index === i) {
        slot.textContent = copy.errors[priced.error] || copy.errors.measurements;
        if (note) note.textContent = priced.error === "drape-width-max" || priced.error === "drape-length-max" ? copy.call : "";
      } else if (priced.ok) {
        slot.textContent = copy.each.replace("{price}", pricing.money(priced.drapeLines[i].unitCents)).replace("{qty}", String(drapes[i].quantity));
        if (note) note.textContent = "";
      } else {
        slot.textContent = copy.pending;
        if (note) note.textContent = "";
      }
    }
  }

  function paintSummary(priced) {
    if (!summary) return;
    summary.replaceChildren();
    var title = document.createElement("p");
    title.className = "shop-summary_label";
    title.textContent = copy.summaryLabel;
    summary.appendChild(title);

    if (!priced.ok) {
      var problem = document.createElement("p");
      problem.className = "shop-total";
      problem.textContent = copy.errors[priced.error] || copy.needSize;
      summary.appendChild(problem);
      if (priced.error === "width-max" || priced.error === "drape-width-max" || priced.error === "drape-length-max") {
        var call = document.createElement("p");
        call.appendChild(document.createTextNode(copy.call + " "));
        var phone = document.createElement("a");
        phone.href = "tel:" + pricing.config.phoneTel;
        phone.textContent = pricing.config.phoneDisplay;
        call.appendChild(phone);
        summary.appendChild(call);
      }
      paintBar(priced);
      return;
    }

    priced.lines.forEach(function (line) {
      var item = document.createElement("p");
      item.className = "shop-summary_line";
      var room = String(line.shade.room || "").trim() || copy.roomFallback;
      var fabric = line.shade.fabric === "blackout" ? copy.fabricBlackout : copy.fabricLight;
      var lift = line.shade.lift === "motorized" ? copy.liftMotor : copy.liftManual;
      item.textContent =
        room +
        ", " +
        pricing.formatInches(line.shade.widthEighths) +
        " x " +
        pricing.formatInches(line.shade.heightEighths) +
        ", " +
        fabric +
        ", " +
        lift;
      if (priced.lines.length > 1) item.textContent += ", " +         pricing.money(line.lineCents);
      summary.appendChild(item);
    });
    (priced.drapeLines || []).forEach(function (line) {
      var item = document.createElement("p");
      item.className = "shop-summary_line";
      var room = String(line.drape.room || "").trim() || copy.roomFallback;
      var fabric = pricing.config.draperyFabrics[line.drape.fabric];
      item.textContent = room + ", " + pricing.formatInches(line.drape.widthEighths) + " x " + pricing.formatInches(line.drape.lengthEighths) + ", " + (fabric ? fabric.name : "") + ", " + pricing.money(line.lineCents);
      summary.appendChild(item);
    });

    var totals = document.createElement("div");
    totals.className = "shop-totals";
    var productLabel = priced.shadeSubtotalCents && priced.drapeSubtotalCents ? copy.items : priced.drapeSubtotalCents ? copy.drapery : copy.subtotal;
    totals.appendChild(totalRow(productLabel, pricing.money(priced.subtotalCents)));
    totals.appendChild(
      totalRow(copy.shipping, priced.shippingCents == null ? copy.shippingPending : pricing.money(priced.shippingCents))
    );
    totals.appendChild(
      totalRow(
        copy.total,
        priced.totalCents == null ? copy.totalPending : pricing.money(priced.totalCents),
        priced.totalCents == null ? "is-total" : "is-total is-amount"
      )
    );
    summary.appendChild(totals);

    if (priced.shippingCents == null) {
      var shipNote = document.createElement("p");
      shipNote.className = "shop-tax-note";
      shipNote.textContent = copy.needState;
      summary.appendChild(shipNote);
    }

    var tax = document.createElement("p");
    tax.className = "shop-tax-note";
    tax.textContent = copy.tax;
    summary.appendChild(tax);
    paintBar(priced);
  }

  function totalRow(label, value, extra) {
    var row = document.createElement("div");
    row.className = "shop-totals_row" + (extra ? " " + extra : "");
    var name = document.createElement("span");
    name.textContent = label;
    var amount = document.createElement("span");
    if (extra === "is-total") amount.id = "shop-total";
    amount.textContent = value;
    row.appendChild(name);
    row.appendChild(amount);
    return row;
  }

  function paintBar(priced) {
    var label = document.getElementById("shop-bar-label");
    var amount = document.getElementById("shop-bar-total");
    if (!label || !amount) return;
    if (!priced || !priced.ok) {
      label.textContent = "";
      amount.textContent = (priced && copy.errors[priced.error]) || copy.needSize;
      return;
    }
    if (priced.totalCents == null) {
      label.textContent = priced.drapeSubtotalCents && !priced.shadeSubtotalCents ? copy.drapery : priced.shadeSubtotalCents && priced.drapeSubtotalCents ? copy.items : copy.subtotal;
      amount.textContent = pricing.money(priced.subtotalCents);
      return;
    }
    label.textContent = copy.total;
    amount.textContent = pricing.money(priced.totalCents);
  }

  function writeHidden(order, priced) {
    if (!priced.ok) {
      if (cutSheet) cutSheet.value = "";
      if (totalField) totalField.value = "";
      if (shippingField) shippingField.value = "";
      return;
    }
    var full = pricing.priceOrder({
      shades: order.shades,
      state: order.shipping.state,
      hasSomfyRemote: order.hasSomfyRemote
    });
    var text = full.cutSheet + "\n\n" + customerBlock(order);
    if (cutSheet) cutSheet.value = text;
    if (totalField) totalField.value = full.totalCents == null ? "Shipping pending" : pricing.money(full.totalCents);
    if (shippingField) shippingField.value = full.shippingCents == null ? "Pending" : pricing.money(full.shippingCents);
  }

  function customerBlock(order) {
    return [
      "Customer: " + order.customer.name,
      "Email: " + order.customer.email,
      "Phone: " + order.customer.phone,
      "Ship to: " + order.shipping.line1 + (order.shipping.line2 ? ", " + order.shipping.line2 : ""),
      order.shipping.city + ", " + order.shipping.state + " " + order.shipping.postal,
      "Policy accepted: " + (order.policyAccepted ? "yes" : "no")
    ].join("\n");
  }

  function stampRow(row, index) {
    ["mount", "fabric", "side", "lift"].forEach(function (fieldName) {
      var inputs = row.querySelectorAll(".shade-" + fieldName);
      for (var i = 0; i < inputs.length; i += 1) inputs[i].name = "shade-" + index + "-" + fieldName;
    });
    var legend = row.querySelector(".shade-index");
    if (legend) legend.textContent = String(index + 1);
    var remove = row.querySelector(".shade-remove");
    if (remove) remove.hidden = list.querySelectorAll(".shade-row").length < 2;
  }

  function restamp() {
    var rows = list.querySelectorAll(".shade-row");
    var drapeCount = drapeList ? drapeList.querySelectorAll(".drape-row").length : 0;
    for (var i = 0; i < rows.length; i += 1) stampRow(rows[i], i);
    var removes = list.querySelectorAll(".shade-remove");
    for (var j = 0; j < removes.length; j += 1) removes[j].hidden = rows.length < 2 && drapeCount === 0;
  }

  function addRow(silent) {
    var row = template.content.firstElementChild.cloneNode(true);
    list.appendChild(row);
    restamp();
    render();
    if (silent) return;
    var room = row.querySelector(".shade-room");
    if (room) {
      room.value = "";
      room.focus();
    }
  }

  if (addButton) {
    addButton.addEventListener("click", function () {
      if (list.querySelectorAll(".shade-row").length >= pricing.config.maxShades) return;
      addRow(false);
    });
  }

  list.addEventListener("click", function (event) {
    var button = event.target.closest(".shade-remove");
    if (!button) return;
      var row = button.closest(".shade-row");
      var shadeCount = list.querySelectorAll(".shade-row").length;
      var drapeCount = drapeList ? drapeList.querySelectorAll(".drape-row").length : 0;
      if (!row || (shadeCount < 2 && drapeCount === 0)) return;
    row.remove();
    restamp();
    render();
  });

  form.addEventListener("input", render);
  form.addEventListener("change", render);

  form.addEventListener(
    "submit",
    function (event) {
      var result = render();
      var needsShadePolicy = result.order.shades.length > 0 && !result.order.policyAccepted;
      var needsDrapePolicy = result.order.drapes.length > 0 && !result.order.draperyPolicyAccepted;
      if (!result.priced.ok || result.priced.shippingCents == null || needsShadePolicy || needsDrapePolicy) {
        event.preventDefault();
        event.stopPropagation();
        var problem = !result.priced.ok
          ? copy.errors[result.priced.error] || copy.needSize
          : result.priced.shippingCents == null
            ? copy.needState
            : copy.needPolicy;
        showStatus(false, problem);
        var box = needsDrapePolicy ? document.getElementById("drapery-policy-accept") : document.getElementById("policy-accept");
        if (box) box.focus();
        return;
      }
      var missingRoom = result.order.shades.concat(result.order.drapes).some(function (item) {
        return !String(item.room || "").trim();
      });
      if (missingRoom || !form.checkValidity()) {
        event.preventDefault();
        event.stopPropagation();
        if (typeof form.reportValidity === "function") form.reportValidity();
        showStatus(false, copy.invalid);
        return;
      }
      if (pricing.config.CHECKOUT_MODE === "stripe") {
        event.preventDefault();
        event.stopPropagation();
        startStripe(result.order);
      }
    },
    true
  );

  function startStripe(order) {
    var endpoint = String(pricing.config.CHECKOUT_WORKER_URL || "").replace(/\/$/, "");
    if (!endpoint) {
      showStatus(false, copy.noWorker);
      return;
    }
    if (submitButton) submitButton.disabled = true;
    fetch(endpoint + "/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        policyAccepted: true,
        hasSomfyRemote: order.hasSomfyRemote,
        policyAccepted: order.shades.length ? true : false,
        draperyPolicyAccepted: order.drapes.length ? true : false,
        customer: order.customer,
        shipping: order.shipping,
        shades: order.shades,
        drapes: order.drapes
      })
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          return { ok: response.ok, data: data };
        });
      })
      .then(function (result) {
        if (submitButton) submitButton.disabled = false;
        if (!result.ok || !result.data.url) {
          showStatus(false, result.data.error || copy.stripeFail);
          return;
        }
        window.location.href = result.data.url;
      })
      .catch(function () {
        if (submitButton) submitButton.disabled = false;
        showStatus(false, copy.stripeFail);
      });
  }

  function showStatus(ok, message) {
    if (!status) return;
    status.hidden = false;
    status.classList.toggle("is-error", !ok);
    status.classList.toggle("is-success", ok);
    status.replaceChildren(document.createTextNode(message));
    if (typeof status.focus === "function") status.focus();
  }

  function showQueryNote() {
    var params = new URLSearchParams(window.location.search);
    var note = document.getElementById("shop-return-note");
    if (!note) return;
    if (params.get("paid") === "1") {
      note.hidden = false;
      note.textContent = copy.paid;
    } else if (params.get("canceled") === "1") {
      note.hidden = false;
      note.textContent = copy.canceled;
    }
  }

  var jump = document.getElementById("shop-order-jump");
  if (jump) {
    jump.textContent = copy.order;
    jump.addEventListener("click", function () {
      var target = document.getElementById("checkout");
      if (!target) return;
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
  }

  function stampDrape(row, index) {
    ["header", "lining", "fullness", "fabric"].forEach(function (fieldName) {
      var inputs = row.querySelectorAll(".drape-" + fieldName);
      for (var i = 0; i < inputs.length; i += 1) inputs[i].name = "drape-" + index + "-" + fieldName;
    });
    var legend = row.querySelector(".shade-index");
    if (legend) legend.textContent = String(index + 1);
  }

  function restampDrapes() {
    if (!drapeList) return;
    var rows = drapeList.querySelectorAll(".drape-row");
    for (var i = 0; i < rows.length; i += 1) stampDrape(rows[i], i);
    var removes = drapeList.querySelectorAll(".drape-remove");
    for (var j = 0; j < removes.length; j += 1) removes[j].hidden = rows.length < 2 && list.querySelectorAll(".shade-row").length === 0;
  }

  function addDrape(silent) {
    if (!drapeTemplate || !drapeList) return;
    var row = drapeTemplate.content.firstElementChild.cloneNode(true);
    drapeList.appendChild(row);
    restampDrapes();
    render();
    if (silent) return;
    var room = row.querySelector(".drape-room");
    if (room) {
      room.value = "";
      room.focus();
    }
  }

  function showTab(name) {
    var drapery = name === "drapery";
    var shadePanel = document.getElementById("panel-shades");
    var drapePanel = document.getElementById("panel-drapery");
    var shadeTab = document.getElementById("tab-shades");
    var drapeTab = document.getElementById("tab-drapery");
    if (shadePanel) shadePanel.hidden = drapery;
    if (drapePanel) drapePanel.hidden = !drapery;
    if (shadeTab) shadeTab.setAttribute("aria-selected", drapery ? "false" : "true");
    if (drapeTab) drapeTab.setAttribute("aria-selected", drapery ? "true" : "false");
    var guide = document.querySelector(".shop-shade-guide");
    if (guide) guide.hidden = drapery;
    var swatches = document.getElementById("swatch-request");
    if (swatches) swatches.hidden = !drapery;
  }

  var addDrapeButton = document.getElementById("add-drape");
  if (addDrapeButton) {
    addDrapeButton.addEventListener("click", function () {
      if (drapeList && drapeList.querySelectorAll(".drape-row").length >= pricing.config.maxShades) return;
      addDrape(false);
    });
  }
  if (drapeList) {
    drapeList.addEventListener("click", function (event) {
      var button = event.target.closest(".drape-remove");
      if (!button) return;
      var row = button.closest(".drape-row");
      if (!row) return;
      var shadeCount = list.querySelectorAll(".shade-row").length;
      var drapeCount = drapeList.querySelectorAll(".drape-row").length;
      if (drapeCount < 2 && shadeCount === 0) return;
      row.remove();
      restampDrapes();
      render();
    });
  }
  var shadeTabButton = document.getElementById("tab-shades");
  var drapeTabButton = document.getElementById("tab-drapery");
  if (shadeTabButton) shadeTabButton.addEventListener("click", function () { showTab("shades"); });
  if (drapeTabButton) {
    drapeTabButton.addEventListener("click", function () {
      if (drapeList && !drapeList.querySelector(".drape-row")) addDrape(true);
      showTab("drapery");
    });
  }
  var swatchForm = document.getElementById("swatch-request");
  if (swatchForm) {
    swatchForm.addEventListener("change", function () {
      var boxes = swatchForm.querySelectorAll('input[name="Swatches"]');
      var count = 0;
      var spanish = (document.documentElement.getAttribute("lang") || "").indexOf("es") === 0;
      for (var i = 0; i < boxes.length; i += 1) if (boxes[i].checked) count += 1;
      var message = "";
      if (count === 0) message = spanish ? "Elija al menos una tela." : "Pick at least one fabric.";
      if (count > 4) message = spanish ? "Elija hasta 4 telas." : "Pick up to 4 fabrics.";
      for (var j = 0; j < boxes.length; j += 1) boxes[j].setCustomValidity(message);
    });
  }

  if (pricing.config.CHECKOUT_MODE === "stripe" && submitButton) submitButton.textContent = copy.pay;
  var openDrapery = /drapery|cortinas/i.test(window.location.hash || "");
  if (openDrapery) {
    addDrape(true);
    showTab("drapery");
  } else {
    addRow(true);
    var firstRoom = list.querySelector(".shade-room");
    if (firstRoom && !firstRoom.value) firstRoom.value = copy.defaultRoom;
    showTab("shades");
  }
  render();
  showQueryNote();
})();
