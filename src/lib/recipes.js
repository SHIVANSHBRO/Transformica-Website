// Finding a recipe: filters, sorting, scaling and timers, without any of the page.
// The filters also live in the address (/recipes?meal=breakfast&for=pcos), so a
// filtered list can be shared or linked from an ad.
import { EATS, GOOD_FOR, MADE_WITH, MEALS, TIME_MAX, TIME_STEP } from "../data/recipeFilters.js";

export const NO_FILTERS = { q: "", meal: "", eats: "", good: "", made: "", time: "" };
export const SORTS = [
  { id: "", label: "Time" },
  { id: "protein", label: "Most protein" },
  { id: "light", label: "Fewest calories" },
  { id: "name", label: "A to Z" },
];
const KEYS = { q: "q", meal: "meal", eats: "diet", good: "for", made: "with", time: "time", sort: "sort" };
const TIMES = Array.from({ length: TIME_MAX / TIME_STEP - 1 }, (_, i) => ({ id: String((i + 1) * TIME_STEP) }));
const ALLOWED = { meal: MEALS, eats: EATS, good: GOOD_FOR, made: MADE_WITH, time: TIMES, sort: SORTS };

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
// the same food under its other names, both ways
const ALSO = [
  ["egg", "anda"], ["chicken", "murgh murga"], ["fish", "machli macchi"], ["prawn", "shrimp jhinga"], ["spinach", "palak"], ["curd", "dahi yogurt"], ["milk", "doodh"],
  ["chana", "chole chickpea"], ["potato", "aloo"], ["onion", "pyaz"], ["peas", "matar"], ["mince", "keema kheema"], ["keema", "mince"], ["peanut", "moongphali"], ["fenugreek", "methi"],
  ["toast", "bread"], ["pav", "bread"], ["chaas", "buttermilk"], ["sattu", "drink"], ["mutton", "goat lamb"], ["lauki", "bottle gourd doodhi"], ["capsicum", "shimla mirch pepper"],
];
const text = new WeakMap();
const words = (r) => {
  if (!text.has(r)) {
    let own = plain([r.title, r.summary, r.region ?? "", ...(r.uses ?? []), ...r.meals].join(" "));
    // "Pan-fried basa" is a fish, though it doesn't say so
    own += r.made !== "fish" ? ` ${r.made}` : /prawn/.test(own) ? "" : " fish";
    text.set(r, `${own} ${ALSO.filter(([a]) => own.includes(a)).map(([, b]) => b).join(" ")}`);
  }
  return text.get(r);
};
export const eats = (r, id) => {
  const e = EATS.find((x) => x.id === id);
  return !e || (e.jain ? !!r.jain : e.diets.includes(r.diet));
};

export function matches(r, f) {
  if (f.meal && !r.meals.includes(f.meal)) return false;
  if (f.eats && !eats(r, f.eats)) return false;
  if (f.good && !r.goodFor.includes(f.good)) return false;
  if (f.made && r.made !== f.made) return false;
  if (f.time && r.minutes > Number(f.time)) return false;
  const q = plain(f.q ?? "").split(/\s+/).filter(Boolean);
  return q.every((w) => words(r).includes(w));
}
const BY = {
  "": (a, b) => a.minutes - b.minutes || b.per.protein - a.per.protein,
  protein: (a, b) => b.per.protein - a.per.protein,
  light: (a, b) => a.per.kcal - b.per.kcal,
  name: (a, b) => a.title.localeCompare(b.title),
};
export const find = (all, f) => all.filter((r) => matches(r, f)).sort(BY[f.sort ?? ""]);
/** How many recipes each choice would leave, with the other filters as they are. */
export const countFor = (all, f, key, id) => all.filter((r) => matches(r, { ...f, [key]: id })).length;

/** Up to `n` recipes that go with this one: the same meal and diet, made with something else. */
export function similar(all, r, n = 6) {
  const same = r.diet === "nonveg" ? ["nonveg", "egg"] : r.diet === "egg" ? ["egg", "veg", "vegan"] : ["veg", "vegan"];
  const near = (x) => x.goodFor.filter((g) => r.goodFor.includes(g)).length + x.meals.filter((m) => r.meals.includes(m)).length * 3 - Math.abs(x.minutes - r.minutes) / 12;
  return spread(all.filter((x) => x.slug !== r.slug && same.includes(x.diet)).map((x) => [near(x), x]).sort((a, b) => b[0] - a[0] || a[1].title.localeCompare(b[1].title)).map((o) => o[1]), n);
}
/** The first `n` of a list, going round the main ingredients so they aren't all one thing. */
export function spread(list, n) {
  const out = [];
  let left = [...list];
  while (out.length < n && left.length) {
    const seen = new Set();
    const rest = [];
    for (const x of left) {
      if (out.length < n && !seen.has(x.made)) {
        seen.add(x.made);
        out.push(x);
      } else rest.push(x);
    }
    left = rest;
  }
  return out;
}

