// The opening of /injury-rehab: someone moving the joint that was hurt, and an
// x-ray frame that floats over it, so you look through clothes and skin at the
// bones at work.
//   state.part: "shoulder" | "back" | "hip" | "knee" | "ankle"
//   state.who: "woman" | "man"
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import model from "../../assets/goals/anatomy/bones.bin?url";
import { beLike } from "../../app/formScan.js";
import { prefersReducedMotion } from "../../lib/capabilities.js";
import { Lifter, loadPerson } from "../lifter.js";
import { makeGlowTexture } from "../materials.js";
import { Skeleton } from "./bones.js";
import { useCast } from "./cast.js";
import { cutAway, outline } from "./ghost.js";
import { painted } from "./kit.js";
import { MOVES, blend } from "./moves.js";
import { Shell, ease, useTurn } from "./shell.jsx";

const FOV = 24;
const LOOK = { at: [0, 1, 5], to: [0, 0.9, 0] };
const smooth = (t) => t * t * (3 - 2 * t);
const V = (a) => new THREE.Vector3(...a);

// what each joint does, how long a round takes, where it's sore, how far from there the frame's middle is, its size, and how the camera stands
const PARTS = {
  shoulder: { move: "armraise", round: 5.2, at: (p) => add(p.shoulders[0], [0, 0.012, 0.004]), off: [0, -0.05, -0.05], wide: 0.4, high: 0.42, turn: 1.0, pitch: 0.08, h: 1.62, y: 1.2 },
  back: { move: "bow", round: 5.4, at: (p) => along(p.hip, p.chest, 0.3, -0.045), off: [0.03, 0.02, 0], wide: 0.4, high: 0.46, turn: 0.32, pitch: 0.1, h: 1.86, y: 0.86 },
  hip: { move: "march", cycle: 3.2, at: (p) => add(p.hips[0], [0.01, 0, -0.02]), off: [0, -0.02, -0.03], wide: 0.4, high: 0.44, turn: 0.8, pitch: 0.08, h: 1.9, y: 0.88 },
  knee: { move: "easysquat", round: 5, at: (p) => add(p.knees[0], [0, -0.01, 0]), off: [-0.01, -0.01, 0], wide: 0.36, high: 0.44, turn: 0.66, pitch: 0.1, h: 1.8, y: 0.8 },
  ankle: { move: "heelraise", round: 4.4, at: (p) => add(p.ankles[0], [0, 0, 0]), off: [0.05, 0.03, -0.03], wide: 0.42, high: 0.36, turn: 0.5, pitch: 0.12, h: 1.9, y: 0.85 },
};
const add = (a, b) => a.map((v, i) => v + b[i]);
const along = (a, b, t, back) => [a[0] + (b[0] - a[0]) * t + back, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* ─── inside and outside the frame ────────────────────────────────────── */
const WINDOW = "uniform vec4 uWin; uniform float uWinR;\nfloat windowAt(){ vec2 q = abs(gl_FragCoord.xy - uWin.xy) - uWin.zw + uWinR; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uWinR; }";
const framed = (mat, win, inside) => cutAway(mat, { uniforms: win, head: WINDOW, hide: `windowAt() ${inside ? ">" : "<"} 0.0`, key: inside ? "in" : "out" });

function Patient({ person, cast, state, live, win }) {
  const { gl, camera, size } = useThree();
  const made = useMemo(() => {
    const lifter = new Lifter(person);
    lifter.mats.forEach((m, i) => {
      framed(m, win, false);
      const c = { top: state.colors.top, bottom: state.colors.bottom }[person.head.groups[i].mat];
      if (c) m.color.set(c);
    });
    const shell = outline({ uniforms: win, head: WINDOW, hide: "windowAt() > 0.0" }); // as an x-ray leaves clothes and skin
    const none = new THREE.MeshBasicMaterial({ visible: false });
    const skin = new THREE.SkinnedMesh(person.geo, person.head.groups.map((g) => (/hair|brows|eyes/.test(g.mat) ? none : shell)));
    skin.bindMode = THREE.DetachedBindMode;
    skin.bind(lifter.mesh.skeleton, new THREE.Matrix4());
    skin.frustumCulled = false;
    skin.renderOrder = 6;
    const bone = framed(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, emissive: "#8FB9E8", emissiveIntensity: 0.1 }), win, true);
    const disc = framed(new THREE.MeshPhysicalMaterial({ color: "#7FB6E6", roughness: 0.2, clearcoat: 1, emissive: "#3F7FC0", emissiveIntensity: 0.25 }), win, true);
    return { lifter, skin, bones: new Skeleton(cast, bone, disc), spare: [shell, none, bone, disc] };
  }, [person, cast, win, state.colors]);
  useEffect(
    () => () => {
      made.lifter.dispose();
      made.bones.dispose();
      made.spare.forEach((m) => m.dispose());
    },
    [made],
  );
  const still = useMemo(() => prefersReducedMotion(), []);
  const run = useRef({ part: null, t: 0, mix: 1, from: null });
  const q = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), px: new THREE.Vector2() }), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const R = run.current;
    const L = live.current;
    const part = PARTS[state.part];
    const m = MOVES[part.move];
    beLike(person.who);
    if (R.part !== state.part) {
      if (R.part && L.pose) Object.assign(R, { from: L.pose, mix: 0 });
      Object.assign(R, { part: state.part, t: 0 });
    }
    R.mix = Math.min(1, R.mix + dt / 0.9);
    if (R.mix > 0.8) R.t += dt;
    let d;
    if (part.cycle) d = still ? 0.25 : (R.t / part.cycle) % 1;
    else {
      const p = (R.t / part.round) % 1;
      d = still ? 0.6 : smooth(p < 0.42 ? p / 0.42 : p < 0.52 ? 1 : p < 0.92 ? 1 - (p - 0.52) / 0.4 : 0);
    }
    const to = m.solve(d, 0);
    L.pose = R.mix < 1 ? blend(R.from, to, smooth(R.mix)) : to;
    made.lifter.pose({ id: "easy" }, L.pose, Math.sin(st.clock.elapsedTime * 1.8) * 0.006);
    made.bones.pose(L.pose, person.who === "man" ? 1 : 0.93);
    // the frame goes after the joint, and never quite loses it
    const spot = V(part.at(L.pose));
    L.spot = L.spot ? L.spot.lerp(spot, 1 - Math.exp(-(R.mix < 1 ? 5 : 14) * dt)) : spot;
    L.wide = ease(L.wide ?? part.wide, part.wide, dt, 6);
    L.high = ease(L.high ?? part.high, part.high, dt, 6);
    // it hangs between the reader and the joint
    L.off = L.off ? L.off.lerp(q.b.fromArray(part.off), 1 - Math.exp(-5 * dt)) : V(part.off);
    const mid = q.b.copy(L.spot).add(L.off);
    const near = q.a.copy(camera.position).sub(mid).normalize();
    L.hang = (L.hang ?? new THREE.Vector3()).copy(mid).addScaledVector(near, 0.36);
    L.away = near.clone();
    const ratio = gl.getPixelRatio();
    const c = q.a.copy(L.hang).project(camera);
    const [cx, cy] = [(c.x * 0.5 + 0.5) * size.width * ratio, (c.y * 0.5 + 0.5) * size.height * ratio];
    const px = (size.height * ratio) / (2 * Math.tan((FOV * Math.PI) / 360) * camera.position.distanceTo(L.hang));
    win.uWin.value.set(cx, cy, L.wide * 0.5 * px, L.high * 0.5 * px);
    win.uWinR.value = 0.034 * px;
  });
  return (
    <>
      <primitive object={made.lifter.mesh} />
      <primitive object={made.skin} />
      <primitive object={made.bones.root} />
    </>
  );
}

