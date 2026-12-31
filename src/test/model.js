// The 2-minute fitness check: questions, scoring, plan recommendation, the
// calorie/BMI estimate and the WhatsApp hand-off. Decisions from the redesign
// questionnaire (section F, 2026-12-13): about 10 steps, age/height/weight on
// dials with BMI and a calorie estimate in the result, gender, diet type,
// optional health conditions (never stored), a support question that maps
// onto Lite / Pro / Pro Max. A name and WhatsApp number close it (compulsory
// since 2026-12-27).

import { PLANS, PRO_CARE, inFull } from "../data/plans.js";
import { contactOk, emptyContact, fullNumber } from "./contact.js";

/* ─── steps ───────────────────────────────────────────────────────────── */
// kind: "flip" | "body" | "choice" | "sleep" | "stress" | "multi" | "support" | "contact"
// ring: which progress ring the step fills (move | eat | recover)
export const STEPS = [
  {
    id: "goal",
    kind: "flip",
    ring: "move",
    q: "What do you want most right now?",
    aasha: "Let's start with what matters most to you.",
    options: [
      { label: "Lose fat", note: "Lighter, and keep it off" },
      { label: "Build muscle", note: "Stronger and more defined" },
      { label: "Get fitter", note: "More stamina, less puffing" },
      { label: "Feel healthier", note: "Energy, sleep, better reports" },
    ],
  },
  {
    id: "body",
    kind: "body",
    ring: "eat",
    q: "A little about you",
    aasha: "This lets me estimate your daily calories. Only you and your coach see it.",
  },
  {
    id: "exercise",
    kind: "choice",
    ring: "move",
    q: "How often do you exercise now?",
    aasha: "No judgement. Every plan starts from where you are.",
    options: ["Not at all", "1–2 times a week", "3–4 times a week", "5 or more times a week"],
    pts: [0, 1, 2, 3],
  },
  {
    id: "time",
    kind: "choice",
    ring: "move",
    q: "How much time can you give a workout?",
    aasha: "Even 20 minutes is enough to make real progress.",
    options: ["Under 30 minutes", "30–45 minutes", "45–60 minutes", "Over an hour"],
    pts: [0, 1, 2, 3],
  },
  {
    id: "equipment",
    kind: "choice",
    ring: "move",
    q: "What can you train with?",
    aasha: "No gym? No problem. Plenty of members train at home.",
    options: ["Nothing yet", "A mat or a few dumbbells", "A home gym", "A full gym"],
    pts: [0, 1, 2, 3],
  },
  {
    id: "dietQuality",
    kind: "choice",
    ring: "eat",
    q: "How would you describe how you eat?",
    aasha: "Be honest. Small swaps beat big diets.",
    options: ["Lots of outside or fried food", "Some outside food, some home food", "Mostly home-cooked", "Planned and balanced"],
    pts: [0, 1, 2, 3],
  },
  {
    id: "dietType",
    kind: "choice",
    ring: "eat",
    q: "What do you eat?",
    aasha: "Your plan will use the food you already eat.",
    options: ["Vegetarian", "Eggetarian", "Non-vegetarian", "Vegan", "Jain"],
    pts: null,
  },
  {
    id: "sleep",
    kind: "sleep",
    ring: "recover",
    q: "How long do you sleep on a normal night?",
    aasha: "Drag round the dial to your usual night.",
  },
  {
    id: "stress",
    kind: "stress",
    ring: "recover",
    q: "How stressed do you feel most days?",
    aasha: "Squeeze the ball as hard as your stress feels.",
    options: ["Low", "Moderate", "High", "Very high"],
    pts: [3, 2, 1, 0],
  },
  {
    id: "health",
    kind: "multi",
    ring: "recover",
    optional: true,
    q: "Anything your coach should plan around?",
    aasha: "Optional. This only reaches your coach if you send it.",
    options: ["PCOS or PCOD", "Thyroid", "Diabetes", "After pregnancy", "An injury or pain"],
  },
  {
    id: "support",
    kind: "support",
    ring: "recover",
    q: "How much help would you like?",
    aasha: "Nearly there. How much should your coach be there for you?",
    options: [
      { label: "A plan, then I'll do it on my own", note: "Coach-made plan and the app" },
      { label: "A coach checking in every week", note: "Weekly check-ins on WhatsApp" },
      { label: "A coach I can message any time", note: "24×7 WhatsApp support" },
    ],
  },
  {
    id: "contact",
    kind: "contact",
    q: "Your first numbers are in.",
    aasha: "Tell me where your coach can reach you, and the rest opens right away.",
  },
];

