import { useEffect, useMemo, useRef, useState } from "react";
import { CYCLE, PHASES, phaseOf } from "./cycle.js";

// A 28-day cycle as one walk through four seasons. The height of the path is
// how hard the app suggests training on that day: low in winter (the period),
// climbing in spring, highest in summer (ovulation), easing off in autumn.
// Drag across it, tap a spot, or use the arrow keys.

const W = 1600;
const H = 470;
const PAD = 44;
const DAYS = CYCLE.length;
const PX = (W - PAD * 2) / DAYS; // one day
const xOf = (d) => PAD + (d - 0.5) * PX;

// three parts what the app does to the weights, one part energy
const ENERGY = { menstrual: 0, follicular: 0.6, ovulation: 1, luteal: 0.3 };
const LEVEL = Array.from({ length: DAYS }, (_, i) => {
  const p = phaseOf(i + 1);
  return 0.72 * ((p.push.weights - 0.85) / 0.15) + 0.28 * ENERGY[p.key];
});
/** 0–1, smoothed so the path rolls from one season into the next. */
function height(d) {
  let sum = 0;
  let w = 0;
  LEVEL.forEach((v, i) => {
    const k = Math.exp(-((d - (i + 1)) ** 2) / 4.4);
    sum += v * k;
    w += k;
  });
  return sum / w;
}
const ridge = (d) => 338 - height(d) * 186 + Math.sin(d * 1.7) * 2.5;
const line = (y, step = 0.25) => {
  let s = "";
  for (let d = -0.6; d <= DAYS + 1.6; d += step) s += `${s ? "L" : "M"}${xOf(d).toFixed(1)} ${y(d).toFixed(1)}`;
  return s;
};
const under = (path) => `${path}L${W + 60} ${H}L-60 ${H}Z`;

const far = (d) => 262 - height(d * 0.92 + 1) * 96 - 26 * Math.abs(Math.sin(d * 0.62 + 0.4)) - 12 * Math.abs(Math.sin(d * 1.45));
const mid = (d) => 312 - height(d) * 128 - 13 * Math.sin(d * 0.85 + 1.2) - 6 * Math.sin(d * 2.1);

const low = (d) => 372 - height(d) * 112 + Math.sin(d * 0.9) * 7;
const floor = (d) => 392 - height(d - 0.6) * 44 + Math.sin(d * 0.7 + 2) * 6;

const pct = (d) => `${((xOf(d) / W) * 100).toFixed(1)}%`;
/** Colours that change with the seasons, from left to right. */
function Seasons({ id, stops }) {
  const at = [3, 9, 14, 21];
  return (
    <linearGradient id={id} x1="0" x2={W} y1="0" y2="0" gradientUnits="userSpaceOnUse">
      {stops.slice(0, 4).map((c, i) => (
        <stop key={c + i} offset={pct(at[i])} stopColor={c} />
      ))}
      <stop offset="100%" stopColor={stops[4] ?? stops[3]} />
    </linearGradient>
  );
}

/* ─── what grows along the path ───────────────────────────────────────── */
const at = (d, s = 1, dy = 4) => `translate(${xOf(d).toFixed(1)} ${(ridge(d) + dy).toFixed(1)}) scale(${s})`;

function Pine({ d, s }) {
  return (
    <g transform={at(d, s)}>
      <rect x="-4" y="-14" width="8" height="16" fill="#6B4F5C" />
      {[[-12, 30], [-34, 25], [-54, 19]].map(([y, w]) => (
        <g key={y}>
          <path d={`M0 ${y - 34}L${w} ${y}Q0 ${y + 7} ${-w} ${y}Z`} fill="#5C7A8C" />
          <path d={`M0 ${y - 34}L${w * 0.62} ${y - 13}Q${w * 0.3} ${y - 8} ${w * 0.12} ${y - 15}Q${-w * 0.2} ${y - 6} ${-w * 0.62} ${y - 13}Z`} fill="#FFFFFF" />
        </g>
      ))}
    </g>
  );
}

