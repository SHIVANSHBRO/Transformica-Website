import { useRef } from "react";
import { Leaf, Snowflake, Sprout, Sun } from "lucide-react";
import { CYCLE, PHASES, phaseOf } from "./cycle.js";

// The cycle dial, drawn like the app's (components/CycleDial.tsx): the four
// phases as coloured arcs (the current one thicker), a dot for every day
// around the outside, and a glowing marker on the day. Drag round the ring,
// or use the arrow keys, to move through the cycle.

export const SEASON_ICON = { menstrual: Snowflake, follicular: Sprout, ovulation: Sun, luteal: Leaf };

const angleOf = (day) => ((day - 0.5) / CYCLE.length) * 360;

export function CycleDial({ day, size = 240, onScrub, label = "Cycle day", children }) {
  const L = CYCLE.length;
  const c = 120;
  const stroke = 14;
  const r = c - stroke / 2 - 14;
  const C = 2 * Math.PI * r;
  const GAP = 6;
  const phase = phaseOf(day);
  const box = useRef(null);
  const dragging = useRef(null);

  // Turn the marker the short way round, so day 28 → day 1 moves forward.
  const turn = useRef({ day, deg: angleOf(day) });
  if (turn.current.day !== day) {
    let delta = (angleOf(day) - turn.current.deg) % 360;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    turn.current = { day, deg: turn.current.deg + delta };
  }

  const dayAt = (e) => {
    const rect = box.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    return Math.min(L, Math.max(1, Math.floor((deg / 360) * L) + 1));
  };
  const handlers = onScrub
    ? {
        role: "slider",
        tabIndex: 0,
        "aria-label": label,
        "aria-valuemin": 1,
        "aria-valuemax": L,
        "aria-valuenow": day,
        "aria-valuetext": `Day ${day}: ${phase.long}`,
        onPointerDown: (e) => {
          if (e.button !== undefined && e.button !== 0) return;
          dragging.current = e.pointerId;
          box.current.setPointerCapture?.(e.pointerId);
          onScrub(dayAt(e));
        },
        onPointerMove: (e) => {
          if (dragging.current === e.pointerId) onScrub(dayAt(e));
        },
        onPointerUp: () => {
          dragging.current = null;
        },
        onPointerCancel: () => {
          dragging.current = null;
        },
        onKeyDown: (e) => {
          const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (step) {
            e.preventDefault();
            onScrub(((day - 1 + step + L) % L) + 1);
          } else if (e.key === "Home" || e.key === "End") {
            e.preventDefault();
            onScrub(e.key === "Home" ? 1 : L);
          }
        },
      }
    : { "aria-hidden": true };

  return (
    <div ref={box} className="cy-dial" data-scrub={!!onScrub || undefined} style={{ width: size, height: size, "--glow": phase.glow }} {...handlers}>
      <svg viewBox="0 0 240 240" width={size} height={size}>
        <circle cx={c} cy={c} r={r} className="cy-dial__track" strokeWidth={stroke} />
        {Array.from({ length: L }, (_, i) => {
          const a = ((i + 0.5) / L) * 2 * Math.PI - Math.PI / 2;
          const rr = r + stroke / 2 + 8;
          return <circle key={i} cx={c + Math.cos(a) * rr} cy={c + Math.sin(a) * rr} r={i + 1 === day ? 2.6 : 1.4} className="cy-dial__tick" data-on={i + 1 === day || undefined} />;
        })}
        <g transform={`rotate(-90 ${c} ${c})`}>
          {PHASES.map((p) => {
            const f0 = (p.start - 1) / L;
            const len = Math.max(0, ((p.end - p.start + 1) / L) * C - GAP);
            const on = p.key === phase.key;
            return (
              <circle
                key={p.key}
                cx={c}
                cy={c}
                r={r}
                className="cy-dial__arc"
                stroke={p.color}
                style={{ strokeWidth: on ? stroke + 6 : stroke - 3, opacity: on ? 1 : 0.5 }}
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-f0 * C}
              />
            );
          })}
        </g>
        <g className="cy-dial__marker" style={{ transform: `rotate(${turn.current.deg}deg)` }}>
          <circle cx={c} cy={c - r} r={17} className="cy-dial__halo" />
          <circle cx={c} cy={c - r} r={9.5} className="cy-dial__dot" />
        </g>
      </svg>
      <div className="cy-dial__inside">{children}</div>
    </div>
  );
}

/** The season's night sky behind the dial, with what drifts through it. */
export function SeasonSky({ phaseKey, className = "", children }) {
  return (
    <div className={`cy-sky ${className}`} data-season={phaseKey}>
      {PHASES.map((p) => (
        <span
          key={p.key}
          className="cy-sky__layer"
          data-on={p.key === phaseKey || undefined}
          style={{ background: `radial-gradient(120% 90% at 30% 10%, ${p.sky[1]} 0%, ${p.sky[0]} 55%, ${p.sky[2]} 100%)` }}
        />
      ))}
      <span className="cy-sky__bits" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} style={{ "--x": `${(i * 37 + 11) % 96}%`, "--d": `${(i * 0.53) % 4}s`, "--s": `${4 + ((i * 7) % 5)}s`, "--z": `${0.6 + ((i * 3) % 5) * 0.12}` }} />
        ))}
      </span>
      {children}
    </div>
  );
}
