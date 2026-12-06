/* Miami Made Shades checkout worker.
   POST /checkout  creates a Stripe Checkout Session from a recomputed price.
   POST /webhook   on checkout.session.completed emails the cut sheet and a receipt.
   Shippo label purchase is intentionally not wired yet. */

import { priceOrder, money } from "./pricing.js";

var US_STATES = {
  AL: 1, AK: 1, AZ: 1, AR: 1, CA: 1, CO: 1, CT: 1, DC: 1, DE: 1, FL: 1,
  GA: 1, HI: 1, IA: 1, ID: 1, IL: 1, IN: 1, KS: 1, KY: 1, LA: 1, MA: 1,
  MD: 1, ME: 1, MI: 1, MN: 1, MO: 1, MS: 1, MT: 1, NC: 1, ND: 1, NE: 1,
  NH: 1, NJ: 1, NM: 1, NV: 1, NY: 1, OH: 1, OK: 1, OR: 1, PA: 1, RI: 1,
  SC: 1, SD: 1, TN: 1, TX: 1, UT: 1, VA: 1, VT: 1, WA: 1, WI: 1, WV: 1, WY: 1
};

export default {
  async fetch(request, env) {
    var url = new URL(request.url);
    if (request.method === "OPTIONS" && (url.pathname === "/checkout" || url.pathname === "/health")) {
      return withCors(request, env, new Response(null, { status: 204 }));
    }
    if (url.pathname === "/health" && request.method === "GET") {
      return withCors(request, env, json({ ok: true, brand: "Miami Made Shades" }));
    }
    if (url.pathname === "/checkout" && request.method === "POST") {
      return withCors(request, env, await handleCheckout(request, env));
    }
    if (url.pathname === "/webhook" && request.method === "POST") {
      return handleWebhook(request, env);
    }
    return new Response("Not found", { status: 404 });
  }
};

async function handleCheckout(request, env) {
  if (!originAllowed(request, env)) {
    return json({ error: "This shop origin is not allowed to start checkout." }, 403);
  }
  if (!env.STRIPE_SECRET_KEY) {
    return json({ error: "Stripe is not configured on the worker yet." }, 503);
  }
  var body;
  try {
    body = await request.json();
  } catch (err) {
    return json({ error: "Send the order as JSON." }, 400);
  }
  var parsed = normalizeOrder(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  var priced = priceOrder(parsed.order);
  if (!priced.ok) return json({ error: quoteMessage(priced.error) }, 400);

  var cutSheet = appendCustomer(priced.cutSheet, parsed.order);
  var params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("customer_email", parsed.order.customer.email);
  params.set("client_reference_id", "miami-made-" + Date.now());
  params.set("success_url", siteUrl(env) + "/shop.html?paid=1&session_id={CHECKOUT_SESSION_ID}");
  params.set("cancel_url", siteUrl(env) + "/shop.html?canceled=1");
  params.set("billing_address_collection", "required");
  params.set("shipping_address_collection[allowed_countries][0]", "US");
  params.set("phone_number_collection[enabled]", "true");
  params.set("metadata[phone]", parsed.order.customer.phone);
  params.set("metadata[name]", clip(parsed.order.customer.name, 450));
  params.set("metadata[state]", parsed.order.shipping.state);

  var itemIndex = 0;
  priced.lines.forEach(function (line) {
    var room = clip(String(line.shade.room || "Room").replace(/\s+/g, " ").trim(), 80);
    params.set("line_items[" + itemIndex + "][quantity]", String(line.quantity));
    params.set("line_items[" + itemIndex + "][price_data][currency]", "usd");
    params.set("line_items[" + itemIndex + "][price_data][unit_amount]", String(line.unitCents));
    params.set("line_items[" + itemIndex + "][price_data][product_data][name]", clip("Miami Made Roller Shade, " + room, 120));
    params.set(
      "line_items[" + itemIndex + "][price_data][product_data][description]",
      clip(line.block.replace(/\n/g, " | "), 450)
    );
    itemIndex += 1;
  });
  (priced.drapeLines || []).forEach(function (line) {
    var room = clip(String(line.drape.room || "Room").replace(/\s+/g, " ").trim(), 80);
    params.set("line_items[" + itemIndex + "][quantity]", String(line.quantity));
    params.set("line_items[" + itemIndex + "][price_data][currency]", "usd");
    params.set("line_items[" + itemIndex + "][price_data][unit_amount]", String(line.unitCents));
    params.set("line_items[" + itemIndex + "][price_data][product_data][name]", clip("Miami Made Drapery, " + room, 120));
    params.set(
      "line_items[" + itemIndex + "][price_data][product_data][description]",
      clip(line.block.replace(/\n/g, " | "), 450)
    );
    itemIndex += 1;
  });

  var shipName = priced.shippingFlorida ? "Shipping in Florida" : "Shipping in the US";
  params.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
  params.set("shipping_options[0][shipping_rate_data][display_name]", shipName);
  params.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(priced.shippingCents));
  params.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", "usd");

  /* TODO: turn Stripe Tax on for the existing Hospitality House Stripe account,
     then set the STRIPE_TAX worker var to "on". Until then, Florida tax is
     noted on the cut sheet and is not collected inside Checkout. */
  if (env.STRIPE_TAX === "on") params.set("automatic_tax[enabled]", "true");

  chunk(cutSheet, 450).forEach(function (part, index) {
    params.set("metadata[cut_" + index + "]", part);
  });

  var stripe = await stripeForm(env, "/v1/checkout/sessions", params);
  if (!stripe.ok) {
    return json({ error: "Stripe did not start checkout. " + stripe.error }, 502);
  }
  return json({
    url: stripe.data.url,
    total: money(priced.totalCents),
    subtotal: money(priced.subtotalCents),
    shipping: money(priced.shippingCents)
  });
}

