/* Miami Made Shades pricing. One config object for the browser shop.
   The Worker keeps a duplicate of this logic in worker/src/pricing.js
   and worker/test-pricing.mjs checks that both copies agree.

   CHECKOUT_MODE = "request" sends the order through the site lead form.
   Set CHECKOUT_MODE to "stripe" and CHECKOUT_WORKER_URL to the deployed
   Worker origin (no trailing slash) when Stripe keys are in place. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.MiamiMadePricing = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var CONFIG = {
    CHECKOUT_MODE: "request",
    CHECKOUT_WORKER_URL: "",
    brand: "Miami Made Shades",
    workroomEmail: "hhospitalityco@gmail.com",
    phoneDisplay: "305-951-0485",
    phoneTel: "+13059510485",
    dollarsPerInchOfWidth: 5.5,
    minimumDollars: 159,
    heightFreeInches: 72,
    heightSurchargePerInch: 0.015,
    blackoutRate: 0.15,
    somfyMotorDollars: 595,
    somfyMotorWithRemoteDollars: 495,
    minWidthInches: 12,
    maxWidthInches: 84,
    minHeightInches: 12,
    maxHeightInches: 144,
    narrowMaxInches: 44,
    maxQuantity: 20,
    maxShades: 12,
    shipping: {
      floridaNarrow: 25,
      nationalNarrow: 35,
      floridaWide: 32,
      nationalWide: 48
    }
  };

  var CENTS_PER_INCH = 550;
  var MIN_CENTS = 15900;
  var MOTOR_CENTS = 59500;
  var MOTOR_REMOTE_CENTS = 49500;
  var FRACS = ["", " 1/8", " 1/4", " 3/8", " 1/2", " 5/8", " 3/4", " 7/8"];

  function roundUpEndingIn9(cents) {
    var dollars = Math.ceil(cents / 100);
    var mod = dollars % 10;
    if (mod < 0) mod += 10;
    if (mod === 9) return dollars;
    return dollars + (9 - mod);
  }

  function formatInches(eighths) {
    var whole = Math.floor(eighths / 8);
    var frac = eighths % 8;
    return String(whole) + FRACS[frac] + " in";
  }

  function money(cents) {
    return "$" + (cents / 100).toFixed(2).replace(/\.00$/, "");
  }

  function widthCents(widthEighths) {
    return Math.max(Math.round((widthEighths * CENTS_PER_INCH) / 8), MIN_CENTS);
  }

  function withHeight(cents, heightEighths) {
    var over = heightEighths - CONFIG.heightFreeInches * 8;
    if (over <= 0) return cents;
    return Math.round((cents * (1600 + 3 * over)) / 1600);
  }

  function fail(error) {
    return { ok: false, error: error };
  }

  function priceShade(shade, hasRemote) {
    var w = shade.widthEighths;
    var h = shade.heightEighths;
    var qty = shade.quantity;
    if (!isInt(w) || !isInt(h) || !isInt(qty)) return fail("measurements");
    if (w < CONFIG.minWidthInches * 8) return fail("width-min");
    if (w > CONFIG.maxWidthInches * 8) return fail("width-max");
    if (h < CONFIG.minHeightInches * 8) return fail("height-min");
    if (h > CONFIG.maxHeightInches * 8) return fail("height-max");
    if (qty < 1 || qty > CONFIG.maxQuantity) return fail("quantity");
    if (shade.fabric !== "light" && shade.fabric !== "blackout") return fail("fabric");
    if (shade.lift !== "manual" && shade.lift !== "motorized") return fail("lift");
    if (shade.mount !== "inside" && shade.mount !== "outside") return fail("mount");
    if (shade.controlSide !== "left" && shade.controlSide !== "right") return fail("side");

    var cents = widthCents(w);
    cents = withHeight(cents, h);
    if (shade.fabric === "blackout") cents = Math.round((cents * 23) / 20);
    if (shade.lift === "motorized") cents += hasRemote ? MOTOR_REMOTE_CENTS : MOTOR_CENTS;
    var dollars = roundUpEndingIn9(cents);
    return {
      ok: true,
      unitDollars: dollars,
      unitCents: dollars * 100,
      lineCents: dollars * 100 * qty,
      quantity: qty
    };
  }

  function isInt(value) {
    return typeof value === "number" && value % 1 === 0 && isFinite(value);
  }

  function shippingFor(widestEighths, state) {
    if (!state) return { cents: null, florida: false, tier: null };
    var florida = String(state).toUpperCase() === "FL";
    var narrow = widestEighths <= CONFIG.narrowMaxInches * 8;
    var cents = narrow
      ? florida
        ? CONFIG.shipping.floridaNarrow * 100
        : CONFIG.shipping.nationalNarrow * 100
      : florida
        ? CONFIG.shipping.floridaWide * 100
        : CONFIG.shipping.nationalWide * 100;
    return { cents: cents, florida: florida, tier: narrow ? "narrow" : "wide" };
  }

  function shadeBlock(shade, priced, hasRemote) {
    var fabric = shade.fabric === "blackout" ? "Blackout" : "Light filtering";
    var lift =
      shade.lift === "motorized"
        ? hasRemote
          ? "Somfy motorized (customer already has a Somfy remote)"
          : "Somfy motorized"
        : "Manual, continuous loop with safety tension device (included, must be installed)";
    var mount = shade.mount === "inside" ? "Inside mount" : "Outside mount";
    var side = shade.controlSide === "left" ? "Left" : "Right";
    var room = String(shade.room || "").replace(/\s+/g, " ").trim() || "Room";
    return [
      "Shade: " + room,
      "Size: " + formatInches(shade.widthEighths) + " wide x " + formatInches(shade.heightEighths) + " high",
      "Mount: " + mount,
      "Fabric: " + fabric,
      "Control side: " + side,
      "Lift: " + lift,
      "Quantity: " + qtyText(shade.quantity),
      "Unit price: " + money(priced.unitCents),
      "Line total: " + money(priced.lineCents)
    ].join("\n");
  }

  function qtyText(qty) {
    return String(qty);
  }

  function priceOrder(input) {
    var shades = (input && input.shades) || [];
    if (!shades.length) return fail("empty");
    if (shades.length > CONFIG.maxShades) return fail("too-many");
    var hasRemote = !!(input && input.hasSomfyRemote);
    var lines = [];
    var i;
    var widest = 0;
    for (i = 0; i < shades.length; i += 1) {
      var priced = priceShade(shades[i], hasRemote);
      if (!priced.ok) return { ok: false, error: priced.error, index: i };
      if (shades[i].widthEighths > widest) widest = shades[i].widthEighths;
      lines.push({
        shade: shades[i],
        unitDollars: priced.unitDollars,
        unitCents: priced.unitCents,
        lineCents: priced.lineCents,
        quantity: priced.quantity,
        block: shadeBlock(shades[i], priced, hasRemote)
      });
    }
    var subtotal = 0;
    for (i = 0; i < lines.length; i += 1) subtotal += lines[i].lineCents;
    var state = input && input.state ? String(input.state).trim().toUpperCase() : "";
    var ship = shippingFor(widest, state);
    var total = ship.cents == null ? null : subtotal + ship.cents;
    var shipLabel = "Shipping not calculated yet";
    if (ship.cents != null) {
      shipLabel =
        (ship.tier === "narrow" ? "Shipping, widest shade up to 44 in, " : "Shipping, widest shade over 44 in, ") +
        (ship.florida ? "Florida" : "rest of the US");
    }
    var taxNote = ship.florida
      ? "Florida sales tax applies to this Florida order. It is added on the payment link (Stripe Tax)."
      : "Florida sales tax applies to Florida orders and is added on the payment link (Stripe Tax).";
    var header = [
      "Miami Made Shades cut sheet",
      "Built in the Miami workroom. Ship only. Brackets included.",
      "Customer already has a Somfy remote: " + (hasRemote ? "yes" : "no")
    ];
    var blocks = [];
    for (i = 0; i < lines.length; i += 1) blocks.push(lines[i].block);
    var footer = [
      "Shades subtotal: " + money(subtotal),
      shipLabel + ": " + (ship.cents == null ? "pending" : money(ship.cents)),
      "Order total before tax: " + (total == null ? "pending" : money(total)),
      taxNote,
      "Manual shades use a continuous loop with a safety tension device. The tension device is included and must be installed. Motorized shades are cordless."
    ];
    return {
      ok: true,
      lines: lines,
      subtotalCents: subtotal,
      shippingCents: ship.cents,
      shippingFlorida: ship.florida,
      shippingTier: ship.tier,
      totalCents: total,
      widestEighths: widest,
      taxNote: taxNote,
      cutSheet: header.concat(blocks).concat(footer).join("\n\n")
    };
  }

  return {
    config: CONFIG,
    priceShade: priceShade,
    priceOrder: priceOrder,
    formatInches: formatInches,
    roundUpEndingIn9: roundUpEndingIn9,
    money: money
  };
});
