// The night fair on /glp-1, built in code: a timber roller coaster with two
// painted steel tracks, its boarding station, a giant wheel, a carousel,
// stalls, lamps, trees and the people who came. x runs along the ride, y up,
// z to the front. One unit is about seven metres; things people touch are laid
// out in metres and scaled by `K`.
import * as THREE from "three";
import { FROM, STOP, TO, lostAt } from "../../goals/ride.js";
import { painted } from "./kit.js";
import { BOARDS, Mesher, baking, ink } from "./mesher.js";
import { seeded } from "./shell.jsx";

const V = (...a) => new THREE.Vector3(...a);
const TAU = Math.PI * 2;
const K = 0.155;
export const HALF = 3.7; // half the length of the measured ride
export const HIGH = 2.95; // where the starting weight is
const LOW = 0.46;
const DEEP = 18.6; // the kilos at LOW
export const GAUGE = 0.108; // from the middle of the track to each rail
const START = -5.3; // the track runs on a little at both ends
const END = 4.34;
export const COLORS = { med: "#FF6E5C", both: "#3FE0D0" };
export const LINES = [["med", -0.5], ["both", 0.5]];
export const xOf = (week) => -HALF + ((week - FROM) / (TO - FROM)) * HALF * 2;
const weekAt = (x) => THREE.MathUtils.clamp(FROM + ((x + HALF) / (HALF * 2)) * (TO - FROM), FROM, TO);
const yAt = (id, x) => HIGH - (lostAt(id, weekAt(x)) / DEEP) * (HIGH - LOW);
const GATE = xOf(STOP);
const smooth = THREE.MathUtils.smoothstep;
export const WHEEL = { at: [2.62, 1.9, -2.75], r: 1.5, cabins: 16 };
export const CAROUSEL = [-1.75, 0, -2.5];

/** The top of the rails, evenly spaced, so a train runs at a steady pace along it. */
export function trackOf(id, z) {
  const n = 150;
  const line = new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => {
    const x = START + ((END - START) * i) / n;
    return V(x, yAt(id, x), z);
  }));
  line.arcLengthDivisions = 700;
  return line;
}

/* ─── light ────────────────────────────────────────────────────────────── */
const WARM = "#FFC47A";
const LAMPS = [[-2.55, 1.62], [-1.4, 1.66], [0.95, 1.66], [2.0, 1.66], [4.25, 1.5], [-3.1, -1.42], [-0.4, -1.42], [1.2, -1.42], [3.9, -1.42], [-5.2, 0.6]];
const POST = 0.66; // how high the lanterns hang
const LIGHTS = [
  ...LAMPS.map(([x, z]) => ({ p: [x, POST, z + 0.02], color: WARM, power: 2.5, reach: 1.35 })),
  { p: [CAROUSEL[0], 0.62, CAROUSEL[2] + 0.5], color: "#FFB65C", power: 2.8, reach: 1.9 },
  { p: [GATE, 1.75, 1.35], color: "#FFD56B", power: 1.9, reach: 1.5 },
  { p: [GATE, 1.42, 0.3], color: "#FFD56B", power: 1.5, reach: 1.5 },
  { p: [GATE, 1.42, -0.8], color: "#FFD56B", power: 1.2, reach: 1.4 },
  ...[-4.9, -4.2].map((x) => ({ p: [x, HIGH + 0.42, 0.4], color: WARM, power: 2.2, reach: 1.3 })),
  { p: [WHEEL.at[0], 1.0, WHEEL.at[2] + 0.9], color: "#7FB4FF", power: 1.6, reach: 2.3 },
  // floodlights at the foot of the timbers, inside and out
  ...[-4.55, -3.4, -2.2, -1.05, 0.1, 1.25, 2.4, 3.5].flatMap((x, i) => [
    { p: [x, 0.06, 0.02], color: "#FFB27C", power: 1.45, reach: 2.7 },
    { p: [x + 0.5, 0.06, 1.02], color: i % 2 ? "#FFC592" : "#FFAE78", power: 0.85, reach: 2.0 },
    { p: [x + 0.4, 0.06, -1.12], color: "#5E8FE0", power: 1.0, reach: 2.4 },
  ]),
];
/** The strips of light along each track, for what's near them once a train has gone by. */
const leds = () =>
  LINES.flatMap(([id, z]) => Array.from({ length: 58 }, (_, i) => {
    const x = START + 0.1 + (i / 57) * (END - START - 0.2);
    return { p: [x, yAt(id, x) - 0.07, z + 0.2], color: COLORS[id], power: 0.55, reach: 0.62 };
  }));

/** Bulbs: [{ p, color, size, kind, a }]. kind 0 and 1 light up as that train passes `a` (0 to 1 along its track);
 *  2 stays on, 3 chases with `a` as its place in the row, 4 twinkles, 5 runs in rings by `a`. */
function bulbField(list) {
  const g = new THREE.BufferGeometry();
  const put = (name, n, f) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list.flatMap(f)), n));
  put("position", 3, (b) => [b.p.x, b.p.y, b.p.z]);
  put("tint", 3, (b) => ink(b.color).toArray());
  put("info", 3, (b) => [b.kind, b.a ?? 0, b.size]);
  return g;
}
export const bulbMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uAt: { value: new THREE.Vector2() }, uPx: { value: 1000 } },
    vertexShader: `attribute vec3 tint; attribute vec3 info; uniform float uTime; uniform vec2 uAt; uniform float uPx; varying vec3 vC; varying float vOn;
void main(){
  float k = info.x; float a = info.y;
  float by = (k < 0.5 ? uAt.x : uAt.y) - a;
  if (k < 1.5) vOn = 0.13 + smoothstep(-0.004, 0.008, by) * (0.72 + 0.14 * sin(uTime * 3.0 + a * 900.0)) + 0.9 * smoothstep(0.1, 0.0, abs(by - 0.03)) * step(0.0, by);
  else if (k < 2.5) vOn = 0.94 + 0.06 * sin(uTime * 9.0 + a * 40.0);
  else if (k < 3.5) vOn = 0.3 + 0.8 * pow(0.5 + 0.5 * sin(uTime * 5.0 - a * 0.9), 2.0);
  else if (k < 4.5) vOn = 0.55 + 0.45 * sin(uTime * (0.6 + fract(a * 7.3)) + a * 60.0);
  else vOn = 0.25 + 0.85 * pow(0.5 + 0.5 * sin(uTime * 1.9 - a * 7.0), 3.0);
  vC = tint; vec4 m = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * m;
  gl_PointSize = info.z * uPx / -m.z;
}`,
    fragmentShader: `varying vec3 vC; varying float vOn;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
  float core = smoothstep(0.24, 0.1, d); float halo = pow(1.0 - d, 3.4) * 0.55;
  vec3 c = mix(vC, vec3(1.0, 0.96, 0.88), core * 0.6);
  gl_FragColor = vec4(c, (core + halo) * vOn);
  #include <colorspace_fragment>
}`,
  });

/* ─── people ───────────────────────────────────────────────────────────── */
export const limb = new THREE.CylinderGeometry(1, 0.82, 1, 7, 1, true).toNonIndexed();
export const egg = new THREE.SphereGeometry(1, 9, 7).toNonIndexed();
export const body = new THREE.CapsuleGeometry(1, 2, 3, 9).toNonIndexed(); // 4 tall
const SKIN = ["#C68E67", "#A9714C", "#8C5A3C", "#D9A47C", "#B98058"];
const CLOTH = ["#E8574A", "#F2B441", "#2FA7A0", "#F4EFE4", "#4C6FD1", "#D9487D", "#7A55B8", "#3E8E5A", "#F08A3C", "#2B3A66"];
const HAIR = ["#17100E", "#241714", "#0F0D10"];

const frame = (x, y, z, face, size = K) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), face), V(size, size, size));
const mark = (m, list, r) => list[Math.floor(r() * list.length)];

/** Someone standing, in metres, facing z. */
function person(m, r, at, face, arms = "down") {
  m.base = frame(...at, face, K * (0.94 + r() * 0.12));
  const [skin, hair, top, low] = [mark(m, SKIN, r), mark(m, HAIR, r), mark(m, CLOTH, r), mark(m, ["#26304E", "#3B3F4C", "#5B4636", "#1E2740"], r)];
  const she = r() > 0.52;
  for (const s of [1, -1]) {
    m.add(limb, [s * 0.1, 0.42, s * 0.05], [0.075, 0.84, 0.08], she && r() > 0.5 ? top : low, { turn: [s * 0.08, 0, 0] });
    m.add("box", [s * 0.1, 0.03, 0.05 + s * 0.05], [0.1, 0.07, 0.24], "#1A1A22");
  }
  if (she) m.add("skirt", [0, 0.86, 0], [0.25, 0.72, 0.19], top, { tone: (y) => 0.72 + 0.34 * y });
  m.add(body, [0, 1.13, 0], [0.18, 0.15, 0.115], top, { tone: (y) => 0.86 + 0.1 * y });
  for (const s of [1, -1]) {
    const up = arms === "up" || (arms === "one" && s > 0);
    if (up) {
      m.wave = 0.0035 + r() * 0.002;
      m.add(limb, [s * 0.27, 1.5, 0.02], [0.05, 0.36, 0.05], top, { turn: [0, 0, s * -0.35] });
      m.add(limb, [s * 0.31, 1.82, 0.04], [0.036, 0.34, 0.036], skin, { turn: [0, 0, s * 0.12] });
      m.wave = 0;
    } else {
      m.add(limb, [s * 0.235, 1.16, 0], [0.05, 0.34, 0.05], top, { turn: [0, 0, s * 0.12] });
      m.add(limb, [s * 0.26, 0.9, 0.05], [0.036, 0.3, 0.036], skin, { turn: [-0.3, 0, 0] });
    }
  }
  m.add(limb, [0, 1.42, 0], [0.05, 0.12, 0.05], skin);
  m.add(egg, [0, 1.57, 0.01], [0.092, 0.125, 0.108], skin);
  m.add(egg, [0, 1.615, -0.022], [0.104, 0.105, 0.115], hair);
  if (she) m.add(egg, [0, 1.52, -0.12], [0.06, 0.07, 0.055], hair);
  m.base = null;
}

