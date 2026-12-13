// The home-page hero in 3D: a phone showing the app's Today screen. The three
// Today rings (Meal, Water, Move) lift out of the screen and fill, and the
// logo's mint dot leaves the app header to become Aasha, the breathing orb.
// Loaded lazily (see sections/Hero.jsx) so it never delays the first paint.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { paintPhoneScreen } from "./phoneScreen.js";
import {
  makeCapMaterial,
  makeGlowTexture,
  makeHaloMaterial,
  makeOrbMaterial,
  makeRingMaterial,
  roundedPlaneGeometry,
  roundedRectShape,
} from "./materials.js";

const PHONE = { w: 1.84, h: 3.9, d: 0.2, r: 0.27, bevel: 0.035 };
const BEZEL = 0.07;
const SCREEN = { w: PHONE.w - BEZEL * 2, h: PHONE.h - BEZEL * 2, r: 0.2 };
const FRONT_Z = PHONE.d / 2;
const TEX_W = 900;
const TEX_H = Math.round((TEX_W * SCREEN.h) / SCREEN.w);
const BASE_ROT = { x: 0.06, y: -0.36, z: 0.035 };

const RINGS = [
  { color: "#17C98F", target: 0.79 }, // Meal: 1,420 of 1,800 kcal
  { color: "#4D8DF8", target: 0.7 }, // Water: 2.1 of 3 L
  { color: "#F0A84B", target: 0.91 }, // Move: 7,240 steps
];
const RING_TUBE = 0.036;
const RING_LIFT = 0.34;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t) => {
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const screenToLocal = (u, v) => [(u - 0.5) * SCREEN.w, (0.5 - v) * SCREEN.h];
const elapsedSince = (state, startRef) => (startRef.current == null ? -1 : state.clock.elapsedTime - startRef.current);

/** Studio reflections built locally (no HDR download). */
function StudioEnvironment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.85;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      room.traverse?.((o) => o.geometry?.dispose?.());
    };
  }, [gl, scene]);
  return null;
}

