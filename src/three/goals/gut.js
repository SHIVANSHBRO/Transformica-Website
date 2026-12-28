// The digestive system on the GLP-1 page: a stomach you can see into, the food
// pipe above it and the bowel below. Drawn as someone facing it sees it: x to
// the right, y up, z towards them. The stomach is about 1.6 units tall.
// Simplified for a general reader, but where things sit and join is right.
import * as THREE from "three";
import { paint, reshape, weld } from "./shapes.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const smooth = THREE.MathUtils.smoothstep;
const path = (...p) => new THREE.CatmullRomCurve3(p.map((q) => V(...q)));

/** Down the middle of the stomach, from its dome to the way out. */
const LINE = path([0.36, 0.86, 0], [0.46, 0.42, 0.03], [0.44, -0.02, 0.06], [0.26, -0.42, 0.08], [-0.1, -0.62, 0.08], [-0.44, -0.55, 0.04], [-0.66, -0.36, 0]);
const N = 160;
const LINE_AT = LINE.getSpacedPoints(N);
const WIDE = [[0, 0], [0.05, 0.21], [0.12, 0.33], [0.24, 0.405], [0.42, 0.39], [0.58, 0.345], [0.74, 0.285], [0.88, 0.185], [0.955, 0.105], [1, 0.085]];
const wide = (t) => {
  let i = 1;
  while (i < WIDE.length - 1 && WIDE[i][0] < t) i++;
  const [a, b] = [WIDE[i - 1], WIDE[i]];
  const k = (t - a[0]) / (b[0] - a[0]);
  // round at the dome, straight elsewhere
  return i === 1 ? b[1] * Math.sqrt(Math.max(0, 1 - (1 - k) ** 2)) : a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k);
};
const [tan, side, near] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];

/** A place inside the stomach: `t` from dome to way out, `a` round it, `k` 0 in the middle and 1 at the wall. */
export function inside(out, t, a, k) {
  const i = Math.min(N - 1, Math.max(0, Math.floor(t * N)));
  const [p, q] = [LINE_AT[i], LINE_AT[i + 1]];
  tan.subVectors(q, p).normalize();
  side.set(-tan.y, tan.x, 0).normalize();
  near.crossVectors(tan, side).normalize();
  const r = wide(Math.min(1, Math.max(0, t))) * k;
  return out
    .copy(p)
    .lerp(q, t * N - i)
    .addScaledVector(side, Math.cos(a) * r)
    .addScaledVector(near, Math.sin(a) * r);
}

