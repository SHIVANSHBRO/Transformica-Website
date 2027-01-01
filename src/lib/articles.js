import { ARTICLE_TOPICS } from "../data/recipeFilters.js";

export const topicName = (id) => ARTICLE_TOPICS.find((t) => t.id === id)?.label ?? "";
export const readableDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** The ones for the same goal first, then the same topic, then the newest. */
export const nextReads = (all, a, n = 3) => {
  const near = (x) => (a.goal && x.goal === a.goal ? 2 : 0) + (x.topic === a.topic ? 1 : 0);
  return all.filter((x) => x.slug !== a.slug).sort((x, y) => near(y) - near(x) || y.date.localeCompare(x.date)).slice(0, n);
};
