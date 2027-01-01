// Every page of the site: its address, and what search engines and link
// previews say about it. Plain data, because the build (scripts/pages-plugin.mjs)
// reads it too: it writes one HTML file per page, so each address works when
// opened directly, refreshed or shared.
export const SITE = "https://transformica.in";

export const PAGES = {
  home: {
    path: "/",
    title: "Online fitness coach and Indian diet plans | Transformica",
    description:
      "Your own coach writes your Indian diet plan and your home or gym workouts, then checks in every week. Weight loss, PCOS, thyroid, muscle. Start with a free test.",
  },
  // ─── one page per goal (src/goals/) ───
  pcos: {
    path: "/pcos",
    title: "PCOS and PCOD weight loss: diet, exercise and a coach",
    description:
      "How to lose weight with PCOS or PCOD on Indian food: what insulin does, how to fill your plate, which exercises help, and a coach who plans it all around you.",
  },
  thyroid: {
    path: "/thyroid",
    title: "Thyroid weight loss: diet, exercise and a coach",
    description:
      "How much weight a slow thyroid really adds, when to take your tablet around chai and calcium, and a diet and exercise plan to lose it once your levels are steady.",
  },
  "post-pregnancy": {
    path: "/post-pregnancy",
    title: "Post-pregnancy weight loss: diet and exercise plan",
    description:
      "A month-by-month plan after a normal delivery or a C-section: heal, walk, get strong, then lose weight, with enough food for breastfeeding and a coach every week.",
  },
  wedding: {
    path: "/wedding",
    title: "Wedding weight loss plan for brides and grooms",
    description:
      "Enter your wedding date and see how much weight you can lose by then. A week-by-week diet and workout plan for brides and grooms, without crash diets.",
  },
  "busy-professionals": {
    path: "/busy-professionals",
    title: "Weight loss for working professionals: diet and workouts",
    description:
      "A diet and workout plan for office workers with long hours, travel or night shifts: three hours of training a week, what to order at work, and a coach.",
  },
  "building-muscle": {
    path: "/building-muscle",
    title: "Muscle building workout and diet plan, home or gym",
    description:
      "A muscle building plan from a coach: your sets, weights and protein worked out around Indian food, veg or non-veg. See 12 weeks of growth in 3D.",
  },
  "injury-rehab": {
    path: "/injury-rehab",
    title: "Injury rehab exercises: shoulder, knee, back and ankle",
    description:
      "See in 3D why a shoulder hurts, how a tendon heals, and ten exercises to get strong again. Back, hip, knee and ankle too, with a coach alongside your physio.",
  },
  "glp-1": {
    path: "/glp-1",
    title: "Doctor-led GLP-1 weight loss programme in India",
    description:
      "Get blood tests at any lab you like. A specialist analyses them and decides if you need a GLP-1, then a dietitian and a coach plan your food and strength training.",
  },
  // opened from its adverts
  challenge: {
    path: "/challenge",
    title: "13-week challenge: hit the 10 kg target and get your ₹2,999 back | Transformica",
    description:
      "Three months of Transformica Pro with your own coach for ₹2,999. Keep to your plan for 13 weeks, lose 10 kg or more, and the ₹2,999 comes back. Starts 10 January 2027.",
    hidden: true,
  },
  app: {
    path: "/app",
    title: "Indian food calorie tracker and fitness app | Transformica",
    description:
      "Say, snap, scan or search your meal and the app counts the calories and protein in Indian food. AI form scan, cycle tracker and your coach's plan. For Android.",
  },
  // ─── free tools and reading ───
  "protein-calculator": {
    path: "/protein-calculator",
    title: "Protein calculator for Indian food: roti, dal, paneer",
    description:
      "Find out how much protein you need a day, then add it up in rotis, katoris and pieces. Download your day as a free meal plan PDF, with swaps and a shopping list.",
  },
  "calorie-calculator": {
    path: "/calorie-calculator",
    title: "Calorie calculator for weight loss, with Indian food",
    description:
      "How many calories a day to lose, hold or gain weight, with your BMI and healthy weight in kg by Indian cut-offs, and a day of roti, dal and curd that fits.",
  },
  recipes: {
    path: "/recipes",
    title: "High-protein Indian recipes, veg and non-veg | Transformica",
    description:
      "High-protein Indian recipes with calories for every serving: paneer, dal, soya, eggs, chicken and fish. Set the time you have and cook one that fits.",
  },
  articles: {
    path: "/articles",
    title: "Indian diet charts, weight loss and training guides",
    description:
      "Indian diet charts and plain guides for weight loss, PCOS, thyroid, pregnancy and muscle. Protein and calories worked out, and every health claim has its source.",
  },
  supplements: {
    path: "/supplements",
    title: "Whey protein, creatine and vitamins picked by coaches",
    description:
      "Genuine imported whey protein, creatine, pre-workout and vitamins. Tell a coach your goal on WhatsApp first and hear what's worth taking, and what isn't.",
  },
  about: {
    path: "/about",
    title: "About Transformica: fitness coaches in Noida and Gurugram",
    description:
      "Who coaches you, how one-on-one online coaching works and how your privacy is protected. Certified trainers and dietitians, with offices in Noida and Gurugram.",
  },
  "fitness-test": {
    path: "/fitness-test",
    title: "Free online fitness test: find your plan in 2 minutes",
    description:
      "Answer a few questions about your body, food and routine. See your fitness level, the plan that fits you, and hear from a coach on WhatsApp. Free.",
  },
  contact: {
    path: "/contact",
    title: "Contact Transformica: fitness coaches in Noida, Gurugram",
    description:
      "Message a Transformica coach on WhatsApp, call or email us. Phone numbers, offices in Noida and Gurugram, and who to write to with a complaint.",
  },
  refunds: {
    path: "/refunds",
    title: "Cancellation and refunds | Transformica",
    description: "Which Transformica plans can be refunded, how the 7-day money-back guarantee and the 13-week challenge refund work, and how long the money takes.",
  },
  delivery: {
    path: "/delivery",
    title: "Delivery policy | Transformica",
    description: "How your diet and workout plan, the app, your smartwatch and your supplements reach you, and what to do if something goes wrong.",
  },
  privacy: {
    path: "/privacy",
    title: "Privacy policy | Transformica",
    description: "What the Transformica website and coaching team collect, what they never collect, and how to see or delete your information.",
  },
  terms: {
    path: "/terms",
    title: "Terms and conditions | Transformica",
    description: "The terms for Transformica's website, coaching plans and supplement orders, including refunds and the 7-day money-back guarantee.",
  },
  // not listed anywhere on the site, and kept out of search results
  welcome: { path: "/welcome", title: "Welcome to Transformica", description: "You've joined. Message your coach and get started.", hidden: true },
  "admin-supplements": { path: "/admin", title: "Shop admin | Transformica", description: "Sign in to manage the supplements shop.", hidden: true },
  "not-found": { path: "/404", title: "Page not found | Transformica", description: "This page doesn't exist.", hidden: true },
};

