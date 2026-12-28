// The opening of /glp-1: a man in frosted glass with his muscles inside, and
// the parts of him a smaller appetite touches. Choosing what worries you moves
// the view there and shows what's going on.
//   state.spot: "muscle" | "stomach" | "appetite" | "hair" | "regain", or "all" to begin with
//   state.pins: refs to the ends of the leader lines, moved to follow the body
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { arms, beLike, standingLegs, trunk } from "../../app/formScan.js";
import { GlassFigure, useFigure } from "./glass.jsx";
import { BEND, LARGE, PIPE, hose, inside, largeWidth, membrane, smallGeometry, stomachGeometry } from "./gut.js";
import { fibreGeometry, musclesOf } from "./muscles.js";
import { brainGeometry, tapeGeometry, tapeTexture } from "./organs.js";
import { Shell, ease, seeded, useModels, useTurn } from "./shell.jsx";

// where the camera looks for each choice (metres, he faces the camera) and how much it takes in
const VIEWS = {
  all: { y: 1.06, span: 1.62, turn: -0.3 },
  muscle: { y: 1.02, span: 1.36, turn: 0.34 },
  stomach: { y: 1.14, span: 0.8, turn: -0.16 },
  appetite: { y: 1.5, span: 0.86, turn: 0.46 },
  hair: { y: 1.58, span: 0.72, turn: -0.44 },
  regain: { y: 1.06, span: 0.86, turn: -0.34 },
};
// the clear part of the glass: where, and how wide
const WINDOWS = {
  muscle: [0.05, 1.0, 0, 0.8],
  stomach: [0.09, 1.1, 0, 0.2],
  appetite: [0.05, 1.68, 0, 0.14],
  regain: [0.09, 1.04, 0, 0.16],
};
const LOOK = { at: [0, 1.05, 5], to: [0, 1.05, 0] };
const FOV = 24;

const LOOKS = {
  skin: { deep: "#0E5C70", rim: "#A9F3FF", base: 0.1 },
  top: { deep: "#123A66", rim: "#7FD6F5", base: 0.12 },
  bottom: { deep: "#0C2A4C", rim: "#6CB4EA", base: 0.2 },
  shoes: { deep: "#123A66", rim: "#7FD6F5", base: 0.6 },
  hair: { deep: "#0B2A3C", rim: "#5FB9D0", base: 0.72 },
  brows: { deep: "#0B2A3C", rim: "#0B2A3C", base: 0 },
  eyes: { deep: "#DFF9FF", rim: "#DFF9FF", base: 0.3 },
  shine: 0.8,
};

function standing() {
  beLike("man");
  const legs = standingLegs(2, 3, 0.135);
  const t = trunk(legs.hip, 0, 1);
  const sh = t.shoulders[0];
  return { ...legs, ...t, ...arms(t, (s) => [sh[0] + 0.09, sh[1] - 0.505, s * 0.335], (s) => [-0.75, -0.3, s * 0.8]) };
}

/* ─── what's inside ───────────────────────────────────────────────────── */
const GUT = 0.118; // how big the digestive system is in him
const GUT_AT = [0.045, 1.178, 0];
const MODELS = { brain: () => brainGeometry(26), bowel: smallGeometry, fibre: fibreGeometry };
const FOODS = [
  ["roti", "#E6B87A", 0.034], ["egg", "#FFF6E6", 0.02], ["paneer", "#FFFBEF", 0.022], ["pea", "#7CC768", 0.013], ["roti", "#D9A562", 0.03], ["tomato", "#F2604A", 0.019],
  ["paneer", "#FFF6E2", 0.019], ["egg", "#FFF6E6", 0.018], ["pea", "#8CD376", 0.012], ["tomato", "#F4745A", 0.016],
];

