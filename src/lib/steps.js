// Long work in short steps, so the page can answer a tap in between. The work is
// a generator that yields wherever it could stop for a moment.
const breathe = () => window.scheduler?.yield?.() ?? new Promise((go) => setTimeout(go)); // the first waits no longer than it has to

/** About `ms` at a time. Gives up, and gives null, once `wanted()` says nobody needs it any more. */
export async function inSteps(steps, wanted = () => true, ms = 8) {
  let from = performance.now();
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
    if (performance.now() - from < ms) continue;
    await breathe();
    if (!wanted()) return null;
    from = performance.now();
  }
}
