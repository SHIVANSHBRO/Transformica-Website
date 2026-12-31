// A small home gym: a rack of dumbbells, a kettlebell, a ball and a rolled mat,
// a bench to lean on, and the one dumbbell a row is done with.
import * as THREE from "three";
import { buildBench as buildFlat } from "./iron.js";
import { TAU, box, cord, grain, kit, painted, plant, rod, turned } from "./kit.js";
import { BENCH, MOVES } from "./moves.js";

const metals = (colors) => ({
  iron: new THREE.MeshPhysicalMaterial({ color: colors.iron ?? "#1B2C3A", roughness: 0.5, metalness: 0.2, clearcoat: 0.45, clearcoatRoughness: 0.4 }),
  steel: new THREE.MeshPhysicalMaterial({ color: "#D3DEE6", roughness: 0.24, metalness: 0.9 }),
  a: new THREE.MeshPhysicalMaterial({ color: colors.seat, roughness: 0.42, clearcoat: 0.5 }),
  b: new THREE.MeshPhysicalMaterial({ color: colors.glow, roughness: 0.42, clearcoat: 0.5 }),
  c: new THREE.MeshPhysicalMaterial({ color: "#F6C453", roughness: 0.42, clearcoat: 0.5 }),
});

/** A six-sided dumbbell about its middle, its handle along z. */
function bell(k, mat, at, size = 1, turn = 0) {
  const [x, y, z] = at;
  const place = (dz) => [x + Math.sin(turn) * dz * size, y, z + Math.cos(turn) * dz * size];
  for (const s of [1, -1]) {
    k.put(mat, new THREE.CylinderGeometry(0.047, 0.047, 0.062, 6), place(s * 0.082), [Math.PI / 2, turn, 0, "YXZ"], size);
    k.put(mat, new THREE.CylinderGeometry(0.036, 0.045, 0.01, 6), place(s * 0.118), [(s * Math.PI) / 2, turn, 0, "YXZ"], size);
    k.put("steel", rod(0.021, 0.021, 24), place(s * 0.124), [Math.PI / 2, turn, 0, "YXZ"], [size, 0.004, size]);
  }
  k.put("steel", rod(0.0145, 0.0145, 18), [x, y, z], [Math.PI / 2, turn, 0, "YXZ"], [size, 0.108 * size, size]);
}