/* ─── trees ────────────────────────────────────────────────────────────── */
/** Two firs side by side, and at the top right a spray of small leaves. */
export function leafPicture() {
  const t = painted(1536, 1024, (c) => {
    const r = seeded(31);
    c.lineCap = "round";
    const fir = (cx, full) => {
      c.strokeStyle = "#3A2C22";
      for (const [w, y] of [[13, 1024], [9, 640], [5, 260]]) (c.lineWidth = w, c.beginPath(), c.moveTo(cx, 60), c.lineTo(cx, y), c.stroke());
      // boughs in whorls down the trunk: the far ones first, dark, then the near ones, lit by the moon from the left
      for (const [n, light, spread] of [[190, 9, 1], [230, 17, 1], [260, 26, 0.86]]) for (let i = 0; i < n; i++) {
        const t = Math.min(0.985, (Math.floor((i / n) * 19) + r() * 0.62) / 19);
        const w = (7 + 236 * t ** 0.9) * (0.62 + r() * 0.4) * full;
        const s = light < 20 ? (i % 2 ? 1 : -1) * (0.55 + r() * 0.45) : (r() * 2 - 1) * spread;
        const [x0, y0] = [cx, 16 + t * 930];
        const [x1, y1] = [cx + s * w, y0 + 10 + Math.abs(s) * w * 0.3 + (1 - Math.abs(s)) * w * 0.46 * r()];
        const sag = w * (0.05 + r() * 0.09);
        const k = 12 + Math.round(w / 6);
        c.lineWidth = 2 + r() * 1.3;
        for (const [half, more] of [[0, 0], [1, 9]]) { // the outer half of a bough is newer and paler
          c.strokeStyle = `hsl(${158 - r() * 26 - more}, ${28 + r() * 14}%, ${light - s * 5 + more + r() * 7}%)`;
          c.beginPath();
          for (let j = 0; j < k; j++) {
            const u = (half + (j + r()) / k) / 2;
            const [x, y] = [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag];
            const l = (7 + 15 * t) * (0.7 + r() * 0.7);
            const a = 1.57 - s * 0.9 * (0.5 + u * 0.6) + (r() - 0.5) * 1.5;
            c.moveTo(x, y);
            c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.85);
          }
          c.stroke();
        }
      }
      c.strokeStyle = "hsl(140, 30%, 34%)";
      c.lineWidth = 3;
      c.beginPath(), c.moveTo(cx, 4), c.lineTo(cx, 60), c.stroke();
    };
    fir(256, 1);
    fir(768, 0.84);
    for (let i = 0; i < 300; i++) {
      const a = r() * TAU;
      const k = Math.sqrt(r()) * 212;
      const [x, y] = [1280 + Math.cos(a) * k, 256 + Math.sin(a) * k * 0.96];
      c.save();
      c.translate(x, y);
      c.rotate(a + (r() - 0.5) * 2.2);
      c.fillStyle = `hsl(${98 + r() * 38}, ${28 + r() * 18}%, ${20 + r() * 32}%)`;
      c.beginPath();
      c.moveTo(-22, 0);
      c.quadraticCurveTo(0, -10 - r() * 4, 24, 0);
      c.quadraticCurveTo(0, 10 + r() * 4, -22, 0);
      c.fill();
      c.strokeStyle = "rgba(225, 245, 200, .3)";
      c.lineWidth = 1.4;
      c.beginPath(), c.moveTo(-18, 0), c.lineTo(19, 0), c.stroke();
      c.restore();
    }
  });
  t.premultiplyAlpha = true; // so the edges of the leaves don't go dark
  return t;
}
/** A fir: the painted one on two crossed sheets, rounded by how they take the light. */
function spruce(m, leaf, r, x, z, tall, dim = 1) {
  m.pole(V(x, 0, z), V(x, tall * 0.2, z), 0.014 * tall + 0.003, "#4A3527", 0.6 * dim);
  const u0 = r() > 0.5 ? 0 : 1 / 3;
  const wide = tall * (0.46 + r() * 0.1);
  const flip = r() > 0.5 ? 1 : -1;
  const tint = new THREE.Color().setHSL(0.33 + r() * 0.16, 0.16, 0.86).multiplyScalar(1.5 * dim);
  const first = (r() - 0.5) * 0.7;
  const rows = 6;
  for (const [turn, k] of [[first + 1.35, 0.72], [first, 1]]) {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const put = (i, j) => {
      const [s, h] = [(i - 1) * 0.5, j / rows];
      leaf.wave = 0.0024 * tall * h * h;
      const f = k * (0.62 + 0.5 * h);
      const [nx, nz] = [s * 1.5, 0.75];
      const l = Math.hypot(nx, 0.45, nz);
      leaf.point(x + s * wide * cos, h * tall, z - s * wide * sin, (nx * cos + nz * sin) / l, 0.45 / l, (-nx * sin + nz * cos) / l, tint.r * f, tint.g * f, tint.b * f, u0 + (0.5 + s * flip * 0.98) / 3, 0.004 + h * 0.99);
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < 2; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) put(i + a, j + b);
  }
}
/** A flat spray of leaves: corners a, b, c, d, a soft `n` for the light, and how bright it is. */
function card(m, [a, b, c, d], n, light, k, wave) {
  m.wave = wave;
  for (const [p, u, v] of [[a, 0.672, 0.51], [b, 0.672, 0.99], [c, 0.995, 0.99], [a, 0.672, 0.51], [c, 0.995, 0.99], [d, 0.995, 0.51]]) m.point(p.x, p.y, p.z, n.x, n.y, n.z, light.r * k, light.g * k, light.b * k, u, v);
}
/** Leaves round a middle point. */
function bush(leaf, r, at, [rx, ry, rz], n, size, tint) {
  for (let i = 0; i < n; i++) {
    const h = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.399;
    const k = Math.sqrt(1 - h * h);
    const o = V(Math.cos(a) * k, h, Math.sin(a) * k);
    const p = V(at[0] + o.x * rx, at[1] + o.y * ry, at[2] + o.z * rz);
    const s1 = V(r() - 0.5, r() - 0.5, r() - 0.5).cross(o).normalize().multiplyScalar(size * (0.8 + r() * 0.5));
    const s2 = o.clone().cross(s1).add(V(0, 0, 0).addScaledVector(o, (r() - 0.5) * size)).normalize().multiplyScalar(s1.length());
    const k0 = 0.5 + 0.42 * (h * 0.5 + 0.5) + r() * 0.2;
    card(leaf, [p.clone().sub(s1).sub(s2), p.clone().sub(s1).add(s2), p.clone().add(s1).add(s2), p.clone().add(s1).sub(s2)], o.clone().add(V(0, 0.45, 0)).normalize(), tint, k0, size * 0.03);
  }
}
function neem(m, leaf, r, x, z, tall) {
  m.pole(V(x, 0, z), V(x + 0.02, tall * 0.55, z), 0.035 * tall, "#54402F", 0.75);
  for (let i = 0; i < 6; i++) {
    const a = r() * TAU;
    m.pole(V(x + 0.01, tall * (0.36 + r() * 0.12), z), V(x + Math.cos(a) * tall * 0.24, tall * 0.7, z + Math.sin(a) * tall * 0.24), 0.013 * tall, "#54402F", 0.7);
  }
  const tint = new THREE.Color("#C9E0BE");
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const k = i ? 0.25 * tall : 0;
    const s = tall * (0.16 + r() * 0.06);
    bush(leaf, r, [x + Math.cos(a) * k, tall * (0.68 + (i % 3) * 0.09), z + Math.sin(a) * k * 0.9], [s * 1.15, s * 0.85, s], 15, tall * 0.085, tint);
  }
}

