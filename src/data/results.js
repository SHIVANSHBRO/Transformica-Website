// Members who agreed to public use of their photos (confirmed by the owner,
// 2026-12-13). Each file is one picture: "before" on the left half, "after" on
// the right. The numbers are only what the owner gave or what is printed on
// the photos themselves; nothing is added.
//
// Sakshi's two selfies (sakshi.webp; rebuilt 2026-12-17 from the owner's copies,
// 29.jpg and 30.jpg, which are the same photos as sujata-before/after.jpg) were joined
// into the same layout; the after photo was taken further from the mirror, so
// it is cropped to show her at the same size as in the before photo (matched
// on the phone in her hand). Nothing else in the photos is changed.
// Karthik's picture (karthik.webp) came as one landscape image with both
// photos; each half is cropped to the same portrait frame, same rows.
// Removed at the owner's request: 1.webp and 4.webp (2026-12-13), then 3.webp
// and 5.webp (2026-12-14), then 6.webp (2026-12-16), then both after-pregnancy
// photos, 74 → 61 kg and the mother with her baby (2026-12-17). Don't add them back.
//
// 2026-12-16: the owner sent five more, saying some had been touched up and
// asking for only the realistic ones. Used: locker-room (25.png) and
// dated-90-days (28.png), where the before and after faces match. Not used:
// 26.png and 27.jpg, whose "after" faces don't match the "before" ones. The
// printed captions ("KGS LOST", dates, "Day 1") are cropped off every file;
// the numbers below are the ones those captions gave. The owner confirmed
// (same day) that the touch-ups were lighting only, not face or body, that
// written consent is on file, and gave the locker-room figures: 89 → 81 kg
// over 8 months.
//
// 2026-12-20: the owner sent new files for four members and asked for them
// to be used on their own: 34.png (gym-vest-90-days), 35.png (dated-90-days),
// 36.png (kurta-90-days), 38.png and 37.png (Sakshi before and after). They
// are the same photos as the 2026-12-17 files at 75% of the size; the crops
// are the same, scaled to match, and the files are built at that size.
//
// 2026-12-20: locker-room (25.png) removed. Its file is 2528×1696, the exact
// output size of Google's Gemini image editor (as were 24.png, 26.png and
// 27.jpg), so it has been through an AI editor and scanners flag it. Only use
// photos as they came off the member's phone: crops only, and never anything
// done to hide AI editing. It can come back from the unedited original.
//
// 2026-12-17: the owner added two members, kurta-90-days (31.jpg, 77 → 64 kg)
// and gym-vest-90-days (33.jpg, 83.4 → 71.2 kg), captions cropped off the same
// way, and sent 32.jpg as the file for dated-90-days (the same photo as 28.png).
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
