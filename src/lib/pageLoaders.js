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
  "glp-1": () => import("../goals/Glp1.jsx"),
  "protein-calculator": () => import("../pages/ProteinCalculator.jsx"),
  recipes: () => import("../pages/Recipes.jsx"),
  recipe: () => import("../pages/Recipe.jsx"),
  articles: () => import("../pages/Articles.jsx"),
  article: () => import("../pages/Article.jsx"),
  privacy: () => import("../pages/Privacy.jsx"),
  terms: () => import("../pages/Terms.jsx"),
  "admin-supplements": () => import("../pages/Admin.jsx"),
  "not-found": () => import("../pages/NotFound.jsx"),
};
const ITEMS = {
  recipe: () => import("virtual:recipes"),
  article: () => import("virtual:articles"),
};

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