/* ─── the frame ───────────────────────────────────────────────────────── */
const PLATE_F = `varying vec2 vAt; uniform float uTime; uniform vec3 uGlow; uniform vec2 uSize;
void main(){
  vec2 p = vAt * uSize;
  vec2 g = abs(fract(p / 0.03 + 0.5) - 0.5);
  float grid = 1.0 - smoothstep(0.0, 0.05, min(g.x, g.y));
  float sweep = exp(-pow((fract(uTime * 0.16) * 1.5 - 0.25 - (0.5 - vAt.y)) / 0.05, 2.0));
  float mid = 1.0 - smoothstep(0.1, 0.75, length(vAt * vec2(1.0, 0.9)) * 1.5);
  gl_FragColor = vec4(mix(vec3(0.012, 0.045, 0.115), vec3(0.05, 0.16, 0.34), mid) + uGlow * (grid * 0.05 + sweep * 0.1), 0.94);
  #include <colorspace_fragment>
}`;
/** A rounded rectangle as a flat ring, `t` across. */
function ringShape(w, h, r, t) {
  const s = (x, k) => {
    const [a, b, q] = [w / 2 + k, h / 2 + k, r + k];
    x.moveTo(-a + q, -b);
    x.lineTo(a - q, -b);
    x.absarc(a - q, -b + q, q, -Math.PI / 2, 0);
    x.lineTo(a, b - q);
    x.absarc(a - q, b - q, q, 0, Math.PI / 2);
    x.lineTo(-a + q, b);
    x.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI);
    x.lineTo(-a, -b + q);
    x.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5);
    return x;
  };
  const shape = s(new THREE.Shape(), t);
  shape.holes.push(s(new THREE.Path(), 0));
  return shape;
}
function Frame({ live, colors, win }) {
  const { camera } = useThree();
  const made = useMemo(() => {
    const [w, h] = [0.4, 0.44];
    const cut = { bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 4, curveSegments: 18 };
    const grip = painted(64, 64, (g) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 64; y += 8) {
        g.fillStyle = y % 16 ? "#5A5A5A" : "#C0C0C0";
        g.fillRect(0, y, 64, 4);
      }
    }, false);
    return {
      w, h, grip,
      rim: new THREE.ExtrudeGeometry(ringShape(w, h, 0.034, 0.0165), { depth: 0.013, ...cut }),
      lip: new THREE.ExtrudeGeometry(ringShape(w, h, 0.034, 0.0026), { depth: 0.002, bevelEnabled: false, curveSegments: 18 }),
      handle: new RoundedBoxGeometry(0.03, 0.115, 0.026, 5, 0.012),
      dot: new THREE.SphereGeometry(0.0042, 16, 12),
      tick: new THREE.BoxGeometry(0.0016, 0.007, 0.001),
      screw: new THREE.CylinderGeometry(0.0034, 0.0034, 0.0016, 18).rotateX(Math.PI / 2),
      flat: new THREE.PlaneGeometry(1, 1),
      body: new THREE.MeshPhysicalMaterial({ color: "#EAF1FA", roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }),
      dark: new THREE.MeshPhysicalMaterial({ color: "#1D2B48", roughness: 0.5, clearcoat: 0.4, bumpMap: grip, bumpScale: 1.2 }),
      steel: new THREE.MeshPhysicalMaterial({ color: "#B7C4D6", roughness: 0.25, metalness: 0.9 }),
      light: new THREE.MeshBasicMaterial({ color: colors.glow, toneMapped: false }),
      edge: new THREE.MeshBasicMaterial({ color: colors.glow, toneMapped: false, transparent: true, opacity: 0.9 }),
      plate: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...win, uTime: { value: 0 }, uGlow: { value: new THREE.Color(colors.rim) }, uSize: { value: new THREE.Vector2() } }, vertexShader: "varying vec2 vAt; void main(){ vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: PLATE_F.replace("void main(){", `${WINDOW}\nvoid main(){\n  if (windowAt() > 0.0) discard;`) }),
      sheen: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.16, blending: THREE.AdditiveBlending, map: painted(128, 128, (g, w2, h2) => {
        const s = g.createLinearGradient(0, 0, w2, h2);
        s.addColorStop(0.18, "#000"), s.addColorStop(0.3, "#CFE5FF"), s.addColorStop(0.38, "#000"), s.addColorStop(0.42, "#000"), s.addColorStop(0.46, "#8FBBEE"), s.addColorStop(0.5, "#000");
        g.fillStyle = s;
        g.fillRect(0, 0, w2, h2);
      }) }),
    };
  }, [colors, win]);
  useEffect(() => () => Object.values(made).forEach((x) => (x.map?.dispose?.(), x.dispose?.())), [made]);
  const all = useRef();
  const plate = useRef();
  const glass = useRef();
  useFrame((st) => {
    const L = live.current;
    if (!L.hang) return;
    const g = all.current;
    g.visible = plate.current.visible = true;
    g.position.copy(L.hang);
    g.quaternion.copy(camera.quaternion);
    // the ring keeps its thickness: it's stretched from its corners, not as a whole
    const [kx, ky] = [L.wide / made.w, L.high / made.h];
    g.scale.set(kx, ky, 1);
    glass.current.scale.set(made.w, made.h, 1);
    // the dark plate is behind them
    const p = plate.current;
    p.position.copy(L.spot).addScaledVector(L.away, -0.62);
    p.quaternion.copy(camera.quaternion);
    p.scale.set(L.wide * 1.5, L.high * 1.5, 1);
    made.plate.uniforms.uTime.value = st.clock.elapsedTime;
    made.plate.uniforms.uSize.value.set(L.wide * 1.5, L.high * 1.5);
    made.light.color.set(colors.glow).multiplyScalar(0.55 + 0.45 * (Math.sin(st.clock.elapsedTime * 4) > -0.2 ? 1 : 0));
  });
  const { w, h } = made;
  return (
    <>
      <mesh ref={plate} geometry={made.flat} material={made.plate} visible={false} renderOrder={-1} frustumCulled={false} />
      <group ref={all} visible={false}>
        <mesh geometry={made.rim} material={made.body} position={[0, 0, -0.008]} />
        <mesh geometry={made.lip} material={made.edge} position={[0, 0, 0.0105]} />
        {[1, -1].map((s) => (
          <mesh key={s} geometry={made.handle} material={made.dark} position={[s * (w / 2 + 0.026), 0, -0.006]} />
        ))}
        {[-1, 1].flatMap((x) => [-1, 1].map((y) => <mesh key={`${x}${y}`} geometry={made.screw} material={made.steel} position={[x * (w / 2 - 0.012), y * (h / 2 + 0.0085), 0.0095]} />))}
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} geometry={made.tick} material={made.dark} position={[(i - 5) * 0.017, -h / 2 - 0.0085, 0.0092]} scale={[1, i % 5 ? 0.6 : 1.1, 1]} />
        ))}
        <mesh geometry={made.dot} material={made.light} position={[w / 2 - 0.034, h / 2 + 0.0085, 0.0095]} />
        <mesh ref={glass} geometry={made.flat} material={made.sheen} position={[0, 0, 0.004]} renderOrder={9} />
      </group>
    </>
  );
}

