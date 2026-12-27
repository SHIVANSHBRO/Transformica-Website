import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, MessageCircle, Search, X } from "lucide-react";
import recipes from "virtual:recipes";
import { Key } from "../components/Key.jsx";
import { RecipeCard } from "../components/RecipeCard.jsx";
import { DIETS, GOOD_FOR, MEALS, TIMES } from "../data/recipeFilters.js";
import { whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { NO_FILTERS, SORTS, countFor, filtersFrom, filtersTo, find } from "../lib/recipes.js";
import "../styles/recipes.css";

const PAGE = 24;
let kept = { search: "", many: PAGE }; // how far down the list was open, for the Back button

/* ─── the masala dabba: seven quick filters ─────────────────────────────── */
// `seeds` draws whole spices, the rest are ground
const CUPS = [
  { key: "good", id: "high-protein", label: "High protein", spice: ["#F6C443", "#D98E12"], ink: "#2B1D00" },
  { key: "meal", id: "breakfast", label: "Breakfast", spice: ["#E3BF8E", "#BE8E57"], seeds: "#6B431C", ink: "#1E1206" },
  { key: "meal", id: "lunch", label: "Lunch", spice: ["#C9C27A", "#918A3F"], ink: "#1C1A05" },
  { key: "meal", id: "dinner", label: "Dinner", spice: ["#CF4227", "#96220F"], ink: "#FFFFFF" },
  { key: "time", id: "15", label: "Under 15 min", spice: ["#4A3B36", "#2A1F1C"], seeds: "#120B09", ink: "#FFFFFF" },
  { key: "meal", id: "snack", label: "Snacks", spice: ["#A2592B", "#743813"], ink: "#FFFFFF" },
  { key: "meal", id: "drink", label: "Drinks", spice: ["#CFDFA0", "#9BB565"], seeds: "#567028", ink: "#12200A" },
];
// the same scatter on every visit
const SCATTER = Array.from({ length: 46 }, (_, i) => {
  const a = i * 2.39996;
  const r = 5 + 41 * Math.sqrt((i + 0.5) / 46);
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a), (i * 67) % 180];
});

