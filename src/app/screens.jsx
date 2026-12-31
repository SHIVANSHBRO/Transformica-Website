// The app's screens (version 58), rebuilt in HTML so they're sharp, readable
// and tappable: its light theme, its own icons, its own words.
// Example data only: no names, nobody's real numbers.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import markOnLight from "../assets/brand/ti-mark-on-light.png";
import thali from "../assets/thali/thali.webp";
import { Glyph, Pic } from "./AppIcon.jsx";
import { CycleDial, SEASON_ICON, SeasonSky } from "./CycleDial.jsx";
import { FEELINGS, countdowns, phaseOf } from "./cycle.js";
import { useCycleDay } from "./cycleStore.js";
import {
  AASHA_SCRIPT,
  BREAKFAST,
  CHECKIN,
  COACH_CHAT,
  COACH_STARTERS, COACH_TODAY,
  FOOD_METHODS,
  LIBRARY,
  NUTRIENTS,
  RANKS,
  RECIPES,
  SCORE,
  START,
  TARGETS,
  WEIGHTS,
  mealKcal,
  scoreGrade,
} from "./data.js";

const fmt = (n) => Math.round(n).toLocaleString("en-IN");
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/* ─── shared bits ─────────────────────────────────────────────────────── */
const TABS = [
  ["home", "Home"],
  ["book", "Library"],
  ["plus", "Log"],
  ["chart", "Progress"],
  ["person", "Profile"],
];

/** One screen: the phone's status bar, the screen's own content, and what is fixed to its foot. */
function Screen({ name, night = false, tab, foot, style, children }) {
  return (
    <div className={`ax ax--${name}`} data-night={night || undefined} style={style}>
      <div className="ax-status" aria-hidden="true">
        <span>4:12</span>
        <span>
          <i className="ax-sig" />
          <i className="ax-bat" />
        </span>
      </div>
      <div className="ax__body">{children}</div>
      {foot}
      {tab && (
        <div className="ax-tabs" aria-hidden="true">
          {TABS.map(([icon, label]) => (
            <span key={label} className={label === "Log" ? "is-log" : label === tab ? "is-on" : ""}>
              <i>
                <Glyph name={icon} size={label === "Log" ? 15 : 17} weight={label === "Log" ? 2.6 : label === tab ? 2.2 : 1.9} />
              </i>
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Head({ title, sub, right }) {
  return (
    <header className="ax-head">
      <span className="ax-back" aria-hidden="true">
        <Glyph name="back" size={15} weight={2.2} />
      </span>
      <span>
        <b>{title}</b>
        {sub && <span className="ax-m">{sub}</span>}
      </span>
      {right}
    </header>
  );
}

/** A picture on its tinted plate. */
const Tile = ({ pic, tint, size = 34 }) => (
  <span className={`ax-tile ax-tint--${tint}`} style={{ width: size, height: size }}>
    <Pic name={pic} size={Math.round(size * 0.72)} />
  </span>
);
const Chev = () => <Glyph name="chev" size={13} weight={2.2} className="ax-chev" />;

function Ring({ size, stroke, progress, color, done, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="ax-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--ax-track)" strokeWidth={stroke} />
        <circle
          className="ax-ring__arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamp01(progress))}
          opacity={progress > 0 ? 1 : 0}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {children}
      {done && (
        <span className="ax-ring__tick">
          <Glyph name="check" size={10} weight={3.2} />
        </span>
      )}
    </span>
  );
}

/** Types text out once `active` turns true (instant with reduced motion). */
function useTypewriter(text, active, cps = 38) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) {
      setN(0);
      return undefined;
    }
    if (prefersReducedMotion()) {
      setN(text.length);
      return undefined;
    }
    setN(0);
    const id = window.setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), 1000 / cps);
    return () => window.clearInterval(id);
  }, [text, active, cps]);
  return text.slice(0, n);
}

/** Smoothly follows a changing array of numbers. */
function useEased(values, ms = 650) {
  const [shown, setShown] = useState(values);
  const from = useRef(values);
  const key = values.join(",");
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(values);
      from.current = values;
      return undefined;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now) => {
      const t = clamp01((now - start) / ms);
      const e = 1 - Math.pow(1 - t, 3);
      const next = values.map((v, i) => a[i] + (v - a[i]) * e);
      setShown(next);
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = values;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = values;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ms]);
  return shown;
}

/* ─── the week's circle: four arcs round a lit ball ───────────────────── */
// where each part of the score sits, clockwise from the top
const ROUND = ["protein", "training", "water", "logging"].map((id) => SCORE.parts.find((p) => p.id === id));

function Orb({ size, stroke, value, sub, share = {}, night = false }) {
  const r = (size - stroke) / 2;
  const l = 2 * Math.PI * r;
  const gap = (16 * size) / 132;
  const q = l / 4 - stroke - gap * 0.4;
  const off = ((stroke / 2 + gap * 0.2) / r) * (180 / Math.PI);
  return (
    <span className="ax-orb" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true">
        {ROUND.map((p, i) => {
          const f = share[p.id] ?? p.done / p.of;
          const at = { cx: size / 2, cy: size / 2, r, strokeWidth: stroke, strokeLinecap: "round" };
          return (
            <g key={p.id} transform={`rotate(${-90 + off + i * 90} ${size / 2} ${size / 2})`}>
              <circle {...at} stroke={night ? "rgba(255,255,255,.15)" : "var(--ax-track)"} strokeDasharray={`${q} ${l}`} />
              <circle {...at} className="ax-orb__arc" stroke={p.color} strokeDasharray={`${Math.max(q * f, 0.01)} ${l}`} opacity={f > 0 ? 1 : 0} />
            </g>
          );
        })}
      </svg>
      <span className="ax-orb__ball" style={{ inset: stroke + Math.round(size * 0.055) }} />
      <span className="ax-orb__num">
        <b style={{ fontSize: size * (sub ? 0.32 : 0.3) }}>{Math.round(value)}</b>
        {sub && <span>{sub}</span>}
      </span>
    </span>
  );
}

