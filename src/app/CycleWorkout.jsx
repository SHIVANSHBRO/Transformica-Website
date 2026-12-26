import { useId, useState } from "react";
import { CYCLE, phaseOf } from "./cycle.js";
import { tapHaptic } from "../lib/haptics.js";
import "../styles/cycle-workout.css";

// The workout the cycle tracker tunes: what each phase does to the weights and
// the rests. The percentages and seconds are the app's own (cycle.js); the
// exercises are an example. The switch is there because it is in the app: the
// tuning is a suggestion she can turn off.

const WORKOUT = [
  { name: "Goblet squat", sets: "3 × 10", kg: 20 },
  { name: "Romanian deadlift", sets: "3 × 10", kg: 40 },
  { name: "Shoulder press", sets: "3 × 12", kg: 10 },
];
const REST = 60;
const kilos = (kg) => `${Math.round(kg * 10) / 10} kg`;

// [height, distance from the sleeve, shown from this share of the weights]
const PLATES = [
  [92, 0, 0],
  [74, 15, 0.86],
  [54, 29, 0.95],
];

/** A loaded bar: plates slide on and off as the weights change. */
function Barbell({ weights }) {
  return (
    <svg className="cw-bar" viewBox="48 0 224 104" aria-hidden="true">
      <rect x="50" y="48.5" width="220" height="7" rx="3.5" className="cw-bar__rod" />
      <rect x="112" y="48.5" width="96" height="7" className="cw-bar__grip" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(160 52) scale(${side} 1)`}>
          <rect x="66" y="-9" width="7" height="18" rx="2.5" className="cw-bar__collar" />
          {PLATES.map(([h, x, from], i) => (
            <rect key={h} x={76 + x} y={-h / 2} width="12" height={h} rx="4.5" className={`cw-bar__plate cw-bar__plate--${i}`} data-off={weights < from || undefined} />
          ))}
        </g>
      ))}
    </svg>
  );
}

export function CycleWorkout({ day, className = "" }) {
  const [on, setOn] = useState(true);
  const id = useId();
  const phase = phaseOf(day);
  const { weights, rest, headline } = on ? phase.push : { weights: 1, rest: 0, headline: "Your plan, exactly as your coach wrote it" };
  const pct = Math.round(weights * 100);

  return (
    <div className={`cw ${className}`} style={{ "--glow": phase.glow, "--ph": phase.color }}>
      <header className="cw-head">
        <p>
          <b>Today's workout</b>
          <span>
            Day {day} of {CYCLE.length} · {phase.label}
          </span>
        </p>
        <span className="cw-tag">Example</span>
      </header>

      <div className="cw-now">
        <p className="cw-pct">
          <b key={pct} className="tx-num">
            {pct}%
          </b>
          <span>of your usual weights</span>
        </p>
        <Barbell weights={weights} />
      </div>
      <p className="cw-line">{headline}</p>

      <ul className="cw-list">
        {WORKOUT.map((w) => (
          <li key={w.name}>
            <span>
              {w.name} <em>{w.sets}</em>
            </span>
            <span className="cw-kg tx-num">
              {weights < 1 && <s aria-label={`usually ${kilos(w.kg)}`}>{kilos(w.kg)}</s>}
              <b key={pct}>{kilos(w.kg * weights)}</b>
            </span>
          </li>
        ))}
        <li>
          <span>Rest between sets</span>
          <span className="cw-kg tx-num">
            {rest > 0 && <s aria-label={`usually ${REST} seconds`}>{REST} s</s>}
            <b key={rest}>{REST + rest} s</b>
          </span>
        </li>
      </ul>

      <label className="cw-switch" htmlFor={id}>
        <span>Match my workouts to my cycle</span>
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={on}
          onChange={(e) => {
            tapHaptic(8);
            setOn(e.target.checked);
          }}
        />
        <i aria-hidden="true" />
      </label>
    </div>
  );
}
