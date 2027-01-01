// "How a torn tendon knits" on /injury-rehab: a tendon between a muscle and its
// bone, torn in the middle. Week by week the gap is cleared, filled with new
// threads laid any which way, and then either pulled straight by loading it a
// little at a time, or left in a tangle.
//   state.week: 0 to 12
//   state.load: loaded little by little, or rested only
//   state.mark(name, x, y): where the muscle, tendon, bone, gap and cells are now
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { prefersReducedMotion } from "../../lib/capabilities.js";
import { TAU, painted } from "./kit.js";
import { Shell, ease, seeded, useTurn } from "./shell.jsx";

const FOV = 24;
const LOOK = { at: [0, 0, 6], to: [0, 0, 0] };
const { lerp, smoothstep, clamp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LONG = 1.32; // from the middle to where the tendon meets the muscle and the bone
const WIDE = 0.46;

// what the names point at; "cells" follows whichever are busy
const SPOTS = { muscle: [-1.68, 0.5, 0.35], tendon: [-0.86, 0.34, 0.3], bone: [1.72, 0.62, 0.45], gap: [-0.06, -0.3, 0.34] };

/* ─── strands: each a curve through four points, in a tangle and in line ─ */
function strandGeometry(list, segs = 26, sides = 7) {
  const g = new THREE.InstancedBufferGeometry();
  const [pos, index] = [[], []];
  for (let i = 0; i <= segs; i++)
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * TAU;
      pos.push(i / segs, Math.cos(a), Math.sin(a));
      if (i < segs && j < sides) {
        const q = i * (sides + 1) + j;
        index.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1);
      }
    }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 ? v : 0)), 3));
  g.setIndex(index);
  for (const k of ["a0", "a1", "a2", "a3", "b0", "b1", "b2", "b3"]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((s) => s[k])), 3));
  g.setAttribute("aInfo", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.r, s.born, s.r0, s.kind])), 4));
  g.instanceCount = list.length;
  return g;
}
const STRAND_HEAD = `
attribute vec3 a0; attribute vec3 a1; attribute vec3 a2; attribute vec3 a3;
attribute vec3 b0; attribute vec3 b1; attribute vec3 b2; attribute vec3 b3;
attribute vec4 aInfo; // how thick, the week it appears, its own number, 0 old and 1 new
uniform float uWeek; uniform float uLine; uniform float uStrong; uniform float uPull; uniform float uTime;
varying vec3 vWhat; varying vec3 vSpot;
vec3 curveAt(vec3 a, vec3 b, vec3 c, vec3 d, float t){ float s = 1.0 - t; return a*s*s*s + b*3.0*s*s*t + c*3.0*s*t*t + d*t*t*t; }
vec3 strandAt(float t){
  float isNew = aInfo.w;
  float k = mix(smoothstep(1.0, 6.0, uWeek), clamp(uLine * 1.35 - aInfo.z * 0.35, 0.0, 1.0), isNew);
  vec3 p = curveAt(mix(a0, b0, k), mix(a1, b1, k), mix(a2, b2, k), mix(a3, b3, k), t);
  // tendons are a little wavy at rest, and pull straight under load
  float wave = (1.0 - uPull * 0.85) * mix(0.011, 0.013, isNew);
  p.y += sin(p.x * 11.0 + aInfo.z * 5.0) * wave;
  p.z += cos(p.x * 11.0 + aInfo.z * 5.0) * wave * 0.6;
  p.x *= 1.0 + uPull * 0.035;
  p.yz *= 1.0 - uPull * 0.03 * (1.0 - smoothstep(0.3, 1.6, abs(p.x)));
  return p;
}`;
const STRAND_BODY = `
float st = position.x;
vec3 here = strandAt(st);
vec3 dir = normalize(strandAt(min(1.0, st + 0.01)) - strandAt(max(0.0, st - 0.01)));
vec3 sideA = normalize(cross(dir, vec3(0.13, 0.31, 0.94)));
vec3 sideB = cross(dir, sideA);
float bornK = mix(1.0, smoothstep(aInfo.y, aInfo.y + 1.3, uWeek), aInfo.w);
float grown = mix(1.0, uStrong, aInfo.w);
// a torn end thins out; a new strand grows from its middle
float ends = mix(1.0 - 0.8 * smoothstep(0.84, 1.0, st), smoothstep(0.0, 0.06, st) * (1.0 - smoothstep(0.94, 1.0, st)) * 0.85 + 0.15, aInfo.w);
float rad = aInfo.x * bornK * grown * ends;
vec3 strandN = sideA * position.y + sideB * position.z;
vWhat = vec3(aInfo.w, uLine, aInfo.z); vSpot = here;`;
function strandMat(uniforms, bump) {
  const m = new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color("#FFE9D6"), bumpMap: bump, bumpScale: 0.6 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${STRAND_HEAD}`)
      .replace("#include <beginnormal_vertex>", `${STRAND_BODY}\nvec3 objectNormal = strandN;`)
      .replace("#include <begin_vertex>", "vec3 transformed = here + strandN * rad;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWhat; varying vec3 vSpot; uniform vec3 uSore; uniform float uWeek; uniform float uPull; uniform vec3 uOldC; uniform vec3 uNewC; uniform vec3 uDoneC;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         vec3 fresh = mix(uNewC, uDoneC, vWhat.y * 0.85);
         vec3 strandC = mix(uOldC, fresh, vWhat.x) * (0.86 + 0.2 * fract(vWhat.z * 7.31));
         // sore and red near the tear at first; darker further in
         float near = exp(-pow(vSpot.x / 0.5, 2.0)) * (1.0 - smoothstep(0.5, 5.0, uWeek));
         strandC = mix(strandC, uSore, near * mix(0.85, 0.3, vWhat.x));
         strandC *= 0.42 + 0.58 * smoothstep(0.06, ${(WIDE * 0.92).toFixed(3)}, length(vSpot.yz));
         diffuseColor.rgb = strandC;`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += strandC * (0.05 + uPull * 0.16 * vWhat.x);");
  };
  m.customProgramCacheKey = () => "strand";
  return m;
}

