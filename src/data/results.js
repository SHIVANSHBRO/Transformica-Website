// Members who gave written permission for their photos to be shown. Each file
// is one picture: "before" on the left half, "after" on the right.
//
// Photos are cropped and resized only. Add one only from the original phone
// photo, with the member's written consent, and with figures they gave us.
import { COACHES, MEMBERS } from "./company.js";
import Sakshi from "../assets/results/sakshi.webp";
import Karthik from "../assets/results/karthik.webp";
import Dated90 from "../assets/results/dated-90-days.webp";
import Kurta90 from "../assets/results/kurta-90-days.webp";
import GymVest90 from "../assets/results/gym-vest-90-days.webp";

export const RESULTS = [
  { id: "r9", src: Dated90, before: 98.7, after: 86.5, period: "90 days", who: "a man" },
  { id: "r11", src: Kurta90, before: 77, after: 64, period: "90 days", who: "a woman" },
  { id: "r10", src: GymVest90, before: 83.4, after: 71.2, period: "90 days", who: "a man" },
  { id: "sakshi", src: Sakshi, name: "Sakshi", lost: 8, period: "about 6 weeks", who: "a woman" },
  { id: "karthik", src: Karthik, name: "Karthik", lost: 10, approx: true, period: "before his wedding", who: "a man" },
];

const kg = (n) => `${Number.isInteger(n) ? n : n.toFixed(1)} kg`;
const lostKg = (r) => r.lost ?? (r.before != null ? Math.round((r.before - r.after) * 10) / 10 : null);

/** The short line on a member's button: "98.7 → 86.5 kg". */
export function resultShort(r) {
  if (r.before != null) return `${r.before} → ${kg(r.after)}`;
  return `${r.approx ? "~" : ""}${kg(r.lost)} lost`;
}

export function resultHeadline(r) {
  if (r.before != null) return `${kg(r.before)} → ${kg(r.after)}`;
  if (r.lost != null) return `${r.approx ? "About " : ""}${kg(r.lost)} lost`;
  return "Before and after";
}

export function resultDetail(r) {
  const lost = lostKg(r);
  if (lost == null) return null;
  const parts = r.before != null ? [`${kg(lost)} lost`, r.period, r.note] : [r.name, r.period, r.note];
  return parts.filter(Boolean).join(" · ");
}

export function resultLabel(r) {
  const who = r.name ? `${r.name}, a Transformica member` : `${r.who} who is a Transformica member`;
  const lost = lostKg(r);
  if (lost == null) return `Before and after photos of ${who}`;
  const when = !r.period ? "" : r.period.startsWith("before") ? ` ${r.period}` : ` in ${r.period}`;
  const range = r.before != null ? `: ${kg(r.before)} before, ${kg(r.after)} after` : "";
  return `Before and after photos of ${who}, who lost ${r.approx ? "about " : ""}${kg(lost)}${when}${range}`;
}

// The rating comes from Transformica's own member survey and must always say so.
export const STATS = [
  { value: MEMBERS, label: "members coached" },
  { value: "12 kg", label: "average loss, in about 12 weeks" },
  { value: COACHES, label: "coaches and nutrition experts" },
  { value: "1 lakh+", label: "meals logged in the app" },
  { value: "4.5 / 5", label: "rating in our member survey" },
];
