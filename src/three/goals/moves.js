// The exercises on the goal pages, as joints for the 3D figure: where every
// joint is at each point of a rep. `d` runs from 0 (the start) to 1 (full
// range); walking and marching get `p`, how far through a stride they are.
// Directions are [x forward, y up, z towards the camera], in metres.
import { BODY, SIDES, add, arms, bend, liftById, mix, mul, smooth, standingLegs, trunk, up } from "../../app/formScan.js";

/** How high an office desk is, and a gym bench. */
export const DESK = 0.74;
export const BENCH = 0.47;
const PALM = 0.05; // from a flat palm up to the wrist
const DEG = Math.PI / 180;
const clamp = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const lift = (id) => (d) => liftById(id).solve(d, 0);
const reach = () => BODY.upper + BODY.fore;

/** A bent arm that swings from the shoulder: `a` is the upper arm's angle forward, `e` the bend at the elbow. */
function swing(t, angle, bendBy, out = 0.04) {
  const at = SIDES.map((s, i) => {
    const a = angle(s) * DEG;
    const b = a + bendBy(s) * DEG;
    const elbow = add(t.shoulders[i], [Math.sin(a) * BODY.upper, -Math.cos(a) * BODY.upper, s * out]);
    return { elbow, wrist: add(elbow, [Math.sin(b) * BODY.fore, -Math.cos(b) * BODY.fore, s * -0.01]) };
  });
  return { elbows: at.map((x) => x.elbow), wrists: at.map((x) => x.wrist) };
}

