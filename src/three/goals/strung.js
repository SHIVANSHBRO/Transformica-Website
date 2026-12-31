// The muscles of one side of the body, strung over the skeleton (bones.js) and
// following it through a lift: each belly gets shorter and rounder as it pulls,
// and thicker as the weeks go by.
import * as THREE from "three";


/* Every muscle: which joint it starts from and how far from it [ahead, up the
 * bone, outwards], the same for its other end, how wide and deep it is, its
 * group, and how much of a block it is. A joint can be a mix of two: "S>E.5" is halfway down the upper arm. */
const M = [
  // thigh
  ["H", [0.052, -0.005, 0.0], "K", [0.043, 0.034, 0], 0.042, 0.04, "quads"],
  ["H", [0.02, -0.035, 0.044], "K", [0.032, 0.046, 0.03], 0.045, 0.043, "quads"],
  ["H", [0.03, -0.12, -0.036], "K", [0.034, 0.012, -0.028], 0.042, 0.039, "quads"],
  ["H", [0.036, 0.04, 0.03], "K", [0.004, 0.0, -0.036], 0.017, 0.014, "quads"],
  ["H", [0.0, -0.03, -0.05], "K", [-0.004, 0.1, -0.03], 0.043, 0.046, "hams"],
  ["H", [-0.044, -0.04, 0.026], "K", [-0.036, -0.03, 0.03], 0.037, 0.038, "hams"],
  ["H", [-0.05, -0.04, -0.022], "K", [-0.038, -0.03, -0.026], 0.037, 0.038, "hams"],
  ["H", [-0.004, 0.0, 0.058], "K", [0.0, 0.06, 0.044], 0.02, 0.04, "quads"],
  ["P", [-0.07, 0.075, 0.034], "H", [-0.034, -0.13, 0.04], 0.066, 0.064, "glutes"],
  ["P", [-0.02, 0.115, 0.088], "H", [-0.006, -0.03, 0.056], 0.05, 0.034, "glutes"],
  ["P", [0.034, 0.1, 0.098], "H", [0.03, -0.11, 0.05], 0.026, 0.024, "glutes"],
  // below the knee
  ["K", [-0.032, 0.012, 0.021], "A", [-0.038, 0.12, 0.004], 0.034, 0.036, "calves"],
  ["K", [-0.032, 0.012, -0.021], "A", [-0.038, 0.09, -0.004], 0.036, 0.038, "calves"],
  ["K", [-0.03, -0.09, 0], "A", [-0.044, -0.03, 0], 0.03, 0.022, "calves"],
  ["K", [-0.01, -0.03, 0.032], "A", [-0.016, 0.03, 0.022], 0.022, 0.024, "calves"],
  ["K", [0.02, -0.03, 0.014], "A", [0.02, 0.02, -0.004], 0.022, 0.021, "calves"],
  ["K", [0.008, -0.03, 0.026], "A", [0.014, 0.03, 0.012], 0.019, 0.02, "calves"],
  // shoulder
  ["S", [0.034, 0.03, -0.026], "S>E.6", [0.014, 0, 0.012], 0.034, 0.033, "shoulders"],
  ["S", [0.012, 0.042, 0.002], "S>E.62", [0.006, 0, 0.018], 0.032, 0.03, "shoulders"],
  ["S", [-0.014, 0.042, 0.002], "S>E.62", [-0.006, 0, 0.018], 0.032, 0.03, "shoulders"],
  ["S", [-0.04, 0.026, -0.022], "S>E.6", [-0.014, 0, 0.012], 0.034, 0.033, "shoulders"],
  // arm
  ["S", [0.026, -0.03, 0.008], "E", [0.018, -0.026, 0.004], 0.0275, 0.0305, "biceps"],
  ["S", [0.028, -0.035, -0.014], "E", [0.018, -0.026, -0.004], 0.0265, 0.0305, "biceps"],
  ["S>E.42", [0.006, 0, 0.016], "E", [0.012, -0.012, 0.014], 0.021, 0.024, "biceps"],
  ["S", [-0.026, -0.03, 0.016], "E", [-0.022, 0.012, 0.006], 0.0275, 0.029, "triceps"],
  ["S", [-0.032, -0.035, -0.012], "E", [-0.022, 0.012, -0.002], 0.029, 0.031, "triceps"],
  ["S>E.3", [-0.016, 0, -0.018], "E", [-0.016, 0.01, -0.014], 0.022, 0.024, "triceps"],
  // forearm
  ["S>E.78", [0.006, 0, 0.018], "E>W.66", [0.012, 0, 0.012], 0.023, 0.024, "fore"],
  ["E", [0.012, 0.016, -0.014], "E>W.86", [0.01, 0, -0.006], 0.022, 0.023, "fore"],
  ["E", [0.012, 0.0, 0.004], "E>W.88", [0.01, 0, 0.002], 0.021, 0.02, "fore"],
  ["E", [-0.012, 0.006, 0.014], "E>W.88", [-0.008, 0, 0.007], 0.023, 0.021, "fore"],
  ["E", [-0.014, 0.006, -0.012], "E>W.9", [-0.008, 0, -0.006], 0.022, 0.021, "fore"],
  // chest: a fan from the collarbone and breastbone to the arm
  ["C", [0.052, 0.022, 0.07], "S>E.34", [0.022, 0, 0.004], 0.031, 0.024, "chest"],
  ["C", [0.072, 0.004, 0.032], "S>E.32", [0.025, 0, 0.0], 0.034, 0.028, "chest"],
  ["C", [0.085, -0.024, 0.012], "S>E.3", [0.026, 0, -0.004], 0.037, 0.031, "chest"],
  ["C", [0.096, -0.056, 0.008], "S>E.28", [0.024, 0, -0.008], 0.039, 0.033, "chest"],
  ["C", [0.102, -0.09, 0.008], "S>E.26", [0.02, 0, -0.01], 0.038, 0.032, "chest"],
  ["C", [0.102, -0.122, 0.014], "S>E.24", [0.014, 0, -0.012], 0.033, 0.028, "chest"],
  // stomach: blocks between tendons
  ["C", [0.106, -0.118, 0.039], "C", [0.112, -0.206, 0.04], 0.041, 0.018, "core", 1],
  ["C", [0.112, -0.197, 0.04], "C", [0.108, -0.279, 0.04], 0.041, 0.019, "core", 1],
  ["C", [0.108, -0.27, 0.039], "C", [0.1, -0.348, 0.038], 0.04, 0.019, "core", 1],
  ["C", [0.1, -0.336, 0.036], "P", [0.07, -0.02, 0.014], 0.038, 0.02, "core", 0.5],
  // the sides, laid one over the other
  ["C", [0.082, -0.15, 0.078], "P", [0.074, 0.03, 0.052], 0.036, 0.02, "core"],
  ["C", [0.072, -0.13, 0.088], "P", [0.084, 0.09, 0.066], 0.036, 0.022, "core"],
  ["C", [0.044, -0.16, 0.116], "P", [0.078, 0.07, 0.074], 0.038, 0.024, "core"],
  ["C", [0.012, -0.19, 0.128], "P", [0.058, 0.07, 0.092], 0.042, 0.026, "core"],
  ["C", [-0.024, -0.2, 0.122], "P", [0.022, 0.085, 0.106], 0.04, 0.026, "core"],
  ["C", [-0.052, -0.2, 0.1], "P", [-0.016, 0.1, 0.1], 0.036, 0.024, "core"],
  ...[0, 1, 2, 3].map((i) => ["C", [0.074 - i * 0.008, -0.1 - i * 0.038, 0.098 + i * 0.008], "C", [0.0, -0.07 - i * 0.042, 0.13 + i * 0.001], 0.0195, 0.016, "chest"]),
  // back and neck
  ["S>E.2", [-0.012, 0, -0.012], "P", [-0.04, 0.16, 0.05], 0.06, 0.03, "lats"],
  ["S>E.18", [-0.006, 0, -0.012], "P", [-0.006, 0.17, 0.09], 0.042, 0.03, "lats"],
  ["S>E.16", [-0.022, 0, -0.02], "C", [-0.052, -0.22, 0.05], 0.056, 0.028, "lats"],
  ["C", [-0.02, 0.09, 0.024], "S", [-0.016, 0.04, -0.016], 0.031, 0.031, "upper"],
  ["C", [-0.07, -0.03, 0.02], "S", [-0.036, 0.014, -0.022], 0.04, 0.024, "upper"],
  ["C", [-0.074, -0.11, 0.022], "S", [-0.046, -0.03, -0.028], 0.04, 0.024, "upper"],
  ["C", [-0.066, -0.1, 0.032], "P", [-0.056, 0.04, 0.03], 0.031, 0.031, "low"],
  ["C", [0.004, 0.13, 0.052], "C", [0.056, 0.018, 0.014], 0.017, 0.016, "upper"],
  ["C", [-0.02, 0.12, 0.042], "C", [0.0, 0.03, 0.09], 0.02, 0.018, "upper"],
];

