// The lifter in the AI form scan section: a person doing the lift, with the 17
// tracked points and their lines drawn over the body the way the app draws them.
// The movement comes from app/formScan.js through `set` (a ref to the running
// FormSet), read once a frame, so React never re-renders for motion. Drag
// sideways to look around.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BONES, FAR } from "../app/formScan.js";
import { Lifter, loadPerson } from "./lifter.js";
import { makeGlowTexture } from "./materials.js";

const MINT = "#5EE6B8";
const MINT_DEEP = "#17C98F";
const AMBER = "#FFC46B";
const UP = new THREE.Vector3(0, 1, 0);

/* ─── the person ──────────────────────────────────────────────────────── */
const vA = new THREE.Vector3();
const vB = new THREE.Vector3();
const qA = new THREE.Quaternion();

/** Lays a limb's mesh from joint a to joint b. */
function lay(mesh, a, b) {
  vA.fromArray(a);
  vB.fromArray(b).sub(vA).normalize();
  mesh.position.copy(vA);
  mesh.quaternion.setFromUnitVectors(UP, vB);
}

/** `body` (a ref) hands the moving figure to the dumbbells and the tracking. */
function Person({ set, person, body }) {
  const lifter = useMemo(() => new Lifter(person), [person]);
  body.current = lifter;
  useEffect(() => () => lifter.dispose(), [lifter]);
  useFrame((state) => {
    const s = set.current;
    // breathes between reps, holds it on the way down
    const breath = Math.sin(state.clock.elapsedTime * 1.9) * 0.008 * (1 - s.d);
    lifter.pose(s.lift, s.pose(), breath);
    lifter.uScan.value = s.scan < 0 ? -1 : 1.95 - s.scan * 2.1;
  });
  return <primitive object={lifter.mesh} />;
}

/* ─── dumbbells ───────────────────────────────────────────────────────── */
/** The weight printed on the end of a dumbbell. */
function plateTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  x.beginPath();
  x.arc(64, 64, 62, 0, Math.PI * 2);
  x.fillStyle = MINT_DEEP;
  x.fill();
  x.lineWidth = 5;
  x.strokeStyle = "rgba(255,255,255,0.4)";
  x.stroke();
  x.fillStyle = "#0E1330";
  x.textAlign = "center";
  x.font = "700 60px Sora, sans-serif";
  x.fillText("10", 64, 78);
  x.font = "600 22px Manrope, sans-serif";
  x.fillText("kg", 64, 102);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function Dumbbells({ set, body }) {
  const geo = useMemo(() => {
    // a handle that swells in the middle, and hexagonal heads with soft edges
    const bar = new THREE.LatheGeometry(
      [[0.0115, -0.06], [0.0135, -0.035], [0.0148, 0], [0.0135, 0.035], [0.0115, 0.06]].map(([r, y]) => new THREE.Vector2(r, y)),
      18,
    ).rotateX(Math.PI / 2);
    const hex = new THREE.Shape();
    for (let i = 0; i < 6; i++) hex[i ? "lineTo" : "moveTo"](Math.cos((i * Math.PI) / 3) * 0.047, Math.sin((i * Math.PI) / 3) * 0.047);
    hex.closePath();
    const head = new THREE.ExtrudeGeometry(hex, { depth: 0.046, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.008, bevelSegments: 4 }).translate(0, 0, -0.023);
    const cap = new THREE.CircleGeometry(0.033, 32).translate(0, 0, 0.0325);
    return { bar, head, cap };
  }, []);
  const mats = useMemo(
    () => ({
      steel: new THREE.MeshStandardMaterial({ color: "#C8D0EA", metalness: 0.8, roughness: 0.3 }),
      rubber: new THREE.MeshPhysicalMaterial({ color: "#1B2040", roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.6 }),
      cap: new THREE.MeshStandardMaterial({ map: plateTexture(), roughness: 0.45, transparent: true }),
    }),
    [],
  );
  useEffect(
    () => () => {
      mats.cap.map.dispose();
      [...Object.values(geo), ...Object.values(mats)].forEach((x) => x.dispose());
    },
    [geo, mats],
  );
  const refs = [useRef(), useRef()];
  useFrame(() => {
    const s = set.current;
    const p = s.pose();
    refs.forEach((r, i) => {
      const g = r.current;
      const kind = s.lift.dumbbells;
      g.visible = !!kind && !(kind === "goblet" && i === 1);
      if (!g.visible) return;
      if (kind === "goblet") {
        // held upright against the chest, by its top end
        g.position.fromArray(p.hold);
        g.position.y -= 0.052;
        g.rotation.set(Math.PI / 2, 0, (-p.lean * 0.5 * Math.PI) / 180, "ZXY");
        g.scale.setScalar(1.32);
      } else {
        body.current.grips[i].decompose(g.position, g.quaternion, g.scale);
        g.scale.setScalar(1.12);
      }
    });
  });
  return refs.map((r, i) => (
    <group key={i} ref={r}>
      <mesh geometry={geo.bar} material={mats.steel} castShadow />
      {[-0.085, 0.085].map((z) => (
        <group key={z} position={[0, 0, z]} rotation={[0, z < 0 ? Math.PI : 0, 0]}>
          <mesh geometry={geo.head} material={mats.rubber} castShadow />
          <mesh geometry={geo.cap} material={mats.cap} />
        </group>
      ))}
    </group>
  ));
}

