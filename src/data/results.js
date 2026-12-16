// Members who agreed to public use of their photos (confirmed by the owner,
// 2026-12-13). Each file is one picture: "before" on the left half, "after" on
// the right. The numbers are only what the owner gave or what is printed on
// the photos themselves; nothing is added.
//
// Sakshi's two selfies (sakshi.webp, from sujata-before/after.jpg) were joined
// into the same layout; the after photo was taken further from the mirror, so
// it is cropped to show her at the same size as in the before photo (matched
// on the phone in her hand). Nothing else in the photos is changed.
// Karthik's picture (karthik.webp) came as one landscape image with both
// photos; each half is cropped to the same portrait frame, same rows.
// Removed at the owner's request: 1.webp and 4.webp (2026-12-13), then 3.webp
// and 5.webp (2026-12-14), then 6.webp (2026-12-16). Don't add them back.
//
// 2026-12-16: the owner sent five more, saying some had been touched up and
// asking for only the realistic ones. Used: after-pregnancy-2 (24.jpg),
// locker-room (25.png) and dated-90-days (28.png), where the before and after
// faces match. Not used: 26.png and 27.jpg, whose "after" faces don't match
// the "before" ones. The printed captions ("25 KGS LOST", dates, "Day 1") are
// cropped off every file, 2.webp's too (after-pregnancy-74.webp); the
// numbers below are the ones those captions gave. The owner confirmed (same
// day) that the touch-ups were lighting only, not face or body, that written
// consent is on file for all three, and gave the locker-room figures: 89 → 81 kg
// over 8 months.
import { COACHES, MEMBERS } from "./company.js";
import Sakshi from "../assets/results/sakshi.webp";
import Karthik from "../assets/results/karthik.webp";
import AfterPregnancy74 from "../assets/results/after-pregnancy-74.webp";
import AfterPregnancy2 from "../assets/results/after-pregnancy-2.webp";
import LockerRoom from "../assets/results/locker-room.webp";
import Dated90 from "../assets/results/dated-90-days.webp";

export const RESULTS = [
  { id: "r9", src: Dated90, before: 98.7, after: 86.5, period: "90 days", who: "a man" },
  { id: "sakshi", src: Sakshi, name: "Sakshi", lost: 8, period: "about 6 weeks", who: "a woman" },
  { id: "r2", src: AfterPregnancy74, before: 74, after: 61, period: "90 days", note: "After pregnancy", who: "a woman" },
  { id: "karthik", src: Karthik, name: "Karthik", lost: 10, approx: true, period: "before his wedding", who: "a man" },
  { id: "r7", src: AfterPregnancy2, lost: 25, note: "After pregnancy", who: "a woman" },
  { id: "r8", src: LockerRoom, before: 89, after: 81, period: "8 months", who: "a man" },
];

const kg = (n) => `${Number.isInteger(n) ? n : n.toFixed(1)} kg`;
const lostKg = (r) => r.lost ?? (r.before != null ? Math.round((r.before - r.after) * 10) / 10 : null);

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

// Headline numbers confirmed by the owner (2026-12-13). The rating comes from
// Transformica's own member survey and must always say so.
export const STATS = [
  { value: MEMBERS, label: "members coached" },
  { value: "12 kg", label: "average loss, in about 12 weeks" },
  { value: COACHES, label: "coaches and nutrition experts" },
  { value: "1 lakh+", label: "meals logged in the app" },
  { value: "4.5 / 5", label: "rating in our member survey" },
];
