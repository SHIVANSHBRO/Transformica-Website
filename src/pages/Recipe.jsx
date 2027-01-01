import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChefHat, Clock, Lightbulb, MapPin, Minus, Plus, RotateCcw, Share2, Smartphone } from "lucide-react";
import recipes, { load } from "virtual:recipes";
import { Key } from "../components/Key.jsx";
import { RecipeTiles } from "../components/RecipeTiles.jsx";
import { LiveDish } from "../components/LiveDish.jsx";
import { DayDock, useMyDay } from "../components/MyDay.jsx";
import { AddKey, DietMark, Shelf, TimeRing } from "../components/RecipeCard.jsx";
import { StepText, TimerPills } from "../components/Timers.jsx";
import { GOOD_FOR } from "../data/recipeFilters.js";
import { GoalClosing } from "../goals/coach.jsx";
import { AskKey, GoalPage, useNote } from "../goals/parts.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { listsWith } from "../data/recipeLists.js";
import { recipeMeta } from "../lib/itemMeta.js";
import { inEggs, mealWords, portion, similar } from "../lib/recipes.js";
import { PageLink, setMeta, useRouter } from "../lib/router.jsx";
import { PAGES, SITE, pathFor } from "../lib/routes.js";
import { useItem } from "../lib/useItem.js";
import { canStayAwake, useStayAwake } from "../lib/useStayAwake.js";
import NotFound from "./NotFound.jsx";
import "../styles/recipes.css";

const GOAL_SAY = { pcos: "PCOS", thyroid: "A slow thyroid", "post-pregnancy": "After a baby", wedding: "Wedding prep", busy: "Busy weeks" };
const people = (n) => `${n} ${n === 1 ? "person" : "people"}`;

/** Protein as a row of eggs, because everyone knows how much an egg is. */
function Eggs({ grams }) {
  const n = inEggs(grams);
  const say = `${Math.floor(n) || ""}${n % 1 ? "½" : ""}`;
  return (
    <div className="rk-eggs">
      <span aria-hidden="true">
        {Array.from({ length: Math.ceil(n) }, (_, i) => (
          <img key={i} src="/recipes/art/one-egg.webp" alt="" data-half={i + 1 > n} style={{ "--i": i }} />
        ))}
      </span>
      <p>As much protein as {say} eggs</p>
    </div>
  );
}