/** Under-18s see their result without leaving any details. */
export const stepsFor = (a) => (a.body.age < 18 ? STEPS.filter((s) => s.kind !== "contact") : STEPS);

// same order as the 3D rings (and the app's Meal, Water, Move)
export const RINGS = [
  { id: "eat", label: "Eat", color: "#17C98F" },
  { id: "recover", label: "Recover", color: "#4D8DF8" },
  { id: "move", label: "Move", color: "#F0A84B" },
];

export const GENDERS = ["Woman", "Man", "Prefer not to say"];
export const BODY_DEFAULTS = { gender: null, age: 30, height: 165, weight: 70 };
export const BODY_RANGES = {
  age: { min: 16, max: 75, step: 1, unit: "years" },
  height: { min: 135, max: 205, step: 1, unit: "cm" },
  weight: { min: 35, max: 160, step: 0.5, unit: "kg" },
};
export const SLEEP_RANGE = { min: 3, max: 11, step: 0.5, start: 7 };

export const emptyAnswers = () => ({
  goal: null,
  body: { ...BODY_DEFAULTS },
  exercise: null,
  time: null,
  equipment: null,
  dietQuality: null,
  dietType: null,
  sleep: SLEEP_RANGE.start,
  stress: null,
  health: [],
  support: null,
  contact: { ...emptyContact },
});

export function isAnswered(step, a) {
  switch (step.kind) {
    case "body":
      return a.body.gender != null;
    case "sleep":
      return a.sleep != null;
    case "multi":
      return true;
    case "contact":
      return contactOk(a.contact);
    default:
      return a[step.id] != null;
  }
}

/* ─── scoring ─────────────────────────────────────────────────────────── */
const sleepPoints = (h) => (h < 5 ? 0 : h < 6.5 ? 1 : h <= 8.5 ? 3 : 2);
const pts = (id, i) => STEPS.find((s) => s.id === id).pts[i];

export function score(a) {
  const exercise = pts("exercise", a.exercise);
  const time = pts("time", a.time);
  const equipment = pts("equipment", a.equipment);
  const diet = pts("dietQuality", a.dietQuality);
  const sleep = sleepPoints(a.sleep);
  const stress = pts("stress", a.stress);
  const total = exercise + time + equipment + diet + sleep + stress; // out of 18
  const level = total <= 7 ? "Beginner" : total <= 13 ? "Intermediate" : "Advanced";
  const rings = {
    move: (exercise + time + equipment) / 9,
    eat: diet / 3,
    recover: (sleep + stress) / 6,
  };
  // the weakest area becomes the one finding in the headline
  const areas = [
    { id: "sleep", v: sleep / 3 },
    { id: "stress", v: stress / 3 },
    { id: "food", v: diet / 3 },
    { id: "movement", v: (exercise + time) / 6 },
  ].sort((x, y) => x.v - y.v);
  // two out of three or better everywhere: nothing to single out
  const weakest = areas[0].v >= 2 / 3 - 1e-9 ? null : areas[0].id;
  const profile = [exercise / 3, time / 3, equipment / 3, diet / 3, sleep / 3, stress / 3];
  return { total, level, rings, weakest, profile };
}

export const PROFILE_AXES = ["Exercise", "Time", "Equipment", "Food", "Sleep", "Stress"];

export const FINDINGS = {
  sleep: {
    title: "Sleep is your weak spot.",
    tip: "Short nights make cravings stronger and progress slower for most people. Your coach will plan around it, not ignore it.",
  },
  stress: {
    title: "Stress is your weak spot.",
    tip: "High stress makes it hard to stay consistent. The right plan is one you can still follow on a bad week.",
  },
  food: {
    title: "Food is your weak spot.",
    tip: "Small swaps in the meals you already eat make the biggest difference. No imported diet food needed.",
  },
  movement: {
    title: "Movement is your weak spot.",
    tip: "Three short sessions a week is a great start. Your coach builds up from there.",
  },
  none: {
    title: "No weak spot stands out.",
    tip: "You've got a strong base. From here, it's about steady progression and not plateauing.",
  },
};

/* ─── plan recommendation (55B: support, goal and health) ─────────────── */
const CONDITIONS = ["PCOS or PCOD", "Thyroid", "Diabetes"];