/* ─── Home ────────────────────────────────────────────────────────────── */
export function TodayScreen({ meals = 1, water, steps, onGlass, onSay, onScore, interactive = true }) {
  const [won, setWon] = useState(false);
  const wet = water >= TARGETS.water;
  const moved = steps >= TARGETS.steps;
  const done = Number(meals > 0) + Number(wet) + Number(moved);
  const line = done === 3 ? "All 3 done. Scratch your prize below" : done === 0 ? "Do any one to keep your 12-day streak" : `${done} of 3 done, ${3 - done} more for today's prize`;
  const Tap = onSay && interactive ? "button" : "div";
  const Score = onScore && interactive ? "button" : "div";
  return (
    <Screen name="home" tab="Home">
      <header className="ax-hello">
        <span className="ax-hello__logo">
          <img src={markOnLight} alt="" width="24" height="18" />
        </span>
        <span>
          <span className="ax-m">Good afternoon</span>
          <b>Today</b>
        </span>
        <span className="ax-avatar">
          <Glyph name="person" size={17} weight={2} />
        </span>
      </header>

      <section className="ax-card ax-today">
        <div className="ax-today__top">
          <span className="ax-label">TODAY'S 3</span>
          <span className="ax-pill ax-tint--orange">
            <Pic name="streak" size={13} /> 12 days
          </span>
        </div>
        <p className="ax-t">{line}</p>
        <div className="ax-rings">
          <div>
            <Ring size={58} stroke={6} progress={meals > 0 ? 1 : 0} color="var(--ax-orange)" done={meals > 0}>
              <Pic name="meal" size={27} />
            </Ring>
            <b>Meal</b>
            <span className="ax-m">{meals > 0 ? `${meals} logged` : "Log one"}</span>
          </div>
          <div>
            <Ring size={58} stroke={6} progress={water / TARGETS.water} color="var(--ax-teal)" done={wet}>
              <Pic name="water" size={27} />
            </Ring>
            <b>Water</b>
            <span className="ax-m">
              {water.toFixed(water % 0.5 ? 2 : 1)} / {TARGETS.water} L
            </span>
            {interactive && (
              <button type="button" className="ax-glass" onClick={onGlass} disabled={wet}>
                {wet ? "Done" : "+ Glass"}
              </button>
            )}
          </div>
          <div>
            <Ring size={58} stroke={6} progress={steps / TARGETS.steps} color="var(--ax-blue)" done={moved}>
              <Pic name="steps" size={27} />
            </Ring>
            <b>Move</b>
            <span className="ax-m">{fmt(steps)} steps</span>
          </div>
        </div>
        {done === 3 && (
          <button type="button" className="ax-scratch" data-won={won || undefined} onClick={() => { tapHaptic(12); setWon(true); }}>
            <span className="ax-scratch__foil" aria-hidden={won || undefined}>
              <Pic name="prize" size={20} /> Tap to scratch your prize
            </span>
            {won && <span className="ax-scratch__in">+1 streak freeze, kept for a bad day</span>}
          </button>
        )}
      </section>

      <Tap className="ax-say" {...(Tap === "button" ? { type: "button", onClick: onSay } : {})}>
        <span className="ax-face">
          <AashaCharacter size={36} mode="idle" label="" />
        </span>
        <span>
          <b>What did you eat?</b>
          <span>Say it, and Aasha logs it</span>
        </span>
        <span className="ax-say__mic">
          <Glyph name="mic" size={18} weight={2.1} />
        </span>
      </Tap>

      <section className="ax-card ax-team">
        <div className="ax-row">
          <span className="ax-avatar">
            <Glyph name="person" size={16} weight={2} />
          </span>
          <span>
            <b>Your coach</b>
            <span className="ax-m ax-cut">{COACH_TODAY}</span>
          </span>
          <span className="ax-new">1 new</span>
        </div>
        <div className="ax-row">
          <Tile pic="workout" tint="blue" />
          <span>
            <b>Lower body, day 1</b>
            <span className="ax-m">6 exercises · Week 3</span>
          </span>
          <span className="ax-btn ax-btn--sm">Start</span>
        </div>
        <div className="ax-row">
          <Tile pic="diet" tint="green" />
          <span>
            <b>Your diet plan</b>
            <span className="ax-m">1,800 kcal · 6 meals</span>
          </span>
          <Chev />
        </div>
      </section>

      <Score className="ax-card ax-row" {...(Score === "button" ? { type: "button", onClick: onScore } : {})}>
        <Orb size={38} stroke={4} value={SCORE.base} />
        <span>
          <b>Weekly score</b>
          <span className="ax-m">See what lifts it fastest</span>
        </span>
        <Chev />
      </Score>
    </Screen>
  );
}

/* ─── Food log ────────────────────────────────────────────────────────── */
// Where each dish sits in thali.webp, in % of the photo (x, y).
const DISH_PINS = [
  ["Dal", 32, 29],
  ["Palak paneer", 54, 21],
  ["Raita", 73, 35],
  ["Sprouts", 49, 46],
  ["Rice", 32, 60],
  ["Roti", 63, 62],
];

function Found({ items, late }) {
  return (
    <ul className={`ax-found${late ? " ax-found--late" : ""}`}>
      {items.map(([name, k], i) => (
        <li key={name} style={{ "--i": i }}>
          <span>{name}</span>
          <b>{k}</b>
        </li>
      ))}
    </ul>
  );
}

