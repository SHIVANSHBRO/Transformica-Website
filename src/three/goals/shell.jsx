// What the goal pages' 3D scenes share: the canvas, soft studio reflections and
// a signal once everything has been prepared and drawn.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { createContext, startTransition, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { inSteps } from "../../lib/steps.js";
import { rehearsal } from "./rehearse.js";
import { studio } from "./studio.js";

export const spring = (s, target, dt, k = 120, c = 14) => {
  s.v += (k * (target - s.x) - c * s.v) * dt;
  s.x += s.v * dt;
  return s.x;
};
export const ease = (from, to, dt, speed = 4) => from + (to - from) * (1 - Math.exp(-speed * dt));

/** The same "random" numbers every time, so a scene always looks the same. */
export const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

/** Dragging sideways turns the scene, and it eases back when let go. Up and down still scrolls the page. */
export function useTurn(limit = 0.7) {
  const gl = useThree((s) => s.gl);
  const turn = useRef(0);
  const held = useRef(null);
  useEffect(() => {
    const el = gl.domElement;
    const down = (e) => (held.current = { x: e.clientX, from: turn.current });
    const move = (e) => {
      if (!held.current) return;
      turn.current = THREE.MathUtils.clamp(held.current.from + (e.clientX - held.current.x) * 0.008, -limit, limit);
    };
    const up = () => (held.current = null);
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
  }, [gl, limit]);
  useFrame((_, dt) => {
    if (!held.current) turn.current = ease(turn.current, 0, Math.min(dt, 1 / 30), 0.9);
  });
  return turn;
}

function* each(recipes) {
  const made = {};
  for (const name in recipes) {
    const r = recipes[name]();
    made[name] = r.next ? yield* r : r;
    yield;
  }
  return made;
}
/** The models that take a scene longest, made a little at a time so the page keeps answering; null until they're all there.
 *  `recipes`: { name: a function, or a generator that stops now and then }, the same object every time. */
export function useModels(recipes) {
  const [models, setModels] = useState(null);
  useEffect(() => {
    let alive = true;
    inSteps(each(recipes), () => alive).then((made) => alive && setModels(made));
    return () => {
      alive = false;
    };
  }, [recipes]);
  return models;
}

const Ahead = createContext(null);
/** For parts that take a while to make: `ahead(mesh)` lets the graphics card start on a mesh that isn't in the scene yet. */
export const useAhead = () => useContext(Ahead);

function Inside({ children, look, env, whole, pace, onShow, onReady }) {
  const { gl, scene, camera, size, clock, advance } = useThree();
  const [begun, setBegun] = useState(false);
  const [ok, setOk] = useState(false);
  const all = useRef();
  const { go, ahead } = useMemo(() => rehearsal(gl, scene, camera, all), [gl, scene, camera]);
  useEffect(() => {
    const map = studio();
    scene.environment = map;
    scene.environmentIntensity = env;
    return () => {
      scene.environment = null;
      map.dispose();
    };
  }, [scene, env]);
  // narrow boxes step back so nothing is cut off at the sides
  useEffect(() => {
    const { at, to, fit = 1 } = look;
    const back = Math.max(1, fit / (size.width / size.height));
    camera.position.set(to[0] + (at[0] - to[0]) * back, to[1] + (at[1] - to[1]) * back, to[2] + (at[2] - to[2]) * back);
    camera.lookAt(...to);
    camera.updateProjectionMatrix();
  }, [camera, size, look]);
  // React then puts the scene together one part at a time, with room for a tap or a scroll in between
  useEffect(() => startTransition(() => setBegun(true)), []);
  useEffect(() => {
    if (!begun) return;
    let alive = true;
    // one step of whatever moves, so it's all in its place and in its own colours before it's prepared
    advance(clock.elapsedTime + 1 / 60);
    go(() => alive, whole).then(() => {
      if (!alive || !whole) return;
      setOk(true);
      onShow();
      requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => alive && onReady())));
    });
    return () => {
      alive = false;
    };
  }, [begun, go, whole, clock, advance, onShow, onReady]);
  return (
    <Ahead.Provider value={ahead}>
      <group ref={all} visible={ok}>
        {begun && children}
      </group>
      {ok && pace && <Pace />}
    </Ahead.Provider>
  );
}

/** When a device can't keep up, it draws fewer pixels rather than fewer frames. */
function Pace() {
  const { gl, setDpr } = useThree();
  // the first moments don't count: the page may still be busy then
  const s = useRef({ wait: 30, n: 0, sum: 0, slow: 0, good: 0 });
  useFrame((_, dt) => {
    const q = s.current;
    if (q.good > 4 || dt > 0.2 || q.wait-- > 0) return;
    q.n++;
    q.sum += dt;
    if (q.n < 36) return;
    const late = q.sum / q.n > 1 / 38;
    q.n = q.sum = 0;
    q.slow = late ? q.slow + 1 : 0;
    q.good = late ? 0 : q.good + 1;
    const now = gl.getPixelRatio();
    if (q.slow < 2 || now <= 1) return;
    setDpr(Math.max(1, now * 0.82));
    Object.assign(q, { wait: 12, slow: 0 });
  });
  return null;
}

/** `whole` is false while a part of the scene is still being made: what's there gets ready, but isn't shown yet. */
export function Shell({ children, running, onReady, onFallback, look, fov = 30, env = 0.55, shadows = false, whole = true }) {
  const ready = useRef(onReady);
  ready.current = onReady;
  const tell = useMemo(() => () => ready.current?.(), []);
  const [capture] = useState(() => new URLSearchParams(window.location.search).has("capture"));
  // nothing moves until the scene is shown: getting it ready goes faster that way
  const [shown, setShown] = useState(false);
  const show = useMemo(() => () => setShown(true), []);
  return (
    <Canvas
      shadows={shadows ? "percentage" : false}
      dpr={capture ? 2 : [1, 1.75]}
      frameloop={shown && (running || capture) ? "always" : "never"}
      camera={{ fov, near: 0.1, far: 60, position: look.at }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: capture }}
      style={{ touchAction: "pan-y" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.debug.checkShaderErrors = import.meta.env.DEV; // each check waits for the graphics card
        gl.setClearColor(0x000000, 0);
        // taking a scene down lets go of the graphics card as well; that isn't a failure, and it may be back
        gl.domElement.addEventListener("webglcontextlost", () => gl.domElement.isConnected && onFallback?.(), { once: true });
      }}
    >
      <Inside look={look} env={env} whole={whole} pace={!capture} onShow={show} onReady={tell}>
        {children}
      </Inside>
    </Canvas>
  );
}
