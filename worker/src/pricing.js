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
    nationalWide: 48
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

export function priceOrder(input) {
  const shades = (input && input.shades) || [];
  if (!shades.length) return fail("empty");
  if (shades.length > CONFIG.maxShades) return fail("too-many");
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
  let subtotal = 0;
  for (let i = 0; i < lines.length; i += 1) subtotal += lines[i].lineCents;
  const state = input && input.state ? String(input.state).trim().toUpperCase() : "";
  const ship = shippingFor(widest, state);
  const total = ship.cents == null ? null : subtotal + ship.cents;
  let shipLabel = "Shipping not calculated yet";
  if (ship.cents != null) {
    shipLabel =
      (ship.tier === "narrow" ? "Shipping, widest shade up to 44 in, " : "Shipping, widest shade over 44 in, ") +
      (ship.florida ? "Florida" : "rest of the US");
  }
  const taxNote = ship.florida
    ? "Florida sales tax applies to this Florida order. It is added on the payment link (Stripe Tax)."
    : "Florida sales tax applies to Florida orders and is added on the payment link (Stripe Tax).";
  const header = [
    "Miami Made Shades cut sheet",
    "Built in the Miami workroom. Ship only. Brackets included.",
    "Customer already has a Somfy remote: " + (hasRemote ? "yes" : "no")
  ];
  const blocks = lines.map(function (line) {
    return line.block;
  });
  const footer = [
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
