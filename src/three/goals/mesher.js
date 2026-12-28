// Builds one big model out of thousands of small painted parts, fast: every
// part is written straight into the same lists, with its own colour, so a whole
// fairground costs a draw or two. `baking` adds the light of the lamps around it.
import * as THREE from "three";

const PALETTE = new Map();
/** A colour by its hex, worked out once. */
export const ink = (hex) => {
  if (hex.isColor) return hex;
  if (!PALETTE.has(hex)) PALETTE.set(hex, new THREE.Color(hex));
  return PALETTE.get(hex);
};

/** Simple shapes, about 1 across, made once and copied into place. */
const SHAPES = {
  ball: () => new THREE.SphereGeometry(1, 12, 9),
  fine: () => new THREE.SphereGeometry(1, 20, 14),
  dome: () => new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
  rod: () => new THREE.CylinderGeometry(1, 1, 1, 8),
  drum: () => new THREE.CylinderGeometry(1, 1, 1, 24),
  cone: () => new THREE.ConeGeometry(1, 1, 14),
  skirt: () => new THREE.CylinderGeometry(0.55, 1, 1, 12),
  box: () => new THREE.BoxGeometry(1, 1, 1),
};
const made = {};
const shape = (g) => (typeof g === "string" ? (made[g] ??= SHAPES[g]().toNonIndexed()) : g);

const M = new THREE.Matrix4();
const N = new THREE.Matrix3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const D = new THREE.Vector3();
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** The picture for timber (see `timberPicture` in fair.js) has this many boards, then a plain strip. */
export const BOARDS = 7;
const REPEAT = 2.2; // how much timber one picture covers, lengthways
const PLAIN = [0.5, 0.94];
// which edges of a bar make each of its four sides, and how much light that side gets
const SIDES = [[3, 2, 1.06], [1, 0, 0.7], [2, 1, 1], [0, 3, 0.9]];

const ROOM = 4096;
const twice = (list) => {
  const more = new Float32Array(list.length * 2);
  more.set(list);
  return more;
};