/** Pages with one address per item, such as /recipes/moong-dal-chilla. The
 *  items live in content/, and each one's title comes from its own file. */
export const COLLECTIONS = {
  recipe: { list: "recipes", title: "Recipe | Transformica", description: PAGES.recipes.description },
  article: { list: "articles", title: "Article | Transformica", description: PAGES.articles.description },
};

/** Ready-made lists of recipes, each a page of its own (/recipes/paneer). What
 *  goes on them is in src/data/recipeLists.js. */
export const RECIPE_LISTS = {
  "high-protein-breakfast": {
    title: "High-protein Indian breakfast recipes, with calories",
    description: "High-protein Indian breakfasts, veg and egg: chillas, paneer, curd and eggs with 18 g of protein or more, calories for each, and most in 15 minutes or less.",
  },
  "high-protein-lunch": {
    title: "High-protein Indian lunch recipes for home and tiffin",
    description: "High-protein Indian lunches, veg and non-veg, with 20 g of protein or more and calories for every serving. See which ones travel well in a tiffin.",
  },
  "high-protein-dinner": {
    title: "High-protein Indian dinner recipes, veg and non-veg",
    description: "High-protein Indian dinners for weight loss and muscle: 20 g of protein or more a serving, with calories. Paneer, soya, dal, egg, chicken and fish.",
  },
  "high-protein-snacks": {
    title: "High-protein Indian snacks, veg and non-veg",
    description: "High-protein Indian snacks for the 5 pm hunger: chaat, chilla, tikka and smoothies with 14 g of protein or more, and the calories in every one.",
  },
  "high-protein-vegetarian": {
    title: "High-protein vegetarian Indian recipes, with calories",
    description: "Vegetarian Indian recipes with 18 g of protein or more: paneer, soya, dal, chana, curd and tofu. Sorted by protein, with calories and cooking time.",
  },
  "low-calorie": {
    title: "Low-calorie Indian recipes for weight loss",
    description: "Filling Indian recipes for weight loss: 350 calories or fewer and at least 18 g of protein a serving, veg and non-veg, with cooking time for each.",
  },
  pcos: {
    title: "PCOS-friendly Indian recipes, with protein and calories",
    description: "Indian recipes that suit a PCOS or PCOD diet: more protein and fibre, less sugar and maida. Breakfast, lunch, dinner and snacks, veg and non-veg.",
  },
  paneer: {
    title: "High-protein paneer recipes, with calories",
    description: "Paneer recipes with 19 g of protein or more: bhurji, tikka, palak paneer, paratha and dosa. Protein, calories and minutes for every one.",
  },
  chicken: {
    title: "High-protein chicken recipes, Indian style",
    description: "Indian chicken recipes for weight loss and muscle, with up to 53 g of protein a serving: curry, tikka, keema, butter chicken and pulao, with calories.",
  },
  soya: {
    title: "High-protein soya chunk and tofu recipes",
    description: "Soya chunk, tofu and soya keema recipes with up to 44 g of protein a serving: curry, bhurji, Manchurian and kebabs, with calories and cooking time.",
  },
  egg: {
    title: "High-protein egg recipes, Indian style",
    description: "Indian egg recipes for breakfast, lunch and dinner: bhurji, omelette, paratha, curry and chaat, with the protein and calories in every serving.",
  },
  "dal-and-chana": {
    title: "High-protein dal, chana and besan recipes",
    description: "Dal, chana, rajma, moong and besan recipes with the protein and calories worked out: chilla, khichdi, usli, pesarattu, adai and protein bowls.",
  },
  jain: {
    title: "High-protein Jain recipes without onion or garlic",
    description: "Jain recipes with protein: no onion, garlic, potato or other roots. Chilla, paneer bhurji, dal, khichdi and dhokla, with calories for each.",
  },
};

