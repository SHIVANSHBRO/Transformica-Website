// The opening of /pcos: a woman in frosted glass, with the parts of her body
// that PCOS touches lit inside. Choosing what bothers you moves the view to
// that part and shows what's going on there.
//   state.spot: "belly" | "cravings" | "periods" | "energy" | "skin", or "all" to begin with
//   state.pins: refs to the ends of the leader lines, moved to follow the body
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GlassFigure, useWoman } from "./glass.jsx";
import { FOLLICLES, OVARY, brainGeometry, muscleGeometry, ovaryGeometry, pancreasGeometry, tapeGeometry, tapeTexture, wombGeometry } from "./organs.js";
import { Shell, ease, seeded, useModels, useTurn } from "./shell.jsx";

// where the camera looks for each choice (metres, she faces the camera) and how much it takes in
export const VIEWS = {
  all: { y: 1.19, span: 1.25, turn: -0.22 },
  belly: { y: 1.07, span: 0.8, turn: -0.3 },
  cravings: { y: 1.38, span: 0.86, turn: 0.5 },
  periods: { y: 0.99, span: 0.72, turn: 0 },
  energy: { y: 0.84, span: 1.04, turn: -0.36 },
  skin: { y: 1.5, span: 0.56, turn: 0.42 },
};
// where each leader line ends on her (in her own space: x forward, y up, z to her right)
const SPOTS = {
  cravings: new THREE.Vector3(0.05, 1.63, 0.02),
  skin: new THREE.Vector3(0.12, 1.5, -0.045),
  belly: new THREE.Vector3(0.1, 1.05, 0.1),
  periods: new THREE.Vector3(0.09, 0.93, -0.05),
  energy: new THREE.Vector3(0.09, 0.66, 0.13),
};
// the clear part of the glass: where, and how wide
const WINDOWS = {
  belly: [0.09, 1.06, 0, 0.15],
  cravings: [0.05, 1.63, 0, 0.13],
  periods: [0.09, 0.93, 0, 0.17],
  energy: [0.09, 0.66, 0, 0.27],
};
const LOOK = { at: [0, 1.1, 4], to: [0, 1.1, 0] };
const FOV = 24;

const POSE = {
  lean: 0,
  neck: 2,
  hip: [0.0, 0.868, 0.012],
  shoulders: [[0.016, 1.338, 0.17], [0.016, 1.33, -0.158]],
  elbows: [[-0.044, 1.162, 0.327], [-0.008, 1.092, -0.224]],
  wrists: [[0.05, 0.99, 0.196], [0.046, 0.86, -0.25]],
  hips: [[0, 0.866, 0.112], [0, 0.862, -0.088]],
  knees: [[0.028, 0.474, 0.126], [0.052, 0.474, -0.1]],
  ankles: [[0.0, 0.074, 0.128], [0.0, 0.078, -0.128]],
  feet: [0, 0],
};

const LOOKS = {
  skin: { deep: "#8E3F66", rim: "#FFB3C9", base: 0.2 },
  top: { deep: "#3A2C7C", rim: "#B9A8FF", base: 0.4 },
  bottom: { deep: "#221B58", rim: "#8E8AF2", base: 0.44 },
  shoes: { deep: "#3A2C7C", rim: "#B9A8FF", base: 0.7 },
  hair: { deep: "#3B1838", rim: "#C06A9C", base: 0.74 },
  brows: { deep: "#2A0F28", rim: "#2A0F28", base: 0 },
  eyes: { deep: "#FFDCE6", rim: "#FFDCE6", base: 0.3 },
};

function Figure({ shape, spot }) {
  const glow = useRef({ belly: 0, skin: 0, energy: 0 });
  const win = useRef(new THREE.Vector4(...WINDOWS.belly));
  const drive = (u, dt, t) => {
    const g = glow.current;
    for (const k in g) g[k] = ease(g[k], spot === k ? 1 : 0, dt, 5);
    const beat = 0.8 + 0.2 * Math.sin(t * 2.6);
    const to = WINDOWS[spot];
    for (const [i, k] of ["x", "y", "z", "w"].entries()) win.current[k] = ease(win.current[k], to?.[i] ?? win.current[k], dt, 4);
    u.uWindow.value.copy(win.current);
    u.uOpen.value = ease(u.uOpen.value, to ? 1 : 0, dt, 4);
    const [a, b] = u.uSpot.value;
    const [ca, cb] = u.uGlow.value;
    if (g.skin > g.belly && g.skin > g.energy) {
      a.set(0.1, 1.49, 0.05, 0.075);
      b.set(0.1, 1.49, -0.05, 0.075);
      ca.set("#FF5C8F").multiplyScalar(g.skin * beat * 1.25);
      cb.copy(ca);
    } else {
      a.set(0.07, 1.02, 0, 0.17);
      ca.set("#FFA63D").multiplyScalar(g.belly * 0.75 * beat);
      b.set(0, 0, 0, 0.01);
      cb.set(0, 0, 0);
    }
  };
  return <GlassFigure shape={shape} looks={LOOKS} pose={POSE} drive={drive} />;
}

