// "My day" on the recipes pages: up to six dishes, and the protein someone aims
// for. It stays in this browser tab and is only sent if they send it themselves.
import { useSyncExternalStore } from "react";

const KEY = "tx-my-day";
export const MOST = 6;
export const GOAL = { from: 40, to: 180, step: 10, start: 90 };
const read = () => {
  try {
    const d = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null");
    if (d && Array.isArray(d.picks) && d.goal >= GOAL.from && d.goal <= GOAL.to) return { picks: d.picks.filter((x) => typeof x === "string").slice(0, MOST), goal: d.goal };
  } catch {
    // no storage: it lasts until the page is closed
  }
  return { picks: [], goal: GOAL.start };
};
let day = null;
const listeners = new Set();
const get = () => (day ??= read());
function set(next) {
  day = next;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // as above
  }
  listeners.forEach((f) => f());
}
const listen = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const useDay = () => useSyncExternalStore(listen, get, get);
/** Puts a dish in the day or takes it out. False when the day is full. */
export function toggleDish(slug) {
  const { picks, goal } = get();
  if (picks.includes(slug)) set({ picks: picks.filter((x) => x !== slug), goal });
  else if (picks.length < MOST) set({ picks: [...picks, slug], goal });
  else return false;
  return true;
}
export const setPicks = (picks) => set({ ...get(), picks: picks.slice(0, MOST) });
export const setGoal = (goal) => set({ ...get(), goal: Math.min(GOAL.to, Math.max(GOAL.from, goal)) });