export const MOVES = {
  // no kit
  sitstand: {
    name: "Sit to stand",
    turn: 0.42,
    frame: { w: 1.25, h: 1.72, y: 0.8, x: -0.1 },
    prop: "chair",
    hands: "easy",
    work: ["quads", "glutes"],
    solve(d) {
      const legs = standingLegs(4 + 12 * d, 4 + 81 * d, 0.15);
      // nose over toes on the way down and up, upright at both ends
      const lean = 3 + 31 * Math.sin(Math.PI * clamp(d)) + 6 * d;
      const t = trunk(legs.hip, lean, lean * 0.25);
      const k = smooth(clamp(d * 1.5));
      return {
        ...legs,
        ...t,
        ...arms(
          t,
          (s) => {
            const sh = t.shoulders[0];
            return lerp([sh[0] + 0.03, sh[1] - reach() * 0.97, s * 0.2], [sh[0] + 0.38, sh[1] - 0.1, s * 0.12], k);
          },
          (s) => [-0.4 + 0.4 * k, -1, s * 0.55],
        ),
      };
    },
  },
  bridge: {
    name: "Glute bridge",
    turn: 0.36,
    pitch: 0.26,
    frame: { w: 1.75, h: 1.0, y: 0.26, x: 0.32 },
    mat: 1.9,
    hands: "floor",
    work: ["glutes", "hams"],
    solve(d) {
      const shoulders = [0, 0.125, 0];
      const rise = mix(-3, 23.5, d) * DEG;
      const hip = add(shoulders, [Math.cos(rise) * BODY.torso, Math.sin(rise) * BODY.torso, 0]);
      const top = 23.5 * DEG;
      const foot = [Math.cos(top) * (BODY.torso + BODY.thigh) - 0.03, BODY.ankle, 0];
      const lean = -90 - rise / DEG;
      const t = trunk(hip, lean, -86);
      const knees = SIDES.map((s, i) => bend(t.hips[i], [foot[0], foot[1], s * 0.13], BODY.thigh, BODY.shank, [0.2, 1, 0]).mid);
      return {
        ...t,
        ankles: SIDES.map((s) => [foot[0], foot[1], s * 0.13]),
        knees,
        feet: [0, 0],
        ...arms(t, (s) => [0.43, 0.045, s * 0.27], (s) => [0, 0.12, s]),
      };
    },
  },
  wall: {
    name: "Wall slide",
    turn: 1.14,
    frame: { w: 1.3, h: 2.05, y: 0.98, x: 0 },
    prop: "wall",
    hands: "wall",
    work: ["shoulders", "upper"],
    solve(d) {
      const legs = standingLegs(3, 4, 0.13);
      const t = trunk(legs.hip, 0, 0);
      const a = mix(-8, 58, d) * DEG;
      const b = mix(4, 11, d) * DEG;
      const elbows = SIDES.map((s, i) => add(t.shoulders[i], [-0.035, Math.sin(a) * BODY.upper, s * Math.cos(a) * BODY.upper]));
      return { ...legs, ...t, elbows, wrists: elbows.map((e, i) => add(e, [-0.005, Math.cos(b) * BODY.fore, SIDES[i] * Math.sin(b) * BODY.fore])) };
    },
  },
  march: {
    name: "Standing march",
    turn: 0.62,
    frame: { w: 1.1, h: 1.8, y: 0.86, x: 0.06 },
    hands: "easy",
    work: ["core", "hipflex"],
    cycle: 2.6,
    solve(p) {
      const high = SIDES.map((_, i) => Math.max(0, Math.sin(2 * Math.PI * p + i * Math.PI)) ** 0.75);
      const hip = [0, BODY.ankle + (BODY.shank + BODY.thigh) * 0.985, 0];
      const t = trunk(hip, 1, 0);
      const legs = SIDES.map((s, i) => {
        const a = high[i] * 88 * DEG;
        const back = -10 * high[i] * DEG;
        const foot = [0.0, BODY.ankle, s * 0.105];
        const knee = add(t.hips[i], [Math.sin(a) * BODY.thigh, -Math.cos(a) * BODY.thigh, 0]);
        const up2 = add(knee, [Math.sin(back) * BODY.shank, -Math.cos(back) * BODY.shank, 0]);
        const ankle = lerp(foot, up2, clamp(high[i] * 6));
        return { ankle, knee: bend(t.hips[i], ankle, BODY.thigh, BODY.shank, [1, 0.1, 0]).mid };
      });
      return {
        ...t,
        ankles: legs.map((l) => l.ankle),
        knees: legs.map((l) => l.knee),
        feet: high.map((h) => -16 * h),
        ...swing(t, (s) => (high[s > 0 ? 1 : 0] - high[s > 0 ? 0 : 1]) * 38, () => 84),
      };
    },
  },
  walk: {
    name: "Easy walk",
    turn: 0.5,
    frame: { w: 1.5, h: 1.82, y: 0.86, x: 0 },
    prop: "path",
    hands: "easy",
    work: ["quads", "calves"],
    cycle: 1.24,
    solve(p) {
      const ground = 0.62; // the part of a stride each foot spends on the floor
      const half = 0.25;
      const legs = SIDES.map((s, i) => {
        const f = (p + i * 0.5) % 1;
        if (f < ground) {
          const u = f / ground;
          const heel = smooth(clamp((u - 0.62) / 0.38));
          const strike = 1 - smooth(clamp(u / 0.16));
          return { at: [mix(half, -half, u) + heel * 0.03, BODY.ankle + heel * 0.075 + strike * 0.012, s * 0.075], foot: strike * 16 - heel * 38 };
        }
        const u = (f - ground) / (1 - ground);
        const k = smooth(u);
        return { at: [mix(-half + 0.03, half, k), BODY.ankle + mix(0.075, 0.012, k) + Math.sin(Math.PI * u) * 0.055, s * 0.075], foot: mix(-38, 16, smooth(clamp(u * 1.25))) };
      });
      const bob = 0.5 - 0.5 * Math.cos(4 * Math.PI * (p + 0.06));
      const hip = [0, BODY.ankle + (BODY.shank + BODY.thigh) * (0.948 + bob * 0.03), 0];
      const t = trunk(hip, 3, 1);
      return {
        ...t,
        ankles: legs.map((l) => l.at),
        feet: legs.map((l) => l.foot),
        knees: legs.map((l, i) => bend(t.hips[i], l.at, BODY.thigh, BODY.shank, [1, 0.1, 0]).mid),
        ...swing(t, (s) => -Math.cos(2 * Math.PI * (p + (s > 0 ? 0 : 0.5))) * 24 - 2, (s) => 24 - Math.cos(2 * Math.PI * (p + (s > 0 ? 0 : 0.5))) * 13),
      };
    },
  },
  // with dumbbells
  squat: { name: "Goblet squat", turn: 0.55, frame: { w: 1.2, h: 1.78, y: 0.84, x: 0 }, hands: "squat", dumbbells: "goblet", work: ["quads", "glutes"], solve: lift("squat") },
  hinge: { name: "Romanian deadlift", turn: 0.16, frame: { w: 1.4, h: 1.78, y: 0.84, x: 0.02 }, hands: "hinge", dumbbells: "pair", work: ["hams", "glutes", "low"], solve: lift("hinge") },
  press: { name: "Overhead press", turn: 0.95, frame: { w: 1.15, h: 2.12, y: 1.0, x: 0 }, hands: "press", dumbbells: "pair", work: ["shoulders", "triceps"], solve: lift("press") },
  row: {
    name: "Bent-over row",
    turn: -0.3,
    pitch: 0.24,
    frame: { w: 1.4, h: 1.5, y: 0.7, x: 0.1 },
    hands: "lunge",
    dumbbells: "pair",
    work: ["upper", "lats"],
    solve(d) {
      const legs = standingLegs(11, 40, 0.14);
      const t = trunk(legs.hip, 56 - 2 * d, 36);
      const sh = t.shoulders[0];
      const u = up(t.lean);
      const top = add(add(t.hip, mul(u, 0.17)), mul(up(t.lean + 90), 0.13));
      return {
        ...legs,
        ...t,
        ...arms(t, (s) => lerp([sh[0] + 0.01, sh[1] - reach() * 0.985, s * 0.17], [top[0] + 0.05, top[1] + 0.02, s * 0.2], smooth(clamp(d))), (s) => [-1, 0.7, s * 0.42]),
      };
    },
  },
  incline: {
    name: "Incline push-up",
    turn: 0.36,
    frame: { w: 1.85, h: 1.4, y: 0.56, x: 0.36 },
    prop: "bench",
    hands: "pushup",
    work: ["chest", "triceps"],
    solve(d) {
      const ankle = [-0.5, 0.135, 0];
      const long = BODY.shank + BODY.thigh + BODY.torso;
      const tilt = (a) => [ankle[0] + Math.cos(a) * long, ankle[1] + Math.sin(a) * long, 0];
      const high = 34.5 * DEG;
      const s0 = tilt(high);
      const grip = [s0[0] + Math.sin(high) * reach() * 0.985, s0[1] - Math.cos(high) * reach() * 0.985];
      const a = mix(high, 22.5 * DEG, d);
      const dir = [Math.cos(a), Math.sin(a), 0];
      const hip = add(ankle, mul(dir, BODY.shank + BODY.thigh));
      const lean = 90 - a / DEG;
      const t = trunk(hip, lean, lean - 14);
      return {
        ...t,
        ankles: SIDES.map((s) => [ankle[0], ankle[1], s * 0.09]),
        knees: SIDES.map((s) => add(ankle, add(mul(dir, BODY.shank), [0, 0, s * 0.095]))),
        feet: [-52, -52],
        ...arms(t, (s) => [grip[0], grip[1], s * 0.24], (s) => [-1, 0.1, s * 0.8]),
        grip,
      };
    },
  },
};

