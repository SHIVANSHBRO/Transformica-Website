import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight, Clock, RefreshCw, Search, X } from "lucide-react";
import recipes from "virtual:recipes";
import { Key } from "../components/Key.jsx";
import { LiveDish } from "../components/LiveDish.jsx";
import { DayDock, DayPanel, useMyDay } from "../components/MyDay.jsx";
import { AddKey, DietMark, ProteinBar, Shelf, whenNear } from "../components/RecipeCard.jsx";
import { RecipeTiles } from "../components/RecipeTiles.jsx";
import { TimerDial } from "../components/TimerDial.jsx";
import { TimerPills } from "../components/Timers.jsx";
import { EATS, GOOD_FOR, MADE_WITH, MEALS, SHELVES, TIME_MAX } from "../data/recipeFilters.js";
import { ASKS } from "../goals/asks.js";
import { GoalClosing } from "../goals/coach.jsx";
import { AskKey, GoalPage, useNote } from "../goals/parts.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { NO_FILTERS, SORTS, countFor, filtersFrom, filtersTo, find, spread } from "../lib/recipes.js";
import { warm } from "../lib/pageLoaders.js";
import { PageLink, query } from "../lib/router.jsx";
import { useNearViewport } from "../lib/useNearViewport.js";
import "../styles/recipes.css";

const PAGE = 24;
let kept = { search: "", many: PAGE, open: "" }; // what was open further down, for the Back button
const glide = (el) => el?.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
const labelOf = (list, id) => list.find((o) => o.id === id)?.label;

