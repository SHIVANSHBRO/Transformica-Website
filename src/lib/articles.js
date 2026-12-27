import { ARTICLE_TOPICS } from "../data/recipeFilters.js";

export const topicName = (id) => ARTICLE_TOPICS.find((t) => t.id === id)?.label ?? "";
export const readableDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** The same topic first, then the newest. */
export const nextReads = (all, a, n = 3) =>
  all.filter((x) => x.slug !== a.slug).sort((x, y) => (y.topic === a.topic) - (x.topic === a.topic) || y.date.localeCompare(x.date)).slice(0, n);
