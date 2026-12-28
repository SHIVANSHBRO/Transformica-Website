// The kitchen behind the meals on the goal pages: Indian dishes modelled and
// painted in code, at one scale (a roti is 1.32 across, so 1 is about 11 cm).
// `Dish` lays one meal out by name; `MealScene.jsx` puts them on a table.
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Katori, Rice, Roti, Salad, Sprouts, blotches, makeTextures, paintTexture, plateGeometry, seeded, speckle, steelProps } from "../ThaliScene.jsx";

/* ─── one of each shape, picture and surface, shared by every dish ─────── */
class Cupboard {
  shelf = new Map();
  get(name, make) {
    if (!this.shelf.has(name)) this.shelf.set(name, make());
    return this.shelf.get(name);
  }
  empty() {
    for (const x of this.shelf.values()) (x.dispose ? [x] : Object.values(x)).forEach((y) => y.dispose?.());
    this.shelf.clear();
  }
}
const Kitchen = createContext(null);
export function KitchenFor({ children }) {
  const kit = useMemo(() => new Cupboard(), []);
  useEffect(() => () => kit.empty(), [kit]);
  return <Kitchen.Provider value={kit}>{children}</Kitchen.Provider>;
}
export const useKit = () => useContext(Kitchen);
export const std = (color, roughness = 0.6, more) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
export const gloss = (color, roughness = 0.35, more) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.6, clearcoatRoughness: 0.3, ...more });
export const Part = (p) => <mesh castShadow receiveShadow {...p} />;

