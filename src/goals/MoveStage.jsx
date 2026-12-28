// A training session you can watch: the 3D figure does each exercise in turn,
// with the list beside it. It moves on by itself until someone taps one.
import { lazy, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { useInView } from "../lib/useNearViewport.js";
import { MoveFigure } from "./Moves.jsx";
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
};
const FLAT = { walk: "march", hotel: "march", desk: "incline", sitbag: "sitstand", bagrow: "row" }; // the drawing to show where 3D can't run

/** items: [{ move, name, dose, why }]. `children` sits above the list. */
export function MoveStage({ items, who = "woman", colors, pace = 1, office = false, poster, label, children }) {
  const box = useRef(null);
  const inView = useInView(box, "-20% 0px");
  const name = items.map((i) => i.move).join();
  const [at, setAt] = useState({ name, i: 0, held: false });
  if (at.name !== name) setAt({ name, i: 0, held: false });
  const now = at.name === name ? at : { i: 0, held: false };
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
        state={{ move: cur.move, who, colors, pace, office }}
        poster={poster}
        label={label}
        className="gp-stage__box"
        overlay={
          <>
            <div className="gp-stage__flat">
              <MoveFigure move={FLAT[cur.move] ?? cur.move} />
            </div>
            <p className="gp-stage__cap" aria-hidden="true">
              <b>{cur.name}</b>
              <span>Works the {WORKS[cur.move]}</span>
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
