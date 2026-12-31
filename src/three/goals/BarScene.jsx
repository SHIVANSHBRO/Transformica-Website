// "Add a little" on /building-muscle: someone on a bench pressing a barbell for
// a set at a time. When the reps have gone up, plates go on.
//   state.kg: the bar and everything on it
//   state.reps: how many reps make a set; state.count(n) hears each one
//   state.who: "man" | "woman"
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { beLike } from "../../app/formScan.js";
import { prefersReducedMotion } from "../../lib/capabilities.js";
import { Lifter, loadPerson } from "../lifter.js";
import { NAMES, lightUp, musclePoints } from "./MoveScene.jsx";
import { SLEEVE, buildBar, buildBench, buildClip, buildPlate } from "./iron.js";
import { BENCH, MOVES } from "./moves.js";
import { Shell, ease, seeded, spring, useTurn } from "./shell.jsx";

const FOV = 24;
const LOOK = { at: [3, 1.5, 3], to: [0, 0.6, 0] };
const BAR = 20;
const smooth = (t) => t * t * (3 - 2 * t);
const WORKS = { chest: 1, triceps: 0.8, shoulders: 0.6 };
const KINDS = [20, 15, 10, 5, 2.5, 1.25];

/** What goes on each end for a total, biggest first. */
export function platesFor(kg) {
  let left = (kg - BAR) / 2;
  const out = [];
  for (const k of KINDS)
    while (left >= k - 1e-6 && out.length < 6) {
      out.push(k);
      left -= k;
    }
  return out;
}

function Lift({ person, state, live }) {
  const { lifter, lit } = useMemo(() => {
    const l = new Lifter(person);
    const pts = musclePoints(l.J);
    const s = { uMA: { value: pts.map((p) => p.a) }, uMB: { value: pts.map((p) => p.b) }, uMOn: { value: NAMES.map(() => 0) }, uGlowC: { value: new THREE.Color(state.colors.work) } };
    l.mats.forEach((m) => lightUp(m, s));
    person.head.groups.forEach((g, i) => {
      if (g.mat === "top") l.mats[i].color.set(state.colors.top);
      if (g.mat === "bottom") l.mats[i].color.set(state.colors.bottom);
    });
    return { lifter: l, lit: s };
  }, [person, state.colors]);
  useEffect(() => () => lifter.dispose(), [lifter]);
  const still = useMemo(() => prefersReducedMotion(), []);
  const run = useRef({ t: 0, rep: 0, rest: 0.6, d: 0 });
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const R = run.current;
    beLike(person.who);
    if (still) R.d = 0.55;
    else if (R.rest > 0) {
      R.rest -= dt;
      R.d = ease(R.d, 0, dt, 8);
      if (R.rest <= 0) Object.assign(R, { t: 0, rep: 0 }), state.count?.(0);
    } else {
      // the last reps of a set are slower
      const near = THREE.MathUtils.clamp(1 - (state.reps - R.rep) / 4, 0, 1);
      R.t += dt / (1.75 + 0.75 * near);
      const p = R.t;
      R.d = smooth(p < 0.4 ? p / 0.4 : p < 0.46 ? 1 : p < 0.94 ? 1 - (p - 0.46) / 0.48 : 0);
      if (R.t >= 1) {
        R.t = 0;
        R.rep++;
        state.count?.(R.rep);
        if (R.rep >= state.reps) R.rest = 2.4;
      }
    }
    const pose = MOVES.barbench.solve(R.d);
    lifter.pose({ id: "bar" }, pose, Math.sin(st.clock.elapsedTime * 1.7) * 0.007);
    live.current.grips = lifter.grips;
    live.current.reach = lifter.J.handR.distanceTo(lifter.J.fingR) - 0.082 - 0.017; // from the middle of the palm up to the fingers
    NAMES.forEach((n, i) => (lit.uMOn.value[i] = ease(lit.uMOn.value[i], (WORKS[n] ?? 0) * (R.rest > 0 ? 0.25 : 0.35 + 0.65 * R.d), dt, 6)));
  });
  return <primitive object={lifter.mesh} />;
}

