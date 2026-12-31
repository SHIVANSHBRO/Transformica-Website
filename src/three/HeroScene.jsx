// The home-page hero in 3D: a phone showing the app's Today screen. The three
// Today rings (Meal, Water, Move) lift out of the screen and fill, and the
// logo's mint dot leaves the app header and flips into Aasha, the AI coach,
// on a glossy badge: she waves now and then, and when you point at her.
// Loaded lazily (see sections/Hero.jsx) so it never delays the first paint.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { paintPhoneScreen } from "./phoneScreen.js";
import { aashaFrame, aashaSvg } from "../art/aashaArt.js";
import { tapHaptic } from "../lib/haptics.js";
import {
  makeCapMaterial,
  makeGlowTexture,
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
  { color: "#F0A84B", target: 1 }, // Meal: one logged closes it
  { color: "#1296C4", target: 0.7 }, // Water: 2.1 of 3 L
  { color: "#2E5CF6", target: 0.724 }, // Move: 7,240 of 10,000 steps
];
const RING_TUBE = 0.036;
const RING_LIFT = 0.058; // higher and the tilt carries them off their icons
const REFILL = { drain: 0.28, fill: 1.15 }; // seconds, when a ring is hovered or tapped
const BADGE = { r: 0.37, depth: 0.08, rim: 0.019 };
// Aasha's wave, as forearm angles over one wave (the same moves as the CSS one)
const WAVE = { seconds: 1.7, every: 7, keys: [-12, -8, -4, 0, 3, 6] };
const WAVE_PATH = [
  [0, 0],
  [0.18, -12],
  [0.37, 6],
  [0.56, -10],
  [0.75, 4],
  [1, 0],
];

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

