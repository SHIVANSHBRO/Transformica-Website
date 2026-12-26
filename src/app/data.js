// Content for the App page. Every feature named here exists in the app
// (D:\TRansformica App, v2.53). Numbers on the phone are examples, and the
// page says so; nothing here is a real member's data.

export const TARGETS = { kcal: 1800, water: 3, steps: 10000 };

// The phone starts mid-afternoon: breakfast logged, two litres of water.
export const START = { kcal: 640, water: 2, stepsFrom: 1312 };

export const FOOD_METHODS = [
  {
    id: "snap",
    label: "Snap a photo",
    body: "Point the camera at your plate. Each dish is recognised and its calories are filled in for you.",
    meal: "Lunch",
    // the same thali as the home page (data/thali.js)
    items: [
      ["Dal tadka", 150],
      ["Palak paneer", 240],
      ["Steamed rice, ½ katori", 95],
      ["Roti", 120],
      ["Hung curd raita", 90],
      ["Sprout salad", 45],
    ],
  },
  {
    id: "barcode",
    label: "Scan a barcode",
    body: "Packaged food? Scan it. If the pack isn't known yet, the app reads the nutrition label for you instead.",
    meal: "Snack",
    items: [["Protein bar, 1 bar (60 g)", 210]],
  },
  {
    id: "search",
    label: "Search",
    body: "Roti, dal, biryani: Indian foods with Indian servings already set, so you pick “1 katori”, not grams.",
    meal: "Dinner",
    items: [["Roti, 1 medium", 120]],
    results: [
      ["Roti, 1 medium", "120 kcal"],
      ["Tandoori roti, 1", "150 kcal"],
      ["Missi roti, 1", "160 kcal"],
      ["Rumali roti, 1", "110 kcal"],
    ],
  },
  {
    id: "type",
    label: "Type or say it",
    body: "Write it the way you'd say it, in English, Hindi or Hinglish, or tap your keyboard's mic and speak.",
    meal: "Dinner",
    typed: "2 roti, dal aur ek katori dahi",
    items: [
      ["Roti × 2", 240],
      ["Dal, 1 katori", 160],
      ["Curd, 1 katori", 100],
    ],
  },
  {
    id: "yesterday",
    label: "Same as yesterday",
    body: "Eat the same breakfast most days? Copy yesterday's meal across in one tap.",
    meal: "Breakfast",
    items: [["Paneer besan chilla", 408]],
  },
];

export const mealKcal = (method) => method.items.reduce((t, [, k]) => t + k, 0);

// Deficiency detector demo: risk scores 0–1 for the 11 nutrients the app
// checks. Answers nudge them; the page says it's screening, not a diagnosis.
export const NUTRIENTS = [
  { id: "iron", label: "Iron", short: "Fe" },
  { id: "b12", label: "Vitamin B12", short: "B12" },
  { id: "d", label: "Vitamin D", short: "D" },
  { id: "calcium", label: "Calcium", short: "Ca" },
  { id: "magnesium", label: "Magnesium", short: "Mg" },
  { id: "zinc", label: "Zinc", short: "Zn" },
  { id: "omega3", label: "Omega-3", short: "Ω3" },
  { id: "folate", label: "Folate", short: "B9" },
  { id: "potassium", label: "Potassium", short: "K" },
  { id: "c", label: "Vitamin C", short: "C" },
  { id: "protein", label: "Protein", short: "Pro" },
];
export const BASE_RISK = { iron: 0.34, b12: 0.38, d: 0.4, calcium: 0.28, magnesium: 0.3, zinc: 0.24, omega3: 0.33, folate: 0.22, potassium: 0.2, c: 0.18, protein: 0.3 };

export const SYMPTOM_QUESTIONS = [
  { q: "Do you feel tired most afternoons?", yes: { iron: 0.3, b12: 0.3, d: 0.12, magnesium: 0.1 } },
  { q: "Do your muscles cramp often?", yes: { magnesium: 0.36, potassium: 0.32, calcium: 0.2 } },
  { q: "Do you get less than 20 minutes of sun most days?", yes: { d: 0.42, calcium: 0.1 } },
];

export function riskScores(answers) {
  const out = { ...BASE_RISK };
  SYMPTOM_QUESTIONS.forEach((question, i) => {
    const a = answers[i];
    if (a == null) return;
    for (const [k, v] of Object.entries(question.yes)) out[k] = Math.min(0.95, Math.max(0.06, out[k] + (a ? v : -v * 0.45)));
  });
  return NUTRIENTS.map((n) => out[n.id]);
}

// Aasha demo: four suggested questions with scripted example answers.
export const AASHA_SCRIPT = [
  {
    q: "Plan a high-protein day",
    a: "Here's a vegetarian day at about 105 g of protein: besan chilla with curd for breakfast, dal, roti and soya sabzi for lunch, a whey shake after your workout, and paneer bhurji with roti for dinner. Add it to tomorrow?",
  },
  {
    q: "Why am I tired?",
    a: "On the 3 days you slept under 6 hours this week, your steps dropped by about a third. Try lights-out by 11 for a few nights. If you still feel flat, I'll let your coach know.",
  },
  {
    q: "Swap tonight's dinner",
    a: "Instead of rajma chawal, try 2 roti with rajma and a big salad. Same protein, about 180 kcal less. Want me to swap it in?",
  },
  {
    q: "I'm travelling this week",
    a: "No problem. I'll mark Tuesday to Thursday as travel days, with hotel-friendly breakfasts and a 20-minute room workout. Your coach will see the change.",
  },
];

// The weekly 30-second check-in, as in the app.
export const CHECKIN = [
  { q: "How are your workouts going?", options: ["Great", "Okay", "Struggling"] },
  { q: "How easy is logging meals?", options: ["Easy", "Manageable", "Hard"] },
  { q: "Is your coach helping you enough?", options: ["Very much", "Somewhat", "Not really"] },
];

export const RANKS = { start: 135, next: 150, from: "Student", to: "Lifter", reward: 15 };

// What each plan unlocks in the app. Owner's call (2026-12-13): no AI limits
// on the page, only "higher limits" on Pro and Pro Max; Aasha is a Pro and
// Pro Max feature.
export const PLAN_ROWS = [
  { label: "Diet and workout plans made by our coaches", lite: true, pro: true, max: true },
  { label: "Tracking for meals, water, steps and workouts", lite: true, pro: true, max: true },
  { label: "AI meal logging, nutrient check, body-fat scan and blood report reading", lite: true, pro: "Higher limits", max: "Higher limits" },
  { label: "Cycle tracker that can tune your workouts to your phase", lite: true, pro: true, max: true },
  { label: "Learn, challenges and streaks", lite: true, pro: true, max: true },
  { label: "Aasha, your AI coach", lite: false, pro: true, max: true },
  { label: "Your own coach in chat, with weekly check-ins", lite: false, pro: true, max: true },
  { label: "AI form scan (beta), with live rep counting and a review", lite: "Try it free", pro: true, max: true },
  { label: "24×7 WhatsApp support, priority live classes, and a free smartwatch with 3 months", lite: false, pro: false, max: true },
];
