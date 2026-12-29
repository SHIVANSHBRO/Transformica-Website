// Countdowns started from a recipe's steps. They keep going while someone looks
// at another recipe, and ring with a sound and a buzz.
import { useSyncExternalStore } from "react";
import { tapHaptic } from "./haptics.js";

export const MOST_TIMERS = 3;
let timers = []; // { id, dish, slug, step, ms, endAt, left, rang }: `left` is set while it's paused
let audio = null;
let tick = 0;
const listeners = new Set();
const tell = (next) => {
  timers = next;
  listeners.forEach((f) => f());
};
const listen = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const useTimers = () => useSyncExternalStore(listen, () => timers, () => timers);
export const leftOf = (t, now = Date.now()) => Math.max(0, t.left ?? t.endAt - now);

/** Three rising notes, repeated a few times. */
function ring() {
  tapHaptic([300, 140, 300, 140, 500]);
  if (!audio) return;
  const t0 = audio.currentTime + 0.05;
  for (let k = 0; k < 4; k++)
    [784, 988, 1319].forEach((hz, i) => {
      const at = t0 + k * 0.95 + i * 0.16;
      const [o, g] = [audio.createOscillator(), audio.createGain()];
      o.frequency.value = hz;
      o.type = "triangle";
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.35, at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
      o.connect(g).connect(audio.destination);
      o.start(at);
      o.stop(at + 0.55);
    });
}
function watch() {
  window.clearTimeout(tick);
  const next = Math.min(...timers.filter((t) => !t.rang && t.left == null).map((t) => t.endAt));
  if (!Number.isFinite(next)) return;
  tick = window.setTimeout(
    () => {
      const now = Date.now();
      const due = timers.filter((t) => !t.rang && t.left == null && t.endAt <= now);
      if (due.length) {
        ring();
        tell(timers.map((t) => (due.includes(t) ? { ...t, rang: true } : t)));
      }
      watch();
    },
    Math.min(30_000, Math.max(20, next - Date.now())),
  );
}
// a phone that slept through the end rings as soon as it wakes
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && timers.length && watch());

export function startTimer({ id, dish, slug, step, minutes }) {
  // browsers only allow sound that starts from a tap, so it's set up here
  try {
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
    audio.resume();
  } catch {
    audio = null;
  }
  const ms = minutes * 60_000;
  tell([...timers.filter((t) => t.id !== id), { id, dish, slug, step, ms, endAt: Date.now() + ms, left: null, rang: false }].slice(-MOST_TIMERS));
  watch();
}
const change = (id, f) => {
  tell(timers.map((t) => (t.id === id ? f(t) : t)));
  watch();
};
export const pauseTimer = (id) => change(id, (t) => (t.left == null ? { ...t, left: leftOf(t) } : { ...t, endAt: Date.now() + t.left, left: null }));
export const moreTime = (id) => change(id, (t) => ({ ...t, ms: t.rang ? 60_000 : t.ms + 60_000, rang: false, left: t.left == null || t.rang ? null : t.left + 60_000, endAt: (t.rang ? Date.now() : t.endAt) + 60_000 }));
export function stopTimer(id) {
  tell(timers.filter((t) => t.id !== id));
  watch();
}
