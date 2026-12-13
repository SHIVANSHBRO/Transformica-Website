// A short buzz on touch devices (Android Chrome; iOS Safari has no Vibration API).
// Used only on fitness-test answers and main buttons, per the redesign brief.
let coarsePointer = null;

export function tapHaptic(ms = 8) {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  if (coarsePointer === null) {
    coarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  }
  if (!coarsePointer) return;
  try {
    navigator.vibrate(ms);
  } catch {
    // Browsers refuse vibration before the first user gesture; that's fine.
  }
}