// for a working day: a desk, a chair and a loaded laptop bag. `desk` says where the desk's near edge goes, and `aside` how far to the left its middle is.
Object.assign(MOVES, {
  desk: {
    name: "Desk push-up",
    turn: 0.5,
    pitch: 0.16,
    frame: { w: 2.2, h: 1.5, y: 0.7, x: 0.36 },
    prop: "desk",
    hands: "pushup",
    work: ["chest", "triceps", "core"],
    desk: () => MOVES.desk.solve(0).grip[0] - 0.07,
    solve(d) {
      const ankle = [-0.5, 0.135, 0];
      const long = BODY.shank + BODY.thigh + BODY.torso;
      const arm = reach() * 0.985;
      const at = (a) => add(ankle, [Math.cos(a) * long, Math.sin(a) * long, 0]);
      // arms straight and square to the body at the top, with the hands on the desk
      const high = Math.asin((DESK + PALM - ankle[1]) / Math.hypot(long, arm)) + Math.atan2(arm, long);
      const s0 = at(high);
      const grip = [s0[0] + Math.sin(high) * arm, DESK + PALM];
      const a = mix(high, high - 9.5 * DEG, d);
      const dir = [Math.cos(a), Math.sin(a), 0];
      const lean = 90 - a / DEG;
      const t = trunk(add(ankle, mul(dir, BODY.shank + BODY.thigh)), lean, lean - 10);
      return {
        ...t,
        ankles: SIDES.map((s) => [ankle[0], ankle[1], s * 0.09]),
        knees: SIDES.map((s) => add(ankle, add(mul(dir, BODY.shank), [0, 0, s * 0.095]))),
        feet: [-46, -46],
        ...arms(t, (s) => [grip[0], grip[1], s * 0.24], (s) => [-1, 0.1, s * 0.8]),
        grip,
      };
    },
  },
  sitbag: {
    name: "Sit to stand",
    turn: 0.5,
    frame: { w: 1.3, h: 1.86, y: 0.88, x: -0.1 },
    prop: "chair",
    hands: "hug",
    bag: "chest",
    work: ["quads", "glutes"],
    solve(d) {
      return hugging(MOVES.sitstand.solve(d), 0.2, 0.205, 0.232);
    },
  },
  bagrow: {
    name: "Bag row",
    turn: 0.34,
    pitch: 0.17,
    frame: { w: 1.85, h: 1.5, y: 0.7, x: 0.27 },
    prop: "desk",
    hands: "brace",
    bag: "hand",
    work: ["upper", "lats"],
    desk: () => MOVES.bagrow.solve(0).wrists[1][0] - 0.07,
    aside: 0.53, // the bag swings past its corner
    solve(d) {
      const hip = [-0.1, BODY.ankle + (BODY.shank + BODY.thigh) * 0.925, 0];
      const t = trunk(hip, 53 - 2 * d, 34);
      const sh = t.shoulders[0];
      const u = up(t.lean);
      const top = add(add(t.hip, mul(u, 0.2)), mul(up(t.lean + 90), 0.1));
      const ankles = [[-0.27, BODY.ankle, 0.12], [0.1, BODY.ankle, -0.12]]; // one foot back, one under the desk's edge
      return {
        ...t,
        ankles,
        knees: ankles.map((a, i) => bend(t.hips[i], a, BODY.thigh, BODY.shank, [1, 0.1, 0]).mid),
        feet: [0, 0],
        ...arms(
          t,
          (s) => (s > 0 ? lerp([sh[0] + 0.02, sh[1] - reach() * 0.985, 0.235], [top[0], top[1], 0.255], smooth(clamp(d))) : [t.shoulders[1][0] + 0.2, DESK + PALM, -0.2]),
          (s) => (s > 0 ? [-1, 0.7, 0.3] : [-0.6, -0.2, -1]),
        ),
      };
    },
  },
  hotel: { ...MOVES.march, frame: { w: 1.66, h: 1.88, y: 0.88, x: 0 }, prop: "room" },
});

