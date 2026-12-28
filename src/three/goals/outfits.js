// Four wedding outfits, cut to fit the figures from the form scan: a lehenga, a
// silk saree, a sherwani with its safa, and a suit. `dressing` gives one group
// with the person, the clothes and the jewellery, ready to stand in a scene.
//   who: "woman" for lehenga and saree, "man" for sherwani and suit
import * as THREE from "three";
import { Lifter } from "../lifter.js";
import { AXIS, Loom, TAU, band, beads, coat, dots, drape, face, flower, lehenga, mango, measure, sareeSkirt, sheet, sleeve, temple } from "./dress.js";
import { bunGeometry, pinUp } from "./glass.jsx";
import { seeded } from "./shell.jsx";

const V = (...a) => new THREE.Vector3(...a);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;
const GOLD = "#F0BC4E";
export const WEARS = { lehenga: "woman", saree: "woman", sherwani: "man", suit: "man" };

/* ─── standing ─────────────────────────────────────────────────────────── */
/** Two bones from `a` to `b`: where the joint between them goes, bending towards `pole`. */
function bend(a, b, l1, l2, pole) {
  const d = b.clone().sub(a);
  const l = Math.min(d.length(), l1 + l2 - 0.001);
  d.normalize();
  const along = (l1 * l1 - l2 * l2 + l * l) / (2 * l);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { mid: a.clone().addScaledVector(d, along).addScaledVector(p, out), end: a.clone().addScaledVector(d, l) };
}
/** Hands are given as [forward, up, outwards]; elbows and palms the same way. */
export function stand(head, { right, left, elbow = [-1, 0, 0.6], palmR = [0, 0, -1], palmL = [0, 0, -1], neck = -2, look = [0, 0], feet = 0.1 }) {
  const J = Object.fromEntries(Object.entries(head.joints).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, V(...v)]));
  const out = { lean: 0, neck, face: look, hip: [0.012, J.thighR.y + 0.004, 0], shoulders: [], elbows: [], wrists: [], hips: [], knees: [], ankles: [], feet: [0, 0], palms: [] };
  [["R", 1, right, palmR], ["L", -1, left, palmL]].forEach(([s, r, hand, palm]) => {
    const sh = J[`arm${s}`];
    const arm = bend(sh, V(hand[0], hand[1], hand[2] * r), sh.distanceTo(J[`fore${s}`]), J[`fore${s}`].distanceTo(J[`hand${s}`]), V(elbow[0], elbow[1], elbow[2] * r));
    const hip = V(0.012, J.thighR.y + 0.004, J.thighR.z * r);
    const leg = bend(hip, V(0.005, J.footR.y, feet * r), J.thighR.distanceTo(J.shinR), J.shinR.distanceTo(J.footR), V(1, 0, 0.1 * r));
    out.shoulders.push(sh.toArray());
    out.elbows.push(arm.mid.toArray());
    out.wrists.push(arm.end.toArray());
    out.palms.push([palm[0], palm[1], palm[2] * r]);
    out.hips.push(hip.toArray());
    out.knees.push(leg.mid.toArray());
    out.ankles.push(leg.end.toArray());
  });
  return out;
}
/** How each of them stands when nothing else is asked. */
export const EASY = {
  lehenga: { right: [0.075, 0.845, 0.335], left: [0.075, 0.845, 0.335], palmR: [-0.4, 0.1, -1], palmL: [-0.4, 0.1, -1] },
  saree: { right: [0.055, 0.86, 0.275], left: [0.17, 1.03, 0.16], palmR: [0.2, 0, -1], palmL: [-1, 0, -0.35], elbow: [-0.9, 0, 0.75] },
  sherwani: { right: [0.07, 0.905, 0.315], left: [0.07, 0.905, 0.315], palmR: [0.25, 0, -1], palmL: [0.25, 0, -1] },
  suit: { right: [0.07, 0.905, 0.315], left: [0.21, 1.1, 0.03], palmR: [0.25, 0, -1], palmL: [-1, -0.2, 0], elbow: [-0.7, -0.3, 0.9] },
};

