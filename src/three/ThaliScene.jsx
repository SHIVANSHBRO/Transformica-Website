// A steel thali in 3D for the "How it works" section, balanced the way a
// coach would: dal, palak paneer with extra paneer, hung curd raita, half a
// katori of rice, one roti and a sprout salad (values in data/thali.js). Tap a dish (here or in the list beside it) and
// it lifts off the plate on a mint ring while the panel shows what it adds.
// Everything is modelled and textured in code: no downloads. The PCOS page
// (three/goals/CalmThaliScene.jsx) uses the same dishes.
// Rendered on demand (only when something moves), and lazily loaded.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const PLATE_R = 2.24;
const KATORI_RING = 1.36;
const at = (deg) => [Math.cos((deg * Math.PI) / 180) * KATORI_RING, Math.sin((deg * Math.PI) / 180) * KATORI_RING];

// Where each dish sits on the plate (x, z) and how wide its footprint is.
const LAYOUT = {
  dal: { p: at(-150), r: 0.6 },
  sabzi: { p: at(-90), r: 0.6 },
  raita: { p: at(-30), r: 0.6 },
  rice: { p: [-0.76, 0.9], r: 0.56 },
  roti: { p: [0.84, 0.86], r: 0.74 },
  salad: { p: [0.0, 0.0], r: 0.56 },
};

const MINT = new THREE.Color("#17C98F");