function Inside({ spot, models, pose }) {
  const muscles = useMemo(() => musclesOf(pose), [pose]);
  // the abdomen's own muscles: four rows of two
  const packs = useMemo(() => {
    const [cx, top] = [pose.chest[0], pose.chest[1] - 0.168];
    return [0, 1, 2, 3].flatMap((r) => [1, -1].map((s) => ({ at: [cx + 0.1 - r * 0.003, top - r * 0.0665 - (r === 3 ? 0.012 : 0), s * 0.0325], size: [0.038, r === 3 ? 0.088 : 0.063, 0.061 - r * 0.0035] })));
  }, [pose]);
  const geo = useMemo(
    () => ({
      ...models,
      stomach: stomachGeometry(64, 44),
      pipe: hose(PIPE, 40, 16, () => 0.085),
      bend: hose(BEND, 60, 16, () => 0.098),
      large: hose(LARGE, 200, 18, largeWidth),
      ball: new THREE.SphereGeometry(1, 20, 14),
      pack: new RoundedBoxGeometry(1, 1, 1, 7, 0.44),
      strand: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.5, 0], [0.12, 0.2, 0.05], [-0.05, -0.15, 0.02], [0.08, -0.5, -0.04]].map((v) => new THREE.Vector3(...v))), 14, 0.016, 5),
      tape: tapeGeometry(0.03),
      roti: new THREE.CylinderGeometry(1, 1, 0.12, 40),
      egg: new THREE.SphereGeometry(1, 24, 18).scale(0.84, 1.1, 0.84),
      paneer: new RoundedBoxGeometry(1.5, 1.5, 1.5, 3, 0.2),
      pea: new THREE.SphereGeometry(1, 20, 14),
      tomato: new THREE.SphereGeometry(1, 24, 16).scale(1.08, 0.86, 1.08),
    }),
    [models],
  );
  const tape = useMemo(() => tapeTexture(), []);
  const mats = useMemo(() => {
    const flesh = (more) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.28, ...more });
    return {
      muscle: flesh({ emissive: "#5A0A12", emissiveIntensity: 0.35 }),
      pack: new THREE.MeshPhysicalMaterial({ color: "#D93C46", roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.28, emissive: "#5A0A12", emissiveIntensity: 0.35 }),
      brain: flesh({ emissive: "#FF5E8A", emissiveIntensity: 0.05 }),
      bowel: flesh({ emissive: "#FF7A5C", emissiveIntensity: 0.06 }),
      stomach: membrane({ rim: "#FFB59C", deep: "#D2505A", base: 0.4, folds: 1.5, within: true }),
      large: new THREE.MeshPhysicalMaterial({ color: "#E08A7E", roughness: 0.42, clearcoat: 0.6 }),
      meal: new THREE.MeshPhysicalMaterial({ color: "#FFD58A", roughness: 0.4, clearcoat: 0.6, emissive: "#D07A1C", emissiveIntensity: 0.3 }),
      fat: new THREE.MeshPhysicalMaterial({ color: "#FFC45C", roughness: 0.2, clearcoat: 1, emissive: "#C46A00", emissiveIntensity: 0.42 }),
      strand: new THREE.MeshBasicMaterial({ color: "#BFF4FF", transparent: true, opacity: 0, depthWrite: false }),
      tape: new THREE.MeshStandardMaterial({ map: tape, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0 }),
      food: Object.fromEntries(FOODS.map(([, c]) => [c, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, clearcoat: 0.35 })])),
    };
  }, [tape]);
  useEffect(
    () => () => {
      tape.dispose();
      Object.values(geo).forEach((g) => g.dispose());
      [...Object.values(mats).filter((m) => m.dispose), ...Object.values(mats.food)].forEach((m) => m.dispose());
    },
    [geo, mats, tape],
  );
  const refs = useRef({});
  const keep = (k) => (el) => (refs.current[k] = el);
  const on = useRef({ muscle: 0, stomach: 0, appetite: 0, hair: 0, regain: 0 });
  const scatter = useMemo(() => {
    const r = seeded(77);
    return {
      belt: Array.from({ length: 118 }, () => {
        const a = r() * 6.28;
        const h = r();
        const k = 0.84 + r() * 0.14;
        return { x: pose.hip[0] + 0.012 + Math.cos(a) * 0.112 * k, y: pose.hip[1] + 0.06 + h * 0.15, z: Math.sin(a) * 0.156 * k, s: 0.012 + r() * 0.01, at: r() };
      }),
      meal: Array.from({ length: 24 }, () => ({ t: 0.42 + r() * 0.5, a: r() * 6.28, k: r() * 0.72, s: 0.05 + r() * 0.035 })),
      hair: Array.from({ length: 30 }, () => ({ a: r() * 6.28, far: 0.09 + r() * 0.1, at: r(), v: 0.075 + r() * 0.05, s: 0.07 + r() * 0.05, spin: r() * 6 })),
    };
  }, [pose]);
  const made = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() }), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const g = on.current;
    const R = refs.current;
    const { m, q, e, p, s, c } = made;
    for (const k in g) g[k] = ease(g[k], spot === k ? 1 : 0, dt, 4.5);
    const beat = 0.5 + 0.5 * Math.sin(t * 2.6);

    // muscle: it wastes a little, then training brings it back
    const cycle = (t * 0.17) % 1;
    const waste = g.muscle * THREE.MathUtils.smoothstep(cycle, 0.08, 0.46) * (1 - THREE.MathUtils.smoothstep(cycle, 0.52, 0.74));
    const flash = g.muscle * Math.exp(-(((cycle - 0.68) / 0.13) ** 2));
    const dim = 1 - 0.55 * Math.max(g.stomach, g.appetite, g.hair, g.regain * 0.8);
    muscles.forEach((u, i) => {
      const k = 1 - 0.36 * waste + 0.05 * flash + 0.012 * Math.sin(t * 1.7 + i);
      R.muscle.setMatrixAt(i, m.compose(u.at, u.turn, s.set(u.size.x, u.size.y * k, u.size.z * k)));
      R.muscle.setColorAt(i, c.setScalar(dim * (1 + g.muscle * 0.25 - waste * 0.5 + flash * 1.1)));
    });
    R.muscle.instanceMatrix.needsUpdate = true;
    R.muscle.instanceColor.needsUpdate = true;
    q.identity();
    const open = 1 - 0.999 * Math.max(g.stomach, g.regain); // they step aside for what's behind them
    packs.forEach((u, i) => {
      const k = (1 - 0.3 * waste + 0.04 * flash) * open;
      R.pack.setMatrixAt(i, m.compose(p.set(...u.at), q, s.set(u.size[0] * k, u.size[1] * k, u.size[2] * k)));
      R.pack.setColorAt(i, c.setScalar(dim * (1 + g.muscle * 0.25 - waste * 0.5 + flash * 1.1)));
    });
    R.pack.instanceMatrix.needsUpdate = true;
    R.pack.instanceColor.needsUpdate = true;

    // stomach: it rolls, and what's in it stays put
    const u = mats.stomach.uniforms;
    u.uTime.value = t;
    u.uWave.value = 0.02 + g.stomach * 0.03;
    u.uGlow.value = g.stomach * (0.5 + 0.5 * beat);
    R.gut.rotation.x = g.stomach * Math.sin(t * 1.9) * 0.08;
    R.gut.scale.setScalar(GUT * (1 + g.stomach * 0.1));
    mats.bowel.emissiveIntensity = 0.05 + g.stomach * 0.12;
    scatter.meal.forEach((d, i) => {
      inside(p, d.t + Math.sin(t * 0.6 + i) * 0.03, d.a + Math.sin(t * 0.5 + i * 2) * 0.6, d.k);
      R.meal.setMatrixAt(i, m.compose(p, q, s.setScalar(d.s * (0.6 + 0.55 * g.stomach))));
    });
    R.meal.instanceMatrix.needsUpdate = true;

    // appetite: the food comes close, and is waved away
    mats.brain.emissiveIntensity = 0.04 + g.appetite * (0.22 + 0.22 * beat);
    R.table.visible = g.appetite > 0.02;
    R.table.children.forEach((f, i) => {
      const a = (i / FOODS.length) * 6.28 + t * 0.32;
      const near = 0.5 + 0.5 * Math.sin(t * 0.85 + i * 1.9);
      const far = 0.21 + near * 0.12;
      f.position.set(0.04 + Math.cos(a) * far, 1.66 + Math.sin(i * 2.4 + t * 0.5) * 0.09, Math.sin(a) * far);
      f.rotation.set(t * 0.5 + i, i * 2 + t * 0.4, i);
      f.scale.setScalar(FOODS[i][2] * g.appetite * (1.12 - near * 0.4));
    });

    // hair: single strands, let go one after another
    mats.strand.opacity = g.hair * 0.95;
    R.strand.visible = g.hair > 0.02;
    scatter.hair.forEach((d, i) => {
      const k = (d.at + t * d.v) % 1;
      const a = d.a + Math.sin(t * 0.6 + i) * 0.25;
      p.set(0.02 + Math.cos(a) * (d.far + k * 0.09), 1.8 - k * 0.52, Math.sin(a) * (d.far + k * 0.09));
      q.setFromEuler(e.set(Math.sin(t * 1.1 + i) * 0.9, d.spin + t * 0.7, Math.cos(t * 0.9 + i) * 0.8 + 0.5));
      R.strand.setMatrixAt(i, m.compose(p, q, s.setScalar(d.s * Math.min(1, k * 8) * (1 - THREE.MathUtils.smoothstep(k, 0.75, 1)))));
    });
    R.strand.instanceMatrix.needsUpdate = true;
    q.identity();

    // the weight coming back: a belt that fills month by month, under a tape
    const back = 0.12 + 0.88 * THREE.MathUtils.smoothstep((t * 0.13) % 1, 0.05, 0.72);
    mats.tape.opacity = g.regain;
    R.tape.visible = R.fat.visible = g.regain > 0.02;
    const pull = 0.95 + 0.07 * back;
    R.tape.scale.set(0.146 * pull, 1, 0.192 * pull);
    tape.offset.x = -back * 0.02;
    scatter.belt.forEach((b, i) => {
      const k = THREE.MathUtils.clamp((back - b.at) * 6, 0, 1);
      R.fat.setMatrixAt(i, m.compose(p.set(b.x, b.y, b.z), q, s.setScalar(b.s * g.regain * k * (1 + 0.05 * Math.sin(t * 1.6 + i)))));
    });
    R.fat.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={keep("muscle")} args={[geo.fibre, mats.muscle, muscles.length]} frustumCulled={false} />
      <instancedMesh ref={keep("pack")} args={[geo.pack, mats.pack, packs.length]} frustumCulled={false} />
      <mesh geometry={geo.brain} material={mats.brain} position={[pose.head[0] + 0.014, pose.head[1] + 0.034, 0]} scale={0.061} />
      <group ref={keep("gut")} position={GUT_AT} rotation={[0, Math.PI / 2, 0]} scale={GUT}>
        <mesh geometry={geo.bowel} material={mats.bowel} />
        <mesh geometry={geo.large} material={mats.large} />
        <mesh geometry={geo.pipe} material={mats.large} />
        <mesh geometry={geo.bend} material={mats.large} />
        <instancedMesh ref={keep("meal")} args={[geo.ball, mats.meal, scatter.meal.length]} frustumCulled={false} />
        <mesh geometry={geo.stomach} material={mats.stomach} renderOrder={2} />
      </group>
      <group ref={keep("table")}>
        {FOODS.map(([kind, color], i) => (
          <mesh key={i} geometry={geo[kind]} material={mats.food[color]} renderOrder={6} />
        ))}
      </group>
      <instancedMesh ref={keep("strand")} args={[geo.strand, mats.strand, scatter.hair.length]} frustumCulled={false} renderOrder={6} />
      <mesh ref={keep("tape")} geometry={geo.tape} material={mats.tape} position={[pose.hip[0] + 0.014, pose.hip[1] + 0.13, 0]} rotation={[0, 0, -0.04]} renderOrder={6} />
      <instancedMesh ref={keep("fat")} args={[geo.ball, mats.fat, scatter.belt.length]} frustumCulled={false} />
    </group>
  );
}