/** The sore spot: a warm glow with rings going out from it, only seen through the frame. */
function Ache({ live, colors, win }) {
  const { camera } = useThree();
  const made = useMemo(() => {
    const map = makeGlowTexture();
    return {
      map,
      flat: new THREE.PlaneGeometry(1, 1),
      glow: framed(new THREE.MeshBasicMaterial({ map, color: colors.glow, transparent: true, opacity: 0.62, depthWrite: false, depthTest: false, toneMapped: false }), win, true),
      ring: new THREE.RingGeometry(0.93, 1, 64),
      line: framed(new THREE.MeshBasicMaterial({ color: colors.glow, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }), win, true),
    };
  }, [colors, win]);
  useEffect(() => () => Object.values(made).forEach((x) => x.dispose()), [made]);
  const all = useRef();
  const rings = useRef([]);
  useFrame((st) => {
    if (!live.current.spot) return;
    const t = st.clock.elapsedTime;
    all.current.position.copy(live.current.spot);
    all.current.quaternion.copy(camera.quaternion);
    all.current.children[0].scale.setScalar(0.17 + 0.025 * Math.sin(t * 2.6));
    rings.current.forEach((r, i) => {
      const p = (t * 0.42 + i / 2) % 1;
      r.scale.setScalar(0.03 + p * 0.105);
      r.material.opacity = 0.95 * (1 - p) ** 1.4;
    });
  });
  const lines = useMemo(() => [made.line, framed(new THREE.MeshBasicMaterial({ color: colors.glow, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }), win, true)], [made, colors, win]);
  return (
    <group ref={all}>
      <mesh geometry={made.flat} material={made.glow} renderOrder={7} />
      {lines.map((m, i) => (
        <mesh key={i} ref={(el) => el && (rings.current[i] = el)} geometry={made.ring} material={m} renderOrder={8} />
      ))}
    </group>
  );
}