/** A bag held against the chest: `down` and `out` from the collar to its middle, and half its width to each hand. */
function hugging(p, down, out, wide) {
  const [u, f] = [up(p.lean), up(p.lean + 90)];
  const hold = add(p.chest, add(mul(u, -down), mul(f, out)));
  return { ...p, ...arms(p, (s) => add(hold, add(add(mul(u, -0.05), mul(f, -0.075)), [0, 0, s * wide])), (s) => [-0.5, -1, s * 0.55]), hold };
}

// at home, with a school bag and two filled bottles. `by` says where the scenery
// stands: how far to the right and how far behind, as the camera sees it.
Object.assign(MOVES, {
  homesquat: {
    ...MOVES.squat,
    like: "squat",
    turn: 0.62,
    frame: { w: 1.62, h: 1.84, y: 0.86, x: 0.02 },
    hands: "hug",
    dumbbells: null,
    bag: "chest",
    by: [0.06, 0.5],
    solve: (d) => hugging(MOVES.squat.solve(d), 0.155, 0.232, 0.17),
  },
  homerow: {
    name: "Bent-over row",
    turn: 0.32,
    pitch: 0.15,
    frame: { w: 1.85, h: 1.62, y: 0.76, x: 0.2 },
    prop: "chair",
    hands: "chairback",
    bag: "hand",
    work: ["upper", "lats"],
    by: [0.02, 0.62],
    chair: () => [MOVES.homerow.solve(0).wrists[1][0] + 0.31, -0.2], // she stands behind it, a hand on its back
    solve(d) {
      const hip = [-0.12, BODY.ankle + (BODY.shank + BODY.thigh) * 0.935, 0];
      const t = trunk(hip, 47 - 2 * d, 30);
      const sh = t.shoulders[0];
      const u = up(t.lean);
      const top = add(add(t.hip, mul(u, 0.2)), mul(up(t.lean + 90), 0.1));
      const ankles = [[-0.29, BODY.ankle, 0.12], [0.06, BODY.ankle, -0.12]];
      return {
        ...t,
        ankles,
        knees: ankles.map((a, i) => bend(t.hips[i], a, BODY.thigh, BODY.shank, [1, 0.1, 0]).mid),
        feet: [0, 0],
        ...arms(
          t,
          (s) => (s > 0 ? lerp([sh[0] + 0.02, sh[1] - reach() * 0.985, 0.235], [top[0], top[1], 0.255], smooth(clamp(d))) : [t.shoulders[1][0] + 0.27, 0.925, -0.2]),
          (s) => (s > 0 ? [-1, 0.7, 0.3] : [-0.6, -0.4, -1]),
        ),
      };
    },
  },
  homehinge: { ...MOVES.hinge, like: "hinge", turn: 0.5, frame: { w: 1.62, h: 1.84, y: 0.86, x: 0.04 }, dumbbells: null, held: true, by: [0.02, 0.55] },
  homepress: { ...MOVES.press, like: "press", turn: 0.9, frame: { w: 1.62, h: 2.14, y: 1.0, x: 0 }, dumbbells: null, held: true, by: [0, 0.52] },
});

// after a birth, beside a sleeping baby. `breathe` is 1 when the out-breath
// goes with the first half of the rep, -1 when it goes with the way back.
Object.assign(MOVES, {
  heelslide: {
    name: "Heel slide",
    turn: 0.34,
    pitch: 0.27,
    frame: { w: 2.05, h: 1.24, y: 0.42, x: 0.36 },
    mat: 2.08,
    hands: "belly",
    work: ["core", "hipflex"],
    by: [-0.12, 0.62],
    breathe: 1,
    turns: true, // one heel, then the other
    solve(d, rep = 0) {
      const p = MOVES.bridge.solve(0);
      const i = rep % 2;
      const s = SIDES[i];
      const long = p.hip[0] + (BODY.shank + BODY.thigh) * 0.985;
      const heel = [mix(p.ankles[i][0], long, d), mix(BODY.ankle, BODY.ankle - 0.008, d), s * mix(0.13, 0.115, d)];
      const ankles = p.ankles.map((a, j) => (j === i ? heel : a));
      return {
        ...p,
        ankles,
        knees: p.knees.map((k, j) => (j === i ? bend(p.hips[i], heel, BODY.thigh, BODY.shank, [0.2, 1, 0]).mid : k)),
        feet: p.feet.map((f, j) => (j === i ? 58 * smooth(clamp(d * 1.15)) : f)),
        ...arms(p, (side) => (side > 0 ? [0.43, 0.045, 0.27] : [0.325, 0.262, -0.1]), (side) => (side > 0 ? [0, 0.12, 1] : [-0.1, -0.35, -1])),
      };
    },
  },
  napbridge: { ...MOVES.bridge, like: "bridge", turn: 0.34, pitch: 0.24, frame: { w: 1.95, h: 1.3, y: 0.43, x: 0.32 }, mat: 1.95, by: [-0.18, 0.62], breathe: 1 },
  napsit: { ...MOVES.sitstand, like: "sitstand", turn: 0.4, frame: { w: 2.06, h: 1.76, y: 0.82, x: 0.26 }, by: [0.51, 0.46], breathe: -1 },
  napwall: { ...MOVES.wall, like: "wall", turn: 1.12, frame: { w: 1.95, h: 2.06, y: 0.98, x: 0.12, z: -0.32 }, by: [0.42, 0.0], breathe: 1 },
});