export class Mesher {
  /** `wave`: one more number for each point, such as how much an arm swings. `uv`: places on a picture as well;
   *  with "grain", bars get a board of the timber picture, are cut into lengths, and are darker near the ground. */
  constructor({ wave, uv } = {}) {
    this.count = 0;
    this.p = new Float32Array(3 * ROOM);
    this.n = new Float32Array(3 * ROOM);
    this.c = new Float32Array(3 * ROOM);
    this.x = wave ? new Float32Array(ROOM) : null;
    this.u = uv ? new Float32Array(2 * ROOM) : null;
    this.grain = uv === "grain";
    this.plain = Array.isArray(uv) ? uv : PLAIN;
    this.wave = 0;
    this.base = null; // moves everything that's added while it's set
    this.seed = 7;
  }
  next() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  /** One flat face of four corners, in order round it. */
  quad(a, b, c, d, color, shade = 1) {
    D.subVectors(b, a);
    S.subVectors(d, a);
    D.cross(S).normalize();
    const k = ink(color);
    for (const v of [a, b, c, a, c, d]) this.point(v.x, v.y, v.z, D.x, D.y, D.z, k.r * shade, k.g * shade, k.b * shade);
  }
  tri(a, b, c, color, shade = 1) {
    D.subVectors(b, a);
    S.subVectors(c, a);
    D.cross(S).normalize();
    const k = ink(color);
    for (const v of [a, b, c]) this.point(v.x, v.y, v.z, D.x, D.y, D.z, k.r * shade, k.g * shade, k.b * shade);
  }
  point(x, y, z, nx, ny, nz, r, g, b, u = this.plain[0], v = this.plain[1]) {
    const i = this.count++;
    if (i * 3 >= this.p.length) for (const k of ["p", "n", "c", "x", "u"]) if (this[k]) this[k] = twice(this[k]);
    const j = i * 3;
    this.p[j] = x;
    this.p[j + 1] = y;
    this.p[j + 2] = z;
    this.n[j] = nx;
    this.n[j + 1] = ny;
    this.n[j + 2] = nz;
    this.c[j] = r;
    this.c[j + 1] = g;
    this.c[j + 2] = b;
    if (this.x) this.x[i] = this.wave;
    if (this.u) {
      this.u[i * 2] = u;
      this.u[i * 2 + 1] = v;
    }
  }
  /** A squared timber from a to b, `w` across and `h` deep. */
  bar(a, b, w, h, color, shade = 1) {
    const d = B.subVectors(b, a);
    const long = d.length();
    d.divideScalar(long || 1);
    const side = (Math.abs(d.y) > 0.97 ? A.set(1, 0, 0) : A.crossVectors(d, UP)).normalize();
    const top = D.crossVectors(side, d).normalize();
    const k = ink(color);
    const cuts = this.grain ? Math.max(1, Math.round(long / 0.4)) : 1;
    const from = this.grain ? this.next() : 0;
    const board = this.grain ? Math.floor(this.next() * BOARDS) : 0;
    const [sx, sy, sz, tx, ty, tz, dx, dy, dz] = [side.x * w / 2, side.y * w / 2, side.z * w / 2, top.x * h / 2, top.y * h / 2, top.z * h / 2, d.x * long, d.y * long, d.z * long];
    // corner j of the bar's end, t of the way along it
    const at = (j, t, nx, ny, nz, g, u, v) => {
      const s = j === 1 || j === 2 ? 1 : -1;
      const o = j > 1 ? 1 : -1;
      const y = a.y + dy * t + sy * s + ty * o;
      const f = this.grain ? g * (0.62 + 0.38 * Math.min(1, Math.max(0, y) / 0.34)) : g;
      this.point(a.x + dx * t + sx * s + tx * o, y, a.z + dz * t + sz * s + tz * o, nx, ny, nz, k.r * f, k.g * f, k.b * f, u, v);
    };
    for (let f = 0; f < 4; f++) {
      const [i, j, light] = SIDES[f];
      const n = f < 2 ? top : side;
      const way = f % 2 ? -1 : 1;
      const [nx, ny, nz, g] = [n.x * way, n.y * way, n.z * way, shade * light];
      const v0 = this.grain ? ((board + f) % BOARDS) / (BOARDS + 1) + 0.008 : this.plain[1];
      const v1 = this.grain ? v0 + 1 / (BOARDS + 1) - 0.016 : v0;
      for (let c = 0; c < cuts; c++) {
        const [t0, t1] = [c / cuts, (c + 1) / cuts];
        const [u0, u1] = this.grain ? [from + (t0 * long) / REPEAT, from + (t1 * long) / REPEAT] : [this.plain[0], this.plain[0]];
        at(i, t0, nx, ny, nz, g, u0, v0);
        at(j, t0, nx, ny, nz, g, u0, v1);
        at(j, t1, nx, ny, nz, g, u1, v1);
        at(i, t0, nx, ny, nz, g, u0, v0);
        at(j, t1, nx, ny, nz, g, u1, v1);
        at(i, t1, nx, ny, nz, g, u1, v0);
      }
    }
    if (w < 0.02 && h < 0.02) return;
    for (const j of [0, 2, 1, 0, 3, 2]) at(j, 0, -d.x, -d.y, -d.z, shade * 0.72, this.plain[0], this.plain[1]);
    for (const j of [0, 1, 2, 0, 2, 3]) at(j, 1, d.x, d.y, d.z, shade * 0.72, this.plain[0], this.plain[1]);
  }
  /** A round bar from a to b. */
  pole(a, b, r, color, shade = 1, what = "rod") {
    D.subVectors(b, a);
    const long = D.length();
    Q.setFromUnitVectors(UP, D.normalize());
    M.compose(P.addVectors(a, b).multiplyScalar(0.5), Q, S.set(r, long, r));
    this.put(shape(what), color, shade);
  }
  /** A shape by name (or one of your own), placed, turned and sized. `tone(y)` can darken it from its foot (0) to its top (1). */
  add(what, at, size, color, { turn, shade = 1, tone } = {}) {
    Q.setFromEuler(turn ? E.set(...turn) : E.set(0, 0, 0));
    M.compose(P.set(...at), Q, typeof size === "number" ? S.setScalar(size) : S.set(...size));
    this.put(shape(what), color, shade, tone);
  }
  put(geo, color, shade, tone) {
    if (this.base) M.premultiply(this.base);
    N.getNormalMatrix(M);
    const pos = geo.attributes.position;
    const nor = geo.attributes.normal;
    const uv = this.u && geo.userData.uv ? geo.attributes.uv : null;
    const k = ink(color);
    const index = geo.index;
    const count = index ? index.count : pos.count;
    for (let j = 0; j < count; j++) {
      const i = index ? index.getX(j) : j;
      P.fromBufferAttribute(pos, i);
      const f = tone ? shade * tone(P.y + 0.5, P) : shade;
      P.applyMatrix4(M);
      D.fromBufferAttribute(nor, i).applyMatrix3(N).normalize();
      this.point(P.x, P.y, P.z, D.x, D.y, D.z, k.r * f, k.g * f, k.b * f, uv?.getX(i), uv?.getY(i));
    }
  }
  /** Runs a cross-section along a flat line: `edge` is its corners as [side, up], `at(t)` gives { p, n } (n is up from the line).
   *  `long`: the line's length, for timber. */
  sweep(at, steps, edge, color, { shade = () => 1, z = 0, long } = {}) {
    const k = ink(color);
    let before = null;
    for (let i = 0; i <= steps; i++) {
      const { p, n } = at(i / steps);
      const ring = edge.map(([s, u]) => [p.x + n.x * u, p.y + n.y * u, p.z + z + s]);
      if (before) for (let j = 0; j < edge.length; j++) {
        const o = (j + 1) % edge.length;
        const [side, up] = [edge[o][0] - edge[j][0], edge[o][1] - edge[j][1]];
        const l = Math.hypot(side, up);
        // the way this side faces: a quarter turn from its edge
        const [nz, nn] = [-up / l, side / l].map((v) => -v);
        const f = shade(j, i);
        const v0 = (j % BOARDS) / (BOARDS + 1) + 0.008;
        const put = (c, u, v) => this.point(...c, n.x * nn, n.y * nn, nz, k.r * f, k.g * f, k.b * f, ...(long ? [(u * long) / REPEAT, v0 + v * 0.109] : this.plain));
        const [t0, t1] = [(i - 1) / steps, i / steps];
        put(before[j], t0, 0), put(ring[j], t1, 0), put(ring[o], t1, 1), put(before[j], t0, 0), put(ring[o], t1, 1), put(before[o], t0, 1);
      }
      before = ring;
    }
  }
  done(lamps) {
    const g = new THREE.BufferGeometry();
    const f = (list, n) => new THREE.BufferAttribute(list.slice(0, this.count * n), n);
    g.setAttribute("position", f(this.p, 3));
    g.setAttribute("normal", f(this.n, 3));
    g.setAttribute("color", f(this.c, 3));
    if (this.x) g.setAttribute("wave", f(this.x, 1));
    if (this.u) g.setAttribute("uv", f(this.u, 2));
    this.p = this.n = this.c = this.x = this.u = null;
    if (lamps) for (const _ of baking(g, lamps));
    return g;
  }
}

