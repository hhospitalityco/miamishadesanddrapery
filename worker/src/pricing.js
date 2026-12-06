/* Duplicate of js/shop-pricing.js. The Worker recomputes every order
   from measurements. Do not trust a price sent by the browser.
   worker/test-pricing.mjs fails if this copy drifts from the browser. */

export const CONFIG = {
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
    nationalWide: 48,
    draperyFlorida: 18,
    draperyNational: 28,
    draperyExtraPanel: 8
  },
  /* Display prices are the approved 50 in x 96 in, 2x fullness, one panel
     table. A cost build landed about $10 to $40 under those numbers, so the
     customer price is the table scaled by width and length. See shop-pricing.js. */
  draperyReferenceWidth: 50,
  draperyReferenceLength: 96,
  draperyLengthFloor: 84,
  draperyLengthExponent: 0.6,
  draperyFullnessUpgrade: 1.2,
  draperyMinimum: 199,
  draperyMaxWidth: 120,
  draperyMaxLength: 130,
  draperyMinWidth: 12,
  draperyMinLength: 24,
  draperyPrices: {
    1: { unlined: 349, privacy: 479, blackout: 549 },
    2: { unlined: 469, privacy: 599, blackout: 659 },
    3: { unlined: 579, privacy: 719, blackout: 779 }
  },
  draperyFabrics: {
    oatmeal: { tier: 1, sheer: false, name: "Oatmeal linen-look" },
    ivory: { tier: 1, sheer: false, name: "Ivory linen-look" },
    "ivory-sheer": { tier: 1, sheer: true, name: "Ivory sheer" },
    greige: { tier: 2, sheer: false, name: "Greige performance linen" },
    sand: { tier: 2, sheer: false, name: "Sand performance linen" },
    teal: { tier: 2, sheer: false, name: "Soft teal indoor-outdoor performance" },
    champagne: { tier: 3, sheer: false, name: "Champagne velvet" },
    charcoal: { tier: 3, sheer: false, name: "Charcoal velvet" }
  }
};

const CENTS_PER_INCH = 550;
const MIN_CENTS = 15900;
const MOTOR_CENTS = 59500;
const MOTOR_REMOTE_CENTS = 49500;
const FRACS = ["", " 1/8", " 1/4", " 3/8", " 1/2", " 5/8", " 3/4", " 7/8"];

export function roundUpEndingIn9(cents) {
  const dollars = Math.ceil(cents / 100);
  let mod = dollars % 10;
  if (mod < 0) mod += 10;
  if (mod === 9) return dollars;
  return dollars + (9 - mod);
}

export function formatInches(eighths) {
  const whole = Math.floor(eighths / 8);
  const frac = eighths % 8;
  return String(whole) + FRACS[frac] + " in";
}

export function money(cents) {
  return "$" + (cents / 100).toFixed(2).replace(/\.00$/, "");
}

function widthCents(widthEighths) {
  return Math.max(Math.round((widthEighths * CENTS_PER_INCH) / 8), MIN_CENTS);
}

function withHeight(cents, heightEighths) {
  const over = heightEighths - CONFIG.heightFreeInches * 8;
  if (over <= 0) return cents;
  return Math.round((cents * (1600 + 3 * over)) / 1600);
}

function fail(error) {
  return { ok: false, error: error };
}

function isInt(value) {
  return typeof value === "number" && value % 1 === 0 && isFinite(value);
}

export function priceShade(shade, hasRemote) {
  const w = shade.widthEighths;
  const h = shade.heightEighths;
  const qty = shade.quantity;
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

  let cents = widthCents(w);
  cents = withHeight(cents, h);
  if (shade.fabric === "blackout") cents = Math.round((cents * 23) / 20);
  if (shade.lift === "motorized") cents += hasRemote ? MOTOR_REMOTE_CENTS : MOTOR_CENTS;
  const dollars = roundUpEndingIn9(cents);
  return {
    ok: true,
    unitDollars: dollars,
    unitCents: dollars * 100,
    lineCents: dollars * 100 * qty,
    quantity: qty
  };
}

function shippingFor(widestEighths, state) {
  if (!state) return { cents: null, florida: false, tier: null };
  const florida = String(state).toUpperCase() === "FL";
  const narrow = widestEighths <= CONFIG.narrowMaxInches * 8;
  const cents = narrow
    ? florida
      ? CONFIG.shipping.floridaNarrow * 100
      : CONFIG.shipping.nationalNarrow * 100
    : florida
      ? CONFIG.shipping.floridaWide * 100
      : CONFIG.shipping.nationalWide * 100;
  return { cents: cents, florida: florida, tier: narrow ? "narrow" : "wide" };
}

