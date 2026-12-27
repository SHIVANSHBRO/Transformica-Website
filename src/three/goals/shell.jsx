// What the goal pages' 3D scenes share: the canvas, soft studio reflections and
// a signal once everything has been compiled and drawn.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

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

function Inside({ children, look, env, onReady }) {
  const { gl, scene, camera, size } = useThree();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const map = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = map;
    scene.environmentIntensity = env;
    return () => {
      scene.environment = null;
      map.dispose();
      pm.dispose();
    };
  }, [gl, scene, env]);
  // narrow boxes step back so nothing is cut off at the sides
  useEffect(() => {
    const { at, to, fit = 1 } = look;
    const back = Math.max(1, fit / (size.width / size.height));
    camera.position.set(to[0] + (at[0] - to[0]) * back, to[1] + (at[1] - to[1]) * back, to[2] + (at[2] - to[2]) * back);
    camera.lookAt(...to);
    camera.updateProjectionMatrix();
  }, [camera, size, look]);
  useEffect(() => {
    let alive = true;
    Promise.resolve(gl.compileAsync?.(scene, camera))
      .catch(() => {})
      .then(() => {
        if (!alive) return;
        setOk(true);
        requestAnimationFrame(() => requestAnimationFrame(() => alive && onReady()));
      });
    return () => {
      alive = false;
    };
  }, [gl, scene, camera, onReady]);
  return <group visible={ok}>{children}</group>;
}

export function Shell({ children, running, onReady, onFallback, look, fov = 30, env = 0.55, shadows = false }) {
  const ready = useRef(onReady);
  ready.current = onReady;
  const tell = useMemo(() => () => ready.current?.(), []);
  const [capture] = useState(() => new URLSearchParams(window.location.search).has("capture"));
  return (
    <Canvas
      shadows={shadows ? "percentage" : false}
      dpr={capture ? 2 : [1, 1.75]}
      frameloop={running || capture ? "always" : "never"}
      camera={{ fov, near: 0.1, far: 60, position: look.at }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: capture }}
      style={{ touchAction: "pan-y" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener("webglcontextlost", () => onFallback?.(), { once: true });
      }}
    >
      <Inside look={look} env={env} onReady={tell}>
        {children}
      </Inside>
    </Canvas>
  );
}