/** What opens over the food log for each way in. */
function WayIn({ method }) {
  const typed = useTypewriter(method.said ?? method.typed ?? "", true, method.said ? 19 : 12);
  switch (method.id) {
    case "say": {
      const heard = typed.length >= method.said.length;
      return (
        <div className="ax-way ax-way--say">
          <span className="ax-ears" data-on={!heard || undefined}>
            <i />
            <i />
            <span className="ax-face">
              <AashaCharacter size={62} mode={heard ? "idle" : "talk"} label="" />
            </span>
          </span>
          <b className="ax-t">{heard ? "Got it" : "Listening"}</b>
          <p className="ax-said">
            {typed || " "}
            {!heard && <i className="ax-caret" />}
          </p>
          <div className="ax-heard" data-on={heard || undefined}>
            {method.items.map(([name, k]) => (
              <span key={name}>
                {name} <b>{k}</b>
              </span>
            ))}
          </div>
          <span className="ax-m">We only get the words, never the sound.</span>
        </div>
      );
    }
    case "snap":
      // The camera: it finds focus on the plate, the shutter clicks with a
      // flash, the photo settles, then each dish is tagged where it sits.
      return (
        <div className="ax-way">
          <div className="ax-cam">
            <div className="ax-cam__shot">
              <img src={thali} alt="" />
              {DISH_PINS.map(([name, x, y], i) => (
                <span key={name} className="ax-cam__pin" style={{ left: `${x}%`, top: `${y}%`, "--i": i }}>
                  <i />
                  <b>{name}</b>
                </span>
              ))}
            </div>
            <span className="ax-cam__corner ax-cam__corner--tl" />
            <span className="ax-cam__corner ax-cam__corner--tr" />
            <span className="ax-cam__corner ax-cam__corner--bl" />
            <span className="ax-cam__corner ax-cam__corner--br" />
            <span className="ax-cam__focus" />
            <span className="ax-cam__shutter">
              <i />
            </span>
            <span className="ax-cam__flash" />
          </div>
          <Found items={method.items} />
        </div>
      );
    case "barcode":
      return (
        <div className="ax-way">
          <div className="ax-pack">
            <div>
              <b>Protein bar</b>
              <span>20 g protein · 60 g</span>
              <i className="ax-bars" />
            </div>
            <span className="ax-laser" />
          </div>
          <div className="ax-result">
            <Tile pic="protein" tint="green" />
            <span>
              <b>Protein bar</b>
              <span className="ax-m">1 bar · 210 kcal · 20 g protein</span>
            </span>
            <Glyph name="check" size={16} weight={2.6} />
          </div>
        </div>
      );
    case "search":
      return (
        <div className="ax-way">
          <div className="ax-field">
            <Glyph name="search" size={15} />
            <span>
              {typed}
              <i className="ax-caret" />
            </span>
          </div>
          <ul className="ax-found ax-found--one ax-found--soon">
            {method.results.map(([name, k], i) => (
              <li key={name} style={{ "--i": i }} data-on={i === 0 || undefined}>
                <span>{name}</span>
                <b>{k}</b>
              </li>
            ))}
          </ul>
        </div>
      );
    default:
      return (
        <div className="ax-way">
          <div className="ax-row">
            <Tile pic={method.pic} tint="orange" />
            <span>
              <b>{method.meal}</b>
              <span className="ax-m">What you had yesterday, 5:30 pm</span>
            </span>
          </div>
          <ul className="ax-found ax-found--one">
            {method.items.map(([name, k], i) => (
              <li key={name} style={{ "--i": i }}>
                <span>{name}</span>
                <b>{k} kcal</b>
              </li>
            ))}
          </ul>
        </div>
      );
  }
}

function MealCard({ meal, pic, items, fresh }) {
  return (
    <section className="ax-card ax-meal" data-fresh={fresh || undefined}>
      <div className="ax-row">
        <Tile pic={pic} tint="orange" />
        <span>
          <b className="ax-t">{meal}</b>
          <span className="ax-m">
            {fmt(items.reduce((t, [, k]) => t + k, 0))} kcal · {items.length} {items.length === 1 ? "item" : "items"}
          </span>
        </span>
        <span className="ax-plus">
          <Glyph name="plus" size={15} weight={2.2} />
        </span>
      </div>
      {items.slice(0, 3).map(([name, k]) => (
        <div key={name} className="ax-meal__item">
          <span>{name}</span>
          <b>{k} kcal</b>
        </div>
      ))}
    </section>
  );
}

export function FoodScreen({ methodId, kcal, added, onAdd, onPick, run = 0 }) {
  const method = FOOD_METHODS.find((m) => m.id === methodId) ?? FOOD_METHODS[0];
  const open = !added.includes(method.id);
  const mine = added.map((id) => FOOD_METHODS.find((m) => m.id === id)).reverse();
  const left = TARGETS.kcal - kcal;
  const [n, p, c, f] = useEased([left, ...START.macros.map((g, i) => mine.reduce((t, m) => t + m.macros[i], g))]);
  const Way = onPick ? "button" : "span";
  return (
    <Screen
      name="food"
      foot={
        <div className="ax-sheet" data-open={open || undefined} inert={!open}>
          <i className="ax-sheet__grab" aria-hidden="true" />
          <WayIn key={`${method.id}-${run}`} method={method} />
          <button type="button" className="ax-btn ax-btn--wide" onClick={() => onAdd(method)}>
            Add to {method.meal.toLowerCase()} · {mealKcal(method)} kcal
          </button>
        </div>
      }
    >
      <Head title="Food log" sub="Today" />
      <section className="ax-card ax-kcal">
        <p>
          <b>{fmt(Math.abs(n))}</b> {left >= 0 ? "kcal left today" : "kcal over today"}
        </p>
        <span className="ax-bar ax-bar--mix">
          <i style={{ width: `${clamp01(kcal / TARGETS.kcal) * 100}%` }} />
        </span>
        <span className="ax-m">
          {fmt(kcal)} eaten of {fmt(TARGETS.kcal)} kcal
        </span>
        <div className="ax-macros">
          {[
            ["Protein", p, TARGETS.protein, "var(--ax-blue)", "protein"],
            ["Carbs", c, TARGETS.carbs, "var(--ax-green)", "carbs"],
            ["Fat", f, TARGETS.fat, "var(--ax-orange)", "fat"],
          ].map(([label, g, of, color, pic]) => (
            <div key={label}>
              <Ring size={38} stroke={4.5} progress={g / of} color={color}>
                <Pic name={pic} size={17} />
              </Ring>
              <span>
                <b>{Math.round(g)}</b> / {of} g
              </span>
              <span className="ax-m">{label}</span>
            </div>
          ))}
        </div>
      </section>
      <div className="ax-ways">
        {FOOD_METHODS.slice(0, 4).map((m) => (
          <Way key={m.id} className="ax-wayin" data-on={m.id === method.id || undefined} {...(onPick ? { type: "button", onClick: () => onPick(m.id), "aria-label": `Log by: ${m.label}` } : {})}>
            <Glyph name={m.icon} size={17} />
            {m.label}
          </Way>
        ))}
      </div>
      {mine.map((m, i) => (
        <MealCard key={m.id} {...m} fresh={i === 0} />
      ))}
      <MealCard {...BREAKFAST} />
    </Screen>
  );
}

