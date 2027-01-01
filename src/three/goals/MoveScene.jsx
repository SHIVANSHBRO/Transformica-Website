// Every exercise on the goal pages, done by the same realistic figure as the
// app's form scan. The muscles that work light up as they shorten, a dotted
// line shows the path of the movement, and the ring round the floor fills one
// rep at a time. Choosing another exercise glides straight into it.
//   state.move: a name from moves.js       state.who: "woman" | "man"
//   state.load: 0 light … 2 heavy          state.pace: 1 is about 3 seconds a rep
//   state.set: "office" | "home" | "nap" | "gym" brings what those exercises are done with
//   state.cue: told "out" or "in" as each breath should begin
//   state.colors: { glow, work, top, bottom, floor, edge, seat, wall }
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { REP_T, beLike, clamp, depthAt, smooth } from "../../app/formScan.js";
import { prefersReducedMotion } from "../../lib/capabilities.js";
import { Dumbbells } from "../FormScene.jsx";
import { Lifter, loadPerson } from "../lifter.js";
import { makeGlowTexture } from "../materials.js";
import { MOVES, blend } from "./moves.js";
import { Shell, ease, seeded, useTurn } from "./shell.jsx";

/** Each set is fetched only by the page that uses it. */
const SETS = { office: () => import("./office.js"), home: () => import("./home.js"), nap: () => import("./nap.js"), gym: () => import("./gym.js"), rehab: () => import("./rehab.js") };
const FOV = 26;
const LOOK = { at: [0, 1, 5], to: [0, 0.8, 0] };
const REPS = 10;

/* ─── the muscles that work ───────────────────────────────────────────── */
// Each is a capsule in the figure's resting pose, measured from its own
// joints: [from joint, to joint, how far along, forward, up, outwards], twice, and a radius.
const MUSCLES = {
  quads: [["thighR", "shinR", 0.12, 0.062, 0, 0], ["thighR", "shinR", 0.8, 0.05, 0, 0], 0.078],
  hams: [["thighR", "shinR", 0.24, -0.062, 0, 0], ["thighR", "shinR", 0.84, -0.05, 0, 0], 0.07],
  glutes: [["thighR", "shinR", 0, -0.1, 0.03, -0.012], ["thighR", "shinR", 0.08, -0.1, 0, 0.006], 0.092],
  hipflex: [["thighR", "shinR", 0, 0.07, 0.03, -0.01], ["thighR", "shinR", 0.4, 0.07, 0, 0], 0.068],
  calves: [["shinR", "footR", 0.16, -0.045, 0, 0], ["shinR", "footR", 0.5, -0.04, 0, 0], 0.058],
  low: [["hips", "chest", 0.35, -0.12, 0, 0.034], ["hips", "chest", 1, -0.09, 0, 0.034], 0.056],
  core: [["hips", "chest", 0.35, 0.115, 0, 0], ["hips", "chest", 1, 0.115, 0.03, 0], 0.085],
  upper: [["armR", "armR", 0, -0.1, -0.02, -0.075], ["armR", "armR", 0, -0.115, -0.13, -0.09], 0.09],
  lats: [["armR", "armR", 0, -0.055, -0.12, -0.04], ["armR", "armR", 0, -0.04, -0.27, -0.065], 0.075],
  shoulders: [["armR", "foreR", 0.02, 0, 0.012, 0], ["armR", "foreR", 0.26, 0, 0.01, 0.01], 0.072],
  triceps: [["armR", "foreR", 0.3, -0.036, 0, 0], ["armR", "foreR", 0.86, -0.03, 0, 0], 0.046],
  biceps: [["armR", "foreR", 0.3, 0.036, 0, 0], ["armR", "foreR", 0.86, 0.03, 0, 0], 0.046],
  cuff: [["armR", "armR", 0, -0.02, 0.012, 0.004], ["armR", "armR", 0, -0.055, -0.045, -0.06], 0.074],
  chest: [["armR", "armR", 0, 0.105, -0.075, -0.05], ["armR", "armR", 0, 0.115, -0.085, -0.115], 0.07],
};
export const NAMES = Object.keys(MUSCLES);

