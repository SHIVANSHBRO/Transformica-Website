// The opening of /post-pregnancy: a mother in frosted glass with her baby on
// her shoulder, and the muscles a pregnancy stretches lit inside her. Choosing
// what bothers you moves the view there.
//   state.spot: "tummy" | "floor" | "back" | "energy" | "feeding", or "all" to begin with
//   state.pins: functions given the ends of the leader lines
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { paintTexture, seeded as rand } from "../ThaliScene.jsx";
import { Core } from "./core.jsx";
import { GlassFigure, useWoman } from "./glass.jsx";
import { muscleGeometry } from "./organs.js";
import { Shell, ease, seeded, useModels, useTurn } from "./shell.jsx";

const VIEWS = {
  all: { y: 1.22, span: 1.2, turn: -0.2 },
  tummy: { y: 1.06, span: 0.72, turn: -0.24 },
  floor: { y: 0.96, span: 0.62, turn: -0.1 },
  back: { y: 1.2, span: 0.86, turn: 2.72 },
  energy: { y: 1.38, span: 0.66, turn: 0.34 },
  feeding: { y: 1.22, span: 0.8, turn: 0.1 },
};
const SPOTS = {
  energy: new THREE.Vector3(0.09, 1.6, 0.04),
  back: new THREE.Vector3(0.0, 1.33, 0.17),
  feeding: new THREE.Vector3(0.27, 1.3, -0.1),
  tummy: new THREE.Vector3(0.13, 1.06, 0.05),
  floor: new THREE.Vector3(0.08, 0.91, 0.03),
};
const WINDOWS = { tummy: [0.09, 1.02, 0, 0.19], floor: [0.07, 0.93, 0, 0.17], back: [-0.06, 1.16, 0, 0.27], feeding: [0.09, 1.0, 0, 0.13], all: [0.09, 1.02, 0, 0.17] };
const LOOK = { at: [0, 1.1, 4], to: [0, 1.1, 0] };
const FOV = 24;

/** Where the elbow goes when the hand has to be at `w`. */
function elbow(s, w, upper, fore, pole) {
  const [a, b] = [new THREE.Vector3(...s), new THREE.Vector3(...w)];
  const d = b.clone().sub(a);
  const l = d.length();
  const along = (upper * upper - fore * fore + l * l) / (2 * l);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  d.normalize();
  const p = new THREE.Vector3(...pole);
  p.addScaledVector(d, -p.dot(d)).normalize();
  return a.addScaledVector(d, along).addScaledVector(p, out).toArray();
}
const SH = [[0.02, 1.338, 0.166], [0.024, 1.34, -0.16]];
const WR = [[0.226, 1.112, 0.05], [0.31, 1.222, -0.185]];
const POSE = {
  lean: -3,
  neck: 13,
  face: [0.3, -0.13],
  hip: [0.0, 0.868, 0],
  shoulders: SH,
  elbows: [elbow(SH[0], WR[0], 0.243, 0.236, [-0.5, -0.55, 0.65]), elbow(SH[1], WR[1], 0.243, 0.236, [-0.1, -0.85, -0.5])],
  wrists: WR,
  hips: [[0, 0.866, 0.1], [0, 0.866, -0.1]],
  knees: [[0.04, 0.474, 0.112], [0.03, 0.474, -0.112]],
  ankles: [[0.0, 0.074, 0.128], [0.0, 0.078, -0.128]],
  feet: [0, 0],
};
const LOOKS = {
  skin: { deep: "#A5503F", rim: "#FFD0B0", base: 0.24 },
  top: { deep: "#8A3F55", rim: "#FFBFA6", base: 0.4 },
  bottom: { deep: "#45265C", rim: "#D7A6E8", base: 0.46 },
  shoes: { deep: "#8A3F55", rim: "#FFBFA6", base: 0.7 },
  hair: { deep: "#43181F", rim: "#E79A7E", base: 0.76 },
  brows: { deep: "#2A0F18", rim: "#2A0F18", base: 0 },
  eyes: { deep: "#FFE6D6", rim: "#FFE6D6", base: 0.3 },
};

