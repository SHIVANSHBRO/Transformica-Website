// The thyroid and what it sits on, modelled in code: the gland with its two
// lobes round the windpipe, the voice box above, the vessels that feed it, and
// the wings of light it's drawn with on /thyroid. x runs across, y up, z to the
// front; one lobe is 2 tall. Shapes are simplified, but where things sit is right.
import * as THREE from "three";
import { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paint, reshape } from "./shapes.js";
import { seeded } from "./shell.jsx";

const smooth = THREE.MathUtils.smoothstep;
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const noise = (seed) => new SimplexNoise({ random: seeded(seed) });
const PIPE = { r: 0.4, z: -0.36 }; // the windpipe's radius, and how far behind the gland its middle is

/* ─── the gland ────────────────────────────────────────────────────────── */
export function* glandGeometry(detail = 1) {
  const n = noise(23);
  const deep = new THREE.Color("#7E1634");
  const mid = new THREE.Color("#C93A55");
  const pale = new THREE.Color("#FFA0A4");
  const heights = [];
  const lobe = function* (s) {
    const g = new THREE.SphereGeometry(1, Math.round(72 * detail), Math.round(60 * detail));
    yield* reshape(g, (p) => {
      const t = (p.y + 1) / 2;
      const slim = smooth(t, 0.22, 1);
      // small lobules, like a bunch of very small grapes under a skin
      const bump = 1 - Math.abs(n.noise3d(p.x * 3.1 + s * 5, p.y * 3.1, p.z * 3.1)) * 1.5;
      const fine = n.noise3d(p.x * 8 + s * 3, p.y * 8, p.z * 8);
      const k = 1 + 0.075 * bump + 0.025 * fine;
      let x = p.x * (0.47 - 0.26 * slim) * k + 0.66 + 0.1 * t - 0.12 * (1 - t) * (1 - t);
      const y = p.y * (1 + 0.02 * bump) - 0.06;
      let z = p.z * (0.37 - 0.17 * slim) * k - 0.16 - 0.16 * t;
      // the inner side lies flat against the windpipe
      const d = Math.hypot(x, z - PIPE.z);
      const min = PIPE.r + 0.035;
      if (d < min) {
        x *= min / d;
        z = PIPE.z + (z - PIPE.z) * (min / d);
      }
      p.set(x * s, y, z);
      heights.push(bump);
    });
    if (s < 0) flip(g);
    return g;
  };
  const lobes = [yield* lobe(1), yield* lobe(-1)];
  const bridge = yield* reshape(new THREE.SphereGeometry(1, Math.round(60 * detail), Math.round(32 * detail)), (p) => {
    const bump = 1 - Math.abs(n.noise3d(p.x * 4, p.y * 2.4 + 7, p.z * 2.4)) * 1.5;
    const a = p.x * 1.12; // wraps round the front of the pipe
    const r = PIPE.r + 0.1 + p.z * 0.1 * (1 + 0.1 * bump);
    p.set(Math.sin(a) * r, p.y * (0.25 + 0.05 * p.x * p.x) - 0.34, PIPE.z + Math.cos(a) * r);
    heights.push(bump);
  });
  const g = mergeGeometries([...lobes, bridge]);
  g.deleteAttribute("uv");
  g.computeVertexNormals();
  yield;
  return yield* paint(g, (c, p, i) => {
    const h = heights[i];
    c.copy(deep).lerp(mid, smooth(h, -0.5, 0.5)).lerp(pale, smooth(h, 0.55, 1) * 0.5);
  });
}
/** Turns a shape inside out after mirroring it. */
function flip(g) {
  const ix = g.index;
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i);
    ix.setX(i, ix.getX(i + 1));
    ix.setX(i + 1, a);
  }
  return g;
}