export function musclePoints(J) {
  const at = ([a, b, t, x, y, z]) => J[a].clone().lerp(J[b], t).add(new THREE.Vector3(x, y, z));
  return NAMES.map((n) => {
    const [a, b, r] = MUSCLES[n];
    const [p, q] = [at(a), at(b)];
    return { a: new THREE.Vector4(p.x, p.y, p.z, r), b: q };
  });
}
/** Adds the glow to a material that already carries the scan's light. */
export function lightUp(mat, shared) {
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, gl) => {
    before?.call(mat, shader, gl);
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vRest;\nuniform vec4 uMA[${NAMES.length}]; uniform vec3 uMB[${NAMES.length}]; uniform float uMOn[${NAMES.length}]; uniform vec3 uGlowC;`)
      .replace(
        "#include <tonemapping_fragment>",
        `vec3 rp = vec3(vRest.xy, abs(vRest.z));
         float lit = 0.0;
         for (int i = 0; i < ${NAMES.length}; i++) {
           vec3 pa = rp - uMA[i].xyz; vec3 ba = uMB[i] - uMA[i].xyz;
           float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
           float d = length(pa - ba * h) / uMA[i].w;
           lit += uMOn[i] * exp(-d * d * 1.7);
         }
         lit = clamp(lit, 0.0, 1.0);
         float lum = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11));
         gl_FragColor.rgb = mix(gl_FragColor.rgb, uGlowC * (0.5 + lum * 0.9), lit * 0.9) + uGlowC * lit * lit * 0.22;
         #include <tonemapping_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => "tx-scan-lit";
}

/* ─── the figure ──────────────────────────────────────────────────────── */
function Figure({ person, state, live }) {
  const { work: glow, top, bottom } = state.colors;
  const { lifter, shared } = useMemo(() => {
    const l = new Lifter(person);
    const pts = musclePoints(l.J);
    const s = { uMA: { value: pts.map((p) => p.a) }, uMB: { value: pts.map((p) => p.b) }, uMOn: { value: NAMES.map(() => 0) }, uGlowC: { value: new THREE.Color() } };
    l.mats.forEach((m) => lightUp(m, s));
    return { lifter: l, shared: s };
  }, [person]);
  useEffect(() => () => lifter.dispose(), [lifter]);
  useEffect(() => {
    shared.uGlowC.value.set(glow);
    person.head.groups.forEach((g, i) => {
      if (g.mat === "top" && top) lifter.mats[i].color.set(top);
      if (g.mat === "bottom" && bottom) lifter.mats[i].color.set(bottom);
    });
  }, [shared, lifter, person, glow, top, bottom]);
  const still = useMemo(() => prefersReducedMotion(), []);
  const run = useRef({ move: null, t: 0, rep: 0, from: null, mix: 1, n: 0 });
  live.current.lifter = lifter;

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const R = run.current;
    const L = live.current;
    const m = MOVES[state.move];
    beLike(person.who);
    if (R.move !== state.move) {
      if (R.move && L.pose) Object.assign(R, { from: L.pose, mix: 0 });
      Object.assign(R, { last: R.move, move: state.move, t: 0, rep: 0 });
      L.trace = L.way = null;
      state.cue?.(null);
    }
    R.mix = Math.min(1, R.mix + dt / 0.75);
    L.mix = R.mix;
    // the count starts once they've settled into the new position
    if (R.mix > 0.9) R.t += dt * (state.pace ?? 1);
    let d;
    if (m.cycle) {
      const p = still ? 0.12 : (R.t / m.cycle) % 1;
      d = p;
      L.fill = (R.t / 24) % 1;
      L.stride = R.t * (0.5 / (0.62 * m.cycle));
    } else {
      if (R.t > REP_T) {
        R.t -= REP_T;
        R.rep = (R.rep + 1) % REPS;
      }
      d = still ? 0.72 : depthAt(R.t, null, 0);
      L.fill = (R.rep + smooth(clamp(R.t / (REP_T * 0.86)))) / REPS;
    }
    // with the breath: out on the effort, in on the way back
    if (m.breathe && !still && L.rep === R.rep && L.d !== undefined && Math.abs(d - L.d) > 0.002) {
      const way = (d > L.d ? 1 : -1) * m.breathe > 0 ? "out" : "in";
      if (way !== L.way && R.mix === 1) state.cue?.((L.way = way));
    }
    L.d = d;
    L.rep = R.rep;
    L.work = m.cycle ? 0.72 : 0.22 + 0.78 * d;
    const to = m.solve(d, R.rep);
    L.pose = R.mix < 1 ? blend(R.from, to, smooth(R.mix)) : to;
    if (R.mix < 1) L.pose.grip = to.grip;
    const hands = R.mix < 0.5 && R.hands ? R.hands : m.hands;
    if (R.mix >= 0.5) R.hands = m.hands;
    // they put the weights down on the way, unless the next move needs the same ones
    L.kit = R.mix > 0.45 || (m.dumbbells && MOVES[R.last]?.dumbbells === m.dumbbells) ? m : null;
    lifter.pose({ id: hands }, L.pose, Math.sin(st.clock.elapsedTime * 1.9) * 0.007);
    NAMES.forEach((n, i) => {
      const on = m.work.includes(n) ? (m.cycle ? 0.72 : L.work) : 0;
      shared.uMOn.value[i] = ease(shared.uMOn.value[i], on * smooth(R.mix), dt, 7);
    });
  });
  return <primitive object={lifter.mesh} />;
}