function buildScenery(colors) {
  const k = kit({
    ...metals(colors),
    frame: new THREE.MeshPhysicalMaterial({ color: colors.frame ?? "#27455A", roughness: 0.4, metalness: 0.4, clearcoat: 0.5 }),
    wood: new THREE.MeshPhysicalMaterial({ map: grain("#D9A870", "#7A4A22"), roughness: 0.45, clearcoat: 0.35 }),
    ball: new THREE.MeshPhysicalMaterial({
      color: colors.ball,
      roughness: 0.55,
      clearcoat: 0.25,
      bumpScale: 1.4,
      bumpMap: painted(8, 256, (g, w, h) => {
        for (let y = 0; y < h; y++) {
          const v = Math.round(128 + 110 * Math.sin((y / h) * TAU * 17));
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(0, y, w, 1);
        }
      }, false),
    }),
    mat: new THREE.MeshStandardMaterial({ color: colors.glow, roughness: 0.9 }),
    leaf: new THREE.MeshStandardMaterial({ color: "#3E9A63", roughness: 0.6, side: THREE.DoubleSide }),
    leaf2: new THREE.MeshStandardMaterial({ color: "#6CBF84", roughness: 0.6, side: THREE.DoubleSide }),
    pot: new THREE.MeshPhysicalMaterial({ color: "#F7F6F2", roughness: 0.35, clearcoat: 0.6 }),
    towel: new THREE.MeshStandardMaterial({ color: "#FFFDF6", roughness: 0.95 }),
  });
  // the rack: two tilted shelves between two uprights
  const wide = 1.02;
  for (const s of [1, -1]) {
    k.put("frame", box(0.045, 0.74, 0.05, 0.012), [s * wide * 0.5, 0.37, -0.03]);
    k.put("frame", box(0.055, 0.04, 0.36, 0.014), [s * wide * 0.5, 0.02, 0]);
    k.put("a", box(0.05, 0.02, 0.054, 0.006), [s * wide * 0.5, 0.75, -0.03]);
  }
  [0.27, 0.6].forEach((y, tier) => {
    k.put("frame", box(wide, 0.018, 0.27, 0.006), [0, y, 0.03], [0.32, 0, 0]);
    k.put("frame", box(wide, 0.045, 0.014, 0.006), [0, y - 0.022, 0.16], [0.32, 0, 0]);
    const n = tier ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const size = tier ? 0.86 : 1.12;
      bell(k, tier ? ["b", "a", "c"][i >> 1] : ["iron", "iron", "a", "iron", "iron"][i], [(-0.5 + (i + 0.5) / n) * (wide - 0.09), y + 0.058 * size, 0.03], size);
    }
  });
  k.put("towel", box(0.17, 0.2, 0.012, 0.006, 2), [-wide * 0.5 - 0.034, 0.62, -0.03], [0, Math.PI / 2, 0]);
  k.put("towel", box(0.17, 0.12, 0.012, 0.006, 2), [-wide * 0.5 + 0.034, 0.66, -0.03], [0, Math.PI / 2, 0]);
  // a ball, a kettlebell, a rolled mat and a plant
  k.put("ball", new THREE.SphereGeometry(0.235, 56, 40), [0.79, 0.235, 0.14], [0.3, 0, 0.35]);
  const kb = [-0.74, 0, 0.2];
  k.put("iron", turned([[0, 0], [0.07, 0], [0.09, 0.02], [0.105, 0.075], [0.094, 0.135], [0.06, 0.172], [0, 0.18]], 40), kb);
  k.put("a", cord([[-0.05, 0.155, 0], [-0.066, 0.215, 0], [-0.04, 0.262, 0], [0.04, 0.262, 0], [0.066, 0.215, 0], [0.05, 0.155, 0]].map(([x, y, z]) => [kb[0] + x, y, kb[2] + z]), 0.0145, 40));
  k.put("mat", rod(0.066, 0.066, 36), [-0.68, 0.3, -0.1], [0.08, 0, -0.05], [1, 0.6, 1]);
  for (const y of [0.16, 0.44]) k.put("iron", rod(0.0685, 0.0685, 36), [-0.68 + (y - 0.3) * 0.05, y, -0.1 + (y - 0.3) * 0.08], [0.08, 0, -0.05], [1, 0.022, 1]);
  k.put("pot", turned([[0, 0], [0.075, 0], [0.085, 0.008], [0.1, 0.17], [0.104, 0.178], [0.098, 0.18], [0.09, 0.168], [0, 0.16]]), [0.72, 0, -0.2]);
  plant(k, ["leaf", "leaf2", "leaf"], [0.72, 0.16, -0.2], 2.0, 31);
  return k.done();
}

/** A flat bench, across the room, under the hand that rests on it. */
function buildBench(colors) {
  const k = kit({
    ...metals(colors),
    frame: new THREE.MeshPhysicalMaterial({ color: colors.frame ?? "#27455A", roughness: 0.4, metalness: 0.4, clearcoat: 0.5 }),
    pad: new THREE.MeshPhysicalMaterial({ color: colors.seat, roughness: 0.6, clearcoat: 0.25, sheen: 0.4, sheenRoughness: 0.6 }),
  });
  const [x, , z] = MOVES.gymrow.solve(0).wrists[1];
  const long = 0.98;
  const c = [x + 0.2, 0, z - 0.02];
  k.put("pad", box(long, 0.075, 0.28, 0.03, 6), [c[0], BENCH - 0.0375, c[2]]);
  k.put("frame", box(long - 0.12, 0.045, 0.06, 0.012), [c[0], BENCH - 0.095, c[2]]);
  for (const s of [1, -1]) {
    k.put("frame", box(0.05, BENCH - 0.13, 0.05, 0.012), [c[0] + s * 0.34, (BENCH - 0.1) / 2, c[2]]);
    k.put("frame", box(0.055, 0.035, 0.42, 0.014), [c[0] + s * 0.34, 0.018, c[2]]);
    for (const w of [1, -1]) k.put("iron", box(0.062, 0.038, 0.04, 0.012), [c[0] + s * 0.34, 0.02, c[2] + w * 0.205]);
  }
  return k.done();
}

/** The one dumbbell of a row, in the grip's own directions: the handle runs across the palm. */
function buildBell(colors) {
  const k = kit(metals(colors));
  bell(k, "iron", [0, 0, 0], 1.02);
  return k.done();
}

export const build = (colors) => ({ stands: { gymbench: buildBench(colors), pressbench: buildFlat(colors, BENCH) }, scenery: buildScenery(colors), held: [buildBell(colors)] });