/* ─── the baby ─────────────────────────────────────────────────────────── */
function swaddle() {
  const [nu, nv] = [88, 64];
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const at = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < at.count; i++) {
    const [u, v] = [uv.getX(i), uv.getY(i)];
    const a = u * Math.PI * 2;
    // round at the bottom, widest at the hips, drawn in at the neck
    const end = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - v / 0.2) ** 2));
    const r = 0.076 * end * (1 - 0.18 * v) * (1 - 0.52 * THREE.MathUtils.smoothstep(v, 0.82, 1));
    // the blanket crosses over itself, with soft folds running down from the edge
    const edge = (((a - 1.1 - v * 2.6) % 6.283) + 6.283) % 6.283;
    const lap = 0.0075 * (1 - THREE.MathUtils.smoothstep(edge, 0.0, 0.12)) + 0.0075 * THREE.MathUtils.smoothstep(edge, 5.2, 6.28);
    const folds = 0.0026 * Math.sin(a * 5 + v * 8) * Math.sin(v * 3.1) + 0.0016 * Math.sin(a * 11 - v * 15);
    const d = r + (lap + folds) * end;
    at.setXYZ(i, Math.cos(a) * d * 1.02, v * 0.255, Math.sin(a) * d * 0.94);
  }
  g.computeVertexNormals();
  return g;
}
const blanket = () =>
  paintTexture(512, (g, s) => {
    g.fillStyle = "#FFF3E4";
    g.fillRect(0, 0, s, s);
    const r = rand(5);
    for (let y = 0; y < 9; y++) for (let x = 0; x < 11; x++) {
      g.fillStyle = ["#F7A98C", "#F6CF7F", "#9CC9B8"][(x + y) % 3];
      const [cx, cy] = [(x + (y % 2) * 0.5 + 0.25) * (s / 11), (y + 0.5) * (s / 9)];
      const w = 7 + r() * 2;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const d = k % 2 ? w * 0.45 : w;
        g.lineTo(cx + Math.sin(a) * d * 0.8, cy + Math.cos(a) * d * 1.5);
      }
      g.fill();
    }
  });

function Baby({ glow }) {
  const made = useMemo(() => {
    const map = blanket();
    const cap = new THREE.SphereGeometry(0.0548, 72, 40, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const at = cap.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      const k = 1 + 0.014 * Math.sin(Math.atan2(z, x) * 30) * Math.min(1, Math.hypot(x, z) / 0.03);
      at.setXYZ(i, x * k, y * 1.06, z * k);
    }
    cap.computeVertexNormals();
    return {
      map,
      cap,
      body: swaddle(),
      head: new THREE.SphereGeometry(0.052, 48, 36).scale(0.98, 1.04, 0.96),
      brim: new THREE.TorusGeometry(0.0535, 0.0075, 14, 60).rotateX(Math.PI / 2),
      bobble: new THREE.IcosahedronGeometry(0.017, 3),
      ear: new THREE.SphereGeometry(0.0115, 18, 14).scale(0.9, 1.2, 0.45),
      nose: new THREE.SphereGeometry(0.0062, 16, 12),
      cloth: new THREE.MeshPhysicalMaterial({ map, roughness: 0.82, sheen: 0.7, sheenColor: new THREE.Color("#FFE0C8"), sheenRoughness: 0.5, side: THREE.DoubleSide, emissive: "#FF9A66", emissiveIntensity: 0.1 }),
      skin: new THREE.MeshPhysicalMaterial({ color: "#E7AE8C", roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color("#FFD0B4"), emissive: "#FF7A4A", emissiveIntensity: 0.08 }),
      wool: new THREE.MeshPhysicalMaterial({ color: "#F6C163", roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color("#FFE9B8"), emissive: "#FF9A3D", emissiveIntensity: 0.08 }),
    };
  }, []);
  useEffect(() => () => Object.values(made).forEach((x) => x.dispose()), [made]);
  const body = useRef();
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    const k = 1 + 0.014 * Math.sin(t * 2.2);
    body.current.scale.set(k, 1, k);
    const g = glow.current.feeding ?? 0;
    made.cloth.emissiveIntensity = 0.1 + g * (0.22 + 0.08 * Math.sin(t * 2.6));
    made.skin.emissiveIntensity = 0.08 + g * 0.18;
  });
  return (
    <group position={[0.232, 1.112, -0.074]} rotation={[-0.12, 0, 0.26]} scale={0.94}>
      <mesh ref={body} geometry={made.body} material={made.cloth} />
      {/* the face is turned in to her shoulder */}
      <group position={[-0.012, 0.293, 0.002]} rotation={[0.05, -0.35, 0.16]}>
        <mesh geometry={made.head} material={made.skin} />
        <group rotation={[0, 0, -0.62]}>
          <mesh geometry={made.cap} material={made.wool} />
          <mesh geometry={made.brim} material={made.wool} position={[0, 0.001, 0]} />
          <mesh geometry={made.bobble} material={made.wool} position={[0, 0.062, 0]} scale={0.75} />
        </group>
        {[1, -1].map((s) => (
          <mesh key={s} geometry={made.ear} material={made.skin} position={[0.002, -0.016, s * 0.0485]} />
        ))}
        <mesh geometry={made.nose} material={made.skin} position={[-0.051, -0.01, 0]} />
      </group>
    </group>
  );
}

