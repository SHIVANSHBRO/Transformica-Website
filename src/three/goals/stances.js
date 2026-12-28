// How the glass woman stands on /thyroid, and how each complaint changes it:
// where the hands go, which way the elbows point and the palms face, and how
// the head hangs. `stance` mixes them, so she can move from one to the next.
const SH = [[0.016, 1.336, 0.165], [0.016, 1.336, -0.165]];
const ARM = [0.244, 0.238];
export const STANCES = {
  all: { lean: -1, neck: -3, side: 0.08, tilt: 0.02, wr: [0.052, 0.868, 0.262], wl: [0.052, 0.868, -0.262], pr: [-1, 0, 0.5], pl: [-1, 0, -0.5], hr: [0.35, 0, -1], hl: [0.35, 0, 1] },
  // both arms round herself
  cold: { lean: 3, neck: 9, side: 0.1, tilt: 0.05, wr: [0.156, 1.166, -0.07], wl: [0.19, 1.104, 0.06], pr: [0.3, -1, 0.55], pl: [0.3, -1, -0.55], hr: [-1, 0.1, 0], hl: [-1, 0.1, 0] },
  // everything hangs
  tired: { lean: 5, neck: 24, side: -0.16, tilt: 0.05, wr: [0.082, 0.862, 0.236], wl: [0.082, 0.862, -0.236], pr: [-1, 0, 0.3], pl: [-1, 0, -0.3], hr: [-0.2, 0, -1], hl: [-0.2, 0, 1] },
  // a hand on the belly
  gut: { lean: 2, neck: 10, side: 0.1, tilt: 0.02, wr: [0.17, 1.03, 0.135], wl: [0.052, 0.868, -0.258], pr: [-0.6, -0.5, 1], pl: [-1, 0, -0.5], hr: [-1, 0, -0.1], hl: [0.35, 0, 1] },
  weight: { lean: 1, neck: 12, side: -0.2, tilt: 0, wr: [0.052, 0.868, 0.262], wl: [0.07, 0.985, -0.166], pr: [-1, 0, 0.5], pl: [-0.5, 0, -1], hr: [0.35, 0, -1], hl: [-0.2, -0.3, 1] },
  // fingertips to the temple, chin down
  fog: { lean: 1, neck: 12, side: 0.16, tilt: 0.06, wr: [0.15, 1.475, 0.17], wl: [0.052, 0.868, -0.262], pr: [0.75, -1, 0.42], pl: [-1, 0, -0.5], hr: [-0.35, 0.1, -1], hl: [0.35, 0, 1] },
  hair: { lean: 0, neck: 4, side: -0.2, tilt: 0.06, wr: [0.052, 0.868, 0.262], wl: [0.052, 0.868, -0.262], pr: [-1, 0, 0.5], pl: [-1, 0, -0.5], hr: [0.35, 0, -1], hl: [0.35, 0, 1] },
};
const KEYS = Object.keys(STANCES.all);

/** Where the elbow goes when the hand has to be at `w`. */
function elbow(s, w, pole) {
  const d = [w[0] - s[0], w[1] - s[1], w[2] - s[2]];
  const l = Math.min(Math.hypot(...d), ARM[0] + ARM[1] - 0.001);
  const u = d.map((n) => n / Math.hypot(...d));
  const along = (ARM[0] ** 2 - ARM[1] ** 2 + l * l) / (2 * l);
  const out = Math.sqrt(Math.max(0, ARM[0] ** 2 - along * along));
  const k = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2];
  const p = pole.map((n, i) => n - u[i] * k);
  const pl = Math.hypot(...p) || 1;
  return { e: s.map((n, i) => n + u[i] * along + (p[i] / pl) * out), w: s.map((n, i) => n + u[i] * l) };
}
/** Mixes the stances by how much of each is showing. */
export function stance(out, g) {
  const now = {};
  for (const k of KEYS) {
    const base = STANCES.all[k];
    const add = (get) => Object.keys(g).reduce((n, id) => n + (STANCES[id] ? g[id] * (get(STANCES[id][k]) - get(base)) : 0), get(base));
    now[k] = Array.isArray(base) ? base.map((_, i) => add((v) => v[i])) : add((v) => v);
  }
  const bend = [elbow(SH[0], now.wr, now.pr), elbow(SH[1], now.wl, now.pl)];
  out.lean = now.lean;
  out.neck = now.neck;
  out.face = [now.side, now.tilt];
  out.elbows = bend.map((b) => b.e);
  out.wrists = bend.map((b) => b.w);
  out.palms = [now.hr, now.hl];
  return out;
}
export const makePose = () => ({
  hip: [0.0, 0.868, 0.0],
  shoulders: SH,
  hips: [[0, 0.866, 0.1], [0, 0.866, -0.1]],
  knees: [[0.03, 0.474, 0.114], [0.04, 0.474, -0.108]],
  ankles: [[0.0, 0.074, 0.128], [0.0, 0.078, -0.128]],
  feet: [0, 0],
});
/** Her colours on the thyroid page: skin, clothes and hair in blue and violet glass. */
export const BLUE_GLASS = {
  shine: 0.55,
  skin: { deep: "#6A63C8", rim: "#E2E0FF", base: 0.24 },
  top: { deep: "#2F2F86", rim: "#A9B4FF", base: 0.44 },
  bottom: { deep: "#1E1F5C", rim: "#8E9BF2", base: 0.48 },
  shoes: { deep: "#2F2F86", rim: "#A9B4FF", base: 0.7 },
  hair: { deep: "#2A1E5E", rim: "#A68CF0", base: 0.8 },
  brows: { deep: "#120F38", rim: "#120F38", base: 0 },
  eyes: { deep: "#8E8BE0", rim: "#D9DCFF", base: 0.24 },
};