/** The stomach's wall, with `uv` running along and around it. */
export function stomachGeometry(rows = 88, cols = 60, size = 1) {
  const pos = [];
  const uv = [];
  const index = [];
  const p = V(0, 0, 0);
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const t = i / rows;
      inside(p, t, (j / cols) * TAU, size);
      pos.push(p.x, p.y, p.z);
      uv.push(t, j / cols);
      if (i < rows && j < cols) {
        const a = i * (cols + 1) + j;
        index.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** The food pipe, joining the stomach just under its dome. */
export const PIPE = path([-0.04, 1.62, -0.04], [-0.03, 1.3, -0.03], [0.02, 1.02, -0.02], [0.16, 0.78, 0], [0.32, 0.62, 0.02]);
/** From the stomach's way out, round the first bend of the bowel. */
export const BEND = path([-0.63, -0.39, 0], [-0.8, -0.26, -0.02], [-0.98, -0.34, -0.05], [-1.02, -0.62, -0.08], [-0.92, -0.92, -0.1], [-0.66, -1.03, -0.08], [-0.46, -1.06, 0]);
/** The small bowel, folded back and forth. */
export const SMALL = (() => {
  const pts = [[-0.46, -1.06, 0]];
  for (let r = 0; r < 6; r++) {
    const y = -1.2 - r * 0.185;
    const way = r % 2 ? -1 : 1;
    for (let i = 0; i < 6; i++) {
      const x = way * (-0.5 + i * 0.2);
      pts.push([x * (1 - Math.abs(r - 2.5) * 0.035), y + Math.sin(i * 2.6 + r * 1.7) * 0.075, 0.1 + Math.cos(i * 2.2 + r * 2.3) * 0.13]);
    }
  }
  return path(...pts, [-0.6, -2.22, 0.02], [-0.78, -2.2, 0]);
})();
/** The large bowel: up one side, across and down the other. */
export const LARGE = path([-0.86, -2.3, 0], [-0.93, -2.0, 0.02], [-0.95, -1.6, 0.02], [-0.9, -1.22, 0.04], [-0.62, -1.02, 0.16], [-0.2, -1.1, 0.22], [0.24, -1.1, 0.22], [0.66, -0.98, 0.14], [0.92, -1.2, 0.02], [0.96, -1.62, 0], [0.92, -2.0, 0], [0.7, -2.3, 0.02], [0.36, -2.36, 0.06], [0.1, -2.52, 0.02], [0.08, -2.74, 0]);

/** A tube whose width can change along the way; `uv` runs along and around it. */
export function hose(line, long, around, width) {
  const g = new THREE.TubeGeometry(line, long, 1, around);
  const at = g.attributes.position;
  const p = V(0, 0, 0);
  for (let i = 0; i <= long; i++) {
    line.getPointAt(i / long, p);
    const r = width(i / long);
    for (let j = 0; j <= around; j++) {
      const n = i * (around + 1) + j;
      at.setXYZ(n, p.x + (at.getX(n) - p.x) * r, p.y + (at.getY(n) - p.y) * r, p.z + (at.getZ(n) - p.z) * r);
    }
  }
  g.computeVertexNormals();
  return g;
}
export const largeWidth = (t) => 0.15 * (1 - 0.32 * smooth(t, 0.7, 0.95)) * (0.84 + 0.2 * Math.abs(Math.sin(t * Math.PI * 21)) ** 0.7);

/** The small bowel as one solid, ringed coil. */
export function* smallGeometry() {
  const g = hose(SMALL, 420, 14, (t) => 0.092 * (1 + 0.07 * Math.sin(t * 480)));
  g.deleteAttribute("uv");
  const w = weld(g);
  yield;
  yield* reshape(w, () => {});
  const [light, deep] = [new THREE.Color("#FFB3A6"), new THREE.Color("#C9525F")];
  return yield* paint(w, (c, p, i) => c.copy(deep).lerp(light, 0.42 + 0.34 * smooth(p.z, -0.1, 0.3) + 0.14 * Math.sin(i * 0.21)));
}

const VERT = `varying vec3 vN; varying vec3 vE; varying vec2 vT; varying vec3 vW; uniform float uTime; uniform float uWave;
void main(){
  float squeeze = sin(uv.x * 15.0 - uTime * 2.2) * smoothstep(0.2, 0.75, uv.x) * uWave;
  vec3 at = position + normal * squeeze;
  vec4 w = modelMatrix * vec4(at, 1.0); vec4 m = viewMatrix * w;
  vN = normalize(normalMatrix * normal); vE = -m.xyz; vT = uv; vW = w.xyz;
  gl_Position = projectionMatrix * m;
}`;

/** A wall you can see through: clear in the middle, bright at the edge, with soft folds along it.
 *  `within` is for one inside a glass figure, which has to be drawn before the figure's own skin. */
export const membrane = ({ rim, deep, folds = 1, base = 0.1, within = false }) =>
  new THREE.ShaderMaterial({
    ...(within ? { transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : { transparent: true }),
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uRim: { value: new THREE.Color(rim) }, uDeep: { value: new THREE.Color(deep) }, uTime: { value: 0 }, uWave: { value: 0 }, uFolds: { value: folds }, uBase: { value: base }, uGlow: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: `varying vec3 vN; varying vec3 vE; varying vec2 vT; varying vec3 vW; uniform vec3 uRim; uniform vec3 uDeep; uniform float uTime; uniform float uFolds; uniform float uBase; uniform float uGlow;
void main(){
  vec3 n = normalize(vN); vec3 e = normalize(vE); if (dot(n, e) < 0.0) n = -n;
  float f = pow(1.0 - clamp(dot(n, e), 0.0, 1.0), 2.1);
  float shine = pow(max(0.0, dot(n, normalize(normalize(vec3(-0.45, 0.75, 0.5)) + e))), 46.0);
  float a = vT.y * 6.2831853;
  float fold = pow(0.5 + 0.5 * sin(a * 9.0 + sin(vT.x * 17.0) * 1.3), 6.0) * smoothstep(0.03, 0.2, vT.x) * smoothstep(1.0, 0.86, vT.x) * uFolds;
  vec3 c = uDeep * (0.35 + 0.5 * clamp(n.y * 0.5 + 0.5, 0.0, 1.0)) + uRim * (f * 1.25 + fold * 0.24 + uGlow * 0.35) + vec3(1.0) * shine * 0.85;
  gl_FragColor = vec4(c, clamp(uBase + f * 0.78 + fold * 0.1 + shine * 0.7 + uGlow * 0.16, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });

/** What's in the stomach, up to a level: the same shape as the wall, a little smaller. */
export const broth = (color, top) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTop: { value: new THREE.Color(top) }, uTime: { value: 0 }, uWave: { value: 0 }, uLevel: { value: 0 }, uSlosh: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: `varying vec3 vN; varying vec3 vE; varying vec2 vT; varying vec3 vW; uniform vec3 uColor; uniform vec3 uTop; uniform float uTime; uniform float uLevel; uniform float uSlosh;
void main(){
  float level = uLevel + (sin(vW.x * 7.0 + uTime * 3.1) * 0.5 + sin(vW.x * 3.0 - uTime * 2.3)) * 0.03 * (0.25 + uSlosh);
  if (vW.y > level) discard;
  vec3 n = normalize(vN); vec3 e = normalize(vE);
  bool back = !gl_FrontFacing;
  float f = pow(1.0 - abs(dot(n, e)), 1.6);
  float edge = smoothstep(0.035, 0.0, level - vW.y);
  vec3 c = back ? uTop : uColor * (0.62 + 0.5 * smoothstep(-0.8, 0.6, vW.y)) + uTop * f * 0.45;
  gl_FragColor = vec4(c + uTop * edge * 0.6, back ? 0.5 : 0.34 + f * 0.3 + edge * 0.35);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