function Dabba({ f, toggle }) {
  return (
    <div className="rc-dabba" role="group" aria-label="Quick filters">
      {CUPS.map((c, i) => {
        const on = f[c.key] === c.id;
        const left = countFor(recipes, f, c.key, c.id);
        return (
          <button
            key={c.id}
            type="button"
            className="rc-cup"
            style={{ "--i": i, "--ink": c.ink }}
            aria-pressed={on}
            disabled={!left && !on}
            onClick={() => toggle(c.key, c.id)}
          >
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <defs>
                <radialGradient id={`cup-${i}`} cx=".38" cy=".32" r=".8">
                  <stop offset="0" stopColor={c.spice[0]} />
                  <stop offset="1" stopColor={c.spice[1]} />
                </radialGradient>
              </defs>
              <circle cx="50" cy="50" r="48" fill={`url(#cup-${i})`} />
              {SCATTER.map(([x, y, r], n) =>
                c.seeds && Math.abs(y - 50) < 11 ? null : c.seeds ? (
                  <ellipse key={n} cx={x} cy={y} rx="3.4" ry="1.3" fill={c.seeds} opacity=".5" transform={`rotate(${r} ${x} ${y})`} />
                ) : n % 2 ? (
                  <circle key={n} cx={x} cy={y} r="1" fill={n % 4 === 1 ? "#fff" : "#000"} opacity=".16" />
                ) : null,
              )}
            </svg>
            <span className="rc-cup__label">{c.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ─── a row of choices ──────────────────────────────────────────────────── */
function Row({ name, label, options, f, toggle }) {
  return (
    <div className="rc-row" role="group" aria-label={label}>
      <span className="rc-row__label" aria-hidden="true">
        {label}
      </span>
      <div>
        {options.map((o) => {
          const on = f[name] === o.id;
          const left = countFor(recipes, f, name, o.id);
          return (
            <button key={o.id} type="button" className="rc-chip" aria-pressed={on} disabled={!left && !on} onClick={() => toggle(name, o.id)}>
              {o.label}
              <span className="tx-num" aria-label={`${left} recipes`}>
                {left}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Soon() {
  return (
    <div className="tx-wrap rc-soon">
      <h2 className="tx-h2">The first recipes are on the stove.</h2>
      <p className="tx-lede">Until they're here, work out how much protein you need, or tell a coach what's in your kitchen.</p>
      <div>
        <Key size="lg" to="protein-calculator">
          Open the protein calculator
        </Key>
        <Key size="lg" variant="light" href={whatsappLink("Hi Transformica, can you suggest a high-protein Indian meal for me?")} external>
          <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
          Ask a coach
        </Key>
      </div>
    </div>
  );
}

export default function Recipes() {
  const [f, setF] = useState(() => filtersFrom(window.location.search));
  const [many, setMany] = useState(() => (kept.search === filtersTo(f) ? kept.many : PAGE));
  const results = useRef(null);
  const list = useMemo(() => find(recipes, f), [f]);
  const set = (part) => {
    setMany(PAGE);
    setF((was) => ({ ...was, ...part }));
  };
  const toggle = (key, id) => {
    tapHaptic(8);
    set({ [key]: f[key] === id ? "" : id });
  };
  useEffect(() => {
    kept = { search: filtersTo(f), many };
  }, [f, many]);
  // the address always matches what's on screen, so it can be shared
  useEffect(() => {
    const id = window.setTimeout(() => {
      const want = window.location.pathname + filtersTo(f);
      if (want !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, "", want);
    }, 200);
    return () => window.clearTimeout(id);
  }, [f]);

  const active = [
    ["meal", MEALS],
    ["good", GOOD_FOR],
    ["diet", DIETS],
    ["time", TIMES],
  ].flatMap(([key, options]) => (f[key] ? [{ key, label: options.find((o) => o.id === f[key]).label }] : []));
  if (f.q.trim()) active.push({ key: "q", label: `"${f.q.trim()}"` });

  return (
    <div className="rc">
      <header className="rc-hero">
        <div className="tx-wrap rc-hero__in">
          <div>
            <h1 className="tx-h1">What are you cooking?</h1>
            <p className="tx-lede">
              Indian food with the protein and calories already worked out.
              {recipes.length > 0 && " Open a cup, or search for what's in your fridge."}
            </p>
            {recipes.length > 0 && (
              <label className="rc-search">
                <Search size={21} aria-hidden="true" />
                <span className="tx-sr">Search recipes or ingredients</span>
                <input
                  type="search"
                  value={f.q}
                  maxLength={60}
                  placeholder="Try paneer, spinach or chilla"
                  autoComplete="off"
                  enterKeyHint="search"
                  onChange={(e) => set({ q: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.target.blur();
                    results.current?.scrollIntoView({ block: "start" });
                  }}
                />
              </label>
            )}
          </div>
          {recipes.length > 0 && (
            <div className="rc-hero__box">
              <Dabba f={f} toggle={toggle} />
              <div className="rc-hero__see" data-on={active.length > 0} inert={!active.length}>
                <Key onClick={() => results.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>
                  See {list.length} {list.length === 1 ? "recipe" : "recipes"}
                  <ArrowDown size={18} aria-hidden="true" />
                </Key>
              </div>
            </div>
          )}
        </div>
      </header>

      {recipes.length === 0 ? (
        <Soon />
      ) : (
        <section className="tx-wrap rc-main" aria-label="Recipes" ref={results}>
          <div className="rc-filters">
            <Row name="diet" label="I eat" options={DIETS} f={f} toggle={toggle} />
            <Row name="good" label="Good for" options={GOOD_FOR} f={f} toggle={toggle} />
          </div>
          <div className="rc-bar">
            <p aria-live="polite">
              <b className="tx-num">{list.length}</b> {list.length === 1 ? "recipe" : "recipes"}
            </p>
            {active.length > 0 && (
              <ul aria-label="Filters in use">
                {active.map((a) => (
                  <li key={a.key}>
                    <button type="button" onClick={() => set({ [a.key]: "" })} aria-label={`Remove ${a.label}`}>
                      {a.label}
                      <X size={15} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <label className="rc-sort">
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
          {list.length ? (
            <ul className="rc-grid">
              {list.slice(0, many).map((r) => (
                <li key={r.slug}>
                  <RecipeCard r={r} level={2} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="rc-none">
              <h2 className="tx-h3">Nothing matches all of that yet.</h2>
              <p>Take one filter off, or ask a coach. If it's a dish you love, they'll tell you how to fit it in.</p>
              <div>
                <Key onClick={() => set({ ...NO_FILTERS })}>Show all recipes</Key>
                <Key variant="light" href={whatsappLink(`Hi Transformica, I'm looking for a recipe${f.q.trim() ? ` with ${f.q.trim()}` : ""}. Can you help?`)} external>
                  <MessageCircle size={19} className="tx-wa-glyph" aria-hidden="true" />
                  Ask a coach
                </Key>
              </div>
            </div>
          )}
          {list.length > many && (
            <div className="rc-more">
              <p className="tx-num">
                Showing {many} of {list.length}
              </p>
              <Key variant="light" onClick={() => setMany(many + PAGE)}>
                Show {Math.min(PAGE, list.length - many)} more
              </Key>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
