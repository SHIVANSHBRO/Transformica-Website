// "Inside the knee" on /injury-rehab: one knee that bends the way a knee does.
// The thigh stays still, the shin rolls round it, the kneecap glides in its
// groove, and every ligament and tendon follows the two bones it's tied to.
//   state.bend: 0 straight … 1 deep, or null to let it swing by itself
//   state.part: "cushion" | "ligament" | "kneecap" | "tendon" | "thigh"
//   state.mark: moves the name tag (x, y, shown)
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import model from "../../assets/goals/anatomy/knee.bin?url";
import { useCast } from "./cast.js";
import { ghostly, haunt } from "./ghost.js";
import { painted } from "./kit.js";
import { fibreGeometry } from "./muscles.js";
import { Shell, ease, seeded, useTurn } from "./shell.jsx";

const FOV = 24;
const SIZE = 10; // drawn ten times as large, so the light behaves
const LOOK = { at: [0, 0, 8], to: [0, 0, 0] };
const DEEP = (112 * Math.PI) / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = V(-0.01, 0.003, 0); // what the shin turns about
const round = (t) => Math.hypot(0.0315 * Math.sin(t), 0.0262 * Math.cos(t)); // the thigh's end is longer than it is deep

// where the camera stands for each part: turned, tipped, looking at, and how much it takes in
const VIEWS = {
  cushion: { yaw: 0.72, pitch: 0.42, y: -0.022, h: 0.15 },
  ligament: { yaw: 0.5, pitch: 0.12, y: -0.018, h: 0.17 },
  kneecap: { yaw: 0.42, pitch: 0.08, y: 0.004, h: 0.2 },
  tendon: { yaw: 0.66, pitch: 0.04, y: -0.018, h: 0.21 },
  thigh: { yaw: 0.6, pitch: 0.06, y: 0.03, h: 0.25 },
};
// what turns to glass so the part can be seen
const GLASS = {
  cushion: { thigh: 0.93, capThigh: 0.9, kneecap: 0.95, muscle: 0.95, quad: 0.9, patellar: 0.9 },
  ligament: { thigh: 0.9, capThigh: 0.95, kneecap: 0.95, muscle: 0.95, quad: 0.92, patellar: 0.92 },
  kneecap: {},
  tendon: {},
  thigh: {},
};
const LIT = { cushion: ["cushionIn", "cushionOut"], ligament: ["acl", "pcl", "mcl", "lcl"], kneecap: ["kneecap"], tendon: ["patellar", "quad"], thigh: ["muscle"] };

