// The shop's opening: one tub for each kind of supplement, standing on a lit
// base. Point at one and it lifts its lid; tap it and the shop below shows that
// kind. The labels carry the kind, never a brand. Without 3D the drawn versions
// (art/productArt.jsx) do the same job.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PACKS } from "../art/productArt.jsx";
import { tapHaptic } from "../lib/haptics.js";
import { roundedRectShape } from "./materials.js";

const spring = (s, target, dt, k = 150, c = 14) => {
  s.v += (k * (target - s.x) - c * s.v) * dt;
  s.x += s.v * dt;
  return s.x;
};

const STEP = 0.4; // the back row stands on a step, so every label shows
// radius, height, neck (share of the radius), where it stands, which way it faces
const JARS = [
  { id: "Whey Protein", r: 0.58, h: 1.22, at: [0, -0.62], up: STEP, turn: 0 },
  { id: "Peptides", r: 0.44, h: 0.84, at: [1.14, -0.6], up: STEP, turn: -0.16 },
  { id: "Multi Vitamins", r: 0.36, h: 0.96, neck: 0.72, at: [-1.08, -0.6], up: STEP, turn: 0.16 },
  { id: "Creatine", r: 0.44, h: 0.52, at: [-0.98, 0.66], turn: 0.18 },
  { id: "Pre Workout", r: 0.4, h: 0.62, at: [0.1, 0.86], turn: 0 },
  { id: "Others", r: 0.32, h: 0.68, neck: 0.72, at: [1.12, 0.6], turn: -0.22 },
];

function labelTexture(id, turns) {
  const p = PACKS[id];
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 384;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, p.color);
  grad.addColorStop(1, p.deep);
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  // the light band every tub shares
  g.fillStyle = "rgba(255,255,255,.94)";
  g.beginPath();
  g.moveTo(0, 318);
  for (let x = 0; x <= c.width; x += 12) g.lineTo(x, 312 + Math.sin((x / c.width) * Math.PI * 2 * turns * 2) * 22);
  g.lineTo(c.width, c.height);
  g.lineTo(0, c.height);
  g.fill();
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const longest = Math.max(...p.lines.map((l) => l.length));
  const size = Math.min(132, (c.width / turns / longest) * 1.12);
  g.font = `600 ${size}px "Sora Variable", sans-serif`;
  g.letterSpacing = "-3px";
  for (let i = 0; i < turns; i++) {
    const x = ((i + 0.5) / turns) * c.width;
    p.lines.forEach((l, j) => g.fillText(l, x, 152 + (j - (p.lines.length - 1) / 2) * size * 1.04));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function useJarGeometry({ r, h, neck = 0.94 }) {
  return useMemo(() => {
    const v = (x, y) => new THREE.Vector2(x, y);
    const n = r * neck;
    const s = neck < 0.9 ? h * 0.2 : 0.05;
    const pts = [v(0, 0), v(r - 0.06, 0), v(r - 0.02, 0.012), v(r, 0.05), v(r, h - s - 0.03)];
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      pts.push(v(n + (r - n) * Math.cos(a), h - s + Math.sin(a) * (s - 0.02) - 0.01));
    }
    pts.push(v(n, h + 0.02));
    const body = new THREE.LatheGeometry(pts, 72);
    const lr = r + 0.0045;
    const lh = (h - s) * 0.8;
    const label = new THREE.CylinderGeometry(lr, lr, lh, 72, 1, true).translate(0, (h - s) * 0.5 + 0.005, 0);
    // a lid with ridges to grip
    const k = 56;
    const lid = new THREE.CylinderGeometry(n + 0.05, n + 0.05, 0.2, k * 4, 1, false);
    const pos = lid.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const q = Math.hypot(x, z);
      if (q < 0.01) continue;
      const w = 1 + Math.cos(Math.atan2(z, x) * k) * 0.012;
      pos.setX(i, x * w);
      pos.setZ(i, z * w);
    }
    lid.computeVertexNormals();
    const rim = new THREE.TorusGeometry(n + 0.032, 0.018, 10, 72).rotateX(Math.PI / 2).translate(0, 0.1, 0);
    const dish = new THREE.CircleGeometry(n + 0.03, 60).rotateX(-Math.PI / 2).translate(0, 0.108, 0);
    return { body, label, lid, rim, dish };
  }, [r, h, neck]);
}

