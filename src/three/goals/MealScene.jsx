// Meals on a turning wooden table. Choose one and the table brings it round to
// the front; choose another set and the plates are cleared and laid again.
//   state.meals: names from food.jsx, in order     state.pick: which one is in front
//   state.onPick(i): a meal was tapped             state.marks: functions given each meal's place on screen
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { makeShadowTexture, paintTexture, seeded } from "../ThaliScene.jsx";
import { Dish, KitchenFor } from "./food.jsx";
import { Shell, ease, spring, useTurn } from "./shell.jsx";

const FOV = 26;
const LOOK = { at: [0, 5, 7], to: [0, 0, 0] };
const TAU = Math.PI * 2;
/** How far from the middle each plate sits, so neighbours don't touch. */
const reach = (n) => Math.max(1.28, 1.1 / Math.sin(Math.PI / Math.max(n, 3)));

function tableTop(size = 1024) {
  return paintTexture(size, (g, s) => {
    const r = seeded(71);
    g.fillStyle = "#9A6238";
    g.fillRect(0, 0, s, s);
    // planks, each with its own grain
    const planks = 7;
    for (let p = 0; p < planks; p++) {
      const y0 = (p / planks) * s;
      const h = s / planks;
      g.fillStyle = `rgba(${r() > 0.5 ? "60,30,12" : "214,156,102"}, ${0.08 + r() * 0.14})`;
      g.fillRect(0, y0, s, h);
      g.save();
      g.beginPath();
      g.rect(0, y0, s, h);
      g.clip();
      for (let i = 0; i < 46; i++) {
        const y = y0 + r() * h;
        g.strokeStyle = r() > 0.45 ? "rgba(74, 38, 16, .3)" : "rgba(226, 172, 118, .24)";
        g.lineWidth = 0.8 + r() * 3;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(s * 0.3, y + r() * 22 - 11, s * 0.7, y + r() * 22 - 11, s, y + r() * 12 - 6);
        g.stroke();
      }
      g.restore();
      g.fillStyle = "rgba(40, 18, 6, .5)";
      g.fillRect(0, y0, s, 2.5);
    }
  });
}