/** A goblet squat, thighs down to level: feet a little wider, and the weight held close under the chin. */
function goblet(d) {
  const legs = standingLegs(4 + 24 * d, 4 + 83 * d, 0.172);
  const t = trunk(legs.hip, 3 + 25 * d, 4 + 4 * d);
  const hold = add(t.chest, add(mul(up(t.lean), -0.085), mul(up(t.lean + 90), 0.182)));
  return { ...legs, ...t, ...arms(t, (s) => add(hold, [-0.03, -0.05, s * 0.075]), (s) => [0.3, -1, s * 0.42]), hold };
}

// in a small home gym, with real dumbbells, and a walk outside carrying them
Object.assign(MOVES, {
  gymsquat: { ...MOVES.squat, like: "squat", solve: goblet, turn: 0.6, frame: { w: 1.9, h: 1.84, y: 0.86, x: 0.04 }, by: [0.04, 0.62] },
  gymhinge: { ...MOVES.hinge, like: "hinge", turn: 0.46, frame: { w: 1.9, h: 1.84, y: 0.86, x: 0.04 }, by: [0.02, 0.66] },
  gympress: { ...MOVES.press, like: "press", turn: 0.86, frame: { w: 1.9, h: 2.14, y: 1.0, x: 0 }, by: [0, 0.68] },
  gymrow: {
    name: "Supported row",
    turn: 0.3,
    pitch: 0.16,
    frame: { w: 2.1, h: 1.5, y: 0.7, x: 0.24 },
    prop: "gymbench",
    hands: "brace",
    held: true,
    work: ["upper", "lats"],
    by: [0.1, 0.78],
    solve(d) {
      const hip = [-0.16, BODY.ankle + (BODY.shank + BODY.thigh) * 0.9, 0];
      const t = trunk(hip, 64 - 2 * d, 40);
      const sh = t.shoulders[0];
      const u = up(t.lean);
      const top = add(add(t.hip, mul(u, 0.2)), mul(up(t.lean + 90), 0.08));
      const ankles = [[-0.36, BODY.ankle, 0.12], [0.02, BODY.ankle, -0.12]];
      return {
        ...t,
        ankles,
        knees: ankles.map((a, i) => bend(t.hips[i], a, BODY.thigh, BODY.shank, [1, 0.1, 0]).mid),
        feet: [0, 0],
        ...arms(
          t,
          (s) => (s > 0 ? lerp([sh[0] + 0.02, sh[1] - reach() * 0.985, 0.225], [top[0], top[1], 0.25], smooth(clamp(d))) : [t.shoulders[1][0] + 0.1, BENCH + PALM - 0.018, -0.19]),
          (s) => (s > 0 ? [-1, 0.7, 0.3] : [-0.4, -0.2, -1]),
        ),
      };
    },
  },
  gymcarry: {
    ...MOVES.walk,
    name: "Farmer's carry",
    like: "walk",
    turn: 0.62,
    hands: "lunge",
    dumbbells: "pair",
    work: ["upper", "core", "calves"],
    solve(p) {
      const t = MOVES.walk.solve(p);
      const sway = Math.sin(2 * Math.PI * p) * 0.016;
      // shoulders back, arms long, the weights hanging just clear of the legs
      return { ...t, ...arms(t, (s) => [t.shoulders[0][0] + 0.012 + sway * s, t.shoulders[0][1] - reach() * 0.985, s * 0.262], (s) => [-1, -0.2, s * 0.5]) };
    },
  },
});

