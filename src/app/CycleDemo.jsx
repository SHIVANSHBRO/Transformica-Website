import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { CycleDial, SEASON_ICON, SeasonSky } from "./CycleDial.jsx";
import { CYCLE, FEELINGS, HORMONES, PHASES, hormoneLevel, hormoneStory, hormoneWord, phaseOf } from "./cycle.js";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { useInView } from "../lib/useNearViewport.js";
import { tapHaptic } from "../lib/haptics.js";
import { setCycleDay as setDay, useCycleDay } from "./cycleStore.js";

// The App page's cycle infographic: one day of an example cycle, read four
// ways (where you are, what your hormones do, how you may feel, how hard to
// push). It plays through the cycle on its own until you take over: drag the
// dial or the chart, tap a phase, or use the arrow keys.

const STEP_MS = 560;

/* ─── hormone chart ─────────────────────────────────────────────────────── */
const CH = { w: 560, h: 178, left: 8, right: 8, top: 30, bottom: 26 };
const xOf = (day) => CH.left + ((day - 0.5) / CYCLE.length) * (CH.w - CH.left - CH.right);
const yOf = (v) => CH.top + (1 - v) * (CH.h - CH.top - CH.bottom);

function HormoneChart({ day, onScrub, drawn }) {
  const svg = useRef(null);
  const dragging = useRef(null);
  const paths = useMemo(
    () =>
      HORMONES.map((h) => {
        let d = "";
        for (let t = 0.5; t <= CYCLE.length + 0.5; t += 0.25) d += `${d ? "L" : "M"}${xOf(t).toFixed(1)} ${yOf(hormoneLevel(h.key, t)).toFixed(1)}`;
        return { ...h, d };
      }),
    [],
  );
  const dayAt = (e) => {
    const r = svg.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * CH.w;
    const d = Math.floor(((x - CH.left) / (CH.w - CH.left - CH.right)) * CYCLE.length) + 1;
    return Math.min(CYCLE.length, Math.max(1, d));
  };
  return (
    <svg
      ref={svg}
      className="cy-chart"
      viewBox={`0 0 ${CH.w} ${CH.h}`}
      data-drawn={drawn || undefined}
      aria-hidden="true"
      onPointerDown={(e) => {
        dragging.current = e.pointerId;
        svg.current.setPointerCapture?.(e.pointerId);
        onScrub(dayAt(e));
      }}
      onPointerMove={(e) => dragging.current === e.pointerId && onScrub(dayAt(e))}
      onPointerUp={() => (dragging.current = null)}
      onPointerCancel={() => (dragging.current = null)}
    >
      <defs>
        {HORMONES.map((h) => (
          <linearGradient key={h.key} id={`cy-fill-${h.key}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={h.color} stopOpacity=".22" />
            <stop offset="1" stopColor={h.color} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      {PHASES.map((p) => {
        const x0 = xOf(p.start - 0.5);
        const x1 = xOf(p.end + 0.5);
        const on = p.key === phaseOf(day).key;
        return (
          <g key={p.key}>
            <rect x={x0 + 1} y={CH.top - 6} width={x1 - x0 - 2} height={CH.h - CH.top - CH.bottom + 6} rx="8" fill={p.color} className="cy-chart__band" data-on={on || undefined} />
            <rect x={x0 + 1} y={CH.h - CH.bottom + 6} width={x1 - x0 - 2} height="5" rx="2.5" fill={p.color} opacity={on ? 1 : 0.45} />
            <text x={(x0 + x1) / 2} y={CH.top - 13} textAnchor="middle" className="cy-chart__phase" data-on={on || undefined}>
              {p.label}
            </text>
          </g>
        );
      })}
      {paths.map((h) => (
        <path key={`${h.key}-a`} d={`${h.d}L${xOf(CYCLE.length + 0.5)} ${yOf(0)}L${xOf(0.5)} ${yOf(0)}Z`} fill={`url(#cy-fill-${h.key})`} className="cy-chart__area" />
      ))}
      {paths.map((h) => (
        <path key={h.key} d={h.d} pathLength="1" stroke={h.color} className="cy-chart__line" />
      ))}
      {[1, 7, 14, 21, 28].map((d) => (
        <text key={d} x={xOf(d)} y={CH.h - 2} textAnchor="middle" className="cy-chart__day">
          {d}
        </text>
      ))}
      <g className="cy-chart__head" style={{ transform: `translateX(${xOf(day)}px)` }}>
        <line x1="0" x2="0" y1={CH.top - 4} y2={CH.h - CH.bottom + 2} />
      </g>
      {HORMONES.map((h) => (
        <circle key={h.key} r="5" className="cy-chart__dot" fill={h.color} style={{ transform: `translate(${xOf(day)}px, ${yOf(hormoneLevel(h.key, day))}px)` }} />
      ))}
    </svg>
  );
}

/* ─── how hard to push: a gauge of working weight ─────────────────────── */
function PushGauge({ weights, color }) {
  // 80% … 100% of the working weights across a 220° arc
  const k = (weights - 0.8) / 0.2;
  const a = -110 + k * 220;
  const R = 46;
  const arc = (from, to) => {
    const p = (deg) => [60 + R * Math.sin((deg * Math.PI) / 180), 60 - R * Math.cos((deg * Math.PI) / 180)];
    const [x0, y0] = p(from);
    const [x1, y1] = p(to);
    return `M${x0} ${y0}A${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  return (
    <svg viewBox="0 0 120 104" className="cy-gauge" aria-hidden="true">
      <path d={arc(-110, 110)} className="cy-gauge__track" />
      <path d={arc(-110, 110)} className="cy-gauge__fill" stroke={color} pathLength="1" style={{ strokeDashoffset: 1 - Math.max(0.02, k) }} />
      <g className="cy-gauge__needle" style={{ transform: `rotate(${a}deg)` }}>
        <line x1="60" y1="60" x2="60" y2="24" />
        <circle cx="60" cy="60" r="6" />
      </g>
    </svg>
  );
}

export function CycleDemo() {
  const day = useCycleDay();
  const box = useRef(null);
  const inView = useInView(box, "-15% 0px");
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [drawn, setDrawn] = useState(false);
  const phase = phaseOf(day);
  const Icon = SEASON_ICON[phase.key];

  useEffect(() => {
    if (inView) setDrawn(true);
  }, [inView]);
  useEffect(() => {
    if (!playing || !inView) return undefined;
    const id = window.setInterval(() => setDay((d) => (d % CYCLE.length) + 1), STEP_MS);
    return () => window.clearInterval(id);
  }, [playing, inView]);

  const takeOver = (d) => {
    setPlaying(false);
    if (d !== day) tapHaptic(4);
    setDay(d);
  };
  const pct = Math.round(phase.push.weights * 100);

  return (
    <div ref={box} className="cy" style={{ "--ph": phase.color, "--glow": phase.glow }}>
      <div className="cy-top">
        <SeasonSky phaseKey={phase.key} className="cy-top__sky">
          <CycleDial day={day} size={232} onScrub={takeOver} label="Day of the example cycle">
            <span className="cy-dial__day">Day</span>
            <b className="cy-dial__num">{day}</b>
            <span className="cy-dial__season">
              <Icon size={14} aria-hidden="true" /> {phase.season}
            </span>
          </CycleDial>
        </SeasonSky>
        <div className="cy-read" aria-live="polite">
          <p className="cy-read__day">
            Day {day} of {CYCLE.length}
          </p>
          <h3 className="cy-read__phase">{phase.long}</h3>
          <p className="cy-read__mood">{phase.mood}</p>
          <p className="cy-read__story">{hormoneStory(day)}</p>
        </div>
      </div>

      <div className="cy-panel">
        <p className="cy-panel__title">What your hormones are likely doing</p>
        <HormoneChart day={day} onScrub={takeOver} drawn={drawn} />
        <ul className="cy-legend">
          {HORMONES.map((h) => (
            <li key={h.key}>
              <i style={{ background: h.color }} />
              {h.label}
              <b>{hormoneWord(h.key, day)}</b>
            </li>
          ))}
        </ul>
      </div>

      <div className="cy-duo">
        <div className="cy-panel">
          <p className="cy-panel__title">How you may feel</p>
          <ul className="cy-feel">
            {FEELINGS.map((f) => (
              <li key={f.key}>
                <span>{f.label}</span>
                <span className="cy-feel__bar" role="img" aria-label={`${f.label}: ${f.levels[phase.key]} of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <i key={n} data-on={n <= f.levels[phase.key] || undefined} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="cy-panel cy-push">
          <p className="cy-panel__title">How hard to push</p>
          <div className="cy-push__gauge">
            <PushGauge weights={phase.push.weights} color={phase.glow} />
            <p>
              <b className="tx-num">{pct}%</b>
              <span>working weights</span>
            </p>
          </div>
          <dl className="cy-push__rows">
            <div>
              <dt>Rest between sets</dt>
              <dd>{phase.push.rest ? `+${phase.push.rest} s` : "As planned"}</dd>
            </div>
          </dl>
          <p className="cy-push__line">{phase.push.headline}</p>
        </div>
      </div>

      <div className="cy-controls">
        <div className="cy-chips" role="group" aria-label="Jump to a phase">
          {PHASES.map((p) => {
            const PIcon = SEASON_ICON[p.key];
            return (
              <button
                key={p.key}
                type="button"
                className="cy-chip"
                style={{ "--c": p.color }}
                aria-pressed={p.key === phase.key}
                onClick={() => takeOver(p.key === "luteal" ? p.start + 4 : Math.round((p.start + p.end) / 2))}
              >
                <PIcon size={15} aria-hidden="true" />
                {p.label}
              </button>
            );
          })}
        </div>
        <button type="button" className="cy-play" onClick={() => setPlaying((v) => !v)} aria-pressed={playing}>
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {playing ? "Pause" : "Play the cycle"}
        </button>
      </div>
    </div>
  );
}