function Hut({ d }) {
  return (
    <g transform={at(d, 1, 5)}>
      <path d="M22 -56 V-74 H32 V-48Z" fill="#8C5563" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={27} cy={-84} r={5 + i * 1.5} className="sl-smoke" style={{ "--i": i }} />
      ))}
      <rect x="-32" y="-34" width="64" height="36" rx="2" fill="#A7606F" />
      <path d="M-42 -32 L0 -66 L42 -32 Z" fill="#7F4756" />
      <path d="M-46 -30 Q-44 -38 -36 -42 L0 -72 L36 -42 Q44 -38 46 -30 Q36 -34 28 -34 L0 -56 L-28 -34 Q-36 -33 -46 -30Z" fill="#FFFFFF" />
      <rect x="-21" y="-24" width="17" height="15" rx="2" className="sl-window" />
      <path d="M8 2 V-15 a7 7 0 0 1 14 0 V2Z" fill="#5E3340" />
    </g>
  );
}

function Tree({ d, s, trunk = "#7A5A4E", leaves }) {
  return (
    <g transform={at(d, s)}>
      <path d="M-4 3 Q-2 -22 -3 -34 L-13 -48 M3 3 Q2 -20 3 -32 L15 -46 M0 0 V-52" stroke={trunk} strokeWidth="6.5" strokeLinecap="round" fill="none" />
      {[[-19, -54, 18], [17, -52, 19], [0, -72, 23], [-9, -50, 15], [8, -56, 16]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={leaves[i % leaves.length]} />
      ))}
      <circle cx="-7" cy="-80" r="9" fill="#FFFFFF" opacity=".28" />
    </g>
  );
}

const Sprout = ({ d, s }) => (
  <g transform={at(d, s, 2)}>
    <path d="M0 2 V-17" stroke="#1D9C6E" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M0 -13 C-4 -25 -15 -25 -18 -22 C-15 -12 -7 -9 0 -13Z M0 -16 C3 -29 14 -31 18 -28 C16 -17 8 -12 0 -16Z" fill="#2BB883" />
  </g>
);

const Flower = ({ d, s, c = "#FFFFFF", dy = 3 }) => (
  <g transform={at(d, s, dy)}>
    <path d="M0 2 V-20" stroke="#4E9A5B" strokeWidth="3" strokeLinecap="round" />
    {[0, 60, 120, 180, 240, 300].map((a) => (
      <ellipse key={a} cx="0" cy="-30" rx="4.6" ry="8" fill={c} transform={`rotate(${a} 0 -23)`} />
    ))}
    <circle cx="0" cy="-23" r="4.6" fill="#B4551C" />
  </g>
);

/** Snow, petals and leaves, each only over their own season. */
const drift = (from, to, n, seed) =>
  Array.from({ length: n }, (_, i) => ({
    x: xOf(from) + (((i * 61 + seed) % 100) / 100) * (xOf(to) - xOf(from)),
    y: 40 + ((i * 37 + seed) % 90),
    s: 6 + ((i * 7) % 5),
    w: -((i * 1.7) % 9),
  }));
const SNOW = drift(0.6, 5.4, 16, 3);
const PETALS = drift(8, 12.4, 9, 11);
const LEAVES = drift(17.5, 28, 14, 7);

const NOTES = {
  menstrual: "15% lighter, +20 s rest",
  follicular: "Full weights",
  ovulation: "Full weights",
  luteal: "10% lighter, +15 s rest",
};

