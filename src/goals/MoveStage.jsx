// A training session you can watch: the 3D figure does each exercise in turn,
// with the list beside it. It moves on by itself until someone taps one.
import { lazy, useCallback, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { useInView } from "../lib/useNearViewport.js";
import { SceneBox } from "./parts.jsx";

const MoveScene = lazy(() => import("../three/goals/MoveScene.jsx"));
const TURN = 10500; // ms on each exercise

/** What lights up on the figure, in plain words (the muscles themselves are in three/goals/moves.js). */
export const WORKS = {
  sitstand: "front of the thighs, hips",
  bridge: "hips, back of the thighs",
  wall: "shoulders, upper back",
  march: "front of the hips, core",
  walk: "calves, hips, front of the hips",
  squat: "front of the thighs, hips",
  hinge: "back of the thighs, hips, lower back",
  press: "shoulders, back of the arms",
  row: "upper back, sides of the back",
  incline: "chest, back of the arms, core",
  desk: "chest, back of the arms, core",
  sitbag: "front of the thighs, hips",
  bagrow: "upper back, sides of the back",
  hotel: "front of the hips, core",
  homesquat: "front of the thighs, hips",
  homerow: "upper back, sides of the back",
  homehinge: "back of the thighs, hips, lower back",
  homepress: "shoulders, back of the arms",
  heelslide: "deep tummy, front of the hips",
  napbridge: "hips, back of the thighs",
  napsit: "front of the thighs, hips",
  napwall: "shoulders, upper back",
  gymsquat: "front of the thighs, hips",
  gymhinge: "back of the thighs, hips, lower back",
  gymrow: "upper back, sides of the back",
  gympress: "shoulders, back of the arms",
  gymcarry: "grip, upper back, core",
  gymbench: "chest, back of the arms, shoulders",
  gymcurl: "front of the arms",
  heelraise: "calves",
  balance: "calves, hips, core",
  splitsquat: "front of the thighs, hips",
  armraise: "shoulders, upper back",
  bow: "back of the thighs, hips, lower back",
  easysquat: "front of the thighs, hips",
  rehabbridge: "hips, back of the thighs",
  rehabwall: "shoulders, upper back",
  rehabrow: "upper back, sides of the back",
  stickraise: "shoulders, gently",
  extrot: "rotator cuff, upper back",
  introt: "front of the rotator cuff",
  pullapart: "upper back, rotator cuff",
  rehabpush: "chest, blade muscles, core",
  rehabpress: "shoulders, back of the arms",
};
const LOOSENS = { pendulum: "Loosens the joint, no effort needed" };

/** items: [{ move, name, dose, why, still }]. `still` is a picture of it for where 3D can't run (without one, the poster shows). `set` is what they train with (see MoveScene.jsx); `breathing` says when to breathe out and in. `keep` stays on the same place in the list when the items change. `children` sits above the list. */
export function MoveStage({ items, who = "woman", colors, pace = 1, set, breathing = false, keep = false, poster, label, children }) {
  const box = useRef(null);
  const breath = useRef(null);
  const cue = useCallback((way) => {
    if (!breath.current) return;
    breath.current.dataset.way = way ?? "";
    if (way) breath.current.lastChild.textContent = way === "out" ? "Breathe out" : "Breathe in";
  }, []);
  const inView = useInView(box, "-20% 0px");
  const name = items.map((i) => i.move).join();
  const [at, setAt] = useState({ name, i: 0, held: false });
  const now = at.name === name ? at : { name, i: keep ? Math.min(at.i, items.length - 1) : 0, held: keep && at.held };
  if (now !== at) setAt(now);
  const cur = items[now.i];
  useEffect(() => {
    if (!inView || now.held || prefersReducedMotion()) return undefined;
    const t = window.setTimeout(() => setAt((was) => (was.name === name ? { ...was, i: (was.i + 1) % items.length } : was)), TURN);
    return () => window.clearTimeout(t);
  }, [inView, now.held, now.i, name, items.length]);
  return (
    <div className="gp-meals gp-stage" ref={box}>
      <SceneBox
        scene={MoveScene}
        state={{ move: cur.move, who, colors, pace, set, cue: breathing ? cue : undefined }}
        poster={poster}
        still={cur.still}
        label={label}
        className="gp-stage__box"
        overlay={
          <>
            {breathing && (
              <p className="gp-stage__breath" data-way="" ref={breath} aria-hidden="true">
                <i />
                <span>Breathe out</span>
              </p>
            )}
            <p className="gp-stage__cap" aria-hidden="true">
              <b>{cur.name}</b>
              <span>{LOOSENS[cur.move] ?? `Works the ${WORKS[cur.move]}`}</span>
            </p>
          </>
        }
      />
      <div>
        {children}
        <ol className="gp-menu gp-menu--moves" key={name}>
          {items.map((m, i) => (
            <li key={m.move}>
              <button
                type="button"
                aria-pressed={i === now.i}
                onClick={() => {
                  tapHaptic(8);
                  setAt({ name, i, held: true });
                }}
              >
                <span className="gp-menu__n tx-num" aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  <b>{m.name}</b>
                  <span className="gp-menu__when tx-num">{m.dose}</span>
                  <span>{m.why}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