/* ─── shaping ──────────────────────────────────────────────────────────── */
const wave = (p, f, s) => Math.sin(p.x * f + s) * Math.sin(p.y * f * 1.3 + s * 2.1) + Math.sin(p.z * f * 1.1 + s * 0.7) * Math.sin(p.x * f * 0.8 - p.y * f * 0.6 + s);
/** Pushes a smooth shape in and out a little, so food never looks machined. */
export function lumpy(geo, amount, freq, seed = 1) {
  const at = geo.attributes.position;
  const n = geo.attributes.normal;
  const p = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i);
    const d = amount * (wave(p, freq, seed) * 0.65 + wave(p, freq * 2.3, seed + 3) * 0.35);
    at.setXYZ(i, p.x + n.getX(i) * d, p.y + n.getY(i) * d, p.z + n.getZ(i) * d);
  }
  geo.computeVertexNormals();
  return geo;
}
export const lathe = (pts, seg = 72) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
/** Like a lathe, but round the edge of a soft rectangle: trays, boards and boxes. */
export function tray(pts, w, d, soft = 0.3, seg = 96) {
  const pos = [];
  const uv = [];
  const index = [];
  const bend = (v) => Math.sign(v) * Math.abs(v) ** soft;
  pts.forEach(([r, y], j) => {
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const [x, z] = [bend(Math.cos(a)) * w * r, bend(Math.sin(a)) * d * r];
      pos.push(x, y, z);
      uv.push(x / w / 2 + 0.5, z / d / 2 + 0.5);
      if (j && i < seg) {
        const [b, c] = [(j - 1) * (seg + 1) + i, j * (seg + 1) + i];
        index.push(b, c, b + 1, c, c + 1, b + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
/** A tube whose thickness changes along the way. */
export function taper(points, radius, seg = 60, around = 20) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, seg, 1, around);
  const at = g.attributes.position;
  const c = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const r = radius(i / seg);
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j;
      p.fromBufferAttribute(at, k).sub(c).multiplyScalar(r).add(c);
      at.setXYZ(k, p.x, p.y, p.z);
    }
  }
  g.computeVertexNormals();
  return g;
}
/** Folds a flat round over itself along its middle. */
export function folded(geo, r) {
  const at = geo.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    if (x <= 0) continue;
    const a = Math.min(x / r, Math.PI);
    const past = Math.max(0, x - Math.PI * r);
    at.setXYZ(i, Math.sin(a) * (r - y) - past, r - Math.cos(a) * (r - y), z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ─── pictures ─────────────────────────────────────────────────────────── */
export const fill = (g, s, c) => {
  g.fillStyle = c;
  g.fillRect(0, 0, s, s);
};
export const PAINT = {
  gravy: (g, s) => {
    const [r, c] = [seeded(3), s / 2];
    fill(g, s, "#B8461C");
    blotches(g, r, { count: 50, colors: ["#D9682A", "#97310F", "#E07E35"], rMin: 20, rMax: 60, area: c, cx: c, cy: c, alpha: 0.6 });
    speckle(g, r, { count: 60, color: "#F2A24A", rMin: 3, rMax: 9, area: c * 0.95, cx: c, cy: c, alpha: 0.55 });
    speckle(g, r, { count: 24, color: "#3E8A32", rMin: 5, rMax: 9, area: c * 0.75, cx: c, cy: c, stretch: 1.5 });
  },
  rajma: (g, s) => {
    const [r, c] = [seeded(5), s / 2];
    fill(g, s, "#8A2F17");
    blotches(g, r, { count: 50, colors: ["#A8431F", "#6E210F", "#B65227"], rMin: 20, rMax: 60, area: c, cx: c, cy: c, alpha: 0.6 });
    speckle(g, r, { count: 40, color: "#D98A44", rMin: 3, rMax: 7, area: c * 0.95, cx: c, cy: c, alpha: 0.4 });
  },
  sambar: (g, s) => {
    const [r, c] = [seeded(9), s / 2];
    fill(g, s, "#C97A2B");
    blotches(g, r, { count: 44, colors: ["#DD9440", "#A95D1C"], rMin: 20, rMax: 60, area: c, cx: c, cy: c, alpha: 0.6 });
    speckle(g, r, { count: 9, color: "#E8662B", rMin: 16, rMax: 24, area: c * 0.75, cx: c, cy: c, stretch: 1.3 });
    speckle(g, r, { count: 7, color: "#7FA34A", rMin: 14, rMax: 20, area: c * 0.75, cx: c, cy: c, stretch: 2 });
    speckle(g, r, { count: 40, color: "#2A1710", rMin: 3, rMax: 4, area: c * 0.85, cx: c, cy: c });
    speckle(g, r, { count: 12, color: "#2F6B2A", rMin: 8, rMax: 12, area: c * 0.7, cx: c, cy: c, stretch: 2 });
  },
  mint: (g, s) => {
    const [r, c] = [seeded(12), s / 2];
    fill(g, s, "#4F9438");
    blotches(g, r, { count: 40, colors: ["#6BB14B", "#3C7A2A"], rMin: 16, rMax: 50, area: c, cx: c, cy: c, alpha: 0.6 });
    speckle(g, r, { count: 70, color: "#285A1D", rMin: 2, rMax: 6, area: c, cx: c, cy: c, alpha: 0.7 });
  },
  coconut: (g, s) => {
    const [r, c] = [seeded(14), s / 2];
    fill(g, s, "#F2EEDF");
    blotches(g, r, { count: 40, colors: ["#FFFFFF", "#DDD6BF"], rMin: 12, rMax: 36, area: c, cx: c, cy: c, alpha: 0.6 });
    speckle(g, r, { count: 26, color: "#2A1710", rMin: 4, rMax: 5, area: c * 0.7, cx: c, cy: c });
    speckle(g, r, { count: 8, color: "#2F6B2A", rMin: 10, rMax: 15, area: c * 0.6, cx: c, cy: c, stretch: 2 });
  },
  methi: (g, s) => {
    const [r, c] = [seeded(15), s / 2];
    fill(g, s, "#41682B");
    blotches(g, r, { count: 70, colors: ["#2C4F1C", "#5C8A3C", "#72994A"], rMin: 12, rMax: 34, area: c, cx: c, cy: c, alpha: 0.7 });
    speckle(g, r, { count: 26, color: "#E3C26A", rMin: 10, rMax: 18, area: c * 0.85, cx: c, cy: c, stretch: 1.2 });
    speckle(g, r, { count: 14, color: "#C8402A", rMin: 7, rMax: 12, area: c * 0.85, cx: c, cy: c, stretch: 1.6 });
  },
  khichdi: (g, s) => {
    const [r, c] = [seeded(16), s / 2];
    fill(g, s, "#EBC765");
    blotches(g, r, { count: 40, colors: ["#F6DC8A", "#D9AC42"], rMin: 16, rMax: 44, area: c, cx: c, cy: c, alpha: 0.6 });
    speckle(g, r, { count: 700, color: "#FFF1BE", rMin: 3, rMax: 5, area: c, cx: c, cy: c, stretch: 2, alpha: 0.7 });
    speckle(g, r, { count: 40, color: "#6B4318", rMin: 2, rMax: 4, area: c * 0.8, cx: c, cy: c, stretch: 2 });
    speckle(g, r, { count: 16, color: "#3E8A32", rMin: 6, rMax: 10, area: c * 0.6, cx: c, cy: c, stretch: 1.5 });
  },
  chaas: (g, s) => {
    const [r, c] = [seeded(17), s / 2];
    fill(g, s, "#F7F4EA");
    speckle(g, r, { count: 60, color: "#6B4A22", rMin: 2, rMax: 4, area: c * 0.85, cx: c, cy: c, stretch: 1.8, alpha: 0.8 });
    speckle(g, r, { count: 16, color: "#4F8E3A", rMin: 8, rMax: 14, area: c * 0.6, cx: c, cy: c, stretch: 1.6 });
  },
  tandoori: (g, s) => {
    const [r, c] = [seeded(21), s / 2];
    fill(g, s, "#C9481B");
    blotches(g, r, { count: 90, colors: ["#E5702A", "#A9330F", "#F08A3A"], rMin: 16, rMax: 60, area: s * 0.75, cx: c, cy: c, alpha: 0.6 });
    blotches(g, r, { count: 16, colors: ["#2A0F08", "#451708"], rMin: 10, rMax: 34, area: s * 0.7, cx: c, cy: c, alpha: 0.75 });
    speckle(g, r, { count: 220, color: "#5E1C0A", rMin: 1.5, rMax: 3.5, area: s * 0.75, cx: c, cy: c, alpha: 0.6 });
    speckle(g, r, { count: 60, color: "#FFC07A", rMin: 1.5, rMax: 3, area: s * 0.75, cx: c, cy: c, alpha: 0.5 });
  },
  paneer: (g, s) => {
    const [r, c] = [seeded(22), s / 2];
    fill(g, s, "#F0A44A");
    blotches(g, r, { count: 60, colors: ["#FBD9A0", "#E27E28", "#FFE6BC"], rMin: 16, rMax: 60, area: s * 0.75, cx: c, cy: c, alpha: 0.6 });
    g.lineCap = "round";
    for (const x of [0.28, 0.68]) {
      g.strokeStyle = "rgba(52, 22, 8, .78)";
      g.lineWidth = s * 0.075;
      g.beginPath();
      g.moveTo(s * x, s * 0.12);
      g.lineTo(s * (x + 0.04), s * 0.88);
      g.stroke();
    }
    speckle(g, r, { count: 90, color: "#A8481A", rMin: 2, rMax: 4, area: s * 0.7, cx: c, cy: c, alpha: 0.6 });
  },
  fish: (g, s) => {
    const [r, c] = [seeded(24), s / 2];
    const l = g.createLinearGradient(0, 0, 0, s);
    [[0, "#8A5526"], [0.3, "#D79A52"], [0.6, "#EDBE7C"], [1, "#A9682E"]].forEach(([k, v]) => l.addColorStop(k, v));
    g.fillStyle = l;
    g.fillRect(0, 0, s, s);
    blotches(g, r, { count: 50, colors: ["#8C4D1C", "#F6D9A0"], rMin: 12, rMax: 44, area: s * 0.7, cx: c, cy: c, alpha: 0.45 });
    g.strokeStyle = "rgba(120, 72, 30, .35)";
    g.lineWidth = 2;
    for (let y = 0; y < s; y += 17) for (let x = s * 0.24; x < s * 0.9; x += 20) {
      g.beginPath();
      g.arc(x + (y % 34 ? 10 : 0), y, 10, -1.2, 1.2);
      g.stroke();
    }
    g.lineCap = "round";
    g.strokeStyle = "rgba(38, 16, 6, .82)";
    g.lineWidth = s * 0.03;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(s * (0.32 + i * 0.115), s * 0.2);
      g.lineTo(s * (0.26 + i * 0.115), s * 0.82);
      g.stroke();
    }
    g.strokeStyle = "rgba(92, 50, 20, .7)";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(s * 0.06, c, s * 0.14, -1.1, 1.1);
    g.stroke();
    g.fillStyle = "#FFF6E2";
    g.beginPath();
    g.arc(s * 0.09, s * 0.42, 15, 0, 7);
    g.fill();
    g.fillStyle = "#1B1210";
    g.beginPath();
    g.arc(s * 0.09, s * 0.42, 8, 0, 7);
    g.fill();
  },
  chilla: (g, s) => {
    const [r, c] = [seeded(26), s / 2];
    fill(g, s, "#DDB547");
    blotches(g, r, { count: 80, colors: ["#EFD077", "#B98526", "#8E5E18"], rMin: 8, rMax: 34, area: c, cx: c, cy: c, alpha: 0.6 });
    for (let k = 0; k < 5; k++) {
      g.strokeStyle = `rgba(126, 78, 22, ${0.2 + (k % 2) * 0.16})`;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(c, c, 40 + k * 46, 0, 7);
      g.stroke();
    }
    speckle(g, r, { count: 90, color: "#5B3510", rMin: 2, rMax: 6, area: c, cx: c, cy: c, alpha: 0.6 });
    speckle(g, r, { count: 60, color: "#4C8E32", rMin: 5, rMax: 10, area: c * 0.92, cx: c, cy: c, stretch: 1.7 });
    speckle(g, r, { count: 22, color: "#D6452C", rMin: 5, rMax: 9, area: c * 0.9, cx: c, cy: c, stretch: 1.4 });
    speckle(g, r, { count: 26, color: "#EBC3D3", rMin: 5, rMax: 9, area: c * 0.9, cx: c, cy: c, stretch: 1.8 });
  },
  tandoorRoti: (g, s) => {
    const [r, c] = [seeded(28), s / 2];
    fill(g, s, "#E9C68E");
    blotches(g, r, { count: 50, colors: ["#F6E0B8", "#CD9A55"], rMin: 16, rMax: 50, area: c, cx: c, cy: c, alpha: 0.6 });
    blotches(g, r, { count: 22, colors: ["#4B2408", "#2E1405"], rMin: 10, rMax: 26, area: c * 0.95, cx: c, cy: c, alpha: 0.8 });
    speckle(g, r, { count: 20, color: "#4C8E32", rMin: 5, rMax: 9, area: c * 0.85, cx: c, cy: c, stretch: 1.7 });
  },
  toast: (g, s) => {
    const [r, c] = [seeded(30), s / 2];
    fill(g, s, "#D79B55");
    blotches(g, r, { count: 60, colors: ["#EFC488", "#B06F2B"], rMin: 16, rMax: 60, area: s * 0.7, cx: c, cy: c, alpha: 0.5 });
    speckle(g, r, { count: 340, color: "#9A5A20", rMin: 1.5, rMax: 4, area: s * 0.7, cx: c, cy: c, alpha: 0.5 });
  },
  lemon: (g, s) => {
    const c = s / 2;
    fill(g, s, "#F4CC2C");
    g.fillStyle = "#FFF9DC";
    g.beginPath();
    g.arc(c, c, c * 0.9, 0, 7);
    g.fill();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      g.fillStyle = "#F9DC5C";
      g.beginPath();
      g.moveTo(c + Math.cos(a) * c * 0.1, c + Math.sin(a) * c * 0.1);
      g.arc(c, c, c * 0.8, a - 0.29, a + 0.29);
      g.fill();
    }
  },
  bananaCut: (g, s) => {
    const c = s / 2;
    fill(g, s, "#F7E8B4");
    g.fillStyle = "#EFD88E";
    g.beginPath();
    g.arc(c, c, c * 0.5, 0, 7);
    g.fill();
    g.fillStyle = "#8C6A2C";
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      g.beginPath();
      g.ellipse(c + Math.cos(a) * c * 0.26, c + Math.sin(a) * c * 0.26, 9, 4, a, 0, 7);
      g.fill();
    }
  },
  news: (g, s) => {
    const r = seeded(33);
    fill(g, s, "#EFE8D6");
    g.fillStyle = "#4A4A52";
    for (let x = 0; x < 4; x++) for (let y = 14; y < s; y += 11) {
      g.globalAlpha = 0.5;
      for (let w = 0; w < 5; w++) if (r() > 0.12) g.fillRect(x * (s / 4) + 8 + w * 22, y, 9 + r() * 11, 3.5);
      g.globalAlpha = 1;
    }
  },
  leaf: (g, s) => {
    const l = g.createLinearGradient(0, 0, 0, s);
    [[0, "#2F7A33"], [0.48, "#58A544"], [0.5, "#C6DE8E"], [0.52, "#58A544"], [1, "#2C7030"]].forEach(([k, v]) => l.addColorStop(k, v));
    g.fillStyle = l;
    g.fillRect(0, 0, s, s);
    g.strokeStyle = "rgba(20, 74, 26, .4)";
    g.lineWidth = 2.5;
    for (let x = -40; x < s + 40; x += 13) for (const d of [0, 1]) {
      g.beginPath();
      g.moveTo(x, s / 2);
      g.quadraticCurveTo(x + 16, d ? s * 0.75 : s * 0.25, x + 34, d ? s : 0);
      g.stroke();
    }
  },
  wood: (g, s) => {
    const r = seeded(35);
    fill(g, s, "#8A5530");
    for (let i = 0; i < 150; i++) {
      const y = r() * s;
      g.strokeStyle = r() > 0.5 ? "rgba(74, 40, 18, .34)" : "rgba(190, 132, 82, .28)";
      g.lineWidth = 1 + r() * 4;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(s * 0.3, y + r() * 24 - 12, s * 0.7, y + r() * 24 - 12, s, y + r() * 14 - 7);
      g.stroke();
    }
  },
};
export function usePicture(name, size = 512) {
  return useKit().get(`pic-${name}`, () => paintTexture(size, PAINT[name]));
}
const useThaliPictures = () => useKit().get("thali", makeTextures);