/* ─── the pipe and the voice box ───────────────────────────────────────── */
/** Rings of cartilage, open at the back, from under the voice box down to `bottom`. */
export function pipeGeometry(bottom = -2.6) {
  const rings = [];
  for (let y = 0.72, i = 0; y > bottom; y -= 0.27, i++) {
    const g = new THREE.TorusGeometry(PIPE.r, 0.085, 12, 48, Math.PI * 1.55);
    g.rotateZ(-Math.PI * 0.275).rotateX(-Math.PI / 2).rotateY(Math.PI).scale(1, 1.08, 1);
    // each a little uneven, as real ones are
    g.rotateZ(Math.sin(i * 2.3) * 0.035).translate(0, y, PIPE.z);
    rings.push(g);
  }
  const m = mergeGeometries(rings);
  rings.forEach((g) => g.dispose());
  return m;
}
export const pipeWall = (bottom = -2.6) => new THREE.CylinderGeometry(PIPE.r * 0.97, PIPE.r * 0.97, 0.95 - bottom, 40, 1, true).translate(0, (0.95 + bottom) / 2, PIPE.z);

/** The shield of the voice box, with its notch, and the ring under it. */
export function voiceBoxGeometry() {
  const plate = new THREE.PlaneGeometry(2, 1, 40, 18);
  const at = plate.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [u, w] = [at.getX(i), at.getY(i) + 0.5]; // u -1 … 1 across, w 0 … 1 up
    const a = u * 1.35;
    const r = 0.5 + 0.09 * w - 0.05 * u * u;
    const ridge = 0.16 * Math.exp(-((u / 0.16) ** 2)) * smooth(w, 0.1, 0.85);
    const notch = 0.26 * Math.exp(-((u / 0.2) ** 2)) * smooth(w, 0.72, 1);
    const horn = 0.3 * smooth(Math.abs(u), 0.8, 1) * (w > 0.5 ? smooth(w, 0.6, 1) : -smooth(1 - w, 0.6, 1) * 0.55);
    at.setXYZ(i, Math.sin(a) * r, 1.02 + w * 0.68 - notch + horn, PIPE.z + Math.cos(a) * r + ridge);
  }
  plate.deleteAttribute("uv");
  plate.computeVertexNormals();
  const ring = new THREE.TorusGeometry(0.44, 0.1, 14, 56).rotateX(Math.PI / 2 - 0.12).scale(1, 1.25, 1).translate(0, 0.9, PIPE.z);
  ring.deleteAttribute("uv");
  const bone = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-0.62, 2.12, -0.62), v(-0.5, 2.03, -0.1), v(-0.2, 1.98, 0.16), v(0, 1.97, 0.2), v(0.2, 1.98, 0.16), v(0.5, 2.03, -0.1), v(0.62, 2.12, -0.62)]), 60, 0.075, 12);
  bone.deleteAttribute("uv");
  const m = mergeGeometries([plate, ring, bone]);
  [plate, ring, bone].forEach((g) => g.dispose());
  return m;
}

/* ─── the vessels ──────────────────────────────────────────────────────── */
/** { red, blue }: the arteries up the neck with their branches over each lobe, and the veins beside them. */
export function* vesselGeometry({ top = 3, bottom = -2.8, trunks = true } = {}) {
  const tube = (pts, r, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v(...p))), seg, r, 10);
  const red = [];
  const blue = [];
  for (const s of [1, -1]) {
    yield;
    if (trunks) red.push(tube([[1.18 * s, bottom, -0.6], [1.2 * s, -1, -0.62], [1.22 * s, 0.4, -0.66], [1.26 * s, 1.5, -0.7], [1.3 * s, top, -0.72]], 0.13, 60));
    if (trunks) blue.push(tube([[1.5 * s, bottom, -0.56], [1.52 * s, -0.6, -0.58], [1.56 * s, 0.8, -0.66], [1.6 * s, top, -0.74]], 0.17, 60));
    // down from the big artery to the top of the lobe, then out over it
    red.push(tube([[1.24 * s, 1.75, -0.6], [1.06 * s, 1.9, -0.42], [0.92 * s, 1.6, -0.24], [0.84 * s, 1.1, -0.16], [0.8 * s, 0.78, -0.1]], 0.05));
    red.push(tube([[0.8 * s, 0.78, -0.1], [0.7 * s, 0.42, 0.11], [0.56 * s, 0.02, 0.225], [0.5 * s, -0.3, 0.24]], 0.03));
    red.push(tube([[0.8 * s, 0.78, -0.1], [0.92 * s, 0.4, 0.07], [0.94 * s, -0.05, 0.165], [0.82 * s, -0.5, 0.18]], 0.03));
    red.push(tube([[0.94 * s, -0.05, 0.165], [1.04 * s, -0.3, 0.09], [1.02 * s, -0.55, 0.05]], 0.02));
    // up from below
    red.push(tube([[1.2 * s, -1.2, -0.6], [1.0 * s, -1.3, -0.34], [0.84 * s, -1.02, -0.02], [0.74 * s, -0.78, 0.09]], 0.045));
    blue.push(tube([[0.34 * s, -0.5, 0.16], [0.42 * s, -0.95, 0.1], [0.3 * s, -1.6, 0.06], [0.24 * s, bottom, 0]], 0.05));
    blue.push(tube([[0.7 * s, 0.12, 0.2], [0.98 * s, 0.14, 0.06], [1.3 * s, 0.24, -0.34], [1.5 * s, 0.3, -0.56]], 0.036));
  }
  const join = (list) => {
    const m = mergeGeometries(list);
    list.forEach((g) => g.dispose());
    return m;
  };
  return { red: join(red), blue: join(blue) };
}