/** Lying on a bench, feet on the floor, pressing from the chest. `wide`: how far apart the hands are, at the top and at the bottom. */
function lying(d, wide = [0.27, 0.27]) {
  const t = trunk([0.12, BENCH + 0.108, 0], -90, -88);
  const sh = t.shoulders[0];
  const ankles = SIDES.map((s) => [0.45, BODY.ankle, s * 0.235]);
  const k = smooth(clamp(d));
  return {
    ...t,
    ankles,
    knees: ankles.map((a, i) => bend(t.hips[i], a, BODY.thigh, BODY.shank, [0.5, 1, SIDES[i] * 0.35]).mid),
    feet: [0, 0],
    ...arms(t, (s) => [mix(sh[0] + 0.02, sh[0] + 0.145, k), mix(sh[1] + reach() * 0.965, sh[1] + 0.105, k), s * mix(wide[0], wide[1], k)], (s) => [0.45, -1, s * 1.1]),
  };
}
Object.assign(MOVES, {
  gymbench: { name: "Dumbbell bench press", turn: 0.62, pitch: 0.2, frame: { w: 2.1, h: 1.5, y: 0.62, x: -0.06 }, prop: "pressbench", hands: "press", dumbbells: "pair", work: ["chest", "triceps", "shoulders"], by: [-0.1, 0.86], solve: (d) => lying(d, [0.2, 0.3]) },
  gymcurl: { name: "Dumbbell curl", turn: 0.86, frame: { w: 1.9, h: 1.86, y: 0.88, x: 0 }, hands: "curl", dumbbells: "pair", work: ["biceps"], by: [0.04, 0.66], solve: lift("curl") },
  barbench: { solve: (d) => lying(d) },
});

/** Halfway between two poses, for gliding from one exercise to the next. */
export function blend(a, b, t) {
  const out = {};
  for (const k of ["hip", "chest", "head", "lean", "neck", "hips", "shoulders", "elbows", "wrists", "knees", "ankles", "feet"]) {
    const [x, y] = [a[k], b[k]];
    out[k] = typeof x === "number" ? mix(x, y, t) : x.map((v, i) => (typeof v === "number" ? mix(v, y[i], t) : lerp(v, y[i], t)));
  }
  out.hold = b.hold;
  for (const k of ["palms", "curl"]) out[k] = b[k] ?? a[k];
  return out;
}

