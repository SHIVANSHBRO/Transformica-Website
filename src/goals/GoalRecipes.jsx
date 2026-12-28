import recipes from "virtual:recipes";
import { ArrowRight } from "lucide-react";
import { Shelf } from "../components/RecipeCard.jsx";
import { spread } from "../lib/recipes.js";
import { PageLink } from "../lib/router.jsx";
import "../styles/recipes.css";

/** A shelf of dishes for this goal, on its page. Loads only when there are some. */
export default function GoalRecipes({ goal }) {
  const mine = recipes.filter((r) => r.goodFor.includes(goal)).sort((a, b) => b.per.protein - a.per.protein);
  const some = spread(mine, 8);
  return (
    <section className="gp-band gp-band--tint rk-goalband" aria-labelledby="recipes-t">
      <div className="tx-wrap">
        <div className="rk-panel tx-on-ink">
          <Shelf list={some} label="Dishes to cook this week">
            <div>
              <h2 id="recipes-t" className="tx-h2">
                Cook this week
              </h2>
              <p>
                {mine.length} dishes that suit this, shelved by how long they take.{" "}
                <PageLink to="recipes" search={`?for=${goal}`}>
                  See them all
                  <ArrowRight size={17} aria-hidden="true" />
                </PageLink>
              </p>
            </div>
          </Shelf>
        </div>
      </div>
    </section>
  );
}