/* ─── Weekly score ────────────────────────────────────────────────────── */
export function ScoreScreen() {
  const [done, setDone] = useState([]);
  const score = SCORE.base + SCORE.lifts.filter((l) => done.includes(l.id)).reduce((t, l) => t + l.points, 0);
  const [shown] = useEased([score], 900);
  const count = (p) => p.done + Number(done.includes(p.id));
  const share = Object.fromEntries(SCORE.parts.map((p) => [p.id, count(p) / p.of]));
  return (
    <Screen name="score">
      <Head title="Weekly score" sub="Day 4 of 7, starts again on Monday" />
      <section className="ax-sky">
        <i className="ax-glow ax-glow--1" />
        <i className="ax-glow ax-glow--2" />
        <div className="ax-sky__stage">
          {SCORE.parts.map((p, i) => (
            <span key={p.id} className={`ax-corner ax-corner--${i}`}>
              <span style={{ borderColor: p.color }}>
                <Pic name={p.pic} size={18} />
              </span>
              <b>{p.label}</b>
              <span>
                {count(p)} of {p.of} days
              </span>
            </span>
          ))}
          <Orb size={138} stroke={12} value={shown} sub="out of 100" share={share} night />
        </div>
        <p className="ax-sky__grade">{scoreGrade(score)}</p>
        <p className="ax-sky__sub">
          <b>{SCORE.last - score} below last week.</b> Your best is {SCORE.best}.
        </p>
      </section>
      <section className="ax-card ax-lifts">
        <p className="ax-t">What lifts it fastest today</p>
        {SCORE.lifts.map((l) => {
          const ok = done.includes(l.id);
          return (
            <div key={l.id} className="ax-row">
              <Tile pic={l.pic} tint={l.tint} />
              <span>
                <b>{l.title}</b>
                <span className="ax-m">
                  +{l.points} points. {l.text}
                </span>
              </span>
              <button type="button" className="ax-btn ax-btn--sm ax-btn--soft" data-done={ok || undefined} disabled={ok} aria-label={`${l.key}: ${l.title}`} onClick={() => { tapHaptic(10); setDone((d) => [...d, l.id]); }}>
                {ok ? <Glyph name="check" size={14} weight={2.8} /> : l.key}
              </button>
            </div>
          );
        })}
      </section>
      <div className="ax-card ax-row">
        <Tile pic="report" tint="orange" />
        <span>
          <b>This week's report</b>
          <span className="ax-m">Meals, workouts, sleep and weight</span>
        </span>
        <Chev />
      </div>
    </Screen>
  );
}

/* ─── the coach's chat ────────────────────────────────────────────────── */
const Dots = ({ label }) => (
  <p className="ax-bub ax-bub--dots" aria-label={label}>
    <i />
    <i />
    <i />
  </p>
);

