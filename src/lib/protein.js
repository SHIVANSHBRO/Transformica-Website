// The sums behind the protein calculator, kept apart from the page so they can
// be checked on their own. Sources are listed on the page (ProteinCalculator.jsx).
import { PORTION, PORTIONS, fits } from "../data/portions.js";

/** g for each kg of body weight a day. */
export const RATES = {
  healthy: [0.83, 1.0], // ICMR-NIN 2020 allowance, with a little room
  lose: [1.2, 1.6], // muscle held best above 1.3 g while dieting, worst under 1 g
  build: [1.6, 2.0], // gains level off around 1.6 g
};
const OVER_65 = [1.0, 1.2]; // PROT-AGE study group

/** ICMR-NIN 2020: added on top of 0.83 g a kg. */
export const EXTRA = { "preg-1": 0, "preg-2": 9.5, "preg-3": 22, "feed-1": 16.9, "feed-2": 13.2 };

export const bmiOf = (weight, height) => weight / (height / 100) ** 2;

/** Fat needs less protein than muscle, so only half of the weight above a BMI
 *  of 23 counts. It keeps the target at about 1 g or more a kg on the scale. */
export function countedWeight(weight, height) {
  const top = 23 * (height / 100) ** 2;
  return weight > top ? top + (weight - top) / 2 : weight;
}

/** What to aim for in a day. `min` and `max` are whole grams; `max` is null
 *  when the number is a least, not a range. */
export function target({ weight, height, goal, now, senior }) {
  if (EXTRA[now] != null) return { min: Math.round(0.83 * weight + EXTRA[now]), max: null, rate: null, counted: weight };
  const counted = countedWeight(weight, height);
  const rate = goal === "healthy" && senior ? OVER_65 : RATES[goal];
  return { min: Math.round(rate[0] * counted), max: Math.round(rate[1] * counted), rate, counted };
}

/** What the body burns in a day (Mifflin-St Jeor), and what to eat for the goal.
 *  The fitness test uses the same sums. Nothing in pregnancy: nobody should cut then.
 *  Extra food to build only makes sense without much fat to spare. */
const ACTIVE = { sit: 1.2, some: 1.375, lots: 1.55 };
const BY_SEX = { woman: -161, man: 5, none: -78 };
const MILK = { "feed-1": 600, "feed-2": 520 }; // ICMR-NIN 2020
export const atRest = ({ weight, height, age, sex }) => 10 * weight + 6.25 * height - 5 * age + BY_SEX[sex];
export const leastFor = (sex) => (sex === "man" ? 1500 : 1200);
export function calories({ weight, height, age, sex, active, goal, now, cut = 400 }) {
  if (now.startsWith("preg")) return null;
  const burn = atRest({ weight, height, age, sex }) * ACTIVE[active] + (MILK[now] ?? 0);
  let aim = burn;
  if (now === "no" && goal === "build" && bmiOf(weight, height) < 27.5) aim = burn + 250;
  if (now === "no" && goal === "lose" && bmiOf(weight, height) >= 18.5) aim = Math.min(burn, Math.max(leastFor(sex), burn - cut));
  const round = (n) => Math.round(n / 50) * 50;
  return { burn: round(burn), aim: round(aim) };
}

/** Body weight at the end of each week when eating `aim`. A lighter body burns
 *  less, so it slows down by itself. */
export function weeks(s, aim, n = 12) {
  const out = [s.weight];
  for (let i = 0; i < n; i++) {
    const weight = out.at(-1);
    out.push(weight - ((atRest({ ...s, weight }) * ACTIVE[s.active] - aim) * 7) / 7700);
  }
  return out;
}

/** How a day's protein is best shared between meals. */
export const SHARE = { breakfast: 0.25, lunch: 0.3, snacks: 0.15, dinner: 0.3 };

export const MEALS = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "snacks", label: "Snacks" },
  { id: "dinner", label: "Dinner" },
];
export const emptyDay = () => ({ breakfast: {}, lunch: {}, snacks: {}, dinner: {} });