/* ─── crockery ─────────────────────────────────────────────────────────── */
export function SteelPlate({ scale = 1 }) {
  const k = useKit();
  const tex = useThaliPictures();
  return <Part geometry={k.get("steel-plate", plateGeometry)} material={k.get("steel", () => new THREE.MeshPhysicalMaterial({ ...steelProps, roughnessMap: tex.brushed }))} scale={scale} />;
}
export function Plate({ r = 1.6, color = "#F6F5F2", name = "white" }) {
  const k = useKit();
  const geo = k.get("plate", () => lathe([[0, 0], [0.55, 0], [0.6, 0.02], [0.82, 0.055], [1, 0.105], [1.005, 0.12], [0.99, 0.125], [0.8, 0.08], [0.62, 0.05], [0, 0.045]], 96));
  return <Part geometry={geo} material={k.get(`glaze-${name}`, () => gloss(color, 0.22, { clearcoat: 1, clearcoatRoughness: 0.12 }))} scale={[r, 1.25, r]} />;
}
export function Bowl({ picture, r = 1, dome = 0.05, color = "#F6F5F2", name = "white", rough = 0.4, children }) {
  const k = useKit();
  const geo = k.get("bowl", () => lathe([[0, 0], [0.42, 0], [0.46, 0.05], [0.7, 0.16], [0.9, 0.38], [0.99, 0.62], [1, 0.65], [0.965, 0.65], [0.86, 0.4], [0.66, 0.2], [0.42, 0.1], [0, 0.09]], 88));
  const top = k.get("bowl-top", () => {
    const g = new THREE.RingGeometry(0.0001, 0.925, 64, 10).rotateX(-Math.PI / 2);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, 1 - (at.getX(i) ** 2 + at.getZ(i) ** 2) / 0.8556);
    g.computeVertexNormals();
    return g;
  });
  const map = usePicture(picture);
  return (
    <group scale={r}>
      <Part geometry={geo} material={k.get(`glaze-${name}`, () => gloss(color, 0.22, { clearcoat: 1, clearcoatRoughness: 0.12 }))} />
      <mesh geometry={top} material={k.get(`fill-${picture}`, () => gloss("#FFFFFF", rough, { map, clearcoat: 0.35 }))} position={[0, 0.5, 0]} scale={[1, dome, 1]} receiveShadow />
      {children}
    </group>
  );
}
export function Cup({ picture, dome = 0, ...p }) {
  const map = usePicture(picture);
  return (
    <group {...p}>
      <Katori fillMap={map} dome={dome} />
    </group>
  );
}
export function Box({ w = 1.5, d = 1.15 }) {
  const k = useKit();
  const geo = k.get("box", () => tray([[0, 0], [0.86, 0], [0.9, 0.03], [0.96, 0.42], [1.02, 0.46], [1.02, 0.49], [0.97, 0.49], [0.93, 0.43], [0.87, 0.06], [0, 0.05]], 1, 1, 0.42));
  return <Part geometry={geo} material={k.get("plastic", () => gloss("#1E2028", 0.42, { side: THREE.DoubleSide }))} scale={[w, 1, d]} />;
}
export function Board({ w = 1.7, d = 1.05 }) {
  const k = useKit();
  const map = usePicture("wood");
  const geo = k.get("board", () => tray([[0, 0], [0.97, 0], [1, 0.03], [1, 0.12], [0.975, 0.15], [0, 0.15]], 1, 1, 0.45));
  return <Part geometry={geo} material={k.get("board-wood", () => std("#FFFFFF", 0.6, { map }))} scale={[w, 1, d]} />;
}
export function Leaf() {
  const k = useKit();
  const map = usePicture("leaf");
  const geo = k.get("leaf", () => {
    const g = new THREE.PlaneGeometry(3.7, 2.1, 60, 24).rotateX(-Math.PI / 2);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i) / 1.85, at.getZ(i)];
      const w = Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 3.4));
      at.setZ(i, z * w);
      at.setY(i, 0.03 + 0.05 * Math.abs(z * w) ** 1.6 + 0.014 * Math.sin(x * 9 + z * 3) + (x > 0.6 ? (x - 0.6) * 0.22 : 0));
    }
    g.computeVertexNormals();
    return g;
  });
  return <Part geometry={geo} material={k.get("leaf-green", () => std("#FFFFFF", 0.5, { map, side: THREE.DoubleSide }))} />;
}
export function Glass({ picture = "chaas", color = "#FBFAF4", name = "milk", ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  const shell = k.get("glass", () => lathe([[0, 0], [0.25, 0], [0.27, 0.03], [0.345, 1.08], [0.335, 1.09], [0.322, 1.08], [0.252, 0.08], [0, 0.07]], 56));
  const milk = k.get("glass-fill", () => lathe([[0, 0.075], [0.245, 0.085], [0.308, 0.92], [0, 0.92]], 56));
  const top = k.get("glass-fill-top", () => new THREE.CircleGeometry(0.308, 48).rotateX(-Math.PI / 2));
  return (
    <group {...p}>
      <Part geometry={milk} material={k.get(name, () => std(color, 0.4))} />
      <mesh geometry={top} material={k.get(`${name}-top`, () => std("#FFFFFF", 0.35, name === "milk" ? { color } : { map }))} position={[0, 0.922, 0]} />
      <mesh geometry={shell} material={k.get("clear", () => new THREE.MeshPhysicalMaterial({ color: "#EAF4FF", roughness: 0.05, transparent: true, opacity: 0.26, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }))} renderOrder={3} />
    </group>
  );
}

/* ─── food ─────────────────────────────────────────────────────────────── */
/** Many small pieces in a heap: chana, beans, scrambled egg, poha, seeds. */
export function Heap({ name, geo, mat, count = 80, r = 0.5, h = 0.2, size = [0.05, 0.08], colors, flat = 1, seed = 4, base = 0.02, ...p }) {
  const k = useKit();
  const mesh = useRef();
  const shape = k.get(`heap-${name}`, geo);
  const skin = k.get(`heap-${name}-m`, mat ?? (() => std("#FFFFFF", 0.5)));
  // a new shape or skin means a new mesh, which needs its pieces laid out again
  useLayoutEffect(() => {
    const rand = seeded(seed);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const at = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * r;
      at.set(Math.cos(a) * d, base + h * (1 - (d / r) ** 2) * (0.45 + rand() * 0.55), Math.sin(a) * d);
      q.setFromEuler(e.set(rand() * 6, rand() * 6, rand() * 6));
      s.setScalar(size[0] + rand() * (size[1] - size[0]));
      s.y *= flat;
      mesh.current.setMatrixAt(i, m.compose(at, q, s));
      mesh.current.setColorAt(i, c.set(colors[Math.floor(rand() * colors.length)]));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  }, [count, r, h, size, colors, flat, seed, base, shape, skin]);
  return (
    <group {...p}>
      <instancedMesh ref={mesh} args={[shape, skin, count]} castShadow receiveShadow frustumCulled={false} />
    </group>
  );
}
export const crumb = () => lumpy(new THREE.IcosahedronGeometry(1, 3), 0.24, 2.6, 2);
const LEAF = ["#3E8A32", "#57A544"];
export const herbGeo = () => new THREE.SphereGeometry(1, 8, 6);
export const Herbs = (p) => <Heap name="herb" geo={herbGeo} mat={() => std("#FFFFFF", 0.6)} count={16} r={0.4} h={0.03} size={HERB} flat={0.3} colors={LEAF} {...p} />;
const HERB = [0.03, 0.05];

export const Rotis = ({ n = 2, ...p }) => {
  const { roti } = useThaliPictures();
  return (
    <group {...p}>
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[i * 0.36, i * 0.035, i * -0.2]} rotation={[0, i * 1.7, i * 0.03]}>
          <Roti map={roti} />
        </group>
      ))}
    </group>
  );
};
export function TandoorRoti(p) {
  const k = useKit();
  const map = usePicture("tandoorRoti");
  const geo = k.get("tandoor-roti", () => lumpy(new THREE.CylinderGeometry(0.72, 0.72, 0.05, 64, 1).toNonIndexed(), 0, 1) && lumpy(tray([[0, 0], [0.98, 0], [1, 0.025], [0.97, 0.05], [0.8, 0.06], [0.55, 0.075], [0.3, 0.065], [0, 0.07]], 0.78, 0.7, 0.9), 0.02, 8, 4));
  return <Part geometry={geo} material={k.get("tandoor-roti-m", () => std("#FFFFFF", 0.75, { map, side: THREE.DoubleSide }))} {...p} />;
}
export function SaladHeap(p) {
  const { cucumber, tomato } = useThaliPictures();
  return (
    <group {...p}>
      <Salad cucumberMap={cucumber} tomatoMap={tomato} />
    </group>
  );
}
/** Rounds of cucumber and tomato, fanned out. */
export function Slices({ n = 5, ...p }) {
  const k = useKit();
  const pics = useThaliPictures();
  const geo = k.get("slice", () => new THREE.CylinderGeometry(0.2, 0.2, 0.045, 40));
  const make = (map, edge) => ({ side: std(edge, 0.5), cap: std("#FFFFFF", 0.35, { map }), get list() { return [this.side, this.cap, this.cap]; } });
  const kinds = [k.get("slice-c", () => make(pics.cucumber, "#2E6326")), k.get("slice-t", () => make(pics.tomato, "#B92A1A"))];
  return (
    <group {...p}>
      {Array.from({ length: n }, (_, i) => (
        <Part key={i} geometry={geo} material={kinds[i % 2].list} position={[i * 0.21, 0.05 + i * 0.012, Math.sin(i) * 0.03]} rotation={[0.1, i, -0.24]} />
      ))}
    </group>
  );
}
export function Onion(p) {
  const k = useKit();
  return (
    <group {...p}>
      {[[0, 0.03, 0, 0.2], [0.17, 0.05, 0.08, 0.15], [-0.1, 0.06, 0.15, 0.13]].map(([x, y, z, r], i) => (
        <Part key={i} geometry={k.get("onion", () => new THREE.TorusGeometry(1, 0.1, 10, 48))} material={k.get("onion-m", () => gloss("#EDBFD6", 0.35))} position={[x, y, z]} rotation={[Math.PI / 2 + 0.14 * (i - 1), 0.1, 0]} scale={r} />
      ))}
    </group>
  );
}
export function Lemon(p) {
  const k = useKit();
  const map = usePicture("lemon", 256);
  return (
    <group {...p}>
      <Part geometry={k.get("lemon", () => new THREE.SphereGeometry(0.2, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2))} material={k.get("lemon-m", () => gloss("#F4CC2C", 0.45))} />
      <mesh geometry={k.get("lemon-cut", () => new THREE.CircleGeometry(0.2, 32).rotateX(-Math.PI / 2))} material={k.get("lemon-cut-m", () => gloss("#FFFFFF", 0.3, { map }))} />
    </group>
  );
}
const eggShape = (g) => {
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const k = 1 - x * 0.16;
    at.setXYZ(i, x * 0.27, at.getY(i) * 0.2 * k, at.getZ(i) * 0.2 * k);
  }
  g.computeVertexNormals();
  return g;
};
export function Egg(p) {
  const k = useKit();
  return <Part geometry={k.get("egg", () => eggShape(new THREE.SphereGeometry(1, 40, 28)))} material={k.get("egg-white", () => gloss("#FDFBF5", 0.28))} {...p} />;
}
export function HalfEgg(p) {
  const k = useKit();
  return (
    <group {...p}>
      <Part geometry={k.get("egg-half", () => eggShape(new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)))} material={k.get("egg-white", () => gloss("#FDFBF5", 0.28))} />
      <mesh geometry={k.get("egg-cut", () => eggShape(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2)))} material={k.get("egg-white", () => gloss("#FDFBF5", 0.28))} receiveShadow />
      <Part geometry={k.get("yolk", () => new THREE.SphereGeometry(0.115, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.08, 0.34, 1))} material={k.get("yolk-m", () => std("#F2A21F", 0.62))} position={[-0.02, 0, 0]} />
    </group>
  );
}
export function Banana(p) {
  const k = useKit();
  const geo = k.get("banana", () =>
    taper([[-0.86, 0.36, 0.1], [-0.72, 0.16, 0.06], [-0.4, 0.02, 0], [0, -0.03, -0.02], [0.4, 0.04, 0], [0.72, 0.24, 0.06], [0.84, 0.42, 0.1], [0.87, 0.52, 0.11]], (t) => (t > 0.9 ? 0.05 : t < 0.02 ? 0.045 : 0.17 * Math.min(1, Math.sin(Math.PI * Math.min(1, t * 1.06)) ** 0.42)), 90, 18),
  );
  const m = k.get("banana-m", () => {
    const map = paintTexture(256, (g, s) => {
      const r = seeded(50);
      fill(g, s, "#F6CF3A");
      const l = g.createLinearGradient(0, 0, s, 0);
      [[0, "#5C4216"], [0.045, "#C9B23A"], [0.12, "rgba(246,207,58,0)"], [0.82, "rgba(246,207,58,0)"], [0.92, "#C7C04A"], [1, "#7A6426"]].forEach(([a, c]) => l.addColorStop(a, c));
      g.fillStyle = l;
      g.fillRect(0, 0, s, s);
      speckle(g, r, { count: 60, color: "#8A5E1C", rMin: 1, rMax: 3, area: s * 0.6, cx: s / 2, cy: s / 2, alpha: 0.6 });
    });
    return Object.assign(gloss("#FFFFFF", 0.5, { map, clearcoat: 0.2 }), { map });
  });
  return <Part geometry={geo} material={m} {...p} />;
}
function Idli(p) {
  const k = useKit();
  const geo = k.get("idli", () => lumpy(lathe([[0, 0], [0.18, 0.012], [0.31, 0.06], [0.37, 0.115], [0.36, 0.14], [0.28, 0.21], [0.14, 0.25], [0, 0.258]], 60), 0.004, 26, 5));
  const m = k.get("idli-m", () => {
    const bumpMap = paintTexture(256, (g, s) => {
      fill(g, s, "#909090");
      speckle(g, seeded(8), { count: 900, color: "#5A5A5A", rMin: 1, rMax: 3, area: s * 0.75, cx: s / 2, cy: s / 2, alpha: 0.7 });
    }, { color: false });
    return std("#FBF8EF", 0.72, { bumpMap, bumpScale: 1.4 });
  });
  return <Part geometry={geo} material={m} {...p} />;
}
const useTandoori = () => {
  const map = usePicture("tandoori");
  return useKit().get("tandoori-m", () => gloss("#FFFFFF", 0.46, { map, clearcoat: 0.45 }));
};
/** Half a tandoori chicken: a leg, a thigh and a scored breast. */
export function TandooriChicken(p) {
  const k = useKit();
  const m = useTandoori();
  const bone = k.get("bone", () => gloss("#F3E6CC", 0.45));
  const drum = k.get("drum", () => lumpy(lathe([[0, -0.02], [0.07, 0], [0.085, 0.1], [0.11, 0.24], [0.18, 0.44], [0.245, 0.64], [0.25, 0.8], [0.19, 0.95], [0.08, 1.02], [0, 1.03]], 48), 0.022, 7, 3));
  const breast = k.get("breast", () => {
    const g = new THREE.SphereGeometry(1, 64, 44);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      // three cuts across the top, where the masala sits
      let cut = 0;
      for (const c of [-0.42, 0, 0.42]) cut += Math.exp(-(((x + z * 0.35 - c) / 0.07) ** 2));
      const h = y > 0 ? y * (1 - cut * 0.3) : y * 0.45;
      at.setXYZ(i, x * 0.62, h * 0.32, z * (0.4 - x * 0.1));
    }
    g.computeVertexNormals();
    return lumpy(g, 0.014, 9, 6);
  });
  const thigh = k.get("thigh", () => lumpy(new THREE.SphereGeometry(1, 48, 32).scale(0.36, 0.22, 0.3), 0.03, 6, 8));
  return (
    <group {...p}>
      <Part geometry={breast} material={m} position={[-0.34, 0.2, -0.24]} rotation={[0.05, 0.3, 0.05]} />
      <Part geometry={thigh} material={m} position={[0.42, 0.2, -0.05]} rotation={[0, 0.4, 0.1]} />
      <group position={[0.42, 0.2, 0.02]} rotation={[Math.PI / 2 - 0.04, 0, -2.25]}>
        <Part geometry={drum} material={m} position={[0, -0.98, 0]} />
        <Part geometry={k.get("bone-bar", () => new THREE.CapsuleGeometry(0.045, 0.16, 6, 14))} material={bone} position={[0, -1.08, 0]} />
        {[-1, 1].map((s) => (
          <Part key={s} geometry={k.get("knob", () => new THREE.SphereGeometry(0.058, 18, 14))} material={bone} position={[s * 0.036, -1.2, 0]} />
        ))}
      </group>
    </group>
  );
}
/** Tikka on a skewer with capsicum and onion between the pieces. */
export function Skewer({ kind, n = 4, ...p }) {
  const k = useKit();
  const tandoori = useTandoori();
  const map = usePicture("paneer", 256);
  const piece = kind === "paneer" ? k.get("tikka-p", () => lumpy(new RoundedBoxGeometry(0.32, 0.27, 0.3, 5, 0.05), 0.008, 12)) : k.get("tikka-c", () => lumpy(new RoundedBoxGeometry(0.35, 0.3, 0.32, 7, 0.13), 0.032, 8, 5));
  const m = kind === "paneer" ? k.get("tikka-pm", () => gloss("#FFFFFF", 0.5, { map, clearcoat: 0.3 })) : tandoori;
  const petal = k.get("petal", () => lumpy(new RoundedBoxGeometry(0.07, 0.31, 0.3, 4, 0.034), 0.02, 9, 3));
  const green = k.get("capsicum", () => gloss("#4C9A32", 0.32, { side: THREE.DoubleSide }));
  const pink = k.get("onion-petal", () => gloss("#E9B4CC", 0.4, { side: THREE.DoubleSide }));
  const step = 0.5;
  return (
    <group {...p}>
      <Part geometry={k.get("stick", () => new THREE.CylinderGeometry(0.018, 0.018, 2.7, 10).rotateZ(Math.PI / 2))} material={k.get("stick-m", () => new THREE.MeshStandardMaterial({ color: "#C9CED8", metalness: 1, roughness: 0.3 }))} />
      {Array.from({ length: n }, (_, i) => {
        const x = (i - (n - 1) / 2) * step;
        return (
          <group key={i} position={[x, 0, 0]}>
            <Part geometry={piece} material={m} rotation={[i * 1.4, 0, 0.05 * (i % 2 ? 1 : -1)]} />
            {i < n - 1 && <Part geometry={petal} material={i % 2 ? pink : green} position={[step / 2, 0, 0]} rotation={[i * 1.1 + 0.4, 0.16, 0.1]} />}
          </group>
        );
      })}
    </group>
  );
}
export function Fish(p) {
  const k = useKit();
  const map = usePicture("fish");
  const geo = k.get("fish", () => {
    const g = new THREE.PlaneGeometry(1, 1, 90, 48);
    const at = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < at.count; i++) {
      const [t, v] = [uv.getX(i), uv.getY(i)];
      const a = v * Math.PI * 2;
      const tall = 0.36 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.075)) ** 0.72 * (1 - t * 0.28) * Math.min(1, t / 0.07) ** 0.5 + 0.03 * Math.min(1, t * 9);
      const thick = tall * 0.46 * (1 - t * 0.35);
      const z = Math.cos(a) * tall + 0.05 * Math.sin(t * 2.4);
      at.setXYZ(i, (t - 0.5) * 1.86, Math.sin(a) * thick, z);
      uv.setXY(i, t, 0.5 - Math.cos(a) * 0.46);
    }
    g.computeVertexNormals();
    return g;
  });
  const tail = k.get("fish-tail", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.12, 0.05);
    s.quadraticCurveTo(0.12, 0.14, 0.34, 0.42);
    s.quadraticCurveTo(0.24, 0.12, 0.27, 0.02);
    s.quadraticCurveTo(0.24, -0.1, 0.34, -0.36);
    s.quadraticCurveTo(0.12, -0.12, -0.12, -0.05);
    return new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  });
  const fin = k.get("fish-fin", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.3, 0);
    s.quadraticCurveTo(-0.16, 0.2, 0.05, 0.16);
    s.quadraticCurveTo(0.26, 0.1, 0.36, 0);
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  });
  const dark = k.get("fin-m", () => gloss("#9A5E28", 0.5));
  return (
    <group {...p}>
      <Part geometry={geo} material={k.get("fish-m", () => gloss("#FFFFFF", 0.4, { map, side: THREE.DoubleSide }))} />
      <Part geometry={tail} material={dark} position={[0.96, 0, 0.03]} />
      <Part geometry={fin} material={dark} position={[-0.02, 0, -0.27]} />
    </group>
  );
}
/** Beans and carrot batons. */
function Greens(p) {
  const k = useKit();
  const bean = k.get("bean", () => new THREE.CapsuleGeometry(0.045, 0.62, 6, 12).rotateZ(Math.PI / 2));
  const baton = k.get("baton", () => new RoundedBoxGeometry(0.62, 0.09, 0.09, 3, 0.02));
  const g = k.get("bean-m", () => gloss("#4B8F33", 0.42));
  const o = k.get("carrot", () => gloss("#EE7A22", 0.42));
  const spots = [[0, 0.05, 0, 0.1], [0.05, 0.05, 0.11, -0.08], [-0.03, 0.05, 0.22, 0.12], [0.02, 0.13, 0.06, 0.3], [0, 0.13, 0.17, -0.22], [0.03, 0.2, 0.11, 0.06], [-0.05, 0.05, -0.1, -0.14]];
  return (
    <group {...p}>
      {spots.map(([x, y, z, r], i) => (
        <Part key={i} geometry={i % 3 === 1 ? baton : bean} material={i % 3 === 1 ? o : g} position={[x, y, z]} rotation={[0, r, 0]} />
      ))}
    </group>
  );
}
/** A paneer roll, half unwrapped, filling to the front. */
export function Roll(p) {
  const k = useKit();
  const { roti } = useThaliPictures();
  const news = usePicture("news");
  const cap = usePicture("paneer", 256);
  return (
    <group {...p}>
      <Part geometry={k.get("roll", () => lumpy(new THREE.CylinderGeometry(0.27, 0.23, 1.5, 48, 24, true).rotateZ(Math.PI / 2), 0.012, 7, 3))} material={k.get("roll-m", () => std("#FFFFFF", 0.75, { map: roti, side: THREE.DoubleSide }))} />
      <Part geometry={k.get("roll-paper", () => lumpy(new THREE.CylinderGeometry(0.3, 0.255, 0.92, 40, 14, true).rotateZ(Math.PI / 2), 0.018, 11, 7))} material={k.get("news-m", () => std("#FFFFFF", 0.85, { map: news, side: THREE.DoubleSide }))} position={[0.36, 0, 0]} />
      <Part geometry={k.get("twist", () => lumpy(new THREE.ConeGeometry(0.25, 0.34, 24, 6).rotateZ(-Math.PI / 2), 0.03, 12, 2))} material={k.get("news-m", () => std("#FFFFFF", 0.85, { map: news, side: THREE.DoubleSide }))} position={[0.96, 0, 0]} />
      {[[-0.74, 0.08, 0.06, 0.3], [-0.72, -0.07, -0.08, 1], [-0.7, 0.1, -0.11, 0.7], [-0.73, -0.09, 0.1, 1.6]].map(([x, y, z, r], i) => (
        <Part key={i} geometry={k.get("roll-paneer", () => new RoundedBoxGeometry(0.15, 0.14, 0.14, 3, 0.025))} material={k.get("tikka-pm", () => gloss("#FFFFFF", 0.5, { map: cap, clearcoat: 0.3 }))} position={[x, y, z]} rotation={[r, r * 0.6, r]} />
      ))}
      <Heap name="bits" geo={crumb} count={26} r={0.2} h={0.05} size={BITS} colors={BIT_COLORS} seed={9} position={[-0.72, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
    </group>
  );
}
const BITS = [0.035, 0.06];
const BIT_COLORS = ["#4C9A32", "#E9B4CC", "#D6452C", "#7DBB4A"];

export const chanaGeo = () => {
  const g = new THREE.SphereGeometry(1, 16, 12);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const pinch = 1 + 0.24 * Math.max(0, x) ** 5 - 0.1 * Math.exp(-(z * z) / 0.02) * (x > 0 ? 1 : 0.2);
    at.setXYZ(i, x * pinch, y * (0.94 - x * 0.05), z * 0.92);
  }
  g.computeVertexNormals();
  return g;
};
const CHANA = [0.062, 0.078];
const CHANA_COLORS = ["#C08A45", "#A97433", "#D3A058", "#8E5D28"];
export const Chana = (p) => <Heap name="chana" geo={chanaGeo} mat={() => std("#FFFFFF", 0.72)} size={CHANA} colors={CHANA_COLORS} {...p} />;
/** Roasted chana in a twist of newspaper. */
export function ChanaCone(p) {
  const k = useKit();
  const news = usePicture("news");
  return (
    <group {...p}>
      <group position={[0.1, 0.36, -0.05]} rotation={[0.42, 0, 1.12]}>
        <Part geometry={k.get("cone", () => lumpy(new THREE.CylinderGeometry(0.42, 0.03, 1.35, 48, 10, true), 0.012, 8, 4))} material={k.get("news-m", () => std("#FFFFFF", 0.85, { map: news, side: THREE.DoubleSide }))} />
        <Chana count={90} r={0.36} h={0.16} seed={14} position={[0, 0.56, 0]} />
      </group>
      <Chana count={60} r={0.46} h={0.22} seed={5} base={0.06} position={[-0.72, 0, 0.12]} />
      <Chana count={16} r={0.8} h={0.01} seed={27} base={0.06} position={[-0.3, 0, 0.3]} />
    </group>
  );
}
function Chilla({ fold = false, ...p }) {
  const k = useKit();
  const map = usePicture("chilla");
  const flat = () => {
    const g = new THREE.CircleGeometry(0.74, 80).toNonIndexed() && new THREE.RingGeometry(0.0001, 0.74, 80, 22).rotateX(-Math.PI / 2);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i), at.getZ(i)];
      const a = Math.atan2(z, x);
      const d = Math.hypot(x, z) / 0.74;
      const w = 1 + 0.03 * Math.sin(a * 5) + 0.016 * Math.sin(a * 11 + 1);
      at.setXYZ(i, x * w, 0.012 * Math.sin(x * 9) * Math.sin(z * 8) + 0.03 * d ** 6 * (0.5 + 0.5 * Math.sin(a * 7)), z * w);
    }
    g.computeVertexNormals();
    return g;
  };
  const geo = fold ? k.get("chilla-fold", () => folded(flat(), 0.045)) : k.get("chilla", flat);
  return <Part geometry={geo} material={k.get("chilla-m", () => gloss("#FFFFFF", 0.6, { map, side: THREE.DoubleSide, clearcoat: 0.2 }))} {...p} />;
}
export function Toast(p) {
  const k = useKit();
  const map = usePicture("toast");
  const geo = k.get("toast", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.42, -0.44);
    s.lineTo(0.42, -0.44);
    s.quadraticCurveTo(0.47, -0.44, 0.47, -0.38);
    s.lineTo(0.46, 0.2);
    s.bezierCurveTo(0.58, 0.32, 0.5, 0.5, 0.3, 0.5);
    s.lineTo(-0.3, 0.5);
    s.bezierCurveTo(-0.5, 0.5, -0.58, 0.32, -0.46, 0.2);
    s.lineTo(-0.47, -0.38);
    s.quadraticCurveTo(-0.47, -0.44, -0.42, -0.44);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 16 });
    const at = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 1.1 + 0.5, at.getY(i) / 1.1 + 0.5);
    return g.rotateX(-Math.PI / 2);
  });
  const face = k.get("toast-m", () => std("#FFFFFF", 0.85, { map }));
  const crust = k.get("crust", () => std("#9C5E28", 0.8));
  return <Part geometry={geo} material={[face, crust]} {...p} />;
}
const EGGY = ["#F7D35B", "#FBE28A", "#F2BF3C", "#FFF0B8"];
const EGG_BITS = [0.05, 0.085];
const FLECKS = ["#D6452C", "#4C9A32", "#3E8A32", "#E9B4CC"];
const FLECK = [0.024, 0.04];
export const Bhurji = ({ colors = EGGY, count = 90, r = 0.44, h = 0.2, ...p }) => (
  <group {...p}>
    <Heap name="crumb" geo={crumb} count={count} r={r} h={h} size={EGG_BITS} colors={colors} seed={8} />
    <Heap name="bits" geo={crumb} count={34} r={r * 0.95} h={h * 1.12} base={0.05} size={FLECK} colors={FLECKS} seed={19} />
  </group>
);
const SOYA = ["#A9763E", "#8E5E2C", "#BE8C50", "#7C4F22"];
const NUGGETS = ["#D9B27A", "#C79A5E", "#E6C692", "#B98A50"];
const NUGGET = [0.1, 0.135];
/** A block of tofu with two slices cut off it. */
export function Tofu(p) {
  const k = useKit();
  const slab = (w) => k.get(`tofu-${w}`, () => lumpy(new RoundedBoxGeometry(w, 0.34, 0.5, 5, 0.03), 0.006, 9, 4));
  const mat = k.get("tofu-m", () => std("#FBF4E4", 0.5));
  return (
    <group {...p}>
      <Part geometry={slab(0.5)} material={mat} position={[0.2, 0.17, 0]} />
      <Part geometry={slab(0.1)} material={mat} position={[-0.2, 0.15, 0.02]} rotation={[0, 0.06, 0.34]} />
      <Part geometry={slab(0.1)} material={mat} position={[-0.45, 0.07, 0.06]} rotation={[0, 0.12, 1.24]} />
    </group>
  );
}
export const beanGeo = () => {
  const g = new THREE.SphereGeometry(1, 20, 14);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    at.setXYZ(i, x * 1.5, at.getY(i) * 0.72, at.getZ(i) * 0.82 + 0.34 * x * x);
  }
  g.computeVertexNormals();
  return g;
};
const BEAN = [0.062, 0.076];
const BEANS = ["#6E1F16", "#7F2A1C", "#5A1710"];
export const Beans = (p) => <Heap name="rajma" geo={beanGeo} mat={() => gloss("#FFFFFF", 0.3)} count={46} r={0.44} h={0.05} size={BEAN} colors={BEANS} {...p} />;
function RajmaCup(p) {
  return (
    <group {...p}>
      <Cup picture="rajma" />
      <Beans position={[0, 0.28, 0]} />
      <Herbs position={[0, 0.34, 0]} r={0.3} count={10} />
    </group>
  );
}
function Paneer({ n = 6, ...p }) {
  const k = useKit();
  return (
    <group {...p}>
      {Array.from({ length: n }, (_, i) => (
        <Part key={i} geometry={k.get("paneer", () => new RoundedBoxGeometry(0.21, 0.16, 0.21, 3, 0.03))} material={k.get("paneer-m", () => std("#FFF6DF", 0.55))} position={[(i % 3) * 0.24 - 0.24 + (i > 2 ? 0.08 : 0), 0.1 + (i > 4 ? 0.15 : 0), Math.floor(i / 3) * 0.25 - 0.1 - (i > 4 ? 0.14 : 0)]} rotation={[0, i * 0.7, 0]} />
      ))}
    </group>
  );
}
export const almondGeo = () => {
  const g = new THREE.SphereGeometry(1, 18, 14);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const w = 1 - 0.42 * (x * 0.5 + 0.5) ** 2;
    at.setXYZ(i, x * 1.5, at.getY(i) * 0.5 * w, at.getZ(i) * 0.86 * w);
  }
  g.computeVertexNormals();
  return g;
};
const ALMOND = [0.066, 0.078];
const ALMONDS = ["#A4672F", "#8F5626", "#B5773C"];
export const Almonds = (p) => <Heap name="almond" geo={almondGeo} mat={() => std("#FFFFFF", 0.7)} count={7} r={0.24} h={0.06} base={0.05} size={ALMOND} colors={ALMONDS} {...p} />;
const RUBY = ["#B3122E", "#D22645", "#8E0B22"];
const SEED = [0.042, 0.052];
/** Curd with banana, papaya, pomegranate and almonds on top. */
function FruitBowl(p) {
  const k = useKit();
  const cut = usePicture("bananaCut", 256);
  const slice = k.get("banana-slice", () => ({ side: std("#F4E3A6", 0.6), cap: std("#FFFFFF", 0.55, { map: cut }) }));
  const y = 0.55;
  return (
    <group {...p}>
      <Bowl picture="coconut" dome={0.07} color="#2F5F86" name="blue" rough={0.5}>
        {[[-0.5, 0.1], [-0.42, -0.17], [-0.26, 0.32], [-0.19, 0.03], [-0.16, -0.36]].map(([x, z], i) => (
          <Part key={i} geometry={k.get("banana-disc", () => new THREE.CylinderGeometry(0.155, 0.155, 0.07, 32))} material={[slice.side, slice.cap, slice.cap]} position={[x, y + 0.045, z]} rotation={[0.2 * Math.sin(i * 2), i, 0.22 * Math.cos(i)]} />
        ))}
        {[[0.24, -0.38], [0.44, -0.24], [0.3, -0.16], [0.08, -0.5], [0.52, -0.03]].map(([x, z], i) => (
          <Part key={i} geometry={k.get("papaya", () => new RoundedBoxGeometry(0.17, 0.15, 0.17, 3, 0.035))} material={k.get("papaya-m", () => gloss("#F0792E", 0.35))} position={[x, y + 0.07, z]} rotation={[0.2, i * 1.2, 0.15]} />
        ))}
        <Heap name="ruby" geo={herbGeo} mat={() => gloss("#FFFFFF", 0.16)} count={56} r={0.3} h={0.07} size={SEED} colors={RUBY} seed={6} position={[0.26, y, 0.32]} />
        <Almonds position={[-0.1, y - 0.02, 0.56]} count={6} r={0.2} seed={11} />
      </Bowl>
    </group>
  );
}
export function Laddoo(p) {
  const k = useKit();
  return (
    <group {...p}>
      <Part geometry={k.get("laddoo", () => lumpy(new THREE.SphereGeometry(0.21, 48, 36), 0.012, 26, 3))} material={k.get("laddoo-m", () => std("#B97A35", 0.75))} position={[0, 0.2, 0]} />
      <Heap name="bits" geo={crumb} count={18} r={0.13} h={0.02} size={FLECK} colors={LADDOO} seed={2} position={[0, 0.375, 0]} />
    </group>
  );
}
const LADDOO = ["#F1DDB4", "#8A4E1C", "#D9A254"];
const POHA = ["#F6D978", "#FBE7A2", "#EFC85A"];
const POHA_SIZE = [0.05, 0.07];
const PEANUT = ["#C9814A", "#B06A35"];
const Poha = (p) => (
  <group {...p}>
    <Heap name="crumb" geo={crumb} count={260} r={0.62} h={0.3} size={POHA_SIZE} flat={0.36} colors={POHA} seed={12} />
    <Heap name="peanut" geo={() => new THREE.SphereGeometry(1, 14, 10).scale(1.3, 0.9, 0.9)} count={18} r={0.52} h={0.33} base={0.05} size={FLECK_BIG} colors={PEANUT} seed={3} />
    <Heap name="bits" geo={crumb} count={40} r={0.56} h={0.34} base={0.05} size={FLECK} colors={FLECKS} seed={23} />
  </group>
);
const FLECK_BIG = [0.045, 0.055];

