// One knee, up close, for /injury-rehab: the ends of the bones, the smooth
// cartilage on them, the two cushions between, and the kneecap.
//   node scripts/sculpt/knee.mjs   → src/assets/goals/anatomy/knee.bin
// The thigh stays still about the knee; the shin turns round it (see KneeScene.jsx).
import { any, blend, carve, cast, egg, grow, rough, save, side, smooth, within } from "./clay.mjs";
import { femur, fibula, kneecap, tibia } from "./leg.mjs";

const OUT = new URL("../../src/assets/goals/anatomy/", import.meta.url);
const list = [];
const add = (...a) => list.push(cast(...a));

const thigh = (x, y, z) => femur(x, y - 0.427, z);
add("thigh", rough(thigh, 0.007, 0.0007), [[-0.052, -0.034, -0.046], [0.04, 0.15, 0.052]], 0.0023);
// cartilage: the bone, a little thicker, and only where the joint runs
const where = blend(0.012, egg([-0.012, -0.012, 0], [0.036, 0.021, 0.043]), egg([0.02, 0.012, 0.002], [0.02, 0.032, 0.0235]));
const notch = egg([-0.034, -0.012, 0.001], [0.04, 0.022, 0.0088]);
add("capThigh", carve(0.003, within(0.0032, grow(thigh, 0.0024), where), notch), [[-0.054, -0.038, -0.046], [0.044, 0.05, 0.05]], 0.0021, undefined, { paint: "soft", around: grow(thigh, 0.0024) });

const leg = any(tibia, fibula);
add("shin", rough(leg, 0.007, 0.0007), [[-0.04, -0.17, -0.046], [0.034, -0.02, 0.05]], 0.0023);
const top = (z) => within(0.002, egg([-0.005, -0.034, z], [0.0235, 0.0052, 0.0165]), side([0, 1, 0], -0.0302));
const [inner, outer] = [top(-0.0225), top(0.0222)];
add("capShin", any(inner, outer), [[-0.034, -0.044, -0.044], [0.024, -0.026, 0.044]], 0.0018, undefined, { paint: "soft" });

/** A cushion: a wedge bent into a C, thick at its rim and open towards the middle of the knee. */
const cushion = (cz, a, b, open) => (x, y, z) => {
  const [u, v] = [(x + 0.005) / a, (z - cz) / b];
  const r = Math.hypot(u, v);
  const wide = Math.max(Math.abs(r - 0.76) - 0.27, 0) * Math.min(a, b);
  const high = 0.0012 + 0.0048 * smooth(0.46, 1, r);
  const level = Math.max(Math.abs(y + 0.0262) - high, 0);
  const turn = Math.abs(Math.atan2(u, open * v)); // 0 faces the middle
  const gap = (0.62 - turn) * Math.min(a, b) * 0.8;
  const inside = Math.max(Math.abs(r - 0.76) - 0.27, (Math.abs(y + 0.0262) - high) / Math.min(a, b));
  const wedge = wide || level ? Math.hypot(wide, level) : inside * Math.min(a, b);
  return Math.max(wedge - 0.0008, gap - 0.0012);
};
add("cushionIn", cushion(-0.0218, 0.0262, 0.0192, 1), [[-0.036, -0.036, -0.046], [0.026, -0.016, 0.004]], 0.0015, undefined, { paint: "soft" });
add("cushionOut", cushion(0.0222, 0.0232, 0.0182, -1), [[-0.034, -0.036, -0.003], [0.024, -0.016, 0.046]], 0.0015, undefined, { paint: "soft" });
add("kneecap", rough(kneecap, 0.007, 0.0006), [[-0.014, -0.032, -0.025], [0.014, 0.026, 0.025]], 0.0019, (p) => smooth(-0.002, -0.006, p[0]));

save(new URL("knee.bin", OUT), list);
