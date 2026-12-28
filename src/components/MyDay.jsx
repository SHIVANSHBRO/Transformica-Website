// "My day": the dishes someone picks, and the app's protein ring filling up as
// they do. It stays in the browser, and travels only in the message they send.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronUp, MessageCircle, Minus, Plus, Shuffle, X } from "lucide-react";
import recipes from "virtual:recipes";
import { whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { GOAL, setGoal, setPicks, toggleDish, useDay } from "../lib/myDay.js";
import { eats } from "../lib/recipes.js";
import { PageLink, useRouter } from "../lib/router.jsx";
import { Key } from "./Key.jsx";
import { DishPicture } from "./RecipeCard.jsx";

const ORDER = ["breakfast", "drink", "lunch", "snack", "dinner"];
const SLOTS = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["snack", "Snack"], ["dinner", "Dinner"]];
const inOrder = (a, b) => ORDER.indexOf(a.meals[0]) - ORDER.indexOf(b.meals[0]);
const kcalText = (n) => n.toLocaleString("en-IN");

/** What's in the day, its totals and the message a coach would get. */
export function useMyDay() {
  const { picks, goal } = useDay();
  return useMemo(() => {
    const list = picks.map((s) => recipes.find((r) => r.slug === s)).filter(Boolean);
    const protein = list.reduce((a, r) => a + r.per.protein, 0);
    const kcal = list.reduce((a, r) => a + r.per.kcal, 0);
    const lines = list.length ? [`My day from your recipes: ${list.map((r) => `${r.title} (${r.per.protein} g)`).join(", ")}.`, `That's ${protein} g protein and ${kcalText(kcal)} kcal. I'm aiming for ${goal} g protein.`] : [];
    return { list, protein, kcal, goal, lines };
  }, [picks, goal]);
}
const sendDay = (d) => whatsappLink(["Hi Transformica, can a coach tell me if this day of food suits me?", "", ...d.lines].join("\n"));

function Ring({ protein, goal, size = 100 }) {
  const id = useId();
  const part = Math.min(1, protein / goal);
  return (
    <svg className="rk-goal" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" data-full={part >= 1}>
      <defs>
        <linearGradient id={id} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5EE6B8" />
          <stop offset="1" stopColor="#17C98F" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="43" fill="none" stroke="#1A2142" strokeWidth="11" />
      <circle className="rk-goal__arc" cx="50" cy="50" r="43" fill="none" stroke={`url(#${id})`} strokeWidth="11" strokeLinecap="round" pathLength="100" strokeDasharray={`${part * 100} 100`} transform="rotate(-90 50 50)" style={{ opacity: part ? 1 : 0 }} />
    </svg>
  );
}