/* ─── wings of light ───────────────────────────────────────────────────── */
const EDGE = {
  upper: [[0.05, -0.1], [0.5, 0.5, 0.85, 1.75, 1.75, 1.82], [2.45, 1.86, 2.55, 1.1, 2.25, 0.5], [1.98, -0.02, 1.2, -0.32, 0.05, -0.3]],
  lower: [[0.05, -0.15], [0.9, -0.12, 1.85, -0.4, 1.72, -1.05], [1.6, -1.72, 0.85, -1.75, 0.5, -1.2], [0.28, -0.85, 0.12, -0.6, 0.05, -0.42]],
};
/** One wing as rings round its root, with how far each point is towards the edge in `aEdge` (0 … 1). */
function wing(kind) {
  const s = new THREE.Shape();
  const [from, ...curves] = EDGE[kind];
  s.moveTo(...from);
  curves.forEach((c) => s.bezierCurveTo(...c));
  const N = 110;
  const R = 26;
  const edge = s.getSpacedPoints(N).slice(0, N);
  const root = new THREE.Vector2(kind === "upper" ? 0.5 : 0.42, kind === "upper" ? 0.16 : -0.42);
  const pos = [];
  const out = [];
  const uv = [];
  const index = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j < N; j++) {
    const k = i / R;
    const x = root.x + (edge[j].x - root.x) * k;
    const y = root.y + (edge[j].y - root.y) * k;
    pos.push(x, y, Math.min(1, Math.hypot(x, y * 0.8) / 2.5) ** 2 * 0.5);
    out.push(k);
    uv.push(j / N, Math.hypot(x, y * 0.86) / 2.6);
    if (i < R) {
      const [a, b] = [i * N + j, i * N + ((j + 1) % N)];
      index.push(a, a + N, b, b, a + N, b + N);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aEdge", new THREE.Float32BufferAttribute(out, 1));
  g.setAttribute("aRay", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}
/** Both wings of one side; mirror the mesh for the other. */
export function wingGeometry() {
  const m = mergeGeometries([wing("upper"), wing("lower").translate(0, 0, -0.03)]);
  return m;
}
/** uLit: how bright (0 … 1). uBeat: runs from 0 to 1 along the wing with each beat. */
export const wingMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uLit: { value: 1 }, uBeat: { value: 0 }, uTime: { value: 0 }, uNear: { value: new THREE.Color("#7A5CFF") }, uMid: { value: new THREE.Color("#4C8DFF") }, uFar: { value: new THREE.Color("#4FE3B4") } },
    vertexShader: "attribute float aEdge; attribute vec2 aRay; varying float vE; varying vec2 vR; varying vec2 vP; void main(){ vE = aEdge; vR = aRay; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying float vE; varying vec2 vR; varying vec2 vP; uniform float uLit, uBeat, uTime; uniform vec3 uNear, uMid, uFar;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
      void main(){
        float far = clamp(vR.y, 0.0, 1.0);
        // veins run from the root to the margin, bend a little, and fork before they get there
        float a = vR.x * 15.0 + sin(vE * 3.0 + vR.x * 20.0) * 0.16;
        float off = abs(fract(a) - 0.5);
        float split = max(0.0, vE - 0.6) * 0.62;
        float thin = mix(0.05, 0.026, vE);
        float vein = smoothstep(thin, thin * 0.25, abs(off - split)) * smoothstep(0.02, 0.2, vE);
        // the margin: a darker band with a row of lights in it
        float band = smoothstep(0.8, 0.86, vE);
        vec2 cell = vec2(fract(vR.x * 30.0) - 0.5, (vE - 0.915) / 0.055);
        float lamps = smoothstep(0.5, 0.12, length(cell * vec2(1.5, 0.75)));
        float rim = smoothstep(0.975, 1.0, vE) * smoothstep(0.14, 0.32, far);
        // fine scales, like dust catching the light
        float dust = step(0.955, hash(floor(vP * 46.0))) * (0.5 + 0.5 * sin(uTime * 2.4 + hash(floor(vP * 46.0) + 3.0) * 40.0));
        float body = (0.2 + 0.2 * smoothstep(0.0, 0.8, vE)) * (1.0 - band * 0.72);
        float wave = exp(-pow((far - uBeat * 1.3) / 0.11, 2.0)) * (1.0 - uBeat * 0.7);
        vec3 hue = mix(mix(uNear, uMid, smoothstep(0.05, 0.5, far)), uFar, smoothstep(0.42, 0.95, far));
        vec3 c = hue * (body + vein * 0.42 * (1.0 - band) + rim * 0.95 + dust * 0.4 + wave * 0.42) + mix(hue, vec3(1.0), 0.45) * lamps * band * 0.85 + vec3(1.0) * wave * 0.05;
        gl_FragColor = vec4(c * uLit, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

/* ─── the heart and the gut, for the openings ──────────────────────────── */
/** A heart about 2 tall, tipped as it sits in the chest: { muscle, vessels }. */
export function* heartGeometry() {
  const n = noise(41);
  const groove = [];
  const g = yield* reshape(new THREE.SphereGeometry(1, 64, 48), (p) => {
    const t = (p.y + 1) / 2;
    const w = 0.42 + 0.44 * smooth(t, 0, 0.72);
    // the seam between the two sides runs down the front
    const seam = Math.exp(-(((p.x + 0.18 - 0.3 * p.y) / 0.085) ** 2)) * smooth(p.z, 0, 0.4);
    const cross = Math.exp(-(((p.y - 0.42 - p.x * 0.12) / 0.09) ** 2));
    const k = 1 - 0.035 * seam - 0.04 * cross + 0.022 * n.noise3d(p.x * 3, p.y * 3, p.z * 3);
    groove.push(Math.max(seam, cross));
    p.set(p.x * w * 1.12 * k - 0.16 * (1 - t) ** 2, p.y * 0.98, p.z * w * 0.86 * k);
  });
  const ear = (x, s) => new THREE.SphereGeometry(0.34, 28, 20).scale(1.05, 0.8, 0.8).translate(x, 0.72, 0.1 * s);
  const parts = [g, ear(0.52, 1), ear(-0.5, -1)];
  parts.forEach((x) => x.deleteAttribute("uv"));
  const muscle = mergeGeometries(parts);
  muscle.computeVertexNormals();
  yield;
  const [red, dark, fat] = [new THREE.Color("#C5303C"), new THREE.Color("#7C1526"), new THREE.Color("#F2B57E")];
  yield* paint(muscle, (c, q, i) => c.copy(red).lerp(dark, 0.35 * smooth(-q.y, 0, 0.9)).lerp(fat, (groove[i] ?? 0) * 0.34));
  const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => v(...q))), 48, r, 16);
  const arch = tube([[0.02, 0.7, 0.1], [0.0, 1.2, 0.12], [0.1, 1.55, 0.04], [0.42, 1.62, -0.16], [0.62, 1.3, -0.34], [0.62, 0.4, -0.5]], 0.17);
  const lung = tube([[-0.02, 0.66, 0.28], [0.12, 1.0, 0.3], [0.36, 1.22, 0.1], [0.74, 1.24, -0.1]], 0.15);
  const cava = tube([[-0.46, 0.7, -0.08], [-0.5, 1.2, -0.08], [-0.5, 1.75, -0.08]], 0.13);
  yield;
  // the vessels that run over the heart itself
  const over = [
    [[0.3, 0.52, 0.52], [0.0, 0.3, 0.78], [-0.16, -0.1, 0.72], [-0.26, -0.55, 0.5], [-0.24, -0.86, 0.22]],
    [[-0.04, 0.22, 0.79], [0.22, 0.02, 0.76], [0.38, -0.28, 0.56]],
    [[-0.14, -0.06, 0.735], [0.06, -0.3, 0.68], [0.12, -0.55, 0.5]],
    [[-0.12, 0.1, 0.77], [-0.4, -0.06, 0.62], [-0.52, -0.3, 0.4]],
    [[0.34, 0.5, 0.52], [0.66, 0.36, 0.38], [0.82, 0.1, 0.1]],
  ].map((pts, i) => tube(pts, i ? 0.022 : 0.032));
  yield;
  const ups = [[0.06, 1.55], [0.22, 1.64], [0.38, 1.6]].map(([x, y], i) => tube([[x, y, 0], [x - 0.03 + i * 0.03, y + 0.3, -0.02], [x - 0.06 + i * 0.07, y + 0.56, -0.02]], 0.06));
  return { muscle, red: mergeGeometries([arch, ...ups, ...over]), blue: mergeGeometries([lung, cava]) };
}

