import { keep } from "./useItem.js";

// The code of each page. Home ships with the site; every other page loads when
// it's opened, or a moment earlier, when someone is about to open it.
export const LOADERS = {
  app: () => import("../pages/AppPage.jsx"),
  supplements: () => import("../pages/Supplements.jsx"),
  about: () => import("../pages/About.jsx"),
  "fitness-test": () => import("../pages/FitnessTest.jsx"),
  pcos: () => import("../goals/Pcos.jsx"),
  thyroid: () => import("../goals/Thyroid.jsx"),
  "post-pregnancy": () => import("../goals/PostPregnancy.jsx"),
  wedding: () => import("../goals/Wedding.jsx"),
  "busy-professionals": () => import("../goals/Busy.jsx"),
  "building-muscle": () => import("../goals/Muscle.jsx"),
  "injury-rehab": () => import("../goals/Injury.jsx"),
  "glp-1": () => import("../goals/Glp1.jsx"),
  challenge: () => import("../goals/Challenge.jsx"),
  "protein-calculator": () => import("../pages/ProteinCalculator.jsx"),
  "calorie-calculator": () => import("../pages/CalorieCalculator.jsx"),
  recipes: () => import("../pages/Recipes.jsx"),
  recipe: () => import("../pages/Recipe.jsx"),
  "recipe-list": () => import("../pages/RecipeList.jsx"),
  articles: () => import("../pages/Articles.jsx"),
  article: () => import("../pages/Article.jsx"),
  contact: () => import("../pages/Contact.jsx"),
  refunds: () => import("../pages/Refunds.jsx"),
  delivery: () => import("../pages/Delivery.jsx"),
  privacy: () => import("../pages/Privacy.jsx"),
  terms: () => import("../pages/Terms.jsx"),
  welcome: () => import("../pages/Welcome.jsx"),
  "admin-supplements": () => import("../pages/Admin.jsx"),
  "not-found": () => import("../pages/NotFound.jsx"),
};
const ITEMS = {
  recipe: () => import("virtual:recipes"),
  article: () => import("virtual:articles"),
};

const here = {};
/** Loads a page, and its recipe or article, before anything is drawn: the build
 *  does it to write the page's file, the browser so the first page never blinks. */
export async function prepare(page, slug = null) {
  if (!LOADERS[page]) return;
  const [code, items] = await Promise.all([LOADERS[page](), slug && ITEMS[page]?.()]);
  if (items && Object.hasOwn(items.load, slug)) keep(items.load, slug, (await items.load[slug]()).default);
  here[page] = code.default;
}
export const prepared = (page) => here[page];

const warmed = new Set();
/** Starts loading a page before it's opened. If it fails here nothing happens:
 *  opening the page tries again, and says so if it can't. */
export function warm(page, slug = null) {
  const key = `${page}/${slug ?? ""}`;
  if (!LOADERS[page] || warmed.has(key)) return;
  warmed.add(key);
  const again = () => warmed.delete(key);
  LOADERS[page]().catch(again);
  if (slug && ITEMS[page])
    ITEMS[page]()
      .then(({ load }) => Object.hasOwn(load, slug) && load[slug]())
      .catch(again);
}