export function sum(items) {
  let protein = 0;
  let kcal = 0;
  for (const [id, n] of Object.entries(items)) {
    protein += PORTION[id].protein * n;
    kcal += PORTION[id].kcal * n;
  }
  return { protein, kcal };
}
export function total(day) {
  const each = MEALS.map((m) => sum(day[m.id]));
  return { protein: each.reduce((a, b) => a + b.protein, 0), kcal: each.reduce((a, b) => a + b.kcal, 0) };
}

/* An ordinary day, then what a coach would add first. */
const B = "breakfast", L = "lunch", S = "snacks", D = "dinner";
const VEG_ADDS = [[D, "paneer"], [S, "roasted-chana"], [L, "curd"], [B, "moong-chilla"], [D, "soya"], [S, "hung-curd"], [B, "milk"], [S, "whey"], [D, "moong-dal"], [L, "soya"], [D, "paneer"], [S, "whey"], [L, "paneer"], [S, "milk"], [B, "paneer"], [B, "moong-chilla"]];
const DAYS = {
  veg: { base: [[B, "moong-chilla", 1], [L, "roti", 2], [L, "dal", 1], [D, "roti", 2], [D, "dal", 1]], adds: VEG_ADDS },
  jain: { base: [[B, "moong-chilla", 1], [L, "roti", 2], [L, "dal", 1], [D, "roti", 2], [D, "dal", 1]], adds: VEG_ADDS },
  egg: {
    base: [[B, "egg", 2], [L, "roti", 2], [L, "dal", 1], [D, "roti", 2]],
    adds: [[D, "paneer"], [L, "curd"], [S, "roasted-chana"], [B, "egg"], [D, "dal"], [S, "milk"], [L, "soya"], [S, "hung-curd"], [S, "whey"], [D, "soya"], [D, "paneer"], [S, "whey"], [B, "moong-chilla"], [L, "paneer"], [B, "milk"], [L, "soya"]],
  },
  nonveg: {
    base: [[B, "egg", 1], [L, "roti", 2], [L, "dal", 1], [D, "roti", 2], [S, "milk", 1]],
    adds: [[D, "chicken-curry"], [B, "egg"], [L, "curd"], [S, "roasted-chana"], [L, "chicken-breast"], [S, "hung-curd"], [B, "egg"], [S, "whey"], [D, "dal"], [D, "chicken-breast"], [S, "whey"], [L, "chicken-breast"]],
  },
  vegan: {
    base: [[B, "moong-chilla", 1], [L, "roti", 2], [L, "dal", 1], [D, "roti", 2], [D, "dal", 1]],
    adds: [[D, "tofu"], [S, "roasted-chana"], [L, "soya"], [B, "moong-chilla"], [S, "soy-milk"], [S, "peanuts"], [D, "soya"], [L, "sprouts"], [L, "tofu"], [B, "soy-milk"], [D, "moong-dal"], [L, "soya"], [D, "tofu"], [B, "tofu"], [D, "soya"], [S, "soy-milk"], [L, "tofu"]],
  },
};

const FILL = [[L, "roti"], [D, "roti"], [B, "milk"], [L, "rice"], [S, "peanuts"], [B, "roti"], [D, "rice"], [L, "dal"], [B, "roti"], [S, "milk"], [D, "dal"], [L, "rice"], [D, "roti"], [S, "almonds"], [B, "peanuts"], [L, "roti"], [D, "rice"]];
/** Left out of every example day, for the sabzi, salad and fruit we don't count. */
export const GREENS = 250;

/** A day of ordinary food that reaches `min` grams. With `kcal`, it starts
 *  lighter and is filled up to leave room for vegetables. */
export function exampleDay(eats, min, kcal) {
  const day = emptyDay();
  const add = (meal, id, n = 1) => (day[meal][id] = (day[meal][id] ?? 0) + n);
  for (const [meal, id, n] of DAYS[eats].base) add(meal, id, kcal && id === "roti" ? 1 : n);
  for (const [meal, id] of DAYS[eats].adds) {
    if (total(day).protein >= min) break;
    add(meal, id);
  }
  for (const [meal, id] of kcal ? FILL : []) {
    if (total(day).kcal >= kcal - GREENS - 60) break;
    add(meal, id === "milk" && eats === "vegan" ? "soy-milk" : id);
  }
  return day;
}

