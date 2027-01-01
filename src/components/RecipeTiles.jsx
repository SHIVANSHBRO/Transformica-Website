// Ways into the ready-made lists of recipes (/recipes/paneer and the others).
import { useRef } from "react";
import recipes from "virtual:recipes";
import { whenNear } from "./RecipeCard.jsx";
import { LIST_SLUGS, tileOf } from "../data/recipeLists.js";
import { PageLink } from "../lib/router.jsx";
import { useNearViewport } from "../lib/useNearViewport.js";

/** A tile for each list: its picture, its name and how many dishes are on it. */
export function RecipeTiles({ slugs = LIST_SLUGS }) {
  const box = useRef(null);
  const near = useNearViewport(box, "400px");
  return (
    <ul className="rk-tiles" ref={box}>
      {slugs
        .map((s) => tileOf(s, recipes))
        .filter((t) => t.n)
        .map((t) => (
          <li key={t.slug}>
            <PageLink to="recipe-list" slug={t.slug}>
              <img {...whenNear(near, `/recipes/art/${t.pic}.webp`)} alt="" width="460" height="460" loading="lazy" decoding="async" draggable="false" />
              <span>
                <b>{t.name}</b>
                <small className="tx-num">{t.n} dishes</small>
              </span>
            </PageLink>
          </li>
        ))}
    </ul>
  );
}
