// The two trains of the night fair on /glp-1: a nose car with headlights and
// three cars behind it, on wheels that hold the rail from above, beside and
// below, with four people in each. The nose looks along x; y is 0 on the rail.
import * as THREE from "three";
import { COLORS, GAUGE, body, egg, limb } from "./fair.js";
import { painted } from "./kit.js";
import { Mesher, baking, ink } from "./mesher.js";
import { seeded } from "./shell.jsx";

const V = (...a) => new THREE.Vector3(...a);
const CARS = 4;
export const GAP = 0.392; // from one car to the next
const M = 0.168; // one metre, for the people
const FROM = -0.19; // the livery covers this much of a car, along and up
const LONG = 0.47;
const LOW = 0.03;
const TALL = 0.105;

const head = new THREE.SphereGeometry(1, 12, 9).toNonIndexed();
const wheel = new THREE.CylinderGeometry(1, 1, 1, 16).toNonIndexed();
/** The steel plate that holds a set of wheels: narrow over the axle, wide below. */
const plate = (() => {
  const s = new THREE.Shape();
  [[-0.019, 0.027], [0.019, 0.027], [0.037, -0.014], [0.034, -0.036], [0.014, -0.058], [-0.014, -0.058], [-0.034, -0.036], [-0.037, -0.014]].forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelSize: 0.0025, bevelThickness: 0.002, bevelSegments: 2 }).translate(0, 0, -0.002);
})();
const SKIN = ["#C68E67", "#A9714C", "#8C5A3C", "#D9A47C"];
const TOPS = ["#F4EFE4", "#F2B441", "#4C6FD1", "#D9487D", "#7A55B8", "#3E8E5A", "#E9E4F7", "#2B3A66", "#F08A3C", "#FFFFFF"];

