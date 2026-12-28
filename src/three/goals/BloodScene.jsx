// "First, find out if you need one" on /glp-1: six blood tubes in a rack, the
// doctor's report behind them, and the part of the body each test is about.
// The chosen tube lifts, its cells stream up to that organ, and the report
// gets a tick.
//   state.pick: 0 to 5     state.seen: the ones looked at, in any order
//   state.onPick(i): a tube was tapped
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { TUBE, capGeometry, cellGeometry, drawReport, filling, kidneyGeometry, liverGeometry, sticker, tubeGlass } from "./bloods.js";
import { box, cord, kit, painted, turned } from "./kit.js";
import { pancreasGeometry } from "./organs.js";
import { Shell, ease, seeded, spring, useModels, useTurn } from "./shell.jsx";
import { glandGeometry, heartGeometry, pipeGeometry, pipeWall } from "./thyroid.js";

const FOV = 25;
const LOOK = { at: [0, 2.45, 7.9], to: [0, 1.43, 0], fit: 1.04 };
const MODELS = { pancreas: pancreasGeometry, kidneys: kidneyGeometry, liver: liverGeometry, heart: heartGeometry, gland: glandGeometry };
const STAGE = [0.88, 2.27, -0.2]; // where the organ hangs
const GAP = 0.42;
const RACK_Z = 0.55;
const LOW = 0.1; // the foot of a tube at rest
const CELLS = 34;

/** `spun`: the blood has been through a centrifuge, with the clear part on top of a gel. */
export const TUBES = [
  { name: "Sugar", cap: "#8B7BD8", spun: false, size: 0.56 },
  { name: "Kidneys", cap: "#E3B23C", spun: true, size: 0.62 },
  { name: "Liver", cap: "#E3B23C", spun: true, size: 0.6 },
  { name: "Cholesterol", cap: "#E3B23C", spun: true, size: 0.46 },
  { name: "Thyroid", cap: "#D9534F", spun: true, size: 0.5 },
  { name: "Vitamins", cap: "#2FA58C", spun: true, size: 0.62 },
];
const at = (i) => (i - (TUBES.length - 1) / 2) * GAP;

/** Clear in the middle, darker towards the edge, with two bright streaks: glass against a pale wall. */
const glass = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 vN; varying vec3 vE; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = -m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vE;
void main(){
  vec3 n = normalize(vN); vec3 e = normalize(vE);
  float f = pow(1.0 - clamp(dot(n, e), 0.0, 1.0), 2.4);
  float streak = smoothstep(0.1, 0.0, abs(n.x + 0.62)) * 0.75 + smoothstep(0.045, 0.0, abs(n.x - 0.7)) * 0.4;
  vec3 c = mix(vec3(0.86, 0.96, 0.98), vec3(0.2, 0.5, 0.6), f);
  gl_FragColor = vec4(mix(c, vec3(1.0), streak), clamp(0.1 + f * 0.62 + streak * 0.8, 0.0, 0.92));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });

function plateShape(w, d, r) {
  const s = new THREE.Shape();
  const [x, y] = [w / 2, d / 2];
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
/** A shelf of the rack, with a hole for each tube. */
function shelf(w, d, r) {
  const s = plateShape(w, d, 0.09);
  TUBES.forEach((_, i) => s.holes.push(new THREE.Path().absarc(at(i), 0, r, 0, Math.PI * 2, true)));
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 36 }).rotateX(-Math.PI / 2);
}

