import { Suspense, lazy, useCallback, useRef, useState } from "react";
import { useWhileNear } from "../lib/useNearViewport.js";
import { BONES, FAR, trackedPoints } from "./formScan.js";

const FormScene = lazy(() => import("../three/FormScene.jsx"));

// The viewfinder of the form scan demo: the lifter, the 17 tracked points over
// them, and the angle being read. A drawn lifter stands in until the 3D is
// ready, and on devices that can't run it.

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
  ["hips", "knees", 1, 0.15, "kit"], ["knees", "ankles", 1, 0.1, "kit"],
  ["hip", "chest", null, 0.25, "top"],
  ["chest", "head", null, 0.09, "skin"],
  ["hips", "knees", 0, 0.15, "kit"], ["knees", "ankles", 0, 0.1, "kit"],
  ["shoulders", "elbows", 0, 0.09, "skin"], ["elbows", "wrists", 0, 0.075, "skin"],
];

function drawFlat(svg, s) {
  const p = s.pose();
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

function FlatLifter({ svg }) {
  return (
    <svg ref={svg} className="fs-flat" viewBox="-0.7 -1.85 1.4 2" preserveAspectRatio="xMidYMid meet">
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

/** `demo` is what useLiftDemo returns; `children` go inside the viewfinder. */
export function LiftStage({ demo, big = "", children }) {
  const { set, stage, inView, drawStage, who, can3D, no3D } = demo;
  const near = useWhileNear(stage);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const show3D = can3D && near;
  if (ready && !show3D) setReady(false); // it starts again next time it's near
  const flatSvg = useRef(null);
  const tag = useRef(null);
  const look = useRef({ yaw: YAW, lean: 0 });

  drawStage.current = (s) => {
    if (!flatSvg.current) return;
    drawFlat(flatSvg.current, s);
    // pin the angle beside its joint (the 3D scene does this itself)
    const m = flatSvg.current.getScreenCTM();
    const box = stage.current?.getBoundingClientRect();
    if (!tag.current || !m || !box) return;
    const p = s.pose();
    const [jx, jy] = flat(s.lift.at(p)[1]);
    tag.current.style.transform = `translate(${(m.a * jx + m.e - box.left).toFixed(1)}px, ${(m.d * jy + m.f - box.top).toFixed(1)}px)`;
    tag.current.style.opacity = s.mode === "set" ? 1 : 0;
    tag.current.firstChild.textContent = `${s.lift.joint} ${Math.round(s.lift.angle(p))}°`;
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

  const { lift, cue, mode } = set.current;
  return (
    <div
      ref={stage}
      className="fs-stage"
      data-3d={can3D || undefined}
      onPointerDown={can3D ? onDown : undefined}
      onPointerMove={can3D ? onMove : undefined}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={() => (look.current.lean = 0)}
    >
      <p className="tx-visually-hidden">
        An example: a lifter doing {lift.many} while the app marks 17 points on the body and counts the reps.
      </p>
      <span key={`${mode}${big}`} className="fs-big" data-wide={String(big).length > 1 || undefined} aria-hidden="true">
        {big}
      </span>
      {!ready && <FlatLifter svg={flatSvg} />}
      {show3D && (
        <div className="fs-3d" data-ready={ready || undefined} aria-hidden="true">
          <Suspense fallback={null}>
            <FormScene set={set} look={look} tag={tag} running={inView} who={who} onReady={onReady} onFail={no3D} />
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
      {children}
    </div>
  );
}
