import { Suspense, lazy, useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Check, Pause, Play, RotateCcw, ScanLine, TriangleAlert } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { canRun3D, prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { useInView, useNearViewport } from "../lib/useNearViewport.js";
import { PLAY_STORE_URL } from "../sections/Closing.jsx";
import { BONES, FAR, FormSet, LIFTS, REPS, REP_T, depthAt, reviewOf, trackedPoints } from "./formScan.js";

const FormScene = lazy(() => import("../three/FormScene.jsx"));

// The App page's AI form scan section: a lifter does a set while the page shows
// what the app would: 17 tracked points, the rep count, the live cue, and the
// review afterwards. It plays through the six lifts until the visitor picks one
// or asks the lifter to cheat a rep. The motion and the rules are in formScan.js.

/* ─── the flat lifter: shown until the 3D is ready, and where it can't run ── */
const YAW = 0.5;
const flat = ([x, y, z]) => [x * Math.cos(YAW) - z * Math.sin(YAW), -y];
const seg = (el, a, b) => {
  const [x1, y1] = flat(a);
  const [x2, y2] = flat(b);
  el.setAttribute("x1", x1.toFixed(3));
  el.setAttribute("y1", y1.toFixed(3));
  el.setAttribute("x2", x2.toFixed(3));
  el.setAttribute("y2", y2.toFixed(3));
};
const LIMBS = [
  // [from, to, side, width, class]
  ["shoulders", "elbows", 1, 0.09, "skin"], ["elbows", "wrists", 1, 0.075, "skin"],
  ["hips", "knees", 1, 0.15, "skin"], ["knees", "ankles", 1, 0.1, "skin"],
  ["hip", "chest", null, 0.25, "kit"],
  ["chest", "head", null, 0.09, "skin"],
  ["hips", "knees", 0, 0.15, "skin"], ["knees", "ankles", 0, 0.1, "skin"],
  ["shoulders", "elbows", 0, 0.09, "skin"], ["elbows", "wrists", 0, 0.075, "skin"],
];

function drawFlat(svg, s) {
  const p = s.lift.solve(s.d, s.f);
  const { w, h, y } = s.lift.frame;
  svg.setAttribute("viewBox", `${(-w / 2 - 0.12).toFixed(2)} ${(-y - h / 2 - 0.1).toFixed(2)} ${(w + 0.24).toFixed(2)} ${(h + 0.2).toFixed(2)}`);
  const limbs = svg.querySelectorAll("[data-limb]");
  LIMBS.forEach(([a, b, side], i) => seg(limbs[i], side == null ? p[a] : p[a][side], side == null ? p[b] : p[b][side]));
  const [hx, hy] = flat(p.head);
  svg.querySelector("[data-head]").setAttribute("transform", `translate(${hx.toFixed(3)} ${hy.toFixed(3)}) rotate(${p.neck.toFixed(1)})`);
  const pts = trackedPoints(p);
  const bones = svg.querySelectorAll("[data-bone]");
  BONES.forEach(([a, b], i) => seg(bones[i], pts[a], pts[b]));
  const dots = svg.querySelectorAll("[data-dot]");
  pts.forEach((q, i) => {
    const [x, yy] = flat(q);
    dots[i].setAttribute("cx", x.toFixed(3));
    dots[i].setAttribute("cy", yy.toFixed(3));
  });
}

function FlatLifter({ svg, hidden }) {
  return (
    <svg ref={svg} className="fs-flat" data-hidden={hidden || undefined} viewBox="-0.7 -1.85 1.4 2" preserveAspectRatio="xMidYMid meet">
      <ellipse cx="0" cy="0" rx="0.55" ry="0.06" className="fs-flat__shadow" />
      {LIMBS.map(([a, b, side, w, kind], i) => (
        <line key={`${a}${b}${side}`} data-limb={i} className={`fs-flat__${kind}`} data-far={side === 1 || undefined} strokeWidth={w} />
      ))}
      <ellipse data-head="" rx="0.095" ry="0.12" className="fs-flat__head" />
      {BONES.map(([a, b]) => (
        <line key={`${a}-${b}`} data-bone="" className="fs-flat__bone" data-far={FAR.has(a) || FAR.has(b) || undefined} />
      ))}
      {Array.from({ length: 17 }, (_, i) => (
        <circle key={i} data-dot="" r={i < 5 ? 0.009 : FAR.has(i) ? 0.014 : 0.021} className="fs-flat__dot" data-far={FAR.has(i) || undefined} />
      ))}
    </svg>
  );
}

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
export function FormScan({ register }) {
  const [calm] = useState(prefersReducedMotion);
  const [can3D] = useState(() => canRun3D());
  const set = useRef(null);
  if (!set.current) {
    set.current = new FormSet("squat");
    if (calm) set.current.still();
  }
  const [, refresh] = useReducer((n) => n + 1, 0);
  const [playing, setPlaying] = useState(!calm);
  const [ready, setReady] = useState(false);
  const [asked, setAsked] = useState(-1); // the rep the visitor asked to spoil
  const picked = useRef(false);

  const stage = useRef(null);
  const flatSvg = useRef(null);
  const clip = useRef(null);
  const dot = useRef(null);
  const tag = useRef(null);
  const cheat = useRef(null);
  const look = useRef({ yaw: YAW, lean: 0 });
  const near = useNearViewport(stage, "700px");
  const inView = useInView(stage, "0px");
  const onReady = useCallback(() => setReady(true), []);

  // everything that moves every frame is written straight to the page
  const paint = useCallback(() => {
    const s = set.current;
    const x = s.mode === "scan" ? 0 : s.mode === "review" ? REPS * TR.rep : (s.rep + s.t / REP_T) * TR.rep;
    clip.current?.setAttribute("width", s.mode === "scan" ? 0 : x + 4);
    if (dot.current) {
      dot.current.setAttribute("transform", `translate(${x.toFixed(1)} ${traceY(s.lift.dir, s.d).toFixed(1)})`);
      dot.current.style.opacity = s.mode === "set" ? 1 : 0;
    }
    if (!flatSvg.current) return;
    drawFlat(flatSvg.current, s);
    // pin the angle beside its joint (the 3D scene does this itself)
    const m = flatSvg.current.getScreenCTM();
    const box = stage.current?.getBoundingClientRect();
    if (!tag.current || !m || !box) return;
    const p = s.lift.solve(s.d, s.f);
    const [jx, jy] = flat(s.lift.at(p)[1]);
    tag.current.style.transform = `translate(${(m.a * jx + m.e - box.left).toFixed(1)}px, ${(m.d * jy + m.f - box.top).toFixed(1)}px)`;
    tag.current.style.opacity = s.mode === "set" ? 1 : 0;
    tag.current.firstChild.textContent = `${s.lift.joint} ${Math.round(s.lift.angle(p))}°`;
  }, []);

  useEffect(paint);

  useEffect(() => {
    if (!inView || !playing) return undefined;
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      const s = set.current;
      const v = s.version;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (s.step(dt) === "done") {
        const i = LIFTS.indexOf(s.lift);
        s.start(picked.current ? s.lift.id : LIFTS[(i + 1) % LIFTS.length].id);
        setAsked(-1);
      }
      if (s.version !== v) refresh();
      else paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, playing, paint]);

  const pick = (id) => {
    tapHaptic(6);
    picked.current = true;
    set.current.start(id);
    if (calm && !playing) set.current.still();
    else setPlaying(true);
    setAsked(-1);
    refresh();
  };
  const ask = (kind) => {
    tapHaptic(8);
    picked.current = true;
    const s = set.current;
    if (calm && !playing) {
      s.still(kind);
      setAsked(-1);
    } else {
      let at = s.ask(kind);
      if (at < 0) {
        // no reps left in this set: do it on the first rep of the next one
        s.start(s.lift.id);
        at = s.ask(kind);
      }
      setPlaying(true);
      setAsked(at);
    }
    refresh();
  };
  const again = () => {
    tapHaptic(8);
    set.current.start(set.current.lift.id);
    setPlaying(true);
    setAsked(-1);
    refresh();
    cheat.current?.focus({ preventScroll: true });
  };

  // drag sideways to look around the lifter; the mouse alone turns it a little
  const drag = useRef(null);
  const onDown = (e) => {
    if (e.target.closest("button")) return;
    drag.current = { id: e.pointerId, x: e.clientX, yaw: look.current.yaw };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (drag.current?.id === e.pointerId) {
      look.current.lean = 0;
      look.current.yaw = Math.max(-1.05, Math.min(1.35, drag.current.yaw - (e.clientX - drag.current.x) / 190));
    } else if (e.pointerType === "mouse") {
      look.current.lean = -((e.clientX - r.left) / r.width - 0.5) * 0.22;
    }
  };
  const onUp = () => (drag.current = null);

  const s = set.current;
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
          <div
            ref={stage}
            className="fs-stage"
            data-3d={can3D || undefined}
            onPointerDown={can3D ? onDown : undefined}
            onPointerMove={can3D ? onMove : undefined}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={() => (look.current.lean = 0)}
            role="img"
            aria-label={`An example: a lifter doing ${lift.many} while the app marks 17 points on the body and counts the reps.`}
          >
            <span key={`${mode}${big}`} className="fs-big" data-wide={String(big).length > 1 || undefined} aria-hidden="true">
              {big}
            </span>
            {!ready && <FlatLifter svg={flatSvg} />}
            {can3D && near && (
              <div className="fs-3d" data-ready={ready || undefined}>
                <Suspense fallback={null}>
                  <FormScene set={set} look={look} tag={tag} running={inView} onReady={onReady} />
                </Suspense>
              </div>
            )}
            <span ref={tag} className="fs-tag" data-tone={cue.tone} data-side={lift.tag} aria-hidden="true">
              <b />
            </span>
            <i className="fs-corner fs-corner--tl" />
            <i className="fs-corner fs-corner--tr" />
            <i className="fs-corner fs-corner--bl" />
            <i className="fs-corner fs-corner--br" />
          </div>
          <div className="fs-picker">
            <div className="fs-lifts" role="group" aria-label="Choose a lift">
              {LIFTS.map((l) => (
                <button key={l.id} type="button" className="fs-lift" aria-pressed={l.id === lift.id} onClick={() => pick(l.id)}>
                  {l.name}
                </button>
              ))}
            </div>
            <button type="button" className="fs-lift fs-lift--play" onClick={() => setPlaying((p) => !p)}>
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
            Try AI form scan free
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
