// A live-looking demo of AI form check: a woman squats with a barbell, seen
// side-on, while the overlay tracks her joints, the bar's path, her knee and
// back angles and depth, and scores every rep. It's an illustration (labelled
// "Example" on the page); the cues match the app's own ("Go deeper",
// "Chest up"). Drawn in SVG, animated only while on screen.
import { useEffect, useMemo, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { useInView } from "../lib/useNearViewport.js";

/* ─── the set ─────────────────────────────────────────────────────────── */
// depthDeg: thigh angle from vertical at the bottom (90 = parallel)
// drift: how far the bar wanders forward (px), extraLean: extra torso lean (deg)
const REPS = [
  { depthDeg: 102, drift: 2, extraLean: 0, score: 94, note: "Great depth" },
  { depthDeg: 104, drift: 1.5, extraLean: 0, score: 96, note: "Bar right over midfoot" },
  { depthDeg: 80, drift: 2, extraLean: 0, score: 81, note: "A bit shallow", cue: "Go deeper" },
  { depthDeg: 100, drift: 11, extraLean: 10, score: 87, note: "Chest dropped a little", cue: "Chest up" },
  { depthDeg: 103, drift: 2, extraLean: 0, score: 95, note: "Strong finish" },
];
const T = { down: 1.45, hold: 0.25, up: 1.0, top: 0.6 };
const REP_T = T.down + T.hold + T.up + T.top;
const SUMMARY_T = 3.2;
const LOOP_T = REP_T * REPS.length + SUMMARY_T;

/* ─── body geometry (SVG units, y down; she faces right) ──────────────── */
const FLOOR = 352;
const ANKLE = { x: 146, y: 337 };
const MIDFOOT_X = 160;
const L = { shank: 86, thigh: 90, torso: 102 };
const CM_PER_PX = 0.55; // she's ~300 units tall for ~165 cm

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function angleAt(a, o, b) {
  const v1 = { x: a.x - o.x, y: a.y - o.y };
  const v2 = { x: b.x - o.x, y: b.y - o.y };
  const c = (v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y));
  return deg(Math.acos(clamp(c, -1, 1)));
}

/** Joint positions for squat depth d (0 standing → 1 bottom) on a given rep. */
function solve(d, rep) {
  const shankTilt = rad(4 + 26 * d);
  const K = { x: ANKLE.x + L.shank * Math.sin(shankTilt), y: ANKLE.y - L.shank * Math.cos(shankTilt) };
  const thigh = rad(6 + (rep.depthDeg - 6) * d);
  const H = { x: K.x - L.thigh * Math.sin(thigh), y: K.y - L.thigh * Math.cos(thigh) };
  // lean the torso so the bar stays over midfoot (plus this rep's drift)
  const barX = MIDFOOT_X + rep.drift * Math.sin(Math.PI * d);
  let lean = Math.asin(clamp((barX + 7 - H.x) / L.torso, -0.95, 0.95)) + rad(rep.extraLean * Math.sin(Math.PI * d * 0.5) * d);
  lean = Math.max(rad(3), lean);
  const u = { x: Math.sin(lean), y: -Math.cos(lean) }; // up the torso
  const back = { x: -Math.cos(lean), y: -Math.sin(lean) }; // towards her back
  const S = add(H, mul(u, L.torso));
  const B = add(add(S, mul(back, 7)), mul(u, -3));
  const head = add(add(S, mul(u, 29)), mul(back, -4));
  const E = add(add(S, mul(back, 24)), mul(u, -17));
  const W = add(B, { x: -1, y: 4 });
  return { A: ANKLE, K, H, S, B, E, W, head, u, back, lean: deg(lean), knee: angleAt(H, K, ANKLE) };
}

/** Where in the looping set we are at time t (seconds). */
function frameAt(t) {
  const loop = t % LOOP_T;
  const repIndex = Math.floor(loop / REP_T);
  if (repIndex >= REPS.length) return { summary: true, repIndex: REPS.length - 1, d: 0, phase: "done", repT: 0 };
  const r = loop - repIndex * REP_T;
  let d;
  let phase;
  if (r < T.down) {
    d = ease(r / T.down);
    phase = "down";
  } else if (r < T.down + T.hold) {
    d = 1;
    phase = "bottom";
  } else if (r < T.down + T.hold + T.up) {
    d = 1 - ease((r - T.down - T.hold) / T.up);
    phase = "up";
  } else {
    d = 0;
    phase = "top";
  }
  return { summary: false, repIndex, d, phase, repT: r };
}