const MANY = { glass: "glasses" };
/** "2 rotis", "1 katori dal", "50 g paneer": a food and how many, the way people say it. */
export function say(p, n) {
  // "Milk, cow's" is said "cow's milk"
  const name = p.name.toLowerCase().replace(/, unsweetened$/, "").replace(/^(.+), (.+)$/, "$2 $1");
  const grams = p.unit.match(/^(\d+) g\b/);
  if (grams) return `${n * grams[1]} g ${name}`;
  const pieces = p.unit.match(/^(\d+) pieces/);
  if (pieces) return `${n * pieces[1]} ${name}`;
  const unit = p.unit.match(/^1 (katori|glass|bowl|plate|slice|handful|scoop|tablespoon)/)?.[1] ?? (/^1 [\w-]+ piece/.test(p.unit) ? "piece" : null);
  if (unit) return `${n} ${n > 1 ? (MANY[unit] ?? `${unit}s`) : unit} ${name}`;
  return `${n} ${n > 1 ? name.replace(/(roti|egg|idli|dosa|paratha|chilla)$/, "$1s") : name}`;
}

/** For the foods that bring most of a day's protein: what else brings as much. */
export function swaps(eats, day, count = 4) {
  const all = {};
  for (const m of MEALS) for (const [id, n] of Object.entries(day[m.id])) all[id] = (all[id] ?? 0) + n;
  return Object.keys(all)
    .map((id) => PORTION[id])
    .filter((p) => p.protein >= 5)
    .sort((a, b) => b.protein * all[b.id] - a.protein * all[a.id])
    .slice(0, count)
    .map((p) => {
      const groups = new Set();
      const instead = PORTIONS.filter((q) => fits(q, eats) && q.id !== p.id && !q.quiet && q.protein >= 3)
        .map((q) => {
          const n = Math.min(3, Math.max(1, Math.round(p.protein / q.protein)));
          return { ...q, n, off: Math.abs(q.protein * n - p.protein) + (n - 1) * 1.2 + (all[q.id] ? 1.5 : 0) + (q.kcal * n > p.kcal * 1.6 ? 6 : 0) };
        })
        .filter((q) => Math.abs(q.protein * q.n - p.protein) <= Math.max(3, p.protein * 0.3))
        .sort((a, b) => a.off - b.off)
        .filter((q) => !groups.has(q.group) && groups.add(q.group))
        .slice(0, 2);
      return { food: p, instead };
    })
    .filter((x) => x.instead.length);
}

/** Ingredients for seven days like this one: [{ id, grams }]. Roasted chana is bought roasted. */
export function shopping(day, days = 7) {
  const g = {};
  for (const m of MEALS) for (const [id, n] of Object.entries(day[m.id])) for (const [food, grams] of id === "roasted-chana" ? [[id, 30]] : PORTION[id].mix) g[food] = (g[food] ?? 0) + grams * n * days;
  return Object.entries(g).map(([id, grams]) => ({ id, grams }));
}

/** Up to three foods that would close a gap, the best fit first. */
export function ideas(eats, gap, day) {
  const seen = new Set();
  const had = (p) => MEALS.reduce((n, m) => n + (day[m.id][p.id] ?? 0), 0);
  return PORTIONS.filter((p) => fits(p, eats) && p.protein >= 5.5 && (p.protein * 100) / p.kcal >= 5.5 && had(p) < 2)
    .map((p) => {
      const n = Math.min(2, Math.max(1, Math.round(gap / p.protein)));
      const got = p.protein * n;
      // close the gap, without going far past it or needing a lot of anything
      return { ...p, n, got, cost: Math.abs(gap - got) + (n - 1) * 3 + had(p) * 4 + (p.quiet && !(eats === "vegan" && p.is === "vegan") ? 22 : 0) };
    })
    .sort((a, b) => a.cost - b.cost)
    .filter((p) => !seen.has(p.group) && seen.add(p.group))
    .slice(0, 3);
}
