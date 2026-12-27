// Finding a recipe: filters, sorting and scaling, without any of the page.
// The filters also live in the address (/recipes?meal=breakfast&for=pcos), so a
// filtered list can be shared or linked from an ad.
import { DIETS, GOOD_FOR, MEALS, SUITS, TIMES } from "../data/recipeFilters.js";

export const NO_FILTERS = { q: "", meal: "", diet: "", good: "", time: "" };
export const SORTS = [
  { id: "", label: "A to Z" },
  { id: "protein", label: "Most protein" },
  { id: "quick", label: "Quickest" },
  { id: "light", label: "Fewest calories" },
];
const KEYS = { q: "q", meal: "meal", diet: "diet", good: "for", time: "time", sort: "sort" };
const ALLOWED = { meal: MEALS, diet: DIETS, good: GOOD_FOR, time: TIMES, sort: SORTS };

export function filtersFrom(search) {
  const p = new URLSearchParams(search);
  const out = { ...NO_FILTERS, sort: "" };
  for (const [k, name] of Object.entries(KEYS)) {
    const v = (p.get(name) ?? "").slice(0, 60);
    out[k] = !ALLOWED[k] || ALLOWED[k].some((o) => o.id === v) ? v : "";
  }
  return out;
}
export function filtersTo(f) {
  const p = new URLSearchParams();
  for (const [k, name] of Object.entries(KEYS)) if (f[k]?.trim()) p.set(name, f[k].trim());
  const s = p.toString();
  return s ? `?${s}` : "";
}

const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const text = new WeakMap();
const words = (r) => {
  if (!text.has(r)) text.set(r, plain([r.title, r.summary, r.region ?? "", ...(r.uses ?? [])].join(" ")));
  return text.get(r);
};

export function matches(r, f) {
  if (f.meal && !r.meals.includes(f.meal)) return false;
  if (f.diet && !SUITS[f.diet].includes(r.diet)) return false;
  if (f.good && !r.goodFor.includes(f.good)) return false;
  if (f.time && r.minutes > TIMES.find((t) => t.id === f.time).max) return false;
  const q = plain(f.q ?? "").split(/\s+/).filter(Boolean);
  return q.every((w) => words(r).includes(w));
}
const BY = {
  protein: (a, b) => b.per.protein - a.per.protein,
  quick: (a, b) => a.minutes - b.minutes,
  light: (a, b) => a.per.kcal - b.per.kcal,
};
export function find(all, f) {
  const list = all.filter((r) => matches(r, f));
  return BY[f.sort] ? [...list].sort(BY[f.sort]) : list;
}
/** How many recipes each choice would leave, with the other filters as they are. */
export const countFor = (all, f, key, id) => all.filter((r) => matches(r, { ...f, [key]: id })).length;

/** Up to `n` recipes like this one: same goals and meals first. */
export function similar(all, r, n = 3) {
  const near = (x) => x.goodFor.filter((g) => r.goodFor.includes(g)).length * 2 + x.meals.filter((m) => r.meals.includes(m)).length * 3 + (SUITS[r.diet].includes(x.diet) ? 1 : -4);
  return all
    .filter((x) => x.slug !== r.slug)
    .map((x) => ({ x, s: near(x) }))
    .sort((a, b) => b.s - a.s || a.x.title.localeCompare(b.x.title))
    .slice(0, n)
    .map((o) => o.x);
}

/* ─── amounts for more or fewer people ──────────────────────────────────── */
const PARTS = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const NICE = [[0, ""], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"], [1, ""]];
const AMOUNT = /^(\d+(?:\.\d+)?)?(?:\s*([¼½¾⅓⅔]))?(?:\s*(?:-|–|to)\s*(\d+))?/;

function nice(n, unit) {
  if (/^\s*(g|ml)\b/.test(unit)) return String(n >= 20 ? Math.round(n / 5) * 5 : Math.max(1, Math.round(n)));
  if (n >= 10) return String(Math.round(n));
  const whole = Math.floor(n + 1e-9);
  const [at, mark] = NICE.reduce((best, x) => (Math.abs(x[0] - (n - whole)) < Math.abs(best[0] - (n - whole)) ? x : best));
  const full = at === 1 ? whole + 1 : whole;
  return `${full || (mark ? "" : "¼")}${mark}`;
}
/** "1½ cups" for 2 people becomes "3 cups" for 4. Words such as "a pinch" stay. */
export function scale(amount, by) {
  if (by === 1 || !amount) return amount;
  const m = amount.match(AMOUNT);
  if (!m || (!m[1] && !m[2])) return amount;
  const n = (Number(m[1] ?? 0) + (PARTS[m[2]] ?? 0)) * by;
  const rest = amount.slice(m[0].length).replace(/^(\s*(?:teaspoon|tablespoon|cup|katori|slice|piece|clove))s?\b/, `$1${n > 1.01 ? "s" : ""}`);
  return `${nice(n, rest)}${m[3] ? ` to ${nice(m[3] * by, rest)}` : ""}${rest}`;
}