/* ─── what's inside her ────────────────────────────────────────────────── */
const MODELS = { cord: muscleGeometry };

function Inside({ spot, glow, models }) {
  const geo = useMemo(() => ({ ...models, mote: new THREE.SphereGeometry(1, 14, 10) }), [models]);
  const mats = useMemo(
    () => ({
      cord: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, emissive: "#FF7A4A", emissiveIntensity: 0 }),
      mote: new THREE.MeshPhysicalMaterial({ color: "#FFD98A", roughness: 0.25, clearcoat: 0.8, emissive: "#FFB02E", emissiveIntensity: 0.9 }),
    }),
    [],
  );
  useEffect(() => () => [...Object.values(geo), ...Object.values(mats)].forEach((x) => x.dispose()), [geo, mats]);
  const cords = useRef();
  const core = useRef();
  const motes = useRef();
  const list = useMemo(() => {
    const r = seeded(21);
    return Array.from({ length: 34 }, () => ({ at: r(), a: r() * 6.28, d: 0.01 + r() * 0.03, s: 0.0045 + r() * 0.004 }));
  }, []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const path = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(0.09, 1.0, 0.02), new THREE.Vector3(0.17, 1.05, 0.0), new THREE.Vector3(0.27, 1.12, -0.03), new THREE.Vector3(0.29, 1.24, -0.06), new THREE.Vector3(0.24, 1.36, -0.07)]), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const g = glow.current;
    for (const k of ["tummy", "floor", "back", "energy", "feeding"]) g[k] = ease(g[k] ?? 0, spot === k ? 1 : 0, dt, 4.5);
    mats.cord.emissiveIntensity = 0.03 + g.back * (0.4 + 0.2 * Math.sin(t * 2.6));
    cords.current.visible = g.back > 0.02;
    motes.current.visible = g.feeding > 0.02;
    if (motes.current.visible) {
      list.forEach((o, i) => {
        const k = (o.at + t * 0.13) % 1;
        path.getPointAt(k, p);
        const s = o.s * g.feeding * Math.sin(Math.PI * k);
        m.makeScale(s, s, s).setPosition(p.x + Math.cos(o.a) * o.d, p.y + Math.sin(o.a * 2) * o.d * 0.5, p.z + Math.sin(o.a) * o.d);
        motes.current.setMatrixAt(i, m);
      });
      motes.current.instanceMatrix.needsUpdate = true;
    }
  });
  const slow = useRef(0);
  const breath = () => (slow.current = 0.5 + 0.5 * Math.sin(performance.now() / 1600));
  const gap = () => 0.42 + 0.12 * (glow.current.tummy ?? 0);
  return (
    <>
      <group ref={core} position={[0.056, 1.025, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.114}>
        <Core breath={breath} gap={gap} part={spot === "floor" ? "floor" : spot === "tummy" ? "gap" : null} lit={0.8} solid />
      </group>
      <group ref={cords}>
        {[1, -1].map((s) => (
          <group key={s}>
            <mesh geometry={geo.cord} material={mats.cord} position={[-0.05, 1.12, s * 0.037]} rotation={[s * 0.03, 0, Math.PI / 2 + 0.03]} scale={[0.215, 0.066, 0.066]} />
            <mesh geometry={geo.cord} material={mats.cord} position={[-0.036, 1.395, s * 0.078]} rotation={[0, s * -1.45, s * 0.42, "YXZ"]} scale={[0.076, 0.045, 0.045]} />
            <mesh geometry={geo.cord} material={mats.cord} position={[-0.058, 1.27, s * 0.088]} rotation={[0, s * -1.5, s * -0.5, "YXZ"]} scale={[0.082, 0.056, 0.036]} />
          </group>
        ))}
      </group>
      <instancedMesh ref={motes} args={[geo.mote, mats.mote, list.length]} frustumCulled={false} renderOrder={6} />
    </>
  );
}