/* ─── the floor and the camera ────────────────────────────────────────── */
function Floor({ colors }) {
  const made = useMemo(
    () => ({
      top: new THREE.LatheGeometry([[0, -0.07], [0.6, -0.07], [0.622, -0.06], [0.632, -0.036], [0.625, -0.012], [0.61, 0], [0, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 120),
      ring: new THREE.RingGeometry(0.56, 0.572, 140).rotateX(-Math.PI / 2),
      tick: new THREE.PlaneGeometry(0.004, 0.024).rotateX(-Math.PI / 2),
      mat: new THREE.MeshPhysicalMaterial({ color: colors.floor, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35 }),
      line: new THREE.MeshBasicMaterial({ color: colors.rim, transparent: true, opacity: 0.7, toneMapped: false }),
    }),
    [colors],
  );
  useEffect(() => () => Object.values(made).forEach((x) => x.dispose()), [made]);
  const ticks = useRef();
  useEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < 72; i++) ticks.current.setMatrixAt(i, m.makeRotationY((i / 72) * Math.PI * 2).multiply(new THREE.Matrix4().makeTranslation(0, 0.002, 0.53)).scale(new THREE.Vector3(1, 1, i % 6 ? 0.55 : 1.1)));
    ticks.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <>
      <mesh geometry={made.top} material={made.mat} receiveShadow />
      <mesh geometry={made.ring} material={made.line} position={[0, 0.002, 0]} />
      <instancedMesh ref={ticks} args={[made.tick, made.line, 72]} frustumCulled={false} />
    </>
  );
}