/** Works out how much light each point gets from the lamps: [{ p, color, power, reach }]. It stops now and then, so the page can answer. */
export function* baking(g, lamps, name = "lamp") {
  const pos = g.attributes.position.array;
  const nor = g.attributes.normal.array;
  const out = new Float32Array(pos.length);
  const sky = name === "lamp"; // and the blue of the night from behind, on whatever faces it
  const list = lamps.map((l) => ({ x: l.p[0], y: l.p[1], z: l.p[2], c: ink(l.color), k: l.power, r: l.reach })).sort((a, b) => a.x - b.x);
  const far = Math.max(...list.map((l) => l.r));
  for (let i = 0; i < pos.length; i += 3) {
    if (i % 60000 === 59997) yield;
    const px = pos[i];
    if (sky) {
      const w = Math.max(0, nor[i] * 0.58 + nor[i + 1] * 0.41 - nor[i + 2] * 0.7) * 0.36;
      out[i] = w * 0.2;
      out[i + 1] = w * 0.46;
      out[i + 2] = w;
    }
    // the first lamp near enough, by halves
    let [lo, hi] = [0, list.length];
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (list[m].x < px - far) lo = m + 1;
      else hi = m;
    }
    for (; lo < list.length && list[lo].x <= px + far; lo++) {
      const l = list[lo];
      const [x, y, z] = [l.x - px, l.y - pos[i + 1], l.z - pos[i + 2]];
      const d2 = x * x + y * y + z * z;
      if (d2 > l.r * l.r) continue;
      const d = Math.sqrt(d2) + 1e-4;
      const face = 0.3 + 0.7 * Math.max(0, (x * nor[i] + y * nor[i + 1] + z * nor[i + 2]) / d);
      const w = (1 - d / l.r) ** 2 * face * l.k;
      out[i] += l.c.r * w;
      out[i + 1] += l.c.g * w;
      out[i + 2] += l.c.b * w;
    }
  }
  g.setAttribute(name, new THREE.BufferAttribute(out, 3));
  return g;
}