export function CoachScreen() {
  const [sent, setSent] = useState([]);
  const [answered, setAnswered] = useState(0);
  const log = useRef(null);
  useEffect(() => {
    if (sent.length <= answered) return undefined;
    const id = window.setTimeout(() => setAnswered(sent.length), prefersReducedMotion() ? 0 : 1500);
    return () => window.clearTimeout(id);
  }, [sent, answered]);
  useEffect(() => {
    if (sent.length) log.current?.scrollTo({ top: log.current.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [sent, answered]);
  return (
    <Screen
      name="coach"
      foot={
        <div className="ax-compose">
          <div className="ax-chips">
            {COACH_STARTERS.map((s) => (
              <button key={s.id} type="button" className="ax-chip" disabled={sent.includes(s.id)} onClick={() => { tapHaptic(8); setSent((x) => [...x, s.id]); }}>
                <Glyph name={s.icon} size={13} /> {s.label}
              </button>
            ))}
          </div>
          <div className="ax-compose__row" aria-hidden="true">
            <span>Message your coach</span>
            <i>
              <Glyph name="camera" size={16} />
            </i>
            <i>
              <Glyph name="mic" size={16} />
            </i>
            <i className="is-send">
              <Glyph name="send" size={14} />
            </i>
          </div>
        </div>
      }
    >
      <header className="ax-chead">
        <span className="ax-back" aria-hidden="true">
          <Glyph name="back" size={15} weight={2.2} />
        </span>
        <span className="ax-avatar">
          <Glyph name="person" size={18} weight={2} />
        </span>
        <span>
          <b>Your coach</b>
          <span className="ax-m">Plans, form, food: ask anything</span>
        </span>
      </header>
      <p className="ax-replies">
        <Glyph name="clock" size={14} /> Usually replies within a day
      </p>
      <div className="ax-log" ref={log}>
        <span className="ax-m ax-day">Yesterday</span>
        {COACH_CHAT.map(([who, text]) => (
          <p key={text} className={`ax-bub${who === "me" ? " ax-bub--me" : ""}`}>
            {text}
          </p>
        ))}
        <span className="ax-m ax-day">Today</span>
        <p className="ax-bub">{COACH_TODAY}</p>
        {sent.map((id, i) => {
          const s = COACH_STARTERS.find((x) => x.id === id);
          return [
            s.clip ? (
              <div key={`${id}-me`} className="ax-bub ax-bub--me ax-clip">
                <span>
                  <Pic name="form" size={34} />
                  <i>
                    <Glyph name="video" size={13} />
                  </i>
                </span>
                {s.clip}
              </div>
            ) : (
              <p key={`${id}-me`} className="ax-bub ax-bub--me">
                {s.text}
              </p>
            ),
            i < answered ? (
              <p key={`${id}-coach`} className="ax-bub">
                {s.reply}
              </p>
            ) : (
              i === answered && <Dots key={`${id}-dots`} label="Your coach is typing" />
            ),
          ];
        })}
      </div>
    </Screen>
  );
}

/* ─── Aasha ───────────────────────────────────────────────────────────── */
/** What she sends back once a meal is in the food log. */
function Logged({ method, onUndo }) {
  return (
    <div className="ax-bub ax-logged">
      <div>
        <span className="ax-logged__ok">
          <Glyph name="check" size={12} weight={2.6} />
        </span>
        <b>Logged</b>
        <span className="ax-m">
          {mealKcal(method)} kcal · {method.macros[0]} g protein
        </span>
      </div>
      <b className="ax-logged__meal">{method.meal}</b>
      {method.items.map(([name, k]) => (
        <span key={name} className="ax-meal__item">
          <span>{name}</span>
          <b>{k}</b>
        </span>
      ))}
      <div className="ax-logged__keys">
        <button type="button" className="ax-btn ax-btn--sm ax-btn--soft" onClick={onUndo}>
          Undo
        </button>
        <span className="ax-btn ax-btn--sm ax-btn--soft">Open food log</span>
      </div>
    </div>
  );
}

export function AashaScreen({ asked, onAsk }) {
  const item = asked == null ? null : AASHA_SCRIPT[asked];
  const [phase, setPhase] = useState("idle");
  useEffect(() => {
    if (asked == null) {
      setPhase("idle");
      return undefined;
    }
    setPhase("typing");
    const id = window.setTimeout(() => setPhase("answer"), prefersReducedMotion() ? 0 : 1000);
    return () => window.clearTimeout(id);
  }, [asked]);
  const answer = useTypewriter(item?.a ?? "", phase === "answer", 70);
  const log = useRef(null);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [answer, phase]);
  const talking = phase === "answer" && answer.length < (item?.a?.length ?? 0);
  return (
    <Screen
      name="aasha"
      foot={
        <div className="ax-compose">
          <div className="ax-chips">
            {AASHA_SCRIPT.slice(1).map((s, i) => (
              <button key={s.q} type="button" className="ax-chip" data-on={asked === i + 1 || undefined} onClick={() => onAsk(i + 1)}>
                {s.q}
              </button>
            ))}
          </div>
          <div className="ax-compose__row">
            <span>Say or type what you ate, or ask</span>
            <button type="button" className="is-send" aria-label="Say what you ate" onClick={() => onAsk(0)}>
              <Glyph name="mic" size={16} />
            </button>
          </div>
          <span className="ax-m">Included in your plan · Not medical advice</span>
        </div>
      }
    >
      <header className="ax-chead">
        <span className="ax-back" aria-hidden="true">
          <Glyph name="back" size={15} weight={2.2} />
        </span>
        <span className="ax-face">
          <AashaCharacter size={36} mode={talking ? "talk" : "idle"} label="" />
        </span>
        <span>
          <b>
            Aasha <i className="ax-ai">AI COACH</i>
          </b>
          <span className="ax-m ax-ok">Tap her and say what you ate</span>
        </span>
      </header>
      <div className="ax-log" ref={log}>
        {!item && (
          <button type="button" className="ax-tapme" onClick={() => onAsk(0)}>
            <span className="ax-face">
              <AashaCharacter size={124} mode="idle" label="" />
            </span>
            <span>
              <Glyph name="mic" size={13} weight={2.2} /> Tap me and say what you ate
            </span>
          </button>
        )}
        <p className="ax-bub">Hi, I'm Aasha. Tell me what you ate and it goes into your food log. Or ask me about training, food, sleep or recovery.</p>
        {item && <p className="ax-bub ax-bub--me">{item.said ?? item.q}</p>}
        {item && phase === "typing" && <Dots label="Aasha is typing" />}
        {item && phase === "answer" && (item.logs ? <Logged method={FOOD_METHODS.find((m) => m.id === item.logs)} onUndo={() => onAsk(null)} /> : <p className="ax-bub">{answer}</p>)}
      </div>
    </Screen>
  );
}

/* ─── Progress ────────────────────────────────────────────────────────── */
const GOAL_KG = 74;
const DEEPER = [
  ["strong", "purple", "Lift progress", "Strength per exercise"],
  ["camera", "blue", "Progress photos", "Private before and after"],
  ["health", "teal", "BP and lab results", "Blood pressure, tests"],
  ["measure", "orange", "Measurements", "Waist, hips, arms"],
];
const RANGES = [
  ["1M", 5],
  ["3M", 13],
];

export function ProgressScreen() {
  const [range, setRange] = useState(1);
  const fill = useId().replace(/[^a-zA-Z0-9]/g, "");
  const data = WEIGHTS.slice(-RANGES[range][1]);
  const box = { w: 224, h: 104, pad: 8 };
  const hi = Math.max(...data) + 0.6;
  const x = (i) => box.pad + (i / (data.length - 1)) * (box.w - box.pad * 2);
  const y = (kg) => 8 + ((hi - kg) / (hi - GOAL_KG + 0.4)) * (box.h - 16);
  const line = data.map((kg, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(kg).toFixed(1)}`).join("");
  const last = data.at(-1);
  return (
    <Screen name="progress" tab="Progress">
      <header className="ax-title">
        <b>Progress</b>
        <span className="ax-m">Your trends, not just today</span>
      </header>
      <section className="ax-card ax-weight">
        <div className="ax-weight__top">
          <span className="ax-label">WEIGHT</span>
          <span className="ax-seg" role="group" aria-label="How far back">
            {RANGES.map(([label], i) => (
              <button key={label} type="button" aria-pressed={range === i} onClick={() => { tapHaptic(6); setRange(i); }}>
                {label}
              </button>
            ))}
          </span>
        </div>
        <p>
          <b>{last.toFixed(1)}</b> kg <span className="ax-pill ax-tint--green">{(data[0] - last).toFixed(1)} kg down</span>
        </p>
        <svg viewBox={`0 0 ${box.w} ${box.h}`} className="ax-chart" role="img" aria-label={`Weight from ${data[0]} to ${last} kg, with a goal of ${GOAL_KG} kg`}>
          <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#2E5CF6" stopOpacity=".2" />
            <stop offset="1" stopColor="#2E5CF6" stopOpacity="0" />
          </linearGradient>
          <line x1={box.pad} x2={box.w - box.pad} y1={y(GOAL_KG)} y2={y(GOAL_KG)} className="ax-chart__goal" />
          <text x={box.pad} y={y(GOAL_KG) - 5}>
            Goal {GOAL_KG} kg
          </text>
          <g key={range} className="ax-chart__in">
            <path d={`${line}L${x(data.length - 1)} ${box.h}L${x(0)} ${box.h}Z`} fill={`url(#${fill})`} />
            <path d={line} className="ax-chart__line" pathLength="1" />
            {data.map((kg, i) => (
              <circle key={i} cx={x(i)} cy={y(kg)} r={i === data.length - 1 ? 4.5 : 2.2} data-now={i === data.length - 1 || undefined} />
            ))}
          </g>
        </svg>
        <span className="ax-link">+ Log today's weight</span>
      </section>
      <section className="ax-card ax-train">
        <div className="ax-weight__top">
          <span className="ax-label">TRAINING</span>
          <span className="ax-m">4 workouts this week</span>
        </div>
        <div className="ax-days">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} data-on={[0, 1, 3, 4].includes(i) || undefined}>
              <i>{[0, 1, 3, 4].includes(i) && <Glyph name="check" size={11} weight={3} />}</i>
              {d}
            </span>
          ))}
        </div>
      </section>
      <span className="ax-label ax-deeper">DIG DEEPER</span>
      <div className="ax-doors">
        {DEEPER.map(([pic, tint, title, sub]) => (
          <span key={title} className="ax-card">
            <Tile pic={pic} tint={tint} size={30} />
            <b>{title}</b>
            <span className="ax-m">{sub}</span>
          </span>
        ))}
      </div>
    </Screen>
  );
}