/* ─── what's inside ───────────────────────────────────────────────────── */
const flesh = (over) =>
  new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, emissive: "#FF6E93", emissiveIntensity: 0, ...over });

const MODELS = { brain: () => brainGeometry(30), muscle: muscleGeometry, pancreas: pancreasGeometry, womb: wombGeometry, ovary: ovaryGeometry };

function Inside({ spot, models }) {
  const geo = useMemo(() => ({ ...models, pearl: new THREE.SphereGeometry(1, 20, 14), tape: tapeGeometry(0.03), cube: new THREE.BoxGeometry(1, 1, 1) }), [models]);
  const tape = useMemo(() => tapeTexture(), []);
  const mats = useMemo(
    () => ({
      brain: flesh({ emissive: "#FF5E8A" }),
      muscle: flesh({ emissive: "#FF3B3B" }),
      pancreas: flesh({ emissive: "#FF9A3D" }),
      womb: flesh({ emissive: "#FF5E8A" }),
      pearl: new THREE.MeshPhysicalMaterial({ color: "#FFF0F4", roughness: 0.16, clearcoat: 1, emissive: "#FF9CBB", emissiveIntensity: 0.25 }),
      sugar: new THREE.MeshPhysicalMaterial({ color: "#FFC45C", roughness: 0.3, clearcoat: 0.8, emissive: "#FF9A1F", emissiveIntensity: 0.55 }),
      hormone: new THREE.MeshPhysicalMaterial({ color: "#C79BFF", roughness: 0.25, clearcoat: 0.8, emissive: "#8B4DFF", emissiveIntensity: 0.6 }),
      fat: new THREE.MeshPhysicalMaterial({ color: "#FFC45C", roughness: 0.22, clearcoat: 1, emissive: "#C46A00", emissiveIntensity: 0.4 }),
      tape: new THREE.MeshStandardMaterial({ map: tape, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0 }),
    }),
    [tape],
  );
  useEffect(
    () => () => {
      tape.dispose();
      [...Object.values(geo), ...Object.values(mats)].forEach((x) => x.dispose());
    },
    [geo, mats, tape],
  );
  const refs = useRef({});
  const keep = (k) => (el) => (refs.current[k] = el);
  const on = useRef({ belly: 0, cravings: 0, periods: 0, energy: 0, skin: 0 });
  const dots = useMemo(() => {
    const r = seeded(12);
    return Array.from({ length: 44 }, () => ({ at: r(), a: r() * 6.28, r: 0.02 + r() * 0.035, s: 0.006 + r() * 0.004, spin: r() * 6 }));
  }, []);
  // fat cells in a belt under the skin of the waist, and hormones round the face
  const belt = useMemo(() => {
    const r = seeded(77);
    return Array.from({ length: 96 }, () => {
      const a = r() * 6.28;
      const h = r();
      const k = 0.86 + r() * 0.12;
      return { x: 0.056 + Math.cos(a) * 0.082 * k, y: 0.965 + h * 0.13, z: Math.sin(a) * (0.13 - h * 0.012) * k, s: 0.011 + r() * 0.009 };
    });
  }, []);
  const drift = useMemo(() => {
    const r = seeded(41);
    return Array.from({ length: 26 }, () => ({ a: r() * 6.28, y: 1.44 + r() * 0.24, r: 0.12 + r() * 0.07, s: 0.0045 + r() * 0.004, v: 0.25 + r() * 0.35 }));
  }, []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const eu = useMemo(() => new THREE.Euler(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const g = on.current;
    for (const k in g) g[k] = ease(g[k], spot === k ? 1 : 0, dt, 4.5);
    const beat = 0.5 + 0.5 * Math.sin(t * 2.6);
    const R = refs.current;
    mats.brain.emissiveIntensity = 0.05 + g.cravings * (0.35 + 0.3 * beat);
    mats.muscle.emissiveIntensity = 0.04 + g.energy * (0.18 + 0.14 * beat);
    mats.pancreas.emissiveIntensity = 0.05 + (g.cravings + g.energy) * 0.3;
    mats.womb.emissiveIntensity = 0.05 + g.periods * (0.2 + 0.15 * beat);
    R.brain.scale.setScalar(0.064 * (1 - g.skin * 0.999) * (1 + g.cravings * 0.05 * beat));
    R.womb.scale.setScalar(0.067 * (1 + g.periods * 0.22));
    // the tape draws in and slackens round the waist
    mats.tape.opacity = g.belly;
    R.tape.visible = g.belly > 0.02;
    const pull = 1 + 0.02 * Math.sin(t * 1.4);
    R.tape.scale.set(0.108 * pull, 1, 0.149 * pull);
    tape.offset.x = Math.sin(t * 1.4) * 0.004;
    // sugar: rises to the brain with cravings, waits outside the muscle when tired
    const to = R.sugar;
    dots.forEach((d, i) => {
      const crave = g.cravings;
      const tired = g.energy;
      if (crave >= tired) {
        const k = (d.at + t * 0.16) % 1;
        p.set(0.05 + Math.cos(d.a + t) * d.r * 0.6, 1.1 + k * 0.42, Math.sin(d.a + t) * d.r * 0.6);
        sc.setScalar(d.s * crave * Math.sin(Math.PI * k));
      } else {
        const side = i % 2 ? 1 : -1;
        const a = d.a + Math.sin(t * 0.7 + i) * 0.3;
        p.set(0.045 + Math.cos(a) * 0.066, 0.5 + d.at * 0.3, side * 0.112 + Math.sin(a) * 0.066);
        sc.setScalar(d.s * tired);
      }
      q.setFromEuler(eu.set(d.spin + t, d.spin * 2, t * 0.6));
      to.setMatrixAt(i, m.compose(p, q, sc));
    });
    to.instanceMatrix.needsUpdate = true;
    q.identity();
    R.fat.visible = g.belly > 0.02;
    belt.forEach((b, i) => R.fat.setMatrixAt(i, m.compose(p.set(b.x, b.y, b.z), q, sc.setScalar(b.s * g.belly * (1 + 0.05 * Math.sin(t * 1.4 + i))))));
    R.fat.instanceMatrix.needsUpdate = true;
    R.hormone.visible = g.skin > 0.02;
    drift.forEach((d, i) => R.hormone.setMatrixAt(i, m.compose(p.set(0.045 + Math.cos(d.a + t * d.v) * d.r, d.y + Math.sin(t + i) * 0.01, Math.sin(d.a + t * d.v) * d.r), q, sc.setScalar(d.s * g.skin))));
    R.hormone.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <mesh ref={keep("brain")} geometry={geo.brain} material={mats.brain} position={[0.046, 1.612, 0]} />
      <mesh geometry={geo.pancreas} material={mats.pancreas} position={[0.045, 1.1, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.078} />
      <group ref={keep("womb")} position={[0.052, 0.935, 0.004]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geo.womb} material={mats.womb} />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * OVARY.x, OVARY.y, OVARY.z]} rotation={[0, s * 0.25, s * -0.15]}>
            <mesh geometry={geo.ovary} material={mats.womb} />
            {FOLLICLES.map((f, i) => (
              <mesh key={i} geometry={geo.pearl} material={mats.pearl} position={f} scale={0.055} />
            ))}
          </group>
        ))}
      </group>
      {[1, -1].map((s) => (
        <mesh key={s} geometry={geo.muscle} material={mats.muscle} position={[0.045, 0.655, s * 0.108]} rotation={[0, 0, Math.PI / 2]} scale={[0.152, 0.12, 0.12]} />
      ))}
      <mesh ref={keep("tape")} geometry={geo.tape} material={mats.tape} rotation={[0, 0, -0.05]} position={[0.056, 1.03, 0]} renderOrder={6} />
      <instancedMesh ref={keep("fat")} args={[geo.pearl, mats.fat, belt.length]} frustumCulled={false} />
      <instancedMesh ref={keep("hormone")} args={[geo.pearl, mats.hormone, drift.length]} frustumCulled={false} />
      <instancedMesh ref={keep("sugar")} args={[geo.cube, mats.sugar, dots.length]} frustumCulled={false} />
    </group>
  );
}