/** The dumbbells follow whichever exercise is being done, and grow a little with the load. */
function Weights({ live }) {
  const none = useMemo(() => ({ dumbbells: null }), []);
  const set = useMemo(() => ({ current: { pose: () => live.current.pose, get lift() { return live.current.kit ?? none; } } }), [live, none]);
  const body = useMemo(() => ({ get current() { return live.current.lifter; } }), [live]);
  const [there, setThere] = useState(false);
  useFrame(() => !there && live.current.pose && setThere(true));
  return there ? <Dumbbells set={set} body={body} /> : null;
}

/* ─── the path of the movement ────────────────────────────────────────── */
const PATH = {
  sitstand: (p) => add3(p.hip, 0, 0, 0.24),
  bridge: (p) => add3(p.hip, 0, 0, 0.26),
  squat: (p) => add3(p.hip, 0, 0, 0.26),
  incline: (p) => add3(p.chest, 0, 0, 0.36),
  hinge: (p) => add3(p.chest, 0, 0, 0.32),
  press: (p) => add3(p.wrists[0], 0, 0, 0.13),
  row: (p) => add3(p.wrists[0], 0, 0, 0.12),
  desk: (p) => add3(p.chest, 0, 0, 0.36),
  sitbag: (p) => add3(p.hip, 0, 0, 0.26),
  bagrow: (p) => add3(p.wrists[0], 0, 0.02, 0.13),
  wall: (p) => add3(p.wrists[0], 0.04, 0.07, 0.09),
  heelslide: (p) => add3(p.ankles[0], 0.02, 0.02, 0.13),
  homerow: (p) => add3(p.wrists[0], 0, 0.02, 0.13),
  gymrow: (p) => add3(p.wrists[0], 0, 0.02, 0.15),
  pendulum: (p) => add3(p.wrists[0], 0, -0.13, 0),
  stickraise: (p) => add3(p.wrists[0], 0, 0.02, 0.17),
  extrot: (p) => add3(p.wrists[0], 0.05, 0.12, 0),
  introt: (p) => add3(p.wrists[0], 0.05, 0.12, 0),
  pullapart: (p) => add3(p.wrists[0], 0.03, 0.12, 0),
};
const BOTH = ["press", "wall", "extrot", "pullapart"];
const kin = (move) => MOVES[move].like ?? move; // the exercise it's a version of
const add3 = (a, x, y, z) => [a[0] + x, a[1] + y, a[2] + z];
const DOTS = 15;

function Trace({ state, live, glow }) {
  const mesh = useRef();
  const geo = useMemo(() => new THREE.SphereGeometry(1, 14, 10), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), []);
  useEffect(() => () => [geo, mat].forEach((x) => x.dispose()), [geo, mat]);
  const show = useRef(0);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const [c1, c2, c] = useMemo(() => [new THREE.Color(glow), new THREE.Color("#ffffff"), new THREE.Color()], [glow]);
  useFrame((_, raw) => {
    const L = live.current;
    const path = PATH[kin(state.move)];
    if (path && L.trace?.move !== state.move && L.pose) L.trace = { move: state.move, at: Array.from({ length: DOTS }, (_, i) => path(MOVES[state.move].solve(i / (DOTS - 1)))) };
    show.current = ease(show.current, path && L.kit && L.trace ? 1 : 0, Math.min(raw, 1 / 30), 5);
    mesh.current.visible = show.current > 0.02 && !!L.trace;
    if (!mesh.current.visible) return;
    const here = (L.d ?? 0) * (DOTS - 1);
    const two = BOTH.includes(kin(state.move));
    const flip = MOVES[state.move].turns && L.rep % 2 ? -1 : 1;
    for (let k = 0; k < DOTS * 2; k++) {
      const [i, other] = [k % DOTS, k >= DOTS];
      const p = L.trace.at[i];
      const near = Math.max(0, 1 - Math.abs(here - i) / 1.1);
      const s = other && !two ? 0 : (0.0062 + near * 0.0145) * show.current;
      mesh.current.setMatrixAt(k, m4.makeScale(s, s, s).setPosition(p[0], p[1], (other ? -p[2] : p[2]) * flip));
      mesh.current.setColorAt(k, c.copy(c1).lerp(c2, near * 0.85));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geo, mat, DOTS * 2]} frustumCulled={false} renderOrder={5} />;
}

