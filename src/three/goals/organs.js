// Small anatomical models for the PCOS page, built in code: a brain, a muscle,
// the pancreas, the womb with its ovaries, fat cells with a tape measure round
// them, and insulin drawn as a key. Shapes are simplified for a general reader,
// but where things sit and how they join is right.
import * as THREE from "three";
import { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seeded } from "./shell.jsx";

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const noiseFrom = (seed) => new SimplexNoise({ random: seeded(seed) });
const smooth = THREE.MathUtils.smoothstep;

/** Paints every point of a shape from a function of where it is. */
export function paint(geo, colorAt) {
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    colorAt(c, p.fromBufferAttribute(pos, i), i);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return geo;
}

function reshape(geo, f) {
  const pos = geo.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    f(p.fromBufferAttribute(pos, i));
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
}
/** A ball without a seam, so bumps run right round it. */
const ball = (detail) => {
  const g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  return mergeVertices(g, 1e-4);
};

/* ─── brain: about 1 unit long, facing +x ─────────────────────────────── */
export function brainGeometry(detail = 38) {
  const n = noiseFrom(11);
  const deep = new THREE.Color("#8E2F52");
  const top = new THREE.Color("#F7A3B5");
  const folds = [];
  const g = reshape(ball(detail), (p) => {
    const w = v(n.noise3d(p.x * 1.5, p.y * 1.5, p.z * 1.5), n.noise3d(p.y * 1.5 + 9, p.z * 1.5, p.x * 1.5), n.noise3d(p.z * 1.5 + 4, p.x * 1.5, p.y * 1.5 + 7)).multiplyScalar(0.34);
    const f = 1 - Math.min(1, Math.abs(n.noise3d(p.x * 2.1 + w.x * 1.9, p.y * 2.1 + w.y * 1.9, p.z * 2.1 + w.z * 1.9)) * 3.6); // 1 in a groove
    const split = Math.exp(-((p.z / 0.075) ** 2)) * smooth(p.y, -0.35, 0.15);
    const under = smooth(-p.y, 0.25, 0.9);
    const groove = Math.max(f * f * (1 - under * 0.6), split);
    folds.push(groove);
    p.multiplyScalar(1 - 0.115 * f * f * (1 - under * 0.6) - 0.24 * split);
    p.y = p.y < 0 ? p.y * 0.62 : p.y * 0.86;
    p.z *= 0.8;
    p.x *= 1.06;
  });
  paint(g, (c, p, i) => c.copy(top).lerp(deep, Math.min(1, folds[i] * 1.1)));
  // the cerebellum and the stem, tucked under the back
  const small = reshape(ball(12), (p) => {
    const r = 1 - 0.05 * Math.abs(Math.sin(p.y * 17));
    p.multiplyScalar(r);
    p.set(p.x * 0.38 - 0.56, p.y * 0.27 - 0.56, p.z * 0.5);
  });
  paint(small, (c, p) => c.set("#E88FA6").multiplyScalar(0.8 + 0.2 * Math.abs(Math.sin(p.y * 60))));
  const stem = new THREE.CylinderGeometry(0.13, 0.1, 0.7, 20, 1);
  stem.deleteAttribute("uv");
  stem.rotateZ(-0.25).translate(-0.24, -0.78, 0);
  paint(stem, (c) => c.set("#F2B3C0"));
  return mergeGeometries([g, small, mergeVertices(stem)]);
}