function plan() {
  const r = seeded(29);
  const list = [];
  const disc = (n, i, wide) => {
    const a = i * 2.39996;
    const k = Math.sqrt((i + 0.5) / n) * wide;
    return [Math.cos(a) * k, Math.sin(a) * k];
  };
  const N = 88;
  for (const s of [-1, 1])
    for (let i = 0; i < N; i++) {
      const [y, z] = disc(N, i, WIDE * 0.93);
      const end = 0.24 + r() * 0.36;
      const [cy, cz] = [(r() - 0.5) * 0.36, (r() - 0.5) * 0.36];
      const tight = (x) => 1 + 0.16 * smoothstep(Math.abs(x), 0.85, LONG); // it spreads where it holds on
      const p = (x, dy = 0, dz = 0) => [s * x, y * tight(x) + dy, z * tight(x) + dz];
      const line = { b0: p(LONG + (s > 0 ? 0.3 : 0.12)), b1: p(1.0), b2: p(0.72), b3: p(end * 0.55) };
      list.push({ a0: line.b0, a1: line.b1, a2: p(end + 0.28, cy * 0.1, cz * 0.1), a3: p(end, cy + y * 0.32, cz + z * 0.32), ...line, r: 0.036 + r() * 0.012, born: 0, r0: r(), kind: 0 });
    }
  const M = 210;
  for (let i = 0; i < M; i++) {
    const [y, z] = disc(M, i, WIDE * 0.95);
    const [x, long, a, b] = [(r() - 0.5) * 0.62, 0.26 + r() * 0.3, r() * TAU, (r() - 0.5) * 2.2];
    const way = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
    const twist = () => (r() - 0.5) * 0.42;
    const keep = ([px, py, pz]) => {
      const k = Math.hypot(py, pz);
      const m = k > WIDE * 1.02 ? (WIDE * 1.02) / k : 1;
      return [px, py * m, pz * m];
    };
    const at = (t, dx = 0, dy = 0, dz = 0) => keep([x + way[0] * long * t + dx, y * 0.85 + way[1] * long * t + dy, z * 0.85 + way[2] * long * t + dz]);
    const [l0, l1] = [0.62 + r() * 0.5, 0.62 + r() * 0.5];
    list.push({
      a0: at(-1), a1: at(-0.33, twist(), twist(), twist()), a2: at(0.33, twist(), twist(), twist()), a3: at(1),
      b0: [-l0, y * 0.98, z * 0.98], b1: [-0.25, y * 0.98 + twist() * 0.05, z * 0.98], b2: [0.25, y * 0.98, z * 0.98 + twist() * 0.05], b3: [l1, y * 0.98, z * 0.98],
      r: 0.0145 + r() * 0.007, born: 0.8 + r() * 4.2, r0: r(), kind: 1,
    });
  }
  return list;
}