/* ─── small helpers ─────────────────────────────────────────────────────── */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function paintTexture(size, paint, { color = true } = {}) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  paint(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

export function speckle(g, rand, { count, color, rMin, rMax, area, cx, cy, stretch = 1, alpha = 1 }) {
  g.fillStyle = color;
  g.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * area;
    const r = rMin + rand() * (rMax - rMin);
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * stretch, r, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

export function blotches(g, rand, { count, colors, rMin, rMax, area, cx, cy, alpha }) {
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * area;
    const r = rMin + rand() * (rMax - rMin);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const col = colors[Math.floor(rand() * colors.length)];
    grad.addColorStop(0, col);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = alpha;
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
}

/* ─── textures ──────────────────────────────────────────────────────────── */
export function makeTextures() {
  const brushed = paintTexture(
    512,
    (g, s) => {
      const rand = seeded(7);
      for (let y = 0; y < s; y++) {
        const v = 42 + rand() * 42;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(0, y, s, 1);
      }
    },
    { color: false },
  );

  const dal = paintTexture(512, (g, s) => {
    const rand = seeded(11);
    const c = s / 2;
    const base = g.createRadialGradient(c * 0.9, c * 0.85, 10, c, c, c);
    base.addColorStop(0, "#F2BE4E");
    base.addColorStop(0.7, "#E3A236");
    base.addColorStop(1, "#C9862A");
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    blotches(g, rand, { count: 26, colors: ["#F7D06A", "#D8932C"], rMin: 20, rMax: 60, area: c * 0.85, cx: c, cy: c, alpha: 0.45 });
    // ghee swirl
    g.strokeStyle = "rgba(255, 226, 140, 0.55)";
    g.lineWidth = 7;
    g.beginPath();
    for (let a = 0; a < Math.PI * 3.2; a += 0.05) {
      const r = 30 + a * 22;
      g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r * 0.92);
    }
    g.stroke();
    speckle(g, rand, { count: 70, color: "#4A2A12", rMin: 2.5, rMax: 4, area: c * 0.8, cx: c, cy: c, stretch: 2.4 }); // jeera
    speckle(g, rand, { count: 40, color: "#1D1410", rMin: 2.5, rMax: 3.5, area: c * 0.8, cx: c, cy: c }); // rai
    speckle(g, rand, { count: 9, color: "#A62A16", rMin: 6, rMax: 10, area: c * 0.65, cx: c, cy: c, stretch: 1.8 }); // chilli
    speckle(g, rand, { count: 22, color: "#3E8A32", rMin: 6, rMax: 11, area: c * 0.55, cx: c * 1.05, cy: c * 0.95, stretch: 1.4 }); // dhania
  });

  const palak = paintTexture(512, (g, s) => {
    const rand = seeded(23);
    const c = s / 2;
    g.fillStyle = "#3C6A2C";
    g.fillRect(0, 0, s, s);
    blotches(g, rand, { count: 60, colors: ["#2C5221", "#4E8238", "#5B8F3F"], rMin: 16, rMax: 46, area: c, cx: c, cy: c, alpha: 0.6 });
    g.strokeStyle = "rgba(245, 236, 210, 0.75)"; // a swirl of cream
    g.lineWidth = 6;
    g.beginPath();
    for (let a = 0; a < Math.PI * 2.4; a += 0.05) {
      const r = 40 + a * 24;
      g.lineTo(c + 18 + Math.cos(a) * r, c - 10 + Math.sin(a) * r);
    }
    g.stroke();
  });

  // hung curd: thick, smooth and white, spooned in a swirl
  const raita = paintTexture(512, (g, s) => {
    const rand = seeded(31);
    const c = s / 2;
    g.fillStyle = "#F8F6F0";
    g.fillRect(0, 0, s, s);
    blotches(g, rand, { count: 26, colors: ["#FFFFFF", "#ECE7DC"], rMin: 26, rMax: 64, area: c, cx: c, cy: c, alpha: 0.55 });
    g.strokeStyle = "rgba(214, 206, 190, 0.7)";
    g.lineWidth = 5;
    g.beginPath();
    for (let a = 0; a < Math.PI * 3.4; a += 0.04) {
      const r = 18 + a * 20;
      g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    g.stroke();
    speckle(g, rand, { count: 26, color: "#7FB35A", rMin: 4, rMax: 8, area: c * 0.8, cx: c, cy: c, stretch: 1.4, alpha: 0.85 }); // cucumber
    speckle(g, rand, { count: 70, color: "#B5452A", rMin: 1.5, rMax: 3, area: c * 0.22, cx: c * 1.04, cy: c * 0.96, alpha: 0.75 }); // chilli
    speckle(g, rand, { count: 18, color: "#5A3618", rMin: 2, rMax: 3, area: c * 0.3, cx: c, cy: c, stretch: 2.2 }); // jeera
    speckle(g, rand, { count: 4, color: "#3E8A32", rMin: 10, rMax: 14, area: c * 0.35, cx: c * 0.92, cy: c * 1.05, stretch: 1.6 }); // mint
  });

  const roti = paintTexture(512, (g, s) => {
    const rand = seeded(43);
    const c = s / 2;
    const base = g.createRadialGradient(c, c, 0, c, c, c);
    base.addColorStop(0, "#E7BC7C");
    base.addColorStop(0.85, "#D9A867");
    base.addColorStop(1, "#B9844A");
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    blotches(g, rand, { count: 55, colors: ["#A8692F", "#B9783A"], rMin: 10, rMax: 34, area: c * 0.95, cx: c, cy: c, alpha: 0.55 });
    speckle(g, rand, { count: 45, color: "#4E2A12", rMin: 2, rMax: 6, area: c * 0.95, cx: c, cy: c, alpha: 0.7 });
    speckle(g, rand, { count: 90, color: "#F4E3C3", rMin: 1.5, rMax: 3.5, area: c * 0.95, cx: c, cy: c, alpha: 0.5 });
  });

  const cucumber = paintTexture(256, (g, s) => {
    const c = s / 2;
    g.fillStyle = "#2E6326";
    g.fillRect(0, 0, s, s);
    g.fillStyle = "#B9D58E";
    g.beginPath();
    g.arc(c, c, c * 0.88, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#DCEBB8";
    g.beginPath();
    g.arc(c, c, c * 0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#EEF4D8";
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 4; k++) {
        const a = (i / 3) * Math.PI * 2 + 0.6;
        const d = c * (0.16 + k * 0.08);
        g.beginPath();
        g.ellipse(c + Math.cos(a) * d, c + Math.sin(a) * d, 5, 3, a, 0, Math.PI * 2);
        g.fill();
      }
    }
  });

  const tomato = paintTexture(256, (g, s) => {
    const c = s / 2;
    g.fillStyle = "#C8301F";
    g.fillRect(0, 0, s, s);
    g.fillStyle = "#E2483A";
    g.beginPath();
    g.arc(c, c, c * 0.9, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      g.fillStyle = "#F48A63";
      g.beginPath();
      g.ellipse(c + Math.cos(a) * c * 0.45, c + Math.sin(a) * c * 0.45, c * 0.28, c * 0.18, a, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#F3D27A";
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.arc(c + Math.cos(a + (k - 1.5) * 0.18) * c * 0.48, c + Math.sin(a + (k - 1.5) * 0.18) * c * 0.48, 3.2, 0, Math.PI * 2);
        g.fill();
      }
    }
  });

  return { brushed, dal, palak, raita, roti, cucumber, tomato };
}

/** Soft navy shadow under the plate; fully transparent well inside its own edges. */
export function makeShadowTexture() {
  return paintTexture(256, (g, s) => {
    const c = s / 2;
    const grad = g.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, "rgba(14, 19, 48, 0.55)");
    grad.addColorStop(0.62, "rgba(14, 19, 48, 0.42)");
    grad.addColorStop(0.8, "rgba(14, 19, 48, 0.12)");
    grad.addColorStop(0.96, "rgba(14, 19, 48, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });
}

/* ─── geometry ──────────────────────────────────────────────────────────── */
const v2 = (r, y) => new THREE.Vector2(r, y);

export function plateGeometry() {
  // Traced underside first, then over the lip and inward across the top, so
  // LatheGeometry's normals face out of the metal everywhere.
  const pts = [
    v2(0, 0), v2(1.7, 0), v2(2.0, 0.012), v2(2.12, 0.07), v2(2.22, 0.15), v2(2.255, 0.17), v2(2.255, 0.19),
    v2(2.235, 0.198), v2(2.2, 0.18), v2(2.15, 0.12), v2(2.08, 0.06), v2(1.98, 0.034), v2(1.7, 0.03), v2(0, 0.03),
  ];
  const geo = new THREE.LatheGeometry(pts, 128);
  return geo;
}

function katoriGeometry() {
  const pts = [
    v2(0, 0.0), v2(0.34, 0.0), v2(0.42, 0.025), v2(0.5, 0.12), v2(0.55, 0.26), v2(0.575, 0.345), v2(0.588, 0.362),
    v2(0.578, 0.372), v2(0.56, 0.36), v2(0.535, 0.27), v2(0.485, 0.14), v2(0.41, 0.05), v2(0.33, 0.03), v2(0, 0.03),
  ];
  return new THREE.LatheGeometry(pts, 72);
}

function riceGeometry() {
  const geo = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = geo.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const n = 1 + 0.05 * Math.sin(p.x * 9 + p.z * 4) * Math.cos(p.z * 8 - p.x * 3) + 0.025 * Math.sin(p.x * 23 + p.z * 19);
    p.multiplyScalar(n);
    p.x *= 0.66;
    p.y *= 0.3;
    p.z *= 0.56;
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ─── dishes ────────────────────────────────────────────────────────────── */
export const steelProps = { color: "#D3D8E0", metalness: 1, roughness: 1, clearcoat: 0.35, clearcoatRoughness: 0.2 };

/** A katori's filling: flat, or domed a little above the rim for thick food. */
function fillGeometry(dome) {
  if (!dome) return new THREE.CircleGeometry(0.535, 64);
  const geo = new THREE.RingGeometry(0.0001, 0.535, 64, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const d = Math.hypot(pos.getX(i), pos.getY(i)) / 0.535;
    pos.setZ(i, dome * (1 - d * d));
  }
  geo.computeVertexNormals();
  return geo;
}

export function Katori({ fillMap, fillRoughness = 0.42, dome = 0, children }) {
  const geo = useMemo(() => katoriGeometry(), []);
  const fill = useMemo(() => fillGeometry(dome), [dome]);
  useEffect(() => () => [geo, fill].forEach((g) => g.dispose()), [geo, fill]);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial {...steelProps} roughness={0.24} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={fill} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.29, 0]} receiveShadow>
        <meshStandardMaterial map={fillMap} roughness={fillRoughness} />
      </mesh>
      {children}
    </group>
  );
}

function PaneerCubes() {
  const geo = useMemo(() => new RoundedBoxGeometry(0.13, 0.1, 0.13, 3, 0.025), []);
  useEffect(() => () => geo.dispose(), [geo]);
  // extra paneer: ten cubes
  const spots = [
    [-0.18, 0.1, 0.6],
    [0.16, -0.12, 1.4],
    [0.05, 0.24, 0.2],
    [-0.2, -0.17, 2.2],
    [0.28, 0.08, 1.0],
    [-0.02, 0.0, 1.8],
    [-0.36, -0.02, 0.4],
    [0.2, 0.3, 2.6],
    [0.02, -0.34, 1.1],
    [0.34, -0.16, 0.3],
  ];
  return spots.map(([x, z, ry], i) => (
    <mesh key={i} geometry={geo} position={[x, 0.31, z]} rotation={[0.08 * (i % 2 ? 1 : -1), ry, 0.06]} castShadow>
      <meshStandardMaterial color="#F4EAD0" roughness={0.6} />
    </mesh>
  ));
}

export function Rice() {
  const mound = useMemo(() => riceGeometry(), []);
  const grain = useMemo(() => new THREE.CapsuleGeometry(0.016, 0.05, 2, 6), []);
  const grains = useRef();
  useEffect(() => () => [mound, grain].forEach((g) => g.dispose()), [mound, grain]);
  useEffect(() => {
    const rand = seeded(5);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3(1, 1, 1);
    const col = new THREE.Color();
    for (let i = 0; i < grains.current.count; i++) {
      const th = Math.acos(1 - rand() * 0.97);
      const ph = rand() * Math.PI * 2;
      const k = 1.02 + rand() * 0.03;
      pos.set(Math.sin(th) * Math.cos(ph) * 0.66 * k, Math.cos(th) * 0.3 * k, Math.sin(th) * Math.sin(ph) * 0.56 * k);
      e.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      q.setFromEuler(e);
      m.compose(pos, q, scl);
      grains.current.setMatrixAt(i, m);
      const t = 0.93 + rand() * 0.07;
      grains.current.setColorAt(i, col.setRGB(t, t * 0.985, t * 0.95));
    }
    grains.current.instanceMatrix.needsUpdate = true;
    if (grains.current.instanceColor) grains.current.instanceColor.needsUpdate = true;
  }, []);
  // half a katori: the full mound scaled to half its volume
  return (
    <group scale={0.79}>
      <mesh geometry={mound} castShadow receiveShadow>
        <meshStandardMaterial color="#F1ECE0" roughness={0.62} />
      </mesh>
      <instancedMesh ref={grains} args={[grain, undefined, 620]} castShadow>
        <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
      </instancedMesh>
      {/* a little dhania on top */}
      {[
        [0.05, 0.3, -0.02],
        [-0.12, 0.28, 0.08],
        [0.14, 0.27, 0.1],
      ].map((p, i) => (
        <mesh key={i} position={p} rotation={[-Math.PI / 2 + 0.3, 0, i]}>
          <circleGeometry args={[0.035, 10]} />
          <meshStandardMaterial color="#3E8A32" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

export function Roti({ map }) {
  const geo = useMemo(() => new THREE.CylinderGeometry(0.66, 0.66, 0.03, 64), []);
  useEffect(() => () => geo.dispose(), [geo]);
  // Cylinder caps use the same UV square as the canvas, so one texture works.
  const mats = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ color: "#C99353", roughness: 0.8 });
    const cap = new THREE.MeshStandardMaterial({ map, roughness: 0.78 });
    return [side, cap, cap];
  }, [map]);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  return (
    <mesh geometry={geo} material={mats} position={[0, 0.05, 0]} rotation={[0.03, 0.4, 0.01]} castShadow receiveShadow />
  );
}

/** A heap of moong sprouts: green beans (a few split, showing yellow), each with a pale tail. */
export function Sprouts({ count = 170, radius = 0.3, height = 0.15 }) {
  const bean = useMemo(() => new THREE.SphereGeometry(1, 12, 8), []);
  const tail = useMemo(() => new THREE.CapsuleGeometry(0.008, 1, 2, 6), []);
  const beans = useRef();
  const tails = useRef();
  useEffect(() => () => [bean, tail].forEach((g) => g.dispose()), [bean, tail]);
  useEffect(() => {
    const rand = seeded(61);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const tq = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const tp = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const beanSize = new THREE.Vector3(0.047, 0.033, 0.033);
    const tailSize = new THREE.Vector3(1, 1, 1);
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * radius;
      const y = 0.03 + height * (1 - (d / radius) ** 2) * (0.65 + rand() * 0.35);
      p.set(Math.cos(a) * d, y, Math.sin(a) * d);
      e.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      q.setFromEuler(e);
      m.compose(p, q, beanSize);
      beans.current.setMatrixAt(i, m);
      const r = rand();
      beans.current.setColorAt(i, col.set(r < 0.1 ? "#D9C65A" : r < 0.55 ? "#4C7F27" : "#62982F"));
      // the tail grows from one end of the bean, pointing up out of the heap
      dir.set(1, 0, 0).applyQuaternion(q);
      if (dir.y < 0) dir.negate();
      const len = 0.025 + rand() * 0.045;
      tp.copy(p).addScaledVector(dir, 0.04 + len / 2);
      tq.setFromUnitVectors(up, dir);
      tailSize.set(1, len, 1);
      m.compose(tp, tq, tailSize);
      tails.current.setMatrixAt(i, m);
    }
    beans.current.instanceMatrix.needsUpdate = true;
    if (beans.current.instanceColor) beans.current.instanceColor.needsUpdate = true;
    tails.current.instanceMatrix.needsUpdate = true;
  }, [count, radius, height]);
  return (
    <group>
      <instancedMesh ref={beans} args={[bean, undefined, count]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.42} />
      </instancedMesh>
      <instancedMesh ref={tails} args={[tail, undefined, count]} castShadow>
        <meshStandardMaterial color="#F2EBD3" roughness={0.5} />
      </instancedMesh>
    </group>
  );
}

/** Sprout salad: a heap of moong sprouts with cucumber, tomato and onion around it. */
export function Salad({ cucumberMap, tomatoMap }) {
  const cuc = useMemo(() => new THREE.CylinderGeometry(0.15, 0.15, 0.04, 40), []);
  const tom = useMemo(() => new THREE.CylinderGeometry(0.17, 0.17, 0.04, 40), []);
  const onion = useMemo(() => new THREE.TorusGeometry(0.13, 0.016, 10, 48), []);
  useEffect(() => () => [cuc, tom, onion].forEach((g) => g.dispose()), [cuc, tom, onion]);
  const cucMats = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ color: "#2E6326", roughness: 0.5 });
    const cap = new THREE.MeshStandardMaterial({ map: cucumberMap, roughness: 0.35 });
    return [side, cap, cap];
  }, [cucumberMap]);
  const tomMats = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ color: "#B92A1A", roughness: 0.35 });
    const cap = new THREE.MeshStandardMaterial({ map: tomatoMap, roughness: 0.3 });
    return [side, cap, cap];
  }, [tomatoMap]);
  useEffect(() => () => [...cucMats, ...tomMats].forEach((m) => m.dispose()), [cucMats, tomMats]);

  const cucumbers = [
    [-0.36, 0.05, 0.24, 0.12],
    [-0.2, 0.06, 0.31, 0.2],
    [-0.03, 0.07, 0.34, 0.26],
    [0.14, 0.08, 0.32, 0.3],
  ];
  const tomatoes = [
    [-0.26, 0.05, -0.33, -0.1],
    [0.04, 0.06, -0.38, -0.16],
    [0.32, 0.06, -0.27, -0.2],
  ];
  return (
    <group>
      {cucumbers.map(([x, y, z, tilt], i) => (
        <mesh key={`c${i}`} geometry={cuc} material={cucMats} position={[x, y, z]} rotation={[tilt, 0, -0.08]} castShadow receiveShadow />
      ))}
      {tomatoes.map(([x, y, z, tilt], i) => (
        <mesh key={`t${i}`} geometry={tom} material={tomMats} position={[x, y, z]} rotation={[tilt, 0, 0.1]} castShadow receiveShadow />
      ))}
      <Sprouts />
      <mesh geometry={onion} position={[0.42, 0.07, 0.06]} rotation={[-Math.PI / 2 + 0.15, 0, 0]} castShadow>
        <meshStandardMaterial color="#EBD9E6" roughness={0.35} />
      </mesh>
      <mesh geometry={onion} position={[-0.43, 0.07, -0.06]} rotation={[-Math.PI / 2 - 0.2, 0, 0]} scale={0.8} castShadow>
        <meshStandardMaterial color="#E7D2E2" roughness={0.35} />
      </mesh>
    </group>
  );
}

