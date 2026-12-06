import { createRequire } from "module";
import { priceOrder as workerPrice } from "./src/pricing.js";

const require = createRequire(import.meta.url);
const browser = require("../js/shop-pricing.js");

function shade(overrides) {
  return Object.assign(
    {
      room: "Living room",
      widthEighths: 36 * 8,
      heightEighths: 60 * 8,
      mount: "inside",
      fabric: "light",
      controlSide: "left",
      lift: "manual",
      quantity: 1
    },
    overrides
  );
}

function order(shades, extra) {
  return Object.assign({ shades: shades, state: "FL", hasSomfyRemote: false }, extra);
}

const checks = [
  ["36x60 manual light filtering", order([shade()]), 199],
  ["36x60 blackout", order([shade({ fabric: "blackout" })]), 229],
  ["36x60 motorized", order([shade({ lift: "motorized" })]), 799],
  ["36x60 motorized blackout", order([shade({ fabric: "blackout", lift: "motorized" })]), 829],
  ["36x60 motorized with remote", order([shade({ lift: "motorized" })], { hasSomfyRemote: true }), 699],
  ["36x60 motorized blackout with remote", order([shade({ fabric: "blackout", lift: "motorized" })], { hasSomfyRemote: true }), 729]
];

let failed = 0;

function assert(condition, message) {
  if (!condition) {
    failed += 1;
    console.error("FAIL " + message);
  }
}

for (const [label, input, dollars] of checks) {
  const fromBrowser = browser.priceOrder(input);
  const fromWorker = workerPrice(input);
  assert(fromBrowser.ok && fromBrowser.lines[0].unitDollars === dollars, label + " browser " + (fromBrowser.lines && fromBrowser.lines[0].unitDollars));
  assert(fromWorker.ok && fromWorker.lines[0].unitDollars === dollars, label + " worker " + (fromWorker.lines && fromWorker.lines[0].unitDollars));
  assert(fromBrowser.cutSheet === fromWorker.cutSheet, label + " cut sheet mismatch");
}

const narrowFL = browser.priceOrder(order([shade()]));
const narrowUS = browser.priceOrder(order([shade()], { state: "NY" }));
const wideFL = browser.priceOrder(order([shade({ widthEighths: 50 * 8 })]));
const wideUS = browser.priceOrder(order([shade({ widthEighths: 50 * 8 })], { state: "TX" }));
const justOver44 = browser.priceOrder(order([shade({ widthEighths: 44 * 8 + 1 })], { state: "FL" }));
const exactly44 = browser.priceOrder(order([shade({ widthEighths: 44 * 8 })], { state: "GA" }));
const overWidth = browser.priceOrder(order([shade({ widthEighths: 85 * 8 })]));
const tall = browser.priceOrder(order([shade({ heightEighths: 84 * 8 })]));
const minWidth = browser.priceOrder(order([shade({ widthEighths: 12 * 8 })]));

assert(narrowFL.shippingCents === 2500 && narrowFL.totalCents === 19900 + 2500, "Florida shipping up to 44");
assert(narrowUS.shippingCents === 3500, "national shipping up to 44");
assert(wideFL.shippingCents === 3200, "Florida shipping over 44");
assert(wideUS.shippingCents === 4800, "national shipping over 44");
assert(justOver44.shippingCents === 3200, "44 1/8 uses the wider rate");
assert(exactly44.shippingCents === 3500, "44 even uses the narrow national rate");
assert(overWidth.ok === false && overWidth.error === "width-max", "over 84 is a quote");
assert(tall.lines[0].unitDollars === 239, "84 inch height surcharge rounds to 239");
assert(minWidth.lines[0].unitDollars === 159, "12 inch width stays at the 159 minimum");
assert(workerPrice(order([shade({ widthEighths: 85 * 8 })])).error === "width-max", "worker quote");
assert(browser.priceOrder(order([shade()], { state: "" })).shippingCents === null, "shipping waits for a state");
assert(browser.config.CHECKOUT_MODE === "request", "site ships in request mode");

const matrix = [
  order([shade(), shade({ room: "Bedroom", fabric: "blackout", lift: "motorized", quantity: 2, controlSide: "right", mount: "outside" })], { state: "CA" }),
  order([shade({ widthEighths: 36 * 8 + 3, heightEighths: 72 * 8 + 4, lift: "motorized" })], { state: "FL", hasSomfyRemote: true })
];

for (const input of matrix) {
  const a = browser.priceOrder(input);
  const b = workerPrice(input);
  assert(a.ok && b.ok && a.totalCents === b.totalCents && a.cutSheet === b.cutSheet, "browser and worker diverged");
}

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("pricing checks passed");
