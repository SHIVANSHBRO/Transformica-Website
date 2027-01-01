// What search engines and the browser tab say about one recipe or one article.
// The build (scripts/pages-plugin.mjs) and the pages both read it from here.
const RECIPE = /recipe/i;
// Google cuts a title at about 60 letters and a description at about 165.
const fits = (most, ...options) => options.find((t) => t.length <= most) ?? options.at(-1);

export function recipeMeta(r) {
  const { protein, kcal } = r.per;
  const name = `${r.title}${RECIPE.test(r.title) ? "" : " recipe"}`;
  const time = `${r.minutes} minutes${r.wait ? `, plus ${r.wait}` : ""}`;
  return {
    title: fits(62, `${name}: ${protein} g protein, ${kcal} calories`, `${name}: ${protein} g protein`, `${r.title}: ${protein} g protein`),
    description: fits(
      168,
      `${r.summary} Ready in ${time}. ${protein} g of protein and ${kcal} calories a serving.`,
      `${r.summary} ${protein} g of protein, ${kcal} calories, ${r.minutes} minutes.`,
      `${r.summary} ${protein} g of protein, ${kcal} calories.`,
    ),
  };
}

/** `seo` in an article's file is a shorter title for search results. Our name follows when there's room for it. */
export function articleMeta(a) {
  const title = a.seo ?? a.title;
  return { title: title.length < 46 ? `${title} | Transformica` : title, description: a.summary };
}
