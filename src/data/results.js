// Six members who agreed to public use of their photos (confirmed by the owner,
// 2026-12-13). Each file is one picture: "before" on the left half, "after" on
// the right. The numbers below are only what is printed on the photos
// themselves; nothing is added. Member 5's photo carries no numbers.
import Photo1 from "../../1.webp";
import Photo2 from "../../2.webp";
import Photo3 from "../../3.webp";
import Photo4 from "../../4.webp";
import Photo5 from "../../5.webp";
import Photo6 from "../../6.webp";

export const RESULTS = [
  { id: "r1", src: Photo1, before: 78, after: 65, days: null, note: null, who: "a woman" },
  { id: "r2", src: Photo2, before: 74, after: 61, days: 90, note: "After pregnancy", who: "a woman" },
  { id: "r4", src: Photo4, before: 89.7, after: 77.5, days: 90, note: null, who: "a man" },
  { id: "r3", src: Photo3, before: 70, after: 57, days: 90, note: "After pregnancy", who: "a woman" },
  { id: "r6", src: Photo6, before: 72, after: 62, days: 90, note: null, who: "a woman" },
  { id: "r5", src: Photo5, before: null, after: null, days: null, note: null, who: "a man" },
];

const kg = (n) => `${Number.isInteger(n) ? n : n.toFixed(1)} kg`;

export function resultHeadline(r) {
  if (r.before == null) return "Before and after";
  return `${kg(r.before)} → ${kg(r.after)}`;
}

export function resultDetail(r) {
  if (r.before == null) return null;
  const lost = Math.round((r.before - r.after) * 10) / 10;
  return [`${kg(lost)} lost`, r.days && `${r.days} days`, r.note].filter(Boolean).join(" · ");
}

export function resultLabel(r) {
  if (r.before == null) return `Before and after photos of ${r.who} who is a Transformica member`;
  const days = r.days ? ` after ${r.days} days` : "";
  return `Before and after photos of ${r.who} who is a Transformica member: ${kg(r.before)} before, ${kg(r.after)}${days}`;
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