/* ─── drawing helpers ─────────────────────────────────────────────────── */
/** A limb: two round ends joined by a tapered quad. */
function Limb({ p, q, w1, w2, fill }) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const pts = [
    [p.x + (nx * w1) / 2, p.y + (ny * w1) / 2],
    [q.x + (nx * w2) / 2, q.y + (ny * w2) / 2],
    [q.x - (nx * w2) / 2, q.y - (ny * w2) / 2],
    [p.x - (nx * w1) / 2, p.y - (ny * w1) / 2],
  ];
  return (
    <g fill={fill}>
      <circle cx={p.x} cy={p.y} r={w1 / 2} />
      <circle cx={q.x} cy={q.y} r={w2 / 2} />
      <polygon points={pts.map((v) => v.join(",")).join(" ")} />
      <line x1={pts[0][0]} y1={pts[0][1]} x2={pts[1][0]} y2={pts[1][1]} stroke={EDGE} strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

function smoothPath(pts) {
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const m = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
    d += ` Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last.x.toFixed(1)} ${last.y.toFixed(1)} Z`;
}

const SKIN = "#EEBB92";
const SKIN_SHADE = "#D9A07A";
const HAIR = "#3B2B44";
// light enough to read against the camera's dark room
const TOP = "#F0A84B";
const LEGGINGS = "#0C1027";
const LEGGINGS_FAR = "#1C2350";
const EDGE = "rgba(255,255,255,.14)";

function Lifter({ p, sway }) {
  const { K, H, S, B, E, W, head, u, back } = p;
  const front = mul(back, -1);
  const at = (s, off) => add(add(H, mul(u, s * L.torso)), mul(back, off));
  const torso = [at(0, 17), at(0.4, 12), at(0.76, 14), at(1, 11), at(1.02, -9), at(0.78, -17), at(0.45, -11), at(0, -14)];
  const waist = [at(0, 15), at(0.32, 12), at(0.32, -10), at(0, -12)];
  const far = { x: -7, y: 0 };
  const tie = add(add(head, mul(back, 12)), mul(u, 7));
  const tail = add(add(tie, mul(back, 10 + sway * 2)), mul(u, -26 + sway * 4));
  const eye = add(add(head, mul(front, 7)), mul(u, 2));
  return (
    <g>
      {/* the plate on the far end of the bar */}
      <circle cx={B.x} cy={B.y} r="31" fill="#1A2045" stroke="#9AA6D8" strokeWidth="3" />
      <circle cx={B.x} cy={B.y} r="20" fill="none" stroke="#3A4472" strokeWidth="2" />
      {/* far leg */}
      <Limb p={add(H, far)} q={add(K, far)} w1={30} w2={21} fill={LEGGINGS_FAR} />
      <Limb p={add(K, far)} q={add(ANKLE, far)} w1={21} w2={13} fill={LEGGINGS_FAR} />
      <rect x={ANKLE.x - 19} y={ANKLE.y + 1} width="44" height="13" rx="6" fill="#C9CFE0" />
      {/* torso: training top over leggings */}
      <path d={smoothPath(torso)} fill={TOP} stroke={EDGE} strokeWidth="1.5" />
      <path d={smoothPath(waist)} fill={LEGGINGS} />
      <ellipse cx={H.x + back.x * 5} cy={H.y + back.y * 5} rx="19" ry="17" fill={LEGGINGS} />
      {/* near leg with a mint stripe */}
      <Limb p={H} q={K} w1={32} w2={22} fill={LEGGINGS} />
      <Limb p={K} q={ANKLE} w1={22} w2={14} fill={LEGGINGS} />
      <path d={`M${H.x} ${H.y} L${K.x} ${K.y} L${ANKLE.x} ${ANKLE.y}`} fill="none" stroke="#17C98F" strokeWidth="2" opacity="0.75" strokeLinejoin="round" />
      <rect x={ANKLE.x - 12} y={ANKLE.y + 1} width="44" height="14" rx="6" fill="#FFFFFF" />
      <rect x={ANKLE.x - 12} y={ANKLE.y + 11} width="44" height="4" rx="2" fill="#17C98F" />
      {/* arm to the bar */}
      <Limb p={S} q={E} w1={13} w2={10} fill={SKIN_SHADE} />
      <Limb p={E} q={W} w1={10} w2={8.5} fill={SKIN} />
      <circle cx={W.x} cy={W.y} r="5.5" fill={SKIN} />
      <circle cx={B.x} cy={B.y} r="5" fill="#17C98F" />
      {/* head: hair, face, ponytail */}
      <path d={`M${tie.x} ${tie.y} Q${tie.x + back.x * 14} ${tie.y + back.y * 14 + 6} ${tail.x} ${tail.y}`} stroke={HAIR} strokeWidth="9" strokeLinecap="round" fill="none" />
      <circle cx={head.x + back.x * 2.5 - u.x * 1} cy={head.y + back.y * 2.5 - u.y * 1} r="16.5" fill={HAIR} />
      <circle cx={head.x + front.x * 2.5} cy={head.y + front.y * 2.5 + 2} r="14" fill={SKIN} />
      <circle cx={head.x + back.x * 3} cy={head.y + back.y * 3 + 3} r="3.6" fill={SKIN_SHADE} />
      <circle cx={tie.x} cy={tie.y} r="3.2" fill="#17C98F" />
      <ellipse cx={eye.x} cy={eye.y} rx="1.6" ry="2.1" fill="#332B47" />
      <path d={`M${eye.x - 3} ${eye.y - 4.5} q3 -1.6 6 0`} stroke={HAIR} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d={`M${eye.x - 1} ${eye.y + 7} q2.4 1.6 4.4 -0.4`} stroke="#B5566A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

/* ─── the component ───────────────────────────────────────────────────── */
export function FormCheckDemo() {
  const box = useRef(null);
  const inView = useInView(box, "100px");
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const [t, setT] = useState(reduced ? T.down + 0.1 : 0);
  const trail = useRef({ rep: -1, pts: [], prev: [] });
  const clock = useRef({ last: null, t: 0 });

  useEffect(() => {
    if (!inView || reduced) return undefined;
    let raf = 0;
    const tick = (now) => {
      const c = clock.current;
      if (c.last != null) c.t += Math.min(0.05, (now - c.last) / 1000);
      c.last = now;
      setT(c.t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clock.current.last = null;
    };
  }, [inView, reduced]);

  const f = frameAt(t);
  const rep = REPS[f.repIndex];
  const p = solve(f.d, rep);
  const prevD = frameAt(Math.max(0, t - 0.05)).d;
  const sway = clamp((f.d - prevD) * 18, -1, 1);

  // the bar's path for this rep (and a faded copy of the last one)
  const tr = trail.current;
  if (f.summary) {
    if (tr.rep !== -2) {
      tr.prev = tr.pts;
      tr.pts = [];
      tr.rep = -2;
    }
  } else {
    if (tr.rep !== f.repIndex) {
      tr.prev = f.repIndex === 0 ? [] : tr.pts;
      tr.pts = [];
      tr.rep = f.repIndex;
    }
    const lastPt = tr.pts[tr.pts.length - 1];
    if (!lastPt || Math.hypot(lastPt.x - p.B.x, lastPt.y - p.B.y) > 1.5) tr.pts.push({ x: p.B.x, y: p.B.y });
  }
  const dev = tr.pts.reduce((m, q) => Math.max(m, Math.abs(q.x - MIDFOOT_X + 6)), 0) * CM_PER_PX;

  const repsDone = f.summary ? REPS.length : f.repIndex + (f.phase === "top" ? 1 : 0);
  const done = REPS.slice(0, repsDone);
  const setScore = done.length ? Math.round(done.reduce((s, r) => s + r.score, 0) / done.length) : null;
  const atDepth = p.H.y >= p.K.y - 9;
  const cue = rep.cue && !f.summary && f.d > 0.55 && f.phase !== "top" ? rep.cue : null;
  const phaseLabel = { down: "Lowering", bottom: "Bottom", up: "Driving up", top: "Rep counted", done: "Set complete" }[f.phase];

  // knee angle arc
  const r = 24;
  const aA = Math.atan2(p.A.y - p.K.y, p.A.x - p.K.x);
  const aH = Math.atan2(p.H.y - p.K.y, p.H.x - p.K.x);
  const delta = (aH - aA + Math.PI * 4) % (Math.PI * 2);
  const sweep = delta < Math.PI ? 1 : 0;
  const arcStart = { x: p.K.x + Math.cos(aA) * r, y: p.K.y + Math.sin(aA) * r };
  const arcEnd = { x: p.K.x + Math.cos(aH) * r, y: p.K.y + Math.sin(aH) * r };
  const bis = { x: Math.cos(aA) + Math.cos(aH), y: Math.sin(aA) + Math.sin(aH) };
  const bl = Math.hypot(bis.x, bis.y) || 1;
  const kneeLabel = { x: p.K.x - (bis.x / bl) * 34, y: p.K.y - (bis.y / bl) * 34 };
  const toe = { x: ANKLE.x + 30, y: FLOOR - 3 };
  const joints = [p.head, p.S, p.E, p.W, p.H, p.K, p.A, toe];
  const line = (a, b, k) => <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
  const trailPts = (pts) => pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
  const lastScored = f.phase === "top" && !f.summary ? rep : null;

  return (
    <figure className="fc" ref={box}>
      <div className="fc-cam">
        <svg viewBox="0 0 320 380" role="img" aria-label="Example: AI form check tracking a woman's back squat, her bar path, knee angle and depth, and scoring each rep">
          <defs>
            <radialGradient id="fc-bg" cx="0.5" cy="0.48" r="0.7">
              <stop offset="0" stopColor="#6C78A8" />
              <stop offset="0.55" stopColor="#3A4472" />
              <stop offset="1" stopColor="#151B3A" />
            </radialGradient>
            <filter id="fc-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.2" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <rect width="320" height="380" fill="url(#fc-bg)" />
          <path d={`M0 ${FLOOR} H320 V380 H0 Z`} fill="#262E58" />
          <line x1="0" y1={FLOOR} x2="320" y2={FLOOR} stroke="#56619A" strokeWidth="2" />
          <ellipse cx={ANKLE.x + 6} cy={FLOOR + 2} rx="52" ry="6" fill="#000" opacity="0.35" />

          {/* midfoot reference */}
          <line x1={MIDFOOT_X - 6} y1="50" x2={MIDFOOT_X - 6} y2={FLOOR} stroke="#FFFFFF" strokeOpacity="0.28" strokeDasharray="4 6" />
          <text x={MIDFOOT_X - 6} y={FLOOR + 18} textAnchor="middle" className="fc-svg-label">
            Midfoot
          </text>

          <Lifter p={p} sway={sway} />

          {/* bar path: last rep faded, this rep bright */}
          {tr.prev.length > 1 && <polyline points={trailPts(tr.prev)} className="fc-trail fc-trail--old" />}
          {tr.pts.length > 1 && <polyline points={trailPts(tr.pts)} className="fc-trail" data-warn={rep.drift > 6 || undefined} filter="url(#fc-glow)" />}

          {/* depth line at the top of the knee */}
          <line x1={p.K.x - 120} y1={p.K.y - 9} x2={p.K.x + 6} y2={p.K.y - 9} className="fc-depth" data-ok={atDepth || undefined} />

          {/* tracked skeleton */}
          <g className="fc-bones" filter="url(#fc-glow)">
            {line(p.head, p.S, "n")}
            {line(p.S, p.E, "ua")}
            {line(p.E, p.W, "fa")}
            {line(p.S, p.H, "t")}
            {line(p.H, p.K, "th")}
            {line(p.K, p.A, "sh")}
            {line(p.A, toe, "ft")}
          </g>
          {joints.map((j, i) => (
            <circle key={i} cx={j.x} cy={j.y} r={i === 0 ? 5 : 3.6} className="fc-joint" />
          ))}

          {/* knee angle */}
          <path d={`M${arcStart.x} ${arcStart.y} A${r} ${r} 0 0 ${sweep} ${arcEnd.x} ${arcEnd.y}`} className="fc-arc" data-ok={atDepth || undefined} />
          <g transform={`translate(${kneeLabel.x} ${kneeLabel.y})`}>
            <rect x="-19" y="-11" width="38" height="20" rx="6" className="fc-tag" data-ok={atDepth || undefined} />
            <text y="4" textAnchor="middle" className="fc-tag-text">
              {Math.round(p.knee)}°
            </text>
          </g>

          {/* bar tracker */}
          <g transform={`translate(${p.B.x} ${p.B.y})`}>
            <circle r="38" className="fc-ring" style={{ strokeDashoffset: -t * 30 }} />
            <path d="M-6 0 H6 M0 -6 V6" stroke="#8AA6FF" strokeWidth="1.6" />
          </g>

          {/* top bar: live, rep counter, phase or cue */}
          <g transform="translate(14 16)">
            <rect width="96" height="24" rx="12" fill="rgba(8,11,26,.75)" />
            <circle cx="14" cy="12" r="4" fill="#F0607A" className="fc-rec" />
            <text x="24" y="16" className="fc-svg-chip">
              AI form check
            </text>
          </g>
          <g transform="translate(244 16)">
            <rect width="62" height="24" rx="12" fill="rgba(8,11,26,.75)" />
            <text x="31" y="16" textAnchor="middle" className="fc-svg-chip">
              Rep {Math.min(REPS.length, repsDone + (f.phase === "top" || f.summary ? 0 : 1))}/{REPS.length}
            </text>
          </g>
          <g transform="translate(177 28)">
            <rect x="-58" y="-12" width="116" height="24" rx="12" className="fc-cue" data-warn={cue ? true : undefined} />
            <text y="4.5" textAnchor="middle" className="fc-cue-text">
              {cue ?? phaseLabel}
            </text>
          </g>

          {/* the score pops up as each rep is counted */}
          {lastScored && (
            <g transform="translate(160 108)" className="fc-pop">
              <rect x="-74" y="-20" width="148" height="40" rx="12" fill="rgba(8,11,26,.86)" stroke={lastScored.score >= 90 ? "#17C98F" : "#F0A84B"} />
              <text y="-2" textAnchor="middle" className="fc-pop-score">
                {lastScored.score}
              </text>
              <text y="13" textAnchor="middle" className="fc-pop-note">
                {lastScored.note}
              </text>
            </g>
          )}
          {f.summary && (
            <g transform="translate(160 150)" className="fc-pop">
              <rect x="-96" y="-44" width="192" height="88" rx="18" fill="rgba(8,11,26,.9)" stroke="#17C98F" />
              <text y="-16" textAnchor="middle" className="fc-pop-note">
                Set complete · form score
              </text>
              <text y="22" textAnchor="middle" className="fc-sum-score">
                {setScore}
              </text>
            </g>
          )}
          {/* viewfinder corners */}
          <path d="M10 46 V34 Q10 28 16 28 H28 M292 28 H304 Q310 28 310 34 V46 M10 334 V346 Q10 352 16 352 H28 M310 334 V346 Q310 352 304 352 H292" className="fc-corners" />
        </svg>
      </div>

      <div className="fc-panel">
        <div className="fc-score">
          <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="26" fill="none" stroke="#1D2442" strokeWidth="7" />
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="#17C98F"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 26}
              strokeDashoffset={2 * Math.PI * 26 * (1 - (setScore ?? 0) / 100)}
              transform="rotate(-90 32 32)"
              style={{ transition: "stroke-dashoffset 700ms cubic-bezier(.22,1,.36,1)" }}
            />
          </svg>
          <span>
            <b className="tx-num">{setScore ?? "–"}</b>
            <span>Form score</span>
          </span>
        </div>
        <dl className="fc-metrics">
          <div>
            <dt>Knee angle</dt>
            <dd className="tx-num">{Math.round(p.knee)}°</dd>
          </div>
          <div>
            <dt>Depth</dt>
            <dd data-ok={atDepth || undefined}>{atDepth ? "Below parallel" : f.d > 0.5 ? "Above parallel" : "Standing"}</dd>
          </div>
          <div>
            <dt>Back angle</dt>
            <dd className="tx-num">{Math.round(p.lean)}°</dd>
          </div>
          <div>
            <dt>Bar path</dt>
            <dd className="tx-num" data-warn={dev > 4 || undefined}>
              {dev.toFixed(1)} cm off midfoot
            </dd>
          </div>
          <div>
            <dt>Tempo</dt>
            <dd className="tx-num">1.5 s down · 1 s up</dd>
          </div>
        </dl>
        <ol className="fc-reps" aria-label="Rep scores">
          {REPS.map((r, i) => (
            <li key={i} data-done={i < repsDone || undefined}>
              <span>Rep {i + 1}</span>
              <b className="tx-num" data-low={r.score < 90 || undefined}>
                {i < repsDone ? r.score : "–"}
              </b>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="fc-caption">Example of what AI form check sees during a set of back squats.</figcaption>
    </figure>
  );
}
