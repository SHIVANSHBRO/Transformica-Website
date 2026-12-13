// Aasha on her own: the breathing blue→green orb from the hero, shown large.
// It drifts a little toward the mouse, brightens on hover and pulses when
// tapped. Pauses whenever it's off screen.
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { tapHaptic } from "../lib/haptics.js";
import { makeHaloMaterial, makeOrbMaterial } from "./materials.js";

const R = 0.62;
const HALO = 1.9; // halo radius as a multiple of the orb's
const FOV = 30;
const DISTANCE = (R * HALO * 1.02) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));

function Orb({ capture }) {
  const mesh = useRef();
  const halo = useRef();
  const hover = useRef(0);
  const pulse = useRef(0);
  const target = useRef({ x: 0, y: 0 });
  const mat = useMemo(() => makeOrbMaterial(R, 1), []);
  const haloMat = useMemo(() => makeHaloMaterial(), []);
  const geo = useMemo(() => new THREE.SphereGeometry(R, 96, 64), []);
  const haloGeo = useMemo(() => new THREE.SphereGeometry(R * HALO, 64, 48), []);
  useEffect(() => () => [mat, haloMat, geo, haloGeo].forEach((x) => x.dispose()), [mat, haloMat, geo, haloGeo]);

  useEffect(() => {
    if (capture || !window.matchMedia("(pointer: fine)").matches) return undefined;
    const onMove = (e) => {
      target.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [capture]);

  useFrame((state, dt) => {
    const now = capture ? 2.2 : state.clock.elapsedTime;
    const k = Math.min(1, dt * 4);
    const m = mesh.current;
    m.position.x += (target.current.x * 0.07 - m.position.x) * k;
    m.position.y += (-target.current.y * 0.05 + Math.sin(now * 0.7) * 0.025 - m.position.y) * k;
    pulse.current = Math.max(0, pulse.current - dt * 1.4);
    const g = mat.uniforms.uGlow;
    g.value += (Math.max(hover.current, pulse.current) - g.value) * Math.min(1, dt * 6);
    // a slow breath: about one every five seconds
    const breathe = 1 + Math.sin((now * Math.PI * 2) / 5.2) * 0.035 + pulse.current * 0.06;
    m.scale.setScalar(breathe);
    mat.uniforms.uTime.value = now;
    halo.current.position.copy(m.position);
    halo.current.scale.setScalar(breathe * (1 + g.value * 0.12));
    haloMat.uniforms.uStrength.value = 0.62 + g.value * 0.4;
  });

  return (
    <>
      <mesh ref={halo} geometry={haloGeo} material={haloMat} />
      <mesh
        ref={mesh}
        geometry={geo}
        material={mat}
        onPointerOver={() => {
          hover.current = 1;
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hover.current = 0;
          document.body.style.cursor = "";
        }}
        onPointerDown={() => {
          pulse.current = 1;
          tapHaptic(10);
        }}
      />
    </>
  );
}

function ReadySignal({ onReady }) {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current < 3 && ++frames.current === 3) onReady?.();
  });
  return null;
}

export default function OrbScene({ onReady }) {
  const wrap = useRef(null);
  const [inView, setInView] = useState(true);
  const capture = useMemo(() => new URLSearchParams(window.location.search).has("capture"), []);

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "100px" });
    io.observe(wrap.current);
    return () => {
      io.disconnect();
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <div ref={wrap} style={{ position: "absolute", inset: 0 }}>
      <Canvas
        dpr={[1, 2]}
        frameloop={inView ? "always" : "never"}
        camera={{ fov: FOV, near: 0.1, far: 30, position: [0, 0, DISTANCE] }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: capture }}
        resize={{ scroll: false }}
        style={{ touchAction: "pan-y" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.setClearColor(0x000000, 0);
        }}
      >
        <ReadySignal onReady={onReady} />
        <Orb capture={capture} />
      </Canvas>
    </div>
  );
}
