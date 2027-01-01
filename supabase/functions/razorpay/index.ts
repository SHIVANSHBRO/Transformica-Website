// Takes the payments for the 13-week challenge. Runs on Supabase, not in the
// browser, so nobody can change the price or mark themselves as paid.
//
//   GET  /places    how many of the 50 places are left
//   POST /order     makes the order at Razorpay, at the price set here
//   POST /verify    the browser says it has paid: checked before it counts
//   POST /callback  the same, for browsers inside other apps (Razorpay sends them here)
//   POST /webhook   Razorpay says what happened: counts even if the browser was closed
//   GET  /state     has this order been paid yet? (the page after paying asks)
//
// Setting it up:
//   1. Run supabase/06_challenge_orders.sql.
//   2. Deploy this file as an Edge Function called "razorpay", with "Verify JWT" off.
//      Razorpay and visitors aren't signed in to anything; each request is checked here instead.
//   3. Add these under Edge Functions → Secrets (they're never written in this file):
//        RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET
//      and, only for counting sales from adverts:
//        META_PIXEL, META_TOKEN, GA4_ID, GA4_SECRET
//   4. In Razorpay: turn on automatic capture, and add a webhook to
//      https://<project>.supabase.co/functions/v1/razorpay/webhook with the events
//      payment.captured, payment.failed, order.paid and refund.processed.
//   Use the test keys first. Orders made with them are marked "test" and take no places.

// The same as in src/data/plans.js and src/data/challenge.js.
export const PRICE = 299900; // in paise
export const PLACES = 50;
export const CLOSES = Date.parse("2027-01-10T00:00:00+05:30");

const SITE = "https://transformica.in";
const RAZORPAY = "https://api.razorpay.com/v1";

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function sign(secret, text) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}
/** Compares the whole of both, however early they differ. */
function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const short = (x, n = 120) => (typeof x === "string" && x ? x.slice(0, n) : undefined);