/* ─── what the app sees: 17 points and their lines, over the body ─────── */
const NEAR_C = new THREE.Color(MINT);
const FAR_C = new THREE.Color("#3E7FA8");
const WARN_C = new THREE.Color(AMBER);

function Tracking({ set, body }) {
  const bones = useRef();
  const edges = useRef(); // a dark edge, so the lines read on any clothes
  const dots = useRef();
  const cores = useRef();
  const fan = useRef();
  const geo = useMemo(() => {
    const line = new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0);
    const dot = new THREE.SphereGeometry(1, 16, 12);
    const sector = new THREE.BufferGeometry();
    sector.setAttribute("position", new THREE.BufferAttribute(new Float32Array((FAN + 2) * 3), 3));
    sector.setIndex(Array.from({ length: FAN }, (_, i) => [0, i + 1, i + 2]).flat());
    return { line, dot, sector };
  }, []);
  const mats = useMemo(() => {
    const over = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false };
    return {
      line: new THREE.MeshBasicMaterial({ ...over, opacity: 0.95 }),
      edge: new THREE.MeshBasicMaterial({ ...over, color: "#0B1130", opacity: 0.42 }),
      dot: new THREE.MeshBasicMaterial({ ...over }),
      core: new THREE.MeshBasicMaterial({ ...over, color: "#0B1130" }),
      fan: new THREE.MeshBasicMaterial({ ...over, color: MINT, opacity: 0.42, side: THREE.DoubleSide }),
    };
  }, []);
  useEffect(() => () => [...Object.values(geo), ...Object.values(mats)].forEach((x) => x.dispose()), [geo, mats]);
  const o = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, raw) => {
    const s = set.current;
    const p = s.pose();
    const pts = body.current.points;
    // each point appears as the scan line passes it
    const line = 1.95 - s.scan * 2.1;
    const shown = (i) => (s.scan < 0 ? 1 : THREE.MathUtils.clamp((pts[i][1] - line) * 14, 0, 1));
    const warn = s.cue.tone === "warn" || s.cue.tone === "safety";
    BONES.forEach(([a, b], i) => {
      const k = Math.min(shown(a), shown(b));
      lay(o, pts[a], pts[b]);
      const far = FAR.has(a) || FAR.has(b);
      const r = i > 11 ? 0.003 : far ? 0.0045 : 0.0072;
      o.scale.set(r * k, Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1], pts[a][2] - pts[b][2]) * k, r * k);
      o.updateMatrix();
      bones.current.setMatrixAt(i, o.matrix);
      o.scale.x = o.scale.z = (far || i > 11 ? r * 1.5 : r * 1.75) * k;
      o.updateMatrix();
      edges.current.setMatrixAt(i, o.matrix);
      bones.current.setColorAt(i, far && i > 1 ? FAR_C : NEAR_C);
    });
    pts.forEach((q, i) => {
      const k = shown(i);
      const far = FAR.has(i);
      const r = (i < 5 ? 0.0072 : far ? 0.0125 : 0.019) * k;
      o.position.fromArray(q);
      o.quaternion.identity();
      o.scale.setScalar(Math.max(0.0001, r));
      o.updateMatrix();
      dots.current.setMatrixAt(i, o.matrix);
      dots.current.setColorAt(i, far ? FAR_C : NEAR_C);
      o.scale.setScalar(Math.max(0.0001, i < 5 || far ? 0.0001 : r * 0.52));
      o.updateMatrix();
      cores.current.setMatrixAt(i, o.matrix);
    });
    for (const mesh of [bones.current, dots.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
    cores.current.instanceMatrix.needsUpdate = true;
    edges.current.instanceMatrix.needsUpdate = true;

    // the angle being read, as a filled wedge between the two bones
    const [a, c, b] = s.lift.at(p);
    const u = vA.fromArray(a).sub(tmp.fromArray(c)).normalize();
    const v = vB.fromArray(b).sub(tmp).normalize();
    const full = u.angleTo(v);
    axis.crossVectors(u, v).normalize();
    const pos = fan.current.geometry.attributes.position;
    pos.setXYZ(0, c[0], c[1], c[2]);
    for (let i = 0; i <= FAN; i++) {
      qA.setFromAxisAngle(axis, (full * i) / FAN);
      ray.copy(u).applyQuaternion(qA).multiplyScalar(0.115);
      pos.setXYZ(i + 1, c[0] + ray.x, c[1] + ray.y, c[2] + ray.z);
    }
    pos.needsUpdate = true;
    fan.current.visible = s.mode === "set";
    mats.fan.color.copy(warn ? WARN_C : NEAR_C);
  });

  return (
    <group>
      <mesh ref={fan} geometry={geo.sector} material={mats.fan} renderOrder={8} frustumCulled={false} />
      <instancedMesh ref={edges} args={[geo.line, mats.edge, BONES.length]} renderOrder={8.5} frustumCulled={false} />
      <instancedMesh ref={bones} args={[geo.line, mats.line, BONES.length]} renderOrder={9} frustumCulled={false} />
      <instancedMesh ref={dots} args={[geo.dot, mats.dot, 17]} renderOrder={10} frustumCulled={false} />
      <instancedMesh ref={cores} args={[geo.dot, mats.core, 17]} renderOrder={11} frustumCulled={false} />
    </group>
  );
}
const FAN = 20;
const tmp = new THREE.Vector3();
const axis = new THREE.Vector3();
const ray = new THREE.Vector3();