/* ─── muscle: a belly of fibres between two tendons, along x, 2 units long ─ */
export function muscleGeometry() {
  const parts = [];
  const red = new THREE.Color("#C8323F");
  const dark = new THREE.Color("#8E1D2C");
  const cream = new THREE.Color("#FFE9DC");
  const rand = seeded(5);
  const strand = (a0, ring, r0) => {
    const SEG = 72;
    const RAD = 12;
    const g = new THREE.CylinderGeometry(1, 1, 1, RAD, SEG, true);
    g.deleteAttribute("uv");
    const phase = rand() * 6.28;
    const wob = 0.02 + rand() * 0.02;
    reshape(g, (p) => {
      const t = p.y + 0.5; // 0 … 1 along the muscle
      const belly = Math.sin(Math.PI * smooth(t, 0.06, 0.94)) ** 0.8;
      const a = a0 + (t - 0.5) * 0.5;
      const out = ring * (0.09 + 0.91 * belly);
      const thick = r0 * (0.2 + 0.8 * belly) * (1 + 0.018 * Math.sin(t * 210));
      const x = (t - 0.5) * 2.1;
      p.set(x, Math.cos(a) * out + p.x * thick, Math.sin(a) * out + p.z * thick);
      p.y += 0.1 * belly + wob * Math.sin(t * 9 + phase) * belly;
    });
    paint(g, (c, p) => {
      const t = p.x / 2.1 + 0.5;
      const tendon = 1 - smooth(Math.min(t, 1 - t), 0.075, 0.2);
      c.copy(dark).lerp(red, 0.45 + 0.55 * Math.abs(Math.sin(t * 105 + phase))).lerp(cream, tendon);
    });
    parts.push(mergeVertices(g, 1e-5));
  };
  for (let i = 0; i < 13; i++) strand((i / 13) * Math.PI * 2, 0.31, 0.105);
  for (let i = 0; i < 6; i++) strand((i / 6) * Math.PI * 2 + 0.3, 0.13, 0.12);
  parts.forEach((g) => g.computeVertexNormals());
  return mergeGeometries(parts);
}

/* ─── pancreas: a lobed gland, thick at one end, 2 units long ──────────── */
export function pancreasGeometry() {
  const path = new THREE.CatmullRomCurve3([v(-0.95, -0.24, 0), v(-0.62, -0.02, 0.08), v(-0.2, 0.05, 0.12), v(0.25, 0.1, 0.05), v(0.66, 0.24, -0.06), v(0.98, 0.42, -0.12)]);
  const rand = seeded(23);
  const n = noiseFrom(4);
  const parts = [];
  const light = new THREE.Color("#FFC98A");
  const deep = new THREE.Color("#C2632F");
  const at = v(0, 0, 0);
  const lobe = ball(5);
  const N = 190;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    path.getPointAt(t, at);
    const r = 0.29 * (1 - t * 0.62) * (0.75 + 0.25 * smooth(t, 0, 0.08));
    const a = i * 2.39996;
    const g = lobe.clone();
    const s = (0.085 + rand() * 0.055) * (1 - t * 0.38);
    const cx = at.x + (rand() - 0.5) * 0.05;
    const cy = at.y + Math.cos(a) * r * 0.8;
    const cz = at.z + Math.sin(a) * r * 0.72;
    reshape(g, (p) => p.multiplyScalar(s * (1 + 0.12 * n.noise3d(p.x * 2 + i, p.y * 2, p.z * 2))).add(v(cx, cy, cz)));
    const tone = 0.55 + rand() * 0.45;
    paint(g, (c, p) => c.copy(deep).lerp(light, tone * smooth(Math.hypot(p.y - at.y, p.z - at.z), r * 0.45, r * 0.95 + s * 0.8)));
    parts.push(g);
  }
  // the gland under the lobes, and the duct that runs out of its head
  const core = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.getPoints(20).slice(1, 17)), 60, 0.1, 14);
  core.deleteAttribute("uv");
  parts.push(paint(core, (c) => c.copy(deep)));
  const duct = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-0.85, -0.2, 0.1), v(-1.08, -0.34, 0.14), v(-1.2, -0.58, 0.1)]), 20, 0.045, 10);
  duct.deleteAttribute("uv");
  parts.push(paint(duct, (c) => c.set("#8FCB9B")));
  return mergeGeometries(parts.map((g) => (g.index ? g : mergeVertices(g))));
}

/* ─── the womb, its tubes and the ovaries: about 2.5 units across ──────── */
export const OVARY = { x: 1.03, y: -0.02, z: 0.12, rx: 0.33, ry: 0.23, rz: 0.2 };

