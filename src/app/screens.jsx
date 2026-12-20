// The app's screens, rebuilt in HTML so they're sharp, readable and tappable.
// Based on the member app's dark theme (D:\TRansformica App\app\src\theme).
// Example data only: no names, nobody's real numbers.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  Camera,
  ChartNoAxesColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dumbbell,
  Flame,
  House,
  Keyboard,
  MessageCircle,
  Mic,
  Play,
  Plus,
  Radio,
  Salad,
  ScanBarcode,
  Search,
  Send,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { CycleDial, SEASON_ICON, SeasonSky } from "./CycleDial.jsx";
import { FEELINGS, countdowns, phaseOf } from "./cycle.js";
import { useCycleDay } from "./cycleStore.js";
import { GlassArt, MealArt, ShoeArt } from "../art/ringArt.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import markOnLight from "../assets/brand/ti-mark-on-light.png";
import thali from "../assets/thali/thali.webp";
import { AASHA_SCRIPT, CHECKIN, FOOD_METHODS, NUTRIENTS, RANKS, TARGETS, mealKcal } from "./data.js";

const fmt = (n) => Math.round(n).toLocaleString("en-IN");
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/* ─── shared bits ─────────────────────────────────────────────────────── */
export function StatusBar() {
  return (
    <div className="ap-status" aria-hidden="true">
      <span>4:12</span>
      <span className="ap-status__icons">
        <i className="ap-sig" />
        <i className="ap-bat" />
      </span>
    </div>
  );
}

export function TabBar({ active = "home" }) {
  const tabs = [
    ["home", House, "Home"],
    ["live", Radio, null],
    ["add", Plus, null],
    ["progress", ChartNoAxesColumn, null],
    ["me", User, null],
  ];
  return (
    <nav className="ap-tabbar" aria-hidden="true">
      {tabs.map(([id, Icon, label]) =>
        id === "add" ? (
          <span key={id} className="ap-tabbar__add">
            <Icon size={18} strokeWidth={2.6} />
          </span>
        ) : (
          <span key={id} className={`ap-tabbar__tab${active === id ? " is-on" : ""}`}>
            <Icon size={16} strokeWidth={2.2} />
            {active === id && label && <b>{label}</b>}
          </span>
        ),
      )}
    </nav>
  );
}