/* ─── bands of tissue between two bones ───────────────────────────────── */
const ROWS = 26;
const COLS = 14;
class Band {
  /** `narrow`: how much of its width is gone at its last end. */
  constructor(wide, thick, across, narrow = 0) {
    Object.assign(this, { wide, thick, across, narrow });
    const n = (ROWS + 1) * (COLS + 1);
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const uv = new Float32Array(n * 2);
    const index = [];
    for (let i = 0; i <= ROWS; i++)
      for (let j = 0; j <= COLS; j++) {
        const k = i * (COLS + 1) + j;
        uv.set([j / COLS, i / ROWS], k * 2);
        if (i < ROWS && j < COLS) index.push(k, k + 1, k + COLS + 1, k + 1, k + COLS + 2, k + COLS + 1);
      }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    this.t = { a: V(), b: V(), c: V(), p: V(), n: V() };
  }
  /** Runs the band through these points. */
  move(points) {
    const curve = new THREE.CatmullRomCurve3(points);
    const { a: along, b: side, c: out, p, n } = this.t;
    const [pos, nor] = [this.geo.attributes.position, this.geo.attributes.normal];
    for (let i = 0; i <= ROWS; i++) {
      const u = i / ROWS;
      const at = curve.getPoint(u);
      along.copy(curve.getTangent(u));
      side.copy(this.across).addScaledVector(along, -this.across.dot(along)).normalize();
      out.crossVectors(along, side);
      const flare = this.narrow ? 1 - this.narrow * THREE.MathUtils.smoothstep(u, 0.45, 1) : 1 + 0.38 * Math.abs(2 * u - 1) ** 5; // it spreads where it grips the bone
      for (let j = 0; j <= COLS; j++) {
        const a = (j / COLS) * Math.PI * 2;
        const [x, y] = [Math.cos(a) * this.wide * flare, Math.sin(a) * this.thick];
        const k = i * (COLS + 1) + j;
        p.copy(at).addScaledVector(side, x).addScaledVector(out, y);
        n.copy(side).multiplyScalar(x / this.wide ** 2).addScaledVector(out, y / this.thick ** 2).normalize();
        pos.setXYZ(k, p.x, p.y, p.z);
        nor.setXYZ(k, n.x, n.y, n.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
}
/** Pale strands running along a tendon. */
const strands = (color) =>
  painted(256, 256, (g, w, h) => {
    const r = seeded(5);
    g.fillStyle = "#808080";
    if (color) g.fillStyle = "#F0E4D2";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const x = r() * w;
      const v = Math.floor(70 + r() * 185);
      g.strokeStyle = color ? ["#FFFFFF", "#D9C2A2", "#C9A984", "#FFF6E8"][i % 4] : `rgb(${v},${v},${v})`;
      g.globalAlpha = 0.25 + r() * 0.35;
      g.lineWidth = 0.8 + r() * 2.4;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + (r() - 0.5) * 10, h * 0.3, x + (r() - 0.5) * 10, h * 0.7, x, h);
      g.stroke();
    }
  }, color);

/* ─── how it moves ────────────────────────────────────────────────────── */
const spin = (p, t, to = V()) => {
  const [c, s] = [Math.cos(-t), Math.sin(-t)];
  const [x, y] = [p.x - C.x, p.y - C.y - (round(t) - round(0))];
  return to.set(C.x + x * c - y * s, C.y + x * s + y * c, p.z);
};
const TUBER = V(0.0262, -0.071, 0.003); // where the kneecap's tendon holds on to the shin
const CORD = 0.0585;
const POLE = 0.0235; // from the kneecap's middle to its lower tip
function capAt(a) {
  const r = 0.0485 - 0.0072 * THREE.MathUtils.smoothstep(-a, 0.1, 1.2);
  return { x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r, a: a * 0.86 };
}
/** How far down its groove the kneecap has been pulled: as far as its tendon lets it. */
function kneecap(t) {
  const hold = spin(TUBER, t);
  let [lo, hi] = [-1.75, 0.75];
  for (let i = 0; i < 18; i++) {
    const m = (lo + hi) / 2;
    const p = capAt(m);
    const [x, y] = [p.x + Math.sin(p.a) * POLE, p.y - Math.cos(p.a) * POLE];
    if (Math.hypot(x - hold.x, y - hold.y) > CORD) hi = m;
    else lo = m;
  }
  return { ...capAt(lo), hold };
}

/** Where each part's name points. */
const TAGS = {
  cushion: (p, t) => spin(V(0.006, -0.026, 0.036), t, p),
  ligament: (p) => p.set(-0.002, -0.012, 0.012),
  kneecap: (p, t, cap) => p.copy(cap).add(V(0.008, 0.004, 0.016)),
  tendon: (p, t) => spin(V(0.031, -0.05, 0.012), t, p),
  thigh: (p) => p.set(0.034, 0.088, 0.018),
};

const MUSCLES = [
  { from: V(0.041, 0.21, 0.004), wide: 0.0195, deep: 0.0135, to: [0.0085, 0.019, 0.001] }, // down the front
  { from: V(0.012, 0.185, 0.036), wide: 0.019, deep: 0.0175, to: [0.0, 0.027, 0.0155] }, // the outer one
  { from: V(0.006, 0.165, -0.034), wide: 0.02, deep: 0.0185, to: [-0.001, 0.017, -0.0165] }, // the drop above the inner side
];

function Knee({ state, made }) {
  const { camera, size } = useThree();
  const drag = useTurn(1.5);
  const glow = useMemo(() => new THREE.Color(state.colors.glow), [state.colors.glow]);
  const kit = useMemo(() => {
    const [map, bump] = [strands(true), strands(false)];
    const sky = [0.112 * SIZE, 0.15 * SIZE];
    const bone = (fade) => ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.45, emissive: glow, emissiveIntensity: 0 }), { fade, sky });
    const cap = () => ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, color: "#DCEBF5", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12, emissive: "#5E86A8", emissiveIntensity: 0.12 }));
    const pad = () => ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, color: "#F3DFC6", roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.2, emissive: glow, emissiveIntensity: 0 }));
    const band = (color) => ghostly(new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 1.6, color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.3, emissive: glow, emissiveIntensity: 0, side: THREE.DoubleSide }), { sky });
    const [X, Z] = [V(1, 0, 0), V(0, 0, 1)];
    const bands = { acl: new Band(0.0052, 0.0036, X), pcl: new Band(0.0056, 0.0042, X), mcl: new Band(0.0088, 0.0018, X), lcl: new Band(0.0034, 0.0026, X), patellar: new Band(0.0125, 0.0028, Z), quad: new Band(0.0145, 0.0034, Z, 0.78) };
    const mats = {
      thigh: bone(), shin: bone([0.118, 0.166]), kneecap: bone(), capThigh: cap(), capShin: cap(), cushionIn: pad(), cushionOut: pad(),
      acl: band("#FFE9CF"), pcl: band("#F6DDBE"), mcl: band("#FFF1DE"), lcl: band("#FFF1DE"), patellar: band("#FFF3E2"), quad: band("#FFF3E2"),
      muscle: ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, emissive: "#5A0A12", emissiveIntensity: 0.3 }), { sky }),
    };
    return { map, bump, bands, mats, belly: fibreGeometry() };
  }, [glow]);
  useEffect(
    () => () => {
      [kit.map, kit.bump, kit.belly, ...Object.values(kit.mats), ...Object.values(kit.bands).map((b) => b.geo)].forEach((x) => x.dispose());
    },
    [kit],
  );
  const refs = useRef({});
  const shin = useRef();
  const cap = useRef();
  const bellies = useRef([]);
  const now = useRef({ t: null, was: -1, view: null, lit: {} });
  const q = useMemo(() => ({ p: V(), along: V(1, 0, 0), d: V(), turn: new THREE.Quaternion(), roll: new THREE.Quaternion() }), []);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const time = st.clock.elapsedTime;
    const N = now.current;
    const want = state.bend === null ? 0.36 - 0.3 * Math.cos(time * 0.75) : state.bend + 0.012 * Math.sin(time * 1.3);
    N.t = N.t === null ? want : ease(N.t, want, dt, 7);
    const t = N.t * DEEP;
    if (Math.abs(t - N.was) > 1e-4) {
      N.was = t;
      shin.current.rotation.z = -t;
      const o = spin(V(0, 0, 0), t, q.p);
      shin.current.position.copy(o);
      const slip = Math.sin(t) * 0.0045; // the cushions slide back a little as it bends
      for (const k of LIT.cushion) refs.current[k].position.x = -slip;
      const p = kneecap(t);
      cap.current.position.set(p.x, p.y, 0.001);
      cap.current.rotation.z = p.a;
      const on = (x, y, z = 0.001) => V(p.x + Math.cos(p.a) * x - Math.sin(p.a) * y, p.y + Math.sin(p.a) * x + Math.cos(p.a) * y, z);
      const of = (x, y, z) => spin(V(x, y, z), t);
      const { bands } = kit;
      bands.acl.move([V(-0.018, 0.006, 0.0082), V(-0.012, -0.008, 0.0045).lerp(of(-0.012, -0.008, 0.0045), 0.3), of(-0.002, -0.026, 0.0002), of(0.006, -0.0355, -0.002)]);
      bands.pcl.move([V(0.002, -0.002, -0.0085), V(-0.008, -0.013, -0.005).lerp(of(-0.008, -0.013, -0.005), 0.4), of(-0.022, -0.028, -0.001), of(-0.0295, -0.044, 0.001)]);
      const [m0, m1, l0, l1] = [V(-0.006, 0.026, -0.0385), of(0.003, -0.06, -0.0305), V(-0.006, 0.024, 0.0425), of(-0.017, -0.052, 0.0425)];
      bands.mcl.move([m0, m0.clone().lerp(m1, 0.42).setZ(-0.0445), m1, of(0.005, -0.088, -0.0165)]);
      bands.lcl.move([l0, l0.clone().lerp(l1, 0.5).setZ(0.0462), l1]);
      bands.patellar.move([on(0.0045, -0.012), on(0.0052, -0.024), on(0.0052, -0.024).lerp(p.hold, 0.55).add(V(0.0016, 0, 0)), p.hold.clone(), of(0.0245, -0.0845, 0.003)]);
      // it ends inside the front muscle, wherever that is
      const front = on(...MUSCLES[0].to);
      const high = front.clone().lerp(MUSCLES[0].from, 0.4);
      bands.quad.move([on(0.0045, 0.012), on(0.0055, 0.023), front.clone().lerp(MUSCLES[0].from, 0.14), high]);
      MUSCLES.forEach((m, i) => {
        const end = on(...m.to);
        q.d.subVectors(end, m.from);
        const long = q.d.length();
        const b = bellies.current[i];
        b.position.copy(m.from).addScaledVector(q.d, 0.5);
        b.quaternion.setFromUnitVectors(q.along, q.d.normalize());
        const thin = Math.sqrt(0.13 / long);
        b.scale.set(long, m.deep * thin, m.wide * thin);
      });
    }
    // which part is lit, and what's glass
    const k = 1 - Math.exp(-6 * dt);
    const pulse = 0.62 + 0.38 * Math.sin(time * 2.4);
    const glass = GLASS[state.part];
    for (const id in refs.current) haunt(refs.current[id], glass[id] ?? 0, k, id === "muscle" ? 2 : 0);
    bellies.current.forEach((b) => haunt(b, glass.muscle ?? 0, 1, 2));
    for (const id in kit.mats) {
      if (/^cap/.test(id)) continue;
      const on = LIT[state.part].includes(id) ? 1 : 0;
      N.lit[id] = ease(N.lit[id] ?? 0, on, dt, 6);
      kit.mats[id].emissiveIntensity = id === "muscle" ? 0.3 + N.lit[id] * (0.35 + 0.35 * pulse) : N.lit[id] * (id === "kneecap" ? 0.08 + 0.16 * pulse : 0.16 + 0.26 * pulse);
    }
    // the camera
    const v = VIEWS[state.part];
    const n = (N.view ??= { ...v });
    for (const id in v) n[id] = ease(n[id], v[id], dt, 3);
    const yaw = Math.PI / 2 - n.yaw - drag.current + st.pointer.x * 0.14 + Math.sin(time * 0.35) * 0.07;
    const half = Math.tan((FOV * Math.PI) / 360);
    const far = Math.max(n.h / (2 * half), 0.15 / (2 * half * (size.width / size.height))) * SIZE;
    const y = n.y * SIZE;
    camera.position.set(Math.sin(yaw) * Math.cos(n.pitch) * far, y + Math.sin(n.pitch) * far, Math.cos(yaw) * Math.cos(n.pitch) * far);
    camera.lookAt(0, y, 0);
    camera.updateMatrixWorld();
    if (state.mark) {
      const p = TAGS[state.part](q.p, t, cap.current.position).multiplyScalar(SIZE).project(camera);
      state.mark((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height, 1);
    }
  });
  const Part = (id) => <mesh key={id} ref={(el) => el && (refs.current[id] = el)} geometry={made[id] ?? kit.bands[id].geo} material={kit.mats[id]} frustumCulled={false} />;
  return (
    <group scale={SIZE}>
      {["thigh", "capThigh", ...Object.keys(kit.bands)].map(Part)}
      <group ref={cap}>{Part("kneecap")}</group>
      <group ref={shin}>{["shin", "capShin", "cushionIn", "cushionOut"].map(Part)}</group>
      {MUSCLES.map((_, i) => (
        <mesh key={i} ref={(el) => el && (bellies.current[i] = el)} geometry={kit.belly} material={kit.mats.muscle} frustumCulled={false} />
      ))}
    </group>
  );
}

export default function KneeScene({ state, onFallback, ...rest }) {
  const made = useCast(model, onFallback);
  if (!made) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={FOV} env={0.5}>
      <directionalLight position={[5, 6, 5]} intensity={2.5} color="#FFF6EA" />
      <directionalLight position={[-4, 2, -5]} intensity={2.6} color={state.colors.rim} />
      <directionalLight position={[2, -4, 3]} intensity={0.5} color="#FFD9B0" />
      <Knee state={state} made={made} />
    </Shell>
  );
}
