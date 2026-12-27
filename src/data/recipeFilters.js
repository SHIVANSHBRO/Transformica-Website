// The choices a visitor can filter recipes and articles by. The build checks
// every file in content/ against these, so a typo can't hide a recipe.
export const MEALS = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
  { id: "snack", label: "Snacks" },
  { id: "drink", label: "Drinks" },
];

export const DIETS = [
  { id: "veg", label: "Vegetarian", color: "#1E9E5A" },
  { id: "vegan", label: "Vegan", color: "#1E9E5A" },
  { id: "jain", label: "Jain", color: "#1E9E5A" },
  { id: "egg", label: "Egg", color: "#C98A12" },
  { id: "nonveg", label: "Non-veg", color: "#B23A2E" },
];
/** Who can eat what: a Jain or vegan dish is vegetarian too. */
export const SUITS = {
  veg: ["veg", "vegan", "jain"],
  vegan: ["vegan"],
  jain: ["jain"],
  egg: ["veg", "vegan", "jain", "egg"],
  nonveg: ["nonveg"],
};

export const GOOD_FOR = [
  { id: "high-protein", label: "High protein" },
  { id: "pcos", label: "PCOS", page: "pcos" },
  { id: "thyroid", label: "Thyroid", page: "thyroid" },
  { id: "post-pregnancy", label: "After pregnancy", page: "post-pregnancy" },
  { id: "wedding", label: "Wedding prep", page: "wedding" },
  { id: "busy", label: "Busy days", page: "busy-professionals" },
  { id: "tiffin", label: "Tiffin" },
];

export const TIMES = [
  { id: "15", label: "Under 15 min", max: 15 },
  { id: "30", label: "Under 30 min", max: 30 },
];

export const ARTICLE_TOPICS = [
  { id: "fat-loss", label: "Fat loss" },
  { id: "food", label: "Food" },
  { id: "training", label: "Training" },
  { id: "womens-health", label: "Women's health" },
  { id: "habits", label: "Sleep and habits" },
];

/** How a dish is drawn when it has no photo (components/FoodArt.jsx). */
export const ART_KINDS = ["bowl", "plate", "roti", "chilla", "dosa", "idli", "bread", "glass", "cubes", "egg", "leg", "fish", "nuts", "scoop"];
