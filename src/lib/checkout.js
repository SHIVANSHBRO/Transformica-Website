// Paying for the challenge without leaving the page. The server side is
// supabase/functions/razorpay: it sets the price, makes the order, checks the
// payment and counts the places, so nothing here can change an amount.
import { useSyncExternalStore } from "react";
import { adNotes } from "./track.js";
import { CHECKOUT } from "./switches.js";

const API = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/razorpay`;

async function call(path, body, ms = 15000) {
  const res = await fetch(`${API}/${path}`, {
    ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout?.(ms),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok && !out.state) throw new Error(`The payment server answered ${res.status}`);
  return out;
}

/* ─── places left ──────────────────────────────────────────────────────── */
// Counted from paid orders. null until the server has answered, and then the page doesn't show a number.
let left = null;
const listeners = new Set();
async function count() {
  if (document.hidden) return;
  try {
    const out = await call("places", null, 6000);
    if (Number.isInteger(out.left) && out.left !== left) {
      left = out.left;
      listeners.forEach((f) => f());
    }
  } catch {
    // no count: the page goes on without one
  }
}
let timer = 0;
function listen(f) {
  if (!CHECKOUT) return () => {};
  if (!listeners.size) {
    count();
    timer = window.setInterval(count, 60000);
  }
  listeners.add(f);
  return () => {
    listeners.delete(f);
    if (!listeners.size) window.clearInterval(timer);
  };
}
export const usePlacesLeft = () =>
  useSyncExternalStore(
    listen,
    () => left,
    () => null,
  );

/* ─── paying ───────────────────────────────────────────────────────────── */
/** Asks the server for an order. `state` is "ready", or why there isn't one:
 *  "joined", "full", "closed", "busy". */
export async function startOrder({ name, phone }) {
  const out = await call("order", { name, phone, ad: adNotes() });
  if (out.state === "full") count();
  return out;
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
let script;
/** Razorpay's own code, fetched early so the tap on Pay opens it at once. */
export function loadRazorpay() {
  script ??= new Promise((done, fail) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.onload = done;
    s.onerror = () => {
      script = undefined; // the next try starts again
      s.remove();
      fail(new Error("Razorpay didn't load"));
    };
    document.head.append(s);
  });
  return script;
}

/** Browsers inside other apps lose the page when a UPI app opens, so Razorpay
 *  brings them back through the server instead. */
export const insideAnotherApp = () => /Instagram|FBAN|FBAV|FB_IAB/.test(navigator.userAgent);

/** Opens Razorpay over the page. Call it straight from a tap. */
export function openRazorpay(order, who, { onPaid, onFailed, onClosed }) {
  const rzp = new window.Razorpay({
    key: order.key,
    order_id: order.order_id,
    amount: order.amount,
    currency: "INR",
    name: "Transformica",
    description: "13-week challenge: 3 months of Pro",
    image: "https://transformica.in/logo.png",
    prefill: { name: who.name, contact: who.phone },
    theme: { color: "#2E5CF6" },
    modal: { ondismiss: onClosed, confirm_close: true },
    ...(insideAnotherApp() ? { callback_url: `${API}/callback?n=${order.number}`, redirect: true } : { handler: onPaid }),
  });
  rzp.on("payment.failed", ({ error }) => onFailed(error?.description));
  rzp.open();
}

/** Tells the server the browser has paid. If this gets lost, Razorpay's own message to the server counts it. */
export const confirmPayment = (answer) => call("verify", answer).catch(() => ({ state: "waiting" }));

/** "paid", "waiting", "unknown", or null when the server can't be reached. */
export const orderState = (number) =>
  call(`state?order=${encodeURIComponent(number)}`, null, 8000).then(
    (out) => out.state,
    () => null,
  );
