// Members who agreed to public use of their photos (confirmed by the owner,
// 2026-12-13). Each file is one picture: "before" on the left half, "after" on
// the right. The numbers are only what the owner gave or what is printed on
// the photos themselves; nothing is added. Member 5's photo carries no numbers.
//
// Sakshi's two selfies (sakshi.webp, from sujata-before/after.jpg) were joined
// into the same layout; the after photo was taken further from the mirror, so
// it is cropped to show her at the same size as in the before photo (matched
// on the phone in her hand). Nothing else in the photos is changed.
// Karthik's picture (karthik.webp) came as one landscape image with both
// photos; each half is cropped to the same portrait frame, same rows.
// member-face-blurred.webp is 5.webp with the face blurred in both halves, at
// the owner's request: that member's face must not be shown.
// 1.webp and 4.webp were removed from the home page at the owner's request
// (2026-12-13).
import Sakshi from "../assets/results/sakshi.webp";
import Karthik from "../assets/results/karthik.webp";
import FaceBlurred from "../assets/results/member-face-blurred.webp";
import Photo2 from "../../2.webp";
import Photo3 from "../../3.webp";
import Photo6 from "../../6.webp";

export const RESULTS = [
  { id: "sakshi", src: Sakshi, name: "Sakshi", lost: 8, period: "about 6 weeks", who: "a woman" },
  { id: "karthik", src: Karthik, name: "Karthik", lost: 10, approx: true, period: "before his wedding", who: "a man" },
  { id: "r2", src: Photo2, before: 74, after: 61, period: "90 days", note: "After pregnancy", who: "a woman" },
  { id: "r3", src: Photo3, before: 70, after: 57, period: "90 days", note: "After pregnancy", who: "a woman" },
  { id: "r6", src: Photo6, before: 72, after: 62, period: "90 days", who: "a woman" },
  { id: "r5", src: FaceBlurred, who: "a man" },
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
  { value: "5,000+", label: "members coached" },
  { value: "12 kg", label: "average loss, in about 12 weeks" },
  { value: "6+", label: "experts on the team" },
  { value: "1 lakh+", label: "meals logged in the app" },
  { value: "4.5 / 5", label: "rating in our member survey" },
];