/** `env(name)` reads a secret; `now` and `fetch` are handed in so this can be tested. */
export async function handle(req, { env, now = Date.now(), fetch = globalThis.fetch, later = (p) => p }) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "").split("/").pop();
  const keyId = env("RAZORPAY_KEY_ID") ?? "";
  const keySecret = env("RAZORPAY_KEY_SECRET") ?? "";
  const test = keyId.startsWith("rzp_test_");

  const origin = req.headers.get("origin") ?? "";
  const cors = {
    "Access-Control-Allow-Origin": test && /^http:\/\/localhost(:\d+)?$/.test(origin) ? origin : SITE,
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "GET, POST",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  const answer = (body, status = 200, extra = {}) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store", ...extra } });

  /** One of the functions in 06_challenge_orders.sql. */
  async function db(name, args) {
    const key = env("SUPABASE_SERVICE_ROLE_KEY") ?? JSON.parse(env("SUPABASE_SECRET_KEYS") ?? "{}").default;
    const res = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!res.ok) throw new Error(`${name}: the database answered ${res.status}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }
  async function razorpay(where, body) {
    const res = await fetch(`${RAZORPAY}/${where}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Razorpay answered ${res.status} to ${where.split("/")[0]}`);
    return res.json();
  }

  /** Counts a payment that Razorpay has confirmed. */
  async function paid(orderId, paymentId, amount) {
    const row = await db("challenge_paid", { p_order_id: orderId, p_payment_id: paymentId, p_amount: amount });
    if (row?.first && !row.duplicate && !row.test) await later(Promise.allSettled([toMeta(row), toGoogle(row)]));
    return row;
  }
  // Only for people who said yes to it on the page (src/lib/track.js).
  async function toMeta({ number, amount, ad }) {
    const pixel = env("META_PIXEL");
    const token = env("META_TOKEN");
    if (!pixel || !token || !ad?.ok) return;
    await fetch(`https://graph.facebook.com/v24.0/${pixel}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        access_token: token,
        data: [
          {
            event_name: "Purchase",
            event_time: Math.floor(now / 1000),
            event_id: number, // the page sends the same one, so Meta counts it once
            action_source: "website",
            event_source_url: `${SITE}/challenge`,
            user_data: { client_user_agent: ad.agent, fbp: ad.fbp, fbc: ad.fbc },
            custom_data: { currency: "INR", value: amount / 100 },
          },
        ],
      }),
    });
  }
  async function toGoogle({ number, amount, ad }) {
    const id = env("GA4_ID");
    const secret = env("GA4_SECRET");
    if (!id || !secret || !ad?.ok || !ad.ga) return;
    await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${id}&api_secret=${secret}`, {
      method: "POST",
      body: JSON.stringify({
        client_id: ad.ga,
        events: [{ name: "purchase", params: { transaction_id: number, currency: "INR", value: amount / 100, items: [{ item_id: "challenge", item_name: "13-week challenge" }] } }],
      }),
    });
  }

  /** The browser's word isn't enough: the signature must be Razorpay's, and
   *  Razorpay must say the money has been captured. */
  async function check({ order, payment, signature }) {
    if (!order || !payment || !same(await sign(keySecret, `${order}|${payment}`), signature)) return { state: "refused" };
    const p = await razorpay(`payments/${encodeURIComponent(payment)}`);
    if (p.order_id !== order || p.currency !== "INR") return { state: "refused" };
    if (p.status !== "captured") return { state: "waiting" }; // the webhook finishes it
    const row = await paid(order, payment, p.amount);
    return { state: row?.state === "paid" ? "paid" : "refused", number: row?.number };
  }

  try {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    if (req.method === "GET" && path === "places") {
      const left = Math.max(0, PLACES - (await db("challenge_sold", { p_test: test })));
      return answer({ left, places: PLACES }, 200, { "Cache-Control": "public, max-age=20" });
    }

    if (req.method === "GET" && path === "state") {
      const number = url.searchParams.get("order") ?? "";
      if (!/^TX-[0-9A-F]{6}$/.test(number)) return answer({ state: "unknown" });
      return answer({ state: (await db("challenge_state", { p_number: number })) ?? "unknown" });
    }

    if (req.method === "POST" && path === "order") {
      if (!keyId || !keySecret) return answer({ state: "off" }, 503);
      if (now >= CLOSES) return answer({ state: "closed" });
      const body = await req.json().catch(() => ({}));
      const name = String(body.name ?? "").trim();
      const phone = String(body.phone ?? "");
      if (name.length < 2 || name.length > 60 || !/^\+[1-9][0-9]{7,14}$/.test(phone)) return answer({ state: "details" }, 400);
      const a = body.ad ?? {};
      const ad = { source: short(a.source, 80), campaign: short(a.campaign, 80) };
      if (a.ok === true) Object.assign(ad, { ok: true, fbp: short(a.fbp), fbc: short(a.fbc, 300), ga: short(a.ga, 60), agent: short(req.headers.get("user-agent"), 300) });
      const row = await db("challenge_start", { p_name: name, p_phone: phone, p_amount: PRICE, p_places: PLACES, p_test: test, p_ad: ad });
      if (row.state !== "ready") return answer({ state: row.state });
      let id = row.order_id;
      if (!id) {
        const made = await razorpay("orders", { amount: PRICE, currency: "INR", receipt: row.number, notes: { plan: "13-week challenge", order: row.number, name, phone } });
        id = await db("challenge_order", { p_number: row.number, p_order_id: made.id });
      }
      return answer({ state: "ready", key: keyId, order_id: id, amount: PRICE, number: row.number });
    }

    if (req.method === "POST" && path === "verify") {
      const b = await req.json().catch(() => ({}));
      const out = await check({ order: b.razorpay_order_id, payment: b.razorpay_payment_id, signature: b.razorpay_signature });
      return answer(out, out.state === "refused" ? 400 : 200);
    }

    if (req.method === "POST" && path === "callback") {
      const f = new URLSearchParams(await req.text());
      const number = /^TX-[0-9A-F]{6}$/.test(url.searchParams.get("n") ?? "") ? url.searchParams.get("n") : "";
      const go = (to) => new Response(null, { status: 303, headers: { Location: SITE + to } });
      if (!f.get("razorpay_payment_id") || !f.get("razorpay_signature")) return go("/challenge?pay=failed");
      const out = await check({ order: f.get("razorpay_order_id"), payment: f.get("razorpay_payment_id"), signature: f.get("razorpay_signature") }).catch(() => ({ state: "waiting" }));
      if (out.state === "refused") return go("/challenge?pay=failed");
      return go(`/welcome?plan=challenge&order=${out.number ?? number}`);
    }

    if (req.method === "POST" && path === "webhook") {
      const secret = env("RAZORPAY_WEBHOOK_SECRET");
      const raw = await req.text(); // the signature is made from the text exactly as it was sent
      if (!secret || !same(await sign(secret, raw), req.headers.get("x-razorpay-signature"))) return answer({ state: "refused" }, 400);
      const { event, payload } = JSON.parse(raw);
      const p = payload?.payment?.entity;
      // payments for anything else on the same Razorpay account have orders we don't know, and change nothing
      if ((event === "payment.captured" || event === "order.paid") && p?.order_id && p.currency === "INR") await paid(p.order_id, p.id, p.amount);
      else if (event === "payment.failed" && p?.order_id) await db("challenge_failed", { p_order_id: p.order_id, p_error: p.error_description ?? "failed" });
      else if (event === "refund.processed") {
        const r = payload.refund.entity;
        await db("challenge_refunded", { p_payment_id: r.payment_id, p_refund_id: r.id, p_total: p?.amount_refunded ?? r.amount });
      }
      return answer({ state: "ok" });
    }

    return answer({ state: "unknown" }, 404);
  } catch (e) {
    console.error(e.message); // never the request itself: it holds people's numbers
    return answer({ state: "error" }, 500); // Razorpay sends a webhook again when it gets this
  }
}

if (globalThis.Deno)
  Deno.serve((req) =>
    handle(req, { env: (name) => Deno.env.get(name), later: (p) => (globalThis.EdgeRuntime?.waitUntil ? void EdgeRuntime.waitUntil(p) : p) }),
  );