/* ─── cloth ────────────────────────────────────────────────────────────── */
/** Gold thread that catches the light here and there as it turns. */
function glint(mat, clock) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlint = clock;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uGlint;")
      .replace(
        "#include <tonemapping_fragment>",
        `{ float gm = texture2D(metalnessMap, vMetalnessMapUv).b;
           vec2 gc = floor(vMapUv * vec2(70.0, 210.0));
           float gh = fract(sin(dot(gc, vec2(12.9898, 78.233))) * 43758.5453);
           float gt = pow(max(0.0, sin(gh * 628.0 + dot(normalize(vViewPosition), vec3(37.0, 51.0, 29.0)) * 5.0 + uGlint)), 26.0);
           gl_FragColor.rgb += vec3(1.0, 0.84, 0.5) * gm * step(0.8, fract(gh * 7.3)) * gt * 1.5; }
         #include <tonemapping_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => "tx-zari";
  return mat;
}
/** Fine twill for the jacket. */
function wool() {
  const s = 256;
  const L = new Loom(s, s, "#1A2145", { rough: 0.86 });
  const g = L.sheets[0];
  g.lineWidth = 2;
  for (const [ink, by] of [["rgba(150,168,235,.17)", 0], ["rgba(0,0,14,.3)", 4]]) {
    g.strokeStyle = ink;
    for (let i = -s; i < s * 2; i += 8) {
      g.beginPath();
      g.moveTo(i + by, 0);
      g.lineTo(i + by + s, s);
      g.stroke();
    }
  }
  return L.done("both");
}
const cloth = ([map, orm], clock, more) => glint(new THREE.MeshPhysicalMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1, side: THREE.DoubleSide, sheen: 0.45, sheenRoughness: 0.55, sheenColor: new THREE.Color("#FFD9C2"), ...more }), clock);

function lehengaSilk() {
  const [w, h] = [384, 1536];
  const L = new Loom(w, h, "#B31237");
  const g0 = L.sheets[0];
  const run = g0.createLinearGradient(0, 0, 0, h);
  run.addColorStop(0, "rgba(255,120,120,.16)");
  run.addColorStop(0.5, "rgba(0,0,0,0)");
  run.addColorStop(1, "rgba(60,0,30,.42)");
  g0.fillStyle = run;
  g0.fillRect(0, 0, w, h);
  L.wash("#6E0A33", 0, h - 226, w, 226, 0.75);
  // panels are narrow at the waist, so motifs there are drawn wider to come out true
  const put = (x, y, fn) => (g) => {
    g.save();
    g.translate(x, y);
    g.scale(1.2 / mix(0.27, 1, (y / h) ** 1.05), 1);
    fn(g);
    g.restore();
  };
  L.thread((g) => {
    for (const [y, t] of [[h - 9, 13], [h - 62, 4], [h - 74, 2], [h - 212, 6], [h - 224, 2]]) g.fillRect(0, y - t / 2, w, t);
    temple(g, w, h - 228, 30, 7);
    dots(g, 0, w, h - 36, 16, 6.5);
    dots(g, 0, w, h - 90, 22, 3);
    dots(g, 0, w, h - 196, 22, 3);
  });
  L.thread((g) => {
    put(w * 0.25, h - 142, (k) => mango(k, 0, 0, 38, 0.25))(g);
    put(w * 0.75, h - 142, (k) => mango(k, 0, 0, 38, -0.25, -1))(g);
    put(w * 0.5, h - 142, (k) => flower(k, 0, 0, 30, 8))(g);
    put(0, h - 142, (k) => flower(k, 0, 0, 24, 6))(g);
    put(w, h - 142, (k) => flower(k, 0, 0, 24, 6))(g);
  });
  // a flowering tree on every panel
  L.thread(
    (g) => {
      const c = w / 2;
      put(c, h - 400, (k) => mango(k, 0, 0, 86))(g);
      put(c, h - 400, (k) => {
        k.lineWidth = 5;
        for (const s of [-1, 1])
          for (let i = 0; i < 5; i++) {
            k.beginPath();
            k.moveTo(s * 6, 128 - i * 10);
            k.bezierCurveTo(s * (60 + i * 8), 110 - i * 36, s * (112 - i * 10), 70 - i * 48, s * (70 - i * 9), 24 - i * 50);
            k.stroke();
          }
      })(g);
      for (const [dx, dy, r] of [[-86, -10, 15], [86, -10, 15], [-74, -78, 13], [74, -78, 13], [-48, -142, 12], [48, -142, 12], [0, -186, 19]]) put(c + dx * 0.95, h - 400 + dy, (k) => flower(k, 0, 0, r, 6))(g);
    },
    { line: 4 },
  );
  L.thread((g) => {
    for (let r = 0; r < 9; r++) {
      const y = 70 + r * 92;
      for (const x of r % 2 ? [w * 0.5] : [w * 0.17, w * 0.83]) put(x, y, (k) => flower(k, 0, 0, 15, 5, r))(g);
    }
    // the seams between panels
    for (const x of [0, w]) {
      g.fillRect(x - 3, 0, 6, h - 228);
      for (let y = 20; y < h - 240; y += 26) {
        g.beginPath();
        g.ellipse(x, y, 13, 6, 0, 0, TAU);
        g.fill();
      }
    }
  });
  return L.done();
}
function sareeSilk() {
  const [w, h] = [512, 1536];
  const L = new Loom(w, h, "#0B7566", { rough: 0.42 });
  const g0 = L.sheets[0];
  const run = g0.createLinearGradient(0, 0, 0, h);
  run.addColorStop(0, "rgba(120,255,220,.14)");
  run.addColorStop(1, "rgba(0,20,40,.3)");
  g0.fillStyle = run;
  g0.fillRect(0, 0, w, h);
  L.wash("#8E1450", 0, h - 262, w, 262);
  L.thread((g) => {
    for (const [y, t] of [[h - 10, 18], [h - 44, 4], [h - 214, 4], [h - 256, 9]]) g.fillRect(0, y - t / 2, w, t);
    temple(g, w, h - 262, 44, 8);
    dots(g, 0, w, h - 28, 26, 5);
    dots(g, 0, w, h - 234, 22, 8);
    for (let i = 0; i < 4; i++) mango(g, (i + 0.5) * (w / 4), h - 128, 52, 0.1, i % 2 ? -1 : 1);
    for (let i = 0; i <= 4; i++) flower(g, i * (w / 4), h - 128, 22, 8);
    for (let r = 0; r < 11; r++) for (let i = 0; i < 3; i++) flower(g, ((i + (r % 2 ? 0.5 : 0)) / 3) * w + 40, 50 + r * 108, 17, 5, 0.3);
  });
  return L.done();
}
/** A long piece worn over the shoulder: borders on both sides and at both ends. */
function pallu(field, edge, { end = 250, rough = 0.5, buds = true } = {}) {
  const [w, h] = [512, 1536];
  const L = new Loom(w, h, field, { rough });
  L.wash(edge, 0, 0, 62, h).wash(edge, w - 62, 0, 62, h).wash(edge, 0, 0, w, end).wash(edge, 0, h - end, w, end);
  L.thread((g) => {
    for (const x of [6, 60, w - 60, w - 6]) g.fillRect(x - 3, 0, 6, h);
    for (let y = end + 26; y < h - end; y += 52) for (const x of [33, w - 33]) flower(g, x, y, 17, 6);
    for (const [y0, s] of [[0, 1], [h, -1]]) {
      for (const [d, t] of [[8, 16], [44, 5], [end - 44, 5], [end - 4, 9]]) g.fillRect(0, y0 + s * d - t / 2, w, t);
      dots(g, 0, w, y0 + s * 28, 24, 6);
      for (let i = 0; i < 4; i++) mango(g, (i + 0.5) * (w / 4), y0 + s * (end / 2), 52, s > 0 ? Math.PI : 0, i % 2 ? -1 : 1);
      for (let i = 0; i < 24; i++) flower(g, ((i + 0.5) / 24) * w, y0 + s * (end - 24), 8, 4);
    }
    if (buds) for (let r = 0; r < 12; r++) for (let i = 0; i < 4; i++) flower(g, 100 + ((i + (r % 2 ? 0.5 : 0)) / 4) * (w - 190), end + 60 + r * ((h - end * 2) / 12), 13, 5, r);
  });
  return L.done(false);
}
/** Tone on tone: a net of flowers in pale gold on ivory. */
function brocade() {
  const s = 512;
  const L = new Loom(s, s, "#F3EAD6", { rough: 0.55 });
  L.thread(
    (g) => {
      for (const [ox, oy] of [[0, 0], [s / 2, s / 2], [s, 0], [0, s], [s, s]]) {
        flower(g, ox, oy, 62, 8);
        g.lineWidth = 7;
        for (let i = 0; i < 4; i++) {
          g.save();
          g.translate(ox, oy);
          g.rotate((i * TAU) / 4);
          g.beginPath();
          g.moveTo(0, -70);
          g.bezierCurveTo(70, -110, 74, -170, 0, -238);
          g.bezierCurveTo(-74, -170, -70, -110, 0, -70);
          g.stroke();
          g.beginPath();
          g.ellipse(0, -150, 16, 42, 0, 0, TAU);
          g.fill();
          g.restore();
        }
      }
    },
    { ink: "#D9BB7C", metal: 0.5, rough: 0.4 },
  );
  return L.done("both");
}
/** Close gold work for collars, cuffs, waistbands and edges. */
function trim(ground = "#8E1230") {
  const [w, h] = [256, 128];
  const L = new Loom(w, h, ground, { rough: 0.5 });
  L.thread((g) => {
    g.fillRect(0, 0, w, 11);
    g.fillRect(0, h - 11, w, 11);
    g.fillRect(0, 19, w, 3);
    g.fillRect(0, h - 22, w, 3);
    for (let i = 0; i < 2; i++) {
      flower(g, (i + 0.5) * 128, h / 2, 34, 8);
      flower(g, i * 128, h / 2, 17, 5);
    }
    flower(g, w, h / 2, 17, 5);
    dots(g, 0, w, 30, 20, 3);
    dots(g, 0, w, h - 31, 20, 3);
  });
  return L.done();
}
function safaCloth() {
  const [w, h] = [512, 512];
  const L = new Loom(w, h, "#C2183F", { rough: 0.6 });
  const r = seeded(21);
  // tied and dyed dots
  L.thread((g) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      g.beginPath();
      g.arc((x + (y % 2) * 0.5) * 32 + r() * 4, y * 32 + 12 + r() * 4, 4, 0, TAU);
      g.fill();
    }
  }, { ink: "#FFE2A6", metal: 0, rough: 0.7 });
  L.thread((g) => {
    for (const y of [0, 256]) g.fillRect(0, y, w, 14);
  });
  return L.done("both");
}

/* ─── jewellery ────────────────────────────────────────────────────────── */
/** A string hung round the neck: `low` is how far down the front it reaches. */
function haar(body, { low, wide, top = 1.4, off = 0.008, n = 46 }) {
  return Array.from({ length: n }, (_, i) => {
    const f = (i / (n - 1)) * 2 - 1;
    const z = wide * Math.sign(f) * Math.abs(f) ** 0.8;
    const y = mix(low, top, Math.abs(f) ** 2.1);
    return [AXIS + (face(body.at, y, z, 1) ?? 0.02) + off, y, z];
  });
}
/** The front of the head at a height, from the shape itself. */
function brow(geo, head, y) {
  const at = geo.attributes.position;
  let far = -9;
  head.groups.forEach((g, i) => {
    if (g.mat !== "skin" && g.mat !== "hair") return;
    const part = geo.groups[i];
    for (let k = part.start; k < part.start + part.count; k++) {
      const v = geo.index.getX(k);
      if (Math.abs(at.getZ(v)) < 0.016 && Math.abs(at.getY(v) - y) < 0.007) far = Math.max(far, at.getX(v));
    }
  });
  return far;
}
const jhumka = () =>
  new THREE.LatheGeometry([[0, 0.02], [0.004, 0.0195], [0.005, 0.012], [0.0065, 0.006], [0.0125, -0.004], [0.0145, -0.012], [0.0125, -0.0125], [0, -0.006]].map(([x, y]) => new THREE.Vector2(x, y)), 20);

/** The turban: cloth wound round and round, crossing in front. */
function safa() {
  const dome = [[0, 0.112], [0.12, 0.128], [0.32, 0.139], [0.52, 0.134], [0.7, 0.116], [0.86, 0.078], [0.95, 0.042], [1, 0.0]];
  const prof = (t) => {
    let i = 1;
    while (i < dome.length - 1 && dome[i][0] < t) i++;
    const [a, b] = [dome[i - 1], dome[i]];
    return mix(a[1], b[1], smooth((t - a[0]) / (b[0] - a[0]), 0, 1));
  };
  return sheet(
    128,
    56,
    (u, v) => {
      const th = u * TAU - Math.PI;
      const t = 1 - v;
      // folds climb from the front to the sides; one half lies over the other
      const lap = th > 0.06 ? 0 : 0.42;
      const q = t * 7.4 - Math.abs(th) * 0.92 + lap;
      const f = q - Math.floor(q);
      const ridge = Math.sin(Math.PI * f) ** 0.55;
      const r = prof(t) + 0.0085 * ridge * smooth(1 - t, 0.02, 0.2);
      const y = 1.688 + 0.158 * t ** 0.94 + 0.012 * Math.cos(th) * (1 - t);
      return [0.042 + Math.cos(th) * r * 1.06, y, Math.sin(th) * r * 0.93, u * 5 + q * 0.13, q * 0.5];
    },
    true,
  );
}
/** The stiff fan that stands on top of a safa. */
const turra = () =>
  sheet(48, 10, (u, v) => {
    const a = (u - 0.5) * 2.1;
    const l = 0.03 + v * 0.105 * (1 + 0.06 * Math.cos(u * 48 * Math.PI));
    const z = Math.abs(((u * 9) % 1) - 0.5) * 0.02 * v;
    return [z - 0.012 * v, Math.cos(a) * l, Math.sin(a) * l, u * 3, v * 0.6];
  });

/** A pointed slipper with a curled toe. The ankle stands over the origin. */
const jutti = () =>
  sheet(20, 34, (u, v) => {
    const a = (u - 0.5) * Math.PI;
    const tip = Math.max(0, (v - 0.66) / 0.34);
    const w = 0.05 * Math.sin(Math.PI * Math.min(1, 0.13 + v * 0.62)) ** 0.62 * (1 - 0.93 * tip ** 1.7);
    const h = v < 0.42 ? mix(0.082, 0.094, v / 0.42) : mix(0.094, 0.008, ((v - 0.42) / 0.58) ** 0.85);
    return [-0.07 + v * 0.29 - 0.03 * tip ** 4, -0.071 + Math.max(0, Math.cos(a)) ** 0.7 * h + 0.052 * tip ** 2.4, Math.sin(a) * w, v * 4, u * 2];
  });

/* ─── getting dressed ──────────────────────────────────────────────────── */
/** The person's own shape, sharing its data, so her hair can be pinned up without changing it elsewhere. */
function own(person) {
  const geo = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(person.geo.attributes)) geo.setAttribute(k, a);
  geo.setIndex(person.geo.index.clone());
  person.geo.groups.forEach((g) => geo.addGroup(g.start, g.count, g.materialIndex));
  return { ...person, geo };
}
/** Lifts the corners of the mouth, the cheeks and the inner ends of the brows. */
function cheer({ geo, head, who }) {
  const [cx, cy, cz] = who === "woman" ? [0.138, 1.5035, 0.0235] : [0.148, 1.577, 0.0235];
  const at = geo.attributes.position.clone();
  const near = (x, y, z, ax, ay, az, r) => Math.exp(-((x - ax) ** 2 + (y - ay) ** 2 + (z - az) ** 2) / (r * r));
  head.groups.forEach((g, gi) => {
    if (g.mat !== "skin" && g.mat !== "brows") return;
    const part = geo.groups[gi];
    const done = new Set();
    for (let k = part.start; k < part.start + part.count; k++) {
      const v = geo.index.getX(k);
      if (done.has(v)) continue;
      done.add(v);
      const [x, y, z] = [at.getX(v), at.getY(v), at.getZ(v)];
      if (x < 0.06 || y < cy - 0.06 || y > cy + 0.12) continue;
      const side = Math.sign(z) || 1;
      if (g.mat === "brows") {
        const t = clamp((Math.abs(z) - 0.012) / 0.042, 0, 1);
        at.setXYZ(v, x - 0.0006 * (1 - t), y + 0.0042 * (1 - t) ** 1.3 - 0.0006 * t, z);
        continue;
      }
      const a = near(x, y, Math.abs(z), cx, cy, cz, 0.0145);
      const b = near(x, y, Math.abs(z), cx - 0.004, cy + 0.027, 0.041, 0.018);
      at.setXYZ(v, x - 0.0026 * a + 0.003 * b, y + 0.0068 * a + 0.0032 * b, z + side * (0.0052 * a + 0.0006 * b));
    }
  });
  geo.setAttribute("position", at);
}
/** Shows the shirt only where the jacket is open. */
const shirtFront = (mat) => {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vShirt;").replace("#include <project_vertex>", "vShirt = transformed;\n#include <project_vertex>");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vShirt;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (abs(vShirt.z) > 0.086 || vShirt.y < 1.04 || vShirt.x < 0.02) discard;");
  };
  mat.customProgramCacheKey = () => "tx-shirt";
};

/** Someone in their wedding clothes. It's half a second of work, so it goes in steps (see lib/steps.js). */
export function* dressing(person0, outfit, pose = {}, ahead = () => {}) {
  const woman = person0.who === "woman";
  const person = own(person0);
  yield;
  if (woman) pinUp(person);
  yield;
  const { geo, head } = person;
  cheer(person);
  yield;
  const lifter = new Lifter(person);
  const p = stand(head, { ...EASY[outfit], ...pose });
  lifter.pose({ id: "free" }, p);
  lifter.mesh.bindMode = THREE.DetachedBindMode; // so they turn with the group they're in
  ahead(lifter.mesh);
  yield;
  const body = yield* measure(lifter, geo, head);
  const clock = { value: 0 };
  const root = new THREE.Group();
  const onHead = new THREE.Group();
  onHead.matrixAutoUpdate = false;
  root.add(lifter.mesh, onHead);
  const junk = [geo.index && { dispose: () => {} }];
  const keep = (...x) => (junk.push(...x), x[0]);
  const asked = new Set();
  const put = (g, m, { to = root, order = 0, cast = true } = {}) => {
    const mesh = new THREE.Mesh(keep(g), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.renderOrder = order;
    if (!asked.has(m)) ahead(mesh);
    asked.add(m);
    to.add(mesh);
    return mesh;
  };
  const fabric = (maps, more) => {
    maps.forEach((t) => keep(t));
    return keep(cloth(maps, clock, more));
  };
  const metal = (color, more) => keep(new THREE.MeshStandardMaterial({ color, metalness: 0.95, roughness: 0.24, ...more }));
  const gem = (color, more) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.1, emissive: color, emissiveIntensity: 0.14, ...more }));
  const gold = metal(GOLD);
  const pearl = keep(new THREE.MeshStandardMaterial({ color: "#FFF9EE", roughness: 0.2, emissive: "#5A4038", emissiveIntensity: 0.2 }));
  const part = (name) => lifter.mats[head.groups.findIndex((g) => g.mat === name)];
  const swing = []; // what sways a little when they turn
  const follow = []; // what has to move when an arm does
  let outer = body.at; // the outside of the clothes
  let below = null; // and of a skirt
  // where the arm runs, for sleeves and bangles
  const arm = (i) => ["shoulders", "elbows", "wrists"].map((k) => V(...p[k][i]));

  if (woman) {
    const saree = outfit === "saree";
    const top = part("top");
    top.color.set(saree ? "#8E1450" : "#A20F33");
    top.sheenColor.set("#FFB0A0");
    top.normalScale.set(0.7, 0.7);
    top.roughness = 0.6;
    part("bottom").visible = part("shoes").visible = false;
    const hem = trim(saree ? "#8E1450" : "#7A0C2C");
    const edge = fabric(hem);
    yield;
    const skirt = saree ? sareeSkirt(body) : lehenga(body);
    yield;
    const silk = fabric(saree ? sareeSilk() : lehengaSilk());
    yield;
    const fall = put(skirt.geo, silk);
    below = skirt.at;
    if (!saree) swing.push(fall);
    // the waistband, then the piece over the shoulder
    put(band((y, th) => body.at(y, th), 0.99, saree ? 1.022 : 1.034, 0.02, { reps: 14 }), edge);
    yield;
    const shawl = saree
      ? drape(body, skirt.at, { side: -1, at: 0.098, back: 0.36, wide: [0.105, 0.25], pleats: 6, thick: 0.013, path: (s) => [mix(-0.098, 0.13, s ** 0.92), mix(1.372, 1.0, s)] })
      : drape(body, skirt.at, { side: -1, at: 0.108, front: 0.4, back: 0.3, wide: [0.085, 0.21], pleats: 5, thick: 0.016 });
      yield;
    put(shawl, fabric(saree ? pallu("#0B7566", "#8E1450", { rough: 0.42 }) : pallu("#E0457B", "#A20F33", { end: 200 })));
    yield;
    // bands of gold work where the blouse ends on the arms
    for (const i of [0, 1]) {
      const cuff = put(new THREE.CylinderGeometry(0.0535, 0.0515, 0.026, 40, 1, true), edge);
      // bangles: glass and gold in turn, pushed together on the wrist
      const ring = new THREE.TorusGeometry(1, 0.075, 8, 40);
      const red = gem(saree ? "#0E7F5C" : "#C2102F");
      const bangles = Array.from({ length: 11 }, (_, k) => {
        const b = put(k ? ring : keep(ring), k % 5 === 0 || k === 10 ? gold : red, { cast: false });
        b.scale.set(0.0315, 0.0275, 0.03).multiplyScalar(k % 5 === 0 || k === 10 ? 1.07 : 1);
        return b;
      });
      follow.push(() => {
        const [s, e, w] = arm(i);
        const dir = e.clone().sub(s).normalize();
        cuff.position.copy(s).addScaledVector(dir, 0.165);
        cuff.quaternion.setFromUnitVectors(V(0, 1, 0), dir.negate());
        const run = w.clone().sub(e).normalize();
        bangles.forEach((b, k) => {
          b.position.copy(w).addScaledVector(run, -0.012 - k * 0.0052);
          b.quaternion.setFromUnitVectors(V(0, 0, 1), run);
        });
      });
    }
    outer = (y, th) => body.at(y, th) + 0.004;
    // necklaces
    const choker = (y, off, r, m) => put(beads(Array.from({ length: 38 }, (_, i) => {
      const th = mix(-2.3, 2.3, i / 37);
      const yy = y + 0.03 * (Math.abs(th) / 2.3) ** 1.6;
      const rr = body.at(yy, th) + off;
      return [AXIS + Math.cos(th) * rr, yy, Math.sin(th) * rr];
    }), r), m, { cast: false });
    choker(1.437, 0.003, 0.0046, gold);
    yield;
    choker(1.4285, 0.004, 0.0038, gem(saree ? "#0E9A6C" : "#D01436"));
    yield;
    choker(1.421, 0.005, 0.0034, pearl);
    yield;
    const long = haar(body, { low: saree ? 1.215 : 1.175, wide: 0.078, off: saree ? 0.02 : 0.009 });
    yield;
    if (!saree) {
      put(beads(long, 0.0042), gold, { cast: false });
      yield;
      put(beads(long.filter((_, i) => i % 3 === 1).map(([x, y, z]) => [x + 0.002, y - 0.008, z]), 0.0036), pearl, { cast: false });
      yield;
      const [x, y] = [long[23][0], long[23][1]];
      put(beads([[x + 0.003, y - 0.012, 0, 1.9], ...Array.from({ length: 9 }, (_, i) => [x + 0.004, y - 0.013 + Math.sin((i / 9) * TAU) * 0.0145, Math.cos((i / 9) * TAU) * 0.0145, 0.62])], 0.0062), gold, { cast: false });
      put(beads([[x + 0.0125, y - 0.012, 0]], 0.0075), gem("#D01436"), { cast: false });
      yield;
    }
    // on her head: earrings, a bindi, the tikka on its chain, a bun with jasmine round it
    for (const s of ["R", "L"]) {
      const e = head.joints[`ear${s}`];
      const j = put(jhumka(), gold, { to: onHead, cast: false });
      j.position.set(e[0] + 0.004, e[1] - 0.052, e[2] * 0.9);
      put(beads(Array.from({ length: 9 }, (_, i) => [e[0] + 0.004 + Math.cos((i / 9) * TAU) * 0.0125, e[1] - 0.067, e[2] * 0.9 + Math.sin((i / 9) * TAU) * 0.0125]), 0.0024), pearl, { to: onHead, cast: false });
      put(beads([[e[0] + 0.005, e[1] - 0.026, e[2] * 0.92]], 0.0058), gem(saree ? "#0E9A6C" : "#D01436"), { to: onHead, cast: false });
      yield;
    }
    const chain = Array.from({ length: 15 }, (_, i) => {
      const y = mix(1.613, 1.672, i / 14);
      return [brow(geo, head, y) + 0.003, y, 0, i ? 0.6 : 1.5];
    });
    if (!saree) put(beads(chain, 0.0036), gold, { to: onHead, cast: false });
    yield;
    const bindi = put(new THREE.SphereGeometry(0.0043, 14, 10), gem("#C8102E"), { to: onHead, cast: false });
    bindi.position.set(brow(geo, head, 1.583) - 0.0005, 1.583, 0);
    bindi.scale.set(0.35, 1, 1);
    yield;
    const bun = put(bunGeometry(), keep(new THREE.MeshStandardMaterial({ color: "#2B201E", roughness: 0.44 })), { to: onHead });
    const seat = new THREE.Object3D();
    seat.position.set(-0.062, 1.66, 0);
    seat.rotation.set(0.1, 0, 0.75);
    seat.updateMatrix();
    bun.position.copy(seat.position);
    bun.rotation.copy(seat.rotation);
    bun.scale.setScalar(0.053);
    yield;
    const r = seeded(9);
    const buds = Array.from({ length: 78 }, (_, i) => {
      const a = (i / 26) * TAU + r() * 0.1;
      const k = Math.floor(i / 26);
      const q = V(Math.cos(a) * (0.055 + k * 0.004), -0.02 - k * 0.0062 + r() * 0.003, Math.sin(a) * (0.055 + k * 0.004)).applyMatrix4(seat.matrix);
      return [q.x, q.y, q.z, 0.8 + r() * 0.4];
    });
    put(beads(buds, 0.0062, () => new THREE.IcosahedronGeometry(1, 1)), keep(new THREE.MeshStandardMaterial({ color: "#FFFDF4", roughness: 0.75, emissive: "#6A6048", emissiveIntensity: 0.25 })), { to: onHead, cast: false });
    yield;
  } else {
    const suit = outfit === "suit";
    const top = part("top");
    top.visible = suit;
    if (suit) {
      top.color.set("#F4F5FA");
      shirtFront(top);
    }
    part("bottom").color.set(suit ? "#141A3E" : "#E9DCC0");
    part("shoes").color.set(suit ? "#3A2A26" : "#B98A48");
    const main = suit
      ? fabric(wool(), { sheen: 0.3, sheenColor: new THREE.Color("#8E9CE0") })
      : fabric(brocade());
      yield;
    const work = fabric(trim(suit ? "#141B44" : "#8E1230"));
    yield;
    const waist = 0.99;
    const lowR = suit ? null : (th) => 0.255 + 0.035 * Math.abs(Math.cos(th));
    const hem = suit ? 0.8 : 0.5;
    // cloth hangs from the chest instead of following every curve below it
    const torso = (y, th) => {
      const near = body.at(y, th) + (suit ? 0.017 : 0.015);
      return y < 1.31 ? Math.max(near, body.at(1.31, th) + 0.013 - (suit ? 0.1 : 0.13) * (1.31 - y)) : near;
    };
    const surf = (y, th) => {
      const near = torso(y, th);
      if (y > waist) return near;
      const t = (waist - y) / (waist - hem);
      if (suit) return Math.max(near, torso(waist, th) + 0.03 * t);
      return Math.max(near, mix(torso(waist, th), lowR(th), t ** 1.15)) + 0.009 * t * Math.cos(th * 11 + 0.6);
    };
    const neck = 1.499;
    // cloth climbs from the pit of the throat to the back of the neck
    const rise = (th) => 0.034 * smooth(Math.abs(Math.atan2(Math.sin(th), Math.cos(th))), 0.2, 1.4);
    /** Something standing round the neck: `h` high, from the angle `from` round to the other side. */
    const collar = (h, off, from, m, reps = 5) =>
      put(
        sheet(80, 5, (u, v) => {
          const th = mix(from, TAU - from, u);
          const y = neck - 0.007 + rise(th) + v * h;
          const rr = body.at(y, th) + mix(off[0], off[1], v);
          return [AXIS + Math.cos(th) * rr, y, Math.sin(th) * rr, u * reps, v];
        }),
        m,
      );
    const edge = suit
      ? (y) => (y > 1.11 ? 0.62 * ((y - 1.11) / (neck - 1.11)) ** 1.05 + 0.012 : 0.012 + 0.5 * Math.max(0, (0.93 - y) / 0.13) ** 2)
      : (y) => (y > 0.88 ? 0.006 : 0.006 + 0.17 * ((0.88 - y) / 0.38) ** 1.2);
    outer = surf;
    put(coat(surf, { top: neck, hem, edge, rise }), main);
    yield;
    // sleeves, set into the shoulder, with a cuff at the wrist
    for (const i of [0, 1]) {
      const out = i ? -1 : 1;
      const line = () => {
        const [s, e, w] = arm(i);
        const down = e.clone().sub(s).normalize();
        const fore = w.clone().sub(e).normalize();
        const end = w.clone().addScaledVector(fore, -0.012);
        return { fore, end, pts: [V(0.016, s.y + 0.02, out * 0.1), V(0.018, s.y + 0.015, out * 0.15), s.clone().addScaledVector(down, 0.012), s.clone().lerp(e, 0.6), e.clone().addScaledVector(down, -0.035), e.clone().addScaledVector(fore, 0.035), e.clone().lerp(w, 0.6), end] };
      };
      const fit = (t) => mix(0.05, mix(0.067, suit ? 0.045 : 0.042, smooth(t, 0.2, 1)), smooth(t, 0, 0.19));
      const cloth = put(sleeve(line().pts, fit), main);
      yield;
      const cuff = put(new THREE.CylinderGeometry(suit ? 0.041 : 0.0455, suit ? 0.041 : 0.0445, suit ? 0.022 : 0.05, 40, 1, true), suit ? keep(new THREE.MeshStandardMaterial({ color: "#F4F5FA", roughness: 0.7, side: THREE.DoubleSide })) : work);
      yield;
      let first = true;
      follow.push(() => {
        const { pts, fore, end } = line();
        cuff.position.copy(end).addScaledVector(fore, suit ? 0.009 : -0.018);
        cuff.quaternion.setFromUnitVectors(V(0, 1, 0), fore.clone().negate());
        if (first) return void (first = false);
        const now = sleeve(pts, fit);
        for (const k of ["position", "normal"]) {
          cloth.geometry.attributes[k].array.set(now.attributes[k].array);
          cloth.geometry.attributes[k].needsUpdate = true;
        }
      });
    }
    // strips laid along the front edges
    const strip = (from, to, wide, off, m, side, n = 40) =>
      put(
        sheet(4, n, (u, v) => {
          const y = mix(from, to, v);
          const a = edge(y) * side + side * (u * wide) / 0.13;
          const rr = surf(y, a) + off;
          return [AXIS + Math.cos(a) * rr, y, Math.sin(a) * rr, y * 9, u];
        }),
        m,
      );
    if (suit) {
      const satin = keep(new THREE.MeshPhysicalMaterial({ color: "#0E1330", roughness: 0.62, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color("#7F8EDC"), side: THREE.DoubleSide }));
      const shape = (y) => (y < 1.375 ? 0.004 + 0.072 * clamp((y - 1.108) / 0.267, 0, 1) ** 0.75 : mix(0.036, 0.05, smooth(y, 1.377, 1.392)));
      for (const s of [1, -1])
        put(
          sheet(5, 60, (u, v) => {
            const y = mix(neck - 0.004, 1.108, v);
            const a = s * (edge(y) + (u * shape(y)) / 0.135);
            const rr = surf(y, a) + 0.0035 + 0.004 * Math.sin(u * Math.PI);
            return [AXIS + Math.cos(a) * rr, y, Math.sin(a) * rr, u, v];
          }),
          satin,
        );
        yield;
      // the shirt's collar and a tie
      const white = keep(new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.75, side: THREE.DoubleSide }));
      collar(0.036, [0.008, 0.006], 0.13, white);
      yield;
      for (const s of [1, -1])
        put(sheet(16, 6, (u, v) => {
          const a = s * mix(0.12, 1.5, u);
          const y = neck + 0.03 + rise(a) - v * mix(0.056, 0.03, smooth(u, 0, 0.55));
          const rr = body.at(y, a) + 0.0085 + v * 0.009;
          return [AXIS + Math.cos(a) * rr, y, Math.sin(a) * rr, u, v];
        }), white);
        yield;
      const tie = keep(new THREE.MeshPhysicalMaterial({ color: "#A3163E", roughness: 0.42, sheen: 0.6, sheenColor: new THREE.Color("#FF9DB4"), side: THREE.DoubleSide }));
      put(sheet(6, 26, (u, v) => {
        const y = mix(1.488, 1.1, v);
        const z = (u - 0.5) * mix(0.03, 0.066, v ** 0.8);
        return [AXIS + (face(body.at, y, z, 1) ?? 0) + 0.004 + 0.0035 * Math.cos((u - 0.5) * Math.PI), y, z, u, v];
      }), tie);
      yield;
      const knot = put(new THREE.SphereGeometry(0.019, 20, 14), tie);
      knot.position.set(AXIS + body.at(1.496, 0) + 0.006, 1.496, 0);
      knot.scale.set(0.62, 1, 0.95);
      for (const y of [1.09, 1.0]) {
        const b = put(new THREE.CylinderGeometry(0.0095, 0.0095, 0.005, 24).rotateZ(Math.PI / 2), keep(new THREE.MeshStandardMaterial({ color: "#0E1330", roughness: 0.4 })));
        const a = 0.09;
        b.position.set(AXIS + Math.cos(a) * (surf(y, a) + 0.003), y, Math.sin(a) * (surf(y, a) + 0.003));
      }
      const on = (a, y, off) => V(AXIS + Math.cos(a) * (surf(y, a) + off), y, Math.sin(a) * (surf(y, a) + off));
      const square = put(new THREE.ConeGeometry(0.021, 0.036, 4), white);
      square.position.copy(on(-0.8, 1.29, 0.002));
      square.scale.set(0.24, 1, 1);
      const rose = put(beads(Array.from({ length: 13 }, (_, i) => [Math.cos(i * 2.4) * 0.0024 * Math.sqrt(i), Math.sin(i * 2.4) * 0.0024 * Math.sqrt(i), 0.004 - i * 0.0004]), 0.0056), gem("#D9284F", { emissiveIntensity: 0.05, roughness: 0.6 }));
      yield;
      rose.position.copy(on(-0.62, 1.335, 0.012));
      rose.rotation.y = Math.PI / 2 + 0.62;
    } else {
      strip(neck, hem, 0.03, 0.002, work, 1, 64);
      yield;
      strip(neck, 0.88, 0.0045, 0.004, gold, -1, 40);
      yield;
      put(sheet(132, 3, (u, v) => {
        const y = mix(hem + 0.042, hem - 0.001, v);
        const a = edge(y);
        const th = mix(a, TAU - a, u);
        const rr = surf(y, th) + 0.002;
        return [AXIS + Math.cos(th) * rr, y, Math.sin(th) * rr, u * 16, 1 - v];
      }), work);
      yield;
      collar(0.041, [0.017, 0.007], 0.06, work);
      yield;
      put(beads(Array.from({ length: 10 }, (_, i) => {
        const y = 1.468 - i * 0.058;
        return [AXIS + surf(y, 0.035) + 0.006, y, 0.006];
      }), 0.0074), gold);
      yield;
      // slippers instead of shoes, over close-fitting ankles
      part("shoes").visible = false;
      const gilt = fabric(trim("#A3163E"));
      yield;
      for (const i of [0, 1]) {
        const foot = put(jutti(), gilt);
        foot.position.set(...p.ankles[i]);
        foot.rotation.y = i ? 0.09 : -0.09;
        put(new THREE.CylinderGeometry(0.043, 0.037, 0.11, 24, 1, true).translate(p.ankles[i][0] - 0.004, p.ankles[i][1] + 0.05, p.ankles[i][2]), part("bottom"));
        yield;
      }
      // strings of pearls
      for (const [low, w] of [[1.28, 0.062], [1.235, 0.074], [1.185, 0.086]]) put(beads(haar({ at: surf }, { low, wide: w, top: 1.478, off: 0.007, n: 54 }), 0.0046), pearl, { cast: false });
      yield;
      put(drape({ at: (y, th) => surf(y, th), top: body.top }, null, { side: 1, at: 0.112, front: 0.62, back: 0.55, wide: [0.072, 0.165], pleats: 4, thick: 0.013 }), fabric(pallu("#A3163E", "#7A0C2C", { end: 220 })));
      yield;
      // the safa, with its fan, its tail and a brooch
      const wound = fabric(safaCloth());
      yield;
      put(safa(), wound, { to: onHead });
      yield;
      const fan = put(turra(), wound, { to: onHead });
      yield;
      fan.position.set(0.03, 1.812, -0.03);
      fan.rotation.set(-0.34, 0.12, 0);
      put(sheet(8, 26, (u, v) => {
        const z = (u - 0.5) * mix(0.07, 0.13, v) + 0.012 * Math.sin(v * 5);
        return [-0.098 - 0.03 * Math.sin(Math.min(1, v * 1.5) * Math.PI * 0.5) - 0.012 * v + 0.007 * Math.cos(u * TAU * 2), mix(1.72, 1.2, v), z, u, v * 4];
      }), wound, { to: onHead });
      yield;
      const [bx, by] = [0.193, 1.752];
      put(beads([[bx, by, 0, 2.1], ...Array.from({ length: 10 }, (_, i) => [bx, by + Math.sin((i / 10) * TAU) * 0.0215, Math.cos((i / 10) * TAU) * 0.0175, 0.62])], 0.0068), gold, { to: onHead, cast: false });
      yield;
      put(beads([[bx + 0.011, by, 0]], 0.0092), gem("#0E9A6C"), { to: onHead, cast: false });
      yield;
      put(beads(Array.from({ length: 7 }, (_, i) => [bx - 0.002, by - 0.03 - i * 0.0052, (i % 2 ? 1 : -1) * 0.002 * (i > 0)]), 0.0026), pearl, { to: onHead, cast: false });
      yield;
      const barb = sheet(14, 44, (u, v) => {
        const s = (u - 0.5) * 2;
        const w = 0.021 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.06)) ** 0.7 * (0.8 + 0.2 * Math.cos(v * 150 + Math.abs(s) * 3));
        return [-0.034 * v * v + Math.abs(s) * 0.004, v * 0.118 - Math.abs(s) * 0.012, s * w + 0.02 * v * v, u, v];
      });
      const plume = put(barb, keep(new THREE.MeshStandardMaterial({ color: "#FFF9EF", roughness: 0.95, side: THREE.DoubleSide, emissive: "#FFE9C8", emissiveIntensity: 0.12 })), { to: onHead, cast: false });
      yield;
      plume.position.set(bx - 0.004, by + 0.016, 0);
    }
  }

  for (const f of follow) {
    f();
    yield;
  }
  const sway = { x: 0, v: 0, was: null };
  const want = { ...EASY[outfit], ...pose };
  return {
    root,
    surf: (y, th) => outer(y, th),
    fall: below && ((y, th) => (y < 1.02 ? below(y, th) : 0)),
    /** Moves the hands, the head or the look; the sleeves and bangles go with them. */
    reach(now) {
      Object.assign(want, now);
      const { elbows, wrists, palms, neck } = stand(head, want);
      Object.assign(p, { elbows, wrists, palms, neck, curl: want.curl, fingers: want.fingers });
      follow.forEach((f) => f());
    },
    lifter,
    body,
    pose: p,
    /** Breathing, a slow look round, and skirts that lag behind a turn. */
    tick(t, dt, turn = 0) {
      const calm = want.calm ?? 1;
      p.face = [(want.look?.[0] ?? 0) + Math.sin(t * 0.5) * 0.09 * calm, (want.look?.[1] ?? 0) + Math.sin(t * 0.37 + 1) * 0.02];
      lifter.pose({ id: "free" }, p, Math.sin(t * 1.5) * 0.006);
      onHead.matrix.copy(lifter.M.head);
      onHead.matrixWorldNeedsUpdate = true;
      const speed = sway.was === null ? 0 : (turn - sway.was) / Math.max(dt, 0.001);
      sway.was = turn;
      sway.v += (-90 * sway.x - 7 * sway.v - speed * 2.2) * dt;
      sway.x += sway.v * dt;
      swing.forEach((m) => (m.rotation.y = clamp(sway.x, -0.4, 0.4)));
      clock.value = t * 0.7;
    },
    dispose() {
      lifter.dispose();
      geo.dispose();
      junk.forEach((x) => x?.dispose?.());
    },
  };
}
