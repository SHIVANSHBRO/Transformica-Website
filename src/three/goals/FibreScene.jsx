// "Inside the muscle" on /building-muscle: a cut muscle that opens like a
// telescope, from the whole belly to a bundle, to one fibre, to the threads
// inside it that slide past each other. Lifting, eating and sleeping thicken it.
//   state.level: 0 to 3
//   state.lift, state.eat, state.sleep: on or off
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { prefersReducedMotion } from "../../lib/capabilities.js";
import { TAU, cord, painted } from "./kit.js";
import { Shell, ease, seeded, useTurn } from "./shell.jsx";

const FOV = 24;
const LOOK = { at: [0, 0, 5], to: [0, 0, 0] };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { lerp, smoothstep, clamp } = THREE.MathUtils;

/* Everything runs along x, in the muscle's own measure: 1 is half its width. */
const BUNDLE = { r: 0.19, end: 0.98 }; // the bundle that's drawn out
const FIBRE = { r: 0.04, skin: 1.36, end: 1.45 }; // the fibre drawn out of that
const THREAD = { r: 0.0052, from: 1.46, unit: 0.031, units: 4 }; // and a thread out of that
// what the camera frames at each level: the middle of the view, how much of it from top to bottom, and how it's turned
const VIEWS = [
  { x: -0.72, y: 0, h: 3.0, turn: 0.86, tip: 0.24 },
  { x: 0.74, y: 0, h: 1.2, turn: 0.86, tip: 0.26 },
  { x: 1.34, y: 0, h: 0.29, turn: 0.86, tip: 0.26 },
  { x: THREAD.from + 0.058, y: 0, h: 0.034, turn: 0.98, tip: 0.24 },
];

/** Circles packed round a middle one, ring by ring. */
function packed(rings, gap) {
  const list = [[0, 0]];
  for (let k = 1; k <= rings; k++)
    for (let side = 0; side < 6; side++)
      for (let i = 0; i < k; i++) {
        const [a, b] = [(side / 6) * TAU, ((side + 2) / 6) * TAU];
        list.push([(Math.cos(a) * k + Math.cos(b) * i) * gap, (Math.sin(a) * k + Math.sin(b) * i) * gap]);
      }
  return list;
}