export function recommend(a) {
  const byId = (id) => PLANS.find((p) => p.id === id);
  let id = ["lite", "pro", "pro-max"][a.support ?? 1];
  let why = [
    "You'd like a plan you can follow on your own, and Lite gives you exactly that.",
    "Weekly check-ins with your coach are what Pro is built around.",
    "Pro Max gives you a coach to message any time, day or night.",
  ][a.support ?? 1];
  const condition = a.health.find((h) => CONDITIONS.includes(h));
  if (id !== "pro-max" && condition) {
    const named = condition === "PCOS or PCOD" ? condition : condition.toLowerCase();
    return { plan: PRO_CARE, why: `You mentioned ${named}. Pro Care is Pro planned around it: your medicines, your blood report and a check-in with your coach every week.` };
  }
  if (id === "lite" && a.health.includes("After pregnancy")) {
    id = "pro";
    why = "Because you mentioned recovering after pregnancy, we'd suggest Pro: a coach plans around your recovery and checks in every week.";
  }
  return { plan: byId(id), why };
}

/* ─── calories and BMI (a rough guide; the coach sets the real target) ── */
const ACTIVITY = [1.2, 1.375, 1.55, 1.725];

export function estimates(a) {
  const { gender, age, height, weight } = a.body;
  const bmi = weight / (height / 100) ** 2;
  const base = 10 * weight + 6.25 * height - 5 * age;
  const bmr = gender === 0 ? base - 161 : gender === 1 ? base + 5 : base - 78; // Mifflin–St Jeor
  const tdee = bmr * ACTIVITY[a.exercise ?? 0];
  const floor = gender === 1 ? 1500 : 1200;
  const goal = a.goal ?? 3;
  const lose = goal === 0 && bmi >= 18.5; // nobody already underweight is told to eat less
  const target = lose ? Math.min(tdee, Math.max(floor, tdee - 400)) : goal === 1 ? tdee + 250 : tdee;
  // BMI bands used in India (Asian cut-offs)
  const band = bmi < 18.5 ? "below the healthy range" : bmi < 23 ? "in the healthy range" : bmi < 25 ? "a little above the healthy range" : "above the healthy range";
  const aim = lose ? "to lose fat" : goal === 1 ? "to build muscle" : "to stay where you are";
  return { bmi: Math.round(bmi * 10) / 10, band, kcal: Math.round(target / 50) * 50, aim };
}

/* ─── hand-offs ───────────────────────────────────────────────────────── */
const opt = (id, i) => {
  const o = STEPS.find((s) => s.id === id).options[i];
  return typeof o === "string" ? o : o?.label;
};
const hours = (h) => `${Number.isInteger(h) ? h : h.toFixed(1)} hours`;

export function whatsappMessage(a, result) {
  const { level } = result.score;
  const e = result.estimates;
  const name = a.body.age >= 18 && a.contact.name.trim();
  const lines = [
    `Hi Transformica! ${name ? `I'm ${name}. ` : ""}I just took the 2-minute fitness check.`,
    "",
    `Level: ${level}. ${FINDINGS[result.score.weakest ?? "none"].title}`,
    `Suggested plan: ${result.rec.plan.fullName} (${inFull(result.rec.plan)})`,
    "",
    `Goal: ${opt("goal", a.goal)}`,
    `About me: ${GENDERS[a.body.gender]}, ${a.body.age} years, ${a.body.height} cm, ${a.body.weight} kg (BMI ${e.bmi})`,
    `Exercise: ${opt("exercise", a.exercise)}, ${opt("time", a.time).toLowerCase()} a session`,
    `Training with: ${opt("equipment", a.equipment)}`,
    `Food: ${opt("dietQuality", a.dietQuality)}, ${opt("dietType", a.dietType).toLowerCase()}`,
    `Sleep: ${hours(a.sleep)} · Stress: ${opt("stress", a.stress).toLowerCase()}`,
  ];
  if (a.health.length) lines.push(`Please plan around: ${a.health.join(", ")}`);
  lines.push(`Support I'd like: ${opt("support", a.support)}`, "", "Can you help me get started?");
  return lines.join("\n");
}

/** What's stored: the contact details and answers, never the health conditions. */
export function leadRow(a, result) {
  return {
    name: a.contact.name.trim(),
    phone: fullNumber(a.contact),
    goal: opt("goal", a.goal),
    gender: GENDERS[a.body.gender],
    age: a.body.age,
    height_cm: a.body.height,
    weight_kg: a.body.weight,
    exercise: opt("exercise", a.exercise),
    workout_time: opt("time", a.time),
    equipment: opt("equipment", a.equipment),
    diet_quality: opt("dietQuality", a.dietQuality),
    diet_type: opt("dietType", a.dietType),
    sleep_hours: a.sleep,
    stress: opt("stress", a.stress),
    support: opt("support", a.support),
    score: result.score.total,
    level: result.score.level,
    weakest: result.score.weakest,
    recommended_plan: result.rec.plan.id,
    bmi: result.estimates.bmi,
    kcal_estimate: result.estimates.kcal,
  };
}