/** Everything that stands still: the tray, the rack, the clipboard and a stethoscope. */
function furniture(mats) {
  const k = kit(mats);
  k.put("tray", box(3.5, 0.09, 2.35, 0.045, 5), [0, -0.045, 0.32]);
  k.put("rim", box(3.62, 0.05, 2.47, 0.025, 4), [0, -0.085, 0.32]);
  const w = TUBES.length * GAP + 0.12;
  k.put("rack", shelf(w, 0.52, 0.146), [0, 0.13, RACK_Z]);
  k.put("rack", shelf(w, 0.52, 0.146), [0, 0.74, RACK_Z]);
  for (const s of [-1, 1]) k.put("rack", box(0.07, 0.86, 0.54, 0.03, 5), [s * (w / 2 + 0.01), 0.42, RACK_Z]);
  // the stethoscope, lying in front of the rack
  const [y, z] = [0.045, 1.06];
  k.put("cord", cord([[0.98, y, z + 0.2], [0.72, y, z + 0.33], [0.34, y, z + 0.22], [-0.06, y, z + 0.08], [-0.42, y, z + 0.14], [-0.64, y, z + 0.18]], 0.036, 90));
  for (const s of [-1, 1]) {
    k.put("cord", cord([[-0.62, y, z + 0.18], [-0.76, y, z + 0.18 + s * 0.05], [-0.92, y, z + 0.18 + s * 0.13], [-1.04, y, z + 0.18 + s * 0.16]], 0.03, 40));
    k.put("steel", cord([[-1.0, y, z + 0.18 + s * 0.155], [-1.2, y + 0.01, z + 0.18 + s * 0.17], [-1.36, y + 0.02, z + 0.18 + s * 0.12], [-1.44, y + 0.03, z + 0.18 + s * 0.06]], 0.018, 40));
    k.put("cord", new THREE.SphereGeometry(0.042, 24, 18), [-1.455, y + 0.03, z + 0.18 + s * 0.05]);
  }
  k.put("steel", turned([[0, 0], [0.17, 0], [0.19, 0.02], [0.19, 0.06], [0.165, 0.085], [0.09, 0.1], [0.075, 0.15], [0.05, 0.17], [0, 0.17]], 64), [1.13, 0.002, z + 0.12]);
  k.put("cord", turned([[0.172, 0], [0.202, 0.006], [0.21, 0.03], [0.2, 0.055], [0.186, 0.06]], 64), [1.13, 0.002, z + 0.12]);
  k.put("steel", cord([[1.13, 0.1, z + 0.12], [1.06, 0.075, z + 0.16], [0.97, y, z + 0.205]], 0.024, 20));
  return k.done();
}

function clipboard(mats) {
  const k = kit(mats);
  k.put("board", box(1.5, 1.96, 0.05, 0.03, 5));
  k.put("steel", box(0.56, 0.13, 0.05, 0.022, 5), [0, 0.92, 0.05]);
  k.put("steel", turned([[0, -0.2], [0.03, -0.2], [0.036, -0.19], [0.036, 0.19], [0.03, 0.2], [0, 0.2]], 24), [0, 0.99, 0.055], [0, 0, Math.PI / 2]);
  k.put("steel", new THREE.TorusGeometry(0.07, 0.018, 14, 40), [0, 1.05, 0.045]);
  return k.done();
}