/* ─── the ride ─────────────────────────────────────────────────────────── */
const TIMBER = "#CFC2AE";
/** Weathered boards, one above the other, with a plain strip at the top for everything that isn't timber. */
export const timberPicture = () => {
  const t = painted(1024, 512, (c, w) => {
    const r = seeded(12);
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, 512);
    const tall = 512 / (BOARDS + 1);
    for (let b = 0; b < BOARDS; b++) {
      const y0 = (b + 1) * tall;
      c.save();
      c.beginPath();
      c.rect(0, y0, w, tall);
      c.clip();
      const g = 218 + r() * 26;
      c.fillStyle = `rgb(${g}, ${g - 5}, ${g - 12})`;
      c.fillRect(0, y0, w, tall);
      const twice = (f) => [0, w, -w].forEach((o) => (c.save(), c.translate(o, 0), f(), c.restore()));
      for (let i = 0; i < 74; i++) { // the grain
        const [y, a, l, x] = [y0 + r() * tall, (r() - 0.5) * 9, 180 + r() * 560, r() * w];
        c.strokeStyle = r() > 0.3 ? "#6B4B2C" : "#FFF6E2";
        c.globalAlpha = 0.09 + r() * 0.26;
        c.lineWidth = 0.7 + r() * 2.2;
        twice(() => (c.beginPath(), c.moveTo(x, y), c.quadraticCurveTo(x + l / 2, y + a, x + l, y), c.stroke()));
      }
      for (let i = 0; i < 9; i++) { // damp, and paint that has worn off
        const [x, l, d] = [r() * w, 40 + r() * 150, r() > 0.45];
        c.globalAlpha = 0.1 + r() * 0.22;
        const f = c.createLinearGradient(x, 0, x + l, 0);
        const ink = d ? "62, 44, 32" : "255, 248, 232";
        f.addColorStop(0, `rgba(${ink}, 0)`), f.addColorStop(0.5, `rgba(${ink}, 1)`), f.addColorStop(1, `rgba(${ink}, 0)`);
        c.fillStyle = f;
        c.fillRect(x, y0, l, tall);
      }
      for (let i = 0; i < 3; i++) { // knots
        const [x, y] = [30 + r() * (w - 60), y0 + tall * (0.25 + r() * 0.5)];
        for (const [k, a] of [[13, 0.22], [8, 0.4], [4, 0.75]]) (c.globalAlpha = a, c.fillStyle = "#4A2E19", c.beginPath(), c.ellipse(x, y, k * 1.5, k * 0.8, 0, 0, 7), c.fill());
      }
      for (let i = 0; i < 5; i++) { // cracks
        const [x, y] = [r() * (w - 160), y0 + 8 + r() * (tall - 16)];
        c.globalAlpha = 0.6, c.strokeStyle = "#2F1E12", c.lineWidth = 1.5;
        c.beginPath(), c.moveTo(x, y), c.lineTo(x + 40 + r() * 110, y + (r() - 0.5) * 6), c.stroke();
      }
      for (let x = 46; x < w; x += 171) for (const v of [0.28, 0.72]) { // bolts, and the rust under them
        c.globalAlpha = 0.16 + r() * 0.12, c.fillStyle = "#7A4A2A", c.fillRect(x - 2, y0 + tall * v, 4, 12);
        c.globalAlpha = 0.6, c.fillStyle = "#4A464A", c.beginPath(), c.arc(x, y0 + tall * v, 3, 0, 7), c.fill();
      }
      c.globalAlpha = 0.35, c.fillStyle = "#3A2817", c.fillRect(0, y0, w, 3), c.fillRect(0, y0 + tall - 3, w, 3);
      c.restore();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};
function* coaster({ matte, gloss, bulbs }) {
  const r = seeded(5);
  const wood = () => 0.74 + r() * 0.34;
  for (const [id, z] of LINES) {
    const line = trackOf(id, z);
    const at = (t) => {
      const T = line.getTangentAt(t);
      return { p: line.getPointAt(t), n: V(-T.y, T.x, 0) };
    };
    const edge = (w, up, down, off) => [[off + w / 2, up], [off - w / 2, up], [off - w / 2, down], [off + w / 2, down]];
    for (const s of [1, -1]) {
      // a steel box in the ride's colour with a bright running face, joined every few metres, on a timber
      gloss.sweep(at, 230, edge(0.022, 0, -0.007, s * GAUGE), "#DCE3EC", { shade: (j) => [1.1, 0.8, 0.5, 0.8][j] });
      gloss.sweep(at, 230, edge(0.036, -0.007, -0.05, s * GAUGE), COLORS[id], { shade: (j) => [0.95, 0.8, 0.5, 0.8][j] });
      matte.sweep(at, 150, edge(0.04, -0.078, -0.128, s * GAUGE), TIMBER, { shade: (j) => [0.95, 0.8, 0.55, 0.8][j], long: line.getLength() });
      for (let i = 1; i < 26; i++) {
        const { p, n } = at(i / 26);
        gloss.add("box", [p.x - n.x * 0.029, p.y - n.y * 0.029, z + s * (GAUGE + 0.019)], [0.05, 0.03, 0.006], COLORS[id], { turn: [0, 0, Math.atan2(-n.x, n.y)], shade: 0.62 });
      }
      yield;
    }
    // a sleeper every metre or so, wide enough at the back to carry the walkway
    const long = line.getLength();
    const count = Math.round(long / 0.088);
    for (let i = 0; i <= count; i++) {
      const { p, n } = at(i / count);
      const o = p.clone().addScaledVector(n, -0.064);
      const wide = i % 4 === 0;
      matte.bar(V(o.x, o.y, z - (wide ? 0.35 : 0.165)), V(o.x, o.y, z + 0.165), 0.032, 0.026, TIMBER, wood());
      for (const s of [1, -1]) gloss.add("box", [o.x + n.x * 0.014, o.y + n.y * 0.014, z + s * GAUGE], [0.018, 0.008, 0.062], "#59636F", { turn: [0, 0, Math.atan2(-n.x, n.y)] });
      if (i % 60 === 0) yield;
    }
    // the walkway behind the track, with a handrail
    let last = null;
    const posts = Math.round(long / 0.3);
    for (let i = 0; i <= posts; i++) {
      const { p, n } = at(i / posts);
      const foot = V(p.x, p.y - 0.04, z - 0.34);
      const head = foot.clone().add(V(0, 0.15, 0));
      matte.bar(foot, head, 0.012, 0.012, "#E8DCC6", 0.9);
      if (last) {
        matte.bar(last.head, head, 0.013, 0.013, "#EFE4CF", 1);
        matte.bar(last.head.clone().add(V(0, -0.07, 0)), head.clone().add(V(0, -0.07, 0)), 0.008, 0.008, "#EFE4CF", 0.85);
        for (const k of [0.225, 0.275, 0.325]) matte.bar(V(last.p.x, last.p.y - 0.043, z - k), V(p.x, p.y - 0.043, z - k), 0.044, 0.01, TIMBER, wood() * 0.9);
      }
      last = { p, n, head };
    }
    yield;
    // bents: two legs that spread, a cap, and at each level ledgers and a cross
    const bents = Array.from({ length: 35 }, (_, i) => START + 0.1 + (i / 34) * (END - START - 0.2)).map((x) => ({ x, top: yAt(id, x) - 0.128 }));
    const leg = (b, s, y) => V(b.x, y, z + s * (0.13 + 0.085 * (b.top - y)));
    const LEVEL = 0.37;
    for (let i = 0; i < bents.length; i++) {
      const b = bents[i];
      const next = bents[i + 1];
      for (const s of [1, -1]) {
        matte.bar(leg(b, s, 0), leg(b, s, b.top), 0.034, 0.034, TIMBER, wood());
        const f = leg(b, s, 0);
        matte.add("box", [f.x, 0.025, f.z], [0.085, 0.06, 0.085], "#8D929B");
      }
      matte.bar(V(b.x, b.top - 0.012, z - 0.21), V(b.x, b.top - 0.012, z + 0.21), 0.03, 0.036, TIMBER, wood());
      for (let k = 0; k * LEVEL < b.top - 0.12; k++) {
        const [y0, y1] = [Math.max(0.05, k * LEVEL), Math.min((k + 1) * LEVEL, b.top - 0.03)];
        if ((k + 1) * LEVEL < b.top - 0.08) matte.bar(leg(b, 1, y1).add(V(0, 0, 0.03)), leg(b, -1, y1).add(V(0, 0, -0.03)), 0.016, 0.028, TIMBER, wood());
        if (y1 - y0 > 0.14) {
          matte.bar(leg(b, 1, y0), leg(b, -1, y1), 0.009, 0.021, TIMBER, wood() * 0.88);
          matte.bar(leg(b, -1, y0), leg(b, 1, y1), 0.009, 0.021, TIMBER, wood() * 0.88);
        }
        if (next && y1 < next.top - 0.03) for (const s of [1, -1]) {
          if ((k + 1) * LEVEL < b.top - 0.08) matte.bar(leg(b, s, y1), leg(next, s, y1), 0.014, 0.026, TIMBER, wood());
          if ((i + k) % 2) matte.bar(leg(b, s, y0), leg(next, s, y1), 0.009, 0.019, TIMBER, wood() * 0.86);
          else matte.bar(leg(next, s, y0), leg(b, s, y1), 0.009, 0.019, TIMBER, wood() * 0.86);
        }
      }
      if (i % 5 === 4) yield;
    }
    // bulbs along both edges
    const n = Math.round(long / 0.1);
    for (let i = 0; i <= n; i++) for (const s of [1, -1]) {
      const q = at(i / n);
      bulbs.push({ p: V(q.p.x, q.p.y - 0.035, z + s * 0.171), color: COLORS[id], size: 0.085, kind: id === "med" ? 0 : 1, a: i / n });
    }
    yield;
  }
}

/** Four legs, rings and crosses: a lattice mast. */
function mast(m, x, z, h, w, color, step = 0.17) {
  const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const at = (k, y) => V(x + (c[k % 4][0] * w) / 2, y, z + (c[k % 4][1] * w) / 2);
  for (let k = 0; k < 4; k++) m.bar(at(k, 0), at(k, h), 0.02, 0.02, color, 1);
  const n = Math.round(h / step);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    m.bar(at(k, (i / n) * h), at(k + 1, ((i + 1) / n) * h), 0.008, 0.008, color, 0.8);
    m.bar(at(k, ((i + 1) / n) * h), at(k + 1, ((i + 1) / n) * h), 0.009, 0.009, color, 0.9);
  }
}

const SIGNS = ["Last dose", "Masala chai", "Bhutta", "Nariyal pani", "Tickets", "Start"];
export const signPicture = () =>
  painted(640, 768, (c) => {
    const [ground, words] = [["#3A1420", "#7A2E12", "#0E4C46", "#1D5B36", "#8E1F2C", "#123A66"], ["#FFE08A", "#FFE7C2", "#FFE08A", "#EFFFE2", "#FFF1D6", "#E9FBFF"]];
    SIGNS.forEach((s, i) => {
      c.fillStyle = ground[i];
      c.fillRect(0, i * 128, 640, 128);
      c.strokeStyle = words[i];
      c.globalAlpha = 0.55;
      c.lineWidth = 5;
      c.strokeRect(12, i * 128 + 12, 616, 104);
      c.globalAlpha = 1;
      c.fillStyle = words[i];
      c.font = `600 ${s.length > 10 ? 74 : 82}px "Sora Variable", Sora, sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(s, 320, i * 128 + 68, 580);
    });
  });
/** Boards with a word from the picture above: [word, x, y, z, wide, turn]. */
function signGeometry(list) {
  const g = new THREE.BufferGeometry();
  const [p, n, uv] = [[], [], []];
  for (const [i, x, y, z, w, turn = 0] of list) {
    const h = w * 0.2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = (u, v) => [x + (u - 0.5) * w * c, y + (v - 0.5) * h, z - (u - 0.5) * w * s];
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      p.push(...at(u, v));
      n.push(s, 0, c);
      uv.push(u, 1 - (i + 1 - v) / SIGNS.length);
    }
  }
  for (const [k, a, d] of [["position", p, 3], ["normal", n, 3], ["uv", uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, d));
  return g;
}

function gate({ gloss, matte, glow, bulbs, signs }) {
  const gold = "#E9AE3A";
  for (const s of [1, -1]) {
    mast(gloss, GATE, s * 1.12, 1.62, 0.13, gold);
    matte.add("box", [GATE, 0.04, s * 1.12], [0.26, 0.09, 0.26], "#8D929B");
    gloss.add("fine", [GATE, 1.71, s * 1.12], 0.062, gold);
    gloss.add("drum", [GATE, 1.635, s * 1.12], [0.1, 0.03, 0.1], gold);
  }
  // the truss over both tracks
  const at = (k, z) => V(GATE + (k < 2 ? 0.055 : -0.055), k % 2 ? 1.6 : 1.44, z);
  for (let k = 0; k < 4; k++) gloss.bar(at(k, -1.06), at(k, 1.06), 0.016, 0.016, gold);
  for (let i = 0; i < 14; i++) {
    const [a, b] = [-1.06 + (i / 14) * 2.12, -1.06 + ((i + 1) / 14) * 2.12];
    for (const k of [0, 2]) {
      gloss.bar(at(k + (i % 2), a), at(k + ((i + 1) % 2), b), 0.008, 0.008, gold, 0.85);
      gloss.bar(at(k, b), at(k + 1, b), 0.008, 0.008, gold, 0.85);
    }
  }
  for (let i = 0; i <= 26; i++) for (const s of [1, -1]) bulbs.push({ p: V(GATE + s * 0.07, 1.43, -1.04 + (i / 26) * 2.08), color: "#FFE2A0", size: 0.1, kind: 3, a: i });
  // the board over the front leg
  const [w, h, y, z] = [0.96, 0.2, 1.94, 1.16];
  matte.add("box", [GATE, y, z - 0.03], [w + 0.07, h + 0.07, 0.045], "#24101A");
  for (const s of [1, -1]) gloss.bar(V(GATE + s * 0.05, 1.6, z - 0.04), V(GATE + s * 0.3, y - 0.08, z - 0.04), 0.016, 0.016, gold);
  signs.push([0, GATE, y, z - 0.004, w]);
  const round = [];
  for (let i = 0; i <= 18; i++) round.push([-0.5 + i / 18, 0.5]);
  for (let i = 1; i < 4; i++) round.push([0.5, 0.5 - i / 4]);
  for (let i = 0; i <= 18; i++) round.push([0.5 - i / 18, -0.5]);
  for (let i = 1; i < 4; i++) round.push([-0.5, -0.5 + i / 4]);
  round.forEach(([u, v], i) => bulbs.push({ p: V(GATE + u * (w + 0.05), y + v * (h + 0.05), z + 0.012), color: "#FFD978", size: 0.085, kind: 3, a: i * 2.1 }));
}

/** The boarding station at the top, on its tower. */
function* station({ matte, crowd, gloss, glow, bulbs, signs }) {
  const r = seeded(8);
  const wood = () => 0.76 + r() * 0.3;
  const [x0, x1, y] = [-5.24, -3.92, HIGH - 0.05];
  // the deck, plank by plank, open where the tracks run
  for (let i = 0; i < 32; i++) {
    const x = x0 + ((i + 0.5) / 32) * (x1 - x0);
    for (const [a, b] of [[-0.98, -0.86], [-0.31, 0.15], [0.69, 0.98]]) matte.bar(V(x, y, a), V(x, y, b), 0.037, 0.018, TIMBER, wood());
  }
  const xs = [x0 + 0.04, (x0 + x1) / 2, x1 - 0.04];
  const zs = [-0.95, 0.95];
  for (const z of zs) {
    matte.bar(V(x0, y - 0.04, z), V(x1, y - 0.04, z), 0.04, 0.06, TIMBER, 0.85);
    for (const x of xs) {
      matte.bar(V(x, 0, z), V(x, y - 0.03, z), 0.05, 0.05, TIMBER, wood());
      matte.add("box", [x, 0.03, z], [0.12, 0.08, 0.12], "#8D929B");
    }
    for (let k = 0; k < 6; k++) {
      const [a, b] = [0.06 + k * 0.47, 0.06 + (k + 1) * 0.47];
      matte.bar(V(xs[0], b, z), V(xs[2], b, z), 0.018, 0.034, TIMBER, wood());
      for (let j = 0; j < 2; j++) {
        matte.bar(V(xs[j], a, z), V(xs[j + 1], b, z), 0.01, 0.024, TIMBER, wood() * 0.85);
        matte.bar(V(xs[j + 1], a, z), V(xs[j], b, z), 0.01, 0.024, TIMBER, wood() * 0.85);
      }
    }
  }
  for (const x of [xs[0], xs[2]]) for (let k = 0; k < 6; k++) matte.bar(V(x, 0.53 + k * 0.47, -0.95), V(x, 0.53 + k * 0.47, 0.95), 0.018, 0.034, TIMBER, wood());
  yield;
  // stairs up the front, turning at every landing
  const flights = 7;
  for (let f = 0; f < flights; f++) {
    const [ya, yb] = [(f / flights) * y, ((f + 1) / flights) * y];
    const [xa, xb] = f % 2 ? [x1 - 0.16, x0 + 0.16] : [x0 + 0.16, x1 - 0.16];
    const z = 1.09;
    for (const s of [0.055, -0.055]) matte.bar(V(xa, ya, z + s), V(xb, yb, z + s), 0.012, 0.03, TIMBER, 0.8);
    for (let i = 1; i <= 9; i++) matte.add("box", [xa + ((xb - xa) * i) / 9.5, ya + ((yb - ya) * i) / 9.5 + 0.012, z], [0.05, 0.01, 0.11], TIMBER, { shade: wood() });
    matte.bar(V(xa, ya + 0.14, z + 0.06), V(xb, yb + 0.14, z + 0.06), 0.011, 0.011, "#EFE4CF", 1);
    for (let i = 0; i <= 4; i++) {
      const u = i / 4;
      matte.bar(V(xa + (xb - xa) * u, ya + (yb - ya) * u, z + 0.06), V(xa + (xb - xa) * u, ya + (yb - ya) * u + 0.14, z + 0.06), 0.008, 0.008, "#EFE4CF", 0.85);
    }
    matte.add("box", [xb + (f % 2 ? -0.07 : 0.07), yb - 0.01, z], [0.15, 0.016, 0.13], TIMBER, { shade: 0.95 });
  }
  yield;
  // railings, posts and a striped roof with a scalloped edge
  for (const z of zs) {
    for (const k of [0.07, 0.14]) matte.bar(V(x0, y + k, z), V(x1, y + k, z), 0.011, 0.011, "#EFE4CF", 1);
    for (let i = 0; i <= 8; i++) matte.bar(V(x0 + (i / 8) * (x1 - x0), y, z), V(x0 + (i / 8) * (x1 - x0), y + 0.14, z), 0.008, 0.008, "#EFE4CF", 0.9);
    for (const x of xs) gloss.pole(V(x, y, z * 0.985), V(x, y + 0.47, z * 0.985), 0.014, "#F2E3C4");
  }
  const [eave, ridge] = [y + 0.46, y + 0.76];
  const stripes = 18;
  for (let i = 0; i < stripes; i++) {
    const [a, b] = [x0 - 0.06 + (i / stripes) * (x1 - x0 + 0.12), x0 - 0.06 + ((i + 1) / stripes) * (x1 - x0 + 0.12)];
    const color = i % 2 ? "#F7ECD8" : "#D9473E";
    matte.quad(V(a, eave, 1.06), V(b, eave, 1.06), V(b, ridge, 0), V(a, ridge, 0), color);
    matte.quad(V(b, eave, -1.06), V(a, eave, -1.06), V(a, ridge, 0), V(b, ridge, 0), color);
    for (const s of [1, -1]) for (let j = 0; j < 5; j++) {
      const [u, w] = [a + ((b - a) * j) / 5, a + ((b - a) * (j + 1)) / 5];
      const drop = (q) => 0.03 + 0.045 * Math.sin((q / 5) * Math.PI);
      const f = [V(u, eave - drop(j), s * 1.062), V(w, eave - drop(j + 1), s * 1.062), V(w, eave, s * 1.062), V(u, eave, s * 1.062)];
      matte.quad(...(s > 0 ? f : f.reverse()), color, 0.92);
    }
    bulbs.push({ p: V((a + b) / 2, eave - 0.07, 1.075), color: "#FFDFA0", size: 0.1, kind: 2, a: i });
  }
  for (const x of [x0 - 0.06, x1 + 0.06]) {
    const f = [V(x, eave, 1.06), V(x, ridge, 0), V(x, eave, -1.06)];
    matte.tri(...(x < -4.5 ? f : f.reverse()), "#F0DFC2", 0.8);
  }
  matte.bar(V(x0 - 0.07, ridge, 0), V(x1 + 0.07, ridge, 0), 0.03, 0.03, "#B8372F");
  signs.push([5, (x0 + x1) / 2, eave + 0.13, 1.09, 0.6]);
  matte.add("box", [(x0 + x1) / 2, eave + 0.13, 1.076], [0.64, 0.155, 0.022], "#0B2440");
  for (const x of [-5.0, -4.58, -4.16]) glow.add("ball", [x, y + 0.4, 0.42], [0.022, 0.03, 0.022], "#FFE7B4");
  for (const [x, color] of [[x0 + 0.02, "#F2B441"], [x1 - 0.02, "#3FE0D0"]]) flag(matte, gloss, x, ridge, 0, color);
  person(crowd, r, [-4.75, y + 0.01, 0.8], 1.4, "one");
  person(crowd, r, [-4.42, y + 0.01, 0.82], 0.3);
  person(crowd, r, [-4.12, y + 0.01, 0.8], -0.4, "one");
  person(crowd, r, [-4.55, y + 0.01, -0.08], 0.2);
  yield;
}

function flag(matte, gloss, x, y, z, color) {
  gloss.pole(V(x, y, z), V(x, y + 0.3, z), 0.006, "#E9EEF5");
  const at = (i) => [x + 0.006 + i * 0.032, 0.018 * Math.sin(i * 1.3)];
  for (let i = 0; i < 6; i++) {
    const [[a, p], [b, q]] = [at(i), at(i + 1)];
    const [ha, hb] = [0.055 * (1 - i / 6), 0.055 * (1 - (i + 1) / 6)];
    matte.quad(V(a, y + 0.24 - ha, z + p), V(b, y + 0.24 - hb, z + q), V(b, y + 0.24 + hb, z + q), V(a, y + 0.24 + ha, z + p), color, 0.85 + 0.2 * (i % 2));
  }
}

/** Where each ride ends: a deck, a buffer and someone waving. */
function finish({ matte, crowd, gloss, glow, bulbs }) {
  const r = seeded(77);
  for (const [id, z] of LINES) {
    const y = yAt(id, END) - 0.03;
    for (let i = 0; i < 11; i++) matte.bar(V(3.88 + i * 0.044, y - 0.02, z + 0.19), V(3.88 + i * 0.044, y - 0.02, z + 0.46), 0.038, 0.016, TIMBER, 0.8 + r() * 0.25);
    for (const x of [3.9, 4.3]) {
      matte.bar(V(x, 0, z + 0.43), V(x, y + 0.13, z + 0.43), 0.028, 0.028, TIMBER, 0.9);
      for (let k = 0.37; k < y - 0.1; k += 0.37) matte.bar(V(x, k, z + 0.43), V(x, k, z + 0.19), 0.012, 0.022, TIMBER, 0.85);
    }
    for (let k = 0; k * 0.37 < y - 0.3; k++) matte.bar(V(k % 2 ? 3.9 : 4.3, k * 0.37, z + 0.43), V(k % 2 ? 4.3 : 3.9, (k + 1) * 0.37, z + 0.43), 0.01, 0.022, TIMBER, 0.8);
    for (const k of [0.07, 0.13]) matte.bar(V(3.88, y + k, z + 0.44), V(4.34, y + k, z + 0.44), 0.01, 0.01, "#EFE4CF");
    // the buffer, striped, with a red lamp
    for (let i = 0; i < 6; i++) matte.add("box", [4.33, y + 0.09, z - 0.1 + i * 0.04], [0.035, 0.07, 0.04], i % 2 ? "#F4EFE4" : "#D9473E");
    for (const s of [1, -1]) gloss.bar(V(4.33, y + 0.05, z + s * GAUGE), V(4.24, y - 0.02, z + s * GAUGE), 0.02, 0.02, "#6F7B8C");
    glow.add("ball", [4.33, y + 0.15, z], 0.02, "#FF5B4A");
    bulbs.push({ p: V(4.33, y + 0.15, z), color: "#FF3A2A", size: 0.26, kind: 2 });
    person(crowd, r, [4.12, y - 0.01, z + 0.33], -1.2, id === "both" ? "up" : "down");
  }
}

/* ─── the fair ─────────────────────────────────────────────────────────── */
function lampPost(m, x, z) {
  const { gloss, glow, bulbs } = m;
  const steel = "#23465C";
  gloss.add("drum", [x, 0.02, z], [0.03, 0.05, 0.03], steel);
  gloss.pole(V(x, 0, z), V(x, POST - 0.03, z), 0.0085, steel);
  gloss.add("drum", [x, POST - 0.035, z], [0.018, 0.012, 0.018], "#D9B25C");
  glow.add("ball", [x, POST, z], [0.026, 0.032, 0.026], "#FFE2AC");
  gloss.add("cone", [x, POST + 0.043, z], [0.034, 0.028, 0.034], steel);
  bulbs.push({ p: V(x, POST, z), color: "#FFB860", size: 0.46, kind: 2, a: x });
}

/** A string of bulbs and flags hanging between two places. */
function festoon({ matte, bulbs }, a, b, sag, seed) {
  const n = Math.max(6, Math.round(a.distanceTo(b) / 0.1));
  const at = (i) => a.clone().lerp(b, i / n).add(V(0, -sag * 4 * (i / n) * (1 - i / n), 0));
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i), at(i + 1)];
    matte.bar(p, q, 0.004, 0.004, "#26364A");
    if (i) bulbs.push({ p: p.clone().add(V(0, -0.014, 0)), color: ["#FFD27A", "#FF8F70", "#7FE6DA", "#FFD27A"][i % 4], size: 0.105, kind: 2, a: i + seed });
    if (i % 2) matte.tri(p.clone().lerp(q, 0.1), p.clone().lerp(q, 0.5).add(V(0, -0.06, 0)), p.clone().lerp(q, 0.9), CLOTH[(i + seed) % 7], 0.95);
  }
}

function stall(m, x, z, face, sign, colors, goods, seed) {
  const { matte, crowd, gloss, glow, bulbs, signs } = m;
  const r = seeded(seed);
  const base = frame(x, 0, z, face);
  const on = (list, f) => {
    for (const k of list) k.base = base;
    f();
    for (const k of list) k.base = null;
  };
  on([matte, gloss, glow], () => {
    for (const sx of [1, -1]) for (const sz of [1, -1]) matte.add("box", [sx * 1.35, 1.2, sz * 0.8], [0.09, 2.4, 0.09], "#EADCC2");
    // the counter, boarded, and a warm back wall with shelves
    for (let i = 0; i < 12; i++) matte.add("box", [-1.29 + i * 0.235, 0.52, 0.82], [0.22, 1.02, 0.05], i % 2 ? colors[0] : colors[1], { shade: 0.9 + r() * 0.15 });
    matte.add("box", [0, 1.07, 0.76], [2.95, 0.07, 0.5], "#B98A58");
    glow.add("box", [0, 1.45, -0.8], [2.66, 1.5, 0.03], "#D98B3E", { tone: (y) => 0.42 + 0.5 * y });
    for (const s of [1, -1]) matte.add("box", [s * 1.36, 0.95, 0], [0.04, 1.9, 1.55], colors[0], { shade: 0.7 });
    for (const y of [1.25, 1.62]) {
      matte.add("box", [0, y, -0.68], [2.6, 0.04, 0.24], "#7E5836");
      for (let i = 0; i < 11; i++) matte.add("drum", [-1.2 + i * 0.24, y + 0.12, -0.68], [0.07, 0.17 + r() * 0.06, 0.07], mark(matte, CLOTH, r), { shade: 1.1 });
    }
    goods(matte, gloss, r);
    // the awning: stripes, and a scalloped edge
    for (let i = 0; i < 10; i++) {
      const [a, b] = [-1.55 + i * 0.31, -1.55 + (i + 1) * 0.31];
      const color = i % 2 ? "#F7ECD8" : colors[0];
      const at = (px, y, pz) => V(px, y, pz).applyMatrix4(base);
      const flat = matte.base;
      matte.base = null;
      matte.quad(at(a, 2.25, 1.35), at(b, 2.25, 1.35), at(b, 2.75, -0.9), at(a, 2.75, -0.9), color);
      matte.quad(at(a, 2.05, 1.37), at((a + b) / 2, 1.98, 1.37), at(b, 2.05, 1.37), at(b, 2.26, 1.36), color, 0.9);
      matte.tri(at(a, 2.05, 1.37), at(b, 2.26, 1.36), at(a, 2.26, 1.36), color, 0.9);
      matte.base = flat;
    }
  });
  const here = (px, y, pz) => V(px, y, pz).applyMatrix4(base);
  for (const px of [-0.8, 0, 0.8]) bulbs.push({ p: here(px, 1.95, 0.5), color: "#FFC36E", size: 0.2, kind: 2, a: px + seed });
  const c = here(0, 2.62, 1.32);
  signs.push([sign, c.x, c.y + 0.02, c.z + 0.004, 0.36, face]);
  matte.add("box", [c.x - Math.sin(face) * 0.006, c.y + 0.02, c.z - Math.cos(face) * 0.006], [0.385, 0.09, 0.016], "#2A1712", { turn: [0, face, 0] });
  const v = here(0.35, 0, 0.1);
  person(crowd, r, [v.x, 0, v.z], face);
  return here(0, 1.9, 0.9);
}
const GOODS = {
  chai: (m, g, r) => {
    g.add("drum", [-0.7, 1.25, 0.72], [0.2, 0.28, 0.2], "#D8DEE6");
    g.add("cone", [-0.7, 1.46, 0.72], [0.17, 0.14, 0.17], "#D8DEE6");
    for (let i = 0; i < 9; i++) m.add("drum", [-0.2 + (i % 5) * 0.17, 1.16, 0.66 + Math.floor(i / 5) * 0.16], [0.05, 0.11, 0.05], "#C4683A", { shade: 0.9 + r() * 0.2 });
  },
  corn: (m, g, r) => {
    m.add("box", [-0.45, 1.16, 0.74], [0.95, 0.12, 0.4], "#2A2A30");
    for (let i = 0; i < 9; i++) m.add(limb, [-0.85 + i * 0.1, 1.27, 0.74], [0.036, 0.3, 0.036], "#F5BE3A", { turn: [1.45, 0, r() * 0.3], shade: 0.9 + r() * 0.25 });
    for (let i = 0; i < 8; i++) m.add(limb, [0.45 + (i % 4) * 0.13, 1.18 + Math.floor(i / 4) * 0.09, 0.72], [0.045, 0.34, 0.045], "#7FA845", { turn: [1.5, 0, r()] });
  },
  coconut: (m, g, r) => {
    for (let i = 0; i < 22; i++) m.add(egg, [-1.1 + (i % 9) * 0.27 + (i > 8 ? 0.13 : 0), 1.2 + Math.floor(i / 9) * 0.18, 0.7 + (i % 2) * 0.06], [0.12, 0.14, 0.12], i % 4 ? "#6FA544" : "#94BD58", { turn: [r(), r(), 0], shade: 0.85 + r() * 0.3 });
  },
  tickets: (m, g) => {
    for (const s of [-0.75, 0.75]) m.add("box", [s, 1.55, 0.78], [0.05, 0.95, 0.05], "#EADCC2");
    g.add("drum", [0, 1.15, 0.72], [0.09, 0.06, 0.09], "#F2B441");
  },
};

/** A horse in mid-gallop, in metres, looking along x. */
function horse(matte, gloss, base, coat, saddle) {
  matte.base = gloss.base = base;
  matte.add(egg, [0, 0, 0], [0.5, 0.25, 0.2], coat);
  matte.add(limb, [0.5, 0.28, 0], [0.12, 0.56, 0.13], coat, { turn: [0, 0, -0.62] });
  matte.add(egg, [0.78, 0.5, 0], [0.22, 0.1, 0.09], coat, { turn: [0, 0, -0.55] });
  matte.add("box", [0.42, 0.42, 0], [0.09, 0.5, 0.045], "#3A2418", { turn: [0, 0, -0.62] });
  matte.add(limb, [-0.58, -0.05, 0], [0.055, 0.5, 0.055], "#3A2418", { turn: [0, 0, 0.75] });
  for (const [x, a] of [[0.36, 0.85], [0.3, 0.35], [-0.34, -0.75], [-0.3, -0.3]]) for (const s of [a === 0.85 || a === -0.3 ? 1 : -1]) matte.add(limb, [x + Math.sin(a) * 0.24, -0.4, s * 0.1], [0.05, 0.56, 0.05], coat, { turn: [0, 0, a], shade: 0.9 });
  gloss.add("box", [-0.03, 0.21, 0], [0.36, 0.08, 0.3], saddle);
  gloss.add("box", [-0.03, 0.06, 0], [0.12, 0.3, 0.43], "#F2B441");
  matte.base = gloss.base = null;
}

function* carousel() {
  const [matte, gloss] = [new Mesher({ uv: "grain" }), new Mesher()];
  const bulbs = [];
  const R = 0.66;
  gloss.add("drum", [0, 0.045, 0], [R, 0.05, R], "#8E1F2C");
  matte.add("drum", [0, 0.074, 0], [R * 0.97, 0.012, R * 0.97], "#C9A06A");
  gloss.add("drum", [0, 0.36, 0], [0.17, 0.6, 0.17], "#F3E2BE");
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    gloss.add("box", [Math.cos(a) * 0.17, 0.36, Math.sin(a) * 0.17], [0.012, 0.42, 0.075], i % 2 ? "#BFE8F2" : "#E9AE3A", { turn: [0, -a, 0] });
  }
  const n = 24;
  const top = V(0, 0.98, 0);
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    const at = (q, r, y) => V(Math.cos(q) * r, y, Math.sin(q) * r);
    const color = i % 2 ? "#F7ECD8" : "#D9473E";
    matte.quad(at(b, R * 1.04, 0.72), at(a, R * 1.04, 0.72), at(a, R * 0.45, 0.84), at(b, R * 0.45, 0.84), color);
    matte.tri(at(b, R * 0.45, 0.84), at(a, R * 0.45, 0.84), top, color);
    const mid = (a + b) / 2;
    gloss.quad(at(b, R * 1.05, 0.65), at(a, R * 1.05, 0.65), at(a, R * 1.05, 0.735), at(b, R * 1.05, 0.735), i % 2 ? "#E9AE3A" : "#1C6E7D");
    matte.tri(at(b, R * 1.055, 0.65), at(mid, R * 1.055, 0.605), at(a, R * 1.055, 0.65), color);
    bulbs.push({ p: at(a, R * 1.07, 0.735), color: "#FFE2A0", size: 0.1, kind: 3, a: i * 2.1 });
    bulbs.push({ p: at(mid, R * 1.06, 0.645), color: "#FFC36E", size: 0.085, kind: 2, a: i });
  }
  gloss.add("fine", [0, 1.0, 0], 0.034, "#F2B441");
  flag(matte, gloss, 0, 1.0, 0, "#F2B441");
  yield;
  const coats = ["#F4EFE4", "#C98F5B", "#EFE2CC", "#7A5138", "#FFFFFF"];
  for (let i = 0; i < 15; i++) {
    const outer = i < 9;
    const a = outer ? (i / 9) * TAU : ((i - 9) / 6) * TAU + 0.3;
    const r = outer ? R * 0.84 : R * 0.53;
    const y = 0.27 + 0.055 * Math.sin(i * 2.4);
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    gloss.pole(V(x, 0.07, z), V(x, 0.72, z), 0.006, "#F2C95C");
    horse(matte, gloss, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -a - Math.PI / 2), V(0.15, 0.15, 0.15)), coats[i % 5], ["#D9473E", "#2FA7A0", "#4C6FD1"][i % 3]);
  }
  yield;
  // lit from inside its own roof
  const lamps = [0, 1, 2, 3].map((i) => ({ p: [Math.cos(i * 1.57) * 0.42, 0.62, Math.sin(i * 1.57) * 0.42], color: "#FFC98A", power: 1.7, reach: 0.95 }));
  lamps.push({ p: [0, 1.5, 0], color: "#FFB65C", power: 0.6, reach: 1.4 });
  return { matte: matte.done(lamps), gloss: gloss.done(lamps), bulbs: bulbField(bulbs) };
}

/* ─── the giant wheel ──────────────────────────────────────────────────── */
function* giantWheel() {
  const m = new Mesher();
  const bulbs = [];
  const { r: R, cabins } = WHEEL;
  const at = (a, r, z) => V(Math.cos(a) * r, Math.sin(a) * r, z);
  const steel = "#C9D8E6";
  const N = 64;
  for (const z of [0.1, -0.1]) for (let i = 0; i < N; i++) {
    const [a, b] = [(i / N) * TAU, ((i + 1) / N) * TAU];
    m.bar(at(a, R, z), at(b, R, z), 0.02, 0.02, steel);
    m.bar(at(a, R * 0.92, z), at(b, R * 0.92, z), 0.012, 0.012, steel, 0.85);
    m.bar(at(a, i % 2 ? R : R * 0.92, z), at(b, i % 2 ? R * 0.92 : R, z), 0.007, 0.007, steel, 0.8);
    if (i % 2 === 0) m.bar(at(a, R * 0.5, z), at((i + 2) / N * TAU, R * 0.5, z), 0.008, 0.008, steel, 0.8);
  }
  yield;
  for (let i = 0; i < cabins; i++) {
    const a = (i / cabins) * TAU;
    m.bar(at(a, R, 0.13), at(a, R, -0.13), 0.018, 0.018, steel);
    m.bar(at(a, R * 0.92, 0.1), at(a, R * 0.92, -0.1), 0.01, 0.01, steel, 0.8);
    for (const s of [1, -1]) {
      m.bar(at(a, 0.07, s * 0.17), at(a, R * 0.92, s * 0.1), 0.011, 0.011, steel, 0.9);
      m.bar(at(a, 0.07, s * 0.17), at(a + TAU / cabins / 2, R * 0.92, s * -0.1), 0.0045, 0.0045, steel, 0.8);
    }
    for (let j = 1; j <= 11; j++) bulbs.push({ p: at(a, 0.16 + j * 0.112, 0.135 - j * 0.002), color: ["#7FE6DA", "#FFD27A", "#FF8F70", "#FFD27A"][i % 4], size: 0.095, kind: 5, a: j / 11 });
  }
  for (let i = 0; i < 80; i++) bulbs.push({ p: at((i / 80) * TAU, R, 0.125), color: i % 2 ? "#FFE2A0" : "#8CE9FF", size: 0.1, kind: 3, a: i * 0.7 });
  m.add("drum", [0, 0, 0], [0.085, 0.42, 0.085], "#E9AE3A", { turn: [Math.PI / 2, 0, 0] });
  m.add("drum", [0, 0, 0.215], [0.16, 0.02, 0.16], "#D9473E", { turn: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 12; i++) bulbs.push({ p: at((i / 12) * TAU, 0.13, 0.235), color: "#FFE2A0", size: 0.09, kind: 3, a: i * 2.1 });
  const lamps = [{ p: [0, 0, 0.9], color: "#9FD8FF", power: 0.75, reach: 2.6 }, { p: [0, 0, 0.35], color: "#FFD27A", power: 0.9, reach: 0.9 }];
  // one cabin: a tub with a bench, four posts and a roof
  const c = new Mesher();
  c.add("drum", [0, -0.17, 0], [0.085, 0.075, 0.085], "#FFFFFF");
  c.add("dome", [0, -0.205, 0], [0.085, -0.035, 0.085], "#C9C9C9");
  c.add("drum", [0, -0.13, 0], [0.09, 0.012, 0.09], "#F2F2F2");
  c.add("cone", [0, -0.015, 0], [0.105, 0.05, 0.105], "#FFFFFF");
  for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) c.bar(V(x * 0.055, -0.14, z * 0.055), V(x * 0.055, -0.035, z * 0.055), 0.007, 0.007, "#E8E8E8");
  c.bar(V(0, 0.01, -0.02), V(0, 0.012, 0.02), 0.03, 0.03, "#BBBBBB");
  for (const x of [0.03, -0.03]) {
    c.add(egg, [x, -0.085, 0.01], [0.013, 0.016, 0.014], "#8C5A3C");
    c.add(body, [x, -0.122, 0.01], [0.018, 0.011, 0.014], "#E8D8C0");
  }
  yield;
  return { wheel: m.done(lamps), bulbs: bulbField(bulbs), cabin: c.done([{ p: [0, -0.05, 0.25], color: "#FFD9A0", power: 0.85, reach: 0.6 }]) };
}

/* ─── the ground ───────────────────────────────────────────────────────── */
const SIZE = [23, 12.4];
const MID = -1.7;
const PATHS = [[-9, 1.86, 9, 1.86, 0.62], [-9, -1.62, 9, -1.62, 0.5], [-5.35, 1.86, -5.35, -1.62, 0.44], [4.8, 1.86, 4.8, -1.62, 0.44], [-1.75, -1.6, -1.75, -3.3, 0.5], [2.6, -1.6, 2.6, -2.4, 0.6], [-6.4, -4.4, -1.7, -1.7, 0.36]];
export const groundPicture = () =>
  painted(2048, 1104, (c, w, h) => {
    const r = seeded(3);
    const [sx, sz] = [w / SIZE[0], h / SIZE[1]];
    const at = (x, z) => [(x + SIZE[0] / 2) * sx, (z - MID + SIZE[1] / 2) * sz];
    const speckle = (size, base, tones, count, long) => {
      const t = document.createElement("canvas");
      t.width = t.height = size;
      const g = t.getContext("2d");
      g.fillStyle = base;
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < count; i++) {
        g.fillStyle = tones[i % tones.length];
        g.globalAlpha = 0.25 + r() * 0.5;
        g.fillRect(r() * size, r() * size, 1 + r() * 1.6, 1 + r() * long);
      }
      return c.createPattern(t, "repeat");
    };
    c.fillStyle = speckle(256, "#33543A", ["#22402C", "#4C7A4B", "#2A4A33", "#5F8D52"], 7000, 4);
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { // darker and lighter patches of grass
      const [x, y, k] = [r() * w, r() * h, 40 + r() * 130];
      const g = c.createRadialGradient(x, y, 0, x, y, k);
      g.addColorStop(0, r() > 0.5 ? "rgba(12, 30, 22, .34)" : "rgba(120, 150, 90, .13)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      c.fillStyle = g;
      c.fillRect(x - k, y - k, k * 2, k * 2);
    }
    const earth = speckle(256, "#A08E77", ["#7F6F5C", "#B9A78E", "#8E7D68", "#C8B89F"], 5200, 1.6);
    const gravel = speckle(256, "#75716C", ["#5B5753", "#8E8982", "#68635E", "#A19B92"], 8000, 1.6);
    const strip = (paint, extra, alpha) => {
      c.strokeStyle = paint;
      c.globalAlpha = alpha;
      c.lineCap = "round";
      for (const [x0, z0, x1, z1, wide] of PATHS) {
        c.lineWidth = wide * sx + extra;
        c.beginPath();
        c.moveTo(...at(x0, z0));
        c.lineTo(...at(x1, z1));
        c.stroke();
      }
      c.globalAlpha = 1;
    };
    strip("#1F3324", 12, 0.55);
    strip(earth, 0, 1);
    // gravel under the timbers, inside a kerb
    const [gx, gz] = at(-5, -1.1);
    c.fillStyle = "#C9C2B4";
    c.beginPath();
    c.roundRect(gx - 5, gz - 5, 9.5 * sx + 10, 2.2 * sz + 10, 22);
    c.fill();
    c.fillStyle = gravel;
    c.beginPath();
    c.roundRect(gx, gz, 9.5 * sx, 2.2 * sz, 18);
    c.fill();
    for (const [x, z, k] of [[CAROUSEL[0], CAROUSEL[2], 0.95], [WHEEL.at[0], WHEEL.at[2], 1.25]]) {
      c.fillStyle = earth;
      c.beginPath();
      c.ellipse(...at(x, z), k * sx, k * sz * 0.8, 0, 0, 7);
      c.fill();
    }
    // it's darker where things stand
    const under = (x, z, rx, rz, a) => {
      c.save();
      c.translate(...at(x, z));
      c.scale(rx * sx, rz * sz);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(14, 14, 20, ${a})`), g.addColorStop(0.55, `rgba(14, 14, 20, ${a * 0.6})`), g.addColorStop(1, "rgba(14, 14, 20, 0)");
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    for (let x = -5; x < 4.4; x += 0.5) for (const z of [-0.5, 0.5]) under(x, z, 0.55, 0.55, 0.42);
    for (const [x, z] of [[-3.15, 1.42], [2.9, 1.42], [3.62, 1.4], [0.45, -1.98]]) under(x, z, 0.42, 0.3, 0.75);
    for (const [x, z] of LAMPS) under(x, z, 0.09, 0.08, 0.6);
    under(CAROUSEL[0], CAROUSEL[2], 0.85, 0.75, 0.6);
    for (const [x, z] of [[-5.9, -1.9], [-4.6, -2.7], [-3.7, -3.2], [-0.5, -3.3], [0.95, -3.1], [4.5, -3], [5.3, -2.2], [5.9, -0.8], [5.6, 0.6], [-5.9, 0.9], [-4.95, -2], [1.55, -3.4], [4.9, -1.95], [5.2, 1.75]]) under(x, z, 0.5, 0.42, 0.6);
  });
/** Grit and short grass: a small grey picture, repeated over the ground so it stays sharp up close. */
export const finePicture = () => {
  const t = painted(256, 256, (c, w, h) => {
    const r = seeded(9);
    const d = c.createImageData(w, h);
    const v = new Float32Array(w * h);
    for (const [step, k] of [[16, 0.2], [5, 0.26], [2, 0.3], [1, 0.24]]) {
      const n = Math.ceil(w / step);
      const list = Float32Array.from({ length: n * n }, () => r());
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v[y * w + x] += k * list[Math.floor(y / step) * n + Math.floor(x / step)];
    }
    for (let i = 0; i < v.length; i++) {
      const g = 128 + (v[i] - 0.5) * 420;
      d.data.set([g, g, g, 255], i * 4);
    }
    c.putImageData(d, 0, 0);
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Clouds with the moon behind them, and the glow of the town over the hills. Clear at its edges. */
export const SKY = [34, 13];
export const skyPicture = ([mx, my]) =>
  painted(1024, 392, (c, w, h) => {
    const r = seeded(44);
    const [mU, mV] = [0.5 + mx / SKY[0], 1 - my / SKY[1]];
    const glow = (u, v, rx, ry, color, a) => {
      c.save();
      c.translate(u * w, v * h);
      c.scale(rx * w, ry * h);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${color}, ${a})`), g.addColorStop(0.5, `rgba(${color}, ${a * 0.36})`), g.addColorStop(1, `rgba(${color}, 0)`);
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    glow(0.5, 0.98, 0.44, 0.62, "46, 128, 158", 0.62);
    glow(0.36, 0.96, 0.2, 0.3, "255, 168, 92", 0.4);
    glow(0.66, 0.98, 0.22, 0.26, "255, 148, 96", 0.34);
    glow(mU, mV, 0.2, 0.4, "150, 190, 235", 0.36);
    // clouds: noise on five scales, drawn out sideways
    const [cw, ch] = [400, 153];
    const n = new Float32Array(cw * ch);
    for (let o = 0, k = 0.5, size = 9; o < 5; o++, k *= 0.55, size *= 2) {
      const [gw, gh] = [size + 2, Math.ceil(size * 1.1) + 2];
      const list = Float32Array.from({ length: gw * gh }, () => r());
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const [fx, fy] = [(x / cw) * size, (y / ch) * size * 1.1];
        const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
        const [tx, ty] = [smooth(fx - ix, 0, 1), smooth(fy - iy, 0, 1)];
        const at = (i, j) => list[(iy + j) * gw + ix + i];
        n[y * cw + x] += k * ((at(0, 0) * (1 - tx) + at(1, 0) * tx) * (1 - ty) + (at(0, 1) * (1 - tx) + at(1, 1) * tx) * ty);
      }
    }
    const small = document.createElement("canvas");
    [small.width, small.height] = [cw, ch];
    const g = small.getContext("2d");
    const d = g.createImageData(cw, ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = y * cw + x;
      const [u, v] = [x / cw, y / ch];
      const thick = smooth(n[i], 0.5, 0.82);
      const near = Math.max(0, 1 - Math.hypot((u - mU) * 2.6, v - mV) * 1.7);
      const low = smooth(v, 0.55, 1);
      const edge = smooth(u, 0.03, 0.3) * (1 - smooth(u, 0.7, 0.97)) * smooth(v, 0.02, 0.4);
      // thin cloud catches the moon, thick cloud stays dark in the middle
      const bright = 0.32 + near * 0.95 * (1 - thick * 0.45);
      d.data.set([70 * bright + 90 * near + 60 * low, 104 * bright + 100 * near + 26 * low, 150 * bright + 96 * near, 255 * thick * edge * (0.34 + near * 0.4) + (r() - 0.5) * 5], i * 4);
    }
    g.putImageData(d, 0, 0);
    c.imageSmoothingQuality = "high";
    c.drawImage(small, 0, 0, w, h);
    // it all fades into the page
    c.globalCompositeOperation = "destination-in";
    const f = c.createLinearGradient(0, 0, w, 0);
    f.addColorStop(0, "rgba(0,0,0,0)"), f.addColorStop(0.24, "#000"), f.addColorStop(0.76, "#000"), f.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = f;
    c.fillRect(0, 0, w, h);
  });
function groundGeometry() {
  const g = new THREE.PlaneGeometry(...SIZE, 150, 84).rotateX(-Math.PI / 2).translate(0, 0, MID).toNonIndexed();
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    col.set([1, 1, 1, (1 - smooth(Math.abs(x), 7.6, 11)) * smooth(z, -7.7, -5.4) * (1 - smooth(z, 3.4, 4.4))], i * 4);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 4));
  return g;
}

/* ─── all of it ────────────────────────────────────────────────────────── */
export function* fairground() {
  const m = { matte: new Mesher({ uv: "grain" }), gloss: new Mesher(), glow: new Mesher(), crowd: new Mesher({ wave: true }), leaf: new Mesher({ wave: true, uv: true }), bulbs: [], signs: [] };
  const { matte, crowd, leaf, gloss, glow, bulbs, signs } = m;
  const r = seeded(21);
  yield* coaster(m);
  gate(m);
  yield* station(m);
  finish(m);
  yield;
  for (const [x, z] of LAMPS) lampPost(m, x, z);
  const lit = [];
  lit.push(stall(m, -3.15, 1.42, 0.24, 4, ["#C93A3A", "#F7ECD8"], GOODS.tickets, 2));
  lit.push(stall(m, 2.9, 1.42, -0.1, 1, ["#B8562B", "#F3DDB6"], GOODS.chai, 4));
  lit.push(stall(m, 3.62, 1.4, -0.22, 2, ["#1F7A70", "#F7E6BE"], GOODS.corn, 6));
  lit.push(stall(m, 0.45, -1.98, 0.05, 3, ["#2F7D46", "#EFF5DE"], GOODS.coconut, 9));
  yield;
  // strings of lights over the back lane and the stalls
  const hook = (i) => V(LAMPS[i][0], POST - 0.02, LAMPS[i][1]);
  festoon(m, hook(5), hook(6), 0.13, 1);
  festoon(m, hook(6), hook(7), 0.1, 4);
  festoon(m, hook(7), hook(8), 0.14, 2);
  festoon(m, hook(3), hook(4), 0.09, 5);
  festoon(m, hook(9), V(-3.55, 0.5, 1.5), 0.08, 3);
  yield;
  // a fence round the ride, with a gap for the queue
  const run = (x0, z0, x1, z1) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.2);
    for (let i = 0; i <= n; i++) {
      const p = V(x0 + ((x1 - x0) * i) / n, 0, z0 + ((z1 - z0) * i) / n);
      gloss.bar(p, p.clone().setY(0.155), 0.009, 0.009, "#DCE6EE", 0.85);
      gloss.add("ball", [p.x, 0.162, p.z], 0.009, "#E9AE3A");
    }
    for (const y of [0.05, 0.1, 0.145]) gloss.bar(V(x0, y, z0), V(x1, y, z1), 0.007, 0.007, "#DCE6EE", 0.8);
  };
  run(-2.62, 1.2, GATE - 0.2, 1.2);
  run(GATE + 0.2, 1.2, 4.6, 1.2);
  run(-3.6, -1.2, 4.6, -1.2);
  run(4.6, -1.2, 4.6, 1.2);
  // the people: along the fence watching, and walking the lanes
  const people = [
    ...[-2.35, -2.17, -1.55, -1.38, -0.5, -0.33, -0.14, 0.92, 1.12, 1.6, 1.78, 2.2].map((x, i) => [x, 1.31 + (i % 3) * 0.05, Math.PI + 0.5 * Math.sin(i * 2), ["down", "one", "up", "down"][i % 4]]),
    ...[[-3.0, 1.95, 3.0], [-2.85, 1.98, 3.3], [-3.35, 1.92, 2.8], [2.85, 1.86, 3.1], [3.05, 1.9, 2.7], [3.6, 1.86, 3.3], [-0.75, 1.95, 1.4], [-1.9, 2.0, -1.5], [0.35, 2.02, 1.6], [0.52, 1.98, 1.5], [1.4, 2.04, -1.6]].map((p) => [...p, "down"]),
    ...Array.from({ length: 26 }, (_, i) => [-4.9 + i * 0.37 + r() * 0.2, -1.42 - r() * 0.42, r() * TAU, r() > 0.86 ? "one" : "down"]),
    ...Array.from({ length: 12 }, (_, i) => [CAROUSEL[0] + Math.cos(i * 0.52 - 0.1) * 0.95, CAROUSEL[2] + 0.25 + Math.abs(Math.sin(i * 0.52)) * 0.72, Math.PI + r(), "down"]),
  ];
  for (const [i, [x, z, face, arms]] of people.entries()) {
    person(crowd, r, [x, 0, z], face, arms);
    if (i % 12 === 11) yield;
  }
  // balloons over the stalls
  for (const [bx, bz] of [[-2.7, 1.62], [2.36, 1.5]]) for (let i = 0; i < 8; i++) {
    const p = V(bx + Math.cos(i * 2.4) * 0.035 * Math.sqrt(i), 0.5 + (i % 3) * 0.045 + i * 0.006, bz + Math.sin(i * 2.4) * 0.03 * Math.sqrt(i));
    gloss.add("ball", p.toArray(), [0.031, 0.037, 0.031], ["#FF6E5C", "#F2B441", "#3FE0D0", "#D9487D", "#4C6FD1"][i % 5], { shade: 1.1 });
    matte.bar(V(bx, 0.17, bz), p, 0.0018, 0.0018, "#D8DEE6");
  }
  yield;
  // the wheel's two trestles, and its loading deck
  const [wx, wy, wz] = WHEEL.at;
  for (const s of [1, -1]) {
    for (const k of [1, -1]) {
      const [a, b] = [V(wx + k * 0.03, wy, wz + s * 0.24), V(wx + k * 0.86, 0, wz + s * 0.42)];
      gloss.bar(a, b, 0.05, 0.05, "#3E6E8E");
      gloss.bar(a, V(wx + k * 0.6, 0, wz + s * 0.42), 0.028, 0.028, "#3E6E8E", 0.9);
      for (let i = 1; i < 8; i++) gloss.bar(a.clone().lerp(b, i / 8), a.clone().lerp(V(wx + k * 0.6, 0, wz + s * 0.42), (i + 0.5) / 8), 0.012, 0.012, "#3E6E8E", 0.85);
    }
    for (const u of [0.45, 0.75]) gloss.bar(V(wx - 0.86 * u, wy * (1 - u), wz + s * (0.24 + 0.18 * u)), V(wx + 0.86 * u, wy * (1 - u), wz + s * (0.24 + 0.18 * u)), 0.022, 0.022, "#3E6E8E", 0.9);
  }
  matte.add("box", [wx, 0.05, wz + 0.45], [0.95, 0.08, 0.36], "#B99B72");
  // trees: tall ones behind, a few in front of the lanes
  for (const [x, z, h] of [[-5.9, -1.9, 1.35], [-6.5, -0.6, 1.2], [-4.6, -2.7, 1.5], [-3.7, -3.2, 1.25], [-3.1, -3.9, 1.6], [-0.5, -3.3, 1.3], [0.3, -3.9, 1.6], [0.95, -3.1, 1.15], [4.5, -3.0, 1.5], [5.3, -2.2, 1.3], [5.9, -0.8, 1.45], [5.6, 0.6, 1.05], [-5.9, 0.9, 1.05], [4.95, 1.32, 0.62], [-0.2, 2.45, 0.42]]) spruce(matte, leaf, r, x, z, h);
  yield;
  for (let i = 0; i < 40; i++) {
    spruce(matte, leaf, r, -8.8 + i * 0.45 + r() * 0.3, -4.5 - r() * 1.6, 1.0 + r() * 1.0, 0.55);
    if (i % 14 === 13) yield;
  }
  yield;
  for (const [x, z, h] of [[-4.95, -2.0, 1.1], [1.55, -3.4, 1.35], [4.9, -1.95, 1.0], [5.2, 1.75, 0.85]]) neem(matte, leaf, r, x, z, h);
  // low hedges by the front lane
  for (let i = 0; i < 26; i++) bush(leaf, r, [-2.5 + i * 0.105 + (i > 12 ? 0.75 : 0), 0.045, 1.52 + r() * 0.02], [0.06, 0.05 + r() * 0.012, 0.05], 9, 0.045, ink("#B9D6B4"));
  yield;
  // hills far off, wooded along the top, with a town's lights on them
  for (const [z, high, low, top, seed, rough] of [[-10.2, 2.0, "#2A5A78", "#17364F", 2.2, 0.03], [-9.3, 1.45, "#1E4A62", "#0F2A3F", 1.3, 0.06], [-8.2, 0.95, "#123648", "#091C2B", 4.1, 0.13]]) {
    const y = (x) => high * (0.62 + 0.26 * Math.sin(x * 0.42 + seed) + 0.12 * Math.sin(x * 1.13 + seed * 3) + 0.03 * Math.sin(x * 3.7)) * (1 - smooth(Math.abs(x), 9, 15));
    const [a, b] = [ink(low), ink(top)];
    let was = 0;
    for (let x = -15; x < 15; x += 0.085) {
      const h = rough * r() ** 2;
      const [p, q] = [[x, y(x) + was], [x + 0.085, y(x + 0.085) + h]];
      for (const [px, py, c] of [[p[0], -0.4, a], [q[0], -0.4, a], [q[0], q[1], b], [p[0], -0.4, a], [q[0], q[1], b], [p[0], p[1], b]]) glow.point(px, py, z, 0, 0, 1, c.r, c.g, c.b);
      was = h;
    }
    if (high < 1.9) for (let i = 0; i < 90; i++) {
      const x = i < 55 ? 1.4 * (r() + r() + r() - 1.5) * 2 + (seed > 3 ? 5.2 : -3.4) : -10 + r() * 20;
      bulbs.push({ p: V(x, Math.max(0.05, y(x)) * (0.12 + r() * 0.55), z + 0.05), color: r() > 0.3 ? "#FFC98A" : "#BFE3FF", size: 0.05 + r() * 0.05, kind: 4, a: r() });
    }
  }
  // the sky, and the line that marks the starting weight
  for (let i = 0; i < 150; i++) bulbs.push({ p: V((r() - 0.5) * 24, 2.2 + r() * 6.2, -10.9), color: r() > 0.75 ? "#FFE9C8" : "#D6EAFF", size: 0.03 + r() ** 3 * 0.1, kind: 4, a: r() });
  for (let i = 0; i <= 62; i++) bulbs.push({ p: V(-HALF + (i / 62) * HALF * 2, HIGH, -0.86), color: "#DDF6FF", size: 0.062, kind: 2, a: i });
  yield;
  const lights = [...LIGHTS, ...lit.map((p) => ({ p: p.toArray(), color: "#FFB45E", power: 2.4, reach: 0.95 }))];
  const out = { bulbs: bulbField(bulbs), signs: signGeometry(signs), glow: glow.done() };
  yield;
  const strips = leds();
  out.ground = groundGeometry();
  for (const k of ["crowd", "leaf", "gloss", "matte"]) {
    yield;
    out[k] = m[k].done();
  }
  for (const k of ["ground", "crowd", "leaf", "gloss", "matte"]) {
    yield* baking(out[k], lights);
    yield* baking(out[k], strips, "led");
  }
  yield;
  return { ...out, wheel: yield* giantWheel(), carousel: yield* carousel() };
}