// coming back from an injury: a corner with wall bars, a ball and bands
const STAND = 0.985; // how straight an easy knee is
/** Standing with the feet together or apart, hands to the sides. */
function easy(t, forward = 0.03, out = 0.045) {
  return arms(t, (s) => [t.shoulders[0][0] + forward, t.shoulders[0][1] - reach() * 0.975, s * (BODY.shoulderZ + out)], (s) => [-1, -0.2, s * 0.6]);
}
Object.assign(MOVES, {
  heelraise: {
    name: "Heel raise",
    turn: 0.72,
    pitch: 0.1,
    frame: { w: 1.9, h: 1.92, y: 0.9, x: 0 },
    hands: "easy",
    work: ["calves"],
    by: [0.04, 0.62],
    solve(d) {
      const a = -34 * DEG * d;
      const [px, py] = [0.128, 0.03]; // it turns over the ball of the foot
      const [x, y] = [-px, BODY.ankle - py];
      const ankle = [px + x * Math.cos(a) - y * Math.sin(a), py + x * Math.sin(a) + y * Math.cos(a)];
      const hip = [ankle[0] + 0.012, ankle[1] + (BODY.shank + BODY.thigh) * STAND, 0];
      const t = trunk(hip, 2, 1);
      return {
        ...t,
        ankles: SIDES.map((s) => [ankle[0], ankle[1], s * 0.1]),
        knees: SIDES.map((s, i) => bend(t.hips[i], [ankle[0], ankle[1], s * 0.1], BODY.thigh, BODY.shank, [1, 0, 0]).mid),
        feet: [a / DEG, a / DEG],
        ...easy(t),
      };
    },
  },
  balance: {
    name: "Stand on one leg",
    turn: 0.95,
    pitch: 0.1,
    frame: { w: 1.9, h: 1.92, y: 0.9, x: 0 },
    hands: "easy",
    work: ["calves", "glutes", "core"],
    by: [0.04, 0.62],
    turns: true, // one leg, then the other
    solve(d, rep = 0) {
      const up1 = rep % 2;
      const k = smooth(clamp(d * 1.3));
      // the weight goes over the standing foot first
      const over = -SIDES[up1] * 0.062 * k;
      const wave = Math.sin(d * 9) * 0.006 * k;
      const hip = [0, BODY.ankle + (BODY.shank + BODY.thigh) * STAND, over + wave];
      const t = trunk(hip, 1.5, 0);
      t.chest = add(t.chest, [0, 0, over * 0.25]);
      const legs = SIDES.map((s, i) => {
        const down = [0.0, BODY.ankle, s * 0.085];
        if (i !== up1) return down;
        const a = 62 * k * DEG;
        const knee = add(t.hips[i], [Math.sin(a) * BODY.thigh, -Math.cos(a) * BODY.thigh, 0]);
        return lerp(down, add(knee, [-Math.sin(0.42 * k) * BODY.shank, -Math.cos(0.42 * k) * BODY.shank, 0]), k);
      });
      const open = 24 * k;
      return {
        ...t,
        ankles: legs,
        knees: legs.map((l, i) => bend(t.hips[i], l, BODY.thigh, BODY.shank, [1, 0.1, 0]).mid),
        feet: SIDES.map((_, i) => (i === up1 ? -18 * k : 0)),
        ...arms(t, (s) => [t.shoulders[0][0] + 0.05, t.shoulders[0][1] - reach() * 0.95 * Math.cos((open + 5) * DEG), s * (BODY.shoulderZ + 0.03 + reach() * 0.95 * Math.sin((open + 2) * DEG))], (s) => [-0.6, -0.4, s]),
      };
    },
  },
  splitsquat: {
    name: "Split squat",
    turn: 0.42,
    pitch: 0.12,
    frame: { w: 1.95, h: 1.82, y: 0.84, x: 0 },
    hands: "easy",
    work: ["quads", "glutes"],
    by: [0.04, 0.66],
    solve(d) {
      const p = liftById("lunge").solve(d * 0.94, 0);
      return { ...p, ...easy(p, 0.03, 0.06) };
    },
  },
  armraise: {
    name: "Arm raise",
    turn: 1.2,
    pitch: 0.06,
    frame: { w: 1.95, h: 2.12, y: 1.0, x: 0 },
    hands: "easy",
    work: ["shoulders", "upper"],
    by: [0.04, 0.62],
    solve(d) {
      const legs = standingLegs(3, 4, 0.13);
      const t = trunk(legs.hip, 1, 0);
      const a = mix(8, 158, smooth(clamp(d))) * DEG;
      // a little in front of the body, the way the shoulder likes it
      const at = SIDES.map((s, i) => {
        const dir = [Math.sin(a) * 0.42, -Math.cos(a), s * Math.sin(a) * 0.9];
        const l = Math.hypot(...dir);
        const u = dir.map((v) => v / l);
        const e = add(t.shoulders[i], mul(u, BODY.upper));
        return { e, w: add(e, mul([u[0] + 0.06, u[1], u[2] - s * 0.05], BODY.fore * 0.985)) };
      });
      return { ...legs, ...t, elbows: at.map((x) => x.e), wrists: at.map((x) => x.w) };
    },
  },
  bow: {
    name: "Hip hinge",
    turn: 0.42,
    pitch: 0.12,
    frame: { w: 1.95, h: 1.84, y: 0.86, x: 0.04 },
    hands: "easy",
    work: ["hams", "glutes", "low"],
    by: [0.04, 0.66],
    solve(d) {
      const legs = standingLegs(3 + 6 * d, 3 + 33 * d);
      const t = trunk(legs.hip, 3 + 56 * d, 3 + 36 * d);
      // the hands slide down the thighs
      const k = 0.36 + 0.5 * d;
      return { ...legs, ...t, ...arms(t, (s) => { const i = s > 0 ? 0 : 1; const on = lerp(t.hips[i], legs.knees[i], k); return add(on, [0.085, 0.01, s * 0.035]); }, (s) => [-0.7, 0.1, s * 0.7]) };
    },
  },
  easysquat: {
    name: "Sit back and stand",
    turn: 0.52,
    frame: { w: 1.9, h: 1.84, y: 0.86, x: 0 },
    hands: "easy",
    work: ["quads", "glutes"],
    by: [0.04, 0.66],
    solve: (d) => MOVES.sitstand.solve(d * 0.8),
  },
  rehabbridge: { ...MOVES.bridge, like: "bridge", turn: 0.34, pitch: 0.24, frame: { w: 1.95, h: 1.98, y: 0.86, x: 0.32 }, mat: 1.95, by: [-0.05, 0.62] },
  rehabwall: { ...MOVES.wall, like: "wall", turn: 1.12 },
  rehabrow: { ...MOVES.row, like: "row", frame: { w: 1.95, h: 2.0, y: 0.92, x: 0.08 }, by: [0.04, 0.7] },
});