/** Fits the phone and orb into whatever shape the stage is. */
function Framing() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const aspect = size.width / size.height;
    // Phone layout: the stage is short and the phone is meant to rise from its bottom edge.
    const compact = size.height < 540;
    const box = compact ? { cx: 0.02, cy: 0.78, w: 3.0, h: 3.7 } : { cx: 0.16, cy: 0.2, w: 3.0, h: 4.75 };
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(box.h / 2 / tanHalf, box.w / 2 / (tanHalf * aspect));
    camera.position.set(box.cx, box.cy, distance);
    camera.lookAt(box.cx, box.cy, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

/** Tilts toward the mouse (computers) or the phone's own tilt (Android). */
function Rig({ interactive, children }) {
  const ref = useRef();
  const target = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (!interactive) return undefined;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const onMove = (e) => {
      target.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onTilt = (e) => {
      if (e.gamma == null || e.beta == null) return;
      target.current.x = THREE.MathUtils.clamp(e.gamma / 25, -1, 1);
      target.current.y = THREE.MathUtils.clamp((e.beta - 50) / 25, -1, 1);
    };
    if (fine) window.addEventListener("pointermove", onMove, { passive: true });
    else window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [interactive]);
  useFrame((state, dt) => {
    const g = ref.current;
    const k = 1 - Math.exp(-dt * 3.2);
    g.rotation.y += (BASE_ROT.y + target.current.x * 0.2 - g.rotation.y) * k;
    g.rotation.x += (BASE_ROT.x + target.current.y * 0.1 - g.rotation.x) * k;
    g.position.y = interactive ? Math.sin(state.clock.elapsedTime * 0.8) * 0.035 : 0;
  });
  return (
    <group ref={ref} rotation={[BASE_ROT.x, BASE_ROT.y, BASE_ROT.z]}>
      {children}
    </group>
  );
}

/** The phone rises into place once the screen is painted. */
function Intro({ startRef, children }) {
  const ref = useRef();
  useFrame((state) => {
    const t = elapsedSince(state, startRef);
    const k = t < 0 ? 0 : easeOutCubic(clamp01(t / 0.95));
    ref.current.position.y = (1 - k) * -0.7;
    ref.current.rotation.y = (1 - k) * -0.35;
  });
  return <group ref={ref}>{children}</group>;
}

function Phone({ texture }) {
  const bodyGeo = useMemo(() => {
    const b = PHONE.bevel;
    const geo = new THREE.ExtrudeGeometry(roundedRectShape(PHONE.w - 2 * b, PHONE.h - 2 * b, PHONE.r - b), {
      depth: PHONE.d - 2 * b,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 5,
      curveSegments: 18,
    });
    geo.center();
    return geo;
  }, []);
  const glassGeo = useMemo(() => roundedPlaneGeometry(PHONE.w - 0.06, PHONE.h - 0.06, PHONE.r - 0.03, 16), []);
  const screenGeo = useMemo(() => roundedPlaneGeometry(SCREEN.w, SCREEN.h, SCREEN.r, 16), []);
  useEffect(
    () => () => {
      bodyGeo.dispose();
      glassGeo.dispose();
      screenGeo.dispose();
    },
    [bodyGeo, glassGeo, screenGeo],
  );
  return (
    <group>
      <mesh geometry={bodyGeo}>
        <meshPhysicalMaterial color="#1B2138" metalness={0.8} roughness={0.3} clearcoat={0.5} clearcoatRoughness={0.25} />
      </mesh>
      <mesh geometry={glassGeo} position={[0, 0, FRONT_Z + 0.001]}>
        <meshPhysicalMaterial color="#03050C" roughness={0.14} metalness={0} clearcoat={1} clearcoatRoughness={0.05} />
      </mesh>
      <mesh geometry={screenGeo} position={[0, 0, FRONT_Z + 0.002]}>
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh position={[PHONE.w / 2 + 0.006, 1.05, 0]}>
        <boxGeometry args={[0.03, 0.5, 0.07]} />
        <meshPhysicalMaterial color="#262D49" metalness={0.8} roughness={0.32} />
      </mesh>
      <mesh position={[PHONE.w / 2 + 0.006, 0.38, 0]}>
        <boxGeometry args={[0.03, 0.28, 0.07]} />
        <meshPhysicalMaterial color="#262D49" metalness={0.8} roughness={0.32} />
      </mesh>
    </group>
  );
}

function LiftedRing({ index, spec, position, radius, startRef, shadowTex }) {
  const group = useRef();
  const startCap = useRef();
  const endCap = useRef();
  const shadow = useRef();
  const ringMat = useMemo(() => makeRingMaterial(spec.color), [spec.color]);
  const capMat = useMemo(() => makeCapMaterial(spec.color), [spec.color]);
  const torus = useMemo(() => new THREE.TorusGeometry(radius, RING_TUBE, 20, 140), [radius]);
  const track = useMemo(() => new THREE.TorusGeometry(radius, RING_TUBE * 0.8, 12, 120), [radius]);
  const cap = useMemo(() => new THREE.SphereGeometry(RING_TUBE, 20, 14), []);
  useEffect(
    () => () => {
      [ringMat, capMat, torus, track, cap].forEach((x) => x.dispose());
    },
    [ringMat, capMat, torus, track, cap],
  );

  useFrame((state) => {
    const t = elapsedSince(state, startRef);
    const delay = 0.55 + index * 0.12;
    const lift = t < 0 ? 0 : easeOutBack(clamp01((t - delay) / 0.85));
    const fill = t < 0 ? 0 : easeInOutCubic(clamp01((t - delay - 0.3) / 1.35));
    const p = spec.target * fill;
    ringMat.userData.uProgress.value = p;
    const bob = t > 3 ? Math.sin((t - 3) * 1.1 + index * 1.7) * 0.014 : 0;
    group.current.position.z = FRONT_Z + 0.02 + lift * RING_LIFT + bob;
    const showCaps = p > 0.002;
    startCap.current.visible = showCaps;
    endCap.current.visible = showCaps;
    const a = Math.PI / 2 - p * Math.PI * 2;
    endCap.current.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    shadow.current.material.opacity = 0.55 * clamp01(lift);
    shadow.current.scale.setScalar(radius * (2.6 + lift * 0.5));
  });

  return (
    <>
      {/* soft shadow on the screen under the lifted ring */}
      <sprite ref={shadow} position={[position[0], position[1] - 0.03, FRONT_Z + 0.004]}>
        <spriteMaterial map={shadowTex} color="#000000" transparent opacity={0} depthWrite={false} />
      </sprite>
      <group ref={group} position={[position[0], position[1], FRONT_Z + 0.02]}>
        <mesh geometry={track}>
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.05} depthWrite={false} />
        </mesh>
        <mesh geometry={torus} material={ringMat} />
        <mesh ref={startCap} geometry={cap} material={capMat} position={[0, radius, 0]} />
        <mesh ref={endCap} geometry={cap} material={capMat} />
      </group>
    </>
  );
}