/* ─── the floor, and what stands on it ────────────────────────────────── */
export const RING_F = `varying vec3 vAt; uniform float uFill; uniform vec3 uOn; uniform vec3 uOff; uniform float uDim;
void main(){
  float a = fract(1.25 - atan(vAt.z, vAt.x) / 6.2831853);
  float on = 1.0 - smoothstep(uFill - 0.004, uFill + 0.002, a);
  float head = exp(-pow((a - uFill) / 0.022, 2.0)) * step(a, uFill + 0.01);
  vec3 c = mix(uOff, uOn, on) + vec3(1.0) * head * 0.45;
  gl_FragColor = vec4(c, mix(uDim, 1.0, on));
  #include <colorspace_fragment>
}`;

function Floor({ colors, live, state }) {
  const made = useMemo(() => {
    const glowMap = makeGlowTexture();
    return {
      glowMap,
      top: new THREE.LatheGeometry([[0, -0.09], [0.955, -0.09], [0.985, -0.075], [1, -0.045], [0.99, -0.014], [0.968, 0], [0, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 128),
      ring: new THREE.RingGeometry(0.9, 0.925, 160, 1).rotateX(-Math.PI / 2),
      floor: new THREE.MeshPhysicalMaterial({ color: colors.floor, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.5 }),
      line: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uFill: { value: 0 }, uOn: { value: new THREE.Color(colors.glow) }, uOff: { value: new THREE.Color(colors.edge) }, uDim: { value: 0.55 } }, vertexShader: "varying vec3 vAt; void main(){ vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: RING_F }),
      mat: new RoundedBoxGeometry(1, 0.022, 0.62, 4, 0.011),
      rubber: new THREE.MeshStandardMaterial({ color: colors.mat ?? colors.edge, roughness: 0.92 }),
      under: new THREE.MeshBasicMaterial({ map: glowMap, color: "#1A1440", transparent: true, opacity: 0.3, depthWrite: false }),
      plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    };
  }, [colors]);
  useEffect(() => () => Object.values(made).forEach((x) => x.dispose()), [made]);
  const all = useRef();
  const mat = useRef();
  const size = useRef(0);
  const long = useRef(0);
  const x = useRef(0);
  const z = useRef(0);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const f = MOVES[state.move];
    const want = Math.max(0.8, f.frame.w * 0.56);
    size.current = size.current ? ease(size.current, want, dt, 5) : want;
    x.current = ease(x.current, f.frame.x ?? 0, dt, 5);
    z.current = ease(z.current, f.frame.z ?? 0, dt, 5);
    all.current.position.set(x.current, 0, z.current);
    all.current.scale.set(size.current, 1, size.current);
    long.current = ease(long.current, f.mat ?? 0, dt, 6);
    mat.current.visible = long.current > 0.05;
    mat.current.scale.set(Math.max(0.01, long.current), 1, 1);
    mat.current.position.x = x.current;
    made.line.uniforms.uFill.value = live.current.fill ?? 0;
  });
  return (
    <>
      <group ref={all}>
        <mesh geometry={made.plane} material={made.under} position={[0.06, -0.092, 0.1]} scale={[2.7, 1, 2.7]} />
        <mesh geometry={made.top} material={made.floor} receiveShadow />
        <mesh geometry={made.ring} material={made.line} position={[0, 0.0025, 0]} />
      </group>
      <mesh ref={mat} geometry={made.mat} material={made.rubber} position={[0, 0.012, 0]} receiveShadow castShadow />
    </>
  );
}

