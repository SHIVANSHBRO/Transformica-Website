// People who finish the fitness test or download a meal plan leave a name and a WhatsApp number, so a
// coach can write to them. If saving fails (no signal, or the database is
// down) the details wait in this browser and are sent on a later visit.
import { addRow } from "./db.js";

const WAITING = "tx-lead";
const AD = "tx-ad";
const WEEK = 7 * 86400000;

const box = (kind) => {
  try {
    return window[kind];
  } catch {
    return null; // storage can be switched off
  }
};
const read = (kind, key) => {
  try {
    return JSON.parse(box(kind)?.getItem(key) ?? "null");
  } catch {
    return null;
  }
};
const write = (kind, key, value) => {
  try {
    if (value == null) box(kind)?.removeItem(key);
    else box(kind)?.setItem(key, JSON.stringify(value));
  } catch {
    // full or switched off: nothing else to do
  }
};

/** Which ad brought this visit, from the address it opened with. Kept for the tab only. */
export function rememberAd() {
  const q = new URLSearchParams(window.location.search);
  const ad = { source: q.get("utm_source"), campaign: q.get("utm_campaign") };
  if (ad.source || ad.campaign) write("sessionStorage", AD, ad);
}
/** { source, campaign } of the advert this visit came from, if there was one. */
export const readAd = () => read("sessionStorage", AD);
const short = (s) => (s ? String(s).slice(0, 80) : null);

/** Saves one person. Resolves to true once the database has them. */
export async function saveLead(row) {
  const ad = readAd();
  const full = { ...row, ad_source: short(ad?.source), ad_campaign: short(ad?.campaign) };
  try {
    await addRow("leads", full);
    write("localStorage", WAITING, null);
    return true;
  } catch {
    write("localStorage", WAITING, { at: Date.now(), row: full });
    return false;
  }
}

/** Sends details that couldn't be saved last time. Gives up after a week. */
export async function retryLead() {
  const w = read("localStorage", WAITING);
  if (!w) return;
  write("localStorage", WAITING, null); // taken first, so two tabs can't both send it
  if (!(Date.now() - w.at < WEEK)) return;
  try {
    await addRow("leads", w.row);
  } catch {
    if (!read("localStorage", WAITING)) write("localStorage", WAITING, w); // still no luck: next time
  }
}