/* ─── Library ─────────────────────────────────────────────────────────── */
const SHELF = [
  ["workout", "blue", "Back squat", "Legs"],
  ["strong", "purple", "Shoulder press", "Shoulders"],
  ["run", "orange", "Walking lunge", "Legs"],
];

export function LibraryScreen() {
  return (
    <Screen name="library" tab="Library">
      <header className="ax-title">
        <b>Library</b>
      </header>
      <div className="ax-field ax-field--card">
        <Glyph name="search" size={16} />
        <span>Exercises, recipes, articles</span>
      </div>
      <div className="ax-card ax-row">
        <Tile pic="workout" tint="blue" size={40} />
        <span>
          <span className="ax-m">Today's workout</span>
          <b>Lower body, day 1</b>
          <span className="ax-m">6 exercises · Week 3</span>
        </span>
        <span className="ax-btn ax-btn--sm">Start</span>
      </div>
      <p className="ax-shelf">
        <b className="ax-t">Exercises</b>
        <span className="ax-link">See all 441</span>
      </p>
      <div className="ax-shelfrow">
        {SHELF.map(([pic, tint, name, sub]) => (
          <span key={name} className="ax-book">
            <span className={`ax-tint--${tint}`}>
              <Pic name={pic} size={38} />
            </span>
            <b>{name}</b>
            <span className="ax-m">{sub}</span>
          </span>
        ))}
      </div>
      <p className="ax-shelf">
        <b className="ax-t">Recipes</b>
        <span className="ax-link">See all 88</span>
      </p>
      <div className="ax-shelfrow">
        {RECIPES.map((r) => (
          <span key={r.id} className="ax-book">
            <span>
              <img src={`/recipes/art/${r.id}.webp`} alt="" width="104" height="64" loading="lazy" decoding="async" />
            </span>
            <b>{r.name}</b>
            <span className="ax-m">{r.facts}</span>
          </span>
        ))}
      </div>
      <div className="ax-doors ax-doors--flat">
        {LIBRARY.map(([pic, tint, name]) => (
          <span key={name} className="ax-card">
            <Tile pic={pic} tint={tint} size={30} />
            <b>{name}</b>
          </span>
        ))}
      </div>
    </Screen>
  );
}

/* ─── Steps ───────────────────────────────────────────────────────────── */
const ROAD = "M24 238 C70 244 150 236 200 214 C250 192 238 166 190 160 C130 152 60 150 66 118 C72 88 170 96 206 80 C232 68 228 46 214 30";
const WEEK = [0.62, 0.84, 1, 0.55, 0.9, 1];