function Bar({ state, live }) {
  const made = useMemo(() => {
    const root = new THREE.Group();
    const bar = buildBar();
    root.add(bar.root);
    const clips = [1, -1].map((s) => {
      const c = buildClip(state.colors.glow);
      root.add(c.root);
      return { ...c, s };
    });
    // two of each kind for each end is more than a set here needs
    const plates = [1, -1].flatMap((s) =>
      KINDS.flatMap((kg) =>
        [0, 1].map((n) => {
          const p = buildPlate(kg);
          root.add(p.root);
          return { ...p, s, kg, n, x: 0, v: 0 };
        }),
      ),
    );
    return { root, plates, clips, dispose: () => [bar, ...plates, ...clips].forEach((x) => x.dispose()) };
  }, [state.colors.glow]);
  useEffect(() => () => made.dispose(), [made]);
  const first = useRef(true);
  const [a, b] = useMemo(() => [new THREE.Vector3(), new THREE.Vector3()], []);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 40);
    const G = live.current.grips;
    if (G) {
      a.setFromMatrixPosition(G[0]);
      b.setFromMatrixPosition(G[1]);
      made.root.position.addVectors(a, b).multiplyScalar(0.5);
      a.setFromMatrixColumn(G[0], 1);
      made.root.position.x += a.x * live.current.reach - 0.002;
      made.root.position.y += a.y * live.current.reach;
    }
    const on = platesFor(state.kg);
    const out = { 1: SLEEVE + 0.018, [-1]: SLEEVE + 0.018 };
    for (const p of made.plates) {
      const want = on.filter((k) => k === p.kg).length > p.n ? 1 : 0;
      if (first.current) p.x = want;
      else spring(p, want, dt, 80, 13);
      const k = THREE.MathUtils.clamp(p.x, 0, 1.06);
      p.root.visible = k > 0.02;
      const thick = p.root.userData.thick;
      p.root.position.z = p.s * (out[p.s] + thick / 2 + (1 - Math.min(1, k)) * 0.34);
      p.root.scale.setScalar(Math.min(1, 0.35 + k * 0.65));
      p.root.rotation.z = (1 - k) * 1.4;
      out[p.s] += Math.min(1, k) * (thick + 0.0008);
    }
    for (const c of made.clips) c.root.position.z = c.s * (out[c.s] + 0.014);
    first.current = false;
  });
  return <primitive object={made.root} />;
}

function Room({ colors }) {
  const made = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d");
    const r = seeded(8);
    g.fillStyle = colors.floor;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = i % 11 ? ["#FFFFFF", "#000000"][i % 2] : colors.glow;
      g.globalAlpha = i % 11 ? 0.05 : 0.3;
      g.fillRect(r() * 512, r() * 512, 1 + r() * 2.4, 1 + r() * 2.4);
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 3);
    return {
      bench: buildBench({ frame: colors.frame, pad: colors.pad, glow: colors.glow }, BENCH, { posts: true }),
      map,
      top: new THREE.LatheGeometry([[0, -0.08], [1.12, -0.08], [1.155, -0.068], [1.165, -0.04], [1.158, -0.012], [1.14, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 140),
      ring: new THREE.RingGeometry(1.06, 1.075, 180).rotateX(-Math.PI / 2),
      floor: new THREE.MeshPhysicalMaterial({ map, roughness: 0.75, clearcoat: 0.2, clearcoatRoughness: 0.6 }),
      line: new THREE.MeshBasicMaterial({ color: colors.glow, toneMapped: false }),
    };
  }, [colors]);
  useEffect(() => () => Object.values(made).forEach((x) => x.dispose()), [made]);
  return (
    <group position={[-0.08, 0, 0]}>
      <mesh geometry={made.top} material={made.floor} receiveShadow />
      <mesh geometry={made.ring} material={made.line} position={[0, 0.002, 0]} />
      <primitive object={made.bench.root} position={[0.08, 0, 0]} />
    </group>
  );
}

function Rig() {
  const { camera, size } = useThree();
  const drag = useTurn(1);
  useFrame((st) => {
    const yaw = 0.86 - drag.current + st.pointer.x * 0.12 + Math.sin(st.clock.elapsedTime * 0.35) * 0.07;
    const pitch = 0.24;
    const half = Math.tan((FOV * Math.PI) / 360);
    const tall = Math.max(1.96, 2.2 / (size.width / size.height));
    const far = tall / (2 * half);
    const y = 0.62 + tall * 0.075; // room over the bar for the counter
    camera.position.set(-0.08 + Math.sin(yaw) * Math.cos(pitch) * far, y + Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far);
    camera.lookAt(-0.08, y, 0);
    camera.updateMatrixWorld();
  }, -1);
  return null;
}

export default function BarScene({ state, onFallback, ...rest }) {
  const { who = "man", colors } = state;
  const [person, setPerson] = useState(null);
  const live = useRef({});
  useEffect(() => {
    let alive = true;
    loadPerson(who)
      .then((p) => alive && setPerson(p))
      .catch(() => alive && onFallback?.());
    return () => {
      alive = false;
    };
  }, [who, onFallback]);
  if (!person) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={FOV} env={0.55} shadows>
      <directionalLight position={[2.2, 4, 2.4]} intensity={2.5} color="#FFF3E6" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-1.4} shadow-camera-right={1.4} shadow-camera-top={1.5} shadow-camera-bottom={-1.5} shadow-camera-near={0.5} shadow-camera-far={9} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={4} />
      <directionalLight position={[-3, 2, -2.6]} intensity={2} color={colors.rim} />
      <Rig />
      <Room colors={colors} />
      <Lift key={person.who} person={person} state={state} live={live} />
      <Bar state={state} live={live} />
    </Shell>
  );
}