export const photoOf = (r, big) => r.photo ?? `/recipes/art/${r.art}${big ? "-big" : ""}.webp`;
/** "Breakfast, snack or dinner" */
export const mealWords = (r) => {
  const w = r.meals.map((m, i) => (i ? NAME[m].toLowerCase() : NAME[m]));
  return w.length < 2 ? w[0] : `${w.slice(0, -1).join(", ")} or ${w.at(-1)}`;
};
const NAME = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack", drink: "Drink" };
/** How many eggs hold as much protein (one large egg is about 6.5 g). */
export const inEggs = (grams) => Math.max(1, Math.round((grams / 6.5) * 2) / 2);

/* ─── amounts for more or fewer people ──────────────────────────────────── */
const PARTS = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const NICE = [[0, ""], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"], [1, ""]];
const AMOUNT = /^((?:about )?)(\d+(?:\.\d+)?)?(?:\s*([¼½¾⅓⅔]))?(?:\s*(?:-|–|to)\s*(\d+)?(?:\s*([¼½¾⅓⅔]))?)?/;

function nice(n, unit) {
  if (/^\s*(g|ml)\b/.test(unit)) return String(n >= 20 ? Math.round(n / 5) * 5 : Math.max(1, Math.round(n)));
  if (/^\s*kg\b/.test(unit)) return String(Math.round(n * 100) / 100);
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
  if (!m || (!m[2] && !m[3])) return amount;
  const n = (Number(m[2] ?? 0) + (PARTS[m[3]] ?? 0)) * by;
  const n2 = (Number(m[4] ?? 0) + (PARTS[m[5]] ?? 0)) * by;
  const rest = amount.slice(m[0].length).replace(/^(\s*(?:cup|sprig))s?\b/, `$1${Math.max(n, n2) > 1.01 ? "s" : ""}`);
  return `${m[1]}${nice(n, rest)}${n2 ? ` to ${nice(n2, rest)}` : ""}${rest}`;
}
const ONE = ["onion", "tomato", "chilli", "capsicum", "egg", "lemon", "lime", "banana", "clove", "cucumber", "beetroot", "scoop", "fillet", "tin", "pav", "date", "ball", "stick", "leaf", "slice", "carrot", "almond", "peppercorn"];
const many = (w) => (w === "leaf" ? "leaves" : w === "pav" ? "pav" : /(?:o|chilli)$/.test(w) && w !== "scoop" ? `${w}es` : `${w}s`);
const WHOLE = /^(?:\w+ )?(?:leaves|cubes|mushrooms|peppercorns|almonds|cashews|cloves)\b/;
/** One line of the list for a different number of people: the amount, the weight in brackets, and "1 onion" or "2 onions". */
export function portion(item, by) {
  if (by === 1) return item;
  let amount = scale(item.amount, by);
  // nobody counts out 7½ curry leaves
  if (WHOLE.test(item.text) && /^\d+(?: to \d+)?$/.test(item.amount ?? "")) amount = [...new Set(item.amount.split(" to ").map((n) => Math.max(1, Math.round(n * by))))].join(" to ");
  let t = item.text.replace(/(\d+(?:\.\d+)?)(\s?(?:g|kg|ml)\b)/g, (_, n, u) => nice(n * by, u) + u).replace(/\((about |scant )?([\d½¼¾⅓⅔ ]+?) (cups?|tbsp|tsp|medium|heads?)( [^)]*)?\)/g, (_, a = "", n, u, z = "") => `(${a}${scale(`${n} ${u}`, by)}${z})`);
  // "1" or "2" of something, with no unit
  const bare = item.amount?.match(/^[\d½¼¾⅓⅔ ]+(?:to \d+)?$/);
  if (bare) {
    const n = Math.max(...(amount.match(/\d+(?:\.\d+)?|[¼½¾⅓⅔]/g) ?? ["1"]).map((x) => PARTS[x] ?? Number(x)));
    const more = n > 1 || /\d\s*[¼½¾⅓⅔]/.test(amount);
    const cut = t.search(/[,(]/);
    let [head, tail] = cut < 0 ? [t, ""] : [t.slice(0, cut), t.slice(cut)];
    for (const w of ONE) {
      const re = new RegExp(`\\b(?:${many(w)}|${w})\\b`);
      if (re.test(head)) {
        head = head.replace(re, more ? many(w) : w);
        break;
      }
    }
    t = head + tail;
  }
  return { ...item, amount, text: t };
}

/* ─── timers ─────────────────────────────────────────────────────────────── */
const SPAN = /(\d+)(?: to (\d+))?( more)? minutes?(?! ago)/g;
/** Splits a step into words and times: ["Cook ", { say: "8 to 10 minutes", from: 8, to: 10 }, ", stirring."] */
export function timed(step) {
  const out = [];
  let at = 0;
  for (const m of step.matchAll(SPAN)) {
    if (m.index > at) out.push(step.slice(at, m.index));
    out.push({ say: m[0], from: Number(m[1]), to: Number(m[2] ?? m[1]) });
    at = m.index + m[0].length;
  }
  if (at < step.length) out.push(step.slice(at));
  return out;
}