export function MoveScreen({ steps }) {
  const path = useRef(null);
  const [len, setLen] = useState(0);
  const [marker, setMarker] = useState([24, 238]);
  const p = clamp01(steps / TARGETS.steps);
  useLayoutEffect(() => {
    if (path.current) setLen(path.current.getTotalLength());
  }, []);
  useLayoutEffect(() => {
    if (!path.current || !len) return;
    const pt = path.current.getPointAtLength(len * p);
    setMarker([pt.x, pt.y]);
  }, [len, p]);
  const milestones = [0.2, 0.5, 0.75].map((f) => {
    if (!path.current || !len) return null;
    const pt = path.current.getPointAtLength(len * f);
    return { f, x: pt.x, y: pt.y };
  });
  const tiles = [
    ["distance", (steps * 0.00072).toFixed(1), "km"],
    ["streak", Math.round(steps * 0.04), "kcal"],
    ["time", Math.round(steps / 105), "min"],
  ];
  return (
    <Screen
      name="move"
      night
      foot={
        <div className="ax-walk">
          <div className="ax-stats">
            {tiles.map(([k, v, unit]) => (
              <span key={k}>
                <Pic name={k === "distance" ? "run" : k} size={18} />
                <span>
                  <b>{v}</b> {unit}
                </span>
              </span>
            ))}
          </div>
          <div className="ax-week" aria-hidden="true">
            {[...WEEK, p].map((h, i) => (
              <span key={i} data-on={h >= 1 || undefined} data-now={i === 6 || undefined}>
                <i style={{ height: `${Math.max(8, h * 100)}%` }} />
                {"MTWTFSS"[i]}
              </span>
            ))}
          </div>
          <span className="ax-btn ax-btn--wide ax-btn--mix">Start a walk or run</span>
        </div>
      }
    >
      <header className="ax-move">
        <span>
          <span className="ax-label">MOVEMENT</span>
          <b>{p >= 1 ? "Goal reached" : "Good afternoon"}</b>
        </span>
        <span className="ax-pill">
          <Pic name="streak" size={14} /> 12
        </span>
      </header>
      <p className="ax-steps">
        <span className="ax-label">TODAY</span>
        <b>{fmt(steps)}</b>
        <span>
          <i className="is-light">{Math.round(p * 100)}% of 10,000</i>
          <i>{p >= 1 ? "10,000 done" : `${fmt(TARGETS.steps - steps)} to go · ~${Math.max(1, Math.round((TARGETS.steps - steps) / 105))} min`}</i>
        </span>
      </p>
      <svg className="ax-road" viewBox="0 0 260 260" aria-hidden="true">
        <circle cx="146" cy="70" r="22" fill="#F6D36B" opacity="0.9" />
        <path d="M0 200 C60 170 120 190 170 160 C210 136 240 150 260 140 L260 260 L0 260 Z" fill="#1E3F8C" opacity="0.7" />
        <path d="M0 120 C40 100 90 116 140 98 C190 80 230 90 260 70 L260 260 L0 260 Z" fill="#1A3577" opacity="0.6" />
        <path ref={path} d={ROAD} fill="none" stroke="#3A4F86" strokeWidth="12" strokeLinecap="round" />
        <path d={ROAD} fill="none" stroke="#C9D4F2" strokeWidth="1.6" strokeDasharray="5 6" opacity="0.55" />
        {len > 0 && <path d={ROAD} fill="none" stroke="#F6D36B" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${len * p} ${len}`} />}
        {milestones.map(
          (m) =>
            m && (
              <g key={m.f}>
                <circle cx={m.x} cy={m.y} r="7" fill="#0E1A3A" stroke={p >= m.f ? "#F6D36B" : "#8EA0CC"} strokeWidth="2" />
                <text x={m.x} y={m.y - 13} textAnchor="middle">
                  {m.f === 0.2 ? "2k" : m.f === 0.5 ? "5k" : "7.5k"}
                </text>
              </g>
            ),
        )}
        <g transform="translate(214 30)">
          <line x1="0" y1="0" x2="0" y2="-26" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M0 -26 L16 -20 L0 -14 Z" fill="#F0607A" />
        </g>
        <circle cx={marker[0]} cy={marker[1]} r="8" fill="#FFF6D8" stroke="#F6D36B" strokeWidth="4" />
      </svg>
    </Screen>
  );
}

/* ─── Learn + the weekly check-in ─────────────────────────────────────── */
export function HabitsScreen({ picks, onPick, submitted, onSubmit, xp }) {
  const ranked = xp >= RANKS.next;
  const ready = picks.every((p) => p != null);
  return (
    <Screen
      name="habits"
      foot={
        <section className="ax-sheet ax-checkin" data-open>
          <i className="ax-sheet__grab" aria-hidden="true" />
          <p>
            <span className="ax-m">Takes 30 seconds</span>
            <b className="ax-t">How was your week?</b>
          </p>
          {CHECKIN.map((row, r) => (
            <div key={row.q} className="ax-checkin__row">
              <span>{row.q}</span>
              <div>
                {row.options.map((o, i) => (
                  <button key={o} type="button" className="ax-opt" aria-pressed={picks[r] === i} onClick={() => onPick(r, i)} disabled={submitted}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button type="button" className="ax-btn ax-btn--wide ax-btn--mix" data-sent={submitted || undefined} onClick={onSubmit} disabled={!ready || submitted}>
            {submitted ? (
              <>
                <Glyph name="check" size={15} weight={2.8} /> Sent to your coach · +{RANKS.reward} XP
              </>
            ) : (
              "Send"
            )}
          </button>
        </section>
      }
    >
      <Head title="Learn" sub="Training, food and recovery, in short reads" />
      <section className="ax-rank">
        <div>
          <span>
            <span className="ax-label">YOUR RANK</span>
            <b>{ranked ? RANKS.to : RANKS.from}</b>
          </span>
          <Pic name={ranked ? "trophy" : "medal"} size={40} />
        </div>
        <span className="ax-bar">
          <i style={{ width: `${ranked ? 8 : Math.min(100, (xp / RANKS.next) * 100)}%` }} />
        </span>
        <span className="ax-rank__xp">
          {xp} XP, {ranked ? "next: Athlete" : `next: ${RANKS.to} at ${RANKS.next}`}
        </span>
        <div className="ax-rank__stats">
          <span>
            <b>6/70</b> read
          </span>
          <span>
            <b>1/14</b> quizzes
          </span>
          <span>
            <Pic name="streak" size={13} /> <b>12</b> days
          </span>
        </div>
      </section>
    </Screen>
  );
}

/* ─── Body check ──────────────────────────────────────────────────────── */
const RADAR_COLORS = ["#F0607A", "#A78BFA", "#F6C453", "#E8EDF7", "#5EE6B8", "#9BB4FF", "#4DC3F8", "#8BE38B", "#F0A84B", "#FF9F68", "#C9A2FF"];

export function BodyScreen({ scores }) {
  const shown = useEased(scores);
  const size = 214;
  const c = size / 2;
  const R = 78;
  const pt = (i, v) => {
    const a = -Math.PI / 2 + (i / NUTRIENTS.length) * Math.PI * 2;
    return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v];
  };
  const poly = shown.map((v, i) => pt(i, 0.18 + v * 0.82).join(",")).join(" ");
  const top = useMemo(
    () =>
      NUTRIENTS.map((n, i) => ({ ...n, v: scores[i] }))
        .sort((a, b) => b.v - a.v)
        .slice(0, 3),
    [scores],
  );
  return (
    <Screen name="body">
      <Head title="Deficiency check" sub="Screening, not a diagnosis" />
      <section className="ax-plate">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          {[0.33, 0.66, 1].map((k) => (
            <circle key={k} cx={c} cy={c} r={R * k} fill="none" stroke="#2A3A5A" strokeDasharray={k < 1 ? "3 4" : undefined} />
          ))}
          {NUTRIENTS.map((n, i) => {
            const [x, y] = pt(i, 1);
            return <line key={n.id} x1={c} y1={c} x2={x} y2={y} stroke="#22304D" />;
          })}
          <g className="ax-beam" style={{ transformOrigin: `${c}px ${c}px` }}>
            <path d={`M${c} ${c}L${c} ${c - R}A${R} ${R} 0 0 1 ${c + R * Math.sin(0.7)} ${c - R * Math.cos(0.7)}Z`} fill="rgba(94,230,216,.16)" />
          </g>
          <polygon points={poly} fill="rgba(94,230,184,.22)" stroke="#5EE6D8" strokeWidth="2" strokeLinejoin="round" />
          {shown.map((v, i) => {
            const [x, y] = pt(i, 0.18 + v * 0.82);
            return <circle key={i} cx={x} cy={y} r="4" fill={RADAR_COLORS[i]} stroke="#0A1226" strokeWidth="1.5" />;
          })}
          {NUTRIENTS.map((n, i) => {
            const [x, y] = pt(i, 1.2);
            return (
              <text key={n.id} x={x} y={y} textAnchor="middle" dominantBaseline="middle">
                {n.short}
              </text>
            );
          })}
        </svg>
        <p>
          <span className="ax-label">TOP LEAD</span>
          <b>{top[0].label}</b>
          <span>{Math.round(top[0].v * 100)}% of what you reported points here</span>
        </p>
      </section>
      <section className="ax-card ax-leads">
        <span className="ax-m">Eat more of</span>
        <p>
          {top[0].foods.map((f) => (
            <i key={f} className="ax-tint--green">
              {f}
            </i>
          ))}
        </p>
        <span className="ax-m">Get it confirmed: ask your lab for</span>
        <b>{top[0].test}</b>
      </section>
      <section className="ax-card ax-leads">
        <span className="ax-m">Other possibilities</span>
        {top.slice(1).map((n) => (
          <div key={n.id} className="ax-leads__row">
            <span>{n.label}</span>
            <span className="ax-bar">
              <i style={{ width: `${Math.round(n.v * 100)}%` }} />
            </span>
            <b>{Math.round(n.v * 100)}%</b>
          </div>
        ))}
      </section>
    </Screen>
  );
}

/* ─── Cycle ───────────────────────────────────────────────────────────── */
/** The app's Cycle screen, on the same day as the page's infographic. */
export function CycleScreen() {
  const day = useCycleDay();
  const phase = phaseOf(day);
  const Icon = SEASON_ICON[phase.key];
  const { toPeriod, toOv } = countdowns(day);
  const lighter = Math.round((1 - phase.push.weights) * 100);
  const reduced = lighter > 0 || phase.push.rest > 0;
  return (
    <Screen name="cycle" style={{ "--ph": phase.color, "--glow": phase.glow }}>
      <Head title="Cycle" sub="Your inner seasons" />
      <SeasonSky phaseKey={phase.key} className="ax-season">
        <span className="ax-label">
          TODAY · DAY {day}
        </span>
        <CycleDial day={day} size={148}>
          <b className="cy-dial__num cy-dial__num--sm">{day}</b>
          <span className="cy-dial__season cy-dial__season--sm">
            <Icon size={11} /> {phase.season}
          </span>
        </CycleDial>
        <p>{phase.mood}</p>
        <span className="ax-season__chips">
          <i>{toPeriod === 1 ? "Period tomorrow" : `Period in ${toPeriod} days`}</i>
          <i>{toOv === 0 ? "Ovulation today" : `Ovulation in ${toOv} days`}</i>
        </span>
      </SeasonSky>
      <section className="ax-card ax-cytrain">
        <span className="ax-label">TRAIN WITH YOUR CYCLE · TODAY</span>
        <b className="ax-t">{phase.push.headline}</b>
        <div>
          <span>Working weights</span>
          <b>{lighter ? `${lighter}% lighter` : "Unchanged"}</b>
          <span>Rest between sets</span>
          <b>{phase.push.rest ? `${phase.push.rest} s more` : "Unchanged"}</b>
        </div>
        {reduced ? <span className="ax-btn ax-btn--wide">Adapt my plan to this phase</span> : <span className="ax-cytrain__note">High-energy window: train at full intensity</span>}
      </section>
      <section className="ax-card ax-feel">
        <span className="ax-m">How you may feel</span>
        <ul>
          {FEELINGS.map((f) => (
            <li key={f.key}>
              <span>{f.label}</span>
              <span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <i key={n} data-on={n <= f.levels[phase.key] || undefined} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Screen>
  );
}