function Jar({ jar, active, onPick, mats }) {
  const geo = useJarGeometry(jar);
  const tex = useMemo(() => labelTexture(jar.id, jar.r > 0.45 ? 3 : 2), [jar]);
  const label = useMemo(() => new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 }), [tex]);
  useEffect(() => () => [...Object.values(geo), tex, label].forEach((x) => x.dispose()), [geo, tex, label]);
  const [over, setOver] = useState(false);
  const root = useRef();
  const lid = useRef();
  const st = useRef({ up: { x: 0, v: 0 }, lid: { x: 0, v: 0 }, spin: { x: 0, v: 0 }, turns: 0, born: Math.random() * 0.3 });
  useEffect(() => {
    if (!over) return undefined;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [over]);
  // labels face the front: a third (or half) of the way round is one name
  const face = -Math.PI / 2 + (jar.r > 0.45 ? Math.PI / 3 : Math.PI / 2) + Math.PI / 2;
  useFrame((state, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const s = st.current;
    const on = over || active;
    const up = spring(s.up, on ? 1 : 0, dt);
    const pop = spring(s.lid, over ? 1 : 0, dt, 130, 9);
    const turn = spring(s.spin, s.turns, dt, 40, 9);
    root.current.position.y = up * 0.09;
    root.current.rotation.y = jar.turn + face + turn * Math.PI * 2 + state.pointer.x * 0.12;
    lid.current.position.y = jar.h + 0.1 + pop * 0.24;
    lid.current.rotation.set(pop * 0.22, pop * 0.9, pop * 0.12);
  });
  return (
    <group position={[jar.at[0], jar.up ?? 0, jar.at[1]]}>
      <group
        ref={root}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (e.pointerType === "mouse") setOver(true);
        }}
        onPointerOut={() => setOver(false)}
        onClick={(e) => {
          e.stopPropagation();
          tapHaptic(10);
          st.current.turns += 1;
          st.current.lid.v = 6;
          onPick(jar.id);
        }}
      >
        <mesh geometry={geo.body} material={mats.body} castShadow receiveShadow />
        <mesh geometry={geo.label} material={label} receiveShadow />
        <group ref={lid}>
          <mesh geometry={geo.lid} material={mats.lid} castShadow />
          <mesh geometry={geo.rim} material={mats.lid} />
          <mesh geometry={geo.dish} material={mats.dish} />
        </group>
      </group>
    </group>
  );
}

/** Capsules resting on the base, and a few turning in the air. */
function Capsules() {
  const geo = useMemo(() => {
    const half = new THREE.CapsuleGeometry(0.05, 0.1, 8, 20);
    const pos = half.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const a = new THREE.Color("#5EE6B8");
    const b = new THREE.Color("#FFFFFF");
    for (let i = 0; i < pos.count; i++) (pos.getY(i) > 0 ? a : b).toArray(col, i * 3);
    half.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return half;
  }, []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }), []);
  useEffect(() => () => [geo, mat].forEach((x) => x.dispose()), [geo, mat]);
  const air = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    air.current.children.forEach((m, i) => {
      m.position.y = m.userData.y + Math.sin(t * 0.7 + i * 2.1) * 0.07;
      m.rotation.set(t * 0.3 + i, t * 0.22 + i * 2, 0);
    });
  });
  return (
    <>
      {[
        [-0.52, 1.36, 0.5],
        [-0.36, 1.5, 1.9],
        [0.78, 1.32, 2.6],
        [-1.62, 0.72, 1.1],
      ].map(([x, z, r]) => (
        <mesh key={x} geometry={geo} material={mat} position={[x, 0.05, z]} rotation={[Math.PI / 2, 0, r]} castShadow />
      ))}
      <group ref={air}>
        {[
          [-1.72, 1.7, -0.3],
          [0.72, 2.02, -0.4],
          [1.86, 1.42, -0.2],
        ].map(([x, y, z]) => (
          <mesh key={x} geometry={geo} material={mat} position={[x, y, z]} userData={{ y }} />
        ))}
      </group>
    </>
  );
}