const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** Chair, wall or bench: each rises out of the floor when its exercise begins. */
function Props({ state, colors }) {
  const made = useMemo(
    () => ({
      seat: box(0.44, 0.045, 0.46, 0.022), pad: box(0.4, 0.035, 0.42, 0.017), leg: new THREE.CylinderGeometry(0.017, 0.012, 1, 16), back: box(0.036, 0.28, 0.44, 0.018), post: new THREE.CylinderGeometry(0.014, 0.014, 0.42, 14),
      wall: box(0.05, 2.06, 1.5, 0.025), board: box(0.36, 0.07, 1.02, 0.034), foot: box(0.05, 1, 0.05, 0.016),
      wood: new THREE.MeshPhysicalMaterial({ color: "#C58E5C", roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.4 }),
      cloth: new THREE.MeshPhysicalMaterial({ color: colors.seat ?? colors.glow, roughness: 0.8, sheen: 0.6, sheenRoughness: 0.5 }),
      paint: new THREE.MeshPhysicalMaterial({ color: colors.wall ?? "#FFFFFF", roughness: 0.75, emissive: colors.wall ?? "#FFFFFF", emissiveIntensity: 0.22 }),
    }),
    [colors],
  );
  useEffect(() => () => Object.values(made).forEach((x) => x.dispose()), [made]);
  const refs = { chair: useRef(), wall: useRef(), bench: useRef() };
  const k = useRef({ chair: 0, wall: 0, bench: 0 });
  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 30);
    for (const id in refs) {
      k.current[id] = ease(k.current[id], MOVES[state.move].prop === id ? 1 : 0, dt, 5.5);
      const g = refs[id].current;
      g.visible = k.current[id] > 0.02;
      g.scale.y = Math.max(0.001, k.current[id]);
    }
    const m = MOVES[state.move];
    if (m.prop === "chair") {
      const [x, z] = m.chair?.() ?? [-0.375, 0];
      refs.chair.current.position.set(x, 0, z);
    }
    if (m.prop === "wall") refs.wall.current.position.z = m.frame.z ?? 0;
  });
  const Part = (p) => <mesh castShadow receiveShadow {...p} />;
  return (
    <>
      <group ref={refs.chair} position={[-0.375, 0, 0]}>
        <Part geometry={made.seat} material={made.wood} position={[0, 0.352, 0]} />
        <Part geometry={made.pad} material={made.cloth} position={[0.005, 0.387, 0]} />
        {[[0.18, 0.19], [0.18, -0.19], [-0.18, 0.19], [-0.18, -0.19]].map(([x, z]) => (
          <Part key={`${x}${z}`} geometry={made.leg} material={made.wood} position={[x * 1.06, 0.166, z * 1.06]} rotation={[z * 0.28, 0, -x * 0.28]} scale={[1, 0.335, 1]} />
        ))}
        {[0.16, -0.16].map((z) => (
          <Part key={z} geometry={made.post} material={made.wood} position={[-0.215, 0.56, z]} rotation={[0, 0, 0.13]} />
        ))}
        <Part geometry={made.back} material={made.wood} position={[-0.248, 0.73, 0]} rotation={[0, 0, 0.13]} />
      </group>
      <group ref={refs.wall} position={[-0.172, 0, 0]}>
        <Part geometry={made.wall} material={made.paint} position={[0, 1.03, 0]} />
      </group>
      <group ref={refs.bench} position={[0.9, 0, 0]}>
        <Part geometry={made.board} material={made.cloth} position={[0, 0.462, 0]} />
        {[[0.12, 0.42], [0.12, -0.42], [-0.12, 0.42], [-0.12, -0.42]].map(([x, z]) => (
          <Part key={`${x}${z}`} geometry={made.foot} material={made.wood} position={[x, 0.215, z]} scale={[1, 0.43, 1]} />
        ))}
      </group>
    </>
  );
}

