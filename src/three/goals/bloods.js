// What the blood tests on /glp-1 are about, modelled in code: a pair of
// kidneys, a liver, red cells and vitamins; and the tubes, their labels and the
// doctor's report. Organs are about 2 units across, drawn as someone facing
// them sees them. Simplified, but where things sit and join is right.
import * as THREE from "three";
import { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";
import { cord, painted, turned } from "./kit.js";
import { ball, join, paint, reshape } from "./shapes.js";
import { seeded } from "./shell.jsx";

const smooth = THREE.MathUtils.smoothstep;
const bump = (x, w) => Math.exp(-((x / w) ** 2));
const noise = (seed) => new SimplexNoise({ random: seeded(seed) });
const plain = (g) => g.deleteAttribute("uv");

/** Two kidneys with the artery, vein and ureter of each: { flesh, red, blue, gold }. */
export function* kidneyGeometry() {
  const n = noise(31);
  const [deep, mid, pale] = ["#5E1420", "#A5343C", "#E9888A"].map((c) => new THREE.Color(c));
  const beans = [];
  for (const s of [-1, 1]) {
    const drop = s < 0 ? -0.1 : 0.06; // the one under the liver sits a little lower
    const g = yield* reshape(yield* ball(26), (p) => {
      const inner = smooth(-p.x * s, 0.1, 0.9);
      const notch = inner * bump(p.y, 0.3);
      const k = 1 + 0.018 * n.noise3d(p.x * 2 + s * 4, p.y * 2, p.z * 2);
      const x = p.x * 0.4 * k * (1 - 0.62 * notch) - s * 0.2 * p.y * p.y;
      p.set(x + s * 0.62 + p.y * 0.1 * -s, p.y * 0.74 * k + drop, p.z * 0.33 * k * (1 - 0.3 * notch));
    });
    yield* paint(g, (c, p) => {
      const near = 1 - smooth(Math.abs(p.x - s * 0.36), 0.02, 0.22);
      c.copy(mid).lerp(pale, 0.22 * smooth(p.y - drop, 0.1, 0.8)).lerp(deep, Math.max(0.75 * near * bump(p.y - drop, 0.26), 0.4 * smooth(-(p.y - drop), 0.2, 0.8)));
    });
    beans.push(g);
  }
  const both = (f) => [-1, 1].map((s) => plain(f(s, s < 0 ? -0.1 : 0.06)));
  const red = [cord([[-0.07, 1.05, -0.08], [-0.07, 0, -0.08], [-0.07, -1.15, -0.08]], 0.08, 30), ...both((s, y) => cord([[-0.07, 0.22, -0.06], [s * 0.16, 0.16 + y * 0.5, 0], [s * 0.42, y + 0.07, 0.02]], 0.042, 24))].map(plain);
  const blue = [cord([[0.1, 1.05, -0.1], [0.1, 0, -0.1], [0.1, -1.15, -0.1]], 0.092, 30), ...both((s, y) => cord([[0.1, 0.06, -0.06], [s * 0.2, 0.04 + y * 0.5, 0.06], [s * 0.42, y - 0.03, 0.05]], 0.05, 24))].map(plain);
  const gold = both((s, y) => cord([[s * 0.45, y - 0.08, 0.03], [s * 0.33, y - 0.24, 0.07], [s * 0.27, -0.62, 0.06], [s * 0.2, -1.15, 0.02]], 0.034, 36));
  return { flesh: yield* join(beans), red: yield* join(red), blue: yield* join(blue), gold: yield* join(gold) };
}

/** A liver from the front, thick on the viewer's left, with the gallbladder under its edge: { flesh, green }. */
export function* liverGeometry() {
  const n = noise(12);
  const [deep, mid, pale] = ["#511610", "#9A3A2C", "#DE8A6C"].map((c) => new THREE.Color(c));
  const seam = (x, y) => bump(x - 0.2 - y * 0.12, 0.05);
  const g = yield* reshape(yield* ball(34), (p) => {
    const t = (p.x + 1) / 2; // 0 on the thick side … 1 at the tip
    const tall = 0.76 * (1 - 0.68 * smooth(t, 0.2, 1));
    const k = 1 + 0.014 * n.noise3d(p.x * 2.4, p.y * 2.4, p.z * 2.4) - 0.045 * seam(p.x, p.y) * smooth(p.z, 0, 0.5);
    const y = p.y > 0 ? p.y * tall * (0.86 + 0.14 * t) : p.y * tall * (0.95 - 0.12 * bump(p.x + 0.06, 0.22));
    // hollow underneath and behind, as it lies on the stomach
    p.set(p.x * 1.05 * k, y * k + 0.2 * smooth(t, 0.35, 1), p.z * (p.z > 0 ? 0.46 : 0.26) * (1 - 0.5 * smooth(t, 0.45, 1)) * k);
  });
  yield* paint(g, (c, p) => {
    const line = seam(p.x / 1.05, p.y / 0.6) * smooth(p.z, 0.02, 0.2);
    c.copy(mid).lerp(pale, 0.3 * smooth(p.y, 0.1, 0.7)).lerp(deep, 0.6 * smooth(-p.y, 0.1, 0.62)).lerp(pale, line * 0.6);
  });
  const sac = plain(turned([[0, -0.3], [0.09, -0.28], [0.135, -0.2], [0.14, -0.1], [0.1, 0.06], [0.05, 0.18], [0.03, 0.3], [0, 0.31]], 32)).rotateZ(0.3).translate(-0.18, -0.52, 0.16);
  return { flesh: g, green: sac };
}

/** A red cell: a disc with a dip on both sides, radius 1. */
export const cellGeometry = (around = 40) =>
  turned([[0, -0.1], [0.24, -0.115], [0.46, -0.19], [0.68, -0.27], [0.86, -0.25], [0.97, -0.14], [1, 0], [0.97, 0.14], [0.86, 0.25], [0.68, 0.27], [0.46, 0.19], [0.24, 0.115], [0, 0.1]], around);

/* ─── tubes ────────────────────────────────────────────────────────────── */
export const TUBE = { r: 0.132, tall: 1.12, level: 0.86 };
const foot = (r, n = 9) => Array.from({ length: n }, (_, i) => [Math.sin((i / (n - 1)) * (Math.PI / 2)) * r, r - Math.cos((i / (n - 1)) * (Math.PI / 2)) * r]);

export const tubeGlass = () => turned([...foot(TUBE.r), [TUBE.r, 0.5], [TUBE.r, TUBE.tall]], 48);
/** What's inside, from one height to another; `round` for the end of the tube. */
export function filling(from, to) {
  const r = TUBE.r - 0.016;
  const low = from ? [[0, from], [r, from]] : foot(r).map(([x, y]) => [x, y + 0.016]);
  return turned([...low, [r, to - 0.012], [r * 0.93, to], [0, to - 0.012]], 40);
}
/** A cap with ridges to grip. */
export function capGeometry() {
  const g = new THREE.CylinderGeometry(0.166, 0.172, 0.27, 96, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const r = Math.hypot(x, z);
    if (r < 0.1) continue;
    const k = 1 + 0.03 * Math.cos(Math.atan2(z, x) * 24) * smooth(0.135 - Math.abs(y), 0.004, 0.05) - 0.1 * smooth(Math.abs(y), 0.1, 0.135);
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}

const FONT = (weight, size, body) => `${weight} ${size}px ${body ? '"Manrope Variable", Manrope' : '"Sora Variable", Sora'}, sans-serif`;
/** The sticker on a tube: its name up the side, and bars. */
export const sticker = (name, color, seed) =>
  painted(256, 256, (c) => {
    const r = seeded(seed);
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = color;
    c.fillRect(0, 0, 256, 26);
    c.save();
    c.translate(128, 142);
    c.rotate(-Math.PI / 2);
    c.fillStyle = "#0B1230";
    c.font = FONT(600, 50);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(name, 0, 0, 200);
    c.restore();
    for (let y = 40; y < 246; ) {
      const h = 2 + r() * 6;
      c.fillRect(186, y, 44, h);
      y += h + 3 + r() * 5;
    }
  });

/* ─── the report ───────────────────────────────────────────────────────── */
/** Draws the doctor's sheet: a row for each test, ticked once it has been looked at. No results are shown, as none are real. */
export function drawReport(c, rows, seen, pick) {
  const [W, H] = [640, 820];
  c.fillStyle = "#FFFEFB";
  c.fillRect(0, 0, W, H);
  c.textBaseline = "middle";
  c.fillStyle = "#0B1230";
  c.font = FONT(600, 50);
  c.textAlign = "left";
  c.fillText("Blood report", 48, 108);
  c.fillStyle = "#0B6577";
  c.font = FONT(700, 32, true);
  c.fillText(`${seen.length} of ${rows.length} read`, 48, 160);
  rows.forEach((name, i) => {
    const y = 250 + i * 92;
    const done = seen.includes(i);
    if (i === pick) {
      c.fillStyle = "#D8F3F7";
      c.beginPath();
      c.roundRect(24, y - 42, W - 48, 84, 22);
      c.fill();
    }
    c.fillStyle = done ? "#0B8F6D" : "#DDE4EC";
    c.beginPath();
    c.arc(72, y, 25, 0, 7);
    c.fill();
    if (done) {
      c.strokeStyle = "#fff";
      c.lineWidth = 7;
      c.lineCap = c.lineJoin = "round";
      c.beginPath();
      c.moveTo(60, y + 1);
      c.lineTo(69, y + 10);
      c.lineTo(85, y - 9);
      c.stroke();
    }
    c.fillStyle = "#0B1230";
    c.font = FONT(700, 38, true);
    c.fillText(name, 118, y, 260);
    c.fillStyle = "#E4EAF0";
    c.beginPath();
    c.roundRect(400, y - 8, 190, 16, 8);
    c.fill();
    if (done) {
      c.fillStyle = "#38C6DA";
      c.beginPath();
      c.roundRect(448, y - 8, 92, 16, 8);
      c.fill();
    }
  });
}
