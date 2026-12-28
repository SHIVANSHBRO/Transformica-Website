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
  { id: "egg", label: "Egg", color: "#C98A12" },
  { id: "nonveg", label: "Non-veg", color: "#B23A2E" },
];
/** What a visitor can say they eat. Someone who eats eggs also eats everything vegetarian. */
export const EATS = [
  { id: "veg", label: "Veg", mark: "veg", diets: ["veg", "vegan"] },
  { id: "egg", label: "Veg + egg", mark: "egg", diets: ["veg", "vegan", "egg"] },
  { id: "nonveg", label: "Non-veg", mark: "nonveg", diets: ["nonveg"] },
  { id: "vegan", label: "Vegan", mark: "vegan", diets: ["vegan"] },
  { id: "jain", label: "Jain", mark: "veg", jain: true },
];

/** The main thing on the plate. */
export const MADE_WITH = [
  { id: "paneer", label: "Paneer" },
  { id: "curd", label: "Curd and milk" },
  { id: "dal", label: "Dal and chana" },
  { id: "soya", label: "Soya and tofu" },
  { id: "egg", label: "Eggs" },
  { id: "chicken", label: "Chicken" },
  { id: "fish", label: "Fish and prawns" },
  { id: "mutton", label: "Mutton" },
];

export const GOOD_FOR = [
  { id: "high-protein", label: "High protein" },
  { id: "pcos", label: "PCOS", page: "pcos" },
  { id: "thyroid", label: "Thyroid", page: "thyroid" },
  { id: "post-pregnancy", label: "After pregnancy", page: "post-pregnancy" },
  { id: "wedding", label: "Wedding prep", page: "wedding" },
  { id: "busy", label: "Busy days", page: "busy-professionals" },
  { id: "tiffin", label: "Tiffin" },
];

/** The timer goes round in steps of five minutes; a full turn means no hurry. */
export const TIME_STEP = 5;
export const TIME_MAX = 60;
/** How the page is laid out: a shelf for each of these, by minutes at the stove. */
export const SHELVES = [
  { id: "5", max: 5, title: "Five minutes", note: "Before the kettle boils." },
  { id: "10", max: 10, title: "Ten minutes", note: "One pan, and you're eating." },
  { id: "15", max: 15, title: "A quarter of an hour", note: "Quicker than waiting for a delivery." },
  { id: "20", max: 20, title: "Twenty minutes", note: "A proper plate on a working day." },
  { id: "30", max: 30, title: "Half an hour", note: "Put some music on." },
  { id: "60", max: 60, title: "When there's no hurry", note: "Big pots, Sunday lunches and boxes for the week." },
];

export const ARTICLE_TOPICS = [
  { id: "fat-loss", label: "Fat loss" },
  { id: "food", label: "Food" },
  { id: "training", label: "Training" },
  { id: "womens-health", label: "Women's health" },
  { id: "habits", label: "Sleep and habits" },
];

/** A recipe without its own 3D dish or photo borrows the dish of this one, by what it's made with. */
export const STAND_IN = {
  paneer: "palak-paneer",
  curd: "greek-yogurt-bowl",
  dal: "moong-dal-tadka-with-rotis",
  soya: "soya-keema-matar",
  egg: "masala-omelette",
  chicken: "chicken-curry-with-rice",
  fish: "basa-coconut-curry",
  mutton: "mutton-keema-curry",
};