function Scenery() {
  const paths = useMemo(() => ({ far: line(far), mid: line(mid), ridge: line(ridge), low: line(low), floor: line(floor) }), []);
  return (
    <>
      <defs>
        <Seasons id="sl-sky" stops={["#F9DCE4", "#D3F5E6", "#FFE6B0", "#E3D8FF"]} />
        <Seasons id="sl-far" stops={["#E9C9D8", "#ACE3CE", "#FBD08A", "#C9B8F3"]} />
        <Seasons id="sl-mid" stops={["#DDB7CB", "#7FD6B3", "#F6B964", "#B39CEB"]} />
        <Seasons id="sl-near" stops={["#FFF9FC", "#4FC797", "#F2A23F", "#9A7FE3", "#C9A9D8"]} />
        <linearGradient id="sl-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" />
          <stop offset=".42" stopColor="#FFF" />
        </linearGradient>
        <mask id="sl-top">
          <rect width={W} height={H} fill="url(#sl-fade)" />
        </mask>
        <linearGradient id="sl-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".45" stopColor="#0E1330" stopOpacity="0" />
          <stop offset="1" stopColor="#0E1330" stopOpacity=".16" />
        </linearGradient>
        <radialGradient id="sl-sun">
          <stop offset="0" stopColor="#FFF6D8" />
          <stop offset=".55" stopColor="#FFD673" />
          <stop offset="1" stopColor="#FFB93E" />
        </radialGradient>
        <radialGradient id="sl-halo">
          <stop offset="0" stopColor="#FFD46B" stopOpacity=".75" />
          <stop offset="1" stopColor="#FFD46B" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={W} height={H} fill="url(#sl-sky)" mask="url(#sl-top)" />
      <circle cx={xOf(14)} cy="118" r="210" fill="url(#sl-halo)" mask="url(#sl-top)" />
      <g className="sl-rays" style={{ transformOrigin: `${xOf(14)}px 118px` }}>
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M${xOf(14) - 5} 38 L${xOf(14)} ${i % 2 ? 10 : 22} L${xOf(14) + 5} 38Z`} fill="#FFC95A" transform={`rotate(${i * 22.5} ${xOf(14)} 118)`} />
        ))}
      </g>
      <circle cx={xOf(14)} cy="118" r="66" fill="url(#sl-sun)" />
      <path d={`M${xOf(1.7)} 88 a34 34 0 1 0 34 46 a27 27 0 0 1 -34 -46Z`} fill="#FFFFFF" />
      {[[0.9, 70], [3.4, 60], [4.3, 104], [5.2, 74]].map(([d, y]) => (
        <circle key={d} cx={xOf(d)} cy={y} r="2.6" fill="#FFFFFF" />
      ))}
      {[[8.2, 96, 1], [20.4, 82, 1.15], [25.2, 118, 0.85]].map(([d, y, s], i) => (
        <g key={d} className="sl-cloud" style={{ "--i": i }}>
          <path transform={`translate(${xOf(d)} ${y}) scale(${s})`} d="M-52 14 a17 17 0 0 1 6 -33 a27 27 0 0 1 50 -8 a21 21 0 0 1 34 13 a14 14 0 0 1 4 28Z" fill="#FFFFFF" opacity=".85" />
        </g>
      ))}

      <path d={under(paths.far)} fill="url(#sl-far)" opacity=".75" />
      <path d={under(paths.mid)} fill="url(#sl-mid)" opacity=".85" />

      <Pine d={0.75} s={0.8} />
      <Pine d={4.75} s={0.72} />
      <Pine d={1.55} s={1.05} />
      <Hut d={3.05} />
      <Sprout d={6} s={1} />
      <Sprout d={6.75} s={1.3} />
      <Tree d={7.75} s={0.62} leaves={["#FFB8CC", "#FFD3DF", "#FFA6C0"]} />
      <Tree d={9.4} s={0.85} leaves={["#FFC4D5", "#FFAFC6", "#FFDCE6"]} />
      <Tree d={11.35} s={1.02} leaves={["#5BCB9C", "#7ADBB1", "#46B98A"]} />
      <Flower d={12.35} s={0.9} c="#FFFFFF" />
      <Flower d={13.05} s={1.1} c="#FFD84F" />
      <Flower d={15.1} s={1.15} c="#FFD84F" />
      <Flower d={15.65} s={0.9} c="#FFFFFF" />
      <Tree d={16.6} s={0.95} leaves={["#F6B04B", "#FFC76A", "#EE9A38"]} />
      <Tree d={19.1} s={0.9} leaves={["#F08A4B", "#F6A860", "#D9693A"]} />
      <Tree d={21.8} s={0.78} leaves={["#B07BE0", "#C79BEE", "#E58F6B"]} />
      <Tree d={24.7} s={0.7} leaves={["#C58CD9", "#D9AFE6", "#E8A98A"]} />
      <Tree d={27.4} s={0.58} leaves={["#D7B3DD", "#E7CFEA", "#C99CCB"]} />

      <path d={under(paths.ridge)} fill="url(#sl-near)" />
      <path d={under(paths.ridge)} fill="url(#sl-shade)" />
      <path d={under(paths.low)} fill="#FFFFFF" opacity=".12" />
      <path d={under(paths.floor)} fill="#FFFFFF" opacity=".12" />
      <path d={paths.ridge} fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" opacity=".92" />

      <g className="sl-snow">
        {SNOW.map((f, i) => (
          <circle key={i} cx={f.x} cy={f.y} r={2.2 + (i % 3)} style={{ "--s": `${f.s}s`, "--w": `${f.w}s` }} />
        ))}
      </g>
      <g className="sl-petals">
        {PETALS.map((f, i) => (
          <path key={i} d={`M${f.x} ${f.y + 60}q7 -6 12 1q-6 7 -12 -1Z`} style={{ "--s": `${f.s + 2}s`, "--w": `${f.w}s` }} />
        ))}
      </g>
      <g className="sl-leaves">
        {LEAVES.map((f, i) => (
          <path key={i} d={`M${f.x} ${f.y + 40}q10 -9 17 1q-9 9 -17 -1Z`} fill={["#E88445", "#B57BE0", "#F0B054"][i % 3]} style={{ "--s": `${f.s + 1}s`, "--w": `${f.w}s` }} />
        ))}
      </g>
    </>
  );
}

export function SeasonLandscape({ day, onDay, live }) {
  const phase = phaseOf(day);
  const box = useRef(null);
  const [size, setSize] = useState({ view: 0, art: 0 });
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (!box.current) return; // it also fires while the page is being left
      const view = box.current.clientWidth;
      setSize({ view, art: box.current.firstElementChild.clientWidth });
    });
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  // on small screens the picture is wider than the screen and follows the day
  const k = size.art / W;
  const wide = size.art > size.view + 2;
  const pan = wide ? Math.min(0, Math.max(size.view - size.art, size.view / 2 - xOf(day) * k)) : 0;

  const drag = useRef(null);
  const clampDay = (d) => Math.min(DAYS, Math.max(1, d));
  const dayAt = (e) => clampDay(Math.floor(((e.clientX - box.current.getBoundingClientRect().left - pan) / k - PAD) / PX) + 1);
  const onPointerDown = (e) => {
    if (e.button) return;
    drag.current = { id: e.pointerId, x: e.clientX, day };
    if (!wide) {
      box.current.setPointerCapture?.(e.pointerId);
      onDay(dayAt(e));
    }
  };
  const onPointerMove = (e) => {
    const g = drag.current;
    if (g?.id !== e.pointerId) return;
    // a wide picture is pulled along, like a map
    if (wide) onDay(clampDay(g.day - Math.round((e.clientX - g.x) / (PX * k * 0.8))));
    else onDay(dayAt(e));
  };
  const onPointerUp = (e) => {
    const g = drag.current;
    drag.current = null;
    if (wide && g && Math.abs(e.clientX - g.x) < 6) onDay(dayAt(e));
  };
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    const to = step ? ((day - 1 + step + DAYS) % DAYS) + 1 : { Home: 1, End: DAYS }[e.key];
    if (!to) return;
    e.preventDefault();
    onDay(to);
  };

  return (
    <div
      ref={box}
      className="sl"
      data-live={live || undefined}
      role="slider"
      tabIndex={0}
      aria-label="Day of the example cycle"
      aria-valuemin={1}
      aria-valuemax={DAYS}
      aria-valuenow={day}
      aria-valuetext={`Day ${day}, ${phase.long}: ${NOTES[phase.key]}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={onKeyDown}
      style={{ "--glow": phase.glow, "--ph": phase.color }}
    >
      <div className="sl-art" style={{ transform: `translateX(${pan.toFixed(1)}px)` }}>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <Scenery />
          {Array.from({ length: DAYS }, (_, i) => (
            <circle key={i} cx={xOf(i + 1)} cy={ridge(i + 1)} r={i + 1 === day ? 0 : 3.4} fill={phaseOf(i + 1).color} />
          ))}
          {PHASES.map((p) => {
            const x = (xOf(p.start - 0.5) + xOf(p.end + 0.5)) / 2;
            return (
              <g key={p.key} className="sl-label" data-on={p.key === phase.key || undefined} data-key={p.key}>
                <text x={x} y="408" className="sl-label__name">
                  {p.label}
                </text>
                <text x={x} y="435" className="sl-label__note">
                  {NOTES[p.key]}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="sl-pin" style={{ transform: `translate(${(xOf(day) * k).toFixed(1)}px, ${(ridge(day) * k).toFixed(1)}px)` }}>
          <span className="sl-pin__flag tx-num">Day {day}</span>
          <span className="sl-pin__disc" style={{ "--size": phase.push.weights }}>
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
              <path d="M10 16H22M9.5 9.5V22.5M22.5 9.5V22.5M5 12.5V19.5M27 12.5V19.5" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}
