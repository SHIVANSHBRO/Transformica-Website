// A page with several 3D scenes gets them ready one at a time, so they don't
// hold each other up: first the one that shows most, then whichever is nearest.
// Until the visitor scrolls, only what's on screen starts, and the scene they're
// looking at has the device to itself.
import { useEffect, useRef, useState } from "react";

const LONG = 12000; // a scene that takes longer than this no longer holds up the rest
const SOME = 100; // pixels: showing this much counts as on screen, and so does being this near before anyone scrolls
const REST = 140; // milliseconds without scrolling that count as a pause
const waiting = new Set();
let busy = null;
let moved = -REST;
let soon = 0;

/** Whether the page is being scrolled. Heavy work waits for a pause, so that scrolling stays smooth. */
export const scrolling = () => performance.now() - moved < REST;

/** How many pixels a box is outside the screen or, below zero, how many of it show. */
function place(turn) {
  const r = turn.box.current?.getBoundingClientRect();
  if (!r) return Infinity;
  const out = Math.max(r.top - window.innerHeight, -r.bottom);
  return out > 0 ? out : Math.max(r.top, 0) - Math.min(r.bottom, window.innerHeight);
}

function next() {
  if (scrolling()) return choose(REST);
  let first = null;
  let best = Infinity;
  for (const t of waiting) {
    const at = place(t);
    if (at < best) [first, best] = [t, at];
  }
  if (!first || (best > SOME && window.scrollY < 40)) return;
  if (busy) {
    // someone who scrolls on doesn't wait for a scene that's behind them: it stops, and gets another turn later
    if (best > -SOME || place(busy) <= -SOME) return;
    busy.stop();
  }
  waiting.delete(first);
  busy = first;
  first.start();
}
/** Picks the next one in a moment, once every box on the page has said what it wants. */
function choose(ms = 0) {
  window.clearTimeout(soon);
  soon = window.setTimeout(next, ms);
}

function finish(turn) {
  if (busy !== turn) return;
  busy = null;
  choose();
}

if (typeof window !== "undefined")
  window.addEventListener(
    "scroll",
    () => {
      moved = performance.now();
      if (waiting.size) choose(REST);
    },
    { passive: true },
  );

/** True once it's this box's turn. `wanted`: it may load. `done`: it's ready, so the next one can start. */
export function useMyTurn(box, wanted, done) {
  const [mine, setMine] = useState(false);
  const turn = useRef(null);
  useEffect(() => {
    if (!wanted) return undefined;
    let late = 0;
    const me = {
      box,
      start: () => {
        setMine(true);
        late = window.setTimeout(() => finish(me), LONG);
      },
      stop: () => {
        window.clearTimeout(late);
        setMine(false);
        waiting.add(me);
      },
    };
    turn.current = me;
    waiting.add(me);
    choose();
    return () => {
      window.clearTimeout(late);
      waiting.delete(me);
      setMine(false);
      finish(me);
    };
  }, [box, wanted]);
  useEffect(() => {
    if (done) finish(turn.current);
  }, [done]);
  return wanted && mine;
}
