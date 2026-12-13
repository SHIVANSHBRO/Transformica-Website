// Tactile answer controls for the fitness check. Every one works with a
// mouse, a finger and the keyboard, and gives a light haptic on Android.
import { useEffect, useId, useRef, useState } from "react";
import { Activity, Check, Dumbbell, Flame, Leaf, Moon } from "lucide-react";
import { tapHaptic } from "../lib/haptics.js";
import { prefersReducedMotion } from "../lib/capabilities.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const snap = (v, step) => Math.round(v / step) * step;

/* ─── big answer keys (1–4 on the keyboard) ───────────────────────────── */
export function ChoiceKeys({ options, value, onPick, label, twoLine = false }) {
  return (
    <div className="ft-choices" role="radiogroup" aria-label={label}>
      {options.map((o, i) => {
        const text = typeof o === "string" ? o : o.label;
        const note = typeof o === "string" ? null : o.note;
        return (
          <button
            key={text}
            type="button"
            role="radio"
            aria-checked={value === i}
            className={`tx-choice ft-choice${twoLine ? " ft-choice--two" : ""}`}
            onPointerDown={() => tapHaptic(8)}
            onClick={() => onPick(i)}
          >
            <span className="tx-choice__kbd" aria-hidden="true">
              {i + 1}
            </span>
            <span className="ft-choice__text">
              {text}
              {note && <span className="ft-choice__note">{note}</span>}
            </span>
            {value === i && <Check size={18} strokeWidth={3} className="ft-choice__tick" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

/* ─── flip tiles (goal) ───────────────────────────────────────────────── */
const GOAL_ICONS = [Flame, Dumbbell, Activity, Leaf];

export function FlipTiles({ options, value, onPick, label }) {
  return (
    <div className="ft-flips" role="radiogroup" aria-label={label}>
      {options.map((o, i) => {
        const Icon = GOAL_ICONS[i];
        const on = value === i;
        return (
          <button
            key={o.label}
            type="button"
            role="radio"
            aria-checked={on}
            className="ft-flip"
            data-on={on}
            onPointerDown={() => tapHaptic(8)}
            onClick={() => onPick(i)}
          >
            <span className="ft-flip__inner">
              <span className="ft-flip__face ft-flip__front">
                <span className="ft-flip__icon">
                  <Icon size={26} aria-hidden="true" />
                </span>
                <span className="ft-flip__label">{o.label}</span>
                <span className="ft-flip__kbd" aria-hidden="true">
                  {i + 1}
                </span>
              </span>
              <span className="ft-flip__face ft-flip__back" aria-hidden="true">
                <Check size={26} strokeWidth={3} />
                <span className="ft-flip__label">{o.label}</span>
                <span className="ft-flip__note">{o.note}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ─── ruler dial (age, height, weight) ────────────────────────────────── */
const PX = 12; // pixels per step on the ruler

export function Ruler({ label, value, onChange, min, max, step, unit }) {
  const box = useRef(null);
  const drag = useRef(null);
  const [width, setWidth] = useState(320);
  const id = useId();
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const set = (v) => {
    const next = clamp(snap(v, step), min, max);
    if (next !== value) {
      if (Math.round(next / step) % 5 === 0) tapHaptic(3);
      onChange(next);
    }
  };
  const steps = Math.round((max - min) / step);
  const offset = width / 2 - ((value - min) / step) * PX;
  const major = step < 1 ? 5 : 5; // a long tick every 5 units
  const ticks = [];
  for (let i = 0; i <= steps; i++) {
    const v = min + i * step;
    const isMajor = Math.abs(v / major - Math.round(v / major)) < 1e-6;
    const isHalf = !isMajor && Number.isInteger(v);
    ticks.push(
      <g key={i} transform={`translate(${i * PX} 0)`}>
        <line x1="0" x2="0" y1="0" y2={isMajor ? 26 : isHalf ? 16 : 10} />
        {isMajor && Math.abs(v / 10 - Math.round(v / 10)) < 1e-6 && (
          <text x="0" y="44" textAnchor="middle">
            {v}
          </text>
        )}
      </g>,
    );
  }
  return (
    <div className="ft-ruler">
      <div className="ft-ruler__head">
        <span id={`${id}-l`}>{label}</span>
        <b className="tx-num">
          {Number.isInteger(value) ? value : value.toFixed(1)}
          <span> {unit}</span>
        </b>
      </div>
      <div
        ref={box}
        className="ft-ruler__track"
        role="slider"
        tabIndex={0}
        aria-labelledby={`${id}-l`}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value} ${unit}`}
        onKeyDown={(e) => {
          const big = step * (step < 1 ? 10 : 5);
          const map = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big };
          if (e.key in map) {
            e.preventDefault();
            set(value + map[e.key]);
          } else if (e.key === "Home") {
            e.preventDefault();
            set(min);
          } else if (e.key === "End") {
            e.preventDefault();
            set(max);
          }
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, v: value, id: e.pointerId };
          box.current.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current?.id !== e.pointerId) return;
          set(drag.current.v - ((e.clientX - drag.current.x) / PX) * step);
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <svg className="ft-ruler__ticks" width={steps * PX + 1} height="52" style={{ transform: `translateX(${offset}px)` }} aria-hidden="true">
          {ticks}
        </svg>
        <span className="ft-ruler__needle" aria-hidden="true" />
      </div>
    </div>
  );
}

/* ─── sleep dial ──────────────────────────────────────────────────────── */
const ARC_START = 135; // degrees, 0 = 3 o'clock, clockwise
const ARC_SWEEP = 270;

export function SleepDial({ value, onChange, min, max, step }) {
  const svg = useRef(null);
  const dragging = useRef(false);
  const size = 260;
  const c = size / 2;
  const R = 100;
  const t = (value - min) / (max - min);
  const angle = ((ARC_START + t * ARC_SWEEP) * Math.PI) / 180;
  const knob = [c + Math.cos(angle) * R, c + Math.sin(angle) * R];
  const arc = (from, to) => {
    const a0 = (from * Math.PI) / 180;
    const a1 = (to * Math.PI) / 180;
    const large = to - from > 180 ? 1 : 0;
    return `M ${c + Math.cos(a0) * R} ${c + Math.sin(a0) * R} A ${R} ${R} 0 ${large} 1 ${c + Math.cos(a1) * R} ${c + Math.sin(a1) * R}`;
  };
  const fromPointer = (e) => {
    const r = svg.current.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    let deg = (Math.atan2(y, x) * 180) / Math.PI;
    deg = (deg - ARC_START + 720) % 360;
    if (deg > ARC_SWEEP) deg = deg > ARC_SWEEP + (360 - ARC_SWEEP) / 2 ? 0 : ARC_SWEEP;
    const v = clamp(snap(min + (deg / ARC_SWEEP) * (max - min), step), min, max);
    if (v !== value) {
      tapHaptic(3);
      onChange(v);
    }
  };
  const words = value < 5 ? "Very little" : value < 6.5 ? "A bit short" : value <= 8.5 ? "A healthy night" : "A long night";
  return (
    <div className="ft-dial">
      <svg
        ref={svg}
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="slider"
        tabIndex={0}
        aria-label="Hours of sleep on a normal night"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value} hours`}
        onKeyDown={(e) => {
          const map = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step };
          if (e.key in map) {
            e.preventDefault();
            onChange(clamp(value + map[e.key], min, max));
          }
        }}
        onPointerDown={(e) => {
          dragging.current = true;
          svg.current.setPointerCapture?.(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && fromPointer(e)}
        onPointerUp={() => {
          dragging.current = false;
        }}
      >
        <defs>
          <linearGradient id="ft-sleep" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#2E5CF6" />
            <stop offset="1" stopColor="#8AA6FF" />
          </linearGradient>
        </defs>
        <path d={arc(ARC_START, ARC_START + ARC_SWEEP)} fill="none" stroke="#1D2442" strokeWidth="22" strokeLinecap="round" />
        {t > 0.001 && (
          <path d={arc(ARC_START, ARC_START + t * ARC_SWEEP)} fill="none" stroke="url(#ft-sleep)" strokeWidth="22" strokeLinecap="round" />
        )}
        {Array.from({ length: max - min + 1 }, (_, i) => {
          const a = ((ARC_START + (i / (max - min)) * ARC_SWEEP) * Math.PI) / 180;
          return (
            <text key={i} x={c + Math.cos(a) * (R - 34)} y={c + Math.sin(a) * (R - 34) + 4} textAnchor="middle" className="ft-dial__n">
              {min + i}
            </text>
          );
        })}
        <circle cx={knob[0]} cy={knob[1]} r="17" fill="#FFFFFF" className="ft-dial__knob" />
        <circle cx={knob[0]} cy={knob[1]} r="6" fill="#2E5CF6" />
      </svg>
      <div className="ft-dial__read">
        <Moon size={20} aria-hidden="true" />
        <b className="tx-num">{Number.isInteger(value) ? value : value.toFixed(1)} h</b>
        <span>{words}</span>
      </div>
    </div>
  );
}

/* ─── stress ball: press and hold to squeeze ──────────────────────────── */
export function StressBall({ options, value, onPick }) {
  const [squeeze, setSqueeze] = useState(value == null ? 0 : value / (options.length - 1));
  const holding = useRef(null);
  const current = useRef(squeeze);
  const level = Math.min(options.length - 1, Math.floor(squeeze * options.length));
  useEffect(() => () => cancelAnimationFrame(holding.current?.raf ?? 0), []);
  const start = (e) => {
    e.preventDefault();
    tapHaptic(6);
    const t0 = performance.now();
    const dur = prefersReducedMotion() ? 900 : 2200;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      current.current = k;
      setSqueeze(k);
      holding.current.raf = requestAnimationFrame(tick);
    };
    holding.current = { raf: requestAnimationFrame(tick) };
  };
  const end = () => {
    if (!holding.current) return;
    cancelAnimationFrame(holding.current.raf);
    holding.current = null;
    const lvl = Math.min(options.length - 1, Math.floor(current.current * options.length));
    tapHaptic(12);
    onPick(lvl);
  };
  const sx = 1 + squeeze * 0.34;
  const sy = 1 - squeeze * 0.3;
  return (
    <div className="ft-stress">
      <button
        type="button"
        className="ft-ball"
        aria-label="Press and hold to squeeze the stress ball"
        onPointerDown={start}
        onPointerUp={end}
        onPointerLeave={end}
        onPointerCancel={end}
        onContextMenu={(e) => e.preventDefault()}
        style={{ "--sx": sx, "--sy": sy, "--heat": squeeze }}
      >
        <span className="ft-ball__body">
          <span className="ft-ball__face" aria-hidden="true">
            <i />
            <i />
            <b style={{ "--frown": squeeze }} />
          </span>
        </span>
        <span className="ft-ball__shadow" aria-hidden="true" />
      </button>
      <p className="ft-stress__read" aria-live="polite">
        {squeeze > 0 || value != null ? options[value ?? level] : "Press and hold"}
      </p>
      <ChoiceKeys options={options} value={value} onPick={onPick} label="Stress level" />
    </div>
  );
}

/* ─── pick-any chips (health) ─────────────────────────────────────────── */
export function MultiChips({ options, value, onChange }) {
  const toggle = (o) => {
    tapHaptic(6);
    onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  };
  return (
    <div className="ft-multi" role="group" aria-label="Pick any that apply">
      {options.map((o, i) => (
        <button key={o} type="button" className="ft-chip" aria-pressed={value.includes(o)} onClick={() => toggle(o)}>
          <span className="ft-chip__box" aria-hidden="true">
            {value.includes(o) ? <Check size={14} strokeWidth={3.2} /> : i + 1}
          </span>
          {o}
        </button>
      ))}
      <button type="button" className="ft-chip ft-chip--none" aria-pressed={value.length === 0} onClick={() => onChange([])}>
        None of these
      </button>
    </div>
  );
}