/** What a set is made of: things that rise when an exercise needs them, scenery that stays, a bag and bottles that go wherever the hands take them, and gear (a band, a stick) that looks after itself. */
function Kit({ make, state, live, grow }) {
  const { colors } = state;
  const made = useMemo(() => ({ stands: {}, held: [], ...make.build(colors) }), [make, colors]);
  useEffect(() => () => [...Object.values(made.stands), ...made.held, made.scenery, made.bag, made.gear].forEach((x) => x?.dispose()), [made]);
  const run = useRef({ up: {}, bag: 0, held: 0, x: null, swing: 0, v: 0, was: null });
  const still = useMemo(() => prefersReducedMotion(), []);
  const q = useMemo(() => ({ to: new THREE.Vector3(), turn: new THREE.Quaternion(), from: new THREE.Vector3(), fromTurn: new THREE.Quaternion(), spin: new THREE.Quaternion(), axis: new THREE.Vector3(0, 0, 1), e: new THREE.Euler() }), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const R = run.current;
    const L = live.current;
    const m = MOVES[state.move];
    for (const id in made.stands) {
      R.up[id] = ease(R.up[id] ?? 0, m.prop === id ? 1 : 0, dt, 5.5);
      const g = made.stands[id].root;
      g.visible = R.up[id] > 0.02;
      g.scale.y = Math.max(0.001, R.up[id]);
    }
    if (made.scenery) {
      // out for a walk, it's left behind
      R.near = ease(R.near ?? (grow ? 0 : 1), m.by ? 1 : 0, dt, 6);
      made.scenery.root.visible = R.near > 0.02;
      made.scenery.root.scale.setScalar(Math.max(0.001, R.near));
    }
    if (made.scenery && m.by) {
      // it keeps its place in the picture, so it glides round as the view turns
      const g = made.scenery.root;
      const [side, back] = m.by;
      const [c, s] = [Math.cos(m.turn), Math.sin(m.turn)];
      q.to.set((m.frame.x ?? 0) + side * c - back * s, 0, (m.frame.z ?? 0) - side * s - back * c);
      if (R.by) g.position.lerp(q.to, 1 - Math.exp(-3.2 * dt));
      else g.position.copy(q.to);
      g.rotation.y = R.by ? ease(g.rotation.y, m.turn, dt, 3.2) : m.turn;
      R.by = true;
      if (!still) made.scenery.tick?.(st.clock.elapsedTime);
    }
    if (made.held.length) {
      R.held = ease(R.held, m.held && L.kit?.held ? 1 : 0, dt, 9);
      made.held.forEach(({ root }, i) => {
        root.visible = R.held > 0.02;
        if (!root.visible) return;
        L.lifter.grips[i].decompose(root.position, root.quaternion, root.scale);
        root.scale.setScalar(R.held * 1.16);
      });
    }
    if (L.pose && L.lifter) made.gear?.follow(L, m, dt);
    if (!made.bag) return;
    if (m.desk) {
      const x = m.desk();
      const z = -(m.aside ?? 0);
      const jump = R.x === null || R.up.desk < 0.1;
      R.x = jump ? x : ease(R.x, x, dt, 6);
      R.z = jump ? z : ease(R.z, z, dt, 6);
      made.stands.desk.root.position.set(R.x, 0, R.z);
    }
    const bag = made.bag.root;
    if (R.move !== state.move) {
      Object.assign(R, { move: state.move, keep: R.bag > 0.3 && !!m.bag });
      q.from.copy(bag.position);
      q.fromTurn.copy(bag.quaternion);
    }
    R.bag = ease(R.bag, m.bag && L.pose && (R.keep || L.mix > 0.4) ? 1 : 0, dt, 9);
    bag.visible = R.bag > 0.02;
    bag.scale.setScalar(Math.max(0.001, R.bag));
    if (!m.bag || !L.pose) return;
    if (m.bag === "chest") {
      q.e.set(0, 0, (-L.pose.lean * Math.PI) / 180);
      if (L.pose.hold) q.to.set(...L.pose.hold);
      R.was = null;
    } else {
      // it hangs from the hand, and swings a little as the hand moves
      q.to.setFromMatrixPosition(L.lifter.grips[0]);
      const speed = R.was === null ? 0 : (q.to.x - R.was) / Math.max(dt, 1e-3);
      R.was = q.to.x;
      R.v += (-34 * R.swing - 5 * R.v - speed * 9) * dt;
      R.swing = clamp(R.swing + R.v * dt, -0.3, 0.3);
      q.e.set(0, -Math.PI / 2, 0);
      q.to.x -= Math.sin(R.swing) * made.bag.grip;
      q.to.y -= Math.cos(R.swing) * made.bag.grip;
    }
    q.turn.setFromEuler(q.e);
    if (m.bag === "hand") q.turn.premultiply(q.spin.setFromAxisAngle(q.axis, -R.swing));
    const k = R.keep ? smooth(L.mix) : 1;
    bag.position.lerpVectors(q.from, q.to, k);
    bag.quaternion.slerpQuaternions(q.fromTurn, q.turn, k);
  });
  return (
    <>
      {[...Object.values(made.stands), ...made.held, made.scenery, made.bag, made.gear].filter(Boolean).map((x) => (
        <primitive key={x.root.uuid} object={x.root} />
      ))}
    </>
  );
}

