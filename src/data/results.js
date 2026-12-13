// Members who gave written permission for their photos to be shown. Each file
// is one picture: "before" on the left half, "after" on the right.

export const RESULTS = [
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
