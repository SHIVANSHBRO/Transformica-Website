// "When food feels wrong" on /glp-1: a stomach and bowel you can see into, with
// a meal inside. Each thing people complain of shows what's behind it, and each
// change calms it.
//   state.mode: "sick" | "full" | "acid" | "stuck" | "none"
//   state.calm: 0 as bad as it gets … 1 settled
//   state.marks: functions, by label, given where that label belongs
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BEND, LARGE, PIPE, SMALL, broth, hose, inside, largeWidth, membrane, smallGeometry, stomachGeometry } from "./gut.js";
import { Shell, ease, seeded, useModels, useTurn } from "./shell.jsx";

const FOV = 26;
const LOOK = { at: [0, 0, 9], to: [0, 0, 0] };
const mix = THREE.MathUtils.lerp;
const smooth = THREE.MathUtils.smoothstep;
const WARM = new THREE.Color("#FFB08A");
const HOT = new THREE.Color("#FFA22E");
const COOL = new THREE.Color("#7FE9F2");

// where the view goes: the middle of it, and how tall a part it takes in
const VIEWS = { stomach: { y: 0.18, tall: 2.75 }, bowel: { y: -1.35, tall: 3.1 }, pipe: { y: 0.5, tall: 3.0 } };
// how each complaint starts, and how it ends up: how full, how much it rolls, how much gas, how fast food leaves, how fast the bowel moves
const MODES = {
  sick: { view: "stomach", from: { fill: 0.96, roll: 1, gas: 0.35, out: 0.1, move: 0.5 }, to: { fill: 0.5, roll: 0.05, gas: 0, out: 0.6, move: 0.8 } },
  full: { view: "stomach", from: { fill: 1, roll: 0.25, gas: 0.1, out: 0.05, move: 0.5 }, to: { fill: 0.42, roll: 0.05, gas: 0, out: 0.7, move: 0.8 } },
  acid: { view: "pipe", from: { fill: 0.86, roll: 0.4, gas: 1, out: 0.15, move: 0.5 }, to: { fill: 0.5, roll: 0.05, gas: 0.04, out: 0.6, move: 0.8 } },
  stuck: { view: "bowel", from: { fill: 0.45, roll: 0.05, gas: 0, out: 0.2, move: 0.03 }, to: { fill: 0.45, roll: 0.05, gas: 0, out: 0.6, move: 1 } },
  none: { view: "stomach", from: { fill: 0.1, roll: 0.05, gas: 0, out: 0.1, move: 0.3 }, to: { fill: 0.55, roll: 0.05, gas: 0, out: 0.6, move: 0.9 } },
};
const TOP = [-0.78, 0.98]; // the lowest and highest the level can stand

// what's been eaten: [shape, colour, how big, how many]
const MEAL = [
  ["roti", "#D9A25C", 0.078, 13],
  ["cube", "#FFF7E4", 0.062, 11],
  ["grain", "#FFFDF4", 0.034, 40],
  ["pea", "#F0B63C", 0.036, 30],
  ["pea", "#6FB552", 0.036, 14],
  ["shred", "#E4573F", 0.045, 12],
];
const MODELS = { bowel: smallGeometry };

