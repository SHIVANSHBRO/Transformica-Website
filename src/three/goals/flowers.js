// Wedding flowers: marigolds, roses, jasmine buds, mango leaves and loose
// petals, light enough to use by the hundred. `Bed` draws many of one kind at
// once, each with its own place, size and colour.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seeded } from "./shell.jsx";

export const ORANGE = ["#FF8416", "#FF9A24", "#FF7710", "#FFA733"];
export const YELLOW = ["#FFC52E", "#FFD24A", "#FFB81F", "#FFCB3B"];
export const RED = ["#C8102E", "#D91F3F", "#B00D2A", "#E0304C"];
export const PINK = ["#F0708F", "#F58CA5", "#E85A7E", "#FBA6B6"];
export const WHITE = ["#FFFBEF", "#FFF7E2", "#FFFFFF", "#FFF9EA"];
export const GREEN = ["#2F8F4A", "#3CA357", "#27803F", "#4BAF5F"];

/** Petals packed on a ball. Lit partly as a smooth ball, which keeps them soft. */
function head({ n, wide, long, notch, core, spread, shade, flat = 0.82, curl = 0.1 }) {
  const rnd = seeded(11);
  const pos = [];
  const nor = [];
  const col = [];
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const face = new THREE.Vector3();
  // root, two shoulders, and a tip with a notch in it
  const P = [[-0.5, 0, 0], [0.5, 0, 0], [-1, 0.62, -0.05], [1, 0.62, -0.05], [-0.62, 1, -0.02], [0, 1 - notch, curl], [0.62, 1, -0.02]];
  const T = [[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4], [3, 6, 5]];
  for (let i = 0; i < n; i++) {
    const z = 1 - (i / (n - 1)) * spread;
    const th = i * 2.39996;
    const rad = Math.sqrt(Math.max(0, 1 - z * z));
    dir.set(Math.cos(th) * rad, Math.sin(th) * rad, z);
    const out = Math.min(1, i / (n * 0.5));
    const s = (0.55 + out * 0.45) * (0.9 + rnd() * 0.2);
    q.setFromUnitVectors(up, dir).multiply(spin.setFromAxisAngle(up, th + rnd() * 0.8));
    const tilt = 0.5 - out * 0.1 + (rnd() - 0.5) * 0.3;
    const pts = P.map(([x, y, w]) => {
      v.set((x * wide * s) / 2, y * long * s, w * long);
      v.set(v.x, v.y * Math.cos(tilt) - v.z * Math.sin(tilt), v.y * Math.sin(tilt) + v.z * Math.cos(tilt)).applyQuaternion(q);
      return [v.x + dir.x * core, v.y + dir.y * core, (v.z + dir.z * core) * flat, y];
    });
    for (const t of T) {
      [a, b, c].forEach((p, k) => p.set(pts[t[k]][0], pts[t[k]][1], pts[t[k]][2]));
      face.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      // every petal shows its face to the outside
      const inward = face.dot(a.add(b).add(c)) < 0;
      if (inward) face.negate();
      for (const k of inward ? [t[0], t[2], t[1]] : t) {
        const p = pts[k];
        v.set(p[0], p[1], p[2]).normalize();
        pos.push(p[0], p[1], p[2]);
        nor.push(face.x * 0.4 + v.x * 0.6, face.y * 0.4 + v.y * 0.6, face.z * 0.4 + v.z * 0.6);
        const l = shade + (1 - shade) * THREE.MathUtils.smoothstep(p[3], 0.05, 0.95);
        col.push(l, l * (0.78 + 0.22 * p[3]), l * (0.8 + 0.2 * p[3]));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  // a dark heart, so no gap shows between the petals
  const heart = new THREE.IcosahedronGeometry(core * 1.16, 0);
  heart.deleteAttribute("uv");
  heart.scale(1, 1, flat);
  heart.setAttribute("color", new THREE.Float32BufferAttribute(new Array(heart.attributes.position.count * 3).fill(0).map((_, i) => [shade, shade * 0.72, shade * 0.6][i % 3]), 3));
  const m = mergeGeometries([g, heart]);
  g.dispose();
  heart.dispose();
  return m;
}
/** About one unit across, facing +z. */
export const marigold = (n = 28) => head({ n, wide: 0.36, long: 0.3, notch: 0.28, core: 0.24, spread: 1.7, shade: 0.5 });
/** One long petal wound round and round, dipping where each petal would end. */
export function rose() {
  const [nu, nv] = [34, 2];
  const pos = [];
  const col = [];
  const ix = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [u, v] = [i / nu, j / nv];
      const th = u * Math.PI * 2 * 3.3;
      const tip = Math.abs(Math.cos(th * 1.32 + 0.4)) ** 0.7;
      const r = 0.012 + 0.3 * u ** 0.9 + v * v * (0.085 + 0.08 * u) * (0.75 + 0.4 * tip);
      const z = 0.26 * v ** 0.7 * (1 - u * 0.55) + 0.09 * tip * v * u - 0.2 * u;
      pos.push(Math.cos(th) * r, Math.sin(th) * r, z);
      const l = 0.36 + 0.64 * v * (0.55 + 0.45 * tip);
      col.push(l, l, l);
      if (i < nu && j < nv) {
        const k = j * (nu + 1) + i;
        ix.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  // every turn shows its inside to the front
  for (let k = 0; k < ix.length; k += 3) {
    const [a, b, c] = [ix[k] * 3, ix[k + 1] * 3, ix[k + 2] * 3];
    const nz = (pos[b] - pos[a]) * (pos[c + 1] - pos[a + 1]) - (pos[b + 1] - pos[a + 1]) * (pos[c] - pos[a]);
    if (nz < 0) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]];
  }
  const back = pos.length / 3;
  pos.push(0, 0, -0.02);
  col.push(0.3, 0.3, 0.3);
  for (let i = 0; i <= 10; i++) {
    pos.push(Math.cos((i / 10) * 6.2832) * 0.3, Math.sin((i / 10) * 6.2832) * 0.3, -0.16);
    col.push(0.3, 0.3, 0.3);
    if (i) ix.push(back, back + i, back + i + 1);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  // lit from the front as a soft dome, with its folds on top of that
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.set(pos[i * 3] * 1.6, pos[i * 3 + 1] * 1.6, 0.6).normalize();
    v.multiplyScalar(0.72).add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(n.getZ(i) < 0 ? -0.28 : 0.28)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export const jasmine = () => {
  const g = new THREE.OctahedronGeometry(0.5, 1);
  g.deleteAttribute("uv");
  g.scale(0.82, 1.05, 0.82);
  g.attributes.normal.array.set(g.attributes.position.array.map((x) => x * 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3));
  return g;
};
/** A mango leaf hanging from the origin, one unit long. */
export function leaf() {
  const g = new THREE.PlaneGeometry(1, 1, 2, 5);
  const p = g.attributes.position;
  const col = [];
  for (let i = 0; i < p.count; i++) {
    const [x, k] = [p.getX(i) * 2, 0.5 - p.getY(i)];
    const w = 0.15 * Math.sin(Math.PI * Math.min(1, k * 0.93 + 0.04)) ** 0.75;
    p.setXYZ(i, x * w, -k, Math.abs(x) * 0.05 + 0.13 * Math.sin(k * 2.6));
    const l = 0.72 + 0.28 * Math.abs(x) - 0.12 * k;
    col.push(l, l, l);
  }
  g.deleteAttribute("uv");
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** One loose petal, cupped. */
export function petal() {
  const g = new THREE.PlaneGeometry(1, 1.25, 3, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i) * 2, p.getY(i) / 1.25 + 0.5];
    const w = 0.5 * Math.sin(Math.PI * (0.12 + y * 0.76)) ** 0.7;
    p.setXYZ(i, x * w, (y - 0.5) * 1.25, x * x * 0.16 + (y - 0.5) ** 2 * 0.7);
  }
  g.computeVertexNormals();
  return g;
}

const SHAPES = { marigold, rose, jasmine, leaf };
// one kind of material for all of them, so the graphics card prepares it once
const FACE = {
  marigold: { roughness: 0.75, emissive: "#7A2600", emissiveIntensity: 0.35 },
  rose: { roughness: 0.55, emissive: "#5A0A20", emissiveIntensity: 0.3 },
  jasmine: { roughness: 0.7, emissive: "#7A7058", emissiveIntensity: 0.35 },
  leaf: { roughness: 0.36 },
};

const o = new THREE.Object3D();
const Z = new THREE.Vector3(0, 0, 1);
const n0 = new THREE.Vector3();

/** Many flowers of one kind. `add` puts one down: a place, a size, a colour, and where it looks. */
export class Bed {
  constructor(kind, max, { shape } = {}) {
    this.kind = kind;
    this.n = 0;
    this.rnd = seeded(kind.length * 97 + max);
    this.mesh = new THREE.InstancedMesh(shape ?? SHAPES[kind](), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...FACE[kind] }), max);
    this.mesh.frustumCulled = false;
    this.ink = new THREE.Color();
    this.spin = new Float32Array(max);
  }
  add(p, size, color, look, roll) {
    const i = this.n++;
    this.spin[i] = roll ?? this.rnd() * 6.28;
    this.set(i, p, size, look);
    this.mesh.setColorAt(i, this.ink.set(Array.isArray(color) ? color[Math.floor(this.rnd() * color.length)] : color));
    return i;
  }
  set(i, p, size, look) {
    if (p.isVector3) o.position.copy(p);
    else o.position.set(p[0], p[1], p[2]);
    if (look) o.quaternion.setFromUnitVectors(Z, look.isVector3 ? n0.copy(look).normalize() : n0.set(look[0], look[1], look[2]).normalize());
    else o.quaternion.identity();
    o.rotateZ(this.spin[i]);
    o.scale.setScalar(size);
    o.updateMatrix();
    this.mesh.setMatrixAt(i, o.matrix);
  }
  /** Places one with turns of its own, for leaves. */
  turn(i, p, rot, size) {
    o.position.set(p[0], p[1], p[2]);
    o.rotation.set(rot[0], rot[1], rot[2], rot[3] ?? "YXZ");
    if (Array.isArray(size)) o.scale.set(...size);
    else o.scale.setScalar(size);
    o.updateMatrix();
    this.mesh.setMatrixAt(i, o.matrix);
  }
  hang(p, rot, size, color) {
    const i = this.n++;
    this.turn(i, p, rot, size);
    this.mesh.setColorAt(i, this.ink.set(Array.isArray(color) ? color[Math.floor(this.rnd() * color.length)] : color));
    return i;
  }
  done() {
    this.mesh.count = this.n;
    this.moved();
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    return this.mesh;
  }
  moved() {
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

/** Petals drifting down. Call `tick` every frame; `more` lets extra ones fall for a while. */
export class Shower {
  constructor(max, { wide, deep, top, floor = 0.01, size = 0.04, inks = [...RED, ...PINK, ...ORANGE] }) {
    const r = seeded(77);
    this.o = { wide, deep, top, floor };
    this.mat = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, emissive: "#5A1020", emissiveIntensity: 0.25 });
    this.mesh = new THREE.InstancedMesh(petal(), this.mat, max);
    this.mesh.frustumCulled = false;
    const ink = new THREE.Color();
    this.p = Array.from({ length: max }, (_, i) => {
      this.mesh.setColorAt(i, ink.set(inks[Math.floor(r() * inks.length)]));
      return { x: (r() - 0.5) * 2, z: (r() - 0.5) * 2, at: r(), speed: 0.75 + r() * 0.5, sway: 0.05 + r() * 0.09, a: r() * 6.28, spin: 0.8 + r() * 1.8, size: size * (0.7 + r() * 0.6), lie: r() * 6.28 };
    });
  }
  tick(t, share = 1) {
    const { wide, deep, top, floor } = this.o;
    const span = top - floor;
    this.p.forEach((q, i) => {
      // each falls, lies on the ground for a moment and starts again from above
      const k = (q.at + (t * q.speed * 0.34) / span) % 1.25;
      const down = Math.min(1, k);
      const y = top - down * span;
      const rest = k > 1 ? 1 : 0;
      const w = 1 - rest;
      o.position.set(q.x * wide + Math.sin(t * 1.3 * w + q.a) * q.sway * w * 1.6, y, q.z * deep + Math.cos(t * 1.1 * w + q.a * 2) * q.sway * w);
      o.rotation.set(rest ? -1.5 : t * q.spin + q.a, rest ? 0 : t * q.spin * 0.7, rest ? q.lie : q.a);
      const here = i < this.p.length * share ? 1 : 0;
      const fade = Math.min(1, k * 14, (1.25 - k) * 9);
      o.scale.setScalar(Math.max(0.0001, q.size * fade * here));
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.mesh.dispose();
  }
}