/** A piece of chicken in gravy. */
export function Chunk(p) {
  const k = useKit();
  return <Part geometry={k.get("chunk", () => lumpy(new THREE.IcosahedronGeometry(1, 5).scale(1.25, 0.72, 0.95), 0.2, 1.7, 6))} material={k.get("chunk-m", () => gloss("#B4632A", 0.32, { clearcoat: 0.8 }))} {...p} />;
}

/* ─── meals ────────────────────────────────────────────────────────────── */
const ring = (deg, r = 1.32) => [Math.cos((deg * Math.PI) / 180) * r, 0.03, Math.sin((deg * Math.PI) / 180) * r];
export function Dal(p) {
  const { dal } = useThaliPictures();
  return (
    <group {...p}>
      <Katori fillMap={dal} fillRoughness={0.3} />
    </group>
  );
}
export function Curd(p) {
  const { raita } = useThaliPictures();
  return (
    <group {...p}>
      <Katori fillMap={raita} fillRoughness={0.5} dome={0.07} />
    </group>
  );
}
function Palak(p) {
  const { palak } = useThaliPictures();
  return (
    <group {...p}>
      <Katori fillMap={palak} fillRoughness={0.5} dome={0.05} />
    </group>
  );
}
export const Mound = (p) => (
  <group {...p}>
    <Rice />
  </group>
);