function Rig({ state }) {
  const { camera, size } = useThree();
  const drag = useTurn(0.9);
  const now = useRef(null);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const { turn, pitch, h, y } = PARTS[state.part];
    const to = { turn, pitch, h, y };
    const n = (now.current ??= { ...to });
    for (const k in to) n[k] = ease(n[k], to[k], dt, 2.6);
    const yaw = n.turn - drag.current + st.pointer.x * 0.12 + Math.sin(st.clock.elapsedTime * 0.4) * 0.06;
    const half = Math.tan((FOV * Math.PI) / 360);
    const far = Math.max(n.h / (2 * half), 0.86 / (2 * half * (size.width / size.height)));
    camera.position.set(Math.sin(yaw) * Math.cos(n.pitch) * far, n.y + Math.sin(n.pitch) * far, Math.cos(yaw) * Math.cos(n.pitch) * far);
    camera.lookAt(0, n.y, 0);
    camera.updateMatrixWorld();
  }, -1);
  return null;
}

export default function BonesScene({ state, onFallback, ...rest }) {
  const { who = "woman", colors } = state;
  const cast = useCast(model, onFallback);
  const [person, setPerson] = useState(null);
  const live = useRef({});
  const win = useMemo(() => ({ uWin: { value: new THREE.Vector4(-9, -9, 0, 0) }, uWinR: { value: 1 } }), []);
  useEffect(() => {
    let alive = true;
    loadPerson(who)
      .then((p) => alive && setPerson(p))
      .catch(() => alive && onFallback?.());
    return () => {
      alive = false;
    };
  }, [who, onFallback]);
  if (!person || !cast) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={FOV} env={0.55} shadows>
      <directionalLight position={[1.8, 4, 2.6]} intensity={2.3} color="#FFF4E8" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-1} shadow-camera-right={1} shadow-camera-top={1.6} shadow-camera-bottom={-1.3} shadow-camera-near={0.5} shadow-camera-far={9} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={4} />
      <directionalLight position={[-3, 2.4, -2.4]} intensity={2.6} color={colors.rim} />
      <Rig state={state} />
      <Floor colors={colors} />
      <Patient key={person.who} person={person} cast={cast} state={state} live={live} win={win} />
      <Ache live={live} colors={colors} win={win} />
      <Frame live={live} colors={colors} win={win} />
    </Shell>
  );
}
