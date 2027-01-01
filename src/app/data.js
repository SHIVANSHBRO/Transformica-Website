// Content for the phone on the App page and on /challenge. Every feature named
// here is in the app (version 58). The numbers are examples, and the page says
// so; nothing here is a real member's data.

import { AASHA_A_DAY } from "../data/plans.js";

export const TARGETS = { kcal: 1800, water: 3, steps: 10000, protein: 105, carbs: 215, fat: 58 };

// The phone starts mid-afternoon: breakfast logged, two litres of water.
export const BREAKFAST = {
  meal: "Breakfast",
  pic: "breakfast",
  items: [
    ["Paneer besan chilla", 408],
    ["Curd, 1 katori", 100],
    ["Banana", 105],
  ],
};
export const START = { kcal: 613, water: 2, stepsFrom: 1312, macros: [31, 73, 21] };

// The app's ways to log a meal, in its own order. macros: grams of protein, carbs and fat.
export const FOOD_METHODS = [
  {
    id: "say",
    label: "Say it",
    icon: "mic",
    body: "Tell Aasha what you ate, in English, Hindi or Hinglish. She works out the dishes and the amounts, and logs them. You can type it too.",
    meal: "Lunch",
    pic: "lunch",
    said: "Do roti, ek katori dal aur ek katori dahi",
    macros: [21, 78, 11],
    items: [
      ["Roti × 2", 240],
      ["Dal, 1 katori", 160],
      ["Curd, 1 katori", 100],
    ],
  },
  {
    id: "snap",
    label: "Photo",
    icon: "camera",
    body: "Point the camera at your plate. Each dish is recognised and its calories are filled in for you.",
    meal: "Dinner",
    pic: "dinner",
    macros: [33, 92, 26],
    // the same thali as the home page (data/thali.js)
    items: [
      ["Dal tadka", 150],
      ["Palak paneer", 240],
      ["Rice, ½ katori", 95],
      ["Roti", 120],
      ["Curd raita", 90],
      ["Sprout salad", 45],
    ],
  },
  {
    id: "barcode",
    label: "Barcode",
    icon: "barcode",
    body: "Packaged food? Scan it. If the pack isn't known yet, the app reads the nutrition label for you instead.",
    meal: "Snack",
    pic: "snack",
    macros: [20, 20, 6],
    items: [["Protein bar, 60 g", 210]],
  },
  {
    id: "search",
    label: "Search",
    icon: "search",
    body: "Roti, dal, biryani: Indian foods with Indian servings already set, so you pick “1 katori”, not grams.",
    meal: "Dinner",
    pic: "dinner",
    typed: "roti",
    macros: [4, 22, 2],
    items: [["Roti, 1 medium", 120]],
    results: [
      ["Roti, 1 medium", "120 kcal"],
      ["Tandoori roti, 1", "150 kcal"],
      ["Missi roti, 1", "160 kcal"],
      ["Rumali roti, 1", "110 kcal"],
    ],
  },
  {
    id: "yesterday",
    label: "Same as yesterday",
    icon: "copy",
    body: "Same evening tea most days? Copy yesterday's across in one tap. The meals on your diet plan are there to tick off too.",
    meal: "Evening snack",
    pic: "snack",
    macros: [9, 28, 5],
    items: [
      ["Masala chai", 90],
      ["Roasted chana, 30 g", 110],
    ],
  },
];

export const mealKcal = (method) => method.items.reduce((t, [, k]) => t + k, 0);

// Deficiency detector demo: risk scores 0–1 for the 11 nutrients the app
// checks. Answers nudge them; the page says it's screening, not a diagnosis.
export const NUTRIENTS = [
  { id: "iron", label: "Iron", short: "Fe", foods: ["Palak", "Rajma", "Ragi"], test: "Ferritin and CBC" },
  { id: "b12", label: "Vitamin B12", short: "B12", foods: ["Fortified milk", "Paneer", "Curd"], test: "Vitamin B12" },
  { id: "d", label: "Vitamin D", short: "D", foods: ["Midday sun", "Fortified milk", "Mushrooms"], test: "25-OH vitamin D" },
  { id: "calcium", label: "Calcium", short: "Ca", foods: ["Ragi", "Curd", "Til"], test: "Serum calcium and PTH" },
  { id: "magnesium", label: "Magnesium", short: "Mg", foods: ["Pumpkin seeds", "Almonds", "Bajra"], test: "Serum magnesium" },
  { id: "zinc", label: "Zinc", short: "Zn", foods: ["Chana", "Cashews", "Pumpkin seeds"], test: "Serum zinc" },
  { id: "omega3", label: "Omega-3", short: "Ω3", foods: ["Flaxseed", "Walnuts", "Chia"], test: "Omega-3 index" },
  { id: "folate", label: "Folate", short: "B9", foods: ["Palak", "Methi", "Lentils"], test: "Serum folate" },
  { id: "iodine", label: "Iodine", short: "I", foods: ["Iodised salt", "Curd", "Milk"], test: "TSH and urinary iodine" },
  { id: "c", label: "Vitamin C", short: "C", foods: ["Amla", "Guava", "Lemon"], test: "Vitamin C" },
  { id: "protein", label: "Protein", short: "Pro", foods: ["Dal", "Paneer", "Soya"], test: "Albumin and total protein" },
];
export const BASE_RISK = { iron: 0.34, b12: 0.38, d: 0.4, calcium: 0.28, magnesium: 0.3, zinc: 0.24, omega3: 0.33, folate: 0.22, iodine: 0.2, c: 0.18, protein: 0.3 };

