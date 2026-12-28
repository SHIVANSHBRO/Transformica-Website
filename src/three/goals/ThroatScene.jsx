// The opening of /thyroid: a woman in glass, the butterfly-shaped gland at her
// throat, and its wings opening behind her in light. With every beat, hormone
// runs out to the parts that wait for it. Choosing what bothers you follows it
// to that part, and she moves the way it feels.
//   state.spot: "fog" | "cold" | "gut" | "hair" | "tired" | "weight", or "all" to begin with
//   state.pins: functions given the ends of the leader lines
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { makeGlowTexture } from "../materials.js";
import { GlassFigure, useWoman } from "./glass.jsx";
import { brainGeometry } from "./organs.js";
import { Shell, ease, seeded, useModels, useTurn } from "./shell.jsx";
import { BLUE_GLASS, makePose, stance } from "./stances.js";
import { glandGeometry, gutGeometry, heartGeometry, pipeGeometry, pipeWall, vesselGeometry, voiceBoxGeometry, wingGeometry, wingMaterial } from "./thyroid.js";

// where the camera looks for each choice (metres; she faces the camera) and how much it takes in
const VIEWS = {
  start: { y: 1.435, span: 0.24, turn: 0.1 },
  all: { y: 1.35, span: 1.0, turn: -0.1 },
  fog: { y: 1.52, span: 0.6, turn: 0.36 },
  hair: { y: 1.5, span: 0.68, turn: -0.5 },
  cold: { y: 1.3, span: 0.8, turn: 0.2 },
  tired: { y: 1.32, span: 0.62, turn: -0.16 },
  gut: { y: 1.215, span: 1.05, turn: 0.06 },
  weight: { y: 1.215, span: 1.05, turn: -0.26 },
};
const SPOTS = {
  fog: new THREE.Vector3(0.1, 1.61, 0.03),
  hair: new THREE.Vector3(0.0, 1.69, -0.045),
  cold: new THREE.Vector3(0.02, 1.33, 0.19),
  tired: new THREE.Vector3(0.12, 1.29, -0.035),
  gut: new THREE.Vector3(0.12, 1.02, 0.05),
  weight: new THREE.Vector3(0.09, 1.0, -0.11),
};
const WINDOWS = {
  all: [0.06, 1.43, 0, 0.13],
  fog: [0.05, 1.62, 0, 0.13],
  tired: [0.06, 1.27, -0.015, 0.14],
  gut: [0.09, 1.02, 0, 0.17],
  weight: [0.09, 1.03, 0, 0.17],
};
const LOOK = { at: [0, 1.3, 4], to: [0, 1.3, 0] };
const FOV = 24;
const GLAND = [0.056, 1.432, 0];
const BEAT = 2.5; // seconds from one wing beat to the next

// the ways out of the gland
const ROADS = {
  fog: [[0.056, 1.45, 0.004], [0.036, 1.51, 0.02], [0.03, 1.57, 0.03], [0.05, 1.62, 0.01]],
  hair: [[0.05, 1.45, -0.012], [0.004, 1.51, -0.034], [-0.036, 1.58, -0.046], [-0.03, 1.66, -0.04], [0.02, 1.7, -0.02]],
  tired: [[0.058, 1.41, -0.004], [0.052, 1.36, -0.012], [0.055, 1.3, -0.022], [0.06, 1.265, -0.028]],
  cold: [[0.05, 1.42, 0.02], [0.024, 1.375, 0.09], [0.014, 1.33, 0.165], [0.03, 1.24, 0.2], [0.07, 1.14, 0.2]],
  gut: [[0.05, 1.41, 0.004], [0.036, 1.3, 0.012], [0.04, 1.16, 0.012], [0.07, 1.04, 0.0]],
  weight: [[0.05, 1.41, -0.008], [0.036, 1.26, -0.02], [0.05, 1.12, -0.05], [0.07, 1.01, -0.09]],
};

const MODELS = { gland: () => glandGeometry(0.8), pipe: () => pipeGeometry(-1.75), box: voiceBoxGeometry, vessels: () => vesselGeometry({ trunks: false, bottom: -1.9 }), wing: wingGeometry, brain: () => brainGeometry(30), heart: heartGeometry, gut: gutGeometry };

const flesh = (over) => new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, ...over });