function Table({ state }) {
  const { meals, pick, onPick, marks } = state;
  const { camera, size } = useThree();
  const drag = useTurn(0.9);
  // the set on the table: cleared first when it changes, then laid again
  const [laid, setLaid] = useState(meals);
  const name = meals.join();
  const n = laid.length;
  const far = reach(n);
  const R = far + 1.16;
  const top = useMemo(() => tableTop(), []);
  const shade = useMemo(() => makeShadowTexture(), []);
  const geo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [[0, -0.16], [0.93, -0.16], [0.985, -0.12], [1, -0.07], [0.99, -0.02], [0.965, 0], [0, 0]].map(([r, y]) => new THREE.Vector2(r, y)),
        128,
      ),
    [],
  );
  const face = useMemo(() => new THREE.CircleGeometry(0.965, 96).rotateX(-Math.PI / 2), []);
  const line = useMemo(() => new THREE.RingGeometry(1.06, 1.12, 96).rotateX(-Math.PI / 2), []);
  const mats = useMemo(
    () => ({
      edge: new THREE.MeshPhysicalMaterial({ color: "#7A4A28", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
      top: new THREE.MeshPhysicalMaterial({ map: top, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.4 }),
      line: new THREE.MeshBasicMaterial({ color: "#2BE3A6", transparent: true, opacity: 0.95, toneMapped: false }),
      under: new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }),
      floor: new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }),
    }),
    [top, shade],
  );
  useEffect(() => () => [top, shade, geo, face, line, ...Object.values(mats)].forEach((x) => x.dispose()), [top, shade, geo, face, line, mats]);

  const wheel = useRef();
  const spots = useRef([]);
  const ring = useRef();
  const s = useRef({ a: 0, v: 0, up: [], age: 0, R, far });
  const p = useMemo(() => new THREE.Vector3(), []);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const S = s.current;
    const t = st.clock.elapsedTime;
    const clearing = laid.join() !== name;
    S.age = clearing ? 0 : S.age + dt;
    S.R = ease(S.R, R, dt, 6);
    // the short way round to the chosen plate
    const want = -(pick / n) * TAU;
    const gap = Math.atan2(Math.sin(want - S.a), Math.cos(want - S.a));
    S.v += (gap * 38 - S.v * 9.5) * dt;
    S.a += S.v * dt;
    wheel.current.rotation.y = S.a + drag.current + Math.sin(t * 0.5) * 0.025;
    let gone = true;
    spots.current.length = n;
    for (let i = 0; i < n; i++) {
      const el = spots.current[i];
      if (!el) continue;
      const u = (S.up[i] ??= { x: 0, v: 0, lift: 0 });
      if (clearing) u.x = ease(u.x, 0, dt, 16);
      else spring(u, S.age > i * 0.09 ? 1 : 0, dt, 130, 13);
      if (u.x > 0.03) gone = false;
      u.lift = ease(u.lift, pick === i && !clearing ? 1 : 0, dt, 7);
      const k = Math.max(0.001, u.x) * (0.94 + u.lift * 0.14);
      el.scale.setScalar(k);
      el.position.y = 0.012 + (1 - Math.min(1, u.x)) * 0.7 + u.lift * 0.1;
      // plates keep facing the reader while the table turns under them
      el.rotation.y = -wheel.current.rotation.y + Math.sin(t * 0.6 + i) * 0.03 * u.lift;
    }
    if (clearing && gone) {
      S.up = [];
      S.a = 0;
      S.v = 0;
      setLaid(meals);
    }
    const front = spots.current[pick];
    ring.current.visible = !!front && !clearing;
    if (front) {
      ring.current.position.set(front.position.x, 0.012, front.position.z);
      const o = S.up[pick]?.lift ?? 0;
      mats.line.opacity = o;
      ring.current.scale.setScalar(0.94 + o * 0.06);
    }
    const aspect = size.width / size.height;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    // close enough to fill the box; the back plates may sit smaller behind
    const d = Math.max((S.R + 0.05) / (tan * aspect), (S.R * 0.66 + 0.12) / tan) + S.R * 0.42;
    camera.position.set(0, d * 0.62, d * 0.785);
    camera.lookAt(0, 0.02, 0);
    camera.updateMatrixWorld();
    if (marks?.current) {
      wheel.current.updateMatrixWorld();
      for (let i = 0; i < n; i++) {
        const fn = marks.current[i];
        if (!fn || !spots.current[i]) continue;
        spots.current[i].getWorldPosition(p);
        const depth = p.z;
        p.y += 0.1;
        p.z += i === pick ? 1.12 : 0.98;
        p.project(camera);
        fn((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height, clearing ? 0 : Math.min(1, S.up[i]?.x ?? 0), depth);
      }
    }
  });

  return (
    <>
      <mesh material={mats.floor} rotation={[-Math.PI / 2, 0, 0]} position={[0.1, -0.2, 0.24]} scale={R * 2.5}>
        <planeGeometry />
      </mesh>
      <group ref={wheel}>
        <mesh geometry={geo} material={mats.edge} scale={[R, 1, R]} receiveShadow />
        <mesh geometry={face} material={mats.top} scale={[R, 1, R]} position={[0, 0.003, 0]} receiveShadow />
        <mesh ref={ring} geometry={line} material={mats.line} renderOrder={1} />
        {laid.map((id, i) => {
          const a = (i / n) * TAU;
          return (
            <group
              key={`${id}-${i}`}
              ref={(el) => (spots.current[i] = el)}
              position={[Math.sin(a) * far, 0, Math.cos(a) * far]}
              scale={0.001}
              onClick={(e) => {
                e.stopPropagation();
                onPick?.(i);
              }}
              onPointerOver={() => (document.body.style.cursor = "pointer")}
              onPointerOut={() => (document.body.style.cursor = "")}
            >
              <mesh material={mats.under} rotation={[-Math.PI / 2, 0, 0]} position={[0.03, 0.004, 0.07]} scale={2.5}>
                <planeGeometry />
              </mesh>
              <Dish name={id} />
            </group>
          );
        })}
      </group>
    </>
  );
}

export default function MealScene({ state, ...rest }) {
  useEffect(() => () => void (document.body.style.cursor = ""), []);
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.5} shadows>
      <directionalLight
        position={[-3.4, 6.5, 3.2]}
        intensity={2.5}
        color="#FFF3E2"
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-3.8}
        shadow-camera-right={3.8}
        shadow-camera-top={3.8}
        shadow-camera-bottom={-3.8}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <directionalLight position={[4, 3, -3]} intensity={0.8} color="#A9C0FF" />
      <KitchenFor>
        <Table state={state} />
      </KitchenFor>
    </Shell>
  );
}
