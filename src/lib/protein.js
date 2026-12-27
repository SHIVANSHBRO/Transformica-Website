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

/** A day of ordinary food that reaches `min` grams. */
export function exampleDay(eats, min) {
  const day = emptyDay();
  const add = (meal, id, n = 1) => (day[meal][id] = (day[meal][id] ?? 0) + n);
  for (const [meal, id, n] of DAYS[eats].base) add(meal, id, n);
  for (const [meal, id] of DAYS[eats].adds) {
    if (total(day).protein >= min) break;
    add(meal, id);
  }
  return day;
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