function Figure({ shape, spot, pose }) {
  const win = useRef(new THREE.Vector4(...WINDOWS.muscle));
  const g = useRef({ stomach: 0, regain: 0, hair: 0 });
  const drive = (u, dt, t) => {
    for (const k in g.current) g.current[k] = ease(g.current[k], spot === k ? 1 : 0, dt, 5);
    const to = WINDOWS[spot];
    for (const [i, k] of ["x", "y", "z", "w"].entries()) win.current[k] = ease(win.current[k], to?.[i] ?? win.current[k], dt, 4);
    u.uWindow.value.copy(win.current);
    u.uOpen.value = ease(u.uOpen.value, to ? 1 : 0, dt, 4);
    const beat = 0.8 + 0.2 * Math.sin(t * 2.6);
    const { stomach, regain, hair } = g.current;
    if (hair > Math.max(stomach, regain)) {
      u.uSpot.value[0].set(0.02, 1.79, 0, 0.12);
      u.uGlow.value[0].set("#6FE3F5").multiplyScalar(hair * beat * 0.7);
    } else {
      u.uSpot.value[0].set(0.09, stomach > regain ? 1.15 : 1.05, 0, 0.17);
      u.uGlow.value[0].set("#FFA63D").multiplyScalar(Math.max(stomach * 0.35, regain * 0.7) * beat);
    }
  };
  return <GlassFigure shape={shape} looks={LOOKS} pose={pose} hands="easy" drive={drive} />;
}