export function wombGeometry() {
  const parts = [];
  const n = noiseFrom(8);
  // the body: a pear, flattened front to back, with its neck below
  const profile = [
    [0.0, 0.47], [0.13, 0.468], [0.27, 0.44], [0.37, 0.37], [0.415, 0.26], [0.4, 0.12], [0.345, -0.04], [0.27, -0.2], [0.205, -0.34], [0.175, -0.46], [0.19, -0.56],
    [0.2, -0.64], [0.185, -0.72], [0.14, -0.755], [0.075, -0.76], [0.05, -0.73], [0.04, -0.6],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const curve = new THREE.SplineCurve(profile);
  const body = new THREE.LatheGeometry(curve.getPoints(64), 64);
  body.deleteAttribute("uv");
  const pear = mergeVertices(body, 1e-4);
  reshape(pear, (p) => {
    const horn = smooth(p.y, 0.15, 0.42) * 0.2; // the corners where the tubes join
    p.x *= 1.06 + horn;
    p.z *= 0.74;
    p.multiplyScalar(1 + 0.012 * n.noise3d(p.x * 3, p.y * 3, p.z * 3));
  });
  const pale = new THREE.Color("#FF9DB3");
  const deep = new THREE.Color("#BE3560");
  parts.push(paint(pear, (c, p) => c.copy(deep).lerp(pale, 0.35 + 0.5 * smooth(p.y, -0.7, 0.45) + 0.12 * n.noise3d(p.x * 5, p.y * 5, p.z * 5))));

  for (const s of [-1, 1]) {
    // the tube arches out over the ovary and opens like a flower beside it
    const line = new THREE.CatmullRomCurve3([v(s * 0.36, 0.33, 0), v(s * 0.58, 0.45, -0.02), v(s * 0.86, 0.5, -0.03), v(s * 1.16, 0.44, 0), v(s * 1.4, 0.24, 0.05), v(s * 1.43, 0.06, 0.1)]);
    const tube = new THREE.TubeGeometry(line, 80, 1, 18);
    tube.deleteAttribute("uv");
    const P = v(0, 0, 0);
    const T = 81;
    const pos = tube.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = Math.floor(i / 19) / (T - 1);
      line.getPointAt(Math.min(1, t), P);
      const r = 0.062 + 0.018 * Math.sin(t * 40) * (0.3 + t) + smooth(t, 0.55, 1) * 0.085;
      pos.setXYZ(i, P.x + (pos.getX(i) - P.x) * r, P.y + (pos.getY(i) - P.y) * r, P.z + (pos.getZ(i) - P.z) * r);
    }
    tube.computeVertexNormals();
    parts.push(paint(tube, (c, p) => c.copy(deep).lerp(pale, 0.3 + 0.6 * smooth(Math.abs(p.x), 0.4, 1.4))));
    // its fingers
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const at = v(s * 1.43 + Math.cos(a) * 0.125, 0.085, 0.1 + Math.sin(a) * 0.125);
      const len = 0.2 + 0.05 * Math.sin(i * 2.1);
      const f = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at, at.clone().add(v(Math.cos(a) * 0.05, -len * 0.5, Math.sin(a) * 0.05)), at.clone().add(v(Math.cos(a) * 0.015 - s * 0.05, -len, Math.sin(a) * 0.02))]), 12, 0.034, 8);
      f.deleteAttribute("uv");
      parts.push(paint(f, (c, p) => c.set("#FF9FB4").lerp(new THREE.Color("#FFD6DE"), smooth(0.05 - p.y, 0, 0.2))));
    }
    // the cord that holds the ovary to the womb
    const cord = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(s * 0.36, 0.18, 0.02), v(s * 0.55, 0.1, 0.05), v(s * 0.75, 0.0, 0.1)]), 20, 0.035, 10);
    cord.deleteAttribute("uv");
    parts.push(paint(cord, (c) => c.set("#F4C3C6")));
  }
  return mergeGeometries(parts);
}