function Mother({ shape, spot, glow }) {
  const win = useRef(new THREE.Vector4(...WINDOWS.all));
  const drive = (u, dt, t) => {
    const to = WINDOWS[spot];
    for (const [i, k] of ["x", "y", "z", "w"].entries()) win.current[k] = ease(win.current[k], to?.[i] ?? win.current[k], dt, 4);
    u.uWindow.value.copy(win.current);
    u.uOpen.value = ease(u.uOpen.value, to ? (spot === "all" ? 0.55 : 1) : 0, dt, 4);
    const g = glow.current;
    const beat = 0.75 + 0.25 * Math.sin(t * 1.5);
    u.uSpot.value[0].set(0.07, 1.6, 0.02, 0.12);
    u.uGlow.value[0].set("#FFB25C").multiplyScalar((g.energy ?? 0) * beat * 0.75);
    u.uSpot.value[1].set(-0.05, 1.33, 0, 0.16);
    u.uGlow.value[1].set("#FF7A4A").multiplyScalar((g.back ?? 0) * beat * 0.7);
  };
  return <GlassFigure shape={shape} looks={LOOKS} pose={POSE} hands="hold" drive={drive} />;
}

function Rig({ spot, body, pins }) {
  const { camera, size } = useThree();
  const now = useRef({ ...VIEWS[spot] });
  const drag = useTurn(1.1);
  const p = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const n = now.current;
    const to = VIEWS[spot];
    n.y = ease(n.y, to.y, dt, 2.6);
    n.span = ease(n.span, to.span, dt, 2.2);
    n.turn = ease(n.turn, to.turn, dt, 2.2);
    const tall = Math.max(n.span, 0.74 / (size.width / size.height));
    const back = tall / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, n.y + 0.04, back);
    camera.lookAt(0, n.y, 0);
    camera.updateMatrixWorld();
    // she sways, the way anyone holding a baby does
    const t = st.clock.elapsedTime;
    body.current.rotation.y = n.turn + Math.sin(t * 0.9) * 0.07 + st.pointer.x * 0.12 + drag.current;
    body.current.rotation.z = Math.sin(t * 0.9) * 0.012;
    body.current.updateMatrixWorld();
    for (const id in SPOTS) {
      const el = pins?.current?.[id];
      if (!el) continue;
      p.copy(SPOTS[id]).applyMatrix4(body.current.children[0].matrixWorld).project(camera);
      el((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height);
    }
  });
  return null;
}

export default function MotherScene({ state, onReady, onFallback, ...rest }) {
  const shape = useWoman(onFallback);
  const models = useModels(MODELS);
  const body = useRef();
  const glow = useRef({});
  if (!shape || !models) return null;
  return (
    <Shell {...rest} onReady={onReady} onFallback={onFallback} look={LOOK} fov={FOV} env={0.55}>
      <directionalLight position={[-2, 3, 4]} intensity={2.2} color="#FFE9D6" />
      <directionalLight position={[3, 1.4, -2]} intensity={2.4} color="#FFAE7A" />
      <group ref={body}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <Inside spot={state.spot} glow={glow} models={models} />
          <Baby glow={glow} />
          <Mother shape={shape} spot={state.spot} glow={glow} />
        </group>
      </group>
      <Rig spot={state.spot} body={body} pins={state.pins} />
    </Shell>
  );
}