/** What the browser tab and search engines say about an address. */
export const metaOf = (page, slug) =>
  page === "recipe-list" ? { ...RECIPE_LISTS[slug], path: pathFor(page, slug) } : COLLECTIONS[page] ? { ...COLLECTIONS[page], path: pathFor(page, slug) } : PAGES[page];

/** Which page an address belongs to, and which item of a collection. */
export function routeFor(pathname) {
  const path = pathname.replace(/\.html$/, "").replace(/\/+$/, "").toLowerCase() || "/";
  if (path === "/index") return { page: "home", slug: null };
  const page = Object.keys(PAGES).find((id) => id !== "not-found" && PAGES[id].path === path);
  if (page) return { page, slug: null };
  for (const [id, { list }] of Object.entries(COLLECTIONS)) {
    const base = `${PAGES[list].path}/`;
    const slug = path.startsWith(base) ? path.slice(base.length) : "";
    if (id === "recipe" && Object.hasOwn(RECIPE_LISTS, slug)) return { page: "recipe-list", slug };
    if (/^[a-z0-9-]+$/.test(slug)) return { page: id, slug };
  }
  return { page: "not-found", slug: null };
}
export const pageFor = (pathname) => routeFor(pathname).page;

export const pathFor = (id, slug) => (id === "recipe-list" ? `${PAGES.recipes.path}/${slug}` : COLLECTIONS[id] ? `${PAGES[COLLECTIONS[id].list].path}/${slug}` : PAGES[id].path);
