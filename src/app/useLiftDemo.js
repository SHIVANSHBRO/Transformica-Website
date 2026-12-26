import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { canRun3D, prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { useInView } from "../lib/useNearViewport.js";
import { FormSet, LIFTS } from "./formScan.js";

/**
 * Runs the AI form scan demo: a lifter does set after set, and the visitor can
 * pick a lift, ask for a mistake, pause it or change the lifter. LiftStage
 * draws it; the App page and the home page each lay it out their own way.
 *   onFrame(set): draws whatever else moves every frame (straight to the page)
 */
export function useLiftDemo({ who: firstWho = "man", lifts = LIFTS, onFrame } = {}) {
  const [calm] = useState(prefersReducedMotion);
  const [can3D, setCan3D] = useState(() => canRun3D());
  const set = useRef(null);
  if (!set.current) {
    set.current = new FormSet(lifts[0].id, firstWho);
    if (calm) set.current.still();
  }
  const [, refresh] = useReducer((n) => n + 1, 0);
  const [playing, setPlaying] = useState(!calm);
  const [who, setWho] = useState(firstWho);
  const [asked, setAsked] = useState(-1); // the rep the visitor asked to spoil
  const picked = useRef(false);
  const stage = useRef(null);
  const inView = useInView(stage, "0px");

  // LiftStage's own drawing (the flat lifter), and the page's
  const drawStage = useRef(null);
  const drawPage = useRef(onFrame);
  drawPage.current = onFrame;
  const paint = useCallback(() => {
    drawStage.current?.(set.current);
    drawPage.current?.(set.current);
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
        const i = lifts.findIndex((l) => l.id === s.lift.id);
        s.start(picked.current ? s.lift.id : lifts[(i + 1) % lifts.length].id);
        setAsked(-1);
      }
      if (s.version !== v) refresh();
      else paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, playing, paint, lifts]);

  const begin = (id) => {
    set.current.start(id);
    if (calm && !playing) set.current.still();
    else setPlaying(true);
    setAsked(-1);
    refresh();
  };
  const pick = (id) => {
    tapHaptic(6);
    picked.current = true;
    begin(id);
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
  };
  const swap = (next) => {
    tapHaptic(6);
    setWho(next);
    // the 3D changes the build itself, once the other person has loaded
    if (!can3D) set.current.who = next;
    begin(set.current.lift.id);
  };

  return {
    set, stage, inView, drawStage, who, swap, calm, can3D, playing, asked, pick, ask, again,
    toggle: () => setPlaying((p) => !p),
    no3D: useCallback(() => setCan3D(false), []),
  };
}