/** The gland, a little larger than life. */
function Gland({ live, models }) {
  const made = useMemo(() => {
    const { gland, pipe, box, vessels } = models;
    return {
      gland, pipe, box, wall: pipeWall(-1.75), red: vessels.red, blue: vessels.blue,
      flesh: flesh({ vertexColors: true, emissive: "#FF4F86", emissiveIntensity: 0.2 }),
      bone: flesh({ color: "#AEBBEA", roughness: 0.5, side: THREE.DoubleSide }),
      skin: flesh({ color: "#A06296", side: THREE.DoubleSide }),
      artery: flesh({ color: "#E0394A" }),
      vein: flesh({ color: "#5B72DB" }),
    };
  }, [models]);
  useEffect(() => () => Object.values(made).forEach((x) => x.dispose()), [made]);
  const body = useRef();
  useFrame((st) => {
    const p = (st.clock.elapsedTime / BEAT) % 1;
    live.current.beat = p;
    const push = Math.exp(-((p - 0.12) ** 2) / 0.008);
    body.current.scale.setScalar(1 + 0.05 * push);
    made.flesh.emissiveIntensity = 0.16 + 0.5 * push;
  });
  return (
    <group position={GLAND} rotation={[0, Math.PI / 2, 0]} scale={0.0325}>
      <mesh ref={body} geometry={made.gland} material={made.flesh} />
      <mesh geometry={made.pipe} material={made.bone} />
      <mesh geometry={made.wall} material={made.skin} />
      <mesh geometry={made.box} material={made.bone} />
      <mesh geometry={made.red} material={made.artery} />
      <mesh geometry={made.blue} material={made.vein} />
    </group>
  );
}

