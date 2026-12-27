import recipes from "virtual:recipes";
import { RecipeCard } from "../components/RecipeCard.jsx";
import { PageLink } from "../lib/router.jsx";
import "../styles/recipes.css";

/** Three recipes tagged for this goal, on its page. Loads only when there are some. */
export default function GoalRecipes({ goal }) {
  const mine = recipes.filter((r) => r.goodFor.includes(goal)).sort((a, b) => b.per.protein - a.per.protein);
  return (
    <section className="gp-band gp-band--tint" aria-labelledby="recipes-t">
      <div className="tx-wrap">
        <div className="gp-head">
          <h2 id="recipes-t" className="tx-h2">
            Cook this week
          </h2>
        </div>
        <ul className="rc-grid rc-grid--three">
          {mine.slice(0, 3).map((r) => (
            <li key={r.slug}>
              <RecipeCard r={r} />
            </li>
          ))}
        </ul>
        {mine.length > 3 && (
          <p className="gp-small">
            <PageLink className="tx-link" to="recipes" search={`?for=${goal}`}>
              See all {mine.length} recipes for this
            </PageLink>
          </p>
        )}
      </div>
    </section>
  );
}