/* ─── interaction ───────────────────────────────────────────────────────── */
/** A dish on the plate: lifts when hovered or chosen, sits on a mint ring when chosen. */
function Dish({ id, selected, hovered, setHovered, onSelect, children }) {
  const group = useRef();
  const ring = useRef();
  const { p, r } = LAYOUT[id];
  const ringGeo = useMemo(() => new THREE.RingGeometry(r + 0.03, r + 0.085, 72), [r]);
  useEffect(() => () => ringGeo.dispose(), [ringGeo]);
  const isOn = selected === id;
  const isHover = hovered === id;
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [isOn, isHover, invalidate]);

  useFrame((state, dt) => {
    const target = isOn ? 0.16 : isHover ? 0.05 : 0;
    const g = group.current;
    const k = 1 - Math.exp(-dt * 10);
    g.position.y += (target - g.position.y) * k;
    const m = ring.current.material;
    const ringTarget = isOn ? 0.95 : 0;
    m.opacity += (ringTarget - m.opacity) * k;
    if (Math.abs(target - g.position.y) > 0.0005 || Math.abs(ringTarget - m.opacity) > 0.005) state.invalidate();
  });

  return (
    <group position={[p[0], 0.03, p[1]]}>
      <mesh ref={ring} geometry={ringGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <meshBasicMaterial color={MINT} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <group
        ref={group}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(id);
        }}
        onPointerOut={() => setHovered((h) => (h === id ? null : h))}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(id);
        }}
      >
        {children}
      </group>
    </group>
  );
}

