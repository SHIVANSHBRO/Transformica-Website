// A ready-made list of recipes, such as /recipes/high-protein-breakfast: the
// dishes ranked by protein, time or calories, and short answers under them.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Clock } from "lucide-react";
import recipes from "virtual:recipes";
import { Key } from "../components/Key.jsx";
import { LiveDish } from "../components/LiveDish.jsx";
import { DayDock, useMyDay } from "../components/MyDay.jsx";
import { AddKey, DietMark, DishPicture, TimeRing } from "../components/RecipeCard.jsx";
import { RecipeTiles } from "../components/RecipeTiles.jsx";
import { TimerPills } from "../components/Timers.jsx";
import { GOAL_PAGES } from "../data/goalPages.js";
import { EATS } from "../data/recipeFilters.js";
import { listOf } from "../data/recipeLists.js";
import { GoalClosing } from "../goals/coach.jsx";
import { AskKey, GoalPage, useNote } from "../goals/parts.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { eats } from "../lib/recipes.js";
import { PageLink, useRouter } from "../lib/router.jsx";
import { useNearViewport } from "../lib/useNearViewport.js";
import NotFound from "./NotFound.jsx";
import "../styles/recipes.css";

const ORDERS = [
  { id: "protein", label: "Most protein", say: "most protein first", by: (a, b) => b.per.protein - a.per.protein },
  { id: "time", label: "Quickest", say: "quickest first", by: (a, b) => a.minutes - b.minutes },
  { id: "light", label: "Fewest calories", say: "fewest calories first", by: (a, b) => a.per.kcal - b.per.kcal },
];

function Notes({ about }) {
  const note = useNote();
  const day = useMyDay().lines.join("\n");
  useEffect(() => note("day", day), [note, day]);
  useEffect(() => note("list", `I was looking at: ${about}.`), [note, about]);
  return null;
}