/** The paint on the sides of the cars, one train above the other, with a white strip at the end for everything else. */
export const liveryPicture = () =>
  painted(1024, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 1024, 256);
    const r = seeded(19);
    ["med", "both"].forEach((id, row) => {
      c.save();
      c.beginPath();
      c.rect(0, row * 128, 970, 128);
      c.clip();
      // from here on, in the units of the scene
      c.setTransform(970 / LONG, 0, 0, -128 / TALL, (-FROM * 970) / LONG, row * 128 + 128 + (LOW * 128) / TALL);
      const box = (x, y, w, h, color, a = 1) => ((c.globalAlpha = a), (c.fillStyle = color), c.fillRect(x, y, w, h));
      const shape = (color, draw, a = 1) => ((c.globalAlpha = a), (c.fillStyle = color), c.beginPath(), draw(), c.fill());
      box(FROM, LOW, LONG, TALL, COLORS[id]);
      const dark = id === "med" ? "#8E1F1C" : "#0B5E66";
      // a darker skirt, and a cream wave between two gold lines
      shape(dark, () => (c.moveTo(FROM, LOW), c.lineTo(FROM, 0.05), c.bezierCurveTo(-0.05, 0.046, 0.08, 0.046, 0.28, 0.037), c.lineTo(0.28, LOW)));
      shape("#FFF1D6", () => (c.moveTo(FROM, 0.094), c.bezierCurveTo(-0.09, 0.096, -0.02, 0.064, 0.28, 0.0605), c.lineTo(0.28, 0.054), c.bezierCurveTo(0.03, 0.054, -0.09, 0.077, FROM, 0.076)));
      for (const y of [0, 0.0265]) shape("#F0B740", () => (c.moveTo(FROM, 0.072 + y), c.bezierCurveTo(-0.09, 0.073 + y, 0.01, 0.05 + y * 0.62, 0.28, 0.0495 + y * 0.52), c.lineTo(0.28, 0.047 + y * 0.52), c.bezierCurveTo(0.01, 0.046 + y * 0.62, -0.09, 0.069 + y, FROM, 0.068 + y)));
      // panel joints with their rivets, and a vent
      for (const x of [-0.148, -0.062, 0.09, 0.168]) {
        box(x, LOW, 0.0016, TALL, "#1B2436", 0.55);
        box(x + 0.0016, LOW, 0.0008, TALL, "#FFFFFF", 0.35);
        for (let y = 0.04; y < 0.13; y += 0.012) shape("#1B2436", () => c.ellipse(x - 0.0045, y, 0.0011, 0.0011, 0, 0, 7), 0.5);
      }
      for (let i = 0; i < 4; i++) box(-0.134 + i * 0.012, 0.04, 0.006, 0.013, "#10182A", 0.9);
      // a badge: a capsule on one train, a dumbbell on the other
      shape("#10182A", () => c.arc(0.014, 0.086, 0.0205, 0, 7));
      shape("#FFFFFF", () => c.arc(0.014, 0.086, 0.0185, 0, 7));
      c.save();
      c.globalAlpha = 1;
      c.translate(0.014, 0.086);
      c.rotate(id === "med" ? 0.7 : 0.35);
      if (id === "med") {
        c.fillStyle = COLORS.med;
        c.beginPath(), c.roundRect(-0.0125, -0.0052, 0.025, 0.0104, 0.0052), c.fill();
        c.fillStyle = "#F6C453";
        c.beginPath(), c.roundRect(0, -0.0052, 0.0125, 0.0104, [0, 0.0052, 0.0052, 0]), c.fill();
      } else {
        c.fillStyle = "#0B5E66";
        c.fillRect(-0.012, -0.0016, 0.024, 0.0032);
        for (const s of [1, -1]) c.fillRect(s * 0.0085 - 0.0014, -0.0078, 0.0028, 0.0156), c.fillRect(s * 0.0122 - 0.0012, -0.005, 0.0024, 0.01);
      }
      c.restore();
      // scuffs and road dirt
      for (let i = 0; i < 70; i++) box(FROM + r() * LONG, LOW + r() ** 2 * 0.05, 0.004 + r() * 0.02, 0.0006, r() > 0.5 ? "#2A2320" : "#FFFFFF", 0.12 + r() * 0.2);
      const f = c.createLinearGradient(0, LOW, 0, LOW + 0.03);
      f.addColorStop(0, "rgba(30, 24, 24, .5)"), f.addColorStop(1, "rgba(30, 24, 24, 0)");
      c.globalAlpha = 1;
      c.fillStyle = f;
      c.fillRect(FROM, LOW, LONG, 0.03);
      c.restore();
    });
  });
const PLAIN = [0.982, 0.5];

/** A moulded body: rounded sections [x, half its width, foot, top], joined smoothly, with the livery laid on from the side. */
function hull(sections, id) {
  const around = 32;
  const list = [];
  for (let i = 0; i < sections.length - 1; i++) {
    const [p, a, b, q] = [sections[Math.max(0, i - 1)], sections[i], sections[i + 1], sections[Math.min(sections.length - 1, i + 2)]];
    const n = i === sections.length - 2 ? 4 : 3;
    for (let k = 0; k < n; k++) {
      const t = k / 3;
      list.push(a.map((v, j) => 0.5 * (2 * v + (b[j] - p[j]) * t + (2 * p[j] - 5 * v + 4 * b[j] - q[j]) * t * t + (3 * v - p[j] - 3 * b[j] + q[j]) * t * t * t)));
    }
  }
  const g = new THREE.BufferGeometry();
  const [pos, uv, index] = [[], [], []];
  const round = (v) => Math.sign(v) * Math.abs(v) ** 0.42;
  list.forEach(([x, w, lo, hi], i) => {
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2;
      const [z, y] = [round(Math.cos(a)) * Math.max(0.001, w), (lo + hi) / 2 + (round(Math.sin(a)) * (hi - lo)) / 2];
      pos.push(x, y, z);
      uv.push(((x - FROM) / LONG) * 0.947, (id === "med" ? 0.5 : 0) + THREE.MathUtils.clamp((y - LOW) / TALL, 0.02, 0.98) * 0.5);
      if (i && j) {
        const [p, q] = [(i - 1) * (around + 1) + j, i * (around + 1) + j];
        index.push(p - 1, p, q, p - 1, q, q - 1);
      }
    }
  });
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  g.userData.uv = true;
  return g;
}
const REAR = [[-0.184, 0.02, 0.062, 0.094], [-0.179, 0.08, 0.048, 0.116], [-0.167, 0.112, 0.039, 0.128], [-0.14, 0.123, 0.035, 0.133], [-0.06, 0.126, 0.033, 0.124], [0.04, 0.126, 0.033, 0.117]];
const FRONT = [[0.12, 0.124, 0.035, 0.115], [0.158, 0.113, 0.04, 0.109], [0.174, 0.086, 0.048, 0.1], [0.18, 0.02, 0.062, 0.084]];
const NOSE = [[0.11, 0.123, 0.034, 0.118], [0.16, 0.113, 0.033, 0.112], [0.206, 0.095, 0.033, 0.097], [0.243, 0.069, 0.035, 0.079], [0.263, 0.04, 0.041, 0.066], [0.269, 0.008, 0.05, 0.057]];

