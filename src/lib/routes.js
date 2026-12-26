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
      "A real coach builds your meals and workouts around your food and your schedule, and adjusts them every week on WhatsApp. Start with a free 2-minute test.",
  },
  app: {
    path: "/app",
    title: "The Transformica app: AI form scan, cycle tracker and your coach's plan",
    description:
      "AI form scan (beta) counts your reps and flags the ones that fall short. The cycle tracker suggests how hard to train in each phase. Log Indian meals five ways. On Android.",
  },
  supplements: {
    path: "/supplements",
    title: "Supplements picked by coaches | Transformica",
    description: "Genuine imported whey, creatine, pre-workout and vitamins. Tell a coach your goal on WhatsApp first and hear what's worth taking.",
  },
  about: {
    path: "/about",
    title: "About Transformica: private, personal fitness coaching",
    description: "Who coaches you, how the coaching works and how your privacy is protected. Offices in Noida, Gurugram and Aligarh.",
  },
  "fitness-test": {
    path: "/fitness-test",
    title: "Free 2-minute fitness test | Transformica",
    description: "Answer a few questions about your body, food and routine. See your fitness level and the plan that fits you. Free, with no sign-up.",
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
  "admin-supplements": { path: "/admin", title: "Shop admin | Transformica", description: "Sign in to manage the supplements shop.", hidden: true },
  "not-found": { path: "/404", title: "Page not found | Transformica", description: "This page doesn't exist.", hidden: true },
};

/** The page an address belongs to. */
export function pageFor(pathname) {
  const path = pathname.replace(/\.html$/, "").replace(/\/+$/, "").toLowerCase() || "/";
  if (path === "/index") return "home";
  return Object.keys(PAGES).find((id) => id !== "not-found" && PAGES[id].path === path) ?? "not-found";
}
