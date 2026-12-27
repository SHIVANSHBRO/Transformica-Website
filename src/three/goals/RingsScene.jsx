// /post-pregnancy: the first year as a baby's stacking toy. Each ring is a
// stage, and it only sits well on the one before it.
//   state.stage: how many rings are on (0–5); state.onRing(i): one was tapped
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Shell, spring } from "./shell.jsx";

const LOOK = { at: [0, 3.6, 13.2], to: [0, 2.35, 0], fit: 0.72 };
export const RING_COLORS = ["#F2856D", "#F7B267", "#F5D06F", "#6CC5A1", "#5B8DEF"];
const R = [1.18, 1.04, 0.9, 0.77, 0.65];
const T = 0.33; // how thick a ring is
const restY = (i) => 0.42 + i * T * 1.62;

function Ring({ i, on, geo, mat, onTap }) {
  const ref = useRef();
  const s = useRef({ y: { x: restY(i) + (on ? 0 : 1.5), v: 0 }, sq: { x: 0, v: 0 }, over: { x: 0, v: 0 } });
  const [over, setOver] = useState(false);
  const was = useRef(on);
  useEffect(() => {
    if (!over) return undefined;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [over]);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 40);
    const t = st.clock.elapsedTime;
    const q = s.current;
    const target = on ? restY(i) : restY(i) + 0.95 + i * 0.13 + Math.sin(t * 1.3 + i * 0.9) * 0.07;
    const before = q.y.v;
    spring(q.y, target, dt, on ? 95 : 40, on ? 9 : 9);
    if (on && !was.current) was.current = true;
    if (!on) was.current = false;
    // lands with a soft squash
    if (on && before < -1.2 && q.y.x <= restY(i) + 0.04) q.sq.v += 2.2;
    q.y.x = Math.max(q.y.x, restY(i) - 0.03);
    const sq = spring(q.sq, 0, dt, 220, 12);
    const o = spring(q.over, over ? 1 : 0, dt, 160, 14);
    ref.current.position.y = q.y.x + o * 0.08;
    ref.current.rotation.set(on ? 0 : Math.sin(t * 0.9 + i) * 0.09, t * 0.08, on ? o * 0.05 : Math.cos(t * 0.8 + i) * 0.09);
    ref.current.scale.set(1 + sq * 0.35, 1 - sq * 0.8, 1 + sq * 0.35);
  });
  return (
    <group
      ref={ref}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (e.pointerType === "mouse") setOver(true);
      }}
      onPointerOut={() => setOver(false)}
      onClick={(e) => {
        e.stopPropagation();
        onTap?.(i);
      }}
    >
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
    </group>
  );
}

function Toy({ stage, onRing }) {
  const root = useRef();
  const ball = useRef();
  const b = useRef({ x: 0, v: 0 });
  const p = useMemo(() => {
    const rings = R.map((r) => {
      const g = new THREE.TorusGeometry(r * 0.72 + 0.12, T, 36, 90).rotateX(Math.PI / 2);
      g.scale(1, 0.86, 1);
      return g;
    });
    const wood = new THREE.MeshPhysicalMaterial({ color: "#E2B987", roughness: 0.55, clearcoat: 0.25 });
    return {
      rings,
      mats: RING_COLORS.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25 })),
      base: new THREE.LatheGeometry([[0, 0], [1.42, 0], [1.5, 0.05], [1.5, 0.13], [1.4, 0.2], [0, 0.22]].map(([x, y]) => new THREE.Vector2(x, y)), 80),
      peg: new THREE.CylinderGeometry(0.15, 0.24, 3.05, 32).translate(0, 1.62, 0),
      ball: new THREE.SphereGeometry(0.36, 40, 30),
      wood,
      cream: new THREE.MeshPhysicalMaterial({ color: "#FFF6EA", roughness: 0.35, clearcoat: 0.7 }),
      face: new THREE.MeshBasicMaterial({ color: "#6B4A3A" }),
      eye: new THREE.SphereGeometry(0.032, 14, 12),
      smile: new THREE.TorusGeometry(0.1, 0.014, 8, 24, Math.PI),
      floor: new THREE.CircleGeometry(4, 60).rotateX(-Math.PI / 2),
      shade: new THREE.ShadowMaterial({ color: "#8A4B35", opacity: 0.2 }),
    };
  }, []);
  useEffect(() => () => Object.values(p).flat().forEach((x) => x.dispose()), [p]);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 40);
    const t = st.clock.elapsedTime;
    root.current.rotation.y = st.pointer.x * 0.35 + Math.sin(t * 0.35) * 0.12;
    root.current.rotation.z = Math.sin(t * 0.7) * 0.012;
    const up = spring(b.current, stage >= 5 ? 0 : 1, dt, 60, 9);
    ball.current.position.y = 3.3 + up * (1.32 + Math.sin(t * 1.4) * 0.06);
    ball.current.rotation.set(0, -root.current.rotation.y * 0.6, Math.sin(t * 1.1) * 0.08);
  });
  return (
    <>
      <mesh geometry={p.floor} material={p.shade} position={[0, 0.001, 0]} receiveShadow />
      <group ref={root}>
        <mesh geometry={p.base} material={p.wood} castShadow receiveShadow />
        <mesh geometry={p.peg} material={p.wood} castShadow />
        {R.map((_, i) => (
          <Ring key={i} i={i} on={i < stage} geo={p.rings[i]} mat={p.mats[i]} onTap={onRing} />
        ))}
        <group ref={ball}>
          <mesh geometry={p.ball} material={p.cream} castShadow />
          <mesh geometry={p.eye} material={p.face} position={[-0.12, 0.06, 0.336]} />
          <mesh geometry={p.eye} material={p.face} position={[0.12, 0.06, 0.336]} />
          <mesh geometry={p.smile} material={p.face} position={[0, -0.03, 0.344]} rotation={[0.1, 0, Math.PI]} />
        </group>
      </group>
    </>
  );
}

export default function RingsScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} env={0.6} shadows>
      <directionalLight
        position={[3, 7, 5]}
        intensity={2.3}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-3.4}
        shadow-camera-right={3.4}
        shadow-camera-top={5}
        shadow-camera-bottom={-2}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-radius={6}
      />
      <directionalLight position={[-4, 3, -2]} intensity={1.2} color="#FFD2BF" />
      <Toy stage={state.stage} onRing={state.onRing} />
    </Shell>
  );
}
