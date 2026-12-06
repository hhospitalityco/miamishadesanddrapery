# Miami Made Shades checkout worker

This Worker creates the Stripe Checkout Session for the ship-only shop and, after payment, emails a cut sheet to the workroom and a receipt to the customer.

The public site does not call this Worker yet. `js/shop-pricing.js` ships with `CHECKOUT_MODE = "request"`. Orders go through the existing lead form until you flip that flag.

Stripe is already set up on the Hospitality House account, **hhospitalityco@gmail.com**. Log into that account at [dashboard.stripe.com](https://dashboard.stripe.com). You do not need a new Stripe account.

## What the Worker does

- `POST /checkout` reads the shade measurements, recomputes the price with the same rules as the shop, and opens a Stripe Checkout Session. The browser price is not used.
- `POST /webhook` listens for `checkout.session.completed`. It emails the cut sheet to `hhospitalityco@gmail.com` and a receipt to the customer through Resend.
- A Shippo shipping label is a TODO. The workroom email says so. Buy the label by hand until `SHIPPO_API_KEY` is added.

Florida sales tax is noted on the cut sheet. Collection inside Checkout stays off until Stripe Tax is enabled on this same account. Set the `STRIPE_TAX` var to `on` after that, and only after a test payment shows tax on a Florida address.

## 1. Log Wrangler into Cloudflare

From this `worker/` folder:

```bash
npx wrangler login
```

`npm test` runs with Node only. It does not need a package install. `wrangler login` should be the Cloudflare account that will host the Worker. It is separate from the Stripe login.

## 2. Stripe keys from the existing account

1. Sign in to Stripe as **hhospitalityco@gmail.com**.
2. Stay in **Test mode** until a test order looks right. The toggle is in the dashboard header.
3. Open Developers, then API keys. Reveal the secret key (`sk_test_...` while you are in test mode).
4. Save it on the Worker. Do not put it in the repo or in `wrangler.toml`.

```bash
npx wrangler secret put STRIPE_SECRET_KEY
```

Paste the secret key when prompted.

## 3. Webhook on the existing account

Deploy once so the Worker has a URL (step 6), then:

1. In the same Stripe account, open Developers, then Webhooks, then Add endpoint.
2. Endpoint URL: `https://miami-made-shades.<your-subdomain>.workers.dev/webhook`
3. Event: `checkout.session.completed`
4. Open the endpoint and reveal the signing secret (`whsec_...`).

```bash
npx wrangler secret put STRIPE_WEBHOOK_SECRET
```

When you leave test mode, create the endpoint again in live mode and replace both secrets with the live secret key and the live signing secret.

## 4. Resend

1. Create a Resend API key in your Resend account.
2. Verify a sending domain you control. Resend will not send from `hhospitalityco@gmail.com`. That Gmail address is the inbox that receives the cut sheet, and it is the Stripe login. It is not the From address.
3. Put a verified From address in `wrangler.toml` as `RESEND_FROM`, for example `Miami Made Shades <orders@miamishadesanddrapery.com>`.

```bash
npx wrangler secret put RESEND_API_KEY
```

`WORKROOM_EMAIL` is already `hhospitalityco@gmail.com` in `wrangler.toml`. Cut sheets go there.

## 5. Check the pricing copy

```bash
npm test
```

That checks the published shade examples: 36 x 60 manual light filtering $199, blackout $229, motorized $799, motorized blackout $829. It also checks the approved drapery prices for one 50 x 96 pinch pleat panel at 2x fullness, and that this Worker and `js/shop-pricing.js` still match.

Drapery display prices use the approved 50 x 96 table, scaled by finished width and length. A full cost build (fabric yards, labor, lining, Stripe, and a remake allowance, then doubled) landed about $10 to $40 under those approved numbers, so the shop does not charge from that build. 2.5x fullness adds 20 percent. The price then rounds up to the next dollar ending in 9, with a $199 minimum.

## 6. Deploy

```bash
npx wrangler deploy
```

Note the `https://...workers.dev` origin, with no path and no trailing slash.

## 7. Point the shop at the Worker

In `js/shop-pricing.js`, inside the config object:

```js
CHECKOUT_MODE: "stripe",
CHECKOUT_WORKER_URL: "https://miami-made-shades.<your-subdomain>.workers.dev"
```

Leave the shop on `CHECKOUT_MODE = "request"` until a test Checkout Session opens and the webhook delivers both emails.

## 8. Test in the existing Stripe account

Use card `4242 4242 4242 4242` in test mode. Confirm:

- The amount matches a recomputed price, not a number typed in the browser.
- The workroom inbox gets the cut sheet.
- The customer email gets the receipt.
- Stripe's own receipt arrives as well.

Then switch the dashboard to live mode, replace the two Stripe secrets, and deploy again.

## Still open

- **Stripe Tax.** Enable it on the existing account for Florida, set `STRIPE_TAX = "on"`, and deploy.
- **Shippo.** `createShippoLabel` in `src/index.js` does not buy a label yet.
- **Resend domain.** Verify the From domain before live orders.