/** Moves the view to the chosen part, and keeps the leader lines on her. */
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
    n.turn = ease(n.turn, to.turn, dt, 2);
    const aspect = size.width / size.height;
    // `span` is how many metres of her fill the height; narrow boxes keep some room at the sides
    const tall = Math.max(n.span, 0.74 / aspect);
    const back = tall / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, n.y + 0.04, back);
    camera.lookAt(0, n.y, 0);
    camera.updateMatrixWorld();
    body.current.rotation.y = n.turn + Math.sin(st.clock.elapsedTime * 0.45) * 0.1 + st.pointer.x * 0.12 + drag.current;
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

export default function BodyScene({ state, onReady, onFallback, ...rest }) {
  const shape = useWoman(onFallback);
  const models = useModels(MODELS);
  const body = useRef();
  if (!shape || !models) return null;
  return (
    <Shell {...rest} onReady={onReady} onFallback={onFallback} look={LOOK} fov={FOV} env={0.6}>
      <directionalLight position={[-2, 3, 4]} intensity={2.2} />
      <directionalLight position={[3, 1, -2]} intensity={2} color="#8AA6FF" />
      <group ref={body}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <Inside spot={state.spot} models={models} />
          <Figure shape={shape} spot={state.spot} />
        </group>
      </group>
      <Rig spot={state.spot} body={body} pins={state.pins} />
    </Shell>
  );
}