/** The large bowel round the outside and the small one folded inside it, about 2 across: { large, small }. */
export function* gutGeometry() {
  const large = new THREE.CatmullRomCurve3([[-0.72, -0.82, 0.02], [-0.82, -0.3, 0], [-0.84, 0.3, -0.06], [-0.72, 0.66, 0], [-0.3, 0.56, 0.14], [0.2, 0.5, 0.18], [0.64, 0.7, 0.06], [0.84, 0.4, -0.08], [0.84, -0.2, -0.06], [0.72, -0.66, 0], [0.4, -0.82, 0.06], [0.16, -0.7, -0.02], [0.03, -0.98, -0.1], [0, -1.24, -0.12]].map((p) => v(...p)));
  const swell = function* (curve, seg, r, times, depth) {
    const g = new THREE.TubeGeometry(curve, seg, 1, 24);
    yield;
    const at = g.attributes.position;
    const [c, p] = [v(0, 0, 0), v(0, 0, 0)];
    for (let i = 0; i <= seg; i++) {
      curve.getPointAt(i / seg, c);
      const k = r * (1 - depth * (0.5 - 0.5 * Math.cos((i / seg) * Math.PI * 2 * times)) ** 3) * (1 - 0.25 * (i / seg));
      for (let j = 0; j <= 24; j++) {
        const q = i * 25 + j;
        p.fromBufferAttribute(at, q).sub(c).multiplyScalar(k).add(c);
        at.setXYZ(q, p.x, p.y, p.z);
      }
      if (i % 16 === 15) yield;
    }
    g.computeVertexNormals();
    yield;
    return g;
  };
  const coils = [];
  for (let row = 0; row < 6; row++) {
    const y = 0.3 - row * 0.21;
    const s = row % 2 ? -1 : 1;
    for (let k = -3; k <= 3; k++) coils.push(v(s * k * 0.165 * (1 - Math.max(0, row - 3) * 0.16), y + Math.sin(k * 2.2 + row) * 0.05, 0.16 + 0.09 * Math.cos(k * 1.7 + row * 1.3)));
  }
  const small = new THREE.CatmullRomCurve3(coils);
  return { large: yield* swell(large, 420, 0.165, 24, 0.34), small: yield* swell(small, 520, 0.098, 90, 0.12), path: large };
}