export const SYMPTOM_QUESTIONS = [
  { q: "Do you feel tired most afternoons?", yes: { iron: 0.3, b12: 0.3, d: 0.12, magnesium: 0.1 } },
  { q: "Do your muscles cramp often?", yes: { magnesium: 0.36, d: 0.14, calcium: 0.2 } },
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

// Aasha demo: a meal told to her, then suggested questions with example answers.
export const AASHA_SCRIPT = [
  { q: "Say what you ate", said: "Do roti, ek katori dal aur ek katori dahi", logs: "say" },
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
  { q: "How easy is logging meals & workouts?", options: ["Easy", "Manageable", "Hard"] },
  { q: "Is your coach helping you enough?", options: ["Very much", "Somewhat", "Not really"] },
];

export const RANKS = { start: 135, next: 150, from: "Student", to: "Lifter", reward: 15 };

// What each plan unlocks in the app. Aasha shows the number of messages the app
// allows (AASHA_A_DAY in data/plans.js); the other AI features only say "higher
// limits" on Pro and Pro Max.
export const PLAN_ROWS = [
  { label: "Diet and workout plans made by our coaches", lite: true, pro: true, max: true },
  { label: "Tracking for meals, water, steps and workouts", lite: true, pro: true, max: true },
  { label: "AI meal logging, nutrient check, body-fat scan and blood report reading", lite: true, pro: "Higher limits", max: "Higher limits" },
  { label: "Cycle tracker that can tune your workouts to your phase", lite: true, pro: true, max: true },
  { label: "Learn, challenges and streaks", lite: true, pro: true, max: true },
  { label: "Messages to Aasha, your AI coach", lite: `${AASHA_A_DAY.lite} a day`, pro: `${AASHA_A_DAY.pro} a day`, max: `${AASHA_A_DAY.pro} a day` },
  { label: "Your own coach in chat, with weekly check-ins", lite: false, pro: true, max: true },
  { label: "AI form scan (beta), with live rep counting and a review", lite: "Try it free", pro: true, max: true },
  { label: "24×7 WhatsApp support and a free smartwatch", lite: false, pro: false, max: true },
];

// The week's score, as the app counts it: protein and training 30 each, water
// and sleep 20, logging 20. `lifts` are the three quickest ways up today.
export const SCORE = {
  base: 35,
  last: 67,
  best: 71,
  parts: [
    { id: "logging", label: "Logging", pic: "report", color: "#B49BFF", done: 4, of: 4 },
    { id: "protein", label: "Protein", pic: "protein", color: "#3EE0A6", done: 1, of: 4 },
    { id: "training", label: "Training", pic: "workout", color: "#7FA6FF", done: 1, of: 4 },
    { id: "water", label: "Water, sleep", pic: "water", color: "#5CC9FA", done: 0, of: 4 },
  ],
  lifts: [
    { id: "protein", pic: "protein", tint: "green", title: "Eat 37 g more protein", text: "A bowl of dal and some paneer", points: 8, key: "Log" },
    { id: "training", pic: "workout", tint: "blue", title: "Do any workout", text: "Even 20 minutes counts", points: 8, key: "Start" },
    { id: "water", pic: "water", tint: "teal", title: "Drink 3 L of water", text: "None logged yet", points: 5, key: "Drink" },
  ],
};
export const scoreGrade = (n) => (n >= 85 ? "Excellent week" : n >= 70 ? "Strong week" : n >= 50 ? "Building week" : n >= 25 ? "Getting going" : "Let's begin");

// The chat with the coach: what was said, and what each starter sends and gets back.
export const COACH_CHAT = [
  ["coach", "Morning! How did the squats feel yesterday?"],
  ["me", "Good. 45 kg moved well, but my left knee felt a bit off on the last set."],
  ["coach", "Noted. Stay at 45 kg this week and film one set from the side for me. I'll check your depth."],
];
export const COACH_TODAY = "Protein was great this week. Keep it going.";
export const COACH_STARTERS = [
  { id: "film", icon: "video", label: "Film a set", clip: "Back squat, 45 kg × 8", reply: "Depth looks good. Push your knees out a little on the way up, and slow the way down." },
  { id: "weight", icon: "scale", label: "Share my weight", text: "76.2 kg this morning, 0.6 kg down on last week.", reply: "Right on track. Keep dinner as it is, and we'll look at it again on our call." },
  { id: "workout", icon: "dumbbell", label: "Today's workout", text: "Today: Lower body, 6 exercises.", reply: "Take 90 seconds between the squat sets today. Skip the lunges if that knee talks back." },
];

// Three months of weigh-ins, one a week: an example of about the average loss.
export const WEIGHTS = [84.2, 83.4, 82.9, 82.0, 81.6, 80.7, 80.4, 79.5, 79.1, 78.6, 77.7, 76.8, 76.2];

// The Library's shelves.
export const RECIPES = [
  { id: "rajma-bowl", name: "Rajma protein bowl", facts: "565 kcal · 26 g" },
  { id: "tofu-bhurji", name: "Tofu bhurji", facts: "270 kcal · 22 g" },
  { id: "tawa-paneer-tikka", name: "Paneer tikka", facts: "400 kcal · 25 g" },
];
export const LIBRARY = [
  ["programme", "blue", "Programmes"],
  ["diet", "green", "Diet plans"],
  ["learn", "teal", "Learn"],
  ["tools", "orange", "Fitness tools"],
];