/** Its wings, opening behind her. They fold back and dim when a complaint is chosen. */
function Wings({ spot, live, models }) {
  const made = useMemo(() => ({ wing: models.wing, light: wingMaterial(), mote: new THREE.SphereGeometry(1, 8, 6), dust: new THREE.MeshBasicMaterial({ color: "#B9FFE6", transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }) }), [models]);
  useEffect(() => () => Object.values(made).forEach((x) => x.dispose()), [made]);
  const [left, right, dust, root] = [useRef(), useRef(), useRef(), useRef()];
  const s = useRef({ lit: 0, wide: 0 });
  const motes = useMemo(() => {
    const r = seeded(63);
    return Array.from({ length: 54 }, () => ({ a: r() * 6.28, r: 0.2 + r() * 0.36, at: r(), v: 0.05 + r() * 0.07, s: 0.0014 + r() * 0.0026, w: r() * 6 }));
  }, []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame((st, raw) => {
    const t = st.clock.elapsedTime;
    const dt = Math.min(raw, 1 / 30);
    const free = spot === "all";
    const S = s.current;
    S.lit = ease(S.lit, free ? 1 : 0.32, dt, 2.2);
    S.wide = ease(S.wide, free ? 1 : 0.45, dt, 1.6);
    const p = live.current.beat ?? 0;
    // they swing back on the beat and glide open again
    const flap = p < 0.3 ? THREE.MathUtils.smoothstep(p, 0, 0.3) : 1 - THREE.MathUtils.smootherstep(p, 0.3, 1);
    const fold = 0.2 + flap * 0.42 + (1 - S.wide) * 0.62;
    right.current.rotation.set(0, fold, 0.05 - flap * 0.06 - (1 - S.wide) * 0.3);
    left.current.rotation.copy(right.current.rotation);
    root.current.position.y = 1.375 + Math.sin(t * 0.9) * 0.004;
    const u = made.light.uniforms;
    u.uLit.value = S.lit * (0.86 + 0.14 * flap);
    u.uBeat.value = Math.min(1, p * 1.5);
    u.uTime.value = t;
    made.dust.opacity = S.lit * 0.85;
    motes.forEach((o, i) => {
      const k = (o.at + t * o.v) % 1;
      const size = o.s * Math.sin(Math.PI * k) * (0.6 + 0.4 * Math.sin(t * 3 + o.w));
      m.makeScale(size, size, size).setPosition(-0.12 + Math.sin(o.w) * 0.1, 1.2 + Math.sin(o.a) * o.r * 0.7 + k * 0.24, Math.cos(o.a) * o.r + Math.sin(t * 0.6 + o.w) * 0.02);
      dust.current.setMatrixAt(i, m);
    });
    dust.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <group ref={root} position={[-0.085, 1.375, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.212}>
        <group position={[0.06, 0, 0]} ref={right}>
          <mesh geometry={made.wing} material={made.light} renderOrder={1} />
        </group>
        <group scale={[-1, 1, 1]}>
          <group position={[0.06, 0, 0]} ref={left}>
            <mesh geometry={made.wing} material={made.light} renderOrder={1} />
          </group>
        </group>
      </group>
      <instancedMesh ref={dust} args={[made.mote, made.dust, motes.length]} frustumCulled={false} renderOrder={2} />
    </>
  );
}

/* ─── what waits for the hormone ───────────────────────────────────────── */
function strandGeometry() {
  const c = new THREE.CatmullRomCurve3([[0, 0.05, 0], [0.007, 0.022, 0.004], [-0.004, -0.008, 0.002], [0.006, -0.04, -0.003], [0.001, -0.066, 0.001]].map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(c, 22, 0.00085, 5);
}
function flake() {
  // a six-armed snow crystal, flat
  const pos = [];
  const quad = (x0, y0, x1, y1, w) => {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const l = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / l) * w, (dx / l) * w];
    pos.push(x0 + nx, y0 + ny, 0, x0 - nx, y0 - ny, 0, x1 + nx, y1 + ny, 0, x1 + nx, y1 + ny, 0, x0 - nx, y0 - ny, 0, x1 - nx, y1 - ny, 0);
  };
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const at = (r, b = 0) => [Math.cos(a) * r - Math.sin(a) * b, Math.sin(a) * r + Math.cos(a) * b];
    quad(...at(0), ...at(1), 0.05);
    for (const s of [1, -1]) {
      quad(...at(0.45), ...at(0.68, s * 0.24), 0.038);
      quad(...at(0.72), ...at(0.88, s * 0.16), 0.032);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

function Inside({ spot, live, models }) {
  const made = useMemo(() => {
    const { brain, heart, gut } = models;
    return {
      glow: makeGlowTexture(),
      geo: { brain, heart: heart.muscle, hr: heart.red, hb: heart.blue, large: gut.large, small: gut.small, ball: new THREE.SphereGeometry(1, 18, 12), strand: strandGeometry(), flake: flake(), plane: new THREE.PlaneGeometry(1, 1) },
      path: gut.path,
    };
  }, [models]);
  const mats = useMemo(
    () => ({
      brain: flesh({ vertexColors: true, emissive: "#B08CFF", emissiveIntensity: 0.05 }),
      heart: flesh({ vertexColors: true, emissive: "#FF2E4A", emissiveIntensity: 0.05 }),
      red: flesh({ color: "#D8323F" }),
      blue: flesh({ color: "#4B62C9" }),
      large: flesh({ color: "#E58A94", emissive: "#FF6E7F", emissiveIntensity: 0.05 }),
      small: flesh({ color: "#F0A79F", emissive: "#FF8A6E", emissiveIntensity: 0.05 }),
      hormone: new THREE.MeshBasicMaterial({ color: "#7CF5CE", toneMapped: false }),
      water: flesh({ color: "#6FB6FF", roughness: 0.08, clearcoat: 1, emissive: "#2A6BFF", emissiveIntensity: 0.45 }),
      fat: flesh({ color: "#FFC45C", roughness: 0.18, clearcoat: 1, emissive: "#C46A00", emissiveIntensity: 0.4 }),
      meal: flesh({ color: "#FFE0A3", emissive: "#FFB02E", emissiveIntensity: 0.7 }),
      strand: new THREE.MeshBasicMaterial({ color: "#C9C2FF", transparent: true, opacity: 0.95, depthWrite: false }),
      ice: new THREE.MeshBasicMaterial({ color: "#D6F0FF", transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
      mist: new THREE.MeshBasicMaterial({ map: made.glow, color: "#B9B6F2", transparent: true, opacity: 0.3, depthWrite: false }),
    }),
    [made],
  );
  useEffect(() => () => [made.glow, ...Object.values(made.geo), ...Object.values(mats)].forEach((x) => x.dispose()), [made, mats]);
  const roads = useMemo(() => Object.fromEntries(Object.entries(ROADS).map(([k, p]) => [k, new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)))])), []);
  const R = useRef({});
  const keep = (k) => (el) => (R.current[k] = el);
  const on = useRef({ all: 1, fog: 0, hair: 0, cold: 0, tired: 0, gut: 0, weight: 0 });
  const PER = 11;
  const ids = Object.keys(ROADS);
  const parts = useMemo(() => {
    const r = seeded(19);
    return {
      dots: ids.flatMap((id) => Array.from({ length: PER }, (_, i) => ({ id, at: i / PER + r() * 0.05, a: r() * 6.28, d: 0.002 + r() * 0.006, s: 0.0026 + r() * 0.0018 }))),
      belt: Array.from({ length: 120 }, (_, i) => {
        const a = r() * 6.28;
        const h = r();
        const k = 0.84 + r() * 0.13;
        return { x: 0.056 + Math.cos(a) * 0.083 * k, y: 0.94 + h * 0.17, z: Math.sin(a) * (0.132 - h * 0.018) * k, s: 0.008 + r() * 0.007, wet: i % 5 !== 0, w: r() * 6 };
      }),
      hair: Array.from({ length: 16 }, (_, i) => ({ a: r() * 6.28, r: 0.092 + r() * 0.05, at: i / 16, v: 0.12 + r() * 0.07, spin: r() * 6 })),
      snow: Array.from({ length: 34 }, () => ({ x: (r() - 0.35) * 0.34, y: r(), z: (r() - 0.42) * 0.72, v: 0.04 + r() * 0.05, s: 0.005 + r() * 0.008, spin: r() * 6 })),
      mist: Array.from({ length: 15 }, (_, i) => ({ a: (i / 15) * 6.28, y: 1.57 + r() * 0.15, r: 0.075 + r() * 0.05, s: 0.13 + r() * 0.1, v: (r() > 0.5 ? 1 : -1) * (0.12 + r() * 0.12) })),
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const g = on.current;
    for (const k in g) g[k] = ease(g[k], spot === k ? 1 : 0, dt, 4.5);
    live.current.on = g;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);

    // hormone leaves with each beat and slows as it goes
    parts.dots.forEach((o, i) => {
      const k = (o.at + t * (spot === "all" ? 0.2 : 0.15)) % 1;
      roads[o.id].getPointAt(k, p);
      // thin on the ground: the chosen part gets a sparse, slow trickle
      const few = i % PER < 6 ? 1 : 0;
      const size = o.s * (g.all * 0.9 + g[o.id] * 1.5 * few) * Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 0.5;
      p.x += Math.cos(o.a) * o.d;
      p.y += Math.sin(o.a) * o.d * 0.6;
      p.z += Math.sin(o.a) * o.d;
      R.current.dots.setMatrixAt(i, m.makeScale(size, size, size).setPosition(p));
    });
    R.current.dots.instanceMatrix.needsUpdate = true;

    // brain, with mist drifting round the head
    R.current.brain.scale.setScalar(0.064 * (0.0001 + Math.max(g.fog, g.all * 0.0)));
    R.current.brain.visible = g.fog > 0.02;
    mats.brain.emissiveIntensity = 0.03 + g.fog * 0.16 * pulse;
    R.current.mist.visible = g.fog > 0.02;
    mats.mist.opacity = g.fog * 0.3;
    parts.mist.forEach((o, i) => {
      const a = o.a + t * o.v;
      p.set(0.04 + Math.cos(a) * o.r, o.y + Math.sin(t * 0.5 + i) * 0.02, Math.sin(a) * o.r * 1.15);
      q.setFromAxisAngle(s.set(0, 1, 0), Math.PI / 2 - (live.current.turn ?? 0));
      R.current.mist.setMatrixAt(i, m.compose(p, q, s.setScalar(o.s)));
    });
    R.current.mist.instanceMatrix.needsUpdate = true;

    // the heart: slow and heavy when it's the tired one
    const rate = 0.82;
    const b = (t * rate) % 1;
    const thump = Math.exp(-((b - 0.1) ** 2) / 0.004) + 0.55 * Math.exp(-((b - 0.34) ** 2) / 0.006);
    const h = Math.max(g.tired, 0.0001);
    R.current.heart.visible = h > 0.02;
    R.current.heart.scale.setScalar(0.047 * h * (1 - 0.055 * thump));
    mats.heart.emissiveIntensity = 0.04 + g.tired * thump * 0.4;

    // the gut: a wave that crawls, and a meal that crawls with it
    const gu = g.gut;
    R.current.gut.visible = gu > 0.02;
    R.current.gut.scale.setScalar(0.094 * Math.max(0.0001, gu));
    mats.large.emissiveIntensity = 0.03 + gu * 0.16 * pulse;
    for (let i = 0; i < 5; i++) {
      made.path.getPointAt((i / 5 + t * 0.018) % 1, p);
      R.current.meal.setMatrixAt(i, m.makeScale(0.085, 0.085, 0.085).setPosition(p.x, p.y, p.z + 0.13));
    }
    R.current.meal.instanceMatrix.needsUpdate = true;

    // under the skin of the waist: mostly held water, a little fat
    R.current.water.visible = R.current.fat.visible = g.weight > 0.02;
    let [w, f] = [0, 0];
    parts.belt.forEach((o) => {
      const wob = o.wet ? 0.0025 * Math.sin(t * 1.5 + o.w) : 0;
      const k = o.s * g.weight * (o.wet ? 1 + 0.08 * Math.sin(t * 2 + o.w) : 1.15);
      m.makeScale(k, k * (o.wet ? 1.12 : 1), k).setPosition(o.x, o.y + wob, o.z);
      if (o.wet) R.current.water.setMatrixAt(w++, m);
      else R.current.fat.setMatrixAt(f++, m);
    });
    R.current.water.instanceMatrix.needsUpdate = R.current.fat.instanceMatrix.needsUpdate = true;

    // strands that let go and drift down
    R.current.hair.visible = g.hair > 0.02;
    mats.strand.opacity = g.hair * 0.95;
    parts.hair.forEach((o, i) => {
      const k = (o.at + t * o.v) % 1;
      const a = o.a + k * 1.4;
      p.set(0.02 + Math.cos(a) * o.r * (1 + k * 0.6), 1.7 - k * 0.5, Math.sin(a) * o.r * (1 + k * 0.6));
      q.setFromEuler(e.set(Math.sin(t * 1.3 + o.spin) * 0.8, o.spin + t * 0.8, Math.cos(t * 1.1 + o.spin) * 0.7));
      R.current.hair.setMatrixAt(i, m.compose(p, q, s.setScalar(Math.sin(Math.PI * k) ** 0.6)));
    });
    R.current.hair.instanceMatrix.needsUpdate = true;

    // snow that only falls on her
    R.current.snow.visible = g.cold > 0.02;
    mats.ice.opacity = g.cold * 0.85;
    parts.snow.forEach((o, i) => {
      const k = (o.y + t * o.v) % 1;
      p.set(0.1 + o.x, 1.72 - k * 0.84, o.z + Math.sin(t * 0.7 + o.spin) * 0.02);
      q.setFromEuler(e.set(0.2, Math.PI / 2 + Math.sin(t * 0.6 + o.spin) * 0.9, t * 0.5 + o.spin, "YXZ"));
      R.current.snow.setMatrixAt(i, m.compose(p, q, s.setScalar(o.s * Math.sin(Math.PI * k) ** 0.4)));
    });
    R.current.snow.instanceMatrix.needsUpdate = true;
  });
  const wet = parts.belt.filter((o) => o.wet).length;
  const { geo } = made;
  return (
    <group>
      <instancedMesh ref={keep("dots")} args={[geo.ball, mats.hormone, parts.dots.length]} frustumCulled={false} />
      <mesh ref={keep("brain")} geometry={geo.brain} material={mats.brain} position={[0.046, 1.612, 0]} />
      <group ref={keep("heart")} position={[0.052, 1.262, -0.026]} rotation={[-0.42, Math.PI / 2 - 0.25, 0]}>
        <mesh geometry={geo.heart} material={mats.heart} />
        <mesh geometry={geo.hr} material={mats.red} />
        <mesh geometry={geo.hb} material={mats.blue} />
      </group>
      <group ref={keep("gut")} position={[0.054, 1.02, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geo.large} material={mats.large} />
        <mesh geometry={geo.small} material={mats.small} />
        <instancedMesh ref={keep("meal")} args={[geo.ball, mats.meal, 5]} frustumCulled={false} />
      </group>
      <instancedMesh ref={keep("water")} args={[geo.ball, mats.water, wet]} frustumCulled={false} />
      <instancedMesh ref={keep("fat")} args={[geo.ball, mats.fat, parts.belt.length - wet]} frustumCulled={false} />
      <instancedMesh ref={keep("mist")} args={[geo.plane, mats.mist, parts.mist.length]} frustumCulled={false} renderOrder={8} />
      <instancedMesh ref={keep("hair")} args={[geo.strand, mats.strand, parts.hair.length]} frustumCulled={false} renderOrder={8} />
      <instancedMesh ref={keep("snow")} args={[geo.flake, mats.ice, parts.snow.length]} frustumCulled={false} renderOrder={8} />
    </group>
  );
}

function Woman({ shape, spot, live }) {
  const pose = useMemo(makePose, []);
  stance(pose, live.current.on ?? {});
  const win = useRef(new THREE.Vector4(...WINDOWS.all));
  const drive = (u, dt, t) => {
    const g = live.current.on ?? {};
    stance(pose, g);
    const to = WINDOWS[spot];
    for (const [i, k] of ["x", "y", "z", "w"].entries()) win.current[k] = ease(win.current[k], to?.[i] ?? win.current[k], dt, 4);
    u.uWindow.value.copy(win.current);
    u.uOpen.value = ease(u.uOpen.value, to ? 1 : 0, dt, 4);
    const beat = Math.exp(-(((live.current.beat ?? 0) - 0.2) ** 2) / 0.03);
    const [a, b] = u.uSpot.value;
    const [ca, cb] = u.uGlow.value;
    if ((g.cold ?? 0) > 0.05) {
      a.set(0.17, 1.13, 0.0, 0.16);
      b.set(0.08, 1.57, 0.0, 0.1);
      ca.set("#6FC8FF").multiplyScalar(g.cold * (0.75 + 0.25 * Math.sin(t * 2)));
      cb.copy(ca);
    } else {
      a.set(0.075, 1.432, 0, 0.075);
      ca.set("#8C6BFF").multiplyScalar(0.3 + 0.55 * beat);
      b.set(-0.01, 1.68, 0, 0.11);
      cb.set("#C9A6FF").multiplyScalar((g.hair ?? 0) * (0.45 + 0.2 * Math.sin(t * 2.2)));
    }
  };
  return <GlassFigure shape={shape} looks={BLUE_GLASS} pose={pose} hands="free" drive={drive} />;
}

/** Starts close on the gland, draws back, then goes to whatever is chosen. */
function Rig({ spot, body, pins, live }) {
  const { camera, size } = useThree();
  const now = useRef(null);
  const age = useRef(0);
  const drag = useTurn(1.1);
  const p = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    age.current += dt;
    const calm = st.gl.domElement.dataset.still === "1";
    const n = (now.current ??= { ...VIEWS[calm || spot !== "all" ? spot : "start"] });
    const to = age.current < 1.1 && spot === "all" && !calm ? VIEWS.start : VIEWS[spot];
    const k = age.current < 4 && spot === "all" ? 1.35 : 2.3;
    for (const id of ["y", "span", "turn"]) n[id] = ease(n[id], to[id], dt, k);
    const tall = Math.max(n.span, (n.span < 0.5 ? 0.2 : 0.7) / (size.width / size.height));
    const back = tall / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, n.y + 0.03, back);
    camera.lookAt(0, n.y, 0);
    camera.updateMatrixWorld();
    const t = st.clock.elapsedTime;
    const cold = live.current.on?.cold ?? 0;
    const shiver = cold * 0.006 * Math.sin(t * 62) * (0.5 + 0.5 * Math.sin(t * 1.7)) ** 2;
    const turn = n.turn + Math.sin(t * 0.45) * 0.08 + st.pointer.x * 0.12 + drag.current;
    live.current.turn = turn;
    body.current.rotation.y = turn + shiver;
    body.current.position.x = shiver * 0.12;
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

export default function ThroatScene({ state, onReady, onFallback, ...rest }) {
  const shape = useWoman(onFallback);
  const models = useModels(MODELS);
  const body = useRef();
  const live = useRef({});
  if (!shape || !models) return null;
  return (
    <Shell {...rest} onReady={onReady} onFallback={onFallback} look={LOOK} fov={FOV} env={0.6}>
      <directionalLight position={[-2, 3, 4]} intensity={2.3} />
      <directionalLight position={[3, 1, -2]} intensity={2} color="#7CF5CE" />
      <group ref={body}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <Inside spot={state.spot} live={live} models={models} />
          <Gland live={live} models={models} />
          <Wings spot={state.spot} live={live} models={models} />
          <Woman shape={shape} spot={state.spot} live={live} />
        </group>
      </group>
      <Rig spot={state.spot} body={body} pins={state.pins} live={live} />
    </Shell>
  );
}