/** A clipped shrub, about one unit round: leaves all over a ball. */
export function shrub() {
  const leaf = new THREE.PlaneGeometry(0.2, 0.42, 2, 4);
  const at = leaf.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y] = [at.getX(i), at.getY(i) + 0.21];
    const k = y / 0.42;
    at.setXYZ(i, x * Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.08)), y, 0.1 * k * k - Math.abs(x) * 0.5);
  }
  leaf.computeVertexNormals();
  const r = seeded(33);
  const [up, dir, q, spin] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion()];
  const c = new THREE.Color();
  const list = Array.from({ length: 210 }, (_, i) => {
    const y = 1 - (i / 209) * 1.75;
    const a = i * 2.39996;
    const w = Math.sqrt(1 - Math.min(1, y * y));
    dir.set(Math.cos(a) * w, y, Math.sin(a) * w).normalize();
    // leaves lie half along the ball, half standing off it
    const lie = dir.clone().multiplyScalar(0.55).add(new THREE.Vector3(r() - 0.5, r() * 0.7, r() - 0.5)).normalize();
    q.setFromUnitVectors(up, lie).multiply(spin.setFromAxisAngle(up, r() * 6.28));
    const g = leaf.clone().scale(0.8 + r() * 0.5, 0.8 + r() * 0.5, 1).applyQuaternion(q).translate(dir.x * 0.74, dir.y * 0.74, dir.z * 0.74);
    c.set(["#3F9A6B", "#56B383", "#2F8458", "#78C79A"][i % 4]);
    const n = g.attributes.normal;
    const col = new Float32Array(n.count * 3);
    for (let j = 0; j < n.count; j++) {
      c.toArray(col, j * 3);
      n.setXYZ(j, n.getX(j) * 0.35 + dir.x * 0.65, n.getY(j) * 0.35 + dir.y * 0.65, n.getZ(j) * 0.35 + dir.z * 0.65);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  });
  const out = mergeGeometries(list);
  [leaf, ...list].forEach((g) => g.dispose());
  return out;
}

/** For the walk: a garden path that goes by, with shrubs and a lamp or two. */
function Path({ state, live, colors }) {
  const made = useMemo(() => {
    return {
      shrub: shrub(),
      heart: new THREE.SphereGeometry(0.78, 20, 14),
      pole: new THREE.CylinderGeometry(0.012, 0.017, 1.5, 14),
      globe: new THREE.SphereGeometry(0.075, 24, 18),
      cap: new THREE.CylinderGeometry(0.03, 0.05, 0.03, 20),
      dash: new THREE.CapsuleGeometry(0.013, 0.15, 6, 10).rotateZ(Math.PI / 2).scale(1, 0.25, 1),
      green: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
      shade: new THREE.MeshStandardMaterial({ color: "#1F5B40", roughness: 0.95 }),
      dark: new THREE.MeshPhysicalMaterial({ color: "#2B2F55", roughness: 0.4, metalness: 0.4 }),
      lamp: new THREE.MeshBasicMaterial({ color: "#FFE7AE", toneMapped: false }),
      line: new THREE.MeshBasicMaterial({ color: colors.edge }),
    };
  }, [colors]);
  useEffect(() => () => Object.values(made).forEach((x) => x.dispose()), [made]);
  const items = useMemo(() => {
    const r = seeded(17);
    return [
      ...Array.from({ length: 7 }, (_, i) => ({ kind: "bush", x: i * 0.42 + r() * 0.14, z: -0.56 - r() * 0.1, s: 0.09 + r() * 0.075 })),
      { kind: "lamp", x: 0.3, z: -0.62, s: 1 },
      { kind: "lamp", x: 1.8, z: -0.62, s: 1 },
      ...Array.from({ length: 10 }, (_, i) => ({ kind: "dash", x: i * 0.3, z: i % 2 ? 0.3 : 0.3, s: 1 })),
    ];
  }, []);
  const refs = useRef([]);
  const root = useRef();
  const show = useRef(0);
  useFrame((_, raw) => {
    show.current = ease(show.current, MOVES[state.move].prop === "path" ? 1 : 0, Math.min(raw, 1 / 30), 5);
    root.current.visible = show.current > 0.02;
    if (!root.current.visible) return;
    const far = live.current.stride ?? 0;
    items.forEach((o, i) => {
      const g = refs.current[i];
      const x = ((((o.x - far) % 3) + 3) % 3) - 1.5;
      const reach = o.kind === "dash" ? 0.72 : 0.66;
      const edge = THREE.MathUtils.smoothstep(reach + 0.14 - Math.abs(x), 0, 0.2) * show.current;
      g.position.set(x, 0, o.z);
      g.scale.setScalar(Math.max(0.001, edge * o.s));
    });
  });
  return (
    <group ref={root}>
      {items.map((o, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)}>
          {o.kind === "bush" && (
            <group position={[0, 0.82, 0]} rotation={[0, i * 1.7, 0]}>
              <mesh geometry={made.shrub} material={made.green} castShadow />
              <mesh geometry={made.heart} material={made.shade} />
            </group>
          )}
          {o.kind === "dash" && <mesh geometry={made.dash} material={made.line} position={[0, 0.004, 0]} />}
          {o.kind === "lamp" && (
            <>
              <mesh geometry={made.pole} material={made.dark} position={[0, 0.75, 0]} castShadow />
              <mesh geometry={made.globe} material={made.lamp} position={[0, 1.57, 0]} />
              <mesh geometry={made.cap} material={made.dark} position={[0, 1.655, 0]} />
            </>
          )}
        </group>
      ))}
    </group>
  );
}