/** Numbers count up or down to their new value. */
function Count({ to }) {
  const [n, setN] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    if (from.current === to) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = to;
      setN(to);
      return undefined;
    }
    const [a, t0] = [from.current, performance.now()];
    let raf = requestAnimationFrame(function step(t) {
      const k = Math.min(1, (t - t0) / 520);
      from.current = Math.round(a + (to - a) * (1 - (1 - k) ** 3));
      setN(from.current);
      if (k < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return kcalText(n);
}

/** Four dishes, one a meal, that come close to the goal and aren't all made of the same thing. */
function pickDay(goal, diet, keep) {
  const pool = recipes.filter((r) => eats(r, diet));
  const by = Object.fromEntries(SLOTS.map(([m]) => [m, pool.filter((r) => r.meals.includes(m))]));
  let best = null;
  for (let i = 0; i < 260; i++) {
    const day = [];
    for (const [m] of SLOTS) {
      const from = by[m].filter((r) => !day.includes(r));
      if (from.length) day.push(from[Math.floor(Math.random() * from.length)]);
    }
    const sum = day.reduce((a, r) => a + r.per.protein, 0);
    const kinds = new Set(day.map((r) => r.made)).size;
    const again = day.filter((r) => keep.includes(r.slug)).length;
    const off = (sum < goal ? (goal - sum) * 1.6 : sum - goal) + (4 - kinds) * 5 + again * 9 + day.reduce((a, r) => a + r.minutes, 0) / 30;
    if (!best || off < best.off) best = { off, day };
  }
  return best.day.map((r) => r.slug);
}

/** The ring, the dishes and the key that sends them. */
export function DayPanel({ diet = "" }) {
  const d = useMyDay();
  const done = d.protein >= d.goal;
  const slots = SLOTS.filter(([m]) => !d.list.some((r) => r.meals.includes(m)) && d.list.length < 4).slice(0, Math.max(0, 4 - d.list.length));
  return (
    <div className="rk-day">
      <div className="rk-day__sum">
        <div className="rk-day__ring" role="img" aria-label={`${d.protein} of ${d.goal} grams of protein`}>
          <Ring protein={d.protein} goal={d.goal} />
          <p aria-hidden="true">
            <b className="tx-num">
              <Count to={d.protein} />
            </b>
            <span>of {d.goal} g</span>
          </p>
        </div>
        <p className="rk-day__say" aria-live="polite">
          {!d.list.length ? "Protein ring" : done ? "Ring closed. Nice day." : `${d.goal - d.protein} g to go`}
        </p>
        <div className="rk-day__goal" role="group" aria-label="My protein goal">
          <button type="button" aria-label="10 grams less" disabled={d.goal <= GOAL.from} onClick={() => setGoal(d.goal - GOAL.step)}>
            <Minus size={18} aria-hidden="true" />
          </button>
          <span className="tx-num">
            Goal <b>{d.goal} g</b>
          </span>
          <button type="button" aria-label="10 grams more" disabled={d.goal >= GOAL.to} onClick={() => setGoal(d.goal + GOAL.step)}>
            <Plus size={18} aria-hidden="true" />
          </button>
        </div>
        <PageLink className="rk-link" to="protein-calculator">
          What's my goal?
        </PageLink>
      </div>
      <div className="rk-day__list">
        <ul>
          {[...d.list].sort(inOrder).map((r) => (
            <li key={r.slug} className="rk-day__dish">
              <DishPicture r={r} />
              <div>
                <PageLink to="recipe" slug={r.slug}>
                  {r.title}
                </PageLink>
                <span className="tx-num">
                  {r.per.protein} g, {r.per.kcal} kcal
                </span>
              </div>
              <button type="button" aria-label={`Take out ${r.title}`} onClick={() => toggleDish(r.slug)}>
                <X size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
          {slots.map(([m, name]) => (
            <li key={m} className="rk-day__empty">
              <i aria-hidden="true" />
              {name}
            </li>
          ))}
        </ul>
        <div className="rk-day__keys">
          <Key
            variant="ink"
            onClick={() => {
              tapHaptic(12);
              setPicks(pickDay(d.goal, diet, d.list.map((r) => r.slug)));
            }}
          >
            <Shuffle size={18} aria-hidden="true" />
            {d.list.length ? "Try another day" : "Fill it for me"}
          </Key>
          {d.list.length > 0 && (
            <Key haptic href={sendDay(d)} external>
              <MessageCircle size={19} aria-hidden="true" />
              Send it to a coach
            </Key>
          )}
        </div>
        {d.list.length > 0 && (
          <p className="rk-day__fine tx-num">
            {kcalText(d.kcal)} kcal in all, one serving of each. Some recipes don't count the roti or rice beside them.
          </p>
        )}
      </div>
    </div>
  );
}

/** True while the ring itself, or the end of the page, is on screen. */
function useRingInView(page, slug) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    setSeen(false);
    const on = new Set();
    const io = new IntersectionObserver(
      (list) => {
        for (const e of list) e.isIntersecting ? on.add(e.target) : on.delete(e.target);
        setSeen(on.size > 0);
      },
      { rootMargin: "-120px 0px -140px 0px" },
    );
    document.querySelectorAll("#my-day, #talk, .foot").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [page, slug]);
  return seen;
}

/** A small bar with the ring, once something is in the day. It opens the whole day. */
export function DayDock({ diet }) {
  const d = useMyDay();
  const box = useRef(null);
  const { page, slug } = useRouter();
  const some = d.list.length > 0;
  const on = !useRingInView(page, slug) && some;
  useEffect(() => box.current?.close(), [page, slug]);
  useEffect(() => {
    if (!some) box.current?.close();
  }, [some]);
  return (
    <>
      <button type="button" className="rk-dock" data-day-dock data-on={on} inert={!on} onClick={() => box.current.showModal()}>
        <Ring protein={d.protein} goal={d.goal} size={46} />
        <span className="tx-num">
          <b>
            {d.protein} of {d.goal} g
          </b>
          My day, {d.list.length} {d.list.length === 1 ? "dish" : "dishes"}
        </span>
        <span className="rk-dock__pics" aria-hidden="true">
          {d.list.slice(-3).map((r) => (
            <DishPicture key={r.slug} r={r} eager />
          ))}
        </span>
        <ChevronUp size={20} aria-hidden="true" />
      </button>
      <dialog ref={box} className="rk-sheet tx-on-ink" aria-label="My day" onClick={(e) => e.target === box.current && box.current.close()}>
        <div>
          <div className="rk-sheet__top">
            <h2 className="tx-h3">My day</h2>
            <button type="button" aria-label="Close" onClick={() => box.current.close()}>
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <DayPanel diet={diet} />
        </div>
      </dialog>
    </>
  );
}