function StudioEnvironment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.03).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.95;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

/** Looks down at the plate from the front and fits it to the stage. */
function Framing() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const aspect = size.width / size.height;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = 2.42;
    const halfH = 1.95;
    const distance = Math.max(halfH / tanHalf, halfW / (tanHalf * aspect)) + 1.2;
    const dir = new THREE.Vector3(0, 1.08, 0.92).normalize();
    camera.position.copy(dir.multiplyScalar(distance));
    camera.lookAt(0, -0.05, 0.12);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

/** Tilts the plate a touch toward the mouse (computers only). */
function Tilt({ capture, children }) {
  const ref = useRef();
  const target = useRef({ x: 0, y: 0 });
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (capture || !window.matchMedia("(pointer: fine)").matches) return undefined;
    const onMove = (e) => {
      target.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      invalidate();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [capture, invalidate]);
  useFrame((state, dt) => {
    const g = ref.current;
    const k = 1 - Math.exp(-dt * 4);
    const ty = -0.2 + target.current.x * 0.12;
    const tx = target.current.y * 0.04;
    g.rotation.y += (ty - g.rotation.y) * k;
    g.rotation.x += (tx - g.rotation.x) * k;
    if (Math.abs(ty - g.rotation.y) > 0.0005 || Math.abs(tx - g.rotation.x) > 0.0005) state.invalidate();
  });
  return (
    <group ref={ref} rotation={[0, -0.2, 0]}>
      {children}
    </group>
  );
}