function Ring({ size = 64, stroke = 7, progress, color, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="ap-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1A2142" strokeWidth={stroke} />
        <circle
          className="ap-ring__arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamp01(progress))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ap-ring__in">{children}</span>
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

/** Smoothly follows a changing array of numbers (for the radar). */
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

/* ─── Today ───────────────────────────────────────────────────────────── */
export function TodayScreen({ kcal, water, steps, onGlass, interactive = true }) {
  return (
    <div className="ap-scr ap-scr--today">
      <header className="ap-hello">
        <span className="ap-hello__logo">
          <img src={markOnLight} alt="" width="24" height="18" />
        </span>
        <span className="ap-hello__text">
          <span>Good afternoon</span>
          <b>Today</b>
        </span>
        <span className="ap-iconbtn">
          <MessageCircle size={15} />
        </span>
        <span className="ap-avatar">
          <User size={15} />
        </span>
      </header>

      <section className="ap-card ap-today3">
        <div className="ap-today3__top">
          <div>
            <p className="ap-label">Today's 3</p>
            <p className="ap-today3__title">Close any one to keep your streak</p>
          </div>
          <span className="ap-streak">
            <Flame size={12} /> 12
          </span>
        </div>
        <div className="ap-rings">
          <div className="ap-ringstat">
            <Ring progress={kcal / TARGETS.kcal} color="#17C98F">
              <MealArt size={36} />
            </Ring>
            <b>Meal</b>
            <span className="ap-num">
              {fmt(kcal)} / {fmt(TARGETS.kcal)}
            </span>
          </div>
          <div className="ap-ringstat">
            <Ring progress={water / TARGETS.water} color="#4D8DF8">
              <GlassArt size={34} level={water / TARGETS.water} />
            </Ring>
            <b>Water</b>
            <span className="ap-num">
              {water.toFixed(1)} / {TARGETS.water} L
            </span>
            {interactive && (
              <button type="button" className="ap-glass" onClick={onGlass} disabled={water >= TARGETS.water}>
                <GlassArt size={15} level={0.75} /> + Glass
              </button>
            )}
          </div>
          <div className="ap-ringstat">
            <Ring progress={steps / TARGETS.steps} color="#F0A84B">
              <ShoeArt size={36} />
            </Ring>
            <b>Move</b>
            <span className="ap-num">{fmt(steps)} steps</span>
          </div>
        </div>
      </section>

      <div className="ap-card ap-row">
        <span className="ap-row__icon ap-row__icon--gold">
          <Dumbbell size={16} />
        </span>
        <span className="ap-row__text">
          <span className="ap-label">Your workout plan</span>
          <b>Upper body at home</b>
          <span>6 exercises · 35 min</span>
        </span>
        <ChevronRight size={15} className="ap-row__go" />
      </div>
      <div className="ap-card ap-row">
        <span className="ap-row__icon ap-row__icon--green">
          <Salad size={16} />
        </span>
        <span className="ap-row__text">
          <span className="ap-label">Your diet plan</span>
          <b>1,800 kcal vegetarian fat loss</b>
          <span>105 g protein · 6 meals</span>
        </span>
        <ChevronRight size={15} className="ap-row__go" />
      </div>
      <p className="ap-remind">
        <Bell size={13} /> Next glass of water at 4:30 pm
      </p>
      <TabBar active="home" />
    </div>
  );
}

/* ─── Nutrition: five ways to log ─────────────────────────────────────── */
// Where each dish sits in thali.webp, in % of the photo (x, y).
const DISH_PINS = [
  ["Dal", 32, 29],
  ["Palak paneer", 54, 21],
  ["Raita", 73, 35],
  ["Sprouts", 49, 46],
  ["Rice", 32, 60],
  ["Roti", 63, 62],
];

function MethodPanel({ method }) {
  const typed = useTypewriter(method.typed ?? "roti", method.id === "type" || method.id === "search", 16);
  switch (method.id) {
    case "snap":
      // The camera: it finds focus on the plate, the shutter clicks with a
      // flash, the photo settles, then each dish is tagged where it sits.
      return (
        <div className="ap-panel">
          <div className="ap-cam">
            <div className="ap-cam__shot">
              <img src={thali} alt="" />
              {DISH_PINS.map(([name, x, y], i) => (
                <span key={name} className="ap-cam__pin" style={{ left: `${x}%`, top: `${y}%`, "--i": i }}>
                  <i />
                  <b>{name}</b>
                </span>
              ))}
            </div>
            <span className="ap-cam__corner ap-cam__corner--tl" />
            <span className="ap-cam__corner ap-cam__corner--tr" />
            <span className="ap-cam__corner ap-cam__corner--bl" />
            <span className="ap-cam__corner ap-cam__corner--br" />
            <span className="ap-cam__focus" />
            <span className="ap-cam__shutter">
              <i />
            </span>
            <span className="ap-cam__flash" />
            <span className="ap-cam__tag">
              <Sparkles size={11} /> 6 dishes found
            </span>
          </div>
          <ul className="ap-found">
            {method.items.map(([name, k], i) => (
              <li key={name} style={{ "--i": i }}>
                <span>{name}</span>
                <span className="ap-num">{k}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    case "barcode":
      return (
        <div className="ap-panel">
          <div className="ap-pack">
            <div className="ap-pack__wrap">
              <b>Protein bar</b>
              <span>20 g protein · 60 g</span>
              <i className="ap-barcode" />
            </div>
            <span className="ap-laser" />
          </div>
          <div className="ap-result">
            <ScanBarcode size={16} />
            <span>
              <b>Protein bar</b>
              <span>1 bar · 210 kcal · 20 g protein</span>
            </span>
          </div>
        </div>
      );
    case "search":
      return (
        <div className="ap-panel">
          <div className="ap-input">
            <Search size={14} />
            <span>
              {typed}
              <i className="ap-caret" />
            </span>
          </div>
          <p className="ap-hint">Indian servings built in</p>
          <ul className="ap-results">
            {method.results.map(([name, k], i) => (
              <li key={name} style={{ "--i": i }} className={i === 0 ? "is-picked" : ""}>
                <span>{name}</span>
                <span className="ap-num">{k}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    case "type":
      return (
        <div className="ap-panel">
          <div className="ap-input ap-input--tall">
            <Keyboard size={14} />
            <span>
              {typed}
              <i className="ap-caret" />
            </span>
            <Mic size={14} className="ap-input__mic" />
          </div>
          <p className="ap-hint">Understood as</p>
          <ul className="ap-found ap-found--late">
            {method.items.map(([name, k], i) => (
              <li key={name} style={{ "--i": i }}>
                <span>{name}</span>
                <span className="ap-num">{k}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    default:
      return (
        <div className="ap-panel">
          <div className="ap-card ap-yday">
            <p className="ap-label">Yesterday's breakfast</p>
            <b>Paneer besan chilla</b>
            <span className="ap-num">408 kcal · 1 item</span>
            <span className="ap-yday__copy">
              <Copy size={13} /> Same as yesterday
            </span>
          </div>
        </div>
      );
  }
}

export function FoodScreen({ methodId, kcal, added, onAdd, run = 0 }) {
  const method = FOOD_METHODS.find((m) => m.id === methodId) ?? FOOD_METHODS[0];
  const k = mealKcal(method);
  const done = added.includes(method.id);
  const Icon = { snap: Camera, barcode: ScanBarcode, search: Search, type: Keyboard, yesterday: Copy }[method.id];
  return (
    <div className="ap-scr ap-scr--food">
      <header className="ap-scrhead">
        <b>Nutrition</b>
        <span className="ap-num">
          {fmt(kcal)} of {fmt(TARGETS.kcal)} kcal today
        </span>
      </header>
      <div className="ap-kcalbar">
        <span style={{ width: `${clamp01(kcal / TARGETS.kcal) * 100}%` }} />
      </div>
      <p className="ap-method-title">
        <Icon size={14} /> {method.label}
      </p>
      <MethodPanel key={`${method.id}-${run}`} method={method} />
      <button type="button" className="ap-add" onClick={() => onAdd(method)} disabled={done}>
        {done ? (
          <>
            <Check size={14} strokeWidth={3} /> Added to {method.meal.toLowerCase()}
          </>
        ) : (
          <>
            Add to {method.meal.toLowerCase()} · <span className="ap-num">{k}</span> kcal
          </>
        )}
      </button>
    </div>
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
    <div className="ap-scr ap-scr--cycle" style={{ "--ph": phase.color, "--glow": phase.glow }}>
      <header className="ap-cyhead">
        <ChevronLeft size={18} />
        <span>
          <b>Cycle</b>
          <span>
            Day {day} · {phase.long}
          </span>
        </span>
      </header>
      <SeasonSky phaseKey={phase.key} className="ap-cysky">
        <CycleDial day={day} size={134}>
          <b className="cy-dial__num cy-dial__num--sm">{day}</b>
          <span className="cy-dial__season cy-dial__season--sm">
            <Icon size={11} /> {phase.season}
          </span>
        </CycleDial>
        <div className="ap-cysky__side">
          <span className="ap-cychip">{toPeriod === 1 ? "Period tomorrow" : `Period in ${toPeriod} days`}</span>
          <span className="ap-cychip">{toOv === 0 ? "Ovulation today" : `Ovulation in ${toOv} days`}</span>
          <p>{phase.mood}</p>
        </div>
      </SeasonSky>
      <div className="ap-card ap-cyfeel">
        <p className="ap-label">How you may feel</p>
        <ul>
          {FEELINGS.map((f) => (
            <li key={f.key}>
              <span>{f.label}</span>
              <span className="ap-cyfeel__dots">
                {[1, 2, 3, 4, 5].map((n) => (
                  <i key={n} data-on={n <= f.levels[phase.key] || undefined} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="ap-card ap-cytrain">
        <p className="ap-label">Train with your cycle · today</p>
        <b className="ap-cytrain__line">{phase.push.headline}</b>
        <div className="ap-cytrain__rows">
          <span>Working weights</span>
          <b>{lighter ? `↓ ${lighter}% lighter` : "Unchanged"}</b>
          <span>Rest between sets</span>
          <b>{phase.push.rest ? `+ ${phase.push.rest} s` : "Unchanged"}</b>
        </div>
        {reduced ? (
          <span className="ap-cytrain__btn">Adapt my plan to my {phase.label.toLowerCase()} phase</span>
        ) : (
          <span className="ap-cytrain__note">High-energy window: train at full intensity</span>
        )}
      </div>
    </div>
  );
}

/* ─── Deficiency detector ─────────────────────────────────────────────── */
const RADAR_COLORS = ["#F0607A", "#A78BFA", "#F6C453", "#E8EDF7", "#5EE6B8", "#9BB4FF", "#4DC3F8", "#8BE38B", "#F0A84B", "#FF9F68", "#C9A2FF"];

export function BodyScreen({ scores }) {
  const shown = useEased(scores);
  const size = 236;
  const c = size / 2;
  const R = 86;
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
    <div className="ap-scr ap-scr--body">
      <header className="ap-scrhead">
        <b>
          Deficiency detector <span className="ap-beta">Beta</span>
        </b>
        <span>Symptom screening · not a diagnosis</span>
      </header>
      <div className="ap-radar">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          {[0.33, 0.66, 1].map((k) => (
            <circle key={k} cx={c} cy={c} r={R * k} fill="none" stroke="#2A3A5A" strokeDasharray={k < 1 ? "3 4" : undefined} />
          ))}
          {NUTRIENTS.map((n, i) => {
            const [x, y] = pt(i, 1);
            return <line key={n.id} x1={c} y1={c} x2={x} y2={y} stroke="#22304D" />;
          })}
          <polygon points={poly} fill="rgba(94,230,184,.22)" stroke="#5EE6D8" strokeWidth="2" strokeLinejoin="round" />
          {shown.map((v, i) => {
            const [x, y] = pt(i, 0.18 + v * 0.82);
            return <circle key={i} cx={x} cy={y} r="4" fill={RADAR_COLORS[i]} stroke="#0A1226" strokeWidth="1.5" />;
          })}
          {NUTRIENTS.map((n, i) => {
            const [x, y] = pt(i, 1.2);
            return (
              <text key={n.id} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="ap-radar__lbl">
                {n.short}
              </text>
            );
          })}
        </svg>
      </div>
      <div className="ap-card ap-scan">
        <p className="ap-label">Most likely low</p>
        {top.map((n) => (
          <div key={n.id} className="ap-scan__row">
            <span>{n.label}</span>
            <span className="ap-scan__bar">
              <span style={{ width: `${Math.round(n.v * 100)}%` }} />
            </span>
            <span className="ap-num">{Math.round(n.v * 100)}%</span>
          </div>
        ))}
      </div>
      <div className="ap-tools">
        <span>Micronutrient check</span>
        <span>Blood report</span>
        <span>Body-fat scan</span>
        <span>Cycle tracker</span>
      </div>
    </div>
  );
}

/* ─── Movement ────────────────────────────────────────────────────────── */
const ROAD = "M24 238 C70 244 150 236 200 214 C250 192 238 166 190 160 C130 152 60 150 66 118 C72 88 170 96 206 80 C232 68 228 46 214 30";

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
  const km = (steps * 0.00072).toFixed(2);
  const burn = Math.round(steps * 0.04);
  const mins = Math.round(steps / 105);
  return (
    <div className="ap-scr ap-scr--move">
      <header className="ap-move__head">
        <span className="ap-label">Movement</span>
        <b>{p >= 1 ? "Goal reached" : "Good day to move"}</b>
      </header>
      <p className="ap-move__steps">
        <b className="ap-num">{fmt(steps)}</b> steps
      </p>
      <div className="ap-move__chips">
        <span className="is-light ap-num">{Math.round(p * 100)}% of 10,000</span>
        <span className="ap-num">{p >= 1 ? "10,000 done" : `${fmt(TARGETS.steps - steps)} to go`}</span>
      </div>
      <svg className="ap-road" viewBox="0 0 260 260" aria-hidden="true">
        <circle cx="146" cy="70" r="22" fill="#F6D36B" opacity="0.9" />
        <path d="M0 200 C60 170 120 190 170 160 C210 136 240 150 260 140 L260 260 L0 260 Z" fill="#1E3F8C" opacity="0.7" />
        <path d="M0 120 C40 100 90 116 140 98 C190 80 230 90 260 70 L260 260 L0 260 Z" fill="#1A3577" opacity="0.6" />
        <path ref={path} d={ROAD} fill="none" stroke="#3A4F86" strokeWidth="12" strokeLinecap="round" />
        <path d={ROAD} fill="none" stroke="#C9D4F2" strokeWidth="1.6" strokeDasharray="5 6" opacity="0.55" />
        {len > 0 && (
          <path
            d={ROAD}
            fill="none"
            stroke="#F6D36B"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${len * p} ${len}`}
          />
        )}
        {milestones.map(
          (m) =>
            m && (
              <g key={m.f}>
                <circle cx={m.x} cy={m.y} r="7" fill="#0E1A3A" stroke={p >= m.f ? "#F6D36B" : "#8EA0CC"} strokeWidth="2" />
                <text x={m.x + 12} y={m.y + 4} className="ap-road__lbl">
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
      <div className="ap-move__sheet">
        <div className="ap-move__stats">
          <span>
            <b className="ap-num">{km}</b> km
          </span>
          <span>
            <b className="ap-num">{burn}</b> kcal
          </span>
          <span>
            <b className="ap-num">{mins}</b> min
          </span>
        </div>
        <span className="ap-move__start">
          <Play size={13} fill="currentColor" /> Start a walk or run
        </span>
      </div>
    </div>
  );
}

/* ─── Aasha ───────────────────────────────────────────────────────────── */
export function AashaScreen({ asked, onAsk }) {
  const item = asked == null ? null : AASHA_SCRIPT[asked];
  const [phase, setPhase] = useState("idle");
  useEffect(() => {
    if (asked == null) return undefined;
    setPhase("typing");
    const id = window.setTimeout(() => setPhase("answer"), prefersReducedMotion() ? 0 : 900);
    return () => window.clearTimeout(id);
  }, [asked]);
  const answer = useTypewriter(item?.a ?? "", phase === "answer", 70);
  const log = useRef(null);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [answer, phase]);
  return (
    <div className="ap-scr ap-scr--aasha">
      <header className="ap-chathead">
        <AashaCharacter size={40} mode={phase === "answer" && answer.length < (item?.a.length ?? 0) ? "talk" : "idle"} label="" />
        <span>
          <b>
            Aasha <span className="ap-pill">AI coach</span>
          </b>
          <span className="ap-chathead__on">Always here · knows your plan</span>
        </span>
      </header>
      <div className="ap-chatlog" ref={log}>
        <p className="ap-bubble ap-bubble--her">Hi! I'm Aasha. Ask me anything about your plan, your food or your training.</p>
        {item && <p className="ap-bubble ap-bubble--me">{item.q}</p>}
        {item && phase === "typing" && (
          <p className="ap-bubble ap-bubble--her ap-bubble--dots" aria-label="Aasha is typing">
            <i />
            <i />
            <i />
          </p>
        )}
        {item && phase === "answer" && <p className="ap-bubble ap-bubble--her">{answer}</p>}
      </div>
      <div className="ap-chips">
        {AASHA_SCRIPT.map((s, i) => (
          <button key={s.q} type="button" className={`ap-chip${asked === i ? " is-on" : ""}`} onClick={() => onAsk(i)}>
            {s.q}
          </button>
        ))}
      </div>
      <div className="ap-input ap-input--chat">
        <span>Ask Aasha anything…</span>
        <Send size={14} />
      </div>
      <p className="ap-foot">With Pro &amp; Pro Max · Not medical advice</p>
    </div>
  );
}

/* ─── Learn + weekly check-in ─────────────────────────────────────────── */
export function HabitsScreen({ picks, onPick, submitted, onSubmit, xp }) {
  const ranked = xp >= RANKS.next;
  const ready = picks.every((p) => p != null);
  return (
    <div className="ap-scr ap-scr--habits">
      <section className="ap-rank">
        <div className="ap-rank__top">
          <span>
            <span className="ap-rank__over">Your rank</span>
            <b>{ranked ? RANKS.to : RANKS.from}</b>
            <span className="ap-num">
              {xp} XP · {ranked ? "next: Athlete" : `next: ${RANKS.to}`}
            </span>
          </span>
          <Trophy size={22} />
        </div>
        <span className="ap-rank__bar">
          <span style={{ width: `${ranked ? 8 : Math.min(100, (xp / RANKS.next) * 100)}%` }} />
        </span>
        <div className="ap-rank__stats">
          <span>
            <b className="ap-num">6/70</b> read
          </span>
          <span>
            <b className="ap-num">1/14</b> quizzes
          </span>
          <span>
            <BookOpen size={12} /> Learn
          </span>
        </div>
      </section>

      <section className="ap-card ap-checkin">
        <p className="ap-label">30-second check-in</p>
        <b className="ap-checkin__title">How was your week?</b>
        {CHECKIN.map((row, r) => (
          <div key={row.q} className="ap-checkin__row">
            <span>{row.q}</span>
            <div>
              {row.options.map((o, i) => (
                <button
                  key={o}
                  type="button"
                  className={`ap-opt${picks[r] === i ? " is-on" : ""}`}
                  aria-pressed={picks[r] === i}
                  onClick={() => onPick(r, i)}
                  disabled={submitted}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button type="button" className={`ap-submit${submitted ? " is-sent" : ""}`} onClick={onSubmit} disabled={!ready || submitted}>
          {submitted ? (
            <>
              <Check size={14} strokeWidth={3} /> Sent to your coach · +{RANKS.reward} XP
            </>
          ) : (
            "Submit"
          )}
        </button>
      </section>

      <section className="ap-card ap-challenge">
        <span>
          <b>7-day streak challenge</b>
          <span className="ap-num">Day {submitted ? 4 : 3} of 7 · 24 joined</span>
        </span>
        <span className="ap-dots">
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i} className={i < (submitted ? 4 : 3) ? "is-on" : ""} />
          ))}
        </span>
      </section>
    </div>
  );
}

/* ─── Plans ───────────────────────────────────────────────────────────── */
export function PlansScreen() {
  const plans = [
    ["Lite", "₹999", "1 month", null],
    ["Pro", "₹7,997", "3 months", "Most popular"],
    ["Pro Max", "₹8,333", "a month", null],
  ];
  return (
    <div className="ap-scr ap-scr--plans">
      <header className="ap-scrhead">
        <b>Plans</b>
        <span>Upgrade any time</span>
      </header>
      <p className="ap-trial">
        <Sparkles size={13} /> Your first plan starts with a 7-day free trial
      </p>
      {plans.map(([name, price, per, tag]) => (
        <div key={name} className={`ap-card ap-planrow${tag ? " is-pick" : ""}`}>
          <span>
            <b>{name}</b>
            {tag && <span className="ap-pill ap-pill--mint">{tag}</span>}
          </span>
          <span className="ap-planrow__price">
            <b className="ap-num">{price}</b>
            <span>{per}</span>
          </span>
        </div>
      ))}
      <p className="ap-foot">Paid through Google Play · cancel any time</p>
      <TabBar active="me" />
    </div>
  );
}

