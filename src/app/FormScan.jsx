import { useRef } from "react";
import { Check, Pause, Play, RotateCcw, ScanLine, TriangleAlert } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { PLAY_STORE_URL } from "../lib/contact.js";
import { LIFTS, REPS, REP_T, depthAt, reviewOf } from "./formScan.js";
import { LiftStage } from "./LiftStage.jsx";
import { useLiftDemo } from "./useLiftDemo.js";
import "../styles/form-scan.css";

// The App page's AI form scan section: a lifter does a set while the page shows
// what the app would: 17 tracked points, the rep count, the live cue, and the
// review afterwards. It plays through the six lifts until the visitor picks one
// or asks the lifter to cheat a rep. The motion and the rules are in formScan.js.

/* ─── the movement, drawn as the set goes on ─────────────────────────────── */
const TR = { rep: 60, h: 122, top: 24, reach: 70, goal: 0.92 };
const traceY = (dir, d) => (dir < 0 ? TR.top - 10 + d * TR.reach : TR.h - TR.top + 10 - d * TR.reach);

function Trace({ set, clip, dot }) {
  const { lift, plan } = set;
  const goal = traceY(lift.dir, TR.goal);
  const path = (i) => {
    let d = "";
    for (let k = 0; k <= 36; k++) d += `${k ? "L" : "M"}${((i + k / 36) * TR.rep).toFixed(1)} ${traceY(lift.dir, depthAt((k / 36) * REP_T, plan[i], i)).toFixed(1)}`;
    return d;
  };
  return (
    <svg className="fs-trace" viewBox={`0 0 ${TR.rep * REPS} ${TR.h}`} aria-hidden="true">
      <clipPath id="fs-trace-clip">
        <rect ref={clip} x="-4" y="0" width="0" height={TR.h} />
      </clipPath>
      <line x1="0" x2={TR.rep * REPS} y1={goal} y2={goal} className="fs-trace__goal" />
      <text x={TR.rep * REPS} y={lift.dir < 0 ? goal + 25 : goal - 16} textAnchor="end" className="fs-trace__label">
        {lift.goal}
      </text>
      <g clipPath="url(#fs-trace-clip)">
        {plan.map((fault, i) => (
          <path key={i} d={path(i)} className="fs-trace__line" data-fault={fault || undefined} />
        ))}
      </g>
      <circle ref={dot} r="6.5" className="fs-trace__dot" />
    </svg>
  );
}

const CUE_ICON = { info: ScanLine, good: Check, warn: TriangleAlert, safety: TriangleAlert };

function Review({ set, onAgain, hidden }) {
  const r = reviewOf(set);
  return (
    <div className="fs-review" data-on={!hidden} inert={hidden} aria-hidden={hidden || undefined}>
      <p className="fs-review__head">
        <span className="fs-review__score">
          <b>{r.score}</b> out of 100
        </span>
        <span className="fs-review__tag">Example AI review</span>
      </p>
      <p className="fs-review__sum">{r.summary}</p>
      <ul className="fs-review__list">
        {r.fixes.map((f) => (
          <li key={f} data-kind="fix">
            {f}.
          </li>
        ))}
        <li data-kind="win">{r.win}</li>
      </ul>
      <button type="button" className="fs-btn" onClick={onAgain}>
        <RotateCcw size={16} aria-hidden="true" /> Do another set
      </button>
    </div>
  );
}

/* ─── the section ────────────────────────────────────────────────────────── */
const PEOPLE = [
  { id: "man", label: "Him" },
  { id: "woman", label: "Her" },
];

