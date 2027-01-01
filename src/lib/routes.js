// Every page of the site: its address, and what search engines and link
// previews say about it. Plain data, because the build (scripts/pages-plugin.mjs)
// reads it too: it writes one HTML file per page, so each address works when
// opened directly, refreshed or shared.
export const SITE = "https://transformica.in";

export const PAGES = {
  home: {
    path: "/",
    title: "Transformica: coach-made diet and workout plans for real Indian life",
    description:
      "A real coach builds your meals and workouts around your food and your schedule, then checks in every week and fixes what isn't working. Start with a free 2-minute test.",
  },
  // ─── one page per goal (src/goals/) ───
  pcos: {
    path: "/pcos",
    title: "Fat loss with PCOS: food, strength and a coach who plans around it | Transformica",
    description:
      "How to lose fat with PCOS or PCOD on Indian food: what insulin does, how to build a plate, how much to train and what to skip. Based on the international PCOS guideline.",
  },
  thyroid: {
    path: "/thyroid",
    title: "Fat loss with hypothyroidism: what your thyroid does and doesn't change | Transformica",
    description:
      "How much weight a slow thyroid really adds, when to take your tablet around chai and calcium, and how to lose fat once your levels are steady. With sources.",
  },
  "post-pregnancy": {
    path: "/post-pregnancy",
    title: "Getting fit after pregnancy: a step-by-step plan for the first year | Transformica",
    description:
      "Heal, breathe, walk, get strong, then lose fat. A calm first-year plan after a normal or C-section birth, with food for breastfeeding and a coach who checks in every week.",
  },
  wedding: {
    path: "/wedding",
    title: "Wedding weight loss plan by date, for brides and grooms | Transformica",
    description:
      "Enter your wedding date and see what's realistic by then. A week-by-week food and training plan that covers fittings, functions and the final week, without crash diets.",
  },
  "busy-professionals": {
    path: "/busy-professionals",
    title: "Fat loss for busy professionals: training that fits your week | Transformica",
    description:
      "Lose fat around long hours, travel and night shifts. See where three hours fit in your week, what to order at work and how short workouts really help.",
  },
  "building-muscle": {
    path: "/building-muscle",
    title: "Muscle building plan with a coach, for home or gym | Transformica",
    description:
      "See twelve weeks of muscle growth in 3D, from the whole arm down to one fibre. A coach plans your sets, weights and protein around Indian food, veg or non-veg.",
  },
  "injury-rehab": {
    path: "/injury-rehab",
    title: "Injury rehabilitation: get strong again with a coach | Transformica",
    description:
      "See in 3D why a shoulder hurts, how a tendon heals and ten exercises to get strong again. Back, hip, knee and ankle too, with a coach who works alongside your physio.",
  },
  "glp-1": {
    path: "/glp-1",
    title: "Doctor-led GLP-1 programme, starting with your blood tests | Transformica",
    description:
      "Get your blood tests done at any lab you like. A specialist analyses them and decides if you need a GLP-1, and a dietitian and coach plan your food, strength training and the months after.",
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
    title: "The Transformica app: AI form scan, cycle tracker and your coach's plan",
    description:
      "AI form scan (beta) counts your reps and flags the ones that fall short. The cycle tracker suggests how hard to train in each phase. Say what you ate and it's logged. On Android.",
  },
  // ─── free tools and reading ───
  "protein-calculator": {
    path: "/protein-calculator",
    title: "Protein calculator for Indian food: roti, dal, paneer, eggs and more | Transformica",
    description:
      "Find out how much protein you need, then add up your day in rotis, katoris and pieces. Download the day as a free meal plan PDF, with swaps and a shopping list.",
  },
  recipes: {
    path: "/recipes",
    title: "High-protein Indian recipes by cooking time | Transformica",
    description: "How long have you got? Turn the timer and get a high-protein dish that fits, from 5 minutes up, with protein and calories for every serving.",
  },
  articles: {
    path: "/articles",
    title: "Fat loss, food and training articles | Transformica",
    description: "Clear answers on fat loss, protein, PCOS, thyroid, training and Indian food, with sources.",
  },
  supplements: {
    path: "/supplements",
    title: "Supplements picked by coaches | Transformica",
    description: "Genuine imported whey, creatine, pre-workout and vitamins. Tell a coach your goal on WhatsApp first and hear what's worth taking.",
  },
  about: {
    path: "/about",
    title: "About Transformica: private, personal fitness coaching",
    description: "Who coaches you, how the coaching works and how your privacy is protected. Offices in Noida and Gurugram.",
  },
  "fitness-test": {
    path: "/fitness-test",
    title: "Free 2-minute fitness test | Transformica",
    description: "Answer a few questions about your body, food and routine. See your fitness level and the plan that fits you, and hear from a coach on WhatsApp. Free.",
  },
  contact: {
    path: "/contact",
    title: "Contact us | Transformica",
    description: "Message a Transformica coach on WhatsApp, call or email us. Phone numbers, offices in Noida and Gurugram, and who to write to with a complaint.",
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

/** Which page an address belongs to, and which item of a collection. */
export function routeFor(pathname) {
  const path = pathname.replace(/\.html$/, "").replace(/\/+$/, "").toLowerCase() || "/";
  if (path === "/index") return { page: "home", slug: null };
  const page = Object.keys(PAGES).find((id) => id !== "not-found" && PAGES[id].path === path);
  if (page) return { page, slug: null };
  for (const [id, { list }] of Object.entries(COLLECTIONS)) {
    const base = `${PAGES[list].path}/`;
    const slug = path.startsWith(base) ? path.slice(base.length) : "";
    if (/^[a-z0-9-]+$/.test(slug)) return { page: id, slug };
  }
  return { page: "not-found", slug: null };
}
export const pageFor = (pathname) => routeFor(pathname).page;

export const pathFor = (id, slug) => (COLLECTIONS[id] ? `${PAGES[COLLECTIONS[id].list].path}/${slug}` : PAGES[id].path);