/* ─── what it's tied to ───────────────────────────────────────────────── */
function lump(kind) {
  const [rows, cols] = [70, 110];
  const [pos, col, index] = [[], [], []];
  const c = new THREE.Color();
  const [red, dark, cream, bone, shade] = ["#D93B45", "#7E1424", "#F6E0CC", "#F3E5CB", "#C9AC84"].map((x) => new THREE.Color(x));
  const wob = (x, y, z) => Math.sin(x * 3.1 + y * 2.3) * Math.sin(z * 2.7 + x) * 0.5 + Math.sin(x * 7.3 + 1) * Math.sin(y * 6.1) * Math.sin(z * 6.7) * 0.3 + Math.sin(x * 23) * Math.sin(y * 21) * Math.sin(z * 25) * 0.07;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const [t, a] = [i / rows, (j / cols) * TAU];
      let p;
      if (kind === "muscle") {
        const ridge = 0.5 + 0.5 * Math.cos(a * 17 + t * 1.6);
        const k = (WIDE * lerp(0.86, 1.24, smoothstep(t, 0, 0.085)) + lerp(0, 0.98 - WIDE * 1.24, smoothstep(t, 0.03, 0.8))) * (1 - 0.05 * (1 - ridge) * smoothstep(t, 0.05, 0.3));
        p = [-t * 2.4, Math.cos(a) * k, Math.sin(a) * k];
        const fine = 0.5 + 0.5 * Math.cos(a * 85 + t * 3);
        c.copy(dark).lerp(red, 0.3 + 0.45 * ridge + 0.25 * fine).lerp(cream, 1 - smoothstep(t + 0.05 * Math.sin(a * 9) + 0.03 * Math.sin(a * 23), 0.03, 0.17));
      } else {
        const b = t * Math.PI;
        const n = [Math.cos(b), Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a)];
        const k = 1 + 0.12 * wob(n[0] * 1.4, n[1] * 1.4, n[2] * 1.4);
        p = [1.04 - n[0] * 1.02 * k, n[1] * 0.98 * k - 0.12 * smoothstep(-n[0], -0.2, 1), n[2] * 0.86 * k];
        // flattened where the tendon grips it
        const grip = 1 - smoothstep(Math.hypot(p[1], p[2]), 0.3, 0.66);
        if (n[0] > 0) p[0] = lerp(p[0], 0.05, grip * 0.8);
        c.copy(bone).lerp(shade, clamp(0.3 + wob(n[0] * 3, n[1] * 3, n[2] * 3) * 0.7, 0, 0.75)).lerp(cream, n[0] > 0 ? grip * 0.8 : 0);
      }
      pos.push(...p);
      col.push(c.r, c.g, c.b);
      if (i < rows && j < cols) {
        const q = i * (cols + 1) + j;
        index.push(...(kind === "muscle" ? [q, q + cols + 1, q + 1, q + 1, q + cols + 1, q + cols + 2] : [q, q + 1, q + cols + 1, q + 1, q + cols + 2, q + cols + 1]));
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A cell that lies along the strands: long, with a rounder middle. */
function spindle() {
  const g = new THREE.SphereGeometry(1, 20, 14);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const k = (1 - Math.abs(x)) ** 0.7 + 0.12;
    const w = Math.hypot(p.getY(i), p.getZ(i)) || 1;
    p.setXYZ(i, x, (p.getY(i) / w) * k, (p.getZ(i) / w) * k * 0.6);
  }
  g.computeVertexNormals();
  return g;
}
const redCell = () => {
  const g = new THREE.SphereGeometry(1, 18, 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (0.16 + 0.24 * Math.min(1, Math.hypot(p.getX(i), p.getZ(i)))));
  g.computeVertexNormals();
  return g;
};