/* ─── camera, floor and light ─────────────────────────────────────────── */
/** Frames the lift, follows drags, and leans a little with the mouse. */
function Rig({ set, look, tag }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const st = useRef({ w: null, yaw: null });
  useFrame((state, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const { frame } = set.current.lift;
    const c = st.current;
    if (c.w == null) Object.assign(c, { w: frame.w, h: frame.h, y: frame.y, yaw: look.current.yaw });
    const k = 1 - Math.exp(-dt * 5);
    c.w += (frame.w - c.w) * k;
    c.h += (frame.h - c.h) * k;
    c.y += (frame.y - c.y) * k;
    c.yaw += (look.current.yaw + look.current.lean - c.yaw) * (1 - Math.exp(-dt * 9));
    const half = Math.tan((camera.fov * Math.PI) / 360);
    // turned side-on the figure is as wide as `w`; leave room for the corners
    const dist = Math.max((c.h * 1.2) / (2 * half), (c.w * 1.18) / (2 * half * (size.width / size.height)));
    const pitch = 0.13;
    camera.position.set(Math.sin(c.yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, Math.cos(c.yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, c.y, 0);
    camera.updateMatrixWorld();
    // the angle readout is an HTML tag pinned beside the joint
    const s = set.current;
    const el = tag.current;
    if (el) {
      const p = s.pose();
      tmp.fromArray(s.lift.at(p)[1]).project(camera);
      const x = ((tmp.x + 1) / 2) * size.width;
      const y = ((1 - tmp.y) / 2) * size.height;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.opacity = s.mode === "set" ? 1 : 0;
      el.firstChild.textContent = `${s.lift.joint} ${Math.round(s.lift.angle(p))}°`;
    }
  });
  return null;
}

/** A rounded mat 1 m long; `x` keeps the original corners so it can be lengthened. */
function matGeometry() {
  const [w, h, r] = [0.5, 0.36, 0.06];
  const s = new THREE.Shape();
  s.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.0115);
  return { geo, x: Float32Array.from({ length: geo.attributes.position.count }, (_, i) => geo.attributes.position.getX(i)) };
}

/** Speckled gym rubber. */
function speckleTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#1A2148";
  x.fillRect(0, 0, 256, 256);
  // a fixed pattern, so it's the same on every visit
  let n = 7;
  const next = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 620; i++) {
    x.fillStyle = ["#2B3568", "#3A4682", "#131938", "#17C98F"][i % 40 === 0 ? 3 : i % 3];
    x.beginPath();
    x.ellipse(next() * 256, next() * 256, 0.7 + next() * 1.5, 0.6 + next(), next() * 3, 0, 7);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.4, 2.4);
  t.anisotropy = 8;
  return t;
}

