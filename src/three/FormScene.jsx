// The lifter in the App page's AI form scan section: a smooth, featureless
// figure doing the lift, with the 17 tracked points and their lines drawn over
// the body the way the app draws them. The movement comes from app/formScan.js
// through `set` (a ref to the running FormSet), read once a frame, so React
// never re-renders for motion. Drag sideways to look around.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BODY, BONES, FAR, trackedPoints } from "../app/formScan.js";
import { makeGlowTexture } from "./materials.js";

const SKIN = "#F1F4FF";
const KIT = "#10173A";
const MINT = "#5EE6B8";
const MINT_DEEP = "#17C98F";
const AMBER = "#FFC46B";
const UP = new THREE.Vector3(0, 1, 0);

/* ─── geometry ────────────────────────────────────────────────────────── */
/**
 * A limb: a round-ended tube from (0,0,0) to (0,length,0). `radii` are widths
 * along it, start to end; `paint(t)` gives the colour at each height.
 */
function limbGeometry(length, radii, paint = () => SKIN, squash = [1, 1]) {
  const at = (t) => {
    const x = t * (radii.length - 1);
    const i = Math.min(radii.length - 2, Math.floor(x));
    const k = x - i;
    return radii[i] + (radii[i + 1] - radii[i]) * (k * k * (3 - 2 * k));
  };
  const pts = [];
  const r0 = radii[0];
  const r1 = radii[radii.length - 1];
  for (let i = 0; i <= 7; i++) {
    const a = (i / 7) * (Math.PI / 2);
    pts.push([Math.sin(a) * r0, -Math.cos(a) * r0]);
  }
  for (let i = 1; i < 26; i++) pts.push([at(i / 26), (i / 26) * length]);
  for (let i = 0; i <= 7; i++) {
    const a = (i / 7) * (Math.PI / 2);
    pts.push([Math.cos(a) * r1, length + Math.sin(a) * r1]);
  }
  const geo = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)), 28);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.set(paint(pos.getY(i) / length)).toArray(col, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.scale(squash[0], 1, squash[1]);
  geo.computeVertexNormals();
  return geo;
}

function solid(geo, hex) {
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  const c = new THREE.Color(hex);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return geo;
}

/** Shared by the whole figure: a soft coat, plus the scan line passing over it. */
function bodyMaterial() {
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.46, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const uScan = { value: -1 };
  mat.userData.uScan = uScan;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uScan = uScan;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vScanY;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvScanY = (modelMatrix * vec4(transformed, 1.0)).y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vScanY;\nuniform float uScan;")
      .replace(
        "#include <tonemapping_fragment>",
        `float band = exp(-pow((vScanY - uScan) / 0.035, 2.0));
         float wake = smoothstep(uScan, uScan + 0.5, vScanY) * (1.0 - smoothstep(uScan + 0.5, uScan + 0.9, vScanY));
         gl_FragColor.rgb += vec3(0.37, 0.9, 0.72) * (band * 1.1 + wake * 0.12) * step(-0.5, uScan);
         #include <tonemapping_fragment>`,
      );
  };
  return mat;
}

/* ─── the figure ──────────────────────────────────────────────────────── */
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