function Tendon({ state }) {
  const { camera, size } = useThree();
  const { glow } = state.colors;
  const made = useMemo(() => {
    const bump = painted(64, 128, (g) => {
      const r = seeded(4);
      g.fillStyle = "#888";
      g.fillRect(0, 0, 64, 128);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = i % 2 ? "#D8D8D8" : "#555";
        g.fillRect(0, r() * 128, 64, 1);
      }
    }, false);
    const u = { uWeek: { value: 0 }, uLine: { value: 0 }, uStrong: { value: 1 }, uPull: { value: 0 }, uTime: { value: 0 }, uSore: { value: new THREE.Color("#C8323C") }, uOldC: { value: new THREE.Color("#F6DFC4") }, uNewC: { value: new THREE.Color("#FF9C8C") }, uDoneC: { value: new THREE.Color("#FFE3C0") } };
    const phys = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, ...o });
    const r = seeded(51);
    const blood = Array.from({ length: 190 }, () => {
      const [a, k] = [r() * TAU, Math.sqrt(r()) * WIDE * 0.98];
      return { x: (r() - 0.5) * 0.74, y: Math.cos(a) * k, z: Math.sin(a) * k, s: 0.034 + r() * 0.014, a: r() * TAU, b: r() * TAU, gone: 0.7 + r() * 2.2 };
    });
    const white = Array.from({ length: 11 }, () => ({ a: r() * TAU, k: WIDE * (0.6 + r() * 0.45), x: (r() - 0.5) * 0.8, s: 0.05 + r() * 0.016, p: r() * TAU }));
    const makers = Array.from({ length: 26 }, () => ({ a: r() * TAU, k: WIDE * (0.9 + r() * 0.16), x: (r() - 0.5) * 1.1, s: 0.1 + r() * 0.035, p: r() * TAU, tilt: (r() - 0.5) * 2.6, born: 1 + r() * 2 }));
    // the one of each that's best seen: facing us, and a little to the right
    const best = (list) => list.reduce((top, b, i) => {
      const score = Math.sin(b.a) * b.k * 3 - Math.abs(Math.cos(b.a) + 0.3) - Math.abs(b.x - 0.2) * 1.4;
      return score > top[1] ? [i, score] : top;
    }, [0, -9])[0];
    const near = { blood: blood.reduce((top, b, i) => (b.z - b.y + Math.min(b.x, 0.3) > top[1] ? [i, b.z - b.y + Math.min(b.x, 0.3)] : top), [0, -9])[0], white: best(white), maker: best(makers) };
    return {
      u, blood, white, makers, near,
      free: {
        bump, strands: strandGeometry(plan()), muscle: lump("muscle"), bone: lump("bone"), red: redCell(), ball: new THREE.IcosahedronGeometry(1, 4), spindle: spindle(), nucleus: new THREE.SphereGeometry(1, 16, 12),
        strand: strandMat(u, bump),
        flesh: phys({ vertexColors: true, emissive: glow, emissiveIntensity: 0 }),
        hard: phys({ vertexColors: true, roughness: 0.6, clearcoat: 0.2 }),
        redM: phys({ color: "#E2323C", emissive: "#6E0A14", emissiveIntensity: 0.4 }),
        whiteM: phys({ color: "#CFC4FF", emissive: "#5B4BB0", emissiveIntensity: 0.25, transparent: true, opacity: 0.92 }),
        makerM: phys({ color: "#59D6C0", emissive: "#0F7A6B", emissiveIntensity: 0.35, transparent: true, opacity: 0.9 }),
        dotM: phys({ color: "#1B6E8C", roughness: 0.3 }),
      },
    };
  }, [glow]);
  const { u, free: f } = made;
  useEffect(() => () => Object.values(f).forEach((x) => x.dispose()), [f]);
  const still = useMemo(() => prefersReducedMotion(), []);
  const refs = useRef({});
  const now = useRef({ week: null, load: null, pull: 0 });
  const drag = useTurn(1.2);
  const root = useRef();
  const q = useMemo(() => ({ m: new THREE.Matrix4(), p: V(0, 0, 0), s: V(0, 0, 0), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), e: new THREE.Euler(), x: V(1, 0, 0) }), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = still ? 2 : st.clock.elapsedTime;
    const N = now.current;
    const R = refs.current;
    N.week = N.week === null ? state.week : ease(N.week, state.week, dt, 3.4);
    N.load = N.load === null ? +state.load : ease(N.load, +state.load, dt, 2.6);
    const w = N.week;
    u.uWeek.value = w;
    u.uTime.value = t;
    // loading straightens and thickens the new threads; rest leaves most of them where they landed
    u.uLine.value = lerp(0.2, 1, N.load) * smoothstep(w, 2, 11);
    u.uStrong.value = lerp(1 + 0.22 * smoothstep(w, 4, 12), 1 + 1.15 * smoothstep(w, 3, 12), N.load);
    // each rep: gentle at first, firmer as it heals
    const beat = Math.max(0, Math.sin(t * 1.9)) ** 1.5;
    const pull = N.load * beat * (0.1 + 0.9 * smoothstep(w, 1, 9));
    u.uPull.value = pull;
    R.muscle.position.x = -LONG * (1 + pull * 0.035) + 0.06;
    R.muscle.scale.set(1 - pull * 0.05, 1 + pull * 0.07, 1 + pull * 0.07);
    f.flesh.emissiveIntensity = pull * 0.2;
    R.bone.position.x = LONG * (1 + pull * 0.035) - 0.12;
    // blood fills the gap, and is cleared
    made.blood.forEach((b, i) => {
      const k = 1 - smoothstep(w, b.gone, b.gone + 0.9);
      q.q.setFromEuler(q.e.set(b.a + t * 0.12, b.b, b.a * 2 + Math.sin(t * 0.5 + b.b) * 0.2));
      R.red.setMatrixAt(i, q.m.compose(q.p.set(b.x + Math.sin(t * 0.4 + b.a) * 0.01, b.y, b.z), q.q, q.s.setScalar(Math.max(1e-6, b.s * k))));
    });
    R.red.instanceMatrix.needsUpdate = true;
    const cleaning = smoothstep(w, 0.05, 0.6) * (1 - smoothstep(w, 2.6, 4));
    made.white.forEach((b, i) => {
      const a = b.a + Math.sin(t * 0.22 + b.p) * 0.6;
      const x = b.x + Math.sin(t * 0.3 + b.p * 2) * 0.12;
      const s = Math.max(1e-6, b.s * cleaning * (1 + 0.06 * Math.sin(t * 2.1 + b.p)));
      R.white.setMatrixAt(i, q.m.compose(q.p.set(x, Math.cos(a) * b.k, Math.sin(a) * b.k), q.q.setFromEuler(q.e.set(t * 0.2 + b.p, b.p, 0)), q.s.set(s * 1.1, s, s * 0.95)));
      R.whiteDot.setMatrixAt(i, q.m.compose(q.p.set(x + 0.01, Math.cos(a) * (b.k + b.s * 0.6), Math.sin(a) * (b.k + b.s * 0.6)), q.q, q.s.set(s * 0.45, s * 0.34, s * 0.5)));
    });
    R.white.instanceMatrix.needsUpdate = R.whiteDot.instanceMatrix.needsUpdate = true;
    // the cells that spin new thread turn the way the pull goes
    const line = u.uLine.value;
    made.makers.forEach((b, i) => {
      const s = Math.max(1e-6, b.s * smoothstep(w, b.born, b.born + 0.9) * (1 - 0.35 * smoothstep(w, 9, 12)));
      const a = b.a + Math.sin(t * 0.1 + b.p) * 0.08;
      q.p.set(b.x + Math.sin(t * 0.25 + b.p) * 0.07, Math.cos(a) * b.k, Math.sin(a) * b.k);
      q.q.setFromAxisAngle(q.x, a);
      q.q2.setFromEuler(q.e.set(0, b.tilt * (1 - line) + Math.sin(t * 0.5 + b.p) * 0.08, 0));
      q.q.multiply(q.q2);
      R.maker.setMatrixAt(i, q.m.compose(q.p, q.q, q.s.set(s, s * 0.2, s * 0.3)));
      R.makerDot.setMatrixAt(i, q.m.compose(q.p.multiply(V(1, 1.02, 1.02)), q.q, q.s.set(s * 0.26, s * 0.17, s * 0.15)));
    });
    R.maker.instanceMatrix.needsUpdate = R.makerDot.instanceMatrix.needsUpdate = true;
    root.current.rotation.set(0.16 + Math.sin(t * 0.33) * 0.04, -0.2 + drag.current + st.pointer.x * 0.14 + Math.sin(t * 0.24) * 0.12, 0);
    const half = Math.tan((FOV * Math.PI) / 360);
    camera.position.set(0, 0, Math.max(2.35, (size.width < 520 ? 4.05 : 4.3) / (size.width / size.height)) / (2 * half));
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    if (!state.mark) return;
    root.current.updateMatrixWorld();
    const point = (id) => {
      q.p.applyMatrix4(root.current.matrixWorld).project(camera);
      state.mark(id, (q.p.x * 0.5 + 0.5) * size.width, (0.5 - q.p.y * 0.5) * size.height);
    };
    for (const id in SPOTS) {
      q.p.set(...SPOTS[id]);
      point(id);
    }
    const busy = state.week < 1 ? made.near.blood : state.week < 3 ? made.near.white : made.near.maker;
    (state.week < 1 ? R.red : state.week < 3 ? R.white : R.maker).getMatrixAt(busy, q.m);
    q.p.setFromMatrixPosition(q.m);
    if (state.week >= 3) q.p.x += 0.11; // beside it, so the dot doesn't cover it
    point("cells");
  });
  const set = (id) => (el) => el && (refs.current[id] = el);
  const many = (id, g, m, n, order = 0) => <instancedMesh ref={set(id)} args={[f[g], f[m], n]} frustumCulled={false} renderOrder={order} />;
  return (
    <group ref={root}>
      <mesh geometry={f.strands} material={f.strand} frustumCulled={false} />
      <mesh ref={set("muscle")} geometry={f.muscle} material={f.flesh} frustumCulled={false} />
      <mesh ref={set("bone")} geometry={f.bone} material={f.hard} frustumCulled={false} />
      {many("red", "red", "redM", made.blood.length)}
      {many("whiteDot", "nucleus", "dotM", made.white.length)}
      {many("white", "ball", "whiteM", made.white.length, 2)}
      {many("makerDot", "nucleus", "dotM", made.makers.length)}
      {many("maker", "spindle", "makerM", made.makers.length, 3)}
    </group>
  );
}

export default function HealScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.55}>
      <directionalLight position={[2, 4, 4]} intensity={2.6} color="#FFF3E6" />
      <directionalLight position={[-3, -1.5, 2]} intensity={0.9} color="#FFFFFF" />
      <directionalLight position={[-1, 2, -4]} intensity={2.8} color={state.colors.rim} />
      <Tendon state={state} />
    </Shell>
  );
}
