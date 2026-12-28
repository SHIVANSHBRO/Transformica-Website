// One recipe's dish, turning slowly on its own shadow. Drag to spin it.
//   state.name, state.made: which dish      state.onShown(name): it's drawn and matches its still picture
import { useFrame, useThree } from "@react-three/fiber";
import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { makeShadowTexture, paintTexture, seeded } from "../ThaliScene.jsx";
import { KitchenFor } from "../goals/food.jsx";
import { Shell, ease } from "../goals/shell.jsx";
import { dishFor, isHot } from "./dishes.jsx";

const LOOK = { at: [0, 4.02, 3.62], to: [0, 0, 0] };

/** Turning by hand, with a little momentum, and slowly by itself in between. */
function useSpin() {
  const gl = useThree((s) => s.gl);
  const s = useRef({ a: 0, v: 0, held: null });
  useEffect(() => {
    const el = gl.domElement;
    const S = s.current;
    const down = (e) => (S.held = { x: e.clientX, t: e.timeStamp });
    const move = (e) => {
      if (!S.held) return;
      const by = (e.clientX - S.held.x) * 0.011;
      S.a += by;
      S.v = by / Math.max(0.008, (e.timeStamp - S.held.t) / 1000);
      S.held = { x: e.clientX, t: e.timeStamp };
    };
    const up = () => {
      if (S.held) S.v = THREE.MathUtils.clamp(S.v, -7, 7);
      S.held = null;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl]);
  return s;
}

const WISPS = 5;
/** Steam: soft puffs that rise, widen and thin out. */
function Steam({ on }) {
  const at = useRef([]);
  const map = useMemo(
    () =>
      paintTexture(128, (g, s) => {
        g.clearRect(0, 0, s, s);
        const r = seeded(6);
        for (let i = 0; i < 26; i++) {
          const [x, y, d] = [s * (0.32 + r() * 0.36), s * (0.2 + r() * 0.6), s * (0.12 + r() * 0.14)];
          const l = g.createRadialGradient(x, y, 0, x, y, d);
          l.addColorStop(0, "rgba(255,255,255,.2)");
          l.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = l;
          g.fillRect(0, 0, s, s);
        }
      }),
    [],
  );
  const mats = useMemo(() => Array.from({ length: WISPS }, () => new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })), [map]);
  useEffect(() => () => [map, ...mats].forEach((x) => x.dispose()), [map, mats]);
  const k = useRef(0);
  useFrame(({ clock }, dt) => {
    k.current = ease(k.current, on ? 1 : 0, Math.min(dt, 1 / 30), 1.2);
    at.current.forEach((el, i) => {
      const t = (clock.elapsedTime * 0.19 + i / WISPS) % 1;
      const side = (i - (WISPS - 1) / 2) / WISPS;
      el.position.set(side * 0.9 + 0.1 * Math.sin(t * 5 + i * 2), 0.16 + t * 0.95, -0.12 + 0.1 * Math.cos(i * 3));
      el.scale.set(0.34 + t * 0.4, 0.62 + t * 0.7, 1);
      mats[i].rotation = 0.4 * Math.sin(i * 7) + t * 0.5;
      mats[i].opacity = k.current * 0.5 * Math.sin(Math.PI * t) ** 1.4;
    });
  });
  return mats.map((m, i) => <sprite key={i} ref={(el) => el && (at.current[i] = el)} material={m} renderOrder={5} />);
}

function OnTheTable({ state, steam }) {
  const { name, made, onShown } = state;
  const [laid, setLaid] = useState({ name, made });
  useEffect(() => {
    if (name !== laid.name) startTransition(() => setLaid({ name, made }));
  }, [name, made, laid]);
  const Meal = dishFor(laid.name, laid.made);
  const spin = useSpin();
  const turn = useRef();
  const fit = useRef();
  const drawn = useRef(0);
  const shade = useMemo(() => makeShadowTexture(), []);
  const under = useMemo(() => new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false }), [shade]);
  useEffect(() => () => [shade, under].forEach((x) => x.dispose()), [shade, under]);
  const floor = useRef();
  // each dish is centred and scaled to the same size once its parts are in place
  useEffect(() => {
    const g = fit.current;
    g.position.set(0, 0, 0);
    g.scale.setScalar(1);
    turn.current.rotation.set(0, 0, 0);
    turn.current.position.set(0, 0, 0);
    turn.current.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(g);
    const [size, mid] = [box.getSize(new THREE.Vector3()), box.getCenter(new THREE.Vector3())];
    const s = 1 / Math.max(size.x / 2, size.z / 2, size.y * 0.56);
    g.scale.setScalar(s);
    g.position.set(-mid.x * s, -mid.y * s, -mid.z * s);
    floor.current.position.set(0.04, (-size.y / 2) * s - 0.004, 0.08);
    floor.current.scale.set(size.x * s * 1.36, size.z * s * 1.36, 1);
    Object.assign(spin.current, { a: 0, v: 0 });
    drawn.current = 0;
  }, [laid, spin]);
  const tell = useRef(onShown);
  tell.current = onShown;
  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const S = spin.current;
    if (++drawn.current === 3 && laid.name === name) tell.current?.(name);
    if (drawn.current > 8 && !S.held) {
      S.v = ease(S.v, 0.22, dt, 1.6);
      S.a += S.v * dt;
    }
    turn.current.rotation.y = S.a;
    turn.current.position.y = drawn.current > 8 ? 0.012 * Math.sin(clock.elapsedTime * 1.3) : 0;
  });
  return (
    <>
      <mesh ref={floor} material={under} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
        <planeGeometry />
      </mesh>
      <group ref={turn}>
        <group ref={fit} key={laid.name}>
          <Meal />
        </group>
      </group>
      {steam && <Steam on={isHot(laid.name)} />}
    </>
  );
}

export default function DishScene({ state, steam = true, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} fov={26} env={0.55} shadows>
      <directionalLight
        position={[-2.6, 5.4, 2.6]}
        intensity={2.6}
        color="#FFF3E2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-1.6}
        shadow-camera-right={1.6}
        shadow-camera-top={1.6}
        shadow-camera-bottom={-1.6}
        shadow-camera-near={1}
        shadow-camera-far={12}
        shadow-bias={-0.0004}
        shadow-normalBias={0.012}
        shadow-radius={4}
      />
      <directionalLight position={[3.4, 2.4, -3]} intensity={1.1} color="#9DB6FF" />
      <KitchenFor>
        <OnTheTable state={state} steam={steam} />
      </KitchenFor>
    </Shell>
  );
}
