// The cycle tracker, as the app has it (D:\TRansformica App: lib/cycle.ts and
// lib/cycleContent.ts). The phases, hormone curves, "how you may feel" levels
// and the plan tuning are the app's own; only the wording is shortened for
// the page. Shown on an example 28-day cycle with a 5-day period: the app
// uses each woman's own cycle and period length.
//
// Evidence, for whoever edits this: phase effects on strength are small and
// vary between women (McNulty et al. 2020, Sports Medicine, 78 studies;
// Colenso-Semple et al. 2023, Frontiers, umbrella review). So the page treats
// the phase as a starting point and how she feels on the day as the final
// word, as the app does. Predictions are not contraception.

export const CYCLE = { length: 28, period: 5 };

// Ovulation lands about 14 days before the next period (the luteal phase is ~14 days).
const OV = Math.max(CYCLE.period + 3, CYCLE.length - 14);

export const PHASES = [
  {
    key: "menstrual",
    label: "Period",
    long: "Menstrual phase",
    season: "Inner winter",
    start: 1,
    end: CYCLE.period,
    color: "#D14D66",
    glow: "#FF7A93",
    sky: ["#2B0E2C", "#461536", "#1B0A22"],
    mood: "Slow down, stay warm, go gentle on yourself.",
    push: { weights: 0.85, rest: 20, headline: "Lighter loads, more rest and mobility" },
    move: "Walks, yoga and lighter lifts feel best for most women. Feel strong? Lift: there's no rule against training on your period.",
  },
  {
    key: "follicular",
    label: "Follicular",
    long: "Follicular phase",
    season: "Inner spring",
    start: CYCLE.period + 1,
    end: OV - 2,
    color: "#17C98F",
    glow: "#3FE0AA",
    sky: ["#082B2A", "#0E4236", "#081C24"],
    mood: "Energy is waking up. Plant something new.",
    push: { weights: 1, rest: 0, headline: "Prime time: chase strength PRs" },
    move: "Your best window for heavy lifting, HIIT and new workouts. You recover faster now, so add a rep or a little weight.",
  },
  {
    key: "ovulation",
    label: "Ovulation",
    long: "Ovulation",
    season: "Inner summer",
    start: OV - 1,
    end: OV + 1,
    color: "#F0A84B",
    glow: "#FFC061",
    sky: ["#3A1230", "#5E2130", "#2A0F24"],
    mood: "You're glowing. Go big, be seen.",
    push: { weights: 1, rest: 0, headline: "Peak power: go heavy, warm up well" },
    move: "Peak power for PRs, sprints and your heaviest sets. Warm up thoroughly: ligaments can be a little laxer now.",
  },
  {
    key: "luteal",
    label: "Luteal",
    long: "Luteal phase",
    season: "Inner autumn",
    start: OV + 2,
    end: CYCLE.length,
    color: "#7C5CE0",
    glow: "#B69BFF",
    sky: ["#1F1238", "#301A4B", "#150C26"],
    mood: "Harvest mode: finish things, nest, nourish.",
    push: { weights: 0.9, rest: 15, headline: "Moderate load, extra recovery and protein" },
    move: "Steady strength work and moderate cardio. If sessions feel harder, that's physiology: breathing rate and body temperature are up.",
  },
];

export const phaseOf = (day) => PHASES.find((p) => day >= p.start && day <= p.end) ?? PHASES[PHASES.length - 1];

// How you may feel, 1–5, per phase (the app's vibeFor).
export const FEELINGS = [
  { key: "energy", label: "Energy", levels: { menstrual: 2, follicular: 4, ovulation: 5, luteal: 3 } },
  { key: "mood", label: "Mood", levels: { menstrual: 2, follicular: 4, ovulation: 5, luteal: 3 } },
  { key: "focus", label: "Focus", levels: { menstrual: 3, follicular: 5, ovulation: 4, luteal: 4 } },
  { key: "cravings", label: "Cravings", levels: { menstrual: 3, follicular: 2, ovulation: 1, luteal: 5 } },
];

// Textbook-shaped hormone curves (0..1), placed around this cycle's ovulation day.
export const HORMONES = [
  { key: "oestrogen", label: "Oestrogen", color: "#FF6B9A" },
  { key: "progesterone", label: "Progesterone", color: "#9A80FF" },
  { key: "lh", label: "LH", color: "#FFB347" },
];

const g = (x, mu, sd) => Math.exp(-((x - mu) ** 2) / (2 * sd * sd));
// The app switches some terms on at ovulation; here the switch is eased over a
// day so the drawn curves have no step in them. Same values either side.
const after = (day, lo) => lo + (1 - lo) / (1 + Math.exp(-(day - OV + 0.25) * 4));

export function hormoneLevel(key, day) {
  const L = CYCLE.length;
  switch (key) {
    case "oestrogen":
      return 0.12 + 0.82 * g(day, OV - 1, 2.6) + 0.4 * g(day, OV + 7, 3.4) * after(day, 0.6);
    case "progesterone":
      return 0.06 + 0.9 * g(day, Math.min(OV + 7, L - 3), 3) * after(day, 0.15);
    default:
      return 0.07 + 0.9 * g(day, OV - 0.5, 0.85);
  }
}

export function hormoneWord(key, day) {
  const now = hormoneLevel(key, day);
  const next = hormoneLevel(key, Math.min(CYCLE.length, day + 1));
  if (now > 0.78) return "peak";
  if (now < 0.2) return "low";
  if (next - now > 0.02) return "rising";
  if (now - next > 0.02) return "falling";
  return "high";
}

/** One plain line about what the hormones are doing on this day. */
export function hormoneStory(day) {
  if (day <= CYCLE.period) return "Oestrogen and progesterone are at their lowest. That drop is what started your period.";
  if (day < OV - 1) return "Oestrogen is rising, and energy, mood and recovery often rise with it.";
  if (day <= OV + 1) return "LH surges to release an egg, just after oestrogen peaks.";
  if (day <= Math.min(OV + 9, CYCLE.length - 4)) return "Progesterone takes over. Body temperature is up a little and you burn a bit more energy.";
  return "Both hormones fall ahead of your period: the dip behind PMS and cravings.";
}

/** Days until the next period and the next ovulation, from `day`. */
export function countdowns(day) {
  const L = CYCLE.length;
  const toPeriod = L - day + 1;
  const toOv = day <= OV ? OV - day : L - day + OV;
  return { toPeriod, toOv };
}