async function handleWebhook(request, env) {
  var payload = await request.text();
  var verified = await verifyStripeSignature(payload, request.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET);
  if (!verified.ok) return new Response(verified.error, { status: 400 });
  var event;
  try {
    event = JSON.parse(payload);
  } catch (err) {
    return new Response("Invalid JSON", { status: 400 });
  }
  if (event.type !== "checkout.session.completed") return new Response("Ignored", { status: 200 });
  var session = event.data && event.data.object;
  if (!session) return new Response("Missing session", { status: 400 });

  var cutSheet = joinChunks(session.metadata, "cut_");
  if (!cutSheet) cutSheet = "Cut sheet was not attached to this Checkout Session. Look up " + session.id + " in Stripe.";
  var customerEmail = session.customer_details && session.customer_details.email
    ? session.customer_details.email
    : session.customer_email;
  var amount = typeof session.amount_total === "number" ? money(session.amount_total) : "see Stripe";
  var workroom = env.WORKROOM_EMAIL || "hhospitalityco@gmail.com";

  var workroomText = [
    "New Miami Made Shades order " + session.id,
    "Amount paid (includes shipping, and tax if Stripe Tax is on): " + amount,
    "Customer email: " + (customerEmail || "missing"),
    "",
    cutSheet,
    "",
    "Shippo: label purchase is not set up yet. Buy the label by hand until SHIPPO_API_KEY is added."
  ].join("\n");

  var receiptText = [
    "Thanks for your Miami Made Shades order.",
    "We are making it in our Miami workroom.",
    "Stripe also sends a payment receipt for " + amount + ".",
    "",
    cutSheet,
    "",
    "You have 24 hours after ordering to fix a typo. Email " + workroom + " or call 305-951-0485.",
    "Custom shades are made to order and final sale."
  ].join("\n");

  var sentWorkroom = await sendEmail(env, {
    to: workroom,
    replyTo: customerEmail,
    subject: "Miami Made Shades cut sheet " + session.id,
    text: workroomText
  });
  if (!sentWorkroom.ok) return new Response("Workroom email failed: " + sentWorkroom.error, { status: 500 });

  if (customerEmail) {
    var sentCustomer = await sendEmail(env, {
      to: customerEmail,
      replyTo: workroom,
      subject: "Your Miami Made Shades order",
      text: receiptText
    });
    if (!sentCustomer.ok) return new Response("Customer receipt failed: " + sentCustomer.error, { status: 500 });
  }

  await createShippoLabel(env, session, cutSheet);
  return new Response("OK", { status: 200 });
}