function Figure({ set }) {
  const mat = useMemo(() => bodyMaterial(), []);
  const geo = useMemo(() => {
    const shorts = (t) => (t < 0.52 ? KIT : SKIN);
    const sleeve = (t) => (t < 0.46 ? KIT : SKIN);
    const box = new THREE.CapsuleGeometry(0.042, 0.15, 6, 18);
    box.rotateZ(Math.PI / 2);
    box.scale(1, 0.92, 1.02);
    const sole = new THREE.CapsuleGeometry(0.044, 0.155, 4, 18);
    sole.rotateZ(Math.PI / 2);
    sole.scale(1, 0.34, 1.04);
    const hand = new THREE.SphereGeometry(0.043, 18, 14);
    hand.scale(0.92, 1.12, 0.8);
    const head = new THREE.SphereGeometry(0.102, 36, 28);
    head.scale(0.98, 1.2, 0.84);
    return {
      thigh: limbGeometry(BODY.thigh, [0.088, 0.09, 0.076, 0.056], shorts),
      shank: limbGeometry(BODY.shank, [0.055, 0.061, 0.047, 0.036]),
      upper: limbGeometry(BODY.upper, [0.062, 0.057, 0.043], sleeve),
      fore: limbGeometry(BODY.fore, [0.043, 0.043, 0.03]),
      torso: limbGeometry(BODY.torso, [0.118, 0.112, 0.103, 0.122, 0.138, 0.128, 0.075], () => KIT, [0.86, 1.22]),
      neck: limbGeometry(0.13, [0.056, 0.045, 0.044]),
      shoe: solid(box, "#FFFFFF"),
      sole: solid(sole, MINT_DEEP),
      hand: solid(hand, SKIN),
      head: solid(head, SKIN),
    };
  }, []);
  useEffect(() => () => { mat.dispose(); Object.values(geo).forEach((g) => g.dispose()); }, [mat, geo]);

  const m = useRef({});
  const keep = (id) => (el) => { m.current[id] = el; };

  useFrame(() => {
    const s = set.current;
    const p = s.lift.solve(s.d, s.f);
    const n = m.current;
    for (const i of [0, 1]) {
      lay(n[`thigh${i}`], p.hips[i], p.knees[i]);
      lay(n[`shank${i}`], p.knees[i], p.ankles[i]);
      lay(n[`upper${i}`], p.shoulders[i], p.elbows[i]);
      lay(n[`fore${i}`], p.elbows[i], p.wrists[i]);
      const hand = n[`hand${i}`];
      vA.fromArray(p.elbows[i]);
      vB.fromArray(p.wrists[i]).sub(vA).normalize();
      hand.position.fromArray(p.wrists[i]).addScaledVector(vB, 0.035);
      hand.quaternion.setFromUnitVectors(UP, vB);
      const foot = n[`foot${i}`];
      foot.position.fromArray(p.ankles[i]);
      foot.rotation.z = (p.feet[i] * Math.PI) / 180;
    }
    n.torso.position.fromArray(p.hip);
    n.torso.rotation.z = (-p.lean * Math.PI) / 180;
    lay(n.neck, p.chest, p.head);
    n.head.position.fromArray(p.head);
    n.head.rotation.z = (-p.neck * Math.PI) / 180;
    mat.userData.uScan.value = s.scan < 0 ? -1 : 1.95 - s.scan * 2.1;
  });

  const part = (id, g) => <mesh key={id} ref={keep(id)} geometry={g} material={mat} castShadow receiveShadow />;
  return (
    <group>
      {part("torso", geo.torso)}
      {part("neck", geo.neck)}
      {part("head", geo.head)}
      {[0, 1].map((i) => [
        part(`thigh${i}`, geo.thigh),
        part(`shank${i}`, geo.shank),
        part(`upper${i}`, geo.upper),
        part(`fore${i}`, geo.fore),
        part(`hand${i}`, geo.hand),
        <group key={`foot${i}`} ref={keep(`foot${i}`)}>
          <mesh geometry={geo.shoe} material={mat} position={[0.062, -0.042, 0]} castShadow />
          <mesh geometry={geo.sole} material={mat} position={[0.062, -0.072, 0]} />
        </group>,
      ])}
    </group>
  );
}