function shadeBlock(shade, priced, hasRemote) {
  const fabric = shade.fabric === "blackout" ? "Blackout" : "Light filtering";
  const lift =
    shade.lift === "motorized"
      ? hasRemote
        ? "Somfy motorized (customer already has a Somfy remote)"
        : "Somfy motorized"
      : "Manual, continuous loop with safety tension device (included, must be installed)";
  const mount = shade.mount === "inside" ? "Inside mount" : "Outside mount";
  const side = shade.controlSide === "left" ? "Left" : "Right";
  const room = String(shade.room || "").replace(/\s+/g, " ").trim() || "Room";
  return [
    "Shade: " + room,
    "Size: " + formatInches(shade.widthEighths) + " wide x " + formatInches(shade.heightEighths) + " high",
    "Mount: " + mount,
    "Fabric: " + fabric,
    "Control side: " + side,
    "Lift: " + lift,
    "Quantity: " + String(shade.quantity),
    "Unit price: " + money(priced.unitCents),
    "Line total: " + money(priced.lineCents)
  ].join("\n");
}

export function priceDrape(drape) {
  const widthEighths = drape.widthEighths;
  const lengthEighths = drape.lengthEighths;
  const qty = drape.quantity;
  const fabric = CONFIG.draperyFabrics[drape.fabric];
  if (!isInt(widthEighths) || !isInt(lengthEighths) || !isInt(qty)) return fail("measurements");
  if (widthEighths < CONFIG.draperyMinWidth * 8) return fail("drape-width-min");
  if (widthEighths > CONFIG.draperyMaxWidth * 8) return fail("drape-width-max");
  if (lengthEighths < CONFIG.draperyMinLength * 8) return fail("drape-length-min");
  if (lengthEighths > CONFIG.draperyMaxLength * 8) return fail("drape-length-max");
  if (qty < 1 || qty > CONFIG.maxQuantity) return fail("quantity");
  if (!fabric) return fail("drape-fabric");
  if (drape.lining !== "unlined" && drape.lining !== "privacy" && drape.lining !== "blackout") return fail("drape-lining");
  if (fabric.sheer && drape.lining === "blackout") return fail("sheer-blackout");
  if (drape.header !== "pinch" && drape.header !== "grommet") return fail("drape-header");
  if (drape.fullness !== 2 && drape.fullness !== 2.5) return fail("drape-fullness");
  const widthIn = widthEighths / 8;
  const lengthIn = lengthEighths / 8;
  const target = CONFIG.draperyPrices[fabric.tier][drape.lining];
  const lengthFactor = Math.pow(Math.max(lengthIn, CONFIG.draperyLengthFloor) / CONFIG.draperyReferenceLength, CONFIG.draperyLengthExponent);
  let raw = target * (widthIn / CONFIG.draperyReferenceWidth) * lengthFactor;
  if (drape.fullness === 2.5) raw *= CONFIG.draperyFullnessUpgrade;
  let dollars = roundUpEndingIn9(Math.round(raw * 100));
  if (dollars < CONFIG.draperyMinimum) dollars = CONFIG.draperyMinimum;
  return {
    ok: true,
    unitDollars: dollars,
    unitCents: dollars * 100,
    lineCents: dollars * 100 * qty,
    quantity: qty
  };
}

function drapeBlock(drape, priced) {
  const fabric = CONFIG.draperyFabrics[drape.fabric];
  const lining = drape.lining === "blackout" ? "Blackout lined" : drape.lining === "privacy" ? "Privacy lined" : "Unlined";
  const header = drape.header === "grommet" ? "Grommet" : "Pinch pleat";
  const room = String(drape.room || "").replace(/\s+/g, " ").trim() || "Room";
  return [
    "Drapery: " + room,
    "Finished size: " + formatInches(drape.widthEighths) + " wide x " + formatInches(drape.lengthEighths) + " long",
    "Panels: " + String(drape.quantity),
    "Header: " + header,
    "Fullness: " + (drape.fullness === 2.5 ? "2.5x" : "2x"),
    "Fabric: " + fabric.name,
    "Lining: " + lining,
    "Pins or grommets included. Rods and rings are not included.",
    "Lead time: ships in 10 to 14 business days.",
    "Unit price: " + money(priced.unitCents),
    "Line total: " + money(priced.lineCents)
  ].join("\n");
}