function Base() {
  const step = useMemo(() => {
    const s = roundedRectShape(3.3, 1.24, 0.6);
    return new THREE.ExtrudeGeometry(s, { depth: STEP - 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 28 })
      .rotateX(-Math.PI / 2)
      .translate(0, 0.025, 0);
  }, []);
  useEffect(() => () => step.dispose(), [step]);
  return (
    <group>
      <mesh position={[0, -0.09, 0]} receiveShadow>
        <cylinderGeometry args={[2.12, 2.16, 0.18, 96]} />
        <meshPhysicalMaterial color="#1D2958" roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.4} />
      </mesh>
      <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.125, 0.016, 10, 128]} />
        <meshBasicMaterial color="#5EE6B8" toneMapped={false} />
      </mesh>
      <mesh geometry={step} position={[0, 0, -0.62]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#26346E" roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.4} />
      </mesh>
    </group>
  );
}

function Rig() {
  const { camera, size, gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.62;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  const lean = useRef({ x: 0, y: 0 });
  useFrame((state, raw) => {
    const k = 1 - Math.exp(-Math.min(raw, 1 / 30) * 4);
    lean.current.x += (state.pointer.x - lean.current.x) * k;
    lean.current.y += (state.pointer.y - lean.current.y) * k;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(3.15 / (2 * half), 4.7 / (2 * half * (size.width / size.height)));
    const yaw = lean.current.x * 0.14;
    const pitch = 0.3 - lean.current.y * 0.05;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, 0.72 + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, 0.72, 0);
  });
  return null;
}

function Shelf({ active, onPick, onReady }) {
  const { gl, scene, camera } = useThree();
  const [ok, setOk] = useState(false);
  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({ color: "#141B40", roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
      lid: new THREE.MeshStandardMaterial({ color: "#0C1131", roughness: 0.5 }),
      dish: new THREE.MeshStandardMaterial({ color: "#1B2450", roughness: 0.55 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  useEffect(() => {
    let alive = true;
    Promise.resolve(gl.compileAsync?.(scene, camera))
      .catch(() => {})
      .then(() => {
        if (!alive) return;
        setOk(true);
        requestAnimationFrame(() => requestAnimationFrame(() => alive && onReady()));
      });
    return () => {
      alive = false;
    };
  }, [gl, scene, camera, onReady]);
  return (
    <group visible={ok}>
      <Base />
      {JARS.map((j) => (
        <Jar key={j.id} jar={j} mats={mats} active={active === j.id} onPick={onPick} />
      ))}
      <Capsules />
    </group>
  );
}

export default function ShelfScene({ active, onPick, running, onReady, onFallback }) {
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    // the labels are painted in the site's own font
    let alive = true;
    const go = () => alive && setFonts(true);
    document.fonts.load('600 100px "Sora Variable"', "Whey").then(go, go);
    return () => {
      alive = false;
    };
  }, []);
  const ready = useRef(onReady);
  ready.current = onReady;
  const tell = useMemo(() => () => ready.current?.(), []);
  if (!fonts) return null;
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={running ? "always" : "never"}
      camera={{ fov: 26, near: 0.1, far: 40, position: [0, 3, 8] }}
      gl={{ antialias: true, alpha: true }}
      style={{ touchAction: "pan-y" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener("webglcontextlost", () => onFallback?.(), { once: true });
      }}
    >
      <Rig />
      <directionalLight
        position={[2.4, 5, 3.6]}
        intensity={2.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2.6}
        shadow-camera-right={2.6}
        shadow-camera-top={2.6}
        shadow-camera-bottom={-2.6}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <directionalLight position={[-4, 2.4, -2]} intensity={2.2} color="#7D9DFF" />
      <directionalLight position={[3.4, 1, -3]} intensity={1.2} color="#5EE6B8" />
      <Shelf active={active} onPick={onPick} onReady={tell} />
    </Canvas>
  );
}