/* ─── dumbbells ───────────────────────────────────────────────────────── */
function Dumbbells({ set }) {
  const geo = useMemo(() => {
    const bar = new THREE.CylinderGeometry(0.014, 0.014, 0.2, 14).rotateX(Math.PI / 2);
    const head = new THREE.CylinderGeometry(0.056, 0.056, 0.062, 6).rotateX(Math.PI / 2);
    const cap = new THREE.CylinderGeometry(0.034, 0.034, 0.066, 20).rotateX(Math.PI / 2);
    return { bar, head, cap };
  }, []);
  const mats = useMemo(
    () => ({
      steel: new THREE.MeshStandardMaterial({ color: "#C8D0EA", metalness: 0.8, roughness: 0.3 }),
      rubber: new THREE.MeshPhysicalMaterial({ color: "#1A2250", roughness: 0.5, clearcoat: 0.4, flatShading: true }),
      cap: new THREE.MeshStandardMaterial({ color: MINT_DEEP, roughness: 0.4, emissive: MINT_DEEP, emissiveIntensity: 0.18 }),
    }),
    [],
  );
  useEffect(() => () => [...Object.values(geo), ...Object.values(mats)].forEach((x) => x.dispose()), [geo, mats]);
  const refs = [useRef(), useRef()];
  useFrame(() => {
    const s = set.current;
    const p = s.lift.solve(s.d, s.f);
    refs.forEach((r, i) => {
      const g = r.current;
      const kind = s.lift.dumbbells;
      g.visible = !!kind && !(kind === "goblet" && i === 1);
      if (!g.visible) return;
      if (kind === "goblet") {
        // held upright against the chest, by its top end
        g.position.fromArray(p.hold);
        g.position.y -= 0.03;
        g.rotation.set(Math.PI / 2, 0, 0);
        g.rotation.order = "ZXY";
        g.rotation.z = (-p.lean * 0.5 * Math.PI) / 180;
        g.scale.setScalar(1.18);
      } else {
        vA.fromArray(p.elbows[i]);
        vB.fromArray(p.wrists[i]).sub(vA).normalize();
        g.position.fromArray(p.wrists[i]).addScaledVector(vB, 0.045);
        g.rotation.set(0, p.alongX ? Math.PI / 2 : 0, 0);
        g.scale.setScalar(1);
      }
    });
  });
  return refs.map((r, i) => (
    <group key={i} ref={r}>
      <mesh geometry={geo.bar} material={mats.steel} castShadow />
      {[-0.085, 0.085].map((z) => (
        <group key={z} position={[0, 0, z]}>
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

function Tracking({ set }) {
  const bones = useRef();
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
      dot: new THREE.MeshBasicMaterial({ ...over }),
      core: new THREE.MeshBasicMaterial({ ...over, color: "#0B1130" }),
      fan: new THREE.MeshBasicMaterial({ ...over, color: MINT, opacity: 0.42, side: THREE.DoubleSide }),
    };
  }, []);
  useEffect(() => () => [...Object.values(geo), ...Object.values(mats)].forEach((x) => x.dispose()), [geo, mats]);
  const o = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, raw) => {
    const s = set.current;
    const p = s.lift.solve(s.d, s.f);
    const pts = trackedPoints(p);
    // each point appears as the scan line passes it
    const line = 1.95 - s.scan * 2.1;
    const shown = (i) => (s.scan < 0 ? 1 : THREE.MathUtils.clamp((pts[i][1] - line) * 14, 0, 1));
    const warn = s.cue.tone === "warn" || s.cue.tone === "safety";
    BONES.forEach(([a, b], i) => {
      const k = Math.min(shown(a), shown(b));
      lay(o, pts[a], pts[b]);
      const far = FAR.has(a) || FAR.has(b);
      const r = i > 11 ? 0.0035 : far ? 0.0055 : 0.0085;
      o.scale.set(r * k, Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1], pts[a][2] - pts[b][2]) * k, r * k);
      o.updateMatrix();
      bones.current.setMatrixAt(i, o.matrix);
      bones.current.setColorAt(i, far && i > 1 ? FAR_C : NEAR_C);
    });
    pts.forEach((q, i) => {
      const k = shown(i);
      const far = FAR.has(i);
      const r = (i < 5 ? 0.0085 : far ? 0.014 : 0.021) * k;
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
      const p = s.lift.solve(s.d, s.f);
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

function Floor({ set }) {
  const glow = useMemo(() => makeGlowTexture(), []);
  const pool = useRef();
  // the pool of light stays inside the viewfinder, whatever the lift's width
  useFrame((_, raw) => {
    const w = set.current.lift.frame.w * 1.3;
    const s = pool.current.scale;
    s.setScalar(s.x + (w - s.x) * Math.min(1, raw * 5));
  });
  useEffect(() => () => glow.dispose(), [glow]);
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh ref={pool} position={[0, 0, -0.002]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={glow} color="#7FA0FF" transparent opacity={0.7} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh receiveShadow>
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

export default function FormScene({ set, look, tag, running, onReady }) {
  return (
    <Canvas
      shadows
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
      <Warm onReady={onReady}>
        <Floor set={set} />
        <Figure set={set} />
        <Dumbbells set={set} />
        <Tracking set={set} />
      </Warm>
    </Canvas>
  );
}