// name: [how much to scale it so it fills one place on the table, the meal]
const MEALS = {
  /* working days */
  thali: [0.47, () => (<><SteelPlate /><Dal position={ring(-150)} /><Cup picture="methi" dome={0.06} position={ring(-90)} /><Curd position={ring(-30)} /><Rotis position={[-0.1, 0.03, 0.86]} /></>)],
  "egg-curry": [0.52, () => (<><SteelPlate scale={[0.88, 1, 0.88]} /><group position={[-0.62, 0.03, -0.42]}><Bowl picture="gravy" r={0.92} name="steelblue" color="#2B3B63"><HalfEgg position={[-0.32, 0.6, 0.12]} rotation={[0.1, 0.5, 0]} scale={1.3} /><HalfEgg position={[0.3, 0.6, 0.3]} rotation={[0.08, -0.5, 0]} scale={1.3} /><HalfEgg position={[0.12, 0.6, -0.36]} rotation={[-0.05, 1.3, 0]} scale={1.3} /><Herbs position={[0, 0.55, 0]} r={0.6} /></Bowl></group><Rotis position={[0.82, 0.03, 0.72]} /><Onion position={[1.05, 0.03, -0.62]} /></>)],
  rajma: [0.5, () => (<><SteelPlate scale={[0.92, 1, 0.92]} /><Mound position={[-0.62, 0.03, 0.42]} scale={1.25} /><RajmaCup position={[-0.35, 0.03, -0.95]} scale={1.18} /><SaladHeap position={[0.92, 0.03, 0.05]} scale={1.15} /></>)],
  "tandoori-chicken": [0.62, () => (<><Box w={1.55} d={1.25} /><TandooriChicken position={[0.02, 0.05, -0.06]} scale={1.12} /><Slices n={5} position={[-0.95, 0.09, 0.72]} /><Onion position={[0.78, 0.09, 0.62]} /><Lemon position={[1.05, 0.3, -0.72]} rotation={[0.35, 0, -0.2]} /></>)],
  "paneer-tikka": [0.62, () => (<><Box w={1.6} d={1.25} /><Skewer kind="paneer" position={[0, 0.28, -0.72]} rotation={[0, 0.04, 0]} /><Skewer kind="paneer" position={[0.05, 0.3, -0.32]} rotation={[0.5, -0.03, 0]} /><Rotis n={1} position={[-0.6, 0.09, 0.42]} scale={0.8} /><Cup picture="mint" position={[0.62, 0.08, 0.66]} scale={0.62} /><Lemon position={[1.16, 0.28, 0.56]} rotation={[0.35, 0, -0.2]} /></>)],
  idli: [0.55, () => (<><Leaf /><Idli position={[-1.02, 0.05, -0.24]} /><Idli position={[-0.34, 0.05, -0.42]} rotation={[0, 1, 0]} /><Idli position={[-0.84, 0.05, 0.42]} rotation={[0, 2, 0]} /><Idli position={[-0.2, 0.06, 0.3]} rotation={[0, 3, 0]} /><Cup picture="sambar" position={[0.62, 0.04, -0.22]} scale={1.05} /><Cup picture="coconut" position={[1.25, 0.06, 0.42]} scale={0.6} dome={0.05} /></>)],
  "grilled-fish": [0.58, () => (<><Plate r={1.72} color="#2B3040" name="slate" /><Fish position={[-0.1, 0.24, -0.2]} rotation={[0, 0.16, 0]} scale={1.12} /><Greens position={[-0.45, 0.07, 0.72]} rotation={[0, 0.1, 0]} /><Lemon position={[0.42, 0.28, 0.82]} rotation={[0.3, 0, 0.1]} /><Lemon position={[0.86, 0.28, 0.62]} rotation={[0.35, 0, -0.2]} /><Herbs position={[0.1, 0.1, 0.5]} r={0.5} /></>)],
  "dal-tandoori": [0.6, () => (<><Board w={1.62} d={1.2} /><group position={[-0.6, 0.15, -0.16]}><Bowl picture="dalMakhani" r={0.86} name="copper" color="#B8683A" rough={0.3}><Herbs position={[0, 0.54, 0]} r={0.5} count={12} /></Bowl></group><TandoorRoti position={[0.76, 0.16, 0.14]} rotation={[0, 0.4, 0]} /><TandoorRoti position={[0.9, 0.23, -0.02]} rotation={[0.05, 1.7, 0.05]} /><Onion position={[0.16, 0.16, 0.84]} scale={0.9} /></>)],
  "chicken-tikka": [0.6, () => (<><Plate r={1.66} color="#F6F5F2" /><Skewer kind="chicken" position={[0, 0.27, -0.52]} rotation={[0, 0.1, 0]} /><Skewer kind="chicken" position={[0.02, 0.27, -0.02]} rotation={[0.7, -0.02, 0]} /><Cup picture="mint" position={[-0.62, 0.07, 0.82]} scale={0.62} /><Onion position={[0.2, 0.08, 0.74]} /><Lemon position={[0.85, 0.28, 0.66]} rotation={[0.35, 0, -0.2]} /></>)],
  "eggs-banana": [0.68, () => (<><Plate r={1.42} color="#6FA3D8" name="sky" /><Banana position={[0.02, 0.24, -0.38]} rotation={[-1.2, 0, 0.04]} /><Egg position={[-0.55, 0.26, 0.36]} rotation={[0, 0.7, 0]} scale={1.15} /><HalfEgg position={[0.1, 0.27, 0.62]} rotation={[0, 0.2, 0]} scale={1.15} /><HalfEgg position={[0.64, 0.27, 0.36]} rotation={[0, -0.6, 0]} scale={1.15} /></>)],
  roll: [0.72, () => (<><Board w={1.42} d={0.82} /><Roll position={[-0.05, 0.42, -0.08]} rotation={[0.2, 0.42, 0]} /><Cup picture="mint" position={[-0.92, 0.15, 0.42]} scale={0.46} /></>)],
  chana: [0.74, () => (<><Plate r={1.36} color="#F0D9A6" name="mustard" /><ChanaCone /></>)],
  chilla: [0.68, () => (<><Plate r={1.42} color="#F6F5F2" /><Chilla position={[-0.12, 0.1, 0.05]} rotation={[0, 0.6, 0]} scale={1.15} /><Chilla fold position={[0.12, 0.14, 0.12]} rotation={[0, -0.7, 0]} scale={1.12} /><Cup picture="mint" position={[0.86, 0.08, -0.62]} scale={0.58} /></>)],
  "fruit-curd": [0.86, () => <FruitBowl />],
  "bhurji-toast": [0.7, () => (<><Plate r={1.42} color="#F6F5F2" /><Toast position={[-0.42, 0.09, -0.12]} rotation={[0, 0.35, 0]} scale={1.05} /><Toast position={[0.5, 0.09, 0.08]} rotation={[0, -0.2, 0]} scale={1.05} /><Bhurji position={[-0.42, 0.2, -0.1]} /><Bhurji position={[0.5, 0.2, 0.1]} /></>)],
  /* PCOS */
  "chilla-curd": [0.6, () => (<><Plate r={1.62} color="#F6F5F2" /><Chilla position={[-0.36, 0.1, 0.12]} rotation={[0, 0.6, 0]} scale={1.15} /><Chilla fold position={[-0.1, 0.14, 0.18]} rotation={[0, -0.7, 0]} scale={1.12} /><Curd position={[0.88, 0.07, -0.5]} scale={0.98} /></>)],
  "rajma-roti": [0.47, () => (<><SteelPlate /><RajmaCup position={ring(-125)} scale={1.12} /><Curd position={ring(-55)} /><Rotis n={1} position={[-0.78, 0.03, 0.78]} /><Paneer position={[0.8, 0.03, 0.95]} /><SaladHeap position={[0.12, 0.03, 0.08]} scale={0.95} /></>)],
  "chana-chaas": [0.68, () => (<><Plate r={1.5} color="#F0D9A6" name="mustard" /><Glass picture="chaas" name="chaas" position={[0.72, 0.07, -0.42]} /><group position={[-0.42, 0.06, 0.14]}><Bowl picture="chanaBase" r={0.78} name="blue" color="#2F5F86"><Chana count={130} r={0.8} h={0.2} position={[0, 0.5, 0]} seed={7} /></Bowl></group></>)],
  "soya-roti": [0.47, () => (<><SteelPlate /><Bhurji colors={SOYA} count={170} r={0.74} h={0.3} position={[-0.7, 0.04, 0.68]} /><Dal position={ring(-125)} /><SaladHeap position={ring(-48, 1.25)} scale={0.95} /><Rotis n={1} position={[0.9, 0.03, 0.72]} /></>)],
  /* after a baby */
  "milk-almonds": [0.72, () => (<><Board w={1.3} d={0.95} /><Glass position={[-0.42, 0.15, -0.12]} /><group position={[0.56, 0.15, 0.16]} scale={0.8}><Katori fillMap={null} /><Almonds count={14} r={0.42} h={0.14} position={[0, 0.27, 0]} /></group></>)],
  poha: [0.56, () => (<><Plate r={1.72} color="#2F7F78" name="teal" /><Poha position={[-0.42, 0.08, 0.06]} scale={1.2} /><HalfEgg position={[0.76, 0.27, 0.56]} rotation={[0, 0.5, 0]} scale={1.12} /><HalfEgg position={[0.36, 0.27, 0.98]} rotation={[0, -0.3, 0]} scale={1.12} /><Curd position={[0.88, 0.07, -0.46]} scale={0.9} /></>)],
  "mother-thali": [0.47, () => (<><SteelPlate /><Dal position={ring(-150)} /><Cup picture="methi" dome={0.06} position={ring(-90)} /><Curd position={ring(-30)} /><Rotis position={[-0.72, 0.03, 0.84]} /><Paneer position={[0.88, 0.03, 0.85]} /></>)],
  sprouts: [0.6, () => (<><Board w={1.62} d={1.15} /><group position={[-0.62, 0.15, 0.1]}><Bowl picture="sproutBase" r={0.8} name="teal" color="#2F7F78"><group position={[0, 0.46, 0]} scale={1.5}><Sprouts count={190} radius={0.52} height={0.12} /></group><Heap name="bits" geo={crumb} count={50} r={0.74} h={0.2} base={0.52} size={FLECK_BIG} colors={FLECKS} seed={31} /></Bowl></group><Glass position={[0.52, 0.15, -0.4]} /><Laddoo position={[1.02, 0.15, 0.5]} scale={1.15} /></>)],
  /* thyroid and weddings */
  "palak-thali": [0.47, () => (<><SteelPlate /><Dal position={ring(-150)} /><Palak position={ring(-90)} /><Curd position={ring(-30)} /><Rotis position={[-0.62, 0.03, 0.88]} /><Paneer position={[0.92, 0.03, 0.82]} /></>)],
  "eggs-chana": [0.66, () => (<><Plate r={1.52} color="#6FA3D8" name="sky" /><HalfEgg position={[-0.72, 0.27, -0.22]} rotation={[0, 0.4, 0]} scale={1.15} /><HalfEgg position={[-0.6, 0.27, 0.42]} rotation={[0, -0.3, 0]} scale={1.15} /><Egg position={[-0.05, 0.27, 0.78]} rotation={[0, 0.9, 0]} scale={1.12} /><group position={[0.5, 0.06, -0.18]}><Bowl picture="chanaBase" r={0.62} name="white"><Chana count={86} r={0.78} h={0.18} position={[0, 0.5, 0]} seed={9} /></Bowl></group></>)],
  "bhurji-roti": [0.6, () => (<><Plate r={1.62} color="#F6F5F2" /><Bhurji position={[-0.48, 0.08, 0.02]} count={150} r={0.72} h={0.28} /><Rotis n={1} position={[0.62, 0.08, 0.42]} scale={0.98} /><Slices n={4} position={[0.12, 0.08, -0.92]} /></>)],
  "chicken-rice": [0.52, () => (<><SteelPlate scale={[0.9, 1, 0.9]} /><Mound position={[-0.72, 0.03, 0.62]} scale={1.05} /><group position={[0.12, 0.03, -0.62]}><Bowl picture="gravy" r={0.86} name="copper" color="#B8683A"><group position={[0, 0.44, 0]}>{[[-0.4, 0.05, 0.4], [0.32, -0.32, 1.4], [0.1, 0.42, 2.4], [0.52, 0.2, 0.9], [-0.18, -0.46, 0.2]].map(([x, z, r], i) => (<Chunk key={i} position={[x, 0.1, z]} rotation={[0.2, r, 0.1]} scale={0.24} />))}</group><Herbs position={[0, 0.56, 0]} r={0.6} count={18} /></Bowl></group><SaladHeap position={[1.05, 0.03, 0.62]} scale={1.05} /></>)],
  "soya-tofu": [0.62, () => (<><Board w={1.5} d={1.06} /><group position={[-0.56, 0.15, -0.1]}><Bowl picture="chanaBase" r={0.74} name="blue" color="#2F5F86"><Heap name="nugget" geo={crumb} mat={() => std("#FFFFFF", 0.85)} count={74} r={0.74} h={0.34} size={NUGGET} flat={0.8} colors={NUGGETS} seed={5} position={[0, 0.48, 0]} /></Bowl></group><Tofu position={[0.8, 0.15, 0.2]} rotation={[0, -0.3, 0]} scale={1.15} /></>)],
  khichdi: [0.56, () => (<><SteelPlate scale={[0.82, 1, 0.82]} /><group position={[-0.5, 0.03, 0.2]}><Bowl picture="khichdi" r={0.98} name="white" dome={0.1} rough={0.55} /></group><Curd position={[0.98, 0.03, -0.5]} scale={0.96} /><Cup picture="methi" dome={0.06} position={[0.88, 0.03, 0.78]} scale={0.96} /></>)],
};
PAINT.dalMakhani = (g, s) => {
  const [r, c] = [seeded(37), s / 2];
  fill(g, s, "#D58A2C");
  blotches(g, r, { count: 40, colors: ["#EDB04C", "#B26A1A"], rMin: 20, rMax: 60, area: c, cx: c, cy: c, alpha: 0.55 });
  speckle(g, r, { count: 50, color: "#4A2A12", rMin: 2.5, rMax: 4, area: c * 0.8, cx: c, cy: c, stretch: 2.4 });
  speckle(g, r, { count: 7, color: "#B0301A", rMin: 7, rMax: 11, area: c * 0.6, cx: c, cy: c, stretch: 2.6 });
};
PAINT.chanaBase = (g, s) => fill(g, s, "#9A6A32");
PAINT.sproutBase = (g, s) => fill(g, s, "#4C7F27");

/** One meal by name, scaled to fill a circle of about 1. */
export function Dish({ name }) {
  const [scale, Meal] = MEALS[name];
  return (
    <group scale={scale}>
      <Meal />
    </group>
  );
}