/** Moves the view to the chosen part, and keeps the leader lines on him. */
function Rig({ spot, body, pins, ends }) {
  const { camera, size } = useThree();
  const now = useRef({ ...VIEWS[spot] });
  const drag = useTurn(1.3);
  const p = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const n = now.current;
    const to = VIEWS[spot];
    n.y = ease(n.y, to.y, dt, 2.6);
    n.span = ease(n.span, to.span, dt, 2.2);
    n.turn = ease(n.turn, to.turn, dt, 2);
    // `span` is how many metres of him fill the height; narrow boxes keep some room at the sides
    const tall = Math.max(n.span, 0.86 / (size.width / size.height));
    const back = tall / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, n.y + 0.05, back);
    camera.lookAt(0, n.y, 0);
    camera.updateMatrixWorld();
    body.current.rotation.y = n.turn + Math.sin(st.clock.elapsedTime * 0.45) * 0.1 + st.pointer.x * 0.12 + drag.current;
    body.current.updateMatrixWorld();
    for (const id in ends) {
      const el = pins?.current?.[id];
      if (!el) continue;
      p.copy(ends[id]).applyMatrix4(body.current.children[0].matrixWorld).project(camera);
      el((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height);
    }
  });
  return null;
}

export default function LeanScene({ state, onReady, onFallback, ...rest }) {
  const shape = useFigure("man", onFallback);
  const models = useModels(MODELS);
  const body = useRef();
  const pose = useMemo(standing, []);
  // where each leader line ends on him (x forward, y up, z to his right)
  const ends = useMemo(() => {
    const [e, k] = [pose.elbows[0], pose.head];
    return {
      hair: new THREE.Vector3(k[0] - 0.01, k[1] + 0.135, 0.02),
      muscle: new THREE.Vector3(e[0] + 0.02, e[1] + 0.12, e[2] - 0.02),
      stomach: new THREE.Vector3(0.12, GUT_AT[1] - 0.01, -0.03),
      appetite: new THREE.Vector3(k[0] + 0.08, k[1] + 0.04, -0.03),
      regain: new THREE.Vector3(0.1, pose.hip[1] + 0.12, -0.09),
    };
  }, [pose]);
  if (!shape || !models) return null;
  return (
    <Shell {...rest} onReady={onReady} onFallback={onFallback} look={LOOK} fov={FOV} env={0.6}>
      <directionalLight position={[-2, 3, 4]} intensity={2.3} />
      <directionalLight position={[3, 1, -2]} intensity={2} color="#7FE0FF" />
      <group ref={body}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <Inside spot={state.spot} models={models} pose={pose} />
          <Figure shape={shape} spot={state.spot} pose={pose} />
        </group>
      </group>
      <Rig spot={state.spot} body={body} pins={state.pins} ends={ends} />
    </Shell>
  );
}