/* ─── the view ────────────────────────────────────────────────────────── */
function Rig({ state, live }) {
  const { camera, size } = useThree();
  const drag = useTurn(1.3);
  const now = useRef(null);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const m = MOVES[state.move];
    const to = { ...m.frame, x: m.frame.x ?? 0, z: m.frame.z ?? 0, turn: m.turn, pitch: m.pitch ?? 0.13 };
    const n = (now.current ??= { ...to });
    for (const k in to) n[k] = ease(n[k], to[k], dt, 3.2);
    const yaw = n.turn + drag.current * -1 + st.pointer.x * 0.12 + Math.sin(st.clock.elapsedTime * 0.4) * 0.05;
    const half = Math.tan((FOV * Math.PI) / 360);
    const low = n.y - n.h * 0.075; // leaves room under the floor for the name
    const far = Math.max((n.h * 1.27) / (2 * half), (n.w * 1.24) / (2 * half * (size.width / size.height)));
    camera.position.set(n.x + Math.sin(yaw) * Math.cos(n.pitch) * far, low + Math.sin(n.pitch) * far, n.z + Math.cos(yaw) * Math.cos(n.pitch) * far);
    camera.lookAt(n.x, low, n.z);
    live.current.yaw = yaw;
  });
  return null;
}

export default function MoveScene({ state, onFallback, ...rest }) {
  const { who = "woman", colors, set } = state;
  const [person, setPerson] = useState(null);
  const [make, setMake] = useState(null); // { set, build, swapped }
  const live = useRef({});
  useEffect(() => {
    let alive = true;
    Promise.all([loadPerson(who), SETS[set]?.()])
      .then(([p, kit]) => {
        if (!alive) return;
        setMake((was) => (was?.set === set ? was : kit ? { set, build: kit.build, swapped: !!was } : null));
        setPerson(p);
      })
      .catch(() => alive && onFallback?.());
    return () => {
      alive = false;
    };
  }, [who, set, onFallback]);
  if (!person) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={FOV} env={0.6} shadows>
      <directionalLight
        position={[1.6, 4.2, 3]}
        intensity={2.3}
        color="#FFF4E8"
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-1.6}
        shadow-camera-right={1.6}
        shadow-camera-top={2.4}
        shadow-camera-bottom={-1.2}
        shadow-camera-near={0.5}
        shadow-camera-far={9}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-radius={4}
      />
      <directionalLight position={[-3, 2.4, -2.4]} intensity={2.1} color={colors.rim ?? colors.glow} />
      <Floor colors={colors} live={live} state={state} />
      <Props state={state} colors={colors} />
      <Path state={state} live={live} colors={colors} />
      <Figure key={person.who} person={person} state={state} live={live} />
      {make && <Kit key={make.set} make={make} grow={make.swapped} state={state} live={live} />}
      <Weights live={live} />
      <Trace state={state} live={live} glow={colors.glow} />
      <Rig state={state} live={live} />
    </Shell>
  );
}