function rider(cloth, gloss, r, [x, z], arms, i) {
  const base = new THREE.Matrix4().compose(V(x, 0.088, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(M, M, M));
  cloth.base = gloss.base = base;
  const skin = SKIN[Math.floor(r() * SKIN.length)];
  const top = TOPS[(i * 3 + Math.floor(r() * 2)) % TOPS.length];
  const hair = r() > 0.4 ? "#17100E" : "#2A1A14";
  cloth.wave = 0;
  cloth.add(body, [0, 0.3, 0], [0.175, 0.145, 0.12], top, { tone: (y) => 0.7 + 0.16 * y });
  cloth.add(limb, [0, 0.6, 0.01], [0.052, 0.13, 0.052], skin);
  cloth.wave = 0.0012 + r() * 0.0006; // heads bob
  cloth.add(head, [0, 0.745, 0.03], [0.095, 0.125, 0.108], skin);
  cloth.add(head, [0, 0.79, -0.008], [0.108, 0.102, 0.116], hair);
  cloth.add("box", [0, 0.695, 0.13], [0.055, 0.026, 0.014], "#FFFFFF"); // the grin
  // hair that streams back
  if (i % 3 === 1) for (let k = 0; k < 4; k++) {
    cloth.wave = 0.003 + k * 0.002;
    cloth.add(egg, [0, 0.76 - k * 0.02, -0.11 - k * 0.075], [0.078 - k * 0.012, 0.075 - k * 0.012, 0.07], hair);
  }
  for (const s of [1, -1]) {
    const up = arms === "up" || (arms === "one" && s > 0);
    const joint = up ? [[0.19, 0.5, 0], [0.3, 0.76, 0.05], [0.25 + r() * 0.08, 1.05, 0.02]] : [[0.19, 0.48, 0], [0.25, 0.27, 0.12], [0.13, 0.36, 0.26]];
    const [a, b, c] = joint.map(([p, y, q]) => V(p * s, y, q));
    const part = (from, to, w, color, wave) => {
      cloth.wave = wave;
      const d = to.clone().sub(from);
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
      cloth.add(limb, from.clone().lerp(to, 0.5).toArray(), [w, d.length() * 1.1, w], color, { turn: [e.x, e.y, e.z] });
    };
    part(a, b, 0.056, top, up ? 0.002 : 0);
    part(b, c, 0.04, skin, up ? 0.0055 + r() * 0.002 : 0);
    cloth.add(egg, c.toArray(), [0.045, 0.058, 0.034], skin);
    // the bar over each shoulder
    const bar = [[0.12, 0.6, -0.13], [0.125, 0.665, 0.0], [0.125, 0.56, 0.135], [0.11, 0.3, 0.17]].map(([p, y, q]) => V(p * s, y, q));
    for (let k = 0; k < 3; k++) gloss.pole(bar[k], bar[k + 1], 0.024, "#4A5670", 1, limb);
  }
  gloss.pole(V(-0.13, 0.31, 0.17), V(0.13, 0.31, 0.17), 0.028, "#20283A", 1, limb);
  cloth.wave = 0;
  cloth.base = gloss.base = null;
}

/** One car: { gloss, cloth, glow }. */
function* car(id, n) {
  const lead = n === 0;
  const color = COLORS[id];
  const r = seeded(101 + n * 13 + (id === "med" ? 5 : 0));
  const [gloss, cloth, glow] = [new Mesher({ uv: PLAIN }), new Mesher({ wave: true }), new Mesher()];
  const [dark, steel, pad] = ["#1B2436", "#D2DAE4", "#34405C"];
  gloss.add(hull([...REAR, ...(lead ? NOSE : FRONT)], id), [0, 0, 0], 1, "#FFFFFF");
  yield;
  // the opening, with a padded edge
  const rim = (x) => 0.1265 - (x + 0.155) * 0.048;
  cloth.add("box", [-0.024, 0.118, 0], [0.25, 0.017, 0.2], "#1A2338", { turn: [0, 0, -0.046] });
  for (const s of [1, -1]) gloss.pole(V(-0.15, rim(-0.15) + 0.004, s * 0.105), V(0.102, rim(0.102) + 0.004, s * 0.105), 0.0068, pad, 1.2);
  for (const x of [-0.15, 0.102]) gloss.pole(V(x, rim(x) + 0.004, -0.105), V(x, rim(x) + 0.004, 0.105), 0.0068, pad, 1.2);
  // four seats, moulded behind and padded in front
  for (const x of [-0.128, 0.004]) for (const s of [1, -1]) {
    gloss.add(body, [x - 0.009, 0.166, s * 0.054], [0.013, 0.0315, 0.044], color, { shade: 0.9 });
    cloth.add(body, [x + 0.002, 0.162, s * 0.054], [0.012, 0.028, 0.036], pad);
    cloth.add(body, [x + 0.008, 0.212, s * 0.054], [0.011, 0.007, 0.024], "#39445F");
  }
  // underneath: a frame, two axles, and wheels above, beside and below each rail
  gloss.add("box", [0, 0.028, 0], [0.32, 0.02, 0.12], dark);
  for (const x of [0.112, -0.112]) {
    gloss.pole(V(x, 0.019, -GAUGE - 0.03), V(x, 0.019, GAUGE + 0.03), 0.0075, "#8793A5");
    for (const s of [1, -1]) {
      const z = s * GAUGE;
      const on = { turn: [Math.PI / 2, 0, 0] };
      gloss.add(wheel, [x, 0.019, z], [0.019, 0.022, 0.019], "#2A2C33", on);
      gloss.add(wheel, [x, 0.019, z + s * 0.0125], [0.0125, 0.004, 0.0125], "#D9A34A", on);
      // the plate that holds them, cut to a point, with its axle ends
      const p = z + s * 0.03;
      gloss.add(plate, [x, 0, p], 1, "#93A1B6");
      for (const [dx, dy, k] of [[0, 0.019, 0.0068], [-0.023, -0.021, 0.0052], [0.023, -0.021, 0.0052], [0, -0.047, 0.005]]) gloss.add(wheel, [x + dx, dy, p + s * 0.005], [k, 0.005, k], "#5C6980", on);
      for (const dx of [-0.024, 0.024]) gloss.add(wheel, [x + dx, -0.021, z + s * 0.0205], [0.0095, 0.014, 0.0095], "#4A4E59");
      gloss.add(wheel, [x, -0.06, z], [0.0095, 0.02, 0.0095], "#2A2C33", on);
    }
  }
  if (n < CARS - 1) {
    gloss.pole(V(-0.16, 0.032, 0), V(-0.232, 0.032, 0), 0.0085, "#8793A5");
    for (const s of [1, -1]) gloss.pole(V(-0.17, 0.05, s * 0.035), V(-0.222, 0.05, s * 0.035), 0.0035, dark);
  }
  for (const s of [1, -1]) {
    // a strip of light along the foot
    glow.add("box", [-0.015, 0.0385, s * 0.1255], [0.27, 0.0055, 0.004], color, { shade: 1.5 });
    gloss.add("box", [-0.015, 0.0335, s * 0.1255], [0.29, 0.0045, 0.006], steel);
    // a grab rail behind the seats
    gloss.pole(V(-0.155, 0.13, s * 0.085), V(-0.163, 0.172, s * 0.085), 0.004, steel);
  }
  gloss.pole(V(-0.163, 0.172, -0.085), V(-0.163, 0.172, 0.085), 0.004, steel);
  yield;
  if (lead) {
    for (const s of [1, -1]) {
      gloss.add(head, [0.2355, 0.0735, s * 0.046], [0.02, 0.0165, 0.0215], steel, { turn: [0, -s * 0.5, -0.45] });
      glow.add(head, [0.242, 0.0735, s * 0.0478], [0.0165, 0.013, 0.017], "#FFF3D0", { turn: [0, -s * 0.5, -0.45] });
      glow.add(head, [0.257, 0.053, s * 0.041], [0.006, 0.0045, 0.01], "#FFB347", { turn: [0, -s * 0.8, 0] });
    }
    // a grille, a bumper, a mascot and a wind-screen
    gloss.add(head, [0.262, 0.05, 0], [0.011, 0.011, 0.026], "#10182A");
    for (let i = 0; i < 5; i++) gloss.add("box", [0.2715, 0.05, -0.016 + i * 0.008], [0.004, 0.015, 0.0022], steel);
    for (const [a, b] of [[[0.236, -0.084], [0.274, -0.044]], [[0.274, -0.044], [0.274, 0.044]], [[0.274, 0.044], [0.236, 0.084]]]) gloss.pole(V(a[0], 0.036, a[1]), V(b[0], 0.036, b[1]), 0.0058, steel);
    gloss.add(head, [0.2, 0.103, 0], [0.024, 0.005, 0.0045], "#F2C95C", { turn: [0, 0, -0.35] });
    const pane = [[-0.088, 0.108], [-0.05, 0.132], [0, 0.139], [0.05, 0.132], [0.088, 0.108]];
    for (let i = 0; i < 4; i++) {
      const [[z0, x0], [z1, x1]] = [pane[i], pane[i + 1]];
      const [a, b, c, d] = [V(x0, 0.113, z0), V(x1, 0.113, z1), V(x1 - 0.024, 0.152, z1 * 0.9), V(x0 - 0.024, 0.152, z0 * 0.9)];
      gloss.quad(a, b, c, d, "#8FC9DA", 0.85);
      gloss.pole(d, c, 0.0032, steel);
    }
  }
  if (n === CARS - 1) for (const s of [1, -1]) {
    gloss.add(head, [-0.176, 0.092, s * 0.066], [0.01, 0.016, 0.02], steel);
    glow.add(head, [-0.181, 0.092, s * 0.066], [0.0085, 0.013, 0.0165], "#FF3B2E");
  }
  const poses = ["up", "one", "hold", "up", "up", "hold", "one"];
  let i = n * 4 + (id === "both" ? 0 : 3);
  for (const x of [-0.108, 0.024]) for (const z of [0.054, -0.054]) {
    rider(cloth, gloss, r, [x, z], poses[(i * 3 + (z > 0 ? 0 : 1)) % poses.length], i);
    i++;
    yield;
  }
  // a little light of its own
  const lamps = [{ p: [0.02, 0.44, 0.36], color: "#FFD9A6", power: 1.5, reach: 0.95 }, { p: [0, -0.16, 0.12], color: ink(color), power: 0.8, reach: 0.34 }];
  const out = { gloss: gloss.done(), cloth: cloth.done(), glow: glow.done() };
  yield* baking(out.gloss, lamps);
  yield* baking(out.cloth, lamps);
  return out;
}

/** Both trains: { med: [car…], both: [car…] }. */
export function* trains() {
  const out = {};
  for (const id of ["med", "both"]) {
    out[id] = [];
    for (let n = 0; n < CARS; n++) {
      out[id].push(yield* car(id, n));
      yield;
    }
  }
  return out;
}
