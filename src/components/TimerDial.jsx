// The kitchen timer the recipes page opens with: turn it, and it says how long
// someone has. A slider for the keyboard and screen readers.
import { useEffect, useRef, useState } from "react";
import { TIME_MAX, TIME_STEP } from "../data/recipeFilters.js";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { Flames } from "./Flames.jsx";

const NUMBERS = Array.from({ length: 12 }, (_, i) => (i + 1) * 5);
const spot = (min, r) => {
  const a = (min / 60) * Math.PI * 2;
  return [200 + Math.sin(a) * r, 200 - Math.cos(a) * r];
};

export function TimerDial({ value, onChange, children }) {
  const box = useRef(null);
  const held = useRef(null);
  const [live, setLive] = useState(null); // where the hand is while it's being turned
  const [intro, setIntro] = useState(() => (prefersReducedMotion() ? null : 0)); // it winds itself up once, so it's clear that it turns
  const at = live ?? (intro === null ? value : value * intro);
  useEffect(() => {
    if (intro === null) return undefined;
    let raf = 0;
    const t0 = performance.now() + 250;
    const go = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1100));
      const c = 1.3;
      setIntro((was) => (was === null || k >= 1 ? null : 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2));
      if (k < 1) raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const read = (e) => {
    const b = box.current.getBoundingClientRect();
    const a = Math.atan2(e.clientX - (b.left + b.width / 2), -(e.clientY - (b.top + b.height / 2)));
    return ((a / (Math.PI * 2) + 1) % 1) * 60;
  };
  const set = (raw) => {
    const to = Math.min(TIME_MAX, Math.max(TIME_STEP, Math.round(raw / TIME_STEP) * TIME_STEP));
    if (to === held.current?.last) return;
    if (held.current) held.current.last = to;
    tapHaptic(6);
    onChange(to);
  };
  const turn = (e) => {
    if (!held.current) return;
    let raw = read(e);
    // it stops at both ends, like a real one, instead of jumping from an hour to nothing
    const was = held.current.at;
    if (was > 45 && raw < 15) raw = 60;
    else if (was < 15 && raw > 45) raw = TIME_STEP;
    held.current.at = raw;
    setLive(Math.max(TIME_STEP * 0.6, raw));
    set(raw);
  };
  const down = (e) => {
    if (e.button) return;
    setIntro(null);
    e.currentTarget.setPointerCapture(e.pointerId);
    held.current = { at: value === 60 ? 60 : value, last: value };
    // a tap far from the hand goes there straight away
    held.current.at = Math.abs(read(e) - value) > 6 ? read(e) : held.current.at;
    turn(e);
  };
  const up = () => {
    held.current = null;
    setLive(null);
  };
  const keys = (e) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3 }[e.key];
    const to = by ? value + by * TIME_STEP : e.key === "Home" ? TIME_STEP : e.key === "End" ? TIME_MAX : null;
    if (to === null) return;
    e.preventDefault();
    setIntro(null);
    onChange(Math.min(TIME_MAX, Math.max(TIME_STEP, to)));
  };
  return (
    <div className="rk-dial" ref={box} data-held={live !== null}>
      <Flames at={at} />
      <svg viewBox="0 0 400 400" aria-hidden="true">
        <defs>
          <linearGradient id="dial-arc" gradientUnits="userSpaceOnUse" x1="330" y1="120" x2="110" y2="300">
            <stop offset="0" stopColor="#FFC94F" />
            <stop offset="1" stopColor="#FF6430" />
          </linearGradient>
          <radialGradient id="dial-face" cx=".5" cy=".42" r=".6">
            <stop offset="0" stopColor="#27305C" />
            <stop offset=".62" stopColor="#151B3A" />
            <stop offset="1" stopColor="#0B0F24" />
          </radialGradient>
          <linearGradient id="dial-rim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3A4474" />
            <stop offset=".5" stopColor="#1B2145" />
            <stop offset="1" stopColor="#080B1A" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="194" fill="url(#dial-rim)" />
        <circle cx="200" cy="200" r="188" fill="#0C1029" />
        {Array.from({ length: 60 }, (_, i) => {
          const m = i + 1;
          const five = m % 5 === 0;
          const [a, b] = [spot(m, 184), spot(m, five ? 172 : 177)];
          return <line key={m} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} data-on={m <= at + 0.4} data-five={five} />;
        })}
        <circle cx="200" cy="200" r="150" fill="none" stroke="#1A2142" strokeWidth="26" />
        <circle className="rk-dial__glow" cx="200" cy="200" r="150" pathLength="60" strokeDasharray={`${at} 60`} transform="rotate(-90 200 200)" />
        <circle className="rk-dial__arc" cx="200" cy="200" r="150" pathLength="60" strokeDasharray={`${at} 60`} transform="rotate(-90 200 200)" stroke="url(#dial-arc)" />
        <circle cx="200" cy="200" r="134" fill="url(#dial-face)" />
        {NUMBERS.filter((n) => n % 15 === 0).map((n) => {
          const [x, y] = spot(n, 150);
          return (
            <text key={n} x={x} y={y} data-on={n <= at || n === TIME_MAX}>
              {n}
            </text>
          );
        })}
      </svg>
      <div className="rk-dial__dish">{children}</div>
      {/* only the ring itself turns the timer, so the page still scrolls under a thumb in the middle */}
      <svg className="rk-dial__grab" viewBox="0 0 400 400" aria-hidden="true">
        <circle cx="200" cy="200" r="164" onPointerDown={down} onPointerMove={turn} onPointerUp={up} onPointerCancel={up} />
      </svg>
      <div
        className="rk-dial__hand"
        style={{ "--a": `${at * 6}deg` }}
        role="slider"
        tabIndex={0}
        aria-label="How long have you got?"
        aria-valuemin={TIME_STEP}
        aria-valuemax={TIME_MAX}
        aria-valuenow={value}
        aria-valuetext={value >= TIME_MAX ? "An hour, no hurry" : `${value} minutes`}
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={turn}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <span className="tx-num">
          {value}
          <small>min</small>
        </span>
      </div>
    </div>
  );
}