export function priceOrder(input) {
  const shades = (input && input.shades) || [];
  const drapes = (input && input.drapes) || [];
  if (!shades.length && !drapes.length) return fail("empty");
  if (shades.length > CONFIG.maxShades || drapes.length > CONFIG.maxShades) return fail("too-many");
  const hasRemote = !!(input && input.hasSomfyRemote);
  const lines = [];
  let widest = 0;
  for (let i = 0; i < shades.length; i += 1) {
    const priced = priceShade(shades[i], hasRemote);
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
  const drapeLines = [];
  let panelCount = 0;
  for (let i = 0; i < drapes.length; i += 1) {
    const drapePriced = priceDrape(drapes[i]);
    if (!drapePriced.ok) return { ok: false, error: drapePriced.error, index: i, product: "drape" };
    panelCount += drapes[i].quantity;
    drapeLines.push({
      drape: drapes[i],
      unitDollars: drapePriced.unitDollars,
      unitCents: drapePriced.unitCents,
      lineCents: drapePriced.lineCents,
      quantity: drapePriced.quantity,
      block: drapeBlock(drapes[i], drapePriced)
    });
  }
  let shadeSubtotal = 0;
  let drapeSubtotal = 0;
  for (let i = 0; i < lines.length; i += 1) shadeSubtotal += lines[i].lineCents;
  for (let i = 0; i < drapeLines.length; i += 1) drapeSubtotal += drapeLines[i].lineCents;
  const subtotal = shadeSubtotal + drapeSubtotal;
  const state = input && input.state ? String(input.state).trim().toUpperCase() : "";
  const shadeShip = shades.length ? shippingFor(widest, state) : { cents: null, florida: state === "FL", tier: null };
  let shipCents = null;
  let shipLabel = "Shipping not calculated yet";
  const florida = state === "FL";
  if (state) {
    const drapeBase = panelCount ? (florida ? CONFIG.shipping.draperyFlorida : CONFIG.shipping.draperyNational) * 100 : 0;
    const extraPanels = panelCount ? Math.max(0, panelCount - 2) : 0;
    const extraCents = extraPanels * CONFIG.shipping.draperyExtraPanel * 100;
    if (panelCount && shades.length) {
      shipCents = Math.max(shadeShip.cents, drapeBase) + extraCents;
      shipLabel = "Shipping, higher of the shade rate and the drapery rate";
      if (extraPanels) shipLabel += ", plus extra drapery panels";
    } else if (panelCount) {
      shipCents = drapeBase + extraCents;
      shipLabel = "Shipping, drapery, " + (florida ? "Florida" : "rest of the US");
    } else {
      shipCents = shadeShip.cents;
      shipLabel =
        (shadeShip.tier === "narrow" ? "Shipping, widest shade up to 44 in, " : "Shipping, widest shade over 44 in, ") +
        (shadeShip.florida ? "Florida" : "rest of the US");
    }
  }
  const total = shipCents == null ? null : subtotal + shipCents;
  const taxNote = florida && state
    ? "Florida sales tax applies to this Florida order. It is added on the payment link (Stripe Tax)."
    : "Florida sales tax applies to Florida orders and is added on the payment link (Stripe Tax).";
  const header = [
    "Miami Made Shades cut sheet",
    "Built in the Miami workroom. Ship only. Brackets included.",
    "Customer already has a Somfy remote: " + (hasRemote ? "yes" : "no")
  ];
  const blocks = lines.map(function (line) {
    return line.block;
  }).concat(drapeLines.map(function (line) {
    return line.block;
  }));
  const subtotalLabel = shades.length && drapes.length ? "Items subtotal: " : drapes.length ? "Drapery subtotal: " : "Shades subtotal: ";
  const footer = [
    subtotalLabel + money(subtotal),
    shipLabel + ": " + (shipCents == null ? "pending" : money(shipCents)),
    "Order total before tax: " + (total == null ? "pending" : money(total)),
    taxNote,
    "Manual shades use a continuous loop with a safety tension device. The tension device is included and must be installed. Motorized shades are cordless."
  ];
  if (drapes.length) {
    footer.push("Drapery is custom made and final sale. Length can vary by plus or minus 1/2 inch. Rods and rings are not included. Pins or grommets are included. Ships in 10 to 14 business days.");
  }
  return {
    ok: true,
    lines: lines,
    drapeLines: drapeLines,
    panelCount: panelCount,
    shadeSubtotalCents: shadeSubtotal,
    drapeSubtotalCents: drapeSubtotal,
    subtotalCents: subtotal,
    shippingCents: shipCents,
    shippingFlorida: florida && !!state,
    shippingTier: shadeShip.tier,
    totalCents: total,
    widestEighths: widest,
    taxNote: taxNote,
    cutSheet: header.concat(blocks).concat(footer).join("\n\n")
  };
}