function Gut({ state, models }) {
  const { camera, size } = useThree();
  const drag = useTurn(0.9);
  const geo = useMemo(
    () => ({
      ...models,
      wall: stomachGeometry(110, 72),
      soup: stomachGeometry(80, 48, 0.94),
      pipe: hose(PIPE, 60, 24, (t) => 0.125 + 0.03 * smooth(t, 0.7, 1)),
      bend: hose(BEND, 80, 22, (t) => 0.105 + 0.01 * Math.sin(t * 60)),
      large: hose(LARGE, 320, 26, largeWidth),
      ring: new THREE.TorusGeometry(0.105, 0.045, 18, 40),
      roti: new THREE.CylinderGeometry(1, 0.96, 0.28, 24),
      cube: new RoundedBoxGeometry(1.5, 1.5, 1.5, 3, 0.24),
      grain: new THREE.CapsuleGeometry(0.42, 1.3, 5, 10),
      pea: new THREE.SphereGeometry(1, 18, 14),
      shred: new RoundedBoxGeometry(2, 0.7, 1, 3, 0.3),
      ball: new THREE.SphereGeometry(1, 20, 16),
    }),
    [models],
  );
  const mats = useMemo(
    () => ({
      wall: membrane({ rim: "#FFB08A", deep: "#A83A52", folds: 1.5, base: 0.13 }),
      soup: broth("#C77A3A", "#FFD08A"),
      pipe: membrane({ rim: "#FFB08A", deep: "#A83A52", folds: 0.6, base: 0.22 }),
      large: membrane({ rim: "#FFB08A", deep: "#9A3550", folds: 0.4, base: 0.2 }),
      bowel: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.25, emissive: "#FF8A5C", emissiveIntensity: 0.05 }),
      ring: new THREE.MeshPhysicalMaterial({ color: "#E46A6A", roughness: 0.35, clearcoat: 0.8, emissive: "#FFB03B", emissiveIntensity: 0.1 }),
      gas: new THREE.MeshPhysicalMaterial({ color: "#FFF3D6", roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.72, emissive: "#FFB03B", emissiveIntensity: 0.35, depthWrite: false }),
      waste: new THREE.MeshPhysicalMaterial({ color: "#8A5A34", roughness: 0.6, clearcoat: 0.3 }),
      food: MEAL.map(([, color]) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.35 })),
    }),
    [],
  );
  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mats).flat().forEach((m) => m.dispose());
    },
    [geo, mats],
  );
  const bits = useMemo(() => {
    const r = seeded(19);
    let n = 0;
    const total = MEAL.reduce((k, x) => k + x[3], 0);
    const set = MEAL.map(([, , , count]) => Array.from({ length: count }, () => ({ rank: ((n++ * 0.618) % 1) * 0.94 + 0.03, t: r(), a: r() * 6.28, k: 0.08 + r() * 0.74, spin: r() * 6.28, v: 0.4 + r() * 0.8, s: 0.85 + r() * 0.35 })));
    return { set, total };
  }, []);
  const gas = useMemo(() => {
    const r = seeded(3);
    return Array.from({ length: 34 }, () => ({ at: r(), x: r() - 0.5, z: r() - 0.5, s: 0.016 + r() * 0.03, v: 0.16 + r() * 0.14 }));
  }, []);
  const going = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ at: i / 16, kind: i })), []);
  const waste = useMemo(() => {
    const r = seeded(8);
    return Array.from({ length: 26 }, (_, i) => ({ at: i / 26, s: 0.05 + r() * 0.035, spin: r() * 6 }));
  }, []);
  const refs = useRef({});
  const keep = (k) => (el) => (refs.current[k] = el);
  const now = useRef({ fill: 0.5, roll: 0, gas: 0, out: 0.5, move: 0.5, calm: 0, y: VIEWS.stomach.y, tall: VIEWS.stomach.tall, left: 0, moved: 0, stuck: 0 });
  const made = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() }), []);
  const anchors = useMemo(() => ({ stomach: new THREE.Vector3(0.84, 0.3, 0), way: new THREE.Vector3(-0.7, -0.28, 0.1), pipe: new THREE.Vector3(-0.17, 1.2, 0), bowel: new THREE.Vector3(1.08, -1.55, 0) }), []);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const n = now.current;
    const R = refs.current;
    const { m, q, e, p, s, c } = made;
    const M = MODES[state.mode];
    for (const k in M.from) n[k] = ease(n[k], mix(M.from[k], M.to[k], state.calm), dt, 2.4);
    n.calm = ease(n.calm, state.calm, dt, 3);
    n.stuck = ease(n.stuck, state.mode === "stuck" ? 1 : 0, dt, 4);
    n.left += dt * n.out * 0.09;
    n.moved += dt * n.move * 0.045;

    // colours: sour while it's bad, clear once it's settled
    c.copy(HOT).lerp(COOL, n.calm).lerp(WARM, 0.25);
    const bowels = n.stuck;
    mats.wall.uniforms.uRim.value.copy(c).lerp(WARM, bowels * 0.8);
    mats.pipe.uniforms.uRim.value.copy(c).lerp(WARM, state.mode === "acid" ? 0 : 0.6);
    mats.large.uniforms.uRim.value.copy(WARM).lerp(c, bowels);
    for (const k of ["wall", "pipe", "large", "soup"]) mats[k].uniforms.uTime.value = t;
    mats.wall.uniforms.uWave.value = mats.soup.uniforms.uWave.value = 0.012 + n.roll * 0.03;
    mats.wall.uniforms.uGlow.value = (1 - n.calm) * (0.35 + 0.35 * Math.sin(t * 2.4)) * (1 - bowels);
    mats.pipe.uniforms.uGlow.value = n.gas * (0.6 + 0.4 * Math.sin(t * 3));
    mats.large.uniforms.uGlow.value = bowels * (1 - n.calm) * (0.45 + 0.35 * Math.sin(t * 2));
    R.all.rotation.y = -0.12 + st.pointer.x * 0.16 + Math.sin(t * 0.4) * 0.08 + drag.current;
    R.upper.rotation.z = Math.sin(t * 1.7) * 0.07 * n.roll;
    R.upper.position.y = Math.sin(t * 2.9) * 0.02 * n.roll;

    const level = mix(TOP[0], TOP[1], n.fill);
    mats.soup.uniforms.uLevel.value = level + R.upper.position.y;
    mats.soup.uniforms.uSlosh.value = n.roll;

    // the meal: heavy pieces settle low, and all of it turns over
    MEAL.forEach(([, , big], k) => {
      const mesh = R[`food${k}`];
      bits.set[k].forEach((b, i) => {
        const on = smooth(n.fill - b.rank, -0.03, 0.05);
        // how far up the stomach there's food to be found
        const high = mix(0.62, 0.03, Math.min(1, n.fill));
        const drift = b.t + Math.sin(t * 0.23 * b.v + b.spin) * 0.1 * (0.4 + n.roll);
        const u = mix(high, 0.9, THREE.MathUtils.clamp(drift, 0, 1));
        inside(p, u, b.a + t * 0.16 * b.v * (0.5 + n.roll * 2), b.k);
        p.y = Math.min(p.y, level - 0.04) + Math.sin(t * 1.4 + b.spin) * 0.015 * (1 + n.roll);
        q.setFromEuler(e.set(b.spin + t * 0.3 * b.v, b.spin * 2, t * 0.25 * b.v));
        mesh.setMatrixAt(i, m.compose(p, q, s.setScalar(Math.max(1e-4, big * b.s * on))));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
    // through the way out, a little at a time, and off round the bend
    going.forEach((g, i) => {
      const k = (g.at + n.left) % 1;
      if (k < 0.12) inside(p, 0.9 + k * 0.83, 0, 0);
      else BEND.getPointAt((k - 0.12) / 0.88, p);
      const wide = Math.min(1, k * 12) * (1 - smooth(k, 0.9, 1));
      q.setFromEuler(e.set(i + t, i * 2, t * 0.6));
      R.going.setMatrixAt(i, m.compose(p, q, s.setScalar(Math.max(1e-4, 0.045 * wide))));
    });
    R.going.instanceMatrix.needsUpdate = true;
    // the ring at the way out opens for each piece, and barely opens when it's slow
    R.ring.scale.setScalar(1 + 0.1 * Math.sin(t * (0.8 + n.out * 3)) * (0.3 + n.out));
    mats.ring.emissiveIntensity = 0.05 + (1 - n.calm) * 0.5 * (1 - bowels);

    // gas climbs to the top and up the pipe
    gas.forEach((g, i) => {
      const k = (g.at + t * g.v * (0.5 + n.gas)) % 1;
      if (k < 0.45) p.set(0.42 + g.x * 0.5 * (1 - k), mix(-0.2, 0.72, k / 0.45), g.z * 0.42);
      else {
        PIPE.getPointAt(1 - (k - 0.45) / 0.55, p);
        p.x += g.x * 0.12;
        p.z += g.z * 0.12;
      }
      const on = n.gas * Math.min(1, k * 8) * (1 - smooth(k, 0.86, 1));
      q.identity();
      R.gas.setMatrixAt(i, m.compose(p, q, s.setScalar(Math.max(1e-4, g.s * (0.8 + k) * on * 1.4))));
    });
    R.gas.instanceMatrix.needsUpdate = true;

    // the bowel: packed and still when it's stuck, spaced out and moving when it isn't
    waste.forEach((w, i) => {
      const packed = 0.42 + w.at * 0.5;
      const k = mix((w.at + n.moved) % 1, packed, bowels * (1 - n.calm));
      LARGE.getPointAt(THREE.MathUtils.clamp(k * 0.96, 0.001, 0.999), p);
      q.setFromEuler(e.set(w.spin, w.spin * 2, 0));
      const fat = 1 + 0.42 * bowels * (1 - n.calm);
      R.waste.setMatrixAt(i, m.compose(p, q, s.setScalar(Math.max(1e-4, w.s * fat * smooth(k, 0, 0.04) * (1 - smooth(k, 0.94, 1))))));
    });
    R.waste.instanceMatrix.needsUpdate = true;

    // the view
    const V = VIEWS[M.view];
    n.y = ease(n.y, V.y, dt, 2.2);
    n.tall = ease(n.tall, V.tall, dt, 2.2);
    const far = Math.max(n.tall, 2.55 / (size.width / size.height)) / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, n.y + far * 0.07, far);
    camera.lookAt(0, n.y, 0);
    camera.updateMatrixWorld();
    R.all.updateMatrixWorld();
    for (const id in anchors) {
      const el = state.marks?.current?.[id];
      if (!el) continue;
      p.copy(anchors[id]).applyMatrix4(R.all.matrixWorld).project(camera);
      el((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height);
    }
  });
  return (
    <group ref={keep("all")}>
      <mesh geometry={geo.bowel} material={mats.bowel} />
      <instancedMesh ref={keep("waste")} args={[geo.ball, mats.waste, waste.length]} frustumCulled={false} />
      <mesh geometry={geo.large} material={mats.large} renderOrder={2} />
      <group ref={keep("upper")}>
        {MEAL.map(([kind], k) => (
          <instancedMesh key={k} ref={keep(`food${k}`)} args={[geo[kind], mats.food[k], bits.set[k].length]} frustumCulled={false} />
        ))}
        <instancedMesh ref={keep("going")} args={[geo.pea, mats.food[3], going.length]} frustumCulled={false} />
        <mesh geometry={geo.soup} material={mats.soup} renderOrder={3} />
        <instancedMesh ref={keep("gas")} args={[geo.ball, mats.gas, gas.length]} frustumCulled={false} renderOrder={4} />
        <mesh geometry={geo.pipe} material={mats.pipe} renderOrder={5} />
        <mesh geometry={geo.bend} material={mats.pipe} renderOrder={5} />
        <mesh geometry={geo.wall} material={mats.wall} renderOrder={6} />
        <mesh ref={keep("ring")} geometry={geo.ring} material={mats.ring} position={[-0.655, -0.365, 0]} rotation={[0.2, Math.PI / 2, 0.7, "ZYX"]} />
      </group>
    </group>
  );
}

export default function StomachScene({ state, ...rest }) {
  const models = useModels(MODELS);
  if (!models) return null;
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.65}>
      <directionalLight position={[-3, 5, 5]} intensity={2.4} color="#FFF4E8" />
      <directionalLight position={[4, 1, -3]} intensity={2} color="#7FE0FF" />
      <Gut state={state} models={models} />
    </Shell>
  );
}