/** A length of something round along x, from 0 to 1: `r(t)` its size, `n` ridges `deep` along it. */
function length(r, { rows = 40, cols = 64, n = 0, deep = 0, twist = 0 } = {}) {
  const [pos, uv, index] = [[], [], []];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const [t, a] = [i / rows, (j / cols) * TAU];
      const k = r(t) * (1 + deep * Math.cos(a * n + t * twist));
      pos.push(t, Math.cos(a) * k, Math.sin(a) * k);
      uv.push(t, j / cols);
      if (i < rows && j < cols) {
        const q = i * (cols + 1) + j;
        index.push(q, q + 1, q + cols + 1, q + 1, q + cols + 2, q + cols + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/* ─── surfaces ────────────────────────────────────────────────────────── */
/** Fine threads along x. */
const strands = (base, dark, light, seed) =>
  painted(256, 512, (g, w, h) => {
    const r = seeded(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = r() * h;
      g.strokeStyle = i % 3 ? dark : light;
      g.globalAlpha = 0.12 + r() * 0.3;
      g.lineWidth = 0.6 + r() * 2.6;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.35, y + (r() - 0.5) * 9, w * 0.65, y + (r() - 0.5) * 9, w, y);
      g.stroke();
    }
  });
/** A cut end: packed circles, each a touch different, between pale walls. */
const cutFace = (rings, wall, reds, seed) =>
  painted(512, 512, (g) => {
    const r = seeded(seed);
    g.fillStyle = wall;
    g.fillRect(0, 0, 512, 512);
    const gap = 246 / (rings + 0.62);
    for (const [x, y] of packed(rings, gap)) {
      const [px, py] = [256 + x + (r() - 0.5) * gap * 0.12, 256 + y + (r() - 0.5) * gap * 0.12];
      const k = gap * (0.43 + r() * 0.05);
      const s = g.createRadialGradient(px - k * 0.3, py - k * 0.3, 0, px, py, k);
      const c = reds[Math.floor(r() * reds.length)];
      s.addColorStop(0, "#FF9A8C");
      s.addColorStop(0.35, c);
      s.addColorStop(1, "#8E1B2A");
      g.fillStyle = s;
      g.beginPath();
      for (let i = 0; i <= 7; i++) {
        const a = (i / 7) * TAU + x;
        g[i ? "lineTo" : "moveTo"](px + Math.cos(a) * k * (0.96 + 0.08 * ((i * 5) % 3) / 2), py + Math.sin(a) * k);
      }
      g.closePath();
      g.fill();
    }
  });
/** The bands across a fibre: dark where the thick threads lie, light between, with a line down the middle of each light one. */
const bands = () =>
  painted(128, 8, (g) => {
    const s = g.createLinearGradient(0, 0, 128, 0);
    [[0, "#4A1420"], [0.02, "#F9C1AE"], [0.17, "#F7B09C"], [0.22, "#C22F3E"], [0.46, "#A81F31"], [0.5, "#D4495A"], [0.54, "#A81F31"], [0.78, "#C22F3E"], [0.83, "#F7B09C"], [0.98, "#F9C1AE"], [1, "#4A1420"]].forEach(([t, c]) => s.addColorStop(t, c));
    g.fillStyle = s;
    g.fillRect(0, 0, 128, 8);
  });
const wrap = (t, x, y) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(x, y);
  return t;
};

/* ─── the threads inside ──────────────────────────────────────────────── */
/** A thick thread, one unit long, with its rows of little heads; bare in the middle. */
function thick() {
  const parts = [new THREE.CylinderGeometry(0.00058, 0.00058, 1, 10, 1).rotateZ(Math.PI / 2).toNonIndexed()];
  const head = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const x = (t - 0.5) * 0.96;
    if (Math.abs(x) < 0.07) continue;
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * TAU + i * 0.62;
      const g = head.clone();
      g.scale(0.02, 0.00026, 0.00042).rotateX(-a).translate(x - Math.sign(x) * 0.012, 0, 0);
      g.translate(0, Math.sin(a) * 0.00086, Math.cos(a) * 0.00086);
      parts.push(g);
    }
  }
  const out = mergeGeometries(parts.map((p) => (p.deleteAttribute("uv"), p)));
  out.computeVertexNormals();
  return out;
}
/** A thin thread, one unit long: two strands wound round each other. */
function thin() {
  const wind = (from) => cord(Array.from({ length: 25 }, (_, i) => [i / 24, Math.cos((i / 24) * TAU * 3 + from) * 0.00021, Math.sin((i / 24) * TAU * 3 + from) * 0.00021]), 0.00021, 24).toNonIndexed();
  return mergeGeometries([wind(0), wind(Math.PI)]);
}

