import { Clock } from "lucide-react";
import { DIETS } from "../data/recipeFilters.js";
import { PageLink } from "../lib/router.jsx";
import { FoodArt } from "./FoodArt.jsx";

const CLOTH = { breakfast: "#F9D66B", lunch: "#A9D3A0", dinner: "#F0A48A", snack: "#F3BF7E", drink: "#A8CCEA" };

/** The dish: its photo, or a drawing on a checked cloth until there is one. */
export function DishArt({ r, size = "60%", className = "", eager = false }) {
  if (r.photo) return <img className={`rc-dish ${className}`} src={r.photo} alt={r.title} loading={eager ? "eager" : "lazy"} decoding="async" />;
  const a = r.art ?? { kind: "bowl", color: "#E8B93C" };
  return (
    <span className={`rc-dish rc-dish--drawn ${className}`} style={{ "--cloth": a.on ?? CLOTH[r.meals[0]] }} aria-hidden="true">
      <FoodArt art={[a.kind, a.color, a.extra]} size={size} />
    </span>
  );
}

/** The square-and-dot mark from Indian food packets, with the diet in words. */
export function DietMark({ diet }) {
  const d = DIETS.find((x) => x.id === diet);
  return (
    <span className="rc-diet" style={{ "--d": d.color }}>
      <i aria-hidden="true" data-shape={diet === "nonveg" ? "triangle" : "dot"} />
      {d.label}
    </span>
  );
}

export function RecipeCard({ r, level = 3 }) {
  const Title = `h${level}`;
  return (
    <article className="rc-card">
      <DishArt r={r} />
      <div className="rc-card__body">
        <DietMark diet={r.diet} />
        <Title className="rc-card__title">
          <PageLink to="recipe" slug={r.slug}>
            {r.title}
          </PageLink>
        </Title>
        <p className="rc-card__facts tx-num">
          <b>{r.per.protein} g protein</b>
          <span>{r.per.kcal} kcal</span>
          <span>
            <Clock size={15} aria-hidden="true" /> {r.minutes} min
          </span>
        </p>
      </div>
      {r.draft && <span className="rc-draft">Draft</span>}
    </article>
  );
}
