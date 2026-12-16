import { useSyncExternalStore } from "react";

// The day the App page's cycle infographic and phone are showing. Kept out of
// AppPage's state: it ticks every half second while the cycle plays, and only
// the cycle pieces need to redraw, not the whole page and its 3D.
let day = 1;
const subs = new Set();

const get = () => day;
const subscribe = (fn) => {
  subs.add(fn);
  return () => subs.delete(fn);
};
export const setCycleDay = (next) => {
  const v = typeof next === "function" ? next(day) : next;
  if (v === day) return;
  day = v;
  subs.forEach((fn) => fn());
};

export function useCycleDay() {
  return useSyncExternalStore(subscribe, get, get);
}