function Thali({ selected, onSelect, hovered, setHovered }) {
  const tex = useMemo(() => makeTextures(), []);
  const plate = useMemo(() => plateGeometry(), []);
  const shadow = useMemo(() => makeShadowTexture(), []);
  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose());
      plate.dispose();
      shadow.dispose();
    },
    [tex, plate, shadow],
  );
  const dish = { selected, hovered, setHovered, onSelect };

  return (
    <group>
      {/* contact shadow of the plate on the page */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, -0.004, 0.16]}>
        <planeGeometry args={[PLATE_R * 2.5, PLATE_R * 2.5]} />
        <meshBasicMaterial map={shadow} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={plate} castShadow receiveShadow onClick={() => onSelect(null)}>
        <meshPhysicalMaterial {...steelProps} roughnessMap={tex.brushed} />
      </mesh>

      <Dish id="dal" {...dish}>
        <Katori fillMap={tex.dal} fillRoughness={0.3} />
      </Dish>
      <Dish id="sabzi" {...dish}>
        <Katori fillMap={tex.palak} fillRoughness={0.5}>
          <PaneerCubes />
        </Katori>
      </Dish>
      <Dish id="raita" {...dish}>
        <Katori fillMap={tex.raita} fillRoughness={0.5} dome={0.07} />
      </Dish>
      <Dish id="rice" {...dish}>
        <Rice />
      </Dish>
      <Dish id="roti" {...dish}>
        <Roti map={tex.roti} />
      </Dish>
      <Dish id="salad" {...dish}>
        <Salad cucumberMap={tex.cucumber} tomatoMap={tex.tomato} />
      </Dish>
    </group>
  );
}