async function createShippoLabel(env, session, cutSheet) {
  /* TODO: buy a Shippo label once SHIPPO_API_KEY is set.
     POST https://api.goshippo.com/transactions with the Miami workroom
     as the from-address and the Checkout shipping address as the to-address.
     The rate should follow the widest shade already noted in the cut sheet.
     Until then this function does not call Shippo. */
  if (!env.SHIPPO_API_KEY) {
    return { skipped: true, reason: "Shippo label is not set up yet.", sessionId: session.id, hasCutSheet: !!cutSheet };
  }
  return { skipped: true, reason: "Shippo label purchase is still a TODO.", sessionId: session.id };
}

function normalizeOrder(body) {
  if (!body || typeof body !== "object") return { ok: false, error: "Missing order." };
  var customer = body.customer || {};
  var shipping = body.shipping || {};
  var name = clean(customer.name, 120);
  var email = clean(customer.email, 160);
  var phone = clean(customer.phone, 40);
  var line1 = clean(shipping.line1, 160);
  var line2 = clean(shipping.line2, 160);
  var city = clean(shipping.city, 80);
  var state = clean(shipping.state, 2).toUpperCase();
  var postal = clean(shipping.postal, 12);
  if (!name || !email || !phone || !line1 || !city || !state || !postal) {
    return { ok: false, error: "Name, email, phone, and a full US shipping address are required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Email looks wrong." };
  if (!US_STATES[state]) return { ok: false, error: "Choose a US state." };
  if (!/^\d{5}(-\d{4})?$/.test(postal)) return { ok: false, error: "Use a 5-digit ZIP code." };
  var shadeInput = Array.isArray(body.shades) ? body.shades : [];
  var drapeInput = Array.isArray(body.drapes) ? body.drapes : [];
  if (!shadeInput.length && !drapeInput.length) return { ok: false, error: "Add at least one shade or drapery panel." };
  if (shadeInput.length && body.policyAccepted !== true) {
    return { ok: false, error: "The made-to-order, final-sale confirmation is required." };
  }
  if (drapeInput.length && body.draperyPolicyAccepted !== true) {
    return { ok: false, error: "The drapery made-to-order confirmation is required." };
  }

  var shades = shadeInput.map(function (shade) {
    return {
      room: clean(shade.room, 80),
      widthEighths: Number(shade.widthEighths),
      heightEighths: Number(shade.heightEighths),
      mount: shade.mount,
      fabric: shade.fabric,
      controlSide: shade.controlSide,
      lift: shade.lift,
      quantity: Number(shade.quantity)
    };
  });
  var drapes = drapeInput.map(function (drape) {
    return {
      room: clean(drape.room, 80),
      widthEighths: Number(drape.widthEighths),
      lengthEighths: Number(drape.lengthEighths),
      quantity: Number(drape.quantity),
      header: drape.header,
      lining: drape.lining,
      fullness: Number(drape.fullness),
      fabric: drape.fabric
    };
  });
  return {
    ok: true,
    order: {
      customer: { name: name, email: email, phone: phone },
      shipping: { line1: line1, line2: line2, city: city, state: state, postal: postal, country: "US" },
      hasSomfyRemote: body.hasSomfyRemote === true,
      policyAccepted: shadeInput.length ? true : false,
      draperyPolicyAccepted: drapeInput.length ? true : false,
      shades: shades,
      drapes: drapes,
      state: state
    }
  };
}

function appendCustomer(cutSheet, order) {
  var ship = order.shipping;
  return [
    cutSheet,
    "",
    "Customer: " + order.customer.name,
    "Email: " + order.customer.email,
    "Phone: " + order.customer.phone,
    "Ship to: " + ship.line1 + (ship.line2 ? ", " + ship.line2 : ""),
    ship.city + ", " + ship.state + " " + ship.postal,
    "Policy: customer confirmed they measured twice and understands custom shades are made to order and final sale."
  ].join("\n");
}

function quoteMessage(error) {
  if (error === "width-max") return "A shade over 84 inches wide needs a quote. Call 305-951-0485.";
  if (error === "width-min") return "Minimum width is 12 inches.";
  if (error === "height-min") return "Minimum height is 12 inches.";
  if (error === "height-max") return "Maximum height at launch is 144 inches. Call 305-951-0485 for taller shades.";
  if (error === "drape-width-max") return "A drapery panel over 120 inches wide needs a quote. Call 305-951-0485.";
  if (error === "drape-length-max") return "A drapery panel over 130 inches long needs a quote. Call 305-951-0485.";
  if (error === "sheer-blackout") return "Ivory sheer cannot be blackout lined.";
  return "Check the measurements and try again.";
}

async function stripeForm(env, path, params) {
  var response = await fetch("https://api.stripe.com" + path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.STRIPE_SECRET_KEY,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params
  });
  var data = await response.json().catch(function () { return {}; });
  if (!response.ok) {
    var message = data && data.error && data.error.message ? data.error.message : "Stripe request failed.";
    return { ok: false, error: message };
  }
  return { ok: true, data: data };
}