function Floor({ set }) {
  const glow = useMemo(() => makeGlowTexture(), []);
  const pool = useRef();
  // the pool of light stays inside the viewfinder, whatever the lift's width
  useFrame((_, raw) => {
    const w = set.current.lift.frame.w * 1.3;
    const s = pool.current.scale;
    s.setScalar(s.x + (w - s.x) * Math.min(1, raw * 5));
  });
  const mat = useMemo(() => matGeometry(), []);
  const rubber = useMemo(() => {
    const speckle = speckleTexture();
    return new THREE.MeshStandardMaterial({ color: "#FFFFFF", map: speckle, roughness: 0.92, envMapIntensity: 0.5 });
  }, []);
  const wide = useRef(0);
  // the exercise mat is as long as the lift needs
  useFrame((_, raw) => {
    const { mat: want } = set.current.lift;
    const w = wide.current ? wide.current + (want - wide.current) * Math.min(1, raw * 5) : want;
    if (Math.abs(w - wide.current) < 0.0005) return;
    wide.current = w;
    const { position, uv } = mat.geo.attributes;
    for (let i = 0; i < position.count; i++) {
      position.setX(i, mat.x[i] + Math.sign(mat.x[i]) * (w / 2 - 0.5));
      uv.setX(i, position.getX(i));
    }
    position.needsUpdate = uv.needsUpdate = true;
  });
  useEffect(
    () => () => {
      glow.dispose();
      mat.geo.dispose();
      rubber.map.dispose();
      rubber.dispose();
    },
    [glow, mat, rubber],
  );
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={mat.geo} material={rubber} receiveShadow frustumCulled={false} />
      <mesh ref={pool} position={[0, 0, -0.016]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={glow} color="#7FA0FF" transparent opacity={0.7} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh receiveShadow position={[0, 0, -0.014]}>
        <planeGeometry args={[7, 7]} />
        <shadowMaterial color="#060A24" transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

function Environment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

/** Shaders compile off the main thread; the figure shows once they're ready. */
function Warm({ onReady, children }) {
  const { gl, scene, camera } = useThree();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let alive = true;
    const go = gl.compileAsync ? gl.compileAsync(scene, camera) : Promise.resolve(gl.compile(scene, camera));
    go.catch(() => {}).then(() => {
      if (!alive) return;
      setOk(true);
      onReady?.();
    });
    return () => { alive = false; };
  }, [gl, scene, camera, onReady]);
  return <group visible={ok}>{children}</group>;
}

export default function FormScene({ set, look, tag, running, who = "man", onReady, onFail }) {
  const [person, setPerson] = useState(null);
  const body = useRef(null);
  useEffect(() => {
    let alive = true;
    loadPerson(who).then(
      (p) => {
        if (!alive) return;
        set.current.who = who; // the joints and the body change together
        setPerson(p);
      },
      () => alive && onFail?.(),
    );
    return () => {
      alive = false;
    };
  }, [set, who, onFail]);
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={running ? "always" : "never"}
      camera={{ fov: 24, near: 0.1, far: 40, position: [2, 1.2, 5] }}
      gl={{ antialias: true, alpha: true }}
      resize={{ scroll: false }}
      style={{ pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <Environment />
      <Rig set={set} look={look} tag={tag} />
      <directionalLight
        position={[2.2, 4.6, 3.2]}
        intensity={2.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-1.6}
        shadow-camera-right={1.6}
        shadow-camera-top={2.4}
        shadow-camera-bottom={-0.6}
        shadow-camera-near={1}
        shadow-camera-far={10}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <directionalLight position={[-4, 2.4, -3]} intensity={2.6} color="#6F93FF" />
      <directionalLight position={[3, 0.6, -3]} intensity={1} color="#5EE6B8" />
      {person && (
        <Warm onReady={onReady}>
          <Floor set={set} />
          <Person set={set} person={person} body={body} />
          <Dumbbells set={set} body={body} />
          <Tracking set={set} body={body} />
        </Warm>
      )}
    </Canvas>
  );
}
