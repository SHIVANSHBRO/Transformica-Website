// /busy-professionals: a week as a skyline at night. Seven towers, one floor for
// each hour, 168 in all. Lights show how the hours are spent, and three floors
// slide out in mint: the training.
//   state.week: 7 days of 24 letters (s sleep, w work, c commute, f free, t train)
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Shell, seeded } from "./shell.jsx";

const LOOK = { at: [6.4, 5.6, 9.4], to: [0, 1.42, 0], fit: 1.3 };
export const HOUR_COLORS = { s: "#27306B", w: "#4C7DFF", c: "#8C96B8", f: "#E8A65A", t: "#2BE3A6" };
const FLOOR = 0.138;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const xOf = (d) => (d - 3) * 0.98;
const zOf = (d) => [0.25, -0.35, 0.1, -0.2, 0.3, -0.1, 0.2][d];

function windows() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 48;
  const g = c.getContext("2d");
  const r = seeded(3);
  g.fillStyle = "#3a3f55";
  g.fillRect(0, 0, 256, 48);
  for (let i = 0; i < 8; i++) {
    const v = 150 + Math.floor(r() * 105);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(i * 32 + 6, 10, 20, 28);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function dayLabel(text) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  g.font = '600 76px "Sora Variable", sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#C3C9DE";
  g.fillText(text, 128, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function City({ week }) {
  const root = useRef();
  const mesh = useRef();
  const cars = useRef();
  const now = useRef(null);
  const p = useMemo(() => {
    const map = windows();
    const tex = DAYS.map(dayLabel);
    return {
      map,
      tex,
      box: new THREE.BoxGeometry(0.66, FLOOR * 0.86, 0.66),
      side: new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0, roughness: 0.4, metalness: 0.1 }),
      top: new THREE.MeshStandardMaterial({ color: "#9aa3c4", roughness: 0.6 }),
      plinth: new THREE.BoxGeometry(0.84, 0.08, 0.84),
      stone: new THREE.MeshPhysicalMaterial({ color: "#1D2650", roughness: 0.45, clearcoat: 0.5 }),
      ground: new THREE.CircleGeometry(5.6, 72).rotateX(-Math.PI / 2),
      road: new THREE.MeshStandardMaterial({ color: "#0D1230", roughness: 0.75, metalness: 0.2, transparent: true, opacity: 0.85 }),
      plane: new THREE.PlaneGeometry(0.8, 0.4).rotateX(-Math.PI / 2),
      labels: tex.map((t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })),
      car: new THREE.BoxGeometry(0.16, 0.025, 0.035),
      light: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    };
  }, []);
  useEffect(() => () => Object.values(p).flat().forEach((x) => x.dispose()), [p]);
  // the material multiplies its glow by each floor's own colour
  useEffect(() => {
    p.side.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        "vec4 lit = texture2D( emissiveMap, vEmissiveMapUv ); totalEmissiveRadiance += vColor.rgb * pow(lit.r, 2.2) * 1.15;",
      );
    };
    p.side.needsUpdate = true;
  }, [p]);
  const goal = useMemo(() => week.join("").split("").map((h) => new THREE.Color(HOUR_COLORS[h])), [week]);
  const out = useMemo(() => week.join("").split("").map((h) => (h === "t" ? 1 : 0)), [week]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const traffic = useMemo(() => {
    const r = seeded(9);
    return Array.from({ length: 22 }, (_, i) => ({ z: i % 2 ? 1.15 : 1.42, dir: i % 2 ? 1 : -1, at: r(), speed: 0.03 + r() * 0.05, red: i % 2 === 1 }));
  }, []);
  useEffect(() => {
    const c = new THREE.Color();
    traffic.forEach((q, i) => cars.current.setColorAt(i, c.set(q.red ? "#FF6B5E" : "#FFE9B8")));
    cars.current.instanceColor.needsUpdate = true;
  }, [traffic]);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    if (!now.current) now.current = goal.map((c, i) => ({ c: c.clone(), x: out[i], born: -1 - Math.floor(i / 24) * 0.16 - (i % 24) * 0.03 }));
    root.current.rotation.y = st.pointer.x * 0.18 + Math.sin(t * 0.2) * 0.05;
    now.current.forEach((f, i) => {
      const d = Math.floor(i / 24);
      const h = i % 24;
      // changes ripple up each tower
      const lag = 5.5 - (h / 24) * 3;
      f.c.lerp(goal[i], 1 - Math.exp(-lag * dt));
      f.x += (out[i] - f.x) * (1 - Math.exp(-lag * dt));
      o.position.set(xOf(d) + f.x * 0.16, 0.13 + h * FLOOR, zOf(d) + f.x * 0.26);
      o.scale.set(1 + f.x * 0.1, 1 + f.x * 0.12, 1 + f.x * 0.1);
      o.updateMatrix();
      mesh.current.setMatrixAt(i, o.matrix);
      mesh.current.setColorAt(i, f.c);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
    traffic.forEach((q, i) => {
      const k = (q.at + t * q.speed) % 1;
      o.position.set((k * 2 - 1) * 4.6 * q.dir, 0.03, q.z);
      const s = Math.sin(k * Math.PI);
      o.scale.set(s, s, s);
      o.updateMatrix();
      cars.current.setMatrixAt(i, o.matrix);
    });
    cars.current.instanceMatrix.needsUpdate = true;
  });
  const faces = useMemo(() => [p.side, p.side, p.top, p.top, p.side, p.side], [p]);
  return (
    <group ref={root}>
      <mesh geometry={p.ground} material={p.road} position={[0, -0.01, 0.2]} />
      {DAYS.map((d, i) => (
        <group key={d} position={[xOf(i), 0, zOf(i)]}>
          <mesh geometry={p.plinth} material={p.stone} position={[0, 0.04, 0]} />
        </group>
      ))}
      {DAYS.map((d, i) => (
        <mesh key={d} geometry={p.plane} material={p.labels[i]} position={[xOf(i), 0.01, 0.92]} renderOrder={1} />
      ))}
      <instancedMesh ref={mesh} args={[p.box, undefined, 168]} material={faces} frustumCulled={false} />
      <instancedMesh ref={cars} args={[p.car, p.light, 22]} frustumCulled={false} />
    </group>
  );
}

export default function WeekScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} env={0.4} fov={28}>
      <ambientLight intensity={0.25} color="#8AA6FF" />
      <directionalLight position={[5, 6, 5]} intensity={1.5} color="#BFD0FF" />
      <directionalLight position={[-5, 3, 2]} intensity={0.8} color="#FFB57A" />
      <City week={state.week} />
    </Shell>
  );
}