function Scene({ selected, onSelect, hovered, setHovered, onReady, capture }) {
  const frames = useRef(0);
  useFrame((state) => {
    if (frames.current < 3) {
      frames.current += 1;
      if (frames.current === 3) onReady?.();
      else state.invalidate();
    }
  });
  return (
    <>
      <StudioEnvironment />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[-3.2, 6.5, 3.4]}
        intensity={2.3}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <directionalLight position={[4, 3, -2]} intensity={0.7} color="#9DB4FF" />
      <Tilt capture={capture}>
        <Thali selected={selected} onSelect={onSelect} hovered={hovered} setHovered={setHovered} />
      </Tilt>
    </>
  );
}

export default function ThaliScene({ selected, onSelect, hovered, setHovered, onReady }) {
  const wrap = useRef(null);
  const capture = useMemo(() => new URLSearchParams(window.location.search).has("capture"), []);

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  return (
    <div ref={wrap} style={{ position: "absolute", inset: 0 }}>
      <Canvas
        dpr={[1, 1.75]}
        frameloop="demand"
        shadows="percentage"
        camera={{ fov: 28, near: 0.1, far: 60, position: [0, 6, 5] }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: capture }}
        resize={{ scroll: false }}
        style={{ touchAction: "pan-y" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.setClearColor(0x000000, 0);
          if (capture) window.__txThaliCanvas = gl.domElement;
        }}
        onPointerMissed={() => setHovered(null)}
      >
        <Framing />
        <Scene
          selected={selected}
          onSelect={onSelect}
          hovered={hovered}
          setHovered={setHovered}
          onReady={onReady}
          capture={capture}
        />
      </Canvas>
    </div>
  );
}