async function sendEmail(env, message) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) {
    return { ok: false, error: "Resend is not configured." };
  }
  var payload = {
    from: env.RESEND_FROM,
    to: [message.to],
    subject: message.subject,
    text: message.text
  };
  if (message.replyTo) payload.reply_to = message.replyTo;
  var response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    var detail = await response.text();
    return { ok: false, error: detail.slice(0, 300) };
  }
  return { ok: true };
}

async function verifyStripeSignature(payload, header, secret) {
  if (!secret) return { ok: false, error: "Missing webhook secret." };
  if (!header) return { ok: false, error: "Missing Stripe signature." };
  var parts = {};
  header.split(",").forEach(function (piece) {
    var pair = piece.split("=");
    parts[pair[0]] = pair.slice(1).join("=");
  });
  if (!parts.t || !parts.v1) return { ok: false, error: "Bad Stripe signature header." };
  var age = Math.abs(Date.now() / 1000 - Number(parts.t));
  if (!isFinite(age) || age > 300) return { ok: false, error: "Stale Stripe signature." };
  var key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  var signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(parts.t + "." + payload));
  var hex = Array.from(new Uint8Array(signed)).map(function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("");
  if (hex.length !== parts.v1.length) return { ok: false, error: "Stripe signature mismatch." };
  var diff = 0;
  for (var i = 0; i < hex.length; i += 1) diff |= hex.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  if (diff !== 0) return { ok: false, error: "Stripe signature mismatch." };
  return { ok: true };
}

function joinChunks(metadata, prefix) {
  if (!metadata) return "";
  var parts = [];
  for (var i = 0; i < 20; i += 1) {
    if (!metadata[prefix + i]) break;
    parts.push(metadata[prefix + i]);
  }
  return parts.join("");
}

function chunk(value, size) {
  var text = String(value || "");
  var parts = [];
  for (var i = 0; i < text.length && parts.length < 20; i += size) parts.push(text.slice(i, i + size));
  return parts;
}

function clip(value, max) {
  return String(value || "").slice(0, max);
}

function clean(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function siteUrl(env) {
  return String(env.SITE_URL || "https://miamishadesanddrapery.com").replace(/\/$/, "");
}

function originAllowed(request, env) {
  var origin = request.headers.get("Origin") || "";
  if (!origin) return false;
  if (origin.indexOf("http://127.0.0.1") === 0 || origin.indexOf("http://localhost") === 0) return true;
  var allowed = String(env.ALLOWED_ORIGINS || env.ALLOWED_ORIGIN || "https://miamishadesanddrapery.com")
    .split(",")
    .map(function (item) { return item.trim(); })
    .filter(Boolean);
  return allowed.indexOf(origin) !== -1;
}

function withCors(request, env, response) {
  var headers = new Headers(response.headers);
  var origin = request.headers.get("Origin") || "";
  if (originAllowed(request, env)) headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Vary", "Origin");
  headers.set("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  headers.set("Access-Control-Max-Age", "86400");
  return new Response(response.body, { status: response.status, headers: headers });
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json" }
  });
}