/** Fits the phone and Aasha into whatever shape the stage is. */
function Framing() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const aspect = size.width / size.height;
    // Phone layout: the stage is short and the phone is meant to rise from its bottom edge.
    const compact = size.height < 540;
    const box = compact ? { cx: 0.02, cy: 0.78, w: 3.0, h: 3.7 } : { cx: 0.12, cy: 0.24, w: 3.1, h: 4.85 };
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(box.h / 2 / tanHalf, box.w / 2 / (tanHalf * aspect));
    camera.position.set(box.cx, box.cy, distance);
    camera.lookAt(box.cx, box.cy, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

/** One damped spring step (semi-implicit Euler). Low damping = a little bounce. */
function springTo(s, target, dt, stiffness, damping) {
  s.v += (stiffness * (target - s.x) - damping * s.v) * dt;
  s.x += s.v * dt;
  return s.x;
}

/**
 * Tilts toward the mouse (computers) or the phone's own tilt (Android), and
 * answers like a real object: hovering lifts the phone toward you and tilts it
 * under the cursor; pressing pushes it in, and it springs back on release.
 */
function Rig({ interactive, touch, children }) {
  const ref = useRef();
  const target = useRef({ x: 0, y: 0 });
  const springs = useRef({
    rx: { x: BASE_ROT.x, v: 0 },
    ry: { x: BASE_ROT.y, v: 0 },
    z: { x: 0, v: 0 },
    s: { x: 1, v: 0 },
  });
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
  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const g = ref.current;
    const sp = springs.current;
    const t = touch.current;
    const hover = interactive && t.hover;
    // Hovered, the side under the cursor dips away, as if you were touching it.
    const ry = BASE_ROT.y + target.current.x * (hover ? 0.1 : 0.2) + (hover ? t.u * 0.3 : 0);
    const rx = BASE_ROT.x + target.current.y * (hover ? 0.05 : 0.1) - (hover ? t.v * 0.2 : 0);
    g.rotation.y = springTo(sp.ry, ry, dt, 90, 13);
    g.rotation.x = springTo(sp.rx, rx, dt, 90, 13);
    g.position.z = springTo(sp.z, t.pressed ? -0.1 : hover ? 0.22 : 0, dt, 240, 14);
    g.scale.setScalar(springTo(sp.s, t.pressed ? 0.972 : hover ? 1.025 : 1, dt, 300, 13));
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

const isMouse = (e) => (e.nativeEvent?.pointerType ?? e.pointerType) !== "touch";

function Phone({ texture, touch, interactive }) {
  const group = useRef();
  const hitPoint = useMemo(() => new THREE.Vector3(), []);
  const handlers = interactive
    ? {
        onPointerOver: (e) => {
          if (!isMouse(e)) return;
          touch.current.hover = true;
          document.body.style.cursor = "pointer";
        },
        onPointerOut: () => {
          touch.current.hover = false;
          touch.current.pressed = false;
          document.body.style.cursor = "";
        },
        onPointerMove: (e) => {
          // Where on the phone the cursor is, from -1 to 1 across and up.
          hitPoint.copy(e.point);
          group.current.worldToLocal(hitPoint);
          touch.current.u = THREE.MathUtils.clamp(hitPoint.x / (PHONE.w / 2), -1, 1);
          touch.current.v = THREE.MathUtils.clamp(hitPoint.y / (PHONE.h / 2), -1, 1);
        },
        onPointerDown: () => {
          touch.current.pressed = true;
          tapHaptic(10);
        },
        onPointerUp: () => {
          touch.current.pressed = false;
        },
      }
    : {};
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
    <group ref={group} {...handlers}>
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

/**
 * One Today ring. After the intro it keeps moving: it sways gently and a glint
 * runs along its arc (staggered across the three rings). Hovering or tapping
 * it lifts it and replays its progress: a quick drain, then it fills back up
 * to its value like a progress bar.
 */
function LiftedRing({ index, spec, position, radius, startRef, shadowTex, touch, interactive }) {
  const group = useRef();
  const startCap = useRef();
  const endCap = useRef();
  const shadow = useRef();
  const clock = useThree((s) => s.clock);
  const me = useRef({ hover: false, boost: 0, refill: -10 });
  const ringMat = useMemo(() => makeRingMaterial(spec.color, index * 0.06), [spec.color, index]);
  const capMat = useMemo(() => makeCapMaterial(spec.color), [spec.color]);
  const torus = useMemo(() => new THREE.TorusGeometry(radius, RING_TUBE, 20, 140), [radius]);
  const track = useMemo(() => new THREE.TorusGeometry(radius, RING_TUBE * 0.8, 12, 120), [radius]);
  const cap = useMemo(() => new THREE.SphereGeometry(RING_TUBE, 20, 14), []);
  const hit = useMemo(() => new THREE.CircleGeometry(radius + RING_TUBE * 3, 40), [radius]);
  useEffect(
    () => () => {
      [ringMat, capMat, torus, track, cap, hit].forEach((x) => x.dispose());
    },
    [ringMat, capMat, torus, track, cap, hit],
  );

  useFrame((state, dt) => {
    const t = elapsedSince(state, startRef);
    const now = state.clock.elapsedTime;
    const m = me.current;
    const delay = 0.55 + index * 0.12;
    const lift = t < 0 ? 0 : easeOutBack(clamp01((t - delay) / 0.85));
    let fill = t < 0 ? 0 : easeInOutCubic(clamp01((t - delay - 0.3) / 1.35));
    const since = now - m.refill;
    if (since < REFILL.drain) fill = 1 - easeInOutCubic(since / REFILL.drain);
    else if (since < REFILL.drain + REFILL.fill) fill = easeInOutCubic((since - REFILL.drain) / REFILL.fill);
    const p = spec.target * fill;
    ringMat.userData.uProgress.value = p;
    // the glint starts once the intro has settled; none in the still poster
    ringMat.userData.uTime.value = interactive ? Math.max(0, t - 3) : 0;
    m.boost += ((m.hover ? 1 : 0) - m.boost) * Math.min(1, dt * 9);
    ringMat.userData.uBoost.value = m.boost;

    const settle = interactive ? clamp01((t - 2.6) / 1.5) : 0;
    const bob = settle * Math.sin(t * 1.1 + index * 1.7) * 0.016;
    const extra = m.boost * 0.14 + (touch.current.hover ? 0.05 : 0);
    group.current.position.z = FRONT_Z + 0.02 + lift * RING_LIFT + bob + extra;
    group.current.rotation.x = settle * Math.sin(t * 0.9 + index * 1.3) * 0.085;
    group.current.rotation.y = settle * Math.cos(t * 0.7 + index * 2.1) * 0.1;
    const showCaps = p > 0.002;
    startCap.current.visible = showCaps;
    endCap.current.visible = showCaps;
    const a = Math.PI / 2 - p * Math.PI * 2;
    endCap.current.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    shadow.current.material.opacity = 0.2 * clamp01(lift);
    shadow.current.scale.setScalar(radius * (2.6 + lift * 0.5));
  });

  return (
    <>
      {/* soft shadow on the screen under the lifted ring */}
      <sprite ref={shadow} position={[position[0], position[1] - 0.03, FRONT_Z + 0.004]}>
        <spriteMaterial map={shadowTex} color="#101733" transparent opacity={0} depthWrite={false} />
      </sprite>
      <group ref={group} position={[position[0], position[1], FRONT_Z + 0.02]}>
        {interactive && (
          <mesh
            geometry={hit}
            onPointerOver={(e) => {
              if (!isMouse(e)) return;
              const m = me.current;
              m.hover = true;
              if (clock.elapsedTime - m.refill > REFILL.drain + REFILL.fill) m.refill = clock.elapsedTime;
            }}
            onPointerOut={() => {
              me.current.hover = false;
            }}
            onClick={() => {
              const m = me.current;
              if (clock.elapsedTime - m.refill > REFILL.drain + REFILL.fill) m.refill = clock.elapsedTime;
              tapHaptic(8);
            }}
          >
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        )}
        <mesh geometry={track}>
          <meshBasicMaterial color="#101733" transparent opacity={0.05} depthWrite={false} />
        </mesh>
        <mesh geometry={torus} material={ringMat} />
        <mesh ref={startCap} geometry={cap} material={capMat} position={[0, radius, 0]} />
        <mesh ref={endCap} geometry={cap} material={capMat} />
      </group>
    </>
  );
}

/** Draws Aasha (art/aashaArt.js) once per wave angle, plus once blinking. */
function loadAashaFrames(width) {
  const frame = aashaFrame("bust");
  const height = Math.round((width * frame.h) / frame.w);
  const poses = [...WAVE.keys.map((wave) => ({ key: `w${wave}`, wave })), { key: "blink", wave: 0, blink: true }];
  const load = ({ key, wave, blink }) =>
    new Promise((resolve) => {
      const { viewBox, markup } = aashaSvg({ id: "hero", framing: "bust", arm: "wave", wave, blink });
      const img = new Image();
      img.onload = () => resolve([key, img]);
      img.onerror = () => resolve([key, null]);
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}">${markup}</svg>`,
      )}`;
    });
  return Promise.all(poses.map(load)).then((entries) => ({
    frames: new Map(entries.filter(([, img]) => img)),
    width,
    height,
    frame,
  }));
}

/** The forearm angle `p` (0–1) of the way through a wave, snapped to a drawn frame. */
function waveKey(p) {
  let i = 1;
  while (i < WAVE_PATH.length - 1 && WAVE_PATH[i][0] < p) i += 1;
  const [t0, a0] = WAVE_PATH[i - 1];
  const [t1, a1] = WAVE_PATH[i];
  const angle = a0 + (a1 - a0) * clamp01((p - t0) / (t1 - t0));
  const nearest = WAVE.keys.reduce((best, k) => (Math.abs(k - angle) < Math.abs(best - angle) ? k : best), 0);
  return `w${nearest}`;
}

/**
 * Aasha on a glossy badge. She starts as the logo's dot on the screen, flips
 * up off it, then floats beside the phone, blinking, and waving every few
 * seconds or whenever she's pointed at or tapped.
 */
function AashaBadge({ art, from, to, startRef, glowTex, interactive }) {
  const group = useRef();
  const coin = useRef();
  const glow = useRef();
  const live = useRef({ hover: 0, hovering: false, wantWave: false, waveAt: -99, nextWave: 0, key: "", pop: { x: 0, v: 0 } });
  const { frame } = art;
  const k = BADGE.r / frame.r; // world units per unit of the drawing
  const plane = {
    w: frame.w * k,
    h: frame.h * k,
    x: (frame.x + frame.w / 2 - frame.cx) * k,
    y: -(frame.y + frame.h / 2 - frame.cy) * k,
  };

  const { canvas, tex } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = art.width;
    c.height = art.height;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return { canvas: c, tex: t };
  }, [art]);
  const coinGeo = useMemo(() => new THREE.CylinderGeometry(BADGE.r, BADGE.r, BADGE.depth, 72).rotateX(Math.PI / 2), []);
  const rimGeo = useMemo(() => new THREE.TorusGeometry(BADGE.r, BADGE.rim, 16, 96), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(plane.w, plane.h), [plane.w, plane.h]);
  useEffect(
    () => () => {
      [tex, coinGeo, rimGeo, planeGeo].forEach((x) => x.dispose());
    },
    [tex, coinGeo, rimGeo, planeGeo],
  );

  const draw = (key) => {
    const img = art.frames.get(key) ?? art.frames.get("w0");
    if (!img || live.current.key === key) return;
    live.current.key = key;
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    tex.needsUpdate = true;
  };

  const wave = (now) => {
    const l = live.current;
    if (now - l.waveAt > WAVE.seconds) l.waveAt = now;
  };

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const l = live.current;
    const t = elapsedSince(state, startRef);
    const visible = t >= 0;
    group.current.visible = visible;
    glow.current.visible = visible;
    if (!visible) return;
    const now = state.clock.elapsedTime;
    const land = easeOutCubic(clamp01((t - 1.45) / 1.25));
    const arc = Math.sin(land * Math.PI);
    const float = Math.sin(now * 0.9) * 0.03 * land;
    group.current.position.set(
      THREE.MathUtils.lerp(from[0], to[0], land),
      THREE.MathUtils.lerp(from[1], to[1], land) + arc * 0.18 + float,
      THREE.MathUtils.lerp(from[2], to[2], land) + arc * 0.25,
    );
    l.hover += ((l.hovering ? 1 : 0) - l.hover) * Math.min(1, dt * 8);
    const pop = springTo(l.pop, 0, dt, 260, 14);
    const breathe = 1 + Math.sin(now * 1.25) * 0.012 * land;
    group.current.scale.setScalar(THREE.MathUtils.lerp(0.1, 1, land) * breathe * (1 + l.hover * 0.06 + pop));
    // one full flip on the way up, then she turns a little toward the viewer
    coin.current.rotation.y = (1 - land) * Math.PI * 2 + 0.32 + Math.sin(now * 0.7) * 0.05 * land;
    coin.current.rotation.x = -0.04 + Math.sin(now * 0.55) * 0.03 * land;
    glow.current.position.copy(group.current.position);
    glow.current.position.z -= 0.08;
    glow.current.scale.setScalar(BADGE.r * 3.1 * land * (1 + l.hover * 0.1));
    glow.current.material.opacity = (0.3 + l.hover * 0.2) * land;

    if (land >= 1 && l.nextWave === 0) l.nextWave = now + 0.4;
    if (interactive && ((l.nextWave && now >= l.nextWave) || (l.wantWave && land >= 1))) {
      wave(now);
      l.nextWave = now + WAVE.every;
    }
    l.wantWave = false;
    const p = (now - l.waveAt) / WAVE.seconds;
    const blinking = now % 4.2 > 4.07;
    draw(p >= 0 && p < 1 ? waveKey(p) : blinking && interactive ? "blink" : "w0");
  });

  const handlers = interactive
    ? {
        onPointerOver: (e) => {
          e.stopPropagation();
          live.current.hovering = true;
          document.body.style.cursor = "pointer";
          live.current.wantWave = true;
        },
        onPointerOut: () => {
          live.current.hovering = false;
          document.body.style.cursor = "";
        },
        onPointerDown: (e) => {
          e.stopPropagation();
          live.current.pop.v += 1.6;
          live.current.wantWave = true;
          tapHaptic(8);
        },
      }
    : {};

  return (
    <>
      <sprite ref={glow}>
        <spriteMaterial map={glowTex} color="#2BE0A6" transparent opacity={0} depthWrite={false} />
      </sprite>
      <group ref={group}>
        <group ref={coin} {...handlers}>
          <mesh geometry={coinGeo}>
            <meshPhysicalMaterial color="#2A4FD6" metalness={0.3} roughness={0.32} clearcoat={1} clearcoatRoughness={0.12} />
          </mesh>
          <mesh geometry={rimGeo} position={[0, 0, BADGE.depth / 2]}>
            <meshPhysicalMaterial color="#EAF1FF" metalness={0.65} roughness={0.2} clearcoat={1} clearcoatRoughness={0.1} />
          </mesh>
          <mesh geometry={planeGeo} position={[plane.x, plane.y, BADGE.depth / 2 + 0.004]} renderOrder={2}>
            <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </>
  );
}

function Scene({ onReady, onFallback, capture, perfCheck }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const setDpr = useThree((s) => s.setDpr);
  const [screen, setScreen] = useState(null);
  const [compiled, setCompiled] = useState(false);
  const startRef = useRef(null);
  const readyFrames = useRef(0);
  const perf = useRef({ dts: [], done: !perfCheck });
  const glowTex = useMemo(() => makeGlowTexture(), []);
  // shared by the phone and its rings: is the mouse over it, is it pressed, where
  const touch = useRef({ hover: false, pressed: false, u: 0, v: 0 });
  const interactive = !capture;

  useEffect(() => {
    const release = () => {
      touch.current.pressed = false;
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      document.body.style.cursor = "";
    };
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([paintPhoneScreen(TEX_W, TEX_H), loadAashaFrames(640)]).then(([{ canvas, layout }, aasha]) => {
      if (!alive) return;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      setScreen({ tex, layout, aasha });
    });
    return () => {
      alive = false;
    };
  }, [gl]);
  useEffect(() => () => screen?.tex.dispose(), [screen]);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  // Compile every shader (and upload the screen) before the intro starts, while
  // the still poster is showing, in the background where the browser allows it.
  // Left to compile as each object first appeared, they froze the intro for a
  // second or more on integrated graphics. This runs after StudioEnvironment's
  // effect, so the shaders are built for the reflections they'll render with.
  useEffect(() => {
    if (!screen) return undefined;
    let alive = true;
    const done = () => alive && setCompiled(true);
    gl.initTexture(screen.tex);
    const compiling = gl.compileAsync ? gl.compileAsync(scene, camera) : Promise.resolve(gl.compile(scene, camera));
    compiling.then(done, done);
    return () => {
      alive = false;
    };
  }, [screen, gl, scene, camera]);

  useFrame((state, dt) => {
    if (!screen || !compiled) return;
    if (startRef.current == null) {
      // Capture mode (for the still poster) jumps straight to the settled pose.
      startRef.current = capture ? state.clock.elapsedTime - 30 : state.clock.elapsedTime;
    }
    if (readyFrames.current < 3 && ++readyFrames.current === 3) onReady?.();

    // If this device can't hold a decent frame rate, drop resolution, then give up.
    // Judged on the median frame, so a one-off hitch (another section loading, a
    // busy tab) can't make a fast computer look slow and swap the 3D for the poster.
    const p = perf.current;
    if (!p.done && state.clock.elapsedTime - startRef.current > 0.8) {
      p.dts.push(dt);
      if (p.dts.length >= 90) {
        p.done = true;
        const sorted = [...p.dts].sort((a, b) => a - b);
        const fps = 1 / Math.max(sorted[sorted.length >> 1], 1e-3);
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
      {/* hidden until compiled: drawing it would compile the shaders on the spot */}
      <group visible={compiled}>
        <Rig interactive={interactive} touch={touch}>
          <Intro startRef={startRef}>
            <Phone texture={screen.tex} touch={touch} interactive={interactive} />
            {RINGS.map((spec, i) => (
              <LiftedRing
                key={spec.color}
                index={i}
                spec={spec}
                position={ringPositions[i]}
                radius={ringRadius}
                startRef={startRef}
                shadowTex={glowTex}
                touch={touch}
                interactive={interactive}
              />
            ))}
            <AashaBadge
              art={screen.aasha}
              from={[dot[0], dot[1], FRONT_Z + 0.01]}
              to={[-SCREEN.w / 2 + 0.08, SCREEN.h / 2 + 0.16, 0.55]}
              startRef={startRef}
              glowTex={glowTex}
              interactive={interactive}
            />
          </Intro>
        </Rig>
      </group>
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