/** Keys in a row, where pressing the lit one lets go of it. */
function Keys({ label, options, value, onPick, any }) {
  return (
    <div className="rk-keys" role="group" aria-label={label}>
      <span className="rk-keys__label" aria-hidden="true">
        {label}
      </span>
      <div>
        {[{ id: "", label: any }, ...options].map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => (tapHaptic(8), onPick(value === o.id ? "" : o.id))}>
            {o.mark && <DietMark diet={o.mark} words={false} />}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── the timer ─────────────────────────────────────────────────────────── */
/** What fits in the time, starting with dishes that use most of it. */
function fitting(f, mins) {
  const list = find(recipes, { ...f, q: "", made: "", sort: "protein", time: mins < TIME_MAX ? String(mins) : "" });
  const near = (r) => Math.min(3, Math.floor((mins - r.minutes) / (mins < 30 ? 5 : 10)));
  return [0, 1, 2, 3].flatMap((k) => {
    const band = list.filter((r) => near(r) === k);
    return spread(band, band.length);
  });
}

function Opening({ f, set, mins, setMins, seeAll }) {
  const [turn, setTurn] = useState(0);
  const list = useMemo(() => fitting(f, mins), [f, mins]);
  const r = list[turn % Math.max(1, list.length)];
  const pick = (part) => {
    setTurn(0);
    set(part);
  };
  // the dish on the stove is the likeliest next page: have it ready
  const slug = r?.slug;
  useEffect(() => {
    if (!slug) return undefined;
    const id = window.setTimeout(() => warm("recipe", slug), 500);
    return () => window.clearTimeout(id);
  }, [slug]);
  return (
    <header className="rk-hero tx-on-ink">
      <div className="tx-wrap rk-hero__in">
        <div className="rk-hero__say">
          <h1 className="tx-h1">High-protein Indian recipes, by the minute.</h1>
          <p className="tx-lede">How long have you got? Turn the timer and get a dish that fits, with its protein and calories already worked out.</p>
        </div>
        <div className="rk-hero__dial">
          <TimerDial
            value={mins}
            onChange={(m) => {
              setTurn(0);
              setMins(m);
            }}
          >
            {r && <LiveDish r={r} />}
          </TimerDial>
        </div>
        <div className="rk-hero__pick">
          {r ? (
            <div className="rk-serve" data-dish>
              {/* the picture that hops into My day */}
              <img className="rk-serve__pic" src={r.photo ?? `/recipes/art/${r.art}.webp`} alt="" aria-hidden="true" />
              <div className="rk-serve__say" aria-live="polite" key={r.slug}>
                <p className="rk-serve__meta">
                  <span className="rk-serve__time tx-num">
                    <Clock size={16} strokeWidth={2.4} aria-hidden="true" />
                    {r.minutes} min{r.wait && `, plus ${r.wait}`}
                  </span>
                  <DietMark diet={r.diet} />
                </p>
                <h2>
                  <PageLink to="recipe" slug={r.slug}>
                    {r.title}
                  </PageLink>
                </h2>
                <ProteinBar r={r} />
              </div>
              <div className="rk-serve__keys" id="hero-ctas">
                <Key size="lg" haptic to="recipe" slug={r.slug}>
                  Cook this
                  <ArrowRight size={19} aria-hidden="true" />
                </Key>
                <button type="button" className="rk-swap" disabled={list.length < 2} onClick={() => (tapHaptic(8), setTurn(turn + 1))}>
                  <RefreshCw size={18} aria-hidden="true" style={{ "--turn": turn }} />
                  <span>
                    Another<span> one</span>
                  </span>
                </button>
                <AddKey r={r} />
              </div>
            </div>
          ) : (
            <div className="rk-serve" id="hero-ctas">
              <h2>Nothing that fast yet.</h2>
              <p>Give it five more minutes, or change what you eat.</p>
              <Key haptic onClick={() => pick({ meal: "", eats: "", good: "" })}>
                Clear my choices
              </Key>
            </div>
          )}
          <Keys label="For" any="Anything" options={MEALS} value={f.meal} onPick={(meal) => pick({ meal })} />
          <Keys label="I eat" any="Everything" options={EATS} value={f.eats} onPick={(eats) => pick({ eats })} />
          {list.length > 1 && (
            <button type="button" className="rk-all" onClick={seeAll}>
              {mins < TIME_MAX ? `See all ${list.length} that fit in ${mins} minutes` : `See all ${list.length}`}
              <ArrowDown size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

/* ─── the shelves ───────────────────────────────────────────────────────── */
function Pantry({ f, toggle }) {
  const box = useRef(null);
  const near = useNearViewport(box, "300px");
  return (
    <div className="rk-pantry" ref={box} role="group" aria-label="What's in the kitchen?">
      {MADE_WITH.map((m) => {
        const left = countFor(recipes, f, "made", m.id);
        const on = f.made === m.id;
        return (
          <button key={m.id} type="button" aria-pressed={on} disabled={!left && !on} onClick={() => toggle("made", m.id)}>
            <img {...whenNear(near, `/recipes/art/pantry-${m.id}.webp`)} alt="" width="460" height="460" loading="lazy" decoding="async" draggable="false" />
            <b>{m.label}</b>
            <span className="tx-num">
              {left} {left === 1 ? "dish" : "dishes"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Band({ shelf, from, list, open, setOpen }) {
  const max = shelf.max;
  return (
    <section className="rk-band" aria-labelledby={`shelf-${shelf.id}`} data-open={open}>
      <div className="rk-band__clock" aria-hidden="true" style={{ "--from": from / 60, "--to": max / 60 }}>
        <b className="tx-num">{max}</b>
        <span>min</span>
      </div>
      <div className="rk-band__say">
        <h3 className="tx-h3" id={`shelf-${shelf.id}`}>
          {shelf.title}
        </h3>
        <p>{shelf.note}</p>
      </div>
      <Shelf list={list} level={4} label={shelf.title} open={open}>
        {list.length > 3 && (
          <button type="button" className="rk-more" aria-expanded={open} onClick={setOpen}>
            {open ? "Back to one shelf" : `Show all ${list.length}`}
          </button>
        )}
      </Shelf>
    </section>
  );
}

/** What's been picked goes into the message to a coach. */
function Notes({ f }) {
  const note = useNote();
  const { lines } = useMyDay();
  const day = lines.join("\n");
  const want = [labelOf(EATS, f.eats), labelOf(MEALS, f.meal)?.toLowerCase(), f.made && `with ${labelOf(MADE_WITH, f.made).toLowerCase()}`, f.good && `for ${labelOf(GOOD_FOR, f.good)}`, f.time && `in ${f.time} minutes`].filter(Boolean).join(", ");
  useEffect(() => note("day", day), [note, day]);
  useEffect(() => note("want", want && `I was looking for: ${want}.`), [note, want]);
  return null;
}

export default function Recipes() {
  const [f, setF] = useState(() => filtersFrom(query()));
  const [mins, setMins] = useState(() => Number(f.time) || 15);
  const same = kept.search === filtersTo(f);
  const [many, setMany] = useState(() => (same ? kept.many : PAGE));
  const [open, setOpen] = useState(() => (same ? kept.open : ""));
  const shelves = useRef(null);
  const list = useMemo(() => find(recipes, f), [f]);
  const set = (part) => {
    setMany(PAGE);
    setOpen("");
    setF((was) => ({ ...was, ...part }));
  };
  const toggle = (key, id) => {
    tapHaptic(8);
    set({ [key]: f[key] === id ? "" : id });
  };
  useEffect(() => {
    kept = { search: filtersTo(f), many, open };
  }, [f, many, open]);
  // the address always matches what's on screen, so it can be shared
  useEffect(() => {
    const id = window.setTimeout(() => {
      const want = window.location.pathname + filtersTo(f);
      if (want !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, "", want);
    }, 200);
    return () => window.clearTimeout(id);
  }, [f]);

  const active = [["meal", MEALS], ["eats", EATS], ["made", MADE_WITH], ["good", GOOD_FOR]].flatMap(([key, options]) => (f[key] ? [{ key, label: labelOf(options, f[key]) }] : []));
  if (f.time) active.push({ key: "time", label: `Up to ${f.time} min` });
  if (f.q.trim()) active.push({ key: "q", label: `"${f.q.trim()}"` });
  const shelved = !f.sort && !f.q.trim() && list.length > 12;
  const bands = SHELVES.map((s, i) => ({ s, from: SHELVES[i - 1]?.max ?? 0 })).map((b) => ({ ...b, list: list.filter((r) => r.minutes > b.from && r.minutes <= b.s.max) })).filter((b) => b.list.length);

  return (
    <GoalPage theme="recipes" sources={[]} ask={{ message: ASKS.recipes }}>
      <Notes f={f} />
      <Opening
        f={f}
        set={set}
        mins={mins}
        setMins={(m) => {
          setMins(m);
          if (f.time) set({ time: m < TIME_MAX ? String(m) : "" });
        }}
        seeAll={() => {
          set({ time: mins < TIME_MAX ? String(mins) : "" });
          glide(shelves.current);
        }}
      />

      <section className="rk-main tx-on-ink" id="shelves" ref={shelves} aria-labelledby="shelves-t">
        <div className="tx-wrap">
          <div className="rk-main__top">
            <h2 className="tx-h2" id="shelves-t">
              {recipes.length} dishes, shelved by the clock.
            </h2>
            <label className="rk-search">
              <Search size={21} aria-hidden="true" />
              <span className="tx-sr">Search dishes or ingredients</span>
              <input
                type="search"
                value={f.q}
                maxLength={60}
                placeholder="Try palak, anda or dosa"
                autoComplete="off"
                enterKeyHint="search"
                onChange={(e) => set({ q: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
              />
            </label>
          </div>

          <h3 className="rk-ask">What's in the kitchen?</h3>
          <Pantry f={f} toggle={toggle} />

          <div className="rk-good" role="group" aria-label="Good for">
            <h3 className="rk-ask" aria-hidden="true">
              Good for
            </h3>
            <div>
              {GOOD_FOR.map((o) => {
                const left = countFor(recipes, f, "good", o.id);
                const on = f.good === o.id;
                return (
                  <button key={o.id} type="button" aria-pressed={on} disabled={!left && !on} onClick={() => toggle("good", o.id)}>
                    {o.label}
                    <span className="tx-num">{left}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rk-bar">
            <p aria-live="polite" className="tx-num">
              <b>{list.length}</b> {list.length === 1 ? "dish" : "dishes"}
            </p>
            {active.length > 0 && (
              <ul aria-label="Filters in use">
                {active.map((a) => (
                  <li key={a.key}>
                    <button type="button" onClick={() => set({ [a.key]: "" })} aria-label={`Remove ${a.label}`}>
                      {a.label}
                      <X size={15} strokeWidth={2.6} aria-hidden="true" />
                    </button>
                  </li>
                ))}
                {active.length > 1 && (
                  <li>
                    <button type="button" className="rk-bar__clear" onClick={() => set({ ...NO_FILTERS })}>
                      Clear all
                    </button>
                  </li>
                )}
              </ul>
            )}
            <label className="rk-sort">
              <span>Sort by</span>
              <select value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="rk-room">
          <div className="tx-wrap">
            {shelved ? (
              bands.map((b, i) => (
                <div key={b.s.id}>
                  <Band shelf={b.s} from={b.from} list={b.list} open={open === b.s.id} setOpen={() => setOpen(open === b.s.id ? "" : b.s.id)} />
                  {i === Math.min(2, bands.length - 1) && (
                    <div className="gp-nudge rk-nudge">
                      <p>Tell a coach what's in your kitchen and they'll plan your week from these shelves.</p>
                      <AskKey extra="Can a coach plan a week of meals from what I have at home?">Ask a coach</AskKey>
                    </div>
                  )}
                </div>
              ))
            ) : list.length ? (
              <>
                <Shelf list={list.slice(0, many)} label="Dishes that match" open />
                {list.length > many && (
                  <div className="rk-next">
                    <p className="tx-num">
                      Showing {many} of {list.length}
                    </p>
                    <Key variant="ink" onClick={() => setMany(many + PAGE)}>
                      Show {Math.min(PAGE, list.length - many)} more
                    </Key>
                  </div>
                )}
              </>
            ) : (
              <div className="rk-none">
                <i aria-hidden="true" />
                <h3 className="tx-h3">That shelf is empty.</h3>
                <p>Take one filter off. Or tell a coach the dish you love, and they'll show you how to fit it in.</p>
                <div>
                  <Key onClick={() => set({ ...NO_FILTERS })}>Show all dishes</Key>
                  <AskKey variant="ink" extra={f.q.trim() ? `I couldn't find a recipe for "${f.q.trim()}".` : undefined}>
                    Ask a coach
                  </AskKey>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rk-after rk-after--lists tx-on-ink" id="lists" aria-labelledby="lists-t">
        <div className="tx-wrap">
          <h2 className="tx-h2" id="lists-t">
            Ready-made lists
          </h2>
          <RecipeTiles />
        </div>
      </section>

      <section className="rk-mine tx-on-ink" id="my-day" aria-labelledby="my-day-t">
        <div className="tx-wrap">
          <div className="rk-mine__say">
            <h2 className="tx-h2" id="my-day-t">
              Four dishes can close your protein ring.
            </h2>
            <p className="tx-lede">Press + on any dish, or let us fill the day. In the app, the ring fills as you log your meals.</p>
          </div>
          <DayPanel diet={f.eats} />
        </div>
      </section>

      <GoalClosing title="Want a week of this, made for you?" body="Your coach works out your protein, plans meals from what your family already cooks, and changes them when a week doesn't go to plan." />
      <div className="rk-float">
        <TimerPills />
        <DayDock diet={f.eats} />
      </div>
    </GoalPage>
  );
}
