// The working core on /post-pregnancy, big enough to breathe along with.
//   state.breath: ref with 0 … 1 while the visitor breathes along, or null to breathe by itself
//   state.gap: 0 … 1     state.part: "lid" | "walls" | "floor" | "gap" | null
//   state.marks: functions given each part's place on screen
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Core } from "./core.jsx";
import { Shell, ease, seeded, useTurn } from "./shell.jsx";

const FOV = 26;
const LOOK = { at: [0, 0.6, 7], to: [0, 0, 0] };
const VIEW = { all: [0.38, 1, 0.42, 0.1], lid: [0.9, 0.68, 0.5, 0.5], walls: [0.05, 0.76, 0.95, 0.06], floor: [-0.72, 0.62, 0.4, -0.42], gap: [0.02, 0.72, 0, 0.04] };
const ENDS = { lid: [0.42, 1.24, 0.34], walls: [0.72, 0.12, 0.2], floor: [-0.42, -1.05, 0.34], gap: [0, 0.18, 0.64] };

function Air({ breath }) {
  const ref = useRef();
  const motes = useMemo(() => {
    const r = seeded(9);
    return Array.from({ length: 46 }, () => ({ a: r() * 6.28, d: Math.sqrt(r()) * 0.6, y: r(), s: 0.012 + r() * 0.016 }));
  }, []);
  const was = useRef({ k: 0, flow: 0 });
  const m = useMemo(() => new THREE.Matrix4(), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#BFE0FF", transparent: true, opacity: 0.85, depthWrite: false }), []);
  useFrame((_, raw) => {
    const k = breath();
    const w = was.current;
    w.flow = ease(w.flow, (k - w.k) * 1.6, Math.min(raw, 1 / 30), 12);
    w.k = k;
    motes.forEach((o, i) => {
      o.y = (o.y + 1 - w.flow * (0.7 + (i % 5) * 0.12) + 1) % 1;
      const y = 1.35 + o.y * 0.95;
      const s = o.s * Math.sin(Math.PI * o.y) * Math.min(1, Math.abs(w.flow) * 160);
      m.makeScale(s, s, s).setPosition(Math.cos(o.a) * o.d * (1 - o.y * 0.6), y, Math.sin(o.a) * o.d * (1 - o.y * 0.6));
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, mat, motes.length]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 8]} />
    </instancedMesh>
  );
}

function Model({ state }) {
  const { camera, size } = useThree();
  const drag = useTurn(1.5);
  const body = useRef();
  const now = useRef({ y: 0.1, span: 1, turn: 0.42, up: 0.12, k: 0, g: state.gap });
  const p = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const n = now.current;
    const t = st.clock.elapsedTime % 10;
    const own = t < 4 ? (1 - Math.cos((t / 4) * Math.PI)) / 2 : (1 + Math.cos(((t - 4) / 6) * Math.PI)) / 2;
    n.k = ease(n.k, state.breath?.current ?? own, dt, 12);
    n.g = ease(n.g, state.gap, dt, 4);
    const [y, span, turn, up] = VIEW[state.part ?? "all"];
    n.y = ease(n.y, y, dt, 3);
    n.span = ease(n.span, span, dt, 3);
    n.turn = ease(n.turn, turn, dt, 3);
    n.up = ease(n.up, up, dt, 3);
    const aspect = size.width / size.height;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const d = Math.max((1.88 * n.span) / tan, (1.34 * Math.max(n.span, 0.8)) / (tan * aspect));
    camera.position.set(0, n.y + Math.sin(n.up) * d, Math.cos(n.up) * d);
    camera.lookAt(0, n.y, 0);
    camera.updateMatrixWorld();
    body.current.rotation.y = n.turn + Math.sin(st.clock.elapsedTime * 0.4) * 0.12 + drag.current;
    body.current.updateMatrixWorld();
    const m = state.marks?.current;
    if (m)
      for (const id in ENDS) {
        if (!m[id]) continue;
        p.fromArray(ENDS[id]);
        if (id === "lid") p.y -= n.k * 0.34;
        if (id === "floor") p.y -= n.k * 0.16;
        p.applyMatrix4(body.current.matrixWorld).project(camera);
        m[id]((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height);
      }
  });
  return (
    <group ref={body}>
      <Core breath={() => now.current.k} gap={() => now.current.g} part={state.part} bones />
      <Air breath={() => now.current.k} />
    </group>
  );
}

export default function CoreScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.5}>
      <directionalLight position={[-3, 4, 5]} intensity={2.4} color="#FFF0E4" />
      <directionalLight position={[4, 1, -4]} intensity={2.6} color="#FF9C7A" />
      <directionalLight position={[-4, -1, -3]} intensity={1.4} color="#8AA6FF" />
      <Model state={state} />
    </Shell>
  );
}
