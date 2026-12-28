// A dish on a shelf: its 3D picture (or photo) inside a ring that shows how much
// of an hour it takes, the way the app shows a day as rings.
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Flame, Plus } from "lucide-react";
import { DIETS } from "../data/recipeFilters.js";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { toggleDish, useDay } from "../lib/myDay.js";
import { mealWords, photoOf } from "../lib/recipes.js";
import { PageLink } from "../lib/router.jsx";
import { useNearViewport } from "../lib/useNearViewport.js";

/** The square-and-dot mark from Indian food packets, with the diet in words. */
export function DietMark({ diet, words = true }) {
  const d = DIETS.find((x) => x.id === diet);
  return (
    <span className="rk-diet" style={{ "--d": d.color }} role={words ? undefined : "img"} aria-label={words ? undefined : d.label}>
      <i aria-hidden="true" data-shape={diet === "nonveg" ? "triangle" : "dot"} />
      {words && d.label}
    </span>
  );
}

/** An hour as a ring, with this many minutes of it lit. */
export function TimeRing({ minutes }) {
  const id = useId();
  return (
    <svg className="rk-ring" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFC24B" />
          <stop offset="1" stopColor="#FF6B35" />
        </linearGradient>
      </defs>
      <circle className="rk-ring__track" cx="50" cy="50" r="45" />
      <circle className="rk-ring__ticks" cx="50" cy="50" r="45" pathLength="60" />
      <circle className="rk-ring__arc" cx="50" cy="50" r="45" pathLength="60" stroke={`url(#${id})`} strokeDasharray={`${Math.min(60, minutes)} 60`} />
    </svg>
  );
}

const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
/** What a picture loads: nothing until the visitor is near. Left to itself a
 *  browser on a slow line fetches pictures from several screens further down,
 *  ahead of the dish being looked at. */
export const whenNear = (near, src) => ({ src: near ? src : BLANK, fetchPriority: "low" });

export function DishPicture({ r, big = false, eager = false, near = true, className = "" }) {
  return <img className={`${r.photo ? "rk-photo" : "rk-art"} ${className}`} {...(eager ? { src: photoOf(r, big), fetchPriority: "high" } : whenNear(near, photoOf(r, big)))} alt="" width={big ? 900 : 460} height={big ? 900 : 460} loading={eager ? "eager" : "lazy"} decoding="async" draggable="false" />;
}

/** The picture hops over to "My day" when a dish is added. */
function fly(from) {
  const img = from?.querySelector("img");
  const to = document.querySelector("[data-day-dock]");
  if (!img || !to || prefersReducedMotion() || !img.animate) return;
  const [a, b] = [img.getBoundingClientRect(), to.getBoundingClientRect()];
  const copy = img.cloneNode();
  Object.assign(copy.style, { position: "fixed", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: 0, zIndex: 1500, pointerEvents: "none", transform: "none" });
  document.body.append(copy);
  const [x, y] = [b.left + 34 - (a.left + a.width / 2), b.top + b.height / 2 - (a.top + a.height / 2)];
  copy
    .animate(
      [
        { transform: "translate(0, 0) scale(1) rotate(0)", easing: "cubic-bezier(.3, 0, .6, 1)" },
        { transform: `translate(${x * 0.35}px, ${Math.min(y * 0.2, 0) - 70}px) scale(.8) rotate(-14deg)`, offset: 0.35, easing: "cubic-bezier(.4, 0, .8, .6)" },
        { transform: `translate(${x}px, ${y}px) scale(.16) rotate(30deg)`, opacity: 0.9 },
      ],
      { duration: 620 },
    )
    .finished.finally(() => copy.remove());
}

/** Puts a dish in "My day", or takes it out again. */
export function AddKey({ r, label = false }) {
  const { picks } = useDay();
  const on = picks.includes(r.slug);
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return undefined;
    const t = window.setTimeout(() => setFull(false), 2600);
    return () => window.clearTimeout(t);
  }, [full]);
  return (
    <button
      type="button"
      className={`rk-add ${label ? "rk-add--wide" : ""}`}
      aria-pressed={on}
      aria-label={label ? undefined : `${r.title}: ${on ? "in my day" : "add to my day"}`}
      onClick={(e) => {
        tapHaptic(10);
        const ok = toggleDish(r.slug);
        setFull(!ok);
        if (ok && !on) fly(e.currentTarget.closest("[data-dish]"));
      }}
    >
      {on ? <Check size={20} strokeWidth={3} aria-hidden="true" /> : <Plus size={21} strokeWidth={2.8} aria-hidden="true" />}
      {label && (on ? "In my day" : "Add to my day")}
      {full && (
        <span className="rk-add__full" role="status">
          Your day is full. Take a dish out first.
        </span>
      )}
    </button>
  );
}

/** Protein as the app shows it: a bar that fills. A full bar is 55 g. */
export function ProteinBar({ r }) {
  return (
    <p className="rk-protein tx-num">
      <span className="rk-protein__bar" aria-hidden="true">
        <i style={{ "--p": Math.min(1, r.per.protein / 55) }} />
      </span>
      <b>{r.per.protein} g protein</b>
      <span>{r.per.kcal} kcal</span>
    </p>
  );
}

export function ShelfDish({ r, level = 3, near = true }) {
  const Title = `h${level}`;
  return (
    <article className="rk-dish" data-dish>
      <div className="rk-dish__halo">
        <TimeRing minutes={r.minutes} />
        <DishPicture r={r} near={near} />
        <span className="rk-min tx-num">
          <Flame size={14} strokeWidth={2.6} aria-hidden="true" />
          {r.minutes} min
        </span>
      </div>
      <div className="rk-dish__tag">
        <p className="rk-dish__when">
          <DietMark diet={r.diet} words={false} />
          {mealWords(r)}
        </p>
        <Title className="rk-dish__title">
          <PageLink to="recipe" slug={r.slug}>
            {r.title}
          </PageLink>
        </Title>
        {r.wait && <p className="rk-dish__wait">Plus {r.wait}</p>}
        {r.draft && <p className="rk-dish__wait">Draft, only on this computer</p>}
        <ProteinBar r={r} />
      </div>
      <AddKey r={r} />
    </article>
  );
}

/** Dishes standing on a shelf that slides sideways, or all of them at once. */
export function Shelf({ list, level = 3, label, open = false, children }) {
  const row = useRef(null);
  const near = useNearViewport(row, "500px");
  const [ends, setEnds] = useState([true, true]);
  useEffect(() => {
    const el = row.current;
    if (!el) return undefined;
    const look = () => setEnds([el.scrollLeft < 8, el.scrollLeft > el.scrollWidth - el.clientWidth - 8]);
    look();
    el.addEventListener("scroll", look, { passive: true });
    const ro = new ResizeObserver(look);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", look);
      ro.disconnect();
    };
  }, [list, open]);
  const slide = (way) => row.current.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  return (
    <div className="rk-shelf" data-open={open}>
      {(children || !ends[0] || !ends[1]) && (
        <div className="rk-shelf__top">
          {children}
          {!open && !(ends[0] && ends[1]) && (
            <div className="rk-shelf__keys">
              <button type="button" aria-label={`${label}: back`} disabled={ends[0]} onClick={() => slide(-1)}>
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <button type="button" aria-label={`${label}: more`} disabled={ends[1]} onClick={() => slide(1)}>
                <ChevronRight size={22} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
      <div className="rk-shelf__board">
        <ul ref={row} aria-label={label}>
          {list.map((r) => (
            <li key={r.slug}>
              <ShelfDish r={r} level={level} near={near} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