// ten for the shoulder. `gear` is what the hands hold: a band, a band tied to a post, or a stick.
const RAD = (deg) => deg * DEG;
/** Elbows tucked in and bent, the forearms turning like doors: `open` is how far out each one points. */
function doors(t, open) {
  const at = SIDES.map((s, i) => {
    const a = RAD(open(s));
    const elbow = add(t.shoulders[i], [0.012, -BODY.upper * 0.995, s * 0.022]);
    return { elbow, wrist: add(elbow, [Math.cos(a) * BODY.fore, 0.012, s * Math.sin(a) * BODY.fore]), palm: [Math.sin(a), 0, -s * Math.cos(a)] };
  });
  return { elbows: at.map((x) => x.elbow), wrists: at.map((x) => x.wrist), palms: at.map((x) => x.palm), curl: 1 };
}
const tall = () => {
  const legs = standingLegs(3, 4, 0.13);
  return { ...legs, ...trunk(legs.hip, 1, 0) };
};
Object.assign(MOVES, {
  pendulum: {
    name: "Pendulum swing",
    turn: 0.3,
    pitch: 0.17,
    frame: { w: 1.95, h: 1.66, y: 0.76, x: 0.2 },
    prop: "chair",
    hands: "dangle",
    work: [],
    cycle: 2.9,
    by: [0.02, 0.74],
    chair: () => [MOVES.pendulum.solve(0).wrists[1][0] + 0.31, -0.2],
    solve(p) {
      const hip = [-0.12, BODY.ankle + (BODY.shank + BODY.thigh) * 0.94, 0];
      const a = 2 * Math.PI * p;
      const t = trunk(add(hip, [Math.cos(a) * 0.008, 0, 0]), 56, 40);
      const ankles = [[-0.3, BODY.ankle, 0.12], [0.06, BODY.ankle, -0.12]];
      return {
        ...t,
        ankles,
        knees: ankles.map((k, i) => bend(t.hips[i], k, BODY.thigh, BODY.shank, [1, 0.1, 0]).mid),
        feet: [0, 0],
        ...arms(t, (s) => (s > 0 ? add(t.shoulders[0], [0.015 + Math.cos(a) * 0.115, -reach() * 0.965, 0.02 + Math.sin(a) * 0.085]) : [t.shoulders[1][0] + 0.25, 0.925, -0.2]), (s) => (s > 0 ? [-1, 0, 0.3] : [-0.6, -0.4, -1])),
      };
    },
  },
  stickraise: {
    name: "Stick raise, lying down",
    turn: 0.36,
    pitch: 0.3,
    frame: { w: 1.92, h: 1.42, y: 0.45, x: 0.1 },
    mat: 2.2,
    hands: "free",
    gear: "stick",
    work: ["shoulders", "cuff"],
    by: [-0.05, 0.74],
    solve(d) {
      const p = MOVES.bridge.solve(0);
      const a = RAD(mix(52, 163, smooth(clamp(d))));
      const u = [Math.cos(a), Math.sin(a), 0];
      const elbows = p.shoulders.map((q, i) => add(q, add(mul(u, BODY.upper), [0, 0, SIDES[i] * 0.022])));
      return { ...p, elbows, wrists: elbows.map((e, i) => add(e, add(mul(u, BODY.fore * 0.99), [0, 0, SIDES[i] * 0.012]))), palms: SIDES.map(() => [u[1], -u[0], 0]), curl: 1 };
    },
  },
  extrot: {
    name: "Banded external rotation",
    turn: 1.2,
    pitch: 0.24,
    frame: { w: 1.95, h: 1.9, y: 0.9, x: 0 },
    hands: "free",
    gear: "band",
    work: ["cuff", "upper"],
    by: [0.04, 0.66],
    solve(d) {
      const t = tall();
      return { ...t, ...doors(t, () => mix(-14, 56, smooth(clamp(d)))) };
    },
  },
  introt: {
    name: "Banded internal rotation",
    turn: 1.02,
    pitch: 0.24,
    frame: { w: 2.3, h: 1.9, y: 0.9, x: 0, z: 0.16 },
    prop: "post",
    hands: "free",
    gear: "post",
    work: ["cuff", "shoulders"],
    by: [0.3, 0.7],
    solve(d) {
      const t = tall();
      const turned = doors(t, () => mix(48, -44, smooth(clamp(d))));
      const loose = easy(t);
      return { ...t, elbows: [turned.elbows[0], loose.elbows[1]], wrists: [turned.wrists[0], loose.wrists[1]], palms: [turned.palms[0], [0, -0.1, 1]], curl: 0.9 };
    },
  },
  pullapart: {
    name: "Band pull-apart",
    turn: 0.98,
    pitch: 0.2,
    frame: { w: 2.1, h: 1.92, y: 0.92, x: 0.1 },
    hands: "free",
    gear: "band",
    work: ["upper", "cuff"],
    by: [0.04, 0.7],
    solve(d) {
      const t = tall();
      const a = RAD(mix(6, 71, smooth(clamp(d))));
      const at = SIDES.map((s, i) => {
        const u = [Math.cos(a), -0.1, s * Math.sin(a)];
        const elbow = add(t.shoulders[i], mul(u, BODY.upper));
        const f = [Math.cos(a - 0.1), -0.02, s * Math.sin(a - 0.1)];
        return { elbow, wrist: add(elbow, mul(f, BODY.fore * 0.985)) };
      });
      return { ...t, elbows: at.map((x) => x.elbow), wrists: at.map((x) => x.wrist), palms: SIDES.map(() => [0, -1, 0]), curl: 1 };
    },
  },
  rehabpush: { ...MOVES.incline, like: "incline", frame: { w: 2.1, h: 1.9, y: 0.86, x: 0.3 }, by: [-0.05, 0.78] },
  rehabpress: { ...MOVES.press, like: "press", frame: { w: 1.95, h: 2.14, y: 1.0, x: 0 }, by: [0.04, 0.66] },
});