function build(colors) {
  const r = seeded(41);
  const reds = ["#D93A45", "#C92F3D", "#E2505A", "#BE2938"];
  const tex = {
    belly: wrap(strands("#C5303D", "#7E1424", "#F0787A", 3), 1, 2),
    bundle: wrap(strands("#CF3A46", "#8E1B2A", "#F48C88", 7), 1, 1),
    sheath: wrap(strands("#F3DCCB", "#D8B39C", "#FFFFFF", 11), 1, 2),
    faceB: cutFace(4, "#F4D9C8", reds, 13),
    faceF: cutFace(3, "#F0B6A6", reds, 17),
    faceT: cutFace(2, "#F7CDBF", ["#E8636A", "#DB4C57"], 19),
    band: wrap(bands(), 34, 1),
    band2: wrap(bands(), 6, 1),
  };
  const phys = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3, ...o });
  const mats = {
    belly: phys({ map: tex.belly }),
    sheath: phys({ map: tex.sheath, side: THREE.DoubleSide, roughness: 0.35 }),
    wall: phys({ color: "#F0D3C2", roughness: 0.6 }),
    bundle: phys({ map: tex.bundle, emissive: colors.glow, emissiveIntensity: 0 }),
    faceB: phys({ map: tex.faceB }),
    fibre: phys({ map: tex.band }),
    faceF: phys({ map: tex.faceF }),
    skin: phys({ map: tex.band, transparent: true, opacity: 0.94, roughness: 0.3, emissive: colors.glow, emissiveIntensity: 0 }),
    lip: phys({ color: "#FFD5C6", side: THREE.DoubleSide, roughness: 0.3 }),
    thread: phys({ map: tex.band2 }),
    faceT: phys({ map: tex.faceT }),
    nucleus: phys({ color: "#7B63D8", roughness: 0.3, clearcoat: 1 }),
    blood: phys({ color: "#D8333F", roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0.42, depthWrite: false }),
    cell: phys({ color: "#F0414B", roughness: 0.35, emissive: "#7A0F18", emissiveIntensity: 0.4 }),
    vein: phys({ color: "#5470C9", roughness: 0.3, clearcoat: 1 }),
    artery: phys({ color: "#E0404A", roughness: 0.3, clearcoat: 1 }),
    protein: phys({ color: "#FFC861", roughness: 0.3, clearcoat: 1, emissive: "#C77A12", emissiveIntensity: 0.5 }),
    thick: phys({ color: "#EE4B52", roughness: 0.35, emissive: "#8A101C", emissiveIntensity: 0.25 }),
    thin: phys({ color: "#FFCB8F", roughness: 0.35, emissive: "#8A5A20", emissiveIntensity: 0.18 }),
    disc: new THREE.MeshPhysicalMaterial({ color: "#8FD6E8", roughness: 0.3, clearcoat: 0.8, transparent: true, opacity: 0.86, side: THREE.DoubleSide, map: painted(256, 256, (g) => {
      g.clearRect(0, 0, 256, 256);
      g.strokeStyle = "#FFFFFF";
      g.lineWidth = 9;
      for (let i = -8; i < 16; i++) {
        g.beginPath();
        for (let y = 0; y <= 16; y++) g[y ? "lineTo" : "moveTo"](i * 24 + (y % 2 ? 12 : 0), y * 16);
        g.stroke();
      }
      g.lineWidth = 16;
      g.beginPath();
      g.arc(128, 128, 118, 0, TAU);
      g.stroke();
    }) }),
  };
  const geo = {
    // the belly swells from the tendon, with the bundles showing through
    belly: length((t) => 0.17 + 0.83 * smoothstep(t, 0.02, 0.72) ** 0.9 - 0.05 * smoothstep(t, 0.8, 1), { rows: 60, cols: 128, n: 15, deep: 0.026, twist: 1.2 }),
    sheath: length((t) => 0.2 + 0.86 * smoothstep(t, 0.02, 0.78) ** 0.9 + 0.05 * smoothstep(t, 0.93, 1) ** 2, { rows: 60, cols: 96, n: 15, deep: 0.012, twist: 1.2 }),
    tendon: length((t) => 0.27 - 0.09 * t, { rows: 8, cols: 40, n: 9, deep: 0.05 }),
    tube: length(() => 1, { rows: 1, cols: 28, n: 12, deep: 0.02 }),
    round: length(() => 1, { rows: 30, cols: 40 }),
    face: new THREE.CircleGeometry(1, 40).rotateY(Math.PI / 2),
    ring: new THREE.TorusGeometry(1, 0.05, 10, 48).rotateY(Math.PI / 2),
    ball: new THREE.SphereGeometry(1, 20, 14),
    disc: (() => {
      const g = new THREE.SphereGeometry(1, 16, 10);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (0.16 + 0.24 * Math.min(1, Math.hypot(p.getY(i), p.getZ(i)))));
      g.computeVertexNormals();
      return g;
    })(),
    thick: thick(),
    thin: thin(),
  };
  // blood vessels that run along the drawn-out fibre
  const run = (a0, wide, rad) => new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => V(1.0 + i * 0.052, Math.cos(a0 + Math.sin(i * 0.9) * 0.55) * wide, Math.sin(a0 + Math.sin(i * 0.9) * 0.55) * wide)).map((p) => p.multiply(V(1, rad, rad))));
  const vessels = [run(0.75, 0.0545, 1), run(2.35, 0.056, 1)];
  geo.vessels = mergeGeometries(vessels.map((c) => new THREE.TubeGeometry(c, 80, 0.0062, 12)));
  return { tex, mats, geo, vessels, r };
}