function Ingredients({ r, n, setN }) {
  const [got, setGot] = useState([]);
  const groups = [];
  r.ingredients.forEach((item, k) => {
    const last = groups.at(-1);
    if (last && last.part === item.part) last.items.push([item, k]);
    else groups.push({ part: item.part, items: [[item, k]] });
  });
  return (
    <section aria-labelledby="ing-t" className="rk-ing">
      <div className="rk-ing__top">
        <h2 id="ing-t" className="tx-h3">
          Ingredients
        </h2>
        <div className="rk-people" role="group" aria-label="Number of people">
          <button type="button" aria-label="Fewer people" disabled={n <= 1} onClick={() => (tapHaptic(6), setN(n - 1))}>
            <Minus size={18} aria-hidden="true" />
          </button>
          <span aria-live="polite" className="tx-num">
            For <b>{people(n)}</b>
          </span>
          <button type="button" aria-label="More people" disabled={n >= 12} onClick={() => (tapHaptic(6), setN(n + 1))}>
            <Plus size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      {groups.map((g, i) => (
        <div key={i}>
          {g.part && <h3>{g.part}</h3>}
          <ul>
            {g.items.map(([item, k]) => {
              const it = portion(item, n / r.serves);
              const on = got.includes(k);
              return (
                <li key={k}>
                  <button type="button" className="rk-tick" aria-pressed={on} onClick={() => (tapHaptic(6), setGot(on ? got.filter((x) => x !== k) : [...got, k]))}>
                    <i aria-hidden="true">
                      <Check size={15} strokeWidth={3.4} />
                    </i>
                    <span>
                      {it.amount && <b className="tx-num">{it.amount}</b>} {it.text}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

function Method({ r, n, awake, setAwake }) {
  const [done, setDone] = useState([]);
  const all = r.steps.length;
  const now = r.steps.findIndex((_, k) => !done.includes(k));
  const plated = now < 0;
  return (
    <section aria-labelledby="steps-t" className="rk-method" id="method">
      <div className="rk-ing__top">
        <h2 id="steps-t" className="tx-h3">
          Method
        </h2>
        {canStayAwake() && (
          <button type="button" className="rk-stay" aria-pressed={awake} onClick={() => setAwake(!awake)}>
            <Smartphone size={18} aria-hidden="true" />
            {awake ? "Screen stays on" : "Keep my screen on"}
          </button>
        )}
      </div>
      {n !== r.serves && <p className="rk-method__for">The amounts are for {people(n)} now. The steps were written for {people(r.serves)}, so go by the list, and give a fuller pan a few more minutes.</p>}
      <ol style={{ "--done": done.length / all }}>
        {r.steps.map((s, k) => {
          const on = done.includes(k);
          return (
            <li key={k} data-done={on} data-now={k === now}>
              <button
                type="button"
                className="rk-step"
                aria-pressed={on}
                aria-label={`Step ${k + 1}: ${on ? "done" : "mark as done"}`}
                onClick={() => {
                  tapHaptic(12);
                  setDone(on ? done.filter((x) => x !== k) : [...done, k]);
                }}
              >
                {on ? <Check size={22} strokeWidth={3.2} aria-hidden="true" /> : k + 1}
              </button>
              <p>
                <StepText r={r} step={k + 1}>
                  {s.text}
                </StepText>
              </p>
            </li>
          );
        })}
      </ol>
      <div className="rk-plated" data-on={plated} aria-live="polite">
        {plated ? (
          <>
            <div>
              <h3 className="tx-h3">Plated. {r.per.protein} g of protein, done.</h3>
              <p>That's one meal. A coach can plan the other three around it.</p>
            </div>
            <div className="rk-plated__keys">
              <AskKey extra={`I just made ${r.title}. What should the rest of my day look like?`}>Plan the rest of my day</AskKey>
              <button type="button" className="rk-link" onClick={() => setDone([])}>
                <RotateCcw size={16} aria-hidden="true" />
                Start again
              </button>
            </div>
          </>
        ) : (
          <p className="tx-num">
            {done.length ? `${done.length} of ${all} steps done` : "Tap a number when a step is done. Tap a time to start its timer."}
          </p>
        )}
      </div>
      {r.tip && (
        <p className="rk-tip">
          <Lightbulb size={23} aria-hidden="true" />
          <span>{r.tip}</span>
        </p>
      )}
      <p className="rk-fine">
        {r.side && "Roti and rice aren't counted. Two rotis add about 7 g of protein and 200 kcal. "}
        {r.note && `${r.note} `}
        Protein and calories are for one serving, from standard food tables. Your brand of paneer and your hand with the oil will change them a little.
      </p>
    </section>
  );
}

function Share({ r }) {
  const [said, setSaid] = useState("");
  const share = async () => {
    const data = { title: r.title, text: `${r.title}: ${r.per.protein} g protein, ${r.per.kcal} kcal`, url: SITE + pathFor("recipe", r.slug) };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(`${data.text}\n${data.url}`);
        setSaid("Link copied");
      }
    } catch (e) {
      if (e.name !== "AbortError") setSaid("Couldn't share. Copy the address instead.");
    }
  };
  return (
    <>
      <button type="button" className="rk-link" onClick={share}>
        <Share2 size={18} aria-hidden="true" />
        Share
      </button>
      <span className="rk-said" role="status">
        {said}
      </span>
    </>
  );
}

function Notes() {
  const note = useNote();
  const day = useMyDay().lines.join("\n");
  useEffect(() => note("day", day), [note, day]);
  return null;
}

function Dish({ r }) {
  const [n, setN] = useState(r.serves);
  const [awake, setAwake] = useState(false);
  const cook = useRef(null);
  useStayAwake(awake, () => setAwake(false));
  const start = () => {
    setAwake(canStayAwake());
    cook.current?.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };
  const goals = r.goodFor.map((g) => GOOD_FOR.find((x) => x.id === g)).filter((g) => g.page);
  const more = similar(recipes, r);
  return (
    <>
      <header className="rk-top tx-on-ink">
        <div className="tx-wrap rk-top__in" data-dish>
          <div className="rk-top__dish">
            <TimeRing minutes={r.minutes} />
            <LiveDish r={r} />
          </div>
          <div className="rk-top__say">
            <PageLink className="rk-back" to="recipes">
              <ArrowLeft size={18} aria-hidden="true" /> All {recipes.length} dishes
            </PageLink>
            <h1 className="tx-h1">{r.title}</h1>
            <p className="tx-lede">{r.summary}</p>
            <ul className="rk-marks">
              <li className="rk-marks__time tx-num">
                <Clock size={17} strokeWidth={2.4} aria-hidden="true" />
                {r.minutes} min{r.wait && `, plus ${r.wait}`}
              </li>
              <li>{mealWords(r)}</li>
              <li>
                <DietMark diet={r.diet} />
              </li>
              {r.jain && <li>Jain friendly</li>}
              {r.region && (
                <li>
                  <MapPin size={16} aria-hidden="true" />
                  {r.region}
                </li>
              )}
              {r.draft && <li>Draft, only on this computer</li>}
            </ul>
            <div className="rk-count">
              <p className="tx-num">
                <b>{r.per.protein} g</b> protein
              </p>
              <p className="tx-num">
                <b>{r.per.kcal}</b> kcal
              </p>
              <Eggs grams={r.per.protein} />
            </div>
            <div className="rk-top__keys" id="hero-ctas">
              <Key size="lg" haptic onClick={start}>
                <ChefHat size={21} aria-hidden="true" />
                Start cooking
              </Key>
              <AddKey r={r} label />
              <Share r={r} />
            </div>
          </div>
        </div>
      </header>

      <div className="rk-cook tx-on-ink" ref={cook}>
        <div className="tx-wrap rk-cook__in">
          <Ingredients r={r} n={n} setN={setN} />
          <Method r={r} n={n} awake={awake} setAwake={setAwake} />
        </div>
      </div>

      <section className="rk-after tx-on-ink" aria-labelledby="next-t">
        <div className="tx-wrap">
          <Shelf list={more} label="Cook this next">
            <h2 id="next-t" className="tx-h2">
              Cook this next
            </h2>
          </Shelf>
          <h2 className="tx-h2 rk-after__lists">More like this</h2>
          <RecipeTiles slugs={listsWith(r).slice(0, 6)} />
          {goals.length > 0 && (
            <div className="rk-goals">
              <p>Goes well with a plan for</p>
              <ul>
                {goals.map((g) => (
                  <li key={g.id}>
                    <PageLink to={g.page}>
                      {GOAL_SAY[g.id]}
                      <ArrowRight size={17} aria-hidden="true" />
                    </PageLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default function Recipe() {
  const { slug } = useRouter();
  const r = useItem(load, slug);
  useEffect(() => {
    if (r) setMeta({ ...recipeMeta(r), path: pathFor("recipe", slug), hidden: r.draft });
    else if (r === null) setMeta({ ...PAGES["not-found"], path: pathFor("recipe", slug) });
  }, [r, slug]);

  if (r === null) return <NotFound />;
  if (!r)
    return (
      <div className="tx-page-wait" role="status">
        <span aria-hidden="true" />
        <p className="tx-sr">Loading</p>
      </div>
    );
  return (
    <GoalPage key={slug} theme="recipes" sources={[]} ask={{ message: `Hi Transformica, I'm cooking your ${r.title} and I'd like a coach to plan my meals.` }}>
      <Notes />
      <Dish r={r} />
      <GoalClosing title="One good dish is a start. A plan is every meal." body="Your coach works out how much protein you need, plans the week around what your family cooks, and keeps you to it." />
      <div className="rk-float">
        <TimerPills />
        <DayDock diet="" />
      </div>
    </GoalPage>
  );
}
