// Which adverts bring people who join. It runs on the challenge page and the
// page after paying, never on the pages about health, and only after the
// visitor has said yes (components/Measure.jsx). While the ids in switches.js
// are empty none of it is ever loaded.
import { GA4, MEASURING, META_PIXEL } from "./switches.js";
import { readAd } from "./leads.js";

const PAGES = new Set(["challenge", "welcome"]);
const KEY = "tx-measure"; // "yes" | "no"

export const isMeasured = (page) => MEASURING && PAGES.has(page);
export function choice() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return "no"; // can't be remembered, so never asked
  }
}
export function choose(answer) {
  try {
    localStorage.setItem(KEY, answer);
  } catch {
    // storage is off
  }
}

const cookie = (name) => document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`))?.[1];
const script = (src) => {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.append(s);
};

let on = false; // loaded
let here = false; // on one of PAGES right now
function load() {
  on = true;
  if (META_PIXEL) {
    const fbq = (window.fbq = (...args) => (fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args)));
    window._fbq = fbq;
    Object.assign(fbq, { push: fbq, loaded: true, version: "2.0", queue: [], disablePushState: true }); // other pages aren't reported
    script("https://connect.facebook.net/en_US/fbevents.js");
    fbq("set", "autoConfig", false, META_PIXEL); // no reading of buttons and forms by itself
    fbq("init", META_PIXEL);
  }
  if (GA4) {
    window.dataLayer = [];
    window.gtag = function () {
      window.dataLayer.push(arguments); // it has to be this object, not a list
    };
    window.gtag("js", new Date());
    window.gtag("config", GA4, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
    script(`https://www.googletagmanager.com/gtag/js?id=${GA4}`);
  }
}

/** Called as people move between pages. */
export function measure(page) {
  here = isMeasured(page) && choice() === "yes";
  if (here && !on) load();
  if (!on) return;
  if (META_PIXEL) window.fbq("consent", here ? "grant" : "revoke");
  if (GA4) window[`ga-disable-${GA4}`] = !here;
  if (here) track("PageView");
}

const GOOGLE = { PageView: "page_view", ViewContent: "view_item", InitiateCheckout: "begin_checkout", Contact: "contact" };
/** PageView, ViewContent, InitiateCheckout, Purchase or Contact. */
export function track(event, { value, id } = {}) {
  if (!here) return;
  const money = value && { value, currency: "INR" };
  if (META_PIXEL) window.fbq("track", event, money || {}, id && { eventID: id });
  // GA4 hears of a purchase from the server alone, so it can't count it twice
  if (GA4 && GOOGLE[event]) window.gtag("event", GOOGLE[event], money || {});
}

/** What the server keeps with an order: the advert's name, and what Meta and
 *  Google need to match the sale, only if the visitor said yes. */
export function adNotes() {
  const ad = readAd() ?? {};
  if (!here) return ad;
  return { ...ad, ok: true, fbp: cookie("_fbp"), fbc: cookie("_fbc"), ga: cookie("_ga")?.split(".").slice(-2).join(".") };
}