/** Aasha: starts as the logo's dot on the screen, lifts off it and breathes. */
function Orb({ from, to, startRef }) {
  const radius = 0.165;
  const mesh = useRef();
  const halo = useRef();
  const hover = useRef(0);
  const mat = useMemo(() => makeOrbMaterial(radius), []);
  const haloMat = useMemo(() => makeHaloMaterial(), []);
  const geo = useMemo(() => new THREE.SphereGeometry(radius, 64, 48), []);
  const haloGeo = useMemo(() => new THREE.SphereGeometry(radius * 2.1, 48, 32), []);
  useEffect(
    () => () => {
      [mat, haloMat, geo, haloGeo].forEach((x) => x.dispose());
    },
    [mat, haloMat, geo, haloGeo],
  );

  useFrame((state, dt) => {
    const t = elapsedSince(state, startRef);
    const visible = t >= 0;
    mesh.current.visible = visible;
    halo.current.visible = visible;
    if (!visible) return;
    const k = easeOutCubic(clamp01((t - 1.5) / 1.2));
    const arc = Math.sin(k * Math.PI);
    const now = state.clock.elapsedTime;
    const float = Math.sin(now * 0.9) * 0.025 * k;
    mesh.current.position.set(
      THREE.MathUtils.lerp(from[0], to[0], k),
      THREE.MathUtils.lerp(from[1], to[1], k) + arc * 0.12 + float,
      THREE.MathUtils.lerp(from[2], to[2], k) + arc * 0.15,
    );
    const breathe = 1 + Math.sin(now * 1.25) * 0.045 * k;
    const s = THREE.MathUtils.lerp(0.08, 1, k) * breathe;
    mesh.current.scale.setScalar(s);
    mat.uniforms.uTime.value = now;
    const g = mat.uniforms.uGlow;
    g.value += (hover.current - g.value) * Math.min(1, dt * 6);
    halo.current.position.copy(mesh.current.position);
    halo.current.scale.setScalar(s * (1 + g.value * 0.25));
    haloMat.uniforms.uStrength.value = (0.5 + g.value * 0.35) * k;
  });

  const pulse = () => {
    hover.current = 1;
    window.setTimeout(() => {
      hover.current = 0;
    }, 700);
  };

  return (
    <>
      <mesh ref={halo} geometry={haloGeo} material={haloMat} />
      <mesh
        ref={mesh}
        geometry={geo}
        material={mat}
        onPointerOver={() => {
          hover.current = 1;
        }}
        onPointerOut={() => {
          hover.current = 0;
        }}
        onPointerDown={pulse}
      />
    </>
  );
}

function Scene({ onReady, onFallback, capture, perfCheck }) {
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);
  const [screen, setScreen] = useState(null);
  const startRef = useRef(null);
  const readyFrames = useRef(0);
  const perf = useRef({ frames: 0, time: 0, done: !perfCheck });
  const glowTex = useMemo(() => makeGlowTexture(), []);

  useEffect(() => {
    let alive = true;
    paintPhoneScreen(TEX_W, TEX_H).then(({ canvas, layout }) => {
      if (!alive) return;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      setScreen({ tex, layout });
    });
    return () => {
      alive = false;
    };
  }, [gl]);
  useEffect(() => () => screen?.tex.dispose(), [screen]);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  useFrame((state, dt) => {
    if (!screen) return;
    if (startRef.current == null) {
      // Capture mode (for the still poster) jumps straight to the settled pose.
      startRef.current = capture ? state.clock.elapsedTime - 30 : state.clock.elapsedTime;
    }
    if (readyFrames.current < 3 && ++readyFrames.current === 3) onReady?.();

    // If this device can't hold a decent frame rate, drop resolution, then give up.
    const p = perf.current;
    if (!p.done && state.clock.elapsedTime - startRef.current > 0.8) {
      p.frames += 1;
      p.time += dt;
      if (p.frames >= 90) {
        p.done = true;
        const fps = p.frames / p.time;
        if (fps < 22) onFallback?.();
        else if (fps < 40) setDpr(1);
      }
    }
  });

  if (!screen) return null;
  const ringPositions = screen.layout.rings.map((r) => screenToLocal(r.u, r.v));
  const ringRadius = screen.layout.ringRadius * SCREEN.w;
  const dot = screenToLocal(screen.layout.dot.u, screen.layout.dot.v);

  return (
    <>
      <StudioEnvironment />
      <ambientLight intensity={0.25} />
      <directionalLight position={[-4, 5, 6]} intensity={2.1} />
      <directionalLight position={[5, 1, -2]} intensity={1.6} color="#5C82FF" />
      <directionalLight position={[-3, -4, 2]} intensity={0.45} color="#17C98F" />
      <Rig interactive={!capture}>
        <Intro startRef={startRef}>
          <Phone texture={screen.tex} />
          {RINGS.map((spec, i) => (
            <LiftedRing
              key={spec.color}
              index={i}
              spec={spec}
              position={ringPositions[i]}
              radius={ringRadius}
              startRef={startRef}
              shadowTex={glowTex}
            />
          ))}
          <Orb
            from={[dot[0], dot[1], FRONT_Z + 0.01]}
            to={[dot[0] - 0.08, SCREEN.h / 2 + 0.3, 0.42]}
            startRef={startRef}
          />
        </Intro>
      </Rig>
    </>
  );
}

export default function HeroScene({ onReady, onFallback }) {
  const wrap = useRef(null);
  const [inView, setInView] = useState(true);
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const capture = params.has("capture");
  const perfCheck = !capture && !params.has("force3d");

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "120px" });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} style={{ position: "absolute", inset: 0 }}>
      <Canvas
        dpr={[1, 1.75]}
        frameloop={inView ? "always" : "never"}
        camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0, 11] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: capture }}
        resize={{ scroll: false }}
        style={{ touchAction: "pan-y" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.setClearColor(0x000000, 0);
          if (capture) window.__txHeroCanvas = gl.domElement;
        }}
      >
        <Framing />
        <Scene onReady={onReady} onFallback={onFallback} capture={capture} perfCheck={perfCheck} />
      </Canvas>
    </div>
  );
}