export function FormScan({ register }) {
  const clip = useRef(null);
  const dot = useRef(null);
  const cheat = useRef(null);

  // everything that moves every frame is written straight to the page
  const demo = useLiftDemo({
    who: "man",
    onFrame: (s) => {
      const x = s.mode === "scan" ? 0 : s.mode === "review" ? REPS * TR.rep : (s.rep + s.t / REP_T) * TR.rep;
      clip.current?.setAttribute("width", s.mode === "scan" ? 0 : x + 4);
      if (!dot.current) return;
      dot.current.setAttribute("transform", `translate(${x.toFixed(1)} ${traceY(s.lift.dir, s.d).toFixed(1)})`);
      dot.current.style.opacity = s.mode === "set" ? 1 : 0;
    },
  });
  const { who, swap, playing, toggle, asked, pick, ask } = demo;
  const again = () => {
    demo.again();
    cheat.current?.focus({ preventScroll: true });
  };

  const s = demo.set.current;
  const { lift, mode, count, cue, plan } = s;
  const review = mode === "review";
  const CueIcon = CUE_ICON[cue.tone];
  const big = mode === "scan" ? "" : review ? reviewOf(s).score : count;

  return (
    <section className="fs" id="form-scan" data-chapter="form" ref={register} aria-labelledby="fs-title">
      <div className="fs-in">
        <div className="fs-head">
          <p className="fs-name">
            AI form scan <span className="fs-beta">Beta</span>
          </p>
          <h2 id="fs-title" className="tx-h2">
            Your phone knows a half rep when it sees one.
          </h2>
          <p className="tx-lede">
            Prop it up, step back and start your set. AI form scan follows 17 points on your body, counts your reps as you
            go and tells you the moment one falls short.
          </p>
        </div>

        <div className="fs-show">
          <LiftStage demo={demo} big={big}>
            <div className="fs-who" role="group" aria-label="Choose a lifter">
              {PEOPLE.map((p) => (
                <button key={p.id} type="button" aria-pressed={who === p.id} onClick={() => who !== p.id && swap(p.id)}>
                  {p.label}
                </button>
              ))}
            </div>
          </LiftStage>
          <div className="fs-picker">
            <div className="fs-lifts" role="group" aria-label="Choose a lift">
              {LIFTS.map((l) => (
                <button key={l.id} type="button" className="fs-lift" aria-pressed={l.id === lift.id} onClick={() => pick(l.id)}>
                  {l.name}
                </button>
              ))}
            </div>
            <button type="button" className="fs-lift fs-lift--play" onClick={toggle}>
              {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              {playing ? "Pause" : "Play"}
            </button>
          </div>
        </div>

        <div className="fs-panel">
          <div className="fs-live" data-on={!review} inert={review} aria-hidden={review || undefined}>
            <div className="fs-now">
              <span className="fs-cue" data-tone={cue.tone}>
                <CueIcon size={17} strokeWidth={2.6} aria-hidden="true" />
                {cue.text}
              </span>
              <span className="fs-count">
                <b>{count}</b> of {REPS}
              </span>
            </div>
            <Trace set={s} clip={clip} dot={dot} />
            <ol className="fs-reps" aria-label="Reps in this set">
              {plan.map((fault, i) => {
                const done = i < count;
                return (
                  <li key={i} data-done={done || undefined} data-fault={(done && fault) || undefined} data-now={(mode === "set" && !done && i === s.rep) || undefined}>
                    {i + 1}
                  </li>
                );
              })}
            </ol>
            <div className="fs-cheat">
              <p>Make the lifter cheat a rep:</p>
              <button ref={cheat} type="button" className="fs-btn" onClick={() => ask("short")}>
                {lift.short.button}
              </button>
              {lift.style && (
                <button type="button" className="fs-btn" onClick={() => ask("style")}>
                  {lift.style.button}
                </button>
              )}
              <span className="fs-told" role="status">
                {asked >= count ? `Watch rep ${asked + 1}.` : ""}
              </span>
            </div>
          </div>
          <Review set={s} hidden={!review} onAgain={again} />
        </div>
      </div>

      <div className="fs-in fs-more">
        <dl className="fs-facts">
          <div>
            <dt>Your video never leaves your phone</dt>
            <dd>The tracking runs on the phone itself. Only numbers, like reps, depth and tempo, are sent for the review.</dd>
          </div>
          <div>
            <dt>Squat depth set for your body</dt>
            <dd>A quick body scan sets your squat depth and lean to your proportions. Safety cues stay the same for everyone.</dd>
          </div>
          <div>
            <dt>Your coach gets the numbers too</dt>
            <dd>On Pro and Pro Max, your coach can see how your scans went and fine-tune your targets.</dd>
          </div>
        </dl>
        <div className="fs-end">
          <Key size="lg" variant="light" href={PLAY_STORE_URL} external>
            Get the app
          </Key>
          <p>
            Free to try on Lite, included with Pro and Pro Max. It's still in beta and works best from the side, with your
            whole body in view and steady reps of about 3 seconds. It's coaching, not medical advice.
          </p>
        </div>
      </div>
    </section>
  );
}
