// The muscles inside the glass man on /glp-1: ridged bellies between pale
// tendons, strung between his joints.
import * as THREE from "three";

/** One muscle, along x and one unit long: a belly of ridged fibres between two pale tendons. */
export function fibreGeometry() {
  const [rows, cols] = [26, 40];
  const [pos, col, index] = [[], [], []];
  const [red, dark, cream, c] = ["#E8434A", "#8F1A2B", "#FFE6D6", "#000000"].map((x) => new THREE.Color(x));
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const belly = Math.sin(Math.PI * THREE.MathUtils.smoothstep(t, 0.03, 0.97)) ** 0.85;
    const tendon = 1 - THREE.MathUtils.smoothstep(Math.min(t, 1 - t), 0.03, 0.12);
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * Math.PI * 2;
      const ridge = 0.5 + 0.5 * Math.cos(a * 10 + (t - 0.5) * 2.4);
      const r = (0.1 + 0.9 * belly) * (0.92 + 0.1 * ridge);
      pos.push(t - 0.5, Math.cos(a) * r, Math.sin(a) * r);
      c.copy(dark).lerp(red, 0.3 + 0.7 * ridge).lerp(cream, tendon * 0.9);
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

/** Every muscle as two ends and how wide and deep it is, worked out from his joints. Offsets are [forward, up, outwards]. `only: "legs"` leaves out the rest of him. */
export function musclesOf(p, only) {
  const list = [];
  [1, -1].forEach((s, i) => {
    const [H, K, A, S, E, W] = [p.hips, p.knees, p.ankles, p.shoulders, p.elbows, p.wrists].map((j) => new THREE.Vector3(...j[i]));
    const [C, P] = [new THREE.Vector3(...p.chest), new THREE.Vector3(...p.hip)];
    const off = (v, [x, y, z]) => v.clone().add(new THREE.Vector3(x, y, z * s));
    const put = (a, da, b, db, w, d = w) => list.push({ a: off(a, da), b: off(b, db), w, d });
    const E2 = S.clone().lerp(E, 0.55);
    const W2 = E.clone().lerp(W, 0.88);
    // thighs, front and back
    put(H, [0.052, -0.01, 0.002], K, [0.04, 0.035, 0], 0.037, 0.036);
    put(H, [0.026, -0.05, 0.046], K, [0.03, 0.05, 0.03], 0.036, 0.034);
    put(H, [0.03, -0.14, -0.034], K, [0.032, 0.012, -0.024], 0.034, 0.031);
    put(H, [-0.045, -0.05, 0.024], K, [-0.034, 0.0, 0.026], 0.034);
    put(H, [-0.045, -0.05, -0.022], K, [-0.034, 0.0, -0.022], 0.034);
    put(P, [-0.07, 0.07, 0.03], H, [-0.05, -0.11, 0.03], 0.056, 0.058);
    // below the knee
    put(K, [-0.028, 0.0, 0.022], A, [-0.034, 0.13, 0.004], 0.03);
    put(K, [-0.028, 0.0, -0.022], A, [-0.034, 0.1, -0.006], 0.031);
    put(K, [0.018, -0.03, 0.014], A, [0.012, 0.05, 0.0], 0.017);
    if (only === "legs") return;
    // shoulders and arms
    put(S, [0.026, 0.03, -0.012], E2, [0.012, 0, 0.012], 0.026, 0.03);
    put(S, [-0.004, 0.038, 0.012], E2, [0, 0, 0.018], 0.03, 0.026);
    put(S, [-0.034, 0.028, -0.008], E2, [-0.012, 0, 0.012], 0.025, 0.03);
    put(S, [0.02, -0.05, 0.004], E, [0.012, -0.01, 0], 0.026, 0.025);
    put(S, [-0.024, -0.05, 0.004], E, [-0.018, 0.012, 0], 0.028, 0.024);
    put(E, [0.012, 0.012, 0.014], W2, [0.004, 0, 0.004], 0.021, 0.019);
    put(E, [-0.008, 0.0, -0.01], W2, [-0.004, 0, -0.004], 0.021, 0.019);
    // chest: a fan from the breastbone to the arm
    put(C, [0.066, 0.022, 0.012], S, [0.044, 0.016, -0.004], 0.033, 0.026);
    put(C, [0.084, -0.016, 0.006], S, [0.05, 0.002, -0.006], 0.041, 0.031);
    put(C, [0.094, -0.054, 0.004], S, [0.054, -0.014, -0.008], 0.043, 0.033);
    put(C, [0.096, -0.092, 0.006], S, [0.054, -0.032, -0.01], 0.041, 0.032);
    put(C, [0.088, -0.128, 0.022], S, [0.046, -0.05, -0.012], 0.032, 0.028);
    // sides, back and neck
    put(C, [0.074, -0.17, 0.086], P, [0.076, 0.09, 0.07], 0.027, 0.03);
    put(C, [0.05, -0.15, 0.11], P, [0.054, 0.07, 0.094], 0.027, 0.034);
    put(C, [0.01, -0.13, 0.122], P, [0.018, 0.07, 0.108], 0.028, 0.036);
    put(S, [-0.06, -0.06, -0.04], P, [-0.05, 0.15, 0.05], 0.05, 0.03);
    put(C, [-0.03, 0.09, 0.03], S, [-0.02, 0.036, -0.03], 0.024, 0.026);
    put(C, [-0.06, -0.02, 0.03], P, [-0.06, 0.08, 0.026], 0.026, 0.024);
    put(C, [-0.002, 0.13, 0.042], C, [0.046, 0.022, 0.014], 0.013);
  });
  // each as a place, a turn and a size
  const along = new THREE.Vector3(1, 0, 0);
  return list.map(({ a, b, w, d }) => {
    const v = b.clone().sub(a);
    const long = v.length();
    return { at: a.clone().add(b).multiplyScalar(0.5), turn: new THREE.Quaternion().setFromUnitVectors(along, v.normalize()), size: new THREE.Vector3(long, w, d) };
  });
}