function Muscle({ state }) {
  const { mats, geo, tex, vessels } = useMemo(() => build(state.colors), [state.colors]);
  useEffect(() => () => [...Object.values(tex), mats.disc.map, ...Object.values(mats), ...Object.values(geo)].forEach((x) => x.dispose()), [tex, mats, geo]);
  const still = useMemo(() => prefersReducedMotion(), []);
  const lay = useMemo(() => {
    const r = seeded(9);
    return {
      bundles: packed(2, 0.405).map(([y, z], i) => ({ y: y + (i ? (r() - 0.5) * 0.02 : 0), z: z + (i ? (r() - 0.5) * 0.02 : 0), r: i ? 0.185 + r() * 0.012 : BUNDLE.r, end: i ? -0.01 + r() * 0.07 : BUNDLE.end, a: r() * TAU })),
      fibres: packed(2, 0.081).map(([y, z], i) => ({ y, z, r: i ? 0.037 : FIBRE.r, end: BUNDLE.end + (i ? 0.012 + r() * 0.05 : 0), a: r() * TAU })),
      threads: packed(4, 0.0093).map(([y, z], i) => ({ y, z, i, end: FIBRE.end - 0.012 + r() * 0.024, a: r() * TAU, at: i < 37 ? 0 : (i - 37) / 24 })),
      nuclei: Array.from({ length: 9 }, (_, i) => ({ x: 1.03 + i * 0.037, a: i * 2.4 + 0.6 })),
      cells: Array.from({ length: 34 }, (_, i) => ({ v: i % 2, t: (i >> 1) / 17, a: r() * TAU })),
      food: Array.from({ length: 46 }, () => ({ v: r() < 0.5 ? 0 : 1, t: r(), p: r(), x: r() * 0.12 - 0.02 })),
    };
  }, []);
  const refs = useRef({});
  const root = useRef();
  const now = useRef({ grow: null, lift: 0, eat: 0, view: null });
  const q = useMemo(() => ({ m: new THREE.Matrix4(), s: V(0, 0, 0), p: V(0, 0, 0), t: V(0, 0, 0), q: new THREE.Quaternion(), x: V(1, 0, 0), e: new THREE.Euler() }), []);
  const drag = useTurn(1.1);
  // what doesn't move is put in its place once
  useEffect(() => {
    const { bundle, faceB, fibre, faceF } = refs.current;
    const lay1 = (mesh, face, list, from) => {
      list.forEach((b, i) => {
        q.q.setFromAxisAngle(q.x, b.a);
        mesh.setMatrixAt(i, q.m.compose(V(from, b.y, b.z), q.q, V(b.end - from, b.r, b.r)));
        face.setMatrixAt(i, q.m.compose(V(b.end, b.y, b.z), q.q, V(1, b.r * 0.985, b.r * 0.985)));
      });
      mesh.instanceMatrix.needsUpdate = face.instanceMatrix.needsUpdate = true;
    };
    lay1(bundle, faceB, lay.bundles, -0.5);
    lay1(fibre, faceF, lay.fibres.slice(1), BUNDLE.end - 0.1);
  }, [lay, q]);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = still ? 1.2 : st.clock.elapsedTime;
    const N = now.current;
    const R = refs.current;
    // food and sleep only build on what the lifting asks for
    const want = state.lift ? 0.34 + (state.eat ? 0.36 : 0) + (state.sleep ? 0.3 : 0) : state.eat ? 0.06 : 0;
    N.grow = N.grow === null ? want : ease(N.grow, want, dt, 0.9);
    N.lift = ease(N.lift, state.lift ? 1 : 0, dt, 4);
    N.eat = ease(N.eat, state.eat ? 1 : 0, dt, 3);
    N.sleep = ease(N.sleep ?? 0, state.sleep ? 1 : 0, dt, 3);
    const pull = N.lift * (0.5 - 0.5 * Math.cos(t * 2.1)) ** 1.6; // one rep after another
    // the view: it flies in by the same step each time, however deep it is
    const to = VIEWS[state.level];
    const v = (N.view ??= { ...to, z: Math.log(to.h) });
    for (const k of ["x", "y", "turn", "tip"]) v[k] = ease(v[k], to[k], dt, 2.7);
    v.z = ease(v.z, Math.log(to.h), dt, 2.3);
    const h = Math.exp(v.z);
    const g = root.current;
    g.scale.setScalar(1 / h);
    q.e.set(v.tip, 0, 0);
    g.rotation.set(v.tip, v.turn - Math.PI / 2 + drag.current * 0.9 + st.pointer.x * 0.1 + Math.sin(t * 0.3) * 0.05, 0);
    g.position.set(-v.x / h, -v.y / h, 0).applyEuler(g.rotation);
    const deep = h < 0.6;
    [R.threads, R.faceT, R.cells, R.nuclei].forEach((m) => (m.visible = deep));
    R.food.visible = deep && N.eat > 0.03;
    [R.thick, R.thin, R.disc].forEach((m) => (m.visible = h < 0.4));
    // the fibre gets wider as threads are added inside it
    const fat = 0.875 + 0.2 * N.grow;
    const skin = R.skin;
    skin.scale.set(FIBRE.skin - 0.9, FIBRE.r * fat * (1 + pull * 0.03), FIBRE.r * fat * (1 + pull * 0.03));
    R.lip.scale.set(FIBRE.r * fat, FIBRE.r * fat * 1.012, FIBRE.r * fat * 1.012);
    tex.band.repeat.x = 34 * (1 + pull * 0.16);
    mats.skin.emissiveIntensity = pull * 0.16 + N.sleep * 0.05 * (0.5 + 0.5 * Math.sin(t * 1.4));
    lay.threads.forEach((b, i) => {
      const k = b.at ? smoothstep(N.grow * 1.12, b.at * 0.96, b.at * 0.96 + 0.1) : 1;
      const spread = fat * 0.985;
      q.q.setFromAxisAngle(q.x, b.a);
      const rad = Math.max(1e-6, 0.00452 * k);
      const end = lerp(FIBRE.skin - 0.03, b.end, k) - pull * 0.006;
      const from = FIBRE.skin - 0.16;
      R.threads.setMatrixAt(i, q.m.compose(q.p.set(from, b.y * spread, b.z * spread), q.q, q.s.set(end - from, rad, rad)));
      R.faceT.setMatrixAt(i, q.m.compose(q.p.set(end, b.y * spread, b.z * spread), q.q, q.s.set(1, rad * 0.98, rad * 0.98)));
    });
    R.threads.instanceMatrix.needsUpdate = R.faceT.instanceMatrix.needsUpdate = true;
    if (deep) {
      lay.nuclei.forEach((b, i) => {
        const w = FIBRE.r * fat * 0.985;
        q.q.setFromAxisAngle(q.x, b.a);
        R.nuclei.setMatrixAt(i, q.m.compose(q.p.set(b.x, Math.cos(b.a) * w, Math.sin(b.a) * w), q.q, q.s.set(0.0082, 0.0019, 0.0038)));
      });
      R.nuclei.instanceMatrix.needsUpdate = true;
      lay.cells.forEach((b, i) => {
        const k = (b.t + t * (0.035 + 0.05 * N.lift)) % 1;
        vessels[b.v].getPointAt(k, q.p);
        vessels[b.v].getTangentAt(k, q.t);
        q.q.setFromUnitVectors(q.x, q.t);
        q.q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.5 + Math.sin(b.a + t) * 0.4));
        R.cells.setMatrixAt(i, q.m.compose(q.p, q.q, q.s.setScalar(0.0044)));
      });
      R.cells.instanceMatrix.needsUpdate = true;
      // building blocks from food: along the blood, then out and into the fibre
      lay.food.forEach((b, i) => {
        const k = (b.p + t * 0.16) % 1;
        const at = 0.1 + b.t * 0.7;
        const c = vessels[b.v];
        c.getPointAt(Math.min(0.999, at + Math.min(k, 0.4) * 0.35), q.p);
        const into = smoothstep(k, 0.42, 0.95);
        q.p.y *= 1 - into * 0.82;
        q.p.z *= 1 - into * 0.82;
        q.p.x += into * b.x;
        const s = 0.0021 * N.eat * smoothstep(k, 0, 0.08) * (1 - smoothstep(k, 0.93, 1));
        R.food.setMatrixAt(i, q.m.compose(q.p, q.q.identity(), q.s.setScalar(Math.max(1e-6, s))));
      });
      R.food.instanceMatrix.needsUpdate = true;
    }
    if (h < 0.4) {
      // the thin threads are drawn in between the thick ones, and everything gets shorter
      const unit = THREAD.unit * (1 - 0.24 * pull);
      const wide = 1 + 0.09 * pull;
      const thickL = THREAD.unit * 0.56;
      const thinL = THREAD.unit * 0.385;
      let [a, b] = [0, 0];
      for (let u = 0; u < THREAD.units; u++) {
        const mid = THREAD.from + unit * (u + 0.5);
        for (const [y, z] of THICKS) R.thick.setMatrixAt(a++, q.m.compose(q.p.set(mid, y * wide, z * wide), q.q.identity(), q.s.set(thickL, 1, 1)));
        for (const s of [1, -1])
          for (const [y, z] of THINS) {
            q.q.setFromAxisAngle(V(0, 1, 0), s > 0 ? 0 : Math.PI);
            R.thin.setMatrixAt(b++, q.m.compose(q.p.set(mid - (s * unit) / 2, y * wide, z * wide), q.q, q.s.set(thinL, 1, 1)));
          }
      }
      for (let u = 0; u <= THREAD.units; u++) R.disc.setMatrixAt(u, q.m.compose(q.p.set(THREAD.from + unit * u, 0, 0), q.q.identity(), q.s.set(1, THREAD.r * wide * 1.03, THREAD.r * wide * 1.03)));
      [R.thick, R.thin, R.disc].forEach((m) => (m.instanceMatrix.needsUpdate = true));
      mats.thick.emissiveIntensity = 0.25 + pull * 0.55;
    }
    mats.bundle.emissiveIntensity = pull * 0.08;
  });
  const set = (id) => (el) => el && (refs.current[id] = el);
  const many = (id, g, m, n) => <instancedMesh key={id} ref={set(id)} args={[geo[g], mats[m], n]} frustumCulled={false} />;
  return (
    <group ref={root}>
      <mesh geometry={geo.belly} material={mats.belly} position={[-2.6, 0, 0]} scale={[2.38, 1, 1]} />
      <mesh geometry={geo.sheath} material={mats.sheath} position={[-2.75, 0, 0]} scale={[1.72, 1, 1]} />
      <mesh geometry={geo.tendon} material={mats.sheath} position={[-3.9, 0, 0]} scale={[1.35, 1, 1]} />
      <mesh geometry={geo.face} material={mats.wall} position={[-0.225, 0, 0]} scale={[1, 0.955, 0.955]} />
      {many("bundle", "tube", "bundle", 19)}
      {many("faceB", "face", "faceB", 19)}
      {many("fibre", "round", "fibre", 18)}
      {many("faceF", "face", "faceF", 18)}
      {[[0.33, 0.35, "artery"], [0.43, 0.25, "vein"], [-0.2, -0.43, "artery"], [-0.33, 0.4, "vein"], [0.1, -0.47, "vein"]].map(([y, z, m]) => (
        <mesh key={`${y}${z}`} geometry={geo.round} material={mats[m]} position={[-0.4, y * 1.13, z * 1.13]} scale={[0.52, 0.034, 0.034]} />
      ))}
      <mesh ref={set("skin")} geometry={geo.round} material={mats.skin} position={[0.9, 0, 0]} />
      <mesh ref={set("lip")} geometry={geo.ring} material={mats.lip} position={[FIBRE.skin, 0, 0]} />
      {many("threads", "round", "thread", 61)}
      {many("faceT", "face", "faceT", 61)}
      {many("nuclei", "ball", "nucleus", 9)}
      {many("cells", "disc", "cell", 34)}
      <mesh geometry={geo.vessels} material={mats.blood} renderOrder={5} />
      {many("food", "ball", "protein", 46)}
      {many("thick", "thick", "thick", THICKS.length * THREAD.units)}
      {many("thin", "thin", "thin", THINS.length * THREAD.units * 2)}
      {many("disc", "face", "disc", THREAD.units + 1)}
    </group>
  );
}
const THICKS = packed(2, 0.0021);
// the thin ones sit in the hollows between three thick ones
const THINS = (() => {
  const out = [];
  const gap = 0.0021;
  const key = new Set();
  for (const [y, z] of THICKS)
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * TAU;
      const p = [y + (Math.cos(a) * gap) / Math.sqrt(3), z + (Math.sin(a) * gap) / Math.sqrt(3)];
      const id = p.map((n) => Math.round(n * 1e5)).join();
      if (Math.hypot(...p) > THREAD.r * 0.93 || key.has(id)) continue;
      key.add(id);
      out.push(p);
    }
  return out;
})();

function Eye() {
  const { camera, size } = useThree();
  useFrame(() => {
    const half = Math.tan((FOV * Math.PI) / 360);
    const far = Math.max(1, 1.02 / (size.width / size.height)) / (2 * half);
    camera.position.set(0, 0, far);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }, -1);
  return null;
}

export default function FibreScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.55}>
      <directionalLight position={[2, 4, 4]} intensity={2.5} color="#FFF2E6" />
      <directionalLight position={[4, 1, -1]} intensity={1.6} color="#FFFFFF" />
      <directionalLight position={[-4, -1, -2]} intensity={2.4} color={state.colors.rim} />
      <Eye />
      <Muscle state={state} />
    </Shell>
  );
}