/** Makes a material use the colours of the parts and the baked light of the lamps.
 *  `wave`: the clock, for parts that swing. `cars`: { at: [place, place], inks: [colour, colour] } as uniforms, so
 *  the trains light what they pass, and leave the track lights on behind them. `leaf`: cut-out leaves. `fine`: a
 *  small repeating picture that adds texture up close. */
export function lit(material, { wave, cars, leaf, fine } = {}) {
  material.vertexColors = true;
  material.onBeforeCompile = (s) => {
    if (wave) s.uniforms.uTime = wave;
    if (cars) Object.assign(s.uniforms, { uCars: cars.at, uInks: cars.inks });
    if (fine) s.uniforms.uFine = { value: fine };
    s.vertexShader = `attribute vec3 lamp; varying vec3 vLamp;
${wave ? "attribute float wave; uniform float uTime;" : ""}
${cars ? "attribute vec3 led; varying vec3 vLed; varying vec3 vAt;" : ""}
${s.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
vLamp = lamp;
${wave ? "float swing = abs(wave); transformed.z += sin(uTime * 7.0 + wave * 900.0) * swing; transformed.x += cos(uTime * 5.0 + wave * 600.0) * swing * 0.6;" : ""}
${cars ? "vLed = led; vAt = (modelMatrix * vec4(transformed, 1.0)).xyz;" : ""}`,
    )}`;
    s.fragmentShader = `varying vec3 vLamp;
${fine ? "uniform sampler2D uFine;" : ""}
${cars ? "varying vec3 vLed; varying vec3 vAt; uniform vec3 uCars[2]; uniform vec3 uInks[2];" : ""}
${s.fragmentShader
      .replace("#include <map_fragment>", `#include <map_fragment>\n${leaf ? "diffuseColor.rgb /= max(texture2D(map, vMapUv).a, 0.1);" : ""}${fine ? "diffuseColor.rgb *= 0.35 + 1.3 * texture2D(uFine, vMapUv * vec2(34.0, 18.4)).rgb;" : ""}`)
      .replace("#include <normal_fragment_begin>", leaf ? "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;" : "#include <normal_fragment_begin>")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
vec3 warmth = vLamp;
${cars ? `warmth += vLed * smoothstep(-0.12, 0.3, uCars[0].x - vAt.x);
for (int i = 0; i < 2; i++) { float near = max(0.0, 1.0 - distance(vAt, uCars[i]) / 1.25); warmth += uInks[i] * near * near; }` : ""}
totalEmissiveRadiance += diffuseColor.rgb * warmth;`,
      )}`;
  };
  material.customProgramCacheKey = () => `lit-${!!wave}-${!!cars}-${!!leaf}-${!!fine}`;
  return material;
}