function Lab({ state, models }) {
  const drag = useTurn(0.5);
  const geo = useMemo(
    () => ({
      glass: tubeGlass(),
      whole: filling(0, TUBE.level),
      cells: filling(0, 0.4),
      gel: filling(0.4, 0.48),
      clear: filling(0.48, TUBE.level),
      cap: capGeometry(),
      sticker: new THREE.CylinderGeometry(TUBE.r + 0.002, TUBE.r + 0.002, 0.46, 40, 1, true, -2.1, 4.2),
      hit: new THREE.CylinderGeometry(0.2, 0.2, 1.6, 8),
      cell: cellGeometry(26),
      big: cellGeometry(56),
      pill: new THREE.CapsuleGeometry(0.17, 0.34, 14, 32),
      pipe: pipeGeometry(-1.25),
      wall: pipeWall(-1.25),
      halo: new THREE.TorusGeometry(1, 0.012, 12, 120),
      paper: new THREE.PlaneGeometry(1.32, 1.69),
      floor: new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2),
    }),
    [],
  );
  const report = useMemo(() => painted(640, 820, () => {}), []);
  const mats = useMemo(() => {
    const skin = (more) => new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.85, clearcoatRoughness: 0.24, ...more });
    return {
      tray: skin({ color: "#FFFFFF", roughness: 0.3 }),
      rim: skin({ color: "#8FD3DF" }),
      rack: skin({ color: "#1597AE", roughness: 0.28 }),
      cord: skin({ color: "#12305A", roughness: 0.42 }),
      steel: new THREE.MeshStandardMaterial({ color: "#D5DDE6", metalness: 1, roughness: 0.2 }),
      board: skin({ color: "#0E3A56", roughness: 0.4 }),
      paper: new THREE.MeshStandardMaterial({ map: report, roughness: 0.85, envMapIntensity: 0.75 }),
      glass: glass(),
      blood: skin({ color: "#8C0E20", roughness: 0.16, emissive: "#5A0010", emissiveIntensity: 0.25 }),
      clear: skin({ color: "#F0BE4E", roughness: 0.12, emissive: "#B97500", emissiveIntensity: 0.22 }),
      gel: skin({ color: "#FFF2D2", roughness: 0.3 }),
      caps: TUBES.map((t) => skin({ color: t.cap, roughness: 0.44 })),
      stickers: TUBES.map((t, i) => new THREE.MeshStandardMaterial({ map: sticker(t.name, t.cap, 11 + i * 7), roughness: 0.7, side: THREE.DoubleSide })),
      hit: new THREE.MeshBasicMaterial({ visible: false }),
      organ: skin({ vertexColors: true, roughness: 0.32 }),
      red: skin({ color: "#D8323F" }),
      blue: skin({ color: "#3F63C9" }),
      gold: skin({ color: "#F0C25A" }),
      green: skin({ color: "#5E9A4A" }),
      cell: skin({ color: "#D22C3C", roughness: 0.34, emissive: "#7A0014", emissiveIntensity: 0.3 }),
      pipe: skin({ color: "#CFEBF0", roughness: 0.3 }),
      wall: skin({ color: "#E9A9A2" }),
      amber: skin({ color: "#FFB52E", roughness: 0.08, emissive: "#C97500", emissiveIntensity: 0.35 }),
      pink: skin({ color: "#E8486A", roughness: 0.1, emissive: "#8E0022", emissiveIntensity: 0.25 }),
      halo: new THREE.MeshBasicMaterial({ color: "#38C6DA", transparent: true, opacity: 0.55, toneMapped: false }),
      shade: new THREE.ShadowMaterial({ color: "#0B3B4C", opacity: 0.2 }),
    };
  }, [report]);
  const still = useMemo(() => furniture(mats), [mats]);
  const board = useMemo(() => clipboard(mats), [mats]);
  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      for (const g of [...Object.values(models)].flatMap((m) => (m.isBufferGeometry ? [m] : Object.values(m)))) g.dispose();
      for (const m of Object.values(mats).flat()) {
        m.map?.dispose();
        m.dispose();
      }
      for (const { root } of [still, board]) root.traverse((o) => o.geometry?.dispose());
    },
    [geo, mats, models, still, board],
  );

  // the report is drawn again whenever another test has been looked at
  const drawn = useRef("");
  useEffect(() => {
    let alive = true;
    const draw = () => {
      if (!alive) return;
      drawReport(report.image.getContext("2d"), TUBES.map((t) => t.name), state.seen, state.pick);
      report.needsUpdate = true;
    };
    draw();
    if (!drawn.current) document.fonts?.ready.then(draw);
    drawn.current = "yes";
    return () => {
      alive = false;
    };
  }, [report, state.seen, state.pick]);

  const cells = useMemo(() => {
    const r = seeded(17);
    return Array.from({ length: CELLS }, (_, i) => ({ at: i / CELLS, a: r() * 6.28, out: 0.03 + r() * 0.13, v: 0.8 + r() * 0.5, s: 0.03 + r() * 0.022, spin: r() * 6 }));
  }, []);
  const refs = useRef({ tubes: [], organs: [] });
  const s = useRef({ up: TUBES.map(() => ({ x: 0, v: 0 })), organ: TUBES.map(() => ({ x: 0, v: 0 })), from: new THREE.Vector3(at(0), 1.2, RACK_Z), flow: 0 });
  const made = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), k: new THREE.Vector3(), a: new THREE.Vector3(), to: new THREE.Vector3(...STAGE) }), []);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const S = s.current;
    const R = refs.current;
    const { m, q, e, p, k, a, to } = made;
    R.all.rotation.y = -0.05 + st.pointer.x * 0.1 + Math.sin(t * 0.35) * 0.04 + drag.current;
    TUBES.forEach((tube, i) => {
      const on = i === state.pick;
      const up = spring(S.up[i], on ? 1 : 0, dt, 110, 13);
      const g = R.tubes[i];
      g.position.set(at(i), LOW + up * 0.5 + (on ? Math.sin(t * 1.7) * 0.018 * up : 0), RACK_Z + up * 0.02);
      g.rotation.set(up * 0.1, Math.sin(t * 0.9) * 0.3 * up, up * 0.04 * Math.sin(t * 1.3));
      const big = spring(S.organ[i], on ? 1 : 0, dt, on ? 90 : 170, on ? 12 : 24);
      const o = R.organs[i];
      o.visible = big > 0.02;
      o.scale.setScalar(Math.max(0.001, big) * tube.size * (tube.name === "Cholesterol" ? 1 + 0.045 * Math.max(0, Math.sin(t * 6.2)) ** 6 : 1));
      o.rotation.y = Math.sin(t * 0.55) * 0.42 + (1 - big) * 1.6;
      o.position.y = Math.sin(t * 1.1) * 0.03;
    });
    // red cells, from the chosen tube up to the organ and round it
    S.from.x = ease(S.from.x, at(state.pick), dt, 5);
    S.flow += dt * 0.17;
    a.set((S.from.x + to.x) / 2 - 0.12, 2.35, 0.75);
    cells.forEach((c, i) => {
      const u = (c.at + S.flow * c.v) % 1;
      const w = 1 - u;
      p.copy(S.from).multiplyScalar(w * w).addScaledVector(a, 2 * w * u).addScaledVector(to, u * u);
      const ring = c.out * (0.5 + Math.sin(u * Math.PI) * 1.3);
      p.x += Math.cos(c.a + t * 0.8) * ring;
      p.y += Math.sin(c.a + t * 0.8) * ring;
      p.z += Math.sin(c.a * 2 + t * 0.5) * ring * 0.6;
      const show = THREE.MathUtils.smoothstep(u, 0.1, 0.26) * (1 - THREE.MathUtils.smoothstep(u, 0.5, 0.74));
      q.setFromEuler(e.set(c.spin + t * 1.1 * c.v, c.spin * 2, t * 0.7));
      R.cells.setMatrixAt(i, m.compose(p, q, k.setScalar(Math.max(1e-4, c.s * show))));
    });
    R.cells.instanceMatrix.needsUpdate = true;
    R.halo.rotation.set(1.32 + Math.sin(t * 0.5) * 0.06, 0, t * 0.1);
  });

  const keep = (name) => (el) => (refs.current[name] = el);
  const organ = (i, parts) => (
    <group key={i} ref={(el) => (refs.current.organs[i] = el)}>
      {parts}
    </group>
  );
  return (
    <group ref={keep("all")}>
      <mesh geometry={geo.floor} material={mats.shade} position={[0, -0.11, 0]} receiveShadow />
      <primitive object={still.root} />
      <group position={[-0.8, 1.66, -0.62]} rotation={[-0.13, 0.17, 0]}>
        <primitive object={board.root} />
        <mesh geometry={geo.paper} material={mats.paper} position={[0, -0.05, 0.029]} receiveShadow />
      </group>
      {TUBES.map((tube, i) => (
        <group key={tube.name} ref={(el) => (refs.current.tubes[i] = el)} position={[at(i), LOW, RACK_Z]}>
          {tube.spun ? (
            <>
              <mesh geometry={geo.cells} material={mats.blood} castShadow />
              <mesh geometry={geo.gel} material={mats.gel} />
              <mesh geometry={geo.clear} material={mats.clear} castShadow />
            </>
          ) : (
            <mesh geometry={geo.whole} material={mats.blood} castShadow />
          )}
          <mesh geometry={geo.glass} material={mats.glass} renderOrder={3} />
          <mesh geometry={geo.sticker} material={mats.stickers[i]} position={[0, 0.35, 0]} />
          <mesh geometry={geo.cap} material={mats.caps[i]} position={[0, TUBE.tall + 0.02, 0]} castShadow />
          <mesh
            geometry={geo.hit}
            material={mats.hit}
            position={[0, 0.7, 0]}
            onClick={(ev) => {
              ev.stopPropagation();
              state.onPick?.(i);
            }}
          />
        </group>
      ))}
      <instancedMesh ref={keep("cells")} args={[geo.cell, mats.cell, CELLS]} frustumCulled={false} />
      <group position={STAGE}>
        <mesh ref={keep("halo")} geometry={geo.halo} material={mats.halo} scale={0.84} />
        {organ(0, <mesh geometry={models.pancreas} material={mats.organ} castShadow />)}
        {organ(
          1,
          <>
            <mesh geometry={models.kidneys.flesh} material={mats.organ} castShadow />
            <mesh geometry={models.kidneys.red} material={mats.red} />
            <mesh geometry={models.kidneys.blue} material={mats.blue} />
            <mesh geometry={models.kidneys.gold} material={mats.gold} />
          </>,
        )}
        {organ(
          2,
          <>
            <mesh geometry={models.liver.flesh} material={mats.organ} castShadow />
            <mesh geometry={models.liver.green} material={mats.green} />
          </>,
        )}
        {organ(
          3,
          <group position={[0, -0.42, 0]}>
            <mesh geometry={models.heart.muscle} material={mats.organ} castShadow />
            <mesh geometry={models.heart.red} material={mats.red} />
            <mesh geometry={models.heart.blue} material={mats.blue} />
          </group>,
        )}
        {organ(
          4,
          <group position={[0, 0.1, 0.1]}>
            <mesh geometry={models.gland} material={mats.organ} castShadow />
            <mesh geometry={geo.pipe} material={mats.pipe} />
            <mesh geometry={geo.wall} material={mats.wall} />
          </group>,
        )}
        {organ(
          5,
          <>
            <mesh geometry={geo.big} material={mats.cell} position={[-0.42, 0.34, 0.1]} rotation={[1.0, 0.2, 0.5]} scale={0.52} castShadow />
            <mesh geometry={geo.big} material={mats.cell} position={[0.44, -0.36, -0.1]} rotation={[1.25, -0.3, -0.4]} scale={0.48} castShadow />
            <mesh geometry={geo.big} material={mats.cell} position={[-0.38, -0.56, 0.2]} rotation={[0.5, 0.6, 0.2]} scale={0.36} />
            <mesh geometry={geo.pill} material={mats.amber} position={[0.42, 0.42, 0.24]} rotation={[0.3, 0.2, -0.7]} scale={1.1} castShadow />
            <mesh geometry={geo.pill} material={mats.pink} position={[0.02, -0.06, 0.5]} rotation={[0.2, 0, 1.1]} scale={0.9} castShadow />
          </>,
        )}
      </group>
    </group>
  );
}

export default function BloodScene({ state, ...rest }) {
  const models = useModels(MODELS);
  if (!models) return null;
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.8} shadows>
      <directionalLight position={[-3, 6, 5]} intensity={2.1} color="#FFF8EE" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={4} shadow-camera-bottom={-2} shadow-camera-far={16} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={5} />
      <directionalLight position={[4, 2, -3]} intensity={1.6} color="#9FEAF5" />
      <Lab state={state} models={models} />
    </Shell>
  );
}
