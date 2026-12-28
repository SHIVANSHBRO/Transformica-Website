// The wedding mandap: carved pillars wound with marigolds, a draped canopy,
// strings of flowers with bells, a curtain of fairy lights, and a stage with
// steps. MandapScene stands the couple in it; AisleScene ends at it.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Loom, TAU, dots, flower, mango, sheet, temple } from "./dress.js";
import { Bed, GREEN, ORANGE, PINK, RED, WHITE, YELLOW } from "./flowers.js";
import { seeded } from "./shell.jsx";

const mix = (a, b, t) => a + (b - a) * t;
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;
export const W = 1.24; // half the width between the pillars
export const D = 0.8; // half the depth
export const H = 2.36; // how high the pillars are
export const STEP = 0.13; // each step of the stage

/* ─── pictures on cloth, stone and clay ────────────────────────────────── */
function carpet() {
  const [w, h] = [1024, 768];
  const L = new Loom(w, h, "#6A0A28", { rough: 0.95 });
  L.wash("#7E0F2E", 86, 86, w - 172, h - 172);
  L.thread((g) => {
    for (const [d, t] of [[14, 12], [36, 3], [74, 3], [88, 7]]) {
      g.lineWidth = t;
      g.strokeRect(d, d, w - d * 2, h - d * 2);
    }
    for (let i = 0; i < 24; i++) for (const y of [55, h - 55]) flower(g, 60 + i * 39.3, y, 14, 6);
    for (let i = 1; i < 17; i++) for (const x of [55, w - 55]) flower(g, x, 55 + i * 38.7, 14, 6);
    for (const [x, y, a] of [[150, 150, -0.8], [w - 150, 150, 0.8], [150, h - 150, -2.3], [w - 150, h - 150, 2.3]]) mango(g, x, y, 58, a);
    g.save();
    g.translate(w / 2, h / 2);
    for (const [r, n, s] of [[170, 24, 13], [118, 16, 20], [62, 8, 26]]) for (let i = 0; i < n; i++) flower(g, Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, s, 6, i);
    flower(g, 0, 0, 40, 10);
    g.lineWidth = 4;
    for (const r of [194, 144, 92]) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    }
    g.restore();
  }, { metal: 0.6, rough: 0.55 });
  return L.done(false);
}
/** Flowers carved and gilded along the edge of a step. */
function riser() {
  const [w, h] = [512, 128];
  const L = new Loom(w, h, "#F6E9D2", { rough: 0.45 });
  L.thread((g) => {
    g.fillRect(0, 0, w, 12);
    g.fillRect(0, h - 14, w, 14);
    for (let i = 0; i < 4; i++) {
      flower(g, (i + 0.5) * 128, h / 2, 34, 8);
      g.lineWidth = 5;
      g.beginPath();
      g.arc(i * 128, h / 2, 26, 0, TAU);
      g.arc(i * 128 + 128, h / 2, 26, 0, TAU);
      g.stroke();
      flower(g, i * 128, h / 2, 14, 5);
    }
    flower(g, w, h / 2, 14, 5);
  });
  return L.done("both");
}
function curtainCloth() {
  const [w, h] = [512, 1024];
  const L = new Loom(w, h, "#6B1238", { rough: 0.7 });
  const run = L.sheets[0].createLinearGradient(0, 0, 0, h);
  run.addColorStop(0, "rgba(255,150,120,.2)");
  run.addColorStop(0.55, "rgba(120,10,60,.1)");
  run.addColorStop(1, "rgba(40,0,40,.55)");
  L.sheets[0].fillStyle = run;
  L.sheets[0].fillRect(0, 0, w, h);
  L.thread((g) => {
    for (const [y, t] of [[h - 10, 14], [h - 40, 4], [h - 130, 5]]) g.fillRect(0, y - t / 2, w, t);
    temple(g, w, h - 134, 32, 8);
    for (let i = 0; i < 4; i++) mango(g, (i + 0.5) * 128, h - 84, 34, 0.1, i % 2 ? -1 : 1);
    for (let r = 0; r < 10; r++) for (let i = 0; i < 4; i++) flower(g, (i + (r % 2 ? 0.75 : 0.25)) * 128, 40 + r * 84, 12, 5, r);
  }, { metal: 0.8 });
  return L.done("both");
}
/** A flat floor drawing: rings of petals in powder colours. */
export function rangoli() {
  const s = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d");
  g.translate(s / 2, s / 2);
  const ring = (n, r, long, wide, ink, edge) => {
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((i / n) * TAU);
      g.beginPath();
      g.moveTo(0, -r);
      g.bezierCurveTo(wide, -r - long * 0.35, wide * 0.7, -r - long * 0.8, 0, -r - long);
      g.bezierCurveTo(-wide * 0.7, -r - long * 0.8, -wide, -r - long * 0.35, 0, -r);
      g.fillStyle = ink;
      g.fill();
      if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = 7;
        g.stroke();
      }
      g.restore();
    }
  };
  const band = (r, w, ink) => {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.strokeStyle = ink;
    g.lineWidth = w;
    g.stroke();
  };
  ring(16, 370, 130, 74, "#E0447A", "#FFF4DE");
  ring(16, 380, 80, 36, "#FFC83D");
  band(362, 26, "#FFF4DE");
  band(362, 12, "#F2811D");
  ring(24, 262, 92, 34, "#F2811D", "#FFF4DE");
  band(250, 18, "#1C9C6B");
  ring(12, 130, 112, 60, "#C8204F", "#FFF4DE");
  ring(12, 140, 60, 26, "#FFC83D");
  band(120, 14, "#FFF4DE");
  ring(8, 14, 98, 46, "#FFB02E", "#FFF4DE");
  g.beginPath();
  g.arc(0, 0, 30, 0, TAU);
  g.fillStyle = "#C8204F";
  g.fill();
  // it is powder: let grains of the floor show
  const r = seeded(5);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 2600; i++) {
    g.globalAlpha = 0.35 + r() * 0.5;
    g.fillRect((r() - 0.5) * s, (r() - 0.5) * s, 2 + r() * 2, 2 + r() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** A painted clay pot: one strip wrapped round it. */
function clay() {
  const [w, h] = [512, 256];
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = "#C8432B";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#8E1238";
  g.fillRect(0, 78, w, 100);
  g.fillStyle = g.strokeStyle = "#FFE9BE";
  for (const y of [66, 78, 178, 190]) g.fillRect(0, y - 3, w, 6);
  dots(g, 0, w, 52, 18, 4);
  dots(g, 0, w, 204, 18, 4);
  for (let i = 0; i < 6; i++) flower(g, (i + 0.5) * (w / 6), 128, 32, 8);
  g.fillStyle = "#FFC83D";
  for (let i = 0; i <= 6; i++) flower(g, i * (w / 6), 128, 15, 5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/* ─── light ────────────────────────────────────────────────────────────── */
/** Fairy lights: warm points that twinkle, each in its own time. */
export function fairy(points, size = 0.05, color = "#FFD08A") {
  const g = new THREE.BufferGeometry();
  const r = seeded(31);
  g.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
  g.setAttribute("seed", new THREE.Float32BufferAttribute(points.map(() => r()), 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uSize: { value: size }, uInk: { value: new THREE.Color(color) }, uOn: { value: 1 }, uPx: { value: 800 } },
    vertexShader: `attribute float seed; varying float vOn; uniform float uT, uSize, uPx;
      void main() {
        vOn = 0.55 + 0.45 * sin(uT * (0.8 + seed * 2.2) + seed * 40.0);
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * p;
        gl_PointSize = uSize * uPx * projectionMatrix[1][1] / -p.z * (0.8 + seed * 0.5);
      }`,
    fragmentShader: `varying float vOn; uniform vec3 uInk; uniform float uOn;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 2.6) * 0.75 + smoothstep(0.26, 0.12, d);
        gl_FragColor = vec4(mix(uInk, vec3(1.0, 0.97, 0.88), smoothstep(0.3, 0.05, d)) * (0.45 + 0.75 * vOn), a * uOn);
      }`,
  });
  const mesh = new THREE.Points(g, m);
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (gl) => (m.uniforms.uPx.value = gl.domElement.height * 0.5);
  return mesh;
}
/** Many small flames that always face the viewer: [x, y, z, size] each. */
export function flames(max) {
  const base = new THREE.PlaneGeometry(1, 1.7);
  base.translate(0, 0.62, 0);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.attributes.position = base.attributes.position;
  g.attributes.uv = base.attributes.uv;
  const spot = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  spot.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("spot", spot);
  g.instanceCount = max;
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 } },
    vertexShader: `attribute vec4 spot; varying vec2 vUv; varying float vSeed; uniform float uT;
      void main() {
        vUv = uv; vSeed = fract(spot.x * 7.13 + spot.z * 3.7) * 10.0;
        vec4 c = modelViewMatrix * vec4(spot.xyz, 1.0);
        vec2 q = position.xy * spot.w;
        q.x += sin(uT * 5.0 + vSeed * 6.0) * 0.1 * uv.y * uv.y * spot.w;
        q.y *= 1.0 + 0.12 * sin(uT * 11.0 + vSeed * 9.0);
        c.xy += q;
        gl_Position = projectionMatrix * c;
      }`,
    fragmentShader: `varying vec2 vUv; varying float vSeed;
      void main() {
        vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
        float w = 0.62 * pow(max(0.0, 1.0 - p.y), 0.72) * smoothstep(-0.05, 0.28, p.y);
        float body = smoothstep(w, w * 0.35, abs(p.x));
        float core = smoothstep(w * 0.62, 0.0, abs(p.x)) * smoothstep(0.75, 0.1, p.y);
        float halo = exp(-dot(vec2(p.x, (p.y - 0.36) * 1.5), vec2(p.x, (p.y - 0.36) * 1.5)) * 5.5) * 0.42;
        vec3 ink = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.9, 0.55), core);
        gl_FragColor = vec4(ink * (body + halo), body * 0.95 + halo);
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  base.dispose();
  return { mesh, spot, tick: (t) => (m.uniforms.uT.value = t) };
}
/** A larger fire: a few crossed sheets of moving flame. */
export function fire(size = 0.3) {
  const g = mergeGeometries([0, 1, 2].map((i) => new THREE.PlaneGeometry(1, 1.5).translate(0, 0.72, 0).rotateY((i * Math.PI) / 3)));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 } },
    vertexShader: "varying vec2 vUv; varying float vSide; void main() { vUv = uv; vSide = atan(position.z, position.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vUv; varying float vSide; uniform float uT;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
        float n = noise(vec2(p.x * 2.6 + floor(vSide * 2.0), p.y * 2.4 - uT * 2.6)) * 0.62 + noise(vec2(p.x * 6.0, p.y * 5.0 - uT * 4.4)) * 0.38;
        float w = 0.78 * pow(max(0.0, 1.0 - p.y), 0.85) * smoothstep(0.0, 0.16, p.y + 0.05);
        float f = smoothstep(0.0, 0.42, w - abs(p.x) - (1.0 - n) * (0.18 + p.y * 0.62) + 0.14);
        vec3 ink = mix(vec3(0.95, 0.2, 0.03), vec3(1.0, 0.62, 0.12), smoothstep(0.1, 0.6, f));
        ink = mix(ink, vec3(1.0, 0.93, 0.62), smoothstep(0.62, 1.0, f) * (1.0 - p.y * 0.8));
        gl_FragColor = vec4(ink, f * 0.62);
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.scale.setScalar(size);
  mesh.renderOrder = 4;
  return { mesh, tick: (t) => (m.uniforms.uT.value = t) };
}

/* ─── wood, stone and metal ────────────────────────────────────────────── */
const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** A box with its edges taken off. */
function slab(w, h, d, r = 0.02) {
  const s = new THREE.Shape();
  const [x, z] = [w / 2 - r, d / 2 - r];
  s.moveTo(-x, -z - r);
  s.lineTo(x, -z - r);
  s.absarc(x, -z, r, -Math.PI / 2, 0);
  s.absarc(x, z, r, 0, Math.PI / 2);
  s.absarc(-x, z, r, Math.PI / 2, Math.PI);
  s.absarc(-x, -z, r, Math.PI, Math.PI * 1.5);
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2);
}
const pot = () => lathe([[0, 0], [0.05, 0.002], [0.098, 0.03], [0.122, 0.078], [0.116, 0.12], [0.082, 0.152], [0.056, 0.166], [0.058, 0.176], [0.078, 0.186], [0.08, 0.192], [0.06, 0.192]], 40);
const bell = () => mergeGeometries([lathe([[0, 0.03], [0.006, 0.029], [0.012, 0.022], [0.016, 0.01], [0.022, 0.0], [0.0185, -0.001]], 16), new THREE.SphereGeometry(0.0062, 8, 6).translate(0, -0.004, 0)]);
export const diya = () => lathe([[0, 0], [0.024, 0.001], [0.04, 0.012], [0.05, 0.03], [0.047, 0.031], [0.036, 0.018], [0, 0.014]], 20);

/** The strings along the front: how far each hangs down. */
const fall = (x) => 0.2 + 0.56 * Math.abs(x) ** 2.4;

/**
 * Builds it all. `rich` adds what only shows up close: the pots, leaves,
 * bells and swinging strings. The floor of the stage is y = 0 and it faces +z.
 */
export function buildMandap({ rich = true } = {}) {
  const root = new THREE.Group();
  const junk = [];
  const keep = (x) => (junk.push(x), x);
  const put = (g, m, { cast = true, take = true } = {}) => {
    const mesh = new THREE.Mesh(keep(g), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = take;
    root.add(mesh);
    return mesh;
  };
  const woven = (maps, more) => {
    maps.forEach(keep);
    return keep(new THREE.MeshStandardMaterial({ map: maps[0], metalnessMap: maps[1], roughnessMap: maps[1], metalness: 1, roughness: 1, side: THREE.DoubleSide, ...more }));
  };
  const gold = keep(new THREE.MeshStandardMaterial({ color: "#EFB64A", metalness: 0.95, roughness: 0.25 }));
  const ivory = keep(new THREE.MeshStandardMaterial({ color: "#FFF1DA", roughness: 0.34 }));

  /* the stage and its steps */
  const top = new THREE.Vector2(W * 2 + 0.62, D * 2 + 0.92);
  const mat = put(new THREE.PlaneGeometry(top.x - 0.1, top.y - 0.1).rotateX(-Math.PI / 2).translate(0, 0.002, 0.12), woven(carpet()), { cast: false });
  mat.renderOrder = 1;
  const side = woven(riser());
  const steps = [];
  for (let k = 0; k < 2; k++) {
    const [w, d] = [top.x + k * 0.56, top.y + k * 0.5];
    const g = slab(w, STEP - 0.008, d, 0.05).translate(0, -STEP * (k + 1), 0.12 + k * 0.05);
    // the picture runs round the edge, one pattern every 40 cm
    const [p, n, uv] = [g.attributes.position, g.attributes.normal, g.attributes.uv];
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i)) / 0.5, n.getY(i) > 0.5 ? 0.845 : (p.getY(i) + STEP * (k + 1)) / STEP);
    steps.push(g);
  }
  put(mergeGeometries(steps), side);
  steps.forEach((g) => g.dispose());

  /* four pillars */
  const posts = [[-W, D], [W, D], [-W, -D], [W, -D]];
  const stone = [];
  const rings = [];
  for (const [x, z] of posts) {
    stone.push(lathe([[0, 0], [0.088, 0], [0.088, 0.1], [0.07, 0.12], [0.07, 0.2], [0.046, 0.25], [0.043, 0.5], [0.046, 1.2], [0.041, 2.0], [0.05, H - 0.16], [0.07, H - 0.1], [0.075, H]], 20).translate(x, 0, z));
    for (const [y, r, t] of [[0.1, 0.086, 0.014], [0.22, 0.062, 0.017], [0.27, 0.05, 0.011], [H - 0.2, 0.053, 0.014], [H - 0.11, 0.072, 0.015]]) rings.push(new THREE.TorusGeometry(r, t, 10, 26).rotateX(Math.PI / 2).translate(x, y, z));
  }
  // beams on top of them
  for (const z of [D, -D]) rings.push(new THREE.BoxGeometry(W * 2 + 0.1, 0.05, 0.05).translate(0, H + 0.01, z).toNonIndexed());
  for (const x of [W, -W]) rings.push(new THREE.BoxGeometry(0.05, 0.05, D * 2).translate(x, H + 0.01, 0).toNonIndexed());
  put(mergeGeometries(stone), ivory);
  put(mergeGeometries(rings.map((g) => (g.index ? g.toNonIndexed() : g))), gold);
  [...stone, ...rings].forEach((g) => g.dispose());

  /* cloth: a ceiling gathered in the middle, swags in front, gathered curtains at the sides */
  const silk = keep(new THREE.MeshStandardMaterial({ color: "#FFDCC2", roughness: 0.62, side: THREE.DoubleSide, emissive: "#7A3A20", emissiveIntensity: 0.3 }));
  put(
    sheet(144, 12, (u, v) => {
      const a = u * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const edge = Math.min(W / Math.max(1e-4, Math.abs(c)), D / Math.max(1e-4, Math.abs(s)));
      const r = mix(0.06, edge, v);
      const y = H + 0.05 - 0.26 * Math.sin(Math.PI * v ** 0.8) + 0.1 * (1 - v) + Math.cos(a * 28) * 0.013 * (1 - v * 0.6) * smooth(v, 0, 0.2);
      return [c * r, y, s * r, u * 8, v];
    }),
    silk,
    { cast: false },
  );
  const wine = keep(new THREE.MeshStandardMaterial({ color: "#C01C48", roughness: 0.38, side: THREE.DoubleSide, emissive: "#5A0A24", emissiveIntensity: 0.3 }));
  const cloths = [];
  const lace = [];
  // swags: cloth hanging in curves between points along the front
  for (const [x0, x1, drop, z] of [[-W, -W * 0.34, 0.36, D + 0.05], [W * 0.34, W, 0.36, D + 0.05], [-W * 0.4, W * 0.4, 0.27, D + 0.075]]) {
    const at = (u, v) => {
      const sag = Math.sin(Math.PI * u) ** 0.85;
      const y = H - 0.02 - sag * mix(0.05, drop, v ** 0.9);
      return [mix(x0, x1, u), y, z + 0.035 * Math.sin(v * 15 + u * 1.6) * sag * (0.4 + v * 0.6) + 0.03 * sag, u * 4, v];
    };
    cloths.push(sheet(40, 24, at));
    lace.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => new THREE.Vector3(...at(i / 21, 1)))), 60, 0.0075, 6).toNonIndexed());
  }
  put(mergeGeometries(cloths), wine);
  put(mergeGeometries(lace), gold, { cast: false });
  [...cloths, ...lace].forEach((g) => g.dispose());
  // the curtains, tied back at the waist
  const TIE = 1.02;
  const tied = [];
  for (const [i, [x, z]] of posts.entries()) {
    const out = Math.sign(x);
    if (!rich && z < 0) continue;
    tied.push(
      sheet(56, 40, (u, v) => {
        const y = mix(H, 0.03, v);
        const near = Math.exp(-(((y - TIE) / 0.2) ** 2));
        const wide = y > TIE ? mix(0.075, 0.42, smooth(y, TIE, H)) : mix(0.075, 0.2, smooth(TIE - y, 0, TIE));
        const mid = x + out * (y > TIE ? mix(0.045, 0.24, smooth(y, TIE, H) ** 1.4) : 0.05 + 0.05 * smooth(TIE - y, 0, TIE));
        const f = Math.cos(u * TAU * 7 + i) * mix(0.03, 0.012, near);
        return [mid + (u - 0.5) * wide, y, z + (z > 0 ? -0.1 : 0.06) + f, u * 2, v * 4];
      }),
    );
  }
  put(mergeGeometries(tied), silk);
  tied.forEach((g) => g.dispose());
  const ties = posts.filter(([, z]) => rich || z > 0).map(([x, z]) => new THREE.TorusGeometry(0.046, 0.012, 8, 22).rotateX(Math.PI / 2).scale(1, 1, 0.8).translate(x + Math.sign(x) * 0.05, TIE, z + (z > 0 ? -0.1 : 0.06)));
  put(mergeGeometries(ties), gold);
  ties.forEach((g) => g.dispose());
  // the curtain behind, with lights on it
  const [behind, orm] = curtainCloth();
  behind.repeat.set(5, 1);
  orm.repeat.set(5, 1);
  put(
    sheet(180, 6, (u, v) => {
      const f = Math.cos(u * TAU * 22) * 0.03 + Math.cos(u * TAU * 9 + 1) * 0.012;
      return [mix(-W, W, u), mix(H, 0.01, v), -D - 0.05 + f * (0.6 + 0.4 * v), u, 1 - v];
    }),
    woven([behind, orm]),
    { cast: false },
  );
  const lights = [];
  const r = seeded(13);
  const rows = rich ? 17 : 11;
  for (let i = 0; i < rows; i++) {
    const n = rich ? 15 : 9;
    for (let k = 0; k < n; k++) lights.push([mix(-W + 0.08, W - 0.08, i / (rows - 1)) + (r() - 0.5) * 0.02, H - 0.12 - ((k + (i % 2) * 0.5) / n) * 2.05, -D + 0.05]);
  }
  const twinkle = fairy(lights, 0.05);
  root.add(twinkle);

  /* flowers */
  const beds = {
    marigold: new Bed("marigold", 1200),
    rose: new Bed("rose", 420),
    jasmine: new Bed("jasmine", 1400),
    leaf: new Bed("leaf", 260),
  };
  // wound up the pillars, with jasmine between
  const winds = 4.2;
  for (const [x, z] of posts) {
    if (!rich && z < 0) continue;
    const n = rich ? 74 : 44;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const a = k * TAU * winds + x;
      const y = mix(0.34, H - 0.28, k);
      const q = [Math.cos(a), 0.12, Math.sin(a)];
      beds.marigold.add([x + q[0] * 0.066, y, z + q[2] * 0.066], (rich ? 0.066 : 0.09) * (0.92 + r() * 0.16), Math.floor(i / 6) % 2 ? YELLOW : ORANGE, q);
      if (rich)
        for (const o of [-0.25, 0.25]) {
          const b = a + Math.PI + o;
          beds.jasmine.add([x + Math.cos(b) * 0.052, y + o * 0.04, z + Math.sin(b) * 0.052], 0.022, WHITE, [Math.cos(b), 0, Math.sin(b)]);
        }
    }
    // bunches at the foot and the head of each
    for (const [y0, rad, m] of rich ? [[0.12, 0.15, 30], [H - 0.1, 0.17, 34]] : [[0.12, 0.17, 12], [H - 0.1, 0.18, 14]])
      for (let i = 0; i < m; i++) {
        const [a, e] = [i * 2.39996, 1 - (i / m) * 1.55];
        const c = Math.sqrt(Math.max(0, 1 - e * e));
        const d = [Math.cos(a) * c, e * 0.8, Math.sin(a) * c];
        const kind = i % 3 === 0 ? "marigold" : "rose";
        beds[kind].add([x + d[0] * rad, y0 + d[1] * rad * 0.8, z + d[2] * rad], (kind === "rose" ? 0.105 : 0.095) * (rich ? 1 : 1.5) * (0.85 + r() * 0.3), kind === "rose" ? (i % 2 ? RED : PINK) : YELLOW, d);
      }
  }
  // a thick border along the top
  const run = (ax, az, bx, bz, n, look) => {
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      for (let row = 0; row < 3; row++) {
        const [x, z] = [mix(ax, bx, k), mix(az, bz, k)];
        const y = H + 0.075 - row * 0.062 + (r() - 0.5) * 0.02;
        const pick = (i + row * 2) % 5;
        const kind = pick === 1 || pick === 3 ? "rose" : "marigold";
        const out = [look[0] + (r() - 0.5) * 0.7, 0.5 - row * 0.45, look[1] + (r() - 0.5) * 0.7];
        const push = row === 1 ? 0.085 : 0.062;
        beds[kind].add([x + look[0] * push, y, z + look[1] * push], (kind === "rose" ? 0.1 : 0.094) * (0.88 + r() * 0.26) * (rich ? 1 : 1.35), kind === "rose" ? (pick === 1 ? RED : PINK) : row === 0 ? YELLOW : ORANGE, out);
      }
      if (rich && i % 2 === 0) {
        const [x, z] = [mix(ax, bx, k), mix(az, bz, k)];
        beds.leaf.hang([x + look[0] * 0.07, H + 0.12, z + look[1] * 0.07], [Math.atan2(look[0], look[1]) + (r() - 0.5) * 0.9, 1.0 + r() * 0.5, (r() - 0.5) * 0.9], 0.15 + r() * 0.03, GREEN);
      }
    }
  };
  const [front, flank] = rich ? [34, 18] : [18, 9];
  run(-W, D, W, D, front, [0, 1]);
  run(-W, -D, -W, D, flank, [-1, 0]);
  run(W, D, W, -D, flank, [1, 0]);

  // strings that hang along the front, each with a bell at its end
  const strings = [];
  const bells = [];
  if (rich) {
    const n = 21;
    for (let i = 0; i < n; i++) {
      const x = mix(-W + 0.12, W - 0.12, i / (n - 1));
      const long = fall(x / W) * (i % 2 ? 0.74 : 1);
      const s = { x, z: D + 0.1 + (i % 2) * 0.02, long, phase: i * 0.55, at: [], buds: [] };
      const m = Math.max(3, Math.round(long / 0.05));
      for (let k = 0; k < m; k++) s.at.push([beds.marigold.add([x, H - 0.1 - k * 0.05, s.z], 0.054, Math.floor(k / 3) % 2 ? YELLOW : ORANGE, [Math.sin(k * 2.1) * 0.7, 0, 1]), 0.05 * k]);
      for (let k = 0; k < 3; k++) s.buds.push([beds.jasmine.add([x, H, s.z], 0.024, WHITE), 0.05 * m - 0.012 + k * 0.019]);
      strings.push(s);
    }
    const g = keep(bell());
    const many = new THREE.InstancedMesh(g, gold, n);
    many.frustumCulled = false;
    root.add(many);
    bells.push(many);
    // mango leaves between them
    for (let i = 0; i < 44; i++) beds.leaf.hang([mix(-W, W, (i + 0.5) / 44), H - 0.085, D + 0.06], [(r() - 0.5) * 0.7, 0.1 + r() * 0.1, (r() - 0.5) * 0.2], 0.15 + 0.02 * r(), GREEN);
  }
  // flowers along the front edge of the stage, in small curves
  if (rich) {
    const [fz, half] = [D + 0.58, top.x / 2];
    const curves = 7;
    for (let c = 0; c < curves; c++)
      for (let i = 0; i < 13; i++) {
        const k = i / 12;
        const x = mix(-half + 0.05, half - 0.05, (c + k) / curves);
        beds.marigold.add([x, -0.018 - 0.07 * Math.sin(Math.PI * k), fz + 0.012], 0.042, i === 0 || i === 12 ? RED : c % 2 ? ORANGE : YELLOW, [0, 0.2, 1]);
      }
  }
  for (const b of Object.values(beds)) {
    b.mesh.castShadow = false;
    b.mesh.receiveShadow = false;
    root.add(b.done());
  }

  /* pots stacked by the front pillars */
  if (rich) {
    const paint = keep(clay());
    const m = keep(new THREE.MeshStandardMaterial({ map: paint, roughness: 0.45, side: THREE.DoubleSide }));
    const list = [];
    const tops = [];
    for (const s of [-1, 1]) {
      let y = 0;
      for (const k of [1, 0.78, 0.6]) {
        list.push(pot().scale(k, k, k).rotateY(s * 0.6 + k * 4).translate(s * (W + 0.2), y, D + 0.33));
        y += 0.172 * k;
      }
      tops.push(new THREE.SphereGeometry(0.043, 20, 14).scale(1, 1.12, 1).translate(s * (W + 0.2), y + 0.05, D + 0.33));
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        beds.leaf.hang([s * (W + 0.2) + Math.cos(a) * 0.02, y + 0.012, D + 0.33 + Math.sin(a) * 0.02], [a, 2.25, 0, "YXZ"], 0.13, GREEN);
      }
    }
    put(mergeGeometries(list), m);
    put(mergeGeometries(tops), keep(new THREE.MeshStandardMaterial({ color: "#8A5A34", roughness: 0.9 })));
    [...list, ...tops].forEach((g) => g.dispose());
    beds.leaf.done();
  }

  const o = new THREE.Object3D();
  return {
    root,
    twinkle,
    tick(t) {
      twinkle.material.uniforms.uT.value = t;
      // the strings swing a little, the lower end the most
      strings.forEach((s, i) => {
        const a = Math.sin(t * 1.15 + s.phase) * 0.045 + Math.sin(t * 0.63 + s.phase * 2.3) * 0.03;
        const b = Math.sin(t * 0.9 + s.phase * 1.7) * 0.04;
        const place = (d) => [s.x + Math.sin(a * (0.5 + d)) * d, H - 0.1 - d, s.z + Math.sin(b * (0.5 + d)) * d];
        s.at.forEach(([id, d], k) => beds.marigold.set(id, place(d), 0.054, [Math.sin(k * 2.1) * 0.7, 0, 1]));
        s.buds.forEach(([id, d]) => beds.jasmine.set(id, place(d), 0.024));
        const d = s.buds[2][1] + 0.034;
        o.position.set(...place(d));
        o.rotation.set(b * 1.6, 0, a * 1.6);
        o.scale.setScalar(1);
        o.updateMatrix();
        bells[0].setMatrixAt(i, o.matrix);
      });
      if (strings.length) {
        beds.marigold.moved();
        beds.jasmine.moved();
        bells[0].instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      Object.values(beds).forEach((b) => b.dispose());
      bells.forEach((b) => b.dispose());
      twinkle.geometry.dispose();
      twinkle.material.dispose();
      junk.forEach((x) => x.dispose());
    },
  };
}
export { clamp, mix, smooth };