/** One muscle along x, one unit long: fine ridged fibres, a pale tendon at each end, and a dip here and there. `blunt`: 0 for a long belly, 1 for a block. */
function belly(blunt) {
  const [rows, cols] = [30, 44];
  const [pos, col, index] = [[], [], []];
  const [red, dark, cream, c] = ["#EC4A4E", "#8A1526", "#FFE9DA", "#000000"].map((x) => new THREE.Color(x));
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const long = Math.sin(Math.PI * THREE.MathUtils.smoothstep(t, 0.0, 1.0)) ** (0.72 - 0.56 * blunt);
    const end = THREE.MathUtils.lerp(0.07, 0.02, blunt);
    const tendon = 1 - THREE.MathUtils.smoothstep(Math.min(t, 1 - t), end * 0.4, end * 1.7);
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * Math.PI * 2;
      const ridge = 0.5 + 0.5 * Math.cos(a * 11 + (t - 0.5) * 2.6 + 0.5 * Math.sin(a * 3));
      const r = (0.13 + 0.87 * long) * (0.93 + 0.085 * ridge);
      const square = 1 + blunt * 0.2 * Math.abs(Math.sin(2 * a)); // rounded corners
      pos.push(t - 0.5, Math.cos(a) * r * square, Math.sin(a) * r * square);
      c.copy(dark).lerp(red, 0.28 + 0.72 * ridge).lerp(cream, tendon * 0.92);
      col.push(c.r, c.g, c.b);
      if (i < rows && j < cols) {
        const n = i * (cols + 1) + j;
        index.push(n, n + cols + 1, n + 1, n + 1, n + cols + 1, n + cols + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const JOINTS = { H: "hips", K: "knees", A: "ankles", S: "shoulders", E: "elbows", W: "wrists" };
export const GROUPS = [...new Set(M.map((m) => m[6]))];
const plan = M.map(([a, da, b, db, w, d, group, blunt = 0]) => {
  const read = (at) => {
    const [, from, to, t] = /^(\w)(?:>(\w)(.+))?$/.exec(at);
    return { from, to, t: +(t ?? 0) };
  };
  return { a: read(a), da: new THREE.Vector3(...da), b: read(b), db: new THREE.Vector3(...db), w, d, group, block: blunt > 0.4 };
});

export class Strung {
  /** `side`: 0 for the right, 1 for the left. */
  constructor(mat, side = 0) {
    this.side = side;
    this.s = side ? -1 : 1;
    this.root = new THREE.Group();
    this.kinds = [0, 1].map((block) => {
      const m = new THREE.InstancedMesh(belly(block), mat, plan.filter((x) => +x.block === block).length);
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      this.root.add(m);
      return m;
    });
    this.rest = null; // how long each is when standing easy
    const v = () => new THREE.Vector3();
    this.at = Object.fromEntries(["H", "K", "A", "S", "E", "W", "C", "P"].map((k) => [k, v()]));
    this.axes = Object.fromEntries(["H", "K", "A", "S", "E", "W", "C", "P"].map((k) => [k, [v(), v()]])); // ahead and up at each joint
    this.q = { p: v(), a: v(), b: v(), x: v(), s: v(), y: v(), z: v(), m: new THREE.Matrix4(), c: new THREE.Color(), white: new THREE.Color("#FFFFFF") };
  }
  find({ from, to, t }, [x, y, z], out) {
    const [ahead, up] = this.axes[from];
    out.copy(this.at[from]);
    if (to) out.lerp(this.at[to], t);
    return out.addScaledVector(ahead, x).addScaledVector(up, y).addScaledVector(this.q.z.set(0, 0, 1), z * this.s);
  }
  /** Where each bone points: a limb's front stays its front, however it's turned. */
  frames(p) {
    const { at, axes, side } = this;
    for (const k in JOINTS) at[k].fromArray(p[JOINTS[k]][side]);
    at.C.fromArray(p.chest);
    at.P.fromArray(p.hip);
    const lean = (p.lean * Math.PI) / 180;
    const [ahead, up] = axes.C;
    ahead.set(Math.cos(lean), -Math.sin(lean), 0);
    up.set(Math.sin(lean), Math.cos(lean), 0);
    axes.P[0].copy(ahead);
    axes.P[1].copy(up);
    const leg = (k, a, b) => {
      axes[k][1].subVectors(at[a], at[b]).normalize();
      axes[k][0].set(axes[k][1].y, -axes[k][1].x, 0).normalize();
    };
    leg("H", "H", "K");
    leg("A", "K", "A");
    // at the knee, halfway between the two
    axes.K[1].copy(axes.H[1]).add(axes.A[1]).normalize();
    axes.K[0].copy(axes.H[0]).add(axes.A[0]).normalize();
    axes.S[1].subVectors(at.S, at.E).normalize();
    axes.S[0].copy(ahead).addScaledVector(axes.S[1], -ahead.dot(axes.S[1])).normalize();
    // the front of the forearm is the side it folds towards
    axes.E[1].subVectors(at.E, at.W).normalize();
    const fold = this.q.a.copy(axes.S[1]).addScaledVector(axes.E[1], -axes.S[1].dot(axes.E[1]));
    if (fold.lengthSq() > 0.0025) axes.E[0].copy(fold.normalize());
    else axes.E[0].copy(axes.S[0]);
  }
  /** `grown`: a number for a group, 1 as they started; `lit`: 0 to 1 for a group. */
  pose(p, size, grown, lit, glow) {
    const { q, kinds } = this;
    this.frames(p);
    const n = [0, 0];
    // offsets are a man's: a smaller person's are smaller
    const long = plan.map((m, i) => {
      this.find(m.a, [m.da.x * size, m.da.y * size, m.da.z * size], q.a);
      this.find(m.b, [m.db.x * size, m.db.y * size, m.db.z * size], q.b);
      q.x.subVectors(q.b, q.a);
      const l = q.x.length();
      const full = this.rest?.[i] ?? l;
      const round = THREE.MathUtils.clamp(Math.sqrt(full / l), 0.82, 1.32) * size * grown(m.group);
      q.x.divideScalar(l);
      // its flat side lies on the bone
      const front = this.axes[m.a.from][0];
      q.y.copy(front).addScaledVector(q.x, -front.dot(q.x));
      if (q.y.lengthSq() < 0.01) q.y.set(0, 1, 0).addScaledVector(q.x, -q.x.y);
      q.y.normalize();
      q.z.crossVectors(q.x, q.y);
      q.m.makeBasis(q.x, q.y, q.z).scale(q.s.set(l, m.d * round, m.w * round)).setPosition(q.p.addVectors(q.a, q.b).multiplyScalar(0.5));
      const mesh = kinds[+m.block];
      const at = n[+m.block]++;
      mesh.setMatrixAt(at, q.m);
      const k = lit(m.group);
      mesh.setColorAt(at, q.c.copy(q.white).lerp(glow, k * 0.55).multiplyScalar(0.82 + k * 0.75));
      return l;
    });
    this.rest ??= long;
    for (const m of kinds) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
  dispose() {
    this.kinds.forEach((m) => (m.geometry.dispose(), m.dispose()));
  }
}