/** Keys in a row, one of them pressed. */
function Row({ label, options, value, onPick }) {
  return (
    <div className="rk-keys" role="group" aria-label={label}>
      <span className="rk-keys__label" aria-hidden="true">
        {label}
      </span>
      <div>
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => (tapHaptic(8), onPick(o.id))}>
            {o.mark && <DietMark diet={o.mark} words={false} />}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The dishes in order. When the order changes, each one slides to its new place. */
function Ranking({ list, most }) {
  const box = useRef(null);
  const spots = useRef(new Map());
  const near = useNearViewport(box, "500px");
  useLayoutEffect(() => {
    const was = spots.current;
    spots.current = new Map([...box.current.children].map((el) => [el.dataset.slug, el.offsetTop]));
    if (!was.size || prefersReducedMotion()) return;
    for (const el of box.current.children) {
      const from = was.get(el.dataset.slug);
      const by = (from ?? el.offsetTop + 40) - el.offsetTop;
      if (by) el.animate?.([{ transform: `translateY(${by}px)`, opacity: from == null ? 0 : 1 }, { transform: "none", opacity: 1 }], { duration: 460, easing: "cubic-bezier(.2, .8, .2, 1)" });
    }
  }, [list]);
  return (
    <ol className="rk-rank" ref={box}>
      {list.map((r) => (
        <li key={r.slug} data-slug={r.slug} data-dish>
          <DishPicture r={r} near={near} />
          <div className="rk-rank__say">
            <h3>
              <PageLink to="recipe" slug={r.slug}>
                {r.title}
              </PageLink>
            </h3>
            <p>
              <DietMark diet={r.diet} />
              <span className="tx-num">
                <Clock size={15} strokeWidth={2.4} aria-hidden="true" />
                {r.minutes} min{r.wait && `, plus ${r.wait}`}
              </span>
            </p>
          </div>
          <p className="rk-rank__bar tx-num">
            <i aria-hidden="true" style={{ "--p": r.per.protein / most }} />
            <b>{r.per.protein} g</b>
            <span>protein</span>
          </p>
          <p className="rk-rank__kcal tx-num">
            <b>{r.per.kcal}</b> kcal
          </p>
          <AddKey r={r} />
        </li>
      ))}
    </ol>
  );
}

function List({ d }) {
  const [order, setOrder] = useState("protein");
  const [diet, setDiet] = useState("");
  const dishes = useRef(null);
  const kinds = useMemo(() => EATS.filter((e) => e.id !== "vegan" && e.id !== "jain" && d.list.some((r) => eats(r, e.id)) && d.list.some((r) => !eats(r, e.id))), [d]);
  const o = ORDERS.find((x) => x.id === order);
  const list = useMemo(() => d.list.filter((r) => eats(r, diet)).sort(o.by), [d, diet, o]);
  const top = d.list[0];
  const goal = GOAL_PAGES.find((g) => g.page === d.goal);
  return (
    <>
      <header className="rk-top tx-on-ink">
        <div className="tx-wrap rk-top__in">
          <div className="rk-top__dish">
            <TimeRing minutes={top.minutes} />
            <LiveDish r={top} />
          </div>
          <div className="rk-top__say">
            <PageLink className="rk-back" to="recipes">
              <ArrowLeft size={18} aria-hidden="true" /> All {recipes.length} dishes
            </PageLink>
            <h1 className="tx-h1">{d.title}</h1>
            <p className="tx-lede">{d.lede}</p>
            <p className="rk-first">
              In the picture:{" "}
              <PageLink to="recipe" slug={top.slug}>
                {top.title}
              </PageLink>
              , {top.per.protein} g of protein in {top.minutes} minutes.
            </p>
            <div className="rk-top__keys" id="hero-ctas">
              <Key size="lg" haptic onClick={() => dishes.current?.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" })}>
                See all {d.list.length}
                <ArrowDown size={19} aria-hidden="true" />
              </Key>
              <AskKey size="lg" variant="ink">
                Ask a coach
              </AskKey>
            </div>
          </div>
        </div>
      </header>

      <section className="rk-main rk-main--rank tx-on-ink" ref={dishes} aria-labelledby="dishes-t">
        <div className="tx-wrap">
          <h2 className="tx-h2" id="dishes-t" aria-live="polite">
            {list.length} dishes, {o.say}.
          </h2>
          <div className="rk-rank__keys">
            <Row label="Order" options={ORDERS} value={order} onPick={setOrder} />
            {kinds.length > 0 && <Row label="I eat" options={[{ id: "", label: "Everything" }, ...kinds]} value={diet} onPick={setDiet} />}
          </div>
          <Ranking list={list} most={top.per.protein} />
          <p className="rk-rank__how">Protein and calories are for one serving, worked out from the weight of every ingredient with India's national food tables.</p>
        </div>
      </section>

      <section className="rk-know tx-on-ink" aria-labelledby="know-t">
        <div className="tx-wrap">
          <h2 className="tx-h2" id="know-t">
            Good to know
          </h2>
          <div className="rk-know__in">
            {d.notes.map(([q, a, link]) => (
              <div key={q}>
                <h3>{q}</h3>
                <p>
                  {a}
                  {link && (
                    <>
                      {" "}
                      <a href={link[1]} target="_blank" rel="noopener noreferrer">
                        {link[0]}
                      </a>
                    </>
                  )}
                </p>
              </div>
            ))}
          </div>
          <div className="rk-goals">
            <p>Carry on with</p>
            <ul>
              <li>
                <PageLink to={d.goal}>
                  {goal ? `${goal.label}: how a coach plans it` : "Work out how much protein you need"}
                  <ArrowRight size={17} aria-hidden="true" />
                </PageLink>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="rk-after tx-on-ink" aria-labelledby="more-t">
        <div className="tx-wrap">
          <h2 id="more-t" className="tx-h2">
            More lists
          </h2>
          <RecipeTiles slugs={d.also} />
        </div>
      </section>
    </>
  );
}

export default function RecipeList() {
  const { slug } = useRouter();
  const d = useMemo(() => listOf(slug, recipes), [slug]);
  if (!d.list.length) return <NotFound />;
  return (
    <GoalPage key={slug} theme="recipes" sources={[]} ask={{ message: "Hi Transformica, I'd like a coach to plan my meals." }}>
      <Notes about={d.title} />
      <List d={d} />
      <GoalClosing title="Liked a few of these? We'll plan the week." body="Your coach works out how much protein and how many calories you need, then builds the week from dishes you already like." />
      <div className="rk-float">
        <TimerPills />
        <DayDock diet="" />
      </div>
    </GoalPage>
  );
}