export function ovaryGeometry() {
  const n = noiseFrom(31);
  const g = reshape(ball(14), (p) => {
    p.multiplyScalar(1 + 0.045 * n.noise3d(p.x * 2.4, p.y * 2.4, p.z * 2.4));
    p.set(p.x * OVARY.rx, p.y * OVARY.ry, p.z * OVARY.rz);
  });
  const a = new THREE.Color("#FFE3DC");
  const b = new THREE.Color("#E88B9C");
  return paint(g, (c, p) => c.copy(b).lerp(a, 0.5 + 0.5 * n.noise3d(p.x * 7, p.y * 7, p.z * 7)));
}
/** Where the follicles sit on an ovary: a string of pearls round its face. */
export const FOLLICLES = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2 + 0.2;
  const k = i % 2 ? 0.74 : 0.8;
  const x = Math.cos(a) * k;
  const y = Math.sin(a) * k;
  return v(x * OVARY.rx, y * OVARY.ry, Math.sqrt(Math.max(0.05, 1 - x * x - y * y)) * OVARY.rz * 0.98);
});

/* ─── fat cells, packed the way soap bubbles pack ──────────────────────── */
export function fatCells(count = 30, seed = 9) {
  const r = seeded(seed);
  const cells = Array.from({ length: count }, () => ({ p: v(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.4), r: 0.19 + r() * 0.12 }));
  const d = v(0, 0, 0);
  for (let k = 0; k < 260; k++) {
    for (const a of cells) a.p.multiplyScalar(0.985);
    for (let i = 0; i < count; i++)
      for (let j = i + 1; j < count; j++) {
        d.copy(cells[i].p).sub(cells[j].p);
        const gap = (cells[i].r + cells[j].r) * 0.87 - d.length();
        if (gap > 0) {
          d.normalize().multiplyScalar(gap / 2);
          cells[i].p.add(d);
          cells[j].p.sub(d);
        }
      }
  }
  return cells;
}

/** A dressmaker's tape as a loop of radius 1; its picture repeats every 10 cm. */
export function tapeGeometry(height = 0.24) {
  const g = new THREE.CylinderGeometry(1, 1, height, 120, 1, true);
  return g;
}
export function tapeTexture() {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#FFE066";
  x.fillRect(0, 0, 2048, 128);
  x.fillStyle = "#F7C948";
  x.fillRect(0, 0, 2048, 7);
  x.fillRect(0, 121, 2048, 7);
  x.fillStyle = "#2A2147";
  x.textAlign = "center";
  x.font = "700 50px Sora, sans-serif";
  for (let i = 0; i < 40; i++) {
    const at = i * 51.2;
    x.fillRect(at - 2, 0, 4, i % 2 ? 30 : 48);
    if (i % 2 === 0) x.fillText(String(60 + i), at + 26, 96);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* ─── insulin, as the key that lets sugar into a cell; 1 unit long, along x ─ */
export function keyGeometry() {
  const s = new THREE.Shape();
  s.absarc(-0.3, 0, 0.21, 0, Math.PI * 2);
  const hole = new THREE.Path();
  hole.absarc(-0.34, 0, 0.09, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const shaft = new THREE.Shape();
  [[-0.13, 0.055], [0.5, 0.055], [0.5, -0.17], [0.41, -0.17], [0.41, -0.055], [0.33, -0.055], [0.33, -0.13], [0.24, -0.13], [0.24, -0.055], [-0.13, -0.055]].forEach(([x, y], i) => (i ? shaft.lineTo(x, y) : shaft.moveTo(x, y)));
  shaft.closePath();
  const opt = { depth: 0.07, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 2, curveSegments: 20 };
  const g = mergeGeometries([new THREE.ExtrudeGeometry(s, opt), new THREE.ExtrudeGeometry(shaft, opt)]);
  g.translate(0, 0, -0.035);
  return g;
}
