// The App page's 3D objects, one per section, in a single scene. Only the
// active section's object is shown; it springs in and the others spring out.
//   today  → the three Today rings, filling with the phone's numbers
//   food   → "Say it": a microphone that hears you; "Photo": an instant camera
//            that clicks and prints the thali; the other ways to log: a snack
//            pack with a scanning barcode laser
//   body   → the nutrient radar as a glowing 3D star that reshapes
//   move   → a hill with the winding road to 10,000 steps
//   coach  → two chat bubbles, yours and the coach's, taking turns
//   score  → the week's score as a globe, its four quarters filling
//   habits → a rank medal that flips from Student to Lifter
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NUTRIENTS, TARGETS } from "../app/data.js";
import { makeCapMaterial, makeRingMaterial, roundedPlaneGeometry } from "./materials.js";
import { PICS } from "../app/AppIcon.jsx";
import thali from "../assets/thali/thali.webp";

const clamp01 = (v) => Math.min(1, Math.max(0, v));

function springTo(s, target, dt, k = 120, c = 13) {
  s.v += (k * (target - s.x) - c * s.v) * dt;
  s.x += s.v * dt;
  return s.x;
}

function canvasTexture(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function useDispose(...items) {
  useEffect(() => () => items.forEach((x) => x?.dispose?.()), items); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Springs its children in when `on`, out when not (and hides them once gone). */
function Show({ on, children }) {
  const g = useRef();
  const s = useRef({ x: on ? 1 : 0, v: 0 });
  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const k = springTo(s.current, on ? 1 : 0, dt, 150, 15);
    g.current.visible = k > 0.02;
    g.current.scale.setScalar(Math.max(0.001, k));
    g.current.rotation.y = (1 - Math.min(1, k)) * -0.8;
  });
  return <group ref={g}>{children}</group>;
}

/** Gentle float + slow sway, so nothing ever sits dead still. */
function Float({ speed = 1, amp = 0.06, sway = 0.12, children }) {
  const g = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime * speed;
    g.current.position.y = Math.sin(t * 0.9) * amp;
    g.current.rotation.y = Math.sin(t * 0.45) * sway;
  });
  return <group ref={g}>{children}</group>;
}

/* ─── today: rings ───────────────────────────────────────────────────── */
const fmt = (n) => Math.round(n).toLocaleString("en-IN");
const RING_META = [
  { id: "meal", label: "Meal", color: "#F0A84B", phase: 0, picture: "meal" },
  { id: "water", label: "Water", color: "#1296C4", phase: 0.06, picture: "water" },
  { id: "move", label: "Move", color: "#2E5CF6", phase: 0.12, picture: "steps" },
];

/* what sits inside each ring ─────────────────────────────────────────── */

/** One of the app's own icons, on a canvas. `paint` draws it; `draw()` paints it again. */
function useIcon(name, paint) {
  const icon = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const img = new Image();
    const me = {
      tex,
      draw: () => {
        if (!img.complete || !img.naturalWidth) return;
        const g = c.getContext("2d");
        g.clearRect(0, 0, 256, 256);
        paint(g, img);
        tex.needsUpdate = true;
      },
    };
    img.onload = me.draw;
    img.src = PICS[name];
    return me;
  }, [name, paint]);
  useDispose(icon.tex);
  return icon;
}
const whole = (g, img) => g.drawImage(img, 0, 0, 256, 256);

/** The meal ring: the app's plate, rocking a little. */
function MealPicture() {
  const { tex } = useIcon("meal", whole);
  const mesh = useRef();
  useFrame((state) => {
    mesh.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.1) * 0.07;
  });
  return (
    <mesh ref={mesh} position={[0, 0, 0.03]}>
      <planeGeometry args={[0.62, 0.62]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** The water ring: the app's drop, which fills as the ring does (redrawn while it moves). */
function WaterDrop({ progress }) {
  const st = useRef({ level: 0, drawn: -1 });
  const paint = useMemo(
    () => (g, img) => {
      const top = 230 - 211 * st.current.level; // the drop runs from 19 to 230 on the canvas
      g.globalAlpha = 0.26;
      g.drawImage(img, 0, 0, 256, 256);
      g.globalAlpha = 1;
      g.save();
      g.beginPath();
      g.rect(0, top, 256, 256 - top);
      g.clip();
      g.drawImage(img, 0, 0, 256, 256);
      g.restore();
    },
    [],
  );
  const icon = useIcon("water", paint);
  const mesh = useRef();
  useFrame((state, raw) => {
    const m = st.current;
    m.level += (clamp01(progress) - m.level) * Math.min(1, Math.min(raw, 1 / 30) * 2.2);
    if (Math.abs(m.level - m.drawn) > 0.003) {
      icon.draw();
      m.drawn = m.level;
    }
    const k = Math.sin(state.clock.elapsedTime * 1.6) * 0.025;
    mesh.current.scale.set(1 + k, 1 - k, 1);
  });
  return (
    <mesh ref={mesh} position={[0, 0.01, 0.03]}>
      <planeGeometry args={[0.64, 0.64]} />
      <meshBasicMaterial map={icon.tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Speed lines behind the shoe while its heel is up. */
function speedLinesTexture() {
  return canvasTexture(128, 128, (g) => {
    g.strokeStyle = "#FFFFFF";
    g.lineCap = "round";
    [[70, 36, 30], [84, 60, 46], [70, 84, 30]].forEach(([x, y, len]) => {
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - len, y);
      g.stroke();
    });
  });
}

/** The move ring: a running shoe that steps, heel to toe. */
function ShoeStep() {
  const { tex: shoe } = useIcon("steps", whole);
  const lines = useMemo(() => speedLinesTexture(), []);
  const geo = useMemo(() => new THREE.PlaneGeometry(0.64, 0.64), []);
  const lineGeo = useMemo(() => new THREE.PlaneGeometry(0.22, 0.22), []);
  useDispose(lines, geo, lineGeo);
  const pivot = useRef();
  const trail = useRef();
  useFrame((state) => {
    // a step every ~1.2 s: the heel peels up, pauses, and lands
    const t = (state.clock.elapsedTime % 1.2) / 1.2;
    const lift = Math.sin(Math.min(1, t / 0.6) * Math.PI);
    pivot.current.rotation.z = lift * 0.32;
    pivot.current.position.y = -0.14 + lift * 0.035;
    trail.current.material.opacity = lift * 0.6;
    trail.current.position.x = -0.33 - lift * 0.04;
  });
  return (
    <group position={[0, 0, 0.03]}>
      {/* the pivot sits under the toe, so the heel is what rises */}
      <group ref={pivot} position={[0.25, -0.14, 0]}>
        <mesh geometry={geo} position={[-0.28, 0.2, 0]}>
          <meshBasicMaterial map={shoe} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <mesh ref={trail} geometry={lineGeo} position={[-0.33, 0.02, 0]}>
        <meshBasicMaterial map={lines} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** The fitness test's Recover ring: a crescent moon and two stars. */
function MoonPicture() {
  const tex = useMemo(
    () =>
      canvasTexture(256, 256, (g) => {
        g.fillStyle = "#9CC3FF";
        g.beginPath();
        g.arc(120, 132, 90, 0, Math.PI * 2);
        g.fill();
        g.globalCompositeOperation = "destination-out";
        g.beginPath();
        g.arc(162, 98, 82, 0, Math.PI * 2);
        g.fill();
        g.globalCompositeOperation = "source-over";
        // two four-point sparkles
        g.fillStyle = "#E4EEFF";
        [[196, 168, 22], [214, 104, 14]].forEach(([x, y, r]) => {
          g.beginPath();
          for (let i = 0; i < 8; i++) {
            const rr = i % 2 ? r * 0.28 : r;
            const an = (i / 8) * Math.PI * 2 - Math.PI / 2;
            g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr);
          }
          g.closePath();
          g.fill();
        });
      }),
    [],
  );
  const geo = useMemo(() => new THREE.PlaneGeometry(0.6, 0.6), []);
  useDispose(tex, geo);
  return (
    <mesh geometry={geo} position={[0, 0, 0.03]}>
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function RingPicture({ kind, progress }) {
  if (kind === "meal") return <MealPicture />;
  if (kind === "water") return <WaterDrop progress={progress} />;
  if (kind === "steps") return <ShoeStep />;
  if (kind === "moon") return <MoonPicture />;
  return null;
}

/** Name and live value under a ring, drawn crisp on a canvas. */
function ringLabel(title, value) {
  return canvasTexture(512, 160, (g, w) => {
    g.textAlign = "center";
    g.fillStyle = "#FFFFFF";
    g.font = '600 60px "Sora Variable", Sora, sans-serif';
    g.fillText(title, w / 2, 64);
    g.fillStyle = "#A3ABCB";
    g.font = '700 44px "Manrope Variable", Manrope, sans-serif';
    g.fillText(value, w / 2, 130);
  });
}

/**
 * One Today ring. It fills slowly and steadily toward its value (a couple of
 * seconds for a full ring), lifts and glows on hover, and pulses when tapped.
 */
function TodayRing({ meta, progress, value, position, onRing }) {
  const R = 0.6;
  const tube = 0.1;
  const mat = useMemo(() => makeRingMaterial(meta.color, meta.phase), [meta.color, meta.phase]);
  const cap = useMemo(() => makeCapMaterial(meta.color), [meta.color]);
  const torus = useMemo(() => new THREE.TorusGeometry(R, tube, 24, 160), []);
  const track = useMemo(() => new THREE.TorusGeometry(R, tube * 0.78, 12, 120), []);
  const capGeo = useMemo(() => new THREE.SphereGeometry(tube, 20, 14), []);
  const hitGeo = useMemo(() => new THREE.CircleGeometry(R + tube * 2, 40), []);
  const label = useMemo(() => ringLabel(meta.label, value), [meta.label, value]);
  useDispose(mat, cap, torus, track, capGeo, hitGeo);
  useEffect(() => () => label.dispose(), [label]);
  const lift = useRef();
  const start = useRef();
  const end = useRef();
  const st = useRef({ shown: 0, hover: 0, hoverK: 0, pulse: 0 });
  useFrame((state, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const m = st.current;
    // slow, steady progress: a constant pace plus a gentle ease at the end
    const target = clamp01(progress);
    const diff = target - m.shown;
    const stepBy = Math.min(Math.abs(diff), dt * (0.32 + Math.abs(diff) * 0.9));
    m.shown += Math.sign(diff) * stepBy;
    const p = m.shown;
    mat.userData.uProgress.value = p;
    mat.userData.uTime.value = state.clock.elapsedTime;
    const a = Math.PI / 2 - p * Math.PI * 2;
    end.current.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
    // an empty ring shows just its track, not a lone cap
    end.current.visible = p > 0.01;
    start.current.visible = p > 0.01;
    m.hoverK += (m.hover - m.hoverK) * Math.min(1, dt * 8);
    m.pulse = Math.max(0, m.pulse - dt * 2.4);
    const bump = Math.sin(Math.min(1, m.pulse) * Math.PI) * 0.12;
    lift.current.position.z = m.hoverK * 0.22;
    lift.current.scale.setScalar(1 + m.hoverK * 0.05 + bump);
    mat.userData.uBoost.value = Math.max(m.hoverK, m.pulse);
  });
  const handlers = onRing
    ? {
        onPointerOver: (e) => {
          e.stopPropagation();
          st.current.hover = 1;
          document.body.style.cursor = "pointer";
        },
        onPointerOut: () => {
          st.current.hover = 0;
          document.body.style.cursor = "";
        },
        onClick: (e) => {
          e.stopPropagation();
          st.current.pulse = 1;
          onRing(meta.id);
        },
      }
    : {};
  return (
    <group position={position}>
      <group ref={lift}>
        <mesh geometry={hitGeo} {...handlers}>
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
        <mesh geometry={track}>
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.08} depthWrite={false} />
        </mesh>
        <mesh geometry={torus} material={mat} />
        <mesh ref={start} geometry={capGeo} material={cap} position={[0, R, 0]} />
        <mesh ref={end} geometry={capGeo} material={cap} />
        <RingPicture kind={meta.picture} progress={progress} />
      </group>
      <mesh position={[0, -R - 0.5, 0.05]}>
        <planeGeometry args={[1.95, 0.61]} />
        <meshBasicMaterial map={label} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** How much room a row of rings and their labels takes, before scaling. */
const ROW_BOUNDS = { w: 5.7, h: 2.4 };

/** text: optional { meal: [name, value], … } to relabel the rings (the fitness test uses Eat / Recover / Move). */
function RingsObject({ meals, kcal, water, steps, layout = "column", onRing, text }) {
  const values = {
    // one meal logged closes the ring, as it does in the app; the fitness test fills it bit by bit
    meal: meals === undefined ? [kcal / TARGETS.kcal, ""] : [Math.min(1, meals), `${meals} logged`],
    water: [water / TARGETS.water, `${water.toFixed(1)} / ${TARGETS.water} L`],
    move: [steps / TARGETS.steps, `${fmt(steps)} steps`],
  };
  const column = layout === "column";
  // room for each name and value under its ring
  const pos = (i) => (column ? [0, 2.55 - i * 2.3, 0] : [(i - 1) * 1.95, 0.3, 0]);
  useEffect(() => () => {
    document.body.style.cursor = "";
  }, []);
  return (
    <Float sway={0.1} amp={0.04}>
      <group rotation={column ? [0.06, 0.32, 0] : [0.1, 0, 0]}>
        {RING_META.map((m, i) => (
          <TodayRing
            key={m.id}
            meta={text?.[m.id] ? { ...m, label: text[m.id][0], picture: text[m.id][2] ?? m.picture } : m}
            progress={values[m.id][0]}
            value={text?.[m.id]?.[1] ?? values[m.id][1]}
            position={pos(i)}
            onRing={onRing}
          />
        ))}
      </group>
    </Float>
  );
}

/* ─── food: the microphone ───────────────────────────────────────────── */
const BARS = [-1.54, -1.28, -1.02, 1.02, 1.28, 1.54]; // x of the sound bars, either side of it

function grilleTexture() {
  const t = canvasTexture(128, 128, (g) => {
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#8E9AC4";
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        g.beginPath();
        g.arc(x * 16 + (y % 2 ? 12 : 4), y * 16 + 8, 4.6, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 4);
  return t;
}

/** A desk microphone: its light pulses and the bars beside it move while someone speaks, then rest. */
function MicObject() {
  const parts = useMemo(() => {
    const grille = grilleTexture();
    return {
      grille,
      head: new THREE.CapsuleGeometry(0.5, 0.62, 12, 48),
      band: new THREE.TorusGeometry(0.505, 0.045, 16, 64),
      cradle: new THREE.TorusGeometry(0.76, 0.06, 16, 64, Math.PI),
      stem: new THREE.CylinderGeometry(0.06, 0.06, 0.5, 24),
      foot: new THREE.CylinderGeometry(0.52, 0.6, 0.13, 64),
      bar: new THREE.CapsuleGeometry(0.075, 0.5, 6, 18),
      mesh: new THREE.MeshPhysicalMaterial({ map: grille, color: "#E9EEFF", metalness: 0.45, roughness: 0.36, clearcoat: 0.5 }),
      blue: new THREE.MeshPhysicalMaterial({ color: "#2E5CF6", metalness: 0.2, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.18 }),
      light: new THREE.MeshPhysicalMaterial({ color: "#17C98F", emissive: "#17C98F", emissiveIntensity: 0.4, roughness: 0.3 }),
      sound: new THREE.MeshPhysicalMaterial({ color: "#17C98F", emissive: "#0B7F5A", emissiveIntensity: 0.4, roughness: 0.28, clearcoat: 1 }),
    };
  }, []);
  useDispose(...Object.values(parts));
  const bars = useRef([]);
  useFrame((state) => {
    const now = state.clock.elapsedTime;
    // speaks for about three seconds, rests for one
    const speak = THREE.MathUtils.smoothstep(Math.sin((now / 4.2) * Math.PI * 2 + 0.6), -0.72, -0.4);
    BARS.forEach((_, i) => {
      const beat = 0.5 + 0.5 * Math.sin(now * (5.2 + i * 0.9) + i * 1.7);
      bars.current[i]?.scale.set(1, 0.32 + speak * beat * 1.15, 1);
    });
    parts.light.emissiveIntensity = 0.35 + speak * (0.55 + 0.35 * Math.sin(now * 9));
  });
  return (
    <Float sway={0.22}>
      <group position={[0, 0.25, 0]} rotation={[0.08, 0.16, -0.05]}>
        <mesh geometry={parts.head} material={parts.mesh} position={[0, 0.36, 0]} />
        <mesh geometry={parts.band} material={parts.light} position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={parts.cradle} material={parts.blue} position={[0, 0.2, 0]} rotation={[0, 0, Math.PI]} />
        <mesh geometry={parts.stem} material={parts.blue} position={[0, -0.8, 0]} />
        <mesh geometry={parts.foot} material={parts.blue} position={[0, -1.1, 0]} />
        {BARS.map((x, i) => (
          <mesh key={x} ref={(el) => { bars.current[i] = el; }} geometry={parts.bar} material={parts.sound} position={[x, 0.36, 0]} />
        ))}
      </group>
    </Float>
  );
}

/* ─── coach: two chat bubbles ────────────────────────────────────────── */
const BUBBLE = { w: 2.1, h: 0.98, d: 0.24 };

function bubbleFace(mine) {
  return canvasTexture(640, 298, (g) => {
    const ink = mine ? "#FFFFFF" : "#0E1330";
    const soft = mine ? "#DDE6FF" : "#545C82";
    if (mine) {
      g.fillStyle = "rgba(255,255,255,.2)";
      g.beginPath();
      g.roundRect(44, 60, 178, 178, 40);
      g.fill();
      g.fillStyle = "#FFFFFF"; // play
      g.beginPath();
      g.moveTo(110, 106);
      g.lineTo(110, 192);
      g.lineTo(180, 149);
      g.closePath();
      g.fill();
    } else {
      const fill = g.createLinearGradient(44, 60, 222, 238);
      fill.addColorStop(0, "#2450E0");
      fill.addColorStop(1, "#0A7A56");
      g.fillStyle = fill;
      g.beginPath();
      g.arc(133, 149, 89, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#FFFFFF"; // a person
      g.lineWidth = 11;
      g.lineCap = "round";
      g.beginPath();
      g.arc(133, 122, 27, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(133, 222, 52, Math.PI * 1.17, Math.PI * 1.83);
      g.stroke();
    }
    g.fillStyle = ink;
    g.font = '700 50px "Sora Variable", Sora, sans-serif';
    g.fillText(mine ? "Back squat" : "Good depth", 258, 136);
    g.fillStyle = soft;
    g.font = '700 38px "Manrope Variable", Manrope, sans-serif';
    g.fillText(mine ? "45 kg × 8" : "Slower going down", 258, 198, 332);
  });
}

function ChatObject() {
  const parts = useMemo(() => {
    const both = [true, false].map((mine) => {
      const face = bubbleFace(mine);
      return [face, new THREE.MeshBasicMaterial({ map: face, transparent: true, depthWrite: false, toneMapped: false }), new THREE.MeshPhysicalMaterial({ color: mine ? "#2E5CF6" : "#F7F9FF", roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25 })];
    });
    return { box: new RoundedBoxGeometry(BUBBLE.w, BUBBLE.h, BUBBLE.d, 6, 0.12), tail: new THREE.ConeGeometry(0.17, 0.36, 4), plane: new THREE.PlaneGeometry(BUBBLE.w, BUBBLE.h), mine: both[0], theirs: both[1] };
  }, []);
  useDispose(parts.box, parts.tail, parts.plane, ...parts.mine, ...parts.theirs);
  const groups = useRef([]);
  useFrame((state) => {
    // yours comes forward, then the coach's
    const turn = Math.sin(state.clock.elapsedTime * 1.15);
    [turn, -turn].forEach((k, i) => {
      const g = groups.current[i];
      if (!g) return;
      const near = THREE.MathUtils.smoothstep(k, -0.35, 0.55);
      g.position.z = near * 0.42;
      g.scale.setScalar(0.94 + near * 0.1);
    });
  });
  const bubble = (i, [, words, body], x, y, side) => (
    <group ref={(el) => { groups.current[i] = el; }} position={[x, y, 0]}>
      <mesh geometry={parts.box} material={body} />
      <mesh geometry={parts.tail} material={body} position={[side * (BUBBLE.w / 2 - 0.28), -BUBBLE.h / 2 - 0.06, 0]} rotation={[0, Math.PI / 4, side * Math.PI + side * 0.42]} />
      <mesh geometry={parts.plane} material={words} position={[0, 0, BUBBLE.d / 2 + 0.006]} />
    </group>
  );
  return (
    <Float sway={0.2}>
      <group rotation={[0.06, 0.26, -0.03]}>
        {bubble(0, parts.mine, 0.18, 0.72, 1)}
        {bubble(1, parts.theirs, -0.18, -0.72, -1)}
      </group>
    </Float>
  );
}

/* ─── score: the week's globe ────────────────────────────────────────── */
const ORBIT = 1.18;
const QUARTERS = [
  { color: "#17C98F", icon: "protein" },
  { color: "#5D8BFF", icon: "workout" },
  { color: "#1FB6E8", icon: "water" },
  { color: "#A98BFF", icon: "sleep" },
];
const ARC = Math.PI / 2 - 0.26;
const ARC_STEPS = 48;

class Arc extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) {
    const a = Math.PI / 2 - 0.13 - t * ARC; // clockwise from the top
    return target.set(Math.cos(a) * ORBIT, Math.sin(a) * ORBIT, 0);
  }
}

/** One quarter: its track, the part that's filled, and its picture on a coin outside the ring. */
function Quarter({ q, i, shared }) {
  const { tex } = useIcon(q.icon, whole);
  // each has its own tube, as each shows a different length of it
  const own = useMemo(
    () => ({ tube: new THREE.TubeGeometry(new Arc(), ARC_STEPS, 0.095, 16), mat: makeCapMaterial(q.color), pic: new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }) }),
    [q.color, tex],
  );
  useDispose(own.tube, own.mat, own.pic);
  const tip = useRef();
  const coin = useRef();
  const per = own.tube.index.count / ARC_STEPS;
  useFrame((state) => {
    // the four fill one after another, hold, then start a new week
    const t = (state.clock.elapsedTime % 9.5) / 9.5;
    const fill = THREE.MathUtils.smoothstep(t, 0.02 + i * 0.13, 0.15 + i * 0.13) * (1 - THREE.MathUtils.smoothstep(t, 0.93, 1));
    const steps = Math.max(1, Math.round(fill * ARC_STEPS));
    own.tube.setDrawRange(0, steps * per);
    shared.curve.getPoint(steps / ARC_STEPS, tip.current.position);
    const pop = 1 + 0.14 * Math.sin(Math.min(1, Math.max(0, (t - 0.13 - i * 0.13) / 0.05)) * Math.PI);
    coin.current.scale.setScalar(pop);
  });
  const turn = -i * (Math.PI / 2);
  const a = Math.PI / 4 - i * (Math.PI / 2);
  return (
    <>
      <group rotation={[0, 0, turn]}>
        <mesh geometry={shared.track} material={shared.dim} />
        <mesh geometry={own.tube} material={own.mat} />
        <mesh geometry={shared.cap} material={own.mat} position={shared.from} />
        <mesh ref={tip} geometry={shared.cap} material={own.mat} />
      </group>
      <group ref={coin} position={[Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0.16]}>
        <mesh geometry={shared.coin} material={shared.white} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={shared.pic} material={own.pic} position={[0, 0, 0.085]} />
      </group>
    </>
  );
}

function ScoreObject() {
  const shared = useMemo(() => {
    const curve = new Arc();
    return {
      curve,
      from: curve.getPoint(0),
      track: new THREE.TubeGeometry(curve, ARC_STEPS, 0.07, 12),
      cap: new THREE.SphereGeometry(0.095, 18, 14),
      ball: new THREE.SphereGeometry(0.84, 64, 48),
      coin: new THREE.CylinderGeometry(0.33, 0.33, 0.12, 48),
      pic: new THREE.PlaneGeometry(0.44, 0.44),
      star: new THREE.PlaneGeometry(0.8, 0.8),
      dim: new THREE.MeshPhysicalMaterial({ color: "#2B3566", roughness: 0.5 }),
      white: new THREE.MeshPhysicalMaterial({ color: "#F7F9FF", roughness: 0.34, clearcoat: 0.7 }),
      globe: new THREE.MeshPhysicalMaterial({ color: "#4B45D6", emissive: "#2A2392", emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12 }),
    };
  }, []);
  useDispose(...Object.values(shared).filter((x) => x.dispose));
  const { tex } = useIcon("report", whole);
  const g = useRef();
  useFrame((state) => {
    g.current.rotation.y = 0.08 + Math.sin(state.clock.elapsedTime * 0.6) * 0.14;
  });
  return (
    <Float sway={0}>
      <group ref={g}>
        <mesh geometry={shared.ball} material={shared.globe} />
        <mesh geometry={shared.star} position={[0, 0, 0.86]}>
          <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
        </mesh>
        {QUARTERS.map((q, i) => (
          <Quarter key={q.icon} q={q} i={i} shared={shared} />
        ))}
      </group>
    </Float>
  );
}

/* ─── food: pack + laser ─────────────────────────────────────────────── */
function PackObject() {
  const geo = useMemo(() => new RoundedBoxGeometry(1.55, 2.15, 0.34, 5, 0.13), []);
  const front = useMemo(
    () =>
      canvasTexture(512, 710, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, "#1C6B5A");
        grad.addColorStop(1, "#0E2E4F");
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(255,255,255,.08)";
        g.beginPath();
        g.moveTo(w * 0.55, 0);
        g.lineTo(w, 0);
        g.lineTo(w, h * 0.55);
        g.closePath();
        g.fill();
        g.fillStyle = "#FFFFFF";
        g.font = '600 74px "Sora Variable", Sora, sans-serif';
        g.fillText("Protein", 46, 150);
        g.fillText("bar", 46, 232);
        g.fillStyle = "#5EE6B8";
        const chipY = 280;
        g.beginPath();
        g.roundRect(46, chipY, 250, 62, 31);
        g.fill();
        g.fillStyle = "#052419";
        g.font = '700 32px "Manrope Variable", Manrope, sans-serif';
        g.fillText("20 g protein", 68, chipY + 42);
        // barcode label
        g.fillStyle = "#FFFFFF";
        g.beginPath();
        g.roundRect(46, 450, w - 92, 200, 18);
        g.fill();
        let x = 76;
        let seed = 9;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        g.fillStyle = "#0E1330";
        while (x < w - 80) {
          const bw = 3 + Math.floor(rnd() * 3) * 3;
          g.fillRect(x, 476, bw, 120);
          x += bw + 3 + Math.floor(rnd() * 3) * 3;
        }
        g.font = '600 22px "Manrope Variable", Manrope, sans-serif';
        g.fillText("8 901234 567890", 120, 628);
      }),
    [],
  );
  const mats = useMemo(() => {
    const side = new THREE.MeshPhysicalMaterial({ color: "#174A55", roughness: 0.35, metalness: 0.2, clearcoat: 0.8 });
    const face = new THREE.MeshPhysicalMaterial({ map: front, roughness: 0.32, metalness: 0.05, clearcoat: 0.9, clearcoatRoughness: 0.2 });
    return [side, side, side, side, face, side];
  }, [front]);
  useDispose(geo, front, ...mats);
  const laser = useRef();
  const glow = useRef();
  useFrame((state) => {
    // sweep down and up across the barcode area
    const t = (Math.sin(state.clock.elapsedTime * 2.4) + 1) / 2;
    const y = -0.42 - t * 0.48;
    laser.current.position.y = y;
    glow.current.position.y = y;
    glow.current.material.opacity = 0.35 + 0.25 * Math.sin(state.clock.elapsedTime * 9) ** 2;
  });
  return (
    <Float sway={0.25}>
      <group rotation={[0.05, 0.38, -0.06]}>
        <mesh geometry={geo} material={mats} />
        <mesh ref={laser} position={[0, -0.6, 0.2]}>
          <planeGeometry args={[1.5, 0.025]} />
          <meshBasicMaterial color="#FF4D6A" toneMapped={false} />
        </mesh>
        <mesh ref={glow} position={[0, -0.6, 0.19]}>
          <planeGeometry args={[1.7, 0.22]} />
          <meshBasicMaterial color="#FF4D6A" transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </Float>
  );
}

/* ─── food, "Snap a photo": an instant camera ─────────────────────────── */
// One click every CAMERA.period seconds. The first lands CAMERA.click seconds
// after the phone starts its own photo (`run`), so both flash together.
const CAMERA = { w: 1.9, h: 1.3, d: 0.72, period: 5.8, click: 1.05 };
const PRINT = { w: 1.04, h: 1.2, photo: 0.88, x: -0.2 };
const easeOut3 = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOut3 = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

function lensTexture() {
  return canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    const base = g.createRadialGradient(c * 0.9, c * 0.85, 4, c, c, c);
    base.addColorStop(0, "#26346F");
    base.addColorStop(0.45, "#121A45");
    base.addColorStop(1, "#04061A");
    g.fillStyle = base;
    g.beginPath();
    g.arc(c, c, c, 0, Math.PI * 2);
    g.fill();
    // coating reflections: a violet and a green arc, like real lens glass
    g.lineCap = "round";
    [
      ["rgba(167, 139, 250, .55)", 0.62, 3.6, 4.5],
      ["rgba(94, 230, 184, .45)", 0.5, 0.5, 1.3],
      ["rgba(255, 255, 255, .12)", 0.82, 0, Math.PI * 2],
    ].forEach(([col, r, a0, a1]) => {
      g.strokeStyle = col;
      g.lineWidth = 7;
      g.beginPath();
      g.arc(c, c, c * r, a0, a1);
      g.stroke();
    });
    const spec = g.createRadialGradient(c * 0.66, c * 0.6, 0, c * 0.66, c * 0.6, c * 0.32);
    spec.addColorStop(0, "rgba(255,255,255,.85)");
    spec.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = spec;
    g.beginPath();
    g.arc(c * 0.66, c * 0.6, c * 0.32, 0, Math.PI * 2);
    g.fill();
  });
}

function glowTexture() {
  return canvasTexture(128, 128, (g, w) => {
    const c = w / 2;
    const grad = g.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.25, "rgba(255,255,255,.55)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
  });
}

/** The print's photo: the thali (same picture as the phone), cropped square-ish. */
function usePhotoTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#DDE3F0";
    g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const img = new Image();
    img.onload = () => {
      // cover-crop to a square, a little tighter than the plate so the dishes fill it
      const s = Math.min(img.width, img.height) * 0.9;
      g.fillStyle = "#EEF1F8";
      g.fillRect(0, 0, 512, 512);
      g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2 - img.height * 0.02, s, s, 0, 0, 512, 512);
      t.needsUpdate = true;
    };
    img.src = thali;
    return t;
  }, []);
}

function CameraObject({ run }) {
  const { w, h, d } = CAMERA;
  const body = useMemo(() => new RoundedBoxGeometry(w, h, d, 5, 0.2), [w, h, d]);
  const stripe = useMemo(() => roundedPlaneGeometry(w - 0.4, 0.07, 0.035, 4), [w]);
  const plate = useMemo(() => roundedPlaneGeometry(0.44, 0.24, 0.07, 6), []);
  const finder = useMemo(() => roundedPlaneGeometry(0.28, 0.21, 0.06, 6), []);
  const barrel = useMemo(() => new THREE.CylinderGeometry(0.47, 0.5, 0.26, 64).rotateX(Math.PI / 2), []);
  const ring = useMemo(() => new THREE.TorusGeometry(0.43, 0.035, 16, 72), []);
  const glass = useMemo(() => new THREE.CircleGeometry(0.4, 64), []);
  const button = useMemo(() => new THREE.CylinderGeometry(0.12, 0.12, 0.09, 32), []);
  const slot = useMemo(() => new THREE.BoxGeometry(PRINT.w + 0.1, 0.02, 0.07), []);
  const card = useMemo(() => new RoundedBoxGeometry(PRINT.w, PRINT.h, 0.014, 2, 0.006), []);
  const photo = useMemo(() => new THREE.PlaneGeometry(PRINT.photo, PRINT.photo), []);
  const lensTex = useMemo(() => lensTexture(), []);
  const glowTex = useMemo(() => glowTexture(), []);
  const photoTex = usePhotoTexture();
  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({ color: "#F1F3F9", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
      dark: new THREE.MeshPhysicalMaterial({ color: "#161C36", roughness: 0.32, metalness: 0.55, clearcoat: 0.6 }),
      metal: new THREE.MeshPhysicalMaterial({ color: "#C9D2E6", roughness: 0.22, metalness: 0.9 }),
      mint: new THREE.MeshPhysicalMaterial({ color: "#17C98F", roughness: 0.3, clearcoat: 0.8 }),
      paper: new THREE.MeshPhysicalMaterial({ color: "#FBFBF8", roughness: 0.6 }),
      lens: new THREE.MeshBasicMaterial({ map: lensTex, toneMapped: false }),
      photo: new THREE.MeshBasicMaterial({ map: photoTex, toneMapped: false }),
      develop: new THREE.MeshBasicMaterial({ color: "#3A4258", transparent: true, depthWrite: false }),
      flash: new THREE.MeshBasicMaterial({ color: "#DCE3F2", toneMapped: false }),
      iris: new THREE.MeshBasicMaterial({ color: "#02030A" }),
      glow: new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    }),
    [lensTex, photoTex, glowTex],
  );
  useDispose(body, stripe, plate, finder, barrel, ring, glass, button, slot, card, photo, lensTex, glowTex, photoTex, ...Object.values(mats));

  const tilt = useRef();
  const btn = useRef();
  const iris = useRef();
  const print = useRef();
  const glow = useRef();
  const clock = useThree((s) => s.clock);
  // the cycle restarts whenever the phone starts a new photo
  const start = useRef(clock.elapsedTime);
  useEffect(() => {
    start.current = clock.elapsedTime;
  }, [run, clock]);

  const flashColor = useMemo(() => [new THREE.Color("#DCE3F2"), new THREE.Color("#FFFFFF")], []);
  const yIn = h / 2 - PRINT.h / 2 - 0.06; // hidden inside the body
  const yOut = h / 2 + PRINT.h / 2 + 0.03; // standing out of the slot

  useFrame((state) => {
    const p = (state.clock.elapsedTime - start.current) % CAMERA.period;
    const c = CAMERA.click;
    // shutter button: pressed just before the click, back up after
    const press = p > c - 0.16 && p < c + 0.16 ? Math.sin(((p - (c - 0.16)) / 0.32) * Math.PI) : 0;
    btn.current.position.y = h / 2 + 0.04 - press * 0.055;
    // flash: a bright burst that fades
    const flash = p >= c ? Math.exp(-(p - c) * 9) : 0;
    glow.current.material.opacity = flash;
    glow.current.scale.setScalar(0.6 + flash * 2.6);
    mats.flash.color.lerpColors(flashColor[0], flashColor[1], flash);
    // the shutter blinks across the lens
    const blink = p > c - 0.02 && p < c + 0.14 ? Math.sin(((p - (c - 0.02)) / 0.16) * Math.PI) : 0;
    iris.current.scale.setScalar(Math.max(0.001, blink));
    // a little kick back when it fires
    tilt.current.rotation.x = -0.05 * Math.exp(-Math.max(0, p - c) * 7) * (p >= c ? 1 : 0);
    tilt.current.position.z = -0.06 * Math.exp(-Math.max(0, p - c) * 8) * (p >= c ? 1 : 0);

    // the print: out of the top, develops, then flies off to the phone
    const eject = easeOut3((p - (c + 0.2)) / 0.9);
    const away = easeInOut3((p - 4.85) / 0.7);
    const g = print.current;
    g.position.set(PRINT.x + away * 1.25, yIn + (yOut - yIn) * eject + away * 0.7 + Math.sin(p * 2.2) * 0.015 * eject, away * 0.6);
    g.rotation.set(-0.12 * eject + away * 0.2, away * 0.6, Math.sin(p * 1.7) * 0.03 * eject - away * 0.35);
    g.scale.setScalar(Math.max(0.001, 1 - away));
    mats.develop.opacity = 1 - easeInOut3((p - (c + 0.55)) / 1.5);
  });

  const front = d / 2 + 0.003;
  return (
    <Float sway={0.18} amp={0.05}>
      <group rotation={[0.22, 0.42, -0.04]}>
        <group ref={tilt}>
          <mesh geometry={body} material={mats.body} />
          {/* mint stripe, flash window and viewfinder on the front */}
          <mesh geometry={stripe} material={mats.mint} position={[0, -0.47, front]} />
          <mesh geometry={plate} material={mats.flash} position={[-0.6, 0.38, front]} />
          <mesh geometry={finder} material={mats.dark} position={[0.64, 0.4, front]} />
          {/* lens */}
          <group position={[0.1, -0.04, d / 2 + 0.12]}>
            <mesh geometry={barrel} material={mats.dark} />
            <mesh geometry={ring} material={mats.metal} position={[0, 0, 0.13]} />
            <mesh geometry={glass} material={mats.lens} position={[0, 0, 0.131]} />
            <mesh ref={iris} geometry={glass} material={mats.iris} position={[0, 0, 0.133]} scale={0.001} />
          </group>
          {/* top: shutter button and the print slot */}
          <mesh ref={btn} geometry={button} material={mats.mint} position={[0.64, h / 2 + 0.04, 0]} />
          <mesh geometry={slot} material={mats.dark} position={[PRINT.x, h / 2 - 0.004, 0]} />
          <sprite ref={glow} material={mats.glow} position={[-0.6, 0.38, front + 0.08]} />
        </group>
        {/* the print (outside the kick, so it doesn't jolt with the body) */}
        <group ref={print}>
          <mesh geometry={card} material={mats.paper} />
          <mesh geometry={photo} material={mats.photo} position={[0, 0.07, 0.008]} />
          <mesh geometry={photo} material={mats.develop} position={[0, 0.07, 0.009]} />
        </group>
      </group>
    </Float>
  );
}

/* ─── body: radar star ───────────────────────────────────────────────── */
const RADAR_R = 1.25;
const radarPoint = (i, v, n = NUTRIENTS.length) => {
  const a = Math.PI / 2 - (i / n) * Math.PI * 2;
  const r = RADAR_R * (0.18 + v * 0.82);
  return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
};

function RadarObject({ scores }) {
  const n = scores.length;
  const fillMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#3FD9C6",
        emissive: "#0F6E66",
        emissiveIntensity: 0.6,
        roughness: 0.25,
        metalness: 0.1,
        transmission: 0,
        transparent: true,
        opacity: 0.72,
        clearcoat: 1,
      }),
    [],
  );
  const lineMat = useMemo(() => new THREE.LineBasicMaterial({ color: "#2D4468", transparent: true, opacity: 0.9 }), []);
  const grid = useMemo(() => {
    const pts = [];
    for (const k of [0.33, 0.66, 1]) {
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const b = ((i + 1) / 64) * Math.PI * 2;
        pts.push(Math.cos(a) * RADAR_R * k, Math.sin(a) * RADAR_R * k, 0, Math.cos(b) * RADAR_R * k, Math.sin(b) * RADAR_R * k, 0);
      }
    }
    for (let i = 0; i < n; i++) {
      const p = radarPoint(i, 1, n);
      pts.push(0, 0, 0, p.x, p.y, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [n]);
  const dotGeo = useMemo(() => new THREE.SphereGeometry(0.07, 20, 14), []);
  const dotMats = useMemo(
    () =>
      ["#F0607A", "#A78BFA", "#F6C453", "#E8EDF7", "#5EE6B8", "#9BB4FF", "#4DC3F8", "#8BE38B", "#F0A84B", "#FF9F68", "#C9A2FF"].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.3 }),
      ),
    [],
  );
  const fill = useRef();
  const dots = useRef([]);
  const shown = useRef(scores.slice());
  useDispose(fillMat, lineMat, grid, dotGeo, ...dotMats);
  useEffect(() => () => fill.current?.geometry?.dispose(), []);

  useFrame((state, raw) => {
    const dt = Math.min(raw, 1 / 30);
    let moving = !fill.current.geometry || fill.current.userData.built !== true;
    shown.current = shown.current.map((v, i) => {
      const n = v + (scores[i] - v) * Math.min(1, dt * 5);
      if (Math.abs(n - v) > 0.0005) moving = true;
      return n;
    });
    if (moving) {
      const shape = new THREE.Shape(shown.current.map((v, i) => radarPoint(i, v, n)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 });
      fill.current.geometry?.dispose();
      fill.current.geometry = geo;
      fill.current.userData.built = true;
      shown.current.forEach((v, i) => {
        const p = radarPoint(i, v, n);
        dots.current[i]?.position.set(p.x, p.y, 0.14);
      });
    }
  });
  return (
    <Float sway={0.2}>
      <group rotation={[-0.35, 0.25, 0]}>
        <lineSegments geometry={grid} material={lineMat} />
        <mesh ref={fill} material={fillMat} />
        {scores.map((_, i) => (
          <mesh key={i} ref={(m) => (dots.current[i] = m)} geometry={dotGeo} material={dotMats[i % dotMats.length]} />
        ))}
      </group>
    </Float>
  );
}

/* ─── move: the hill and the road ────────────────────────────────────── */
const HILL_R = 1.6;
const hillHeight = (x, z) =>
  0.95 * Math.exp(-((x - 0.15) ** 2 + (z + 0.25) ** 2) / 0.55) + 0.32 * Math.exp(-((x + 0.9) ** 2 + (z - 0.6) ** 2) / 0.35) + 0.04;

function HillObject({ steps }) {
  const terrain = useMemo(() => {
    const rings = 36;
    const segs = 96;
    const pos = [];
    const col = [];
    const idx = [];
    const low = new THREE.Color("#1B3A86");
    const high = new THREE.Color("#5C86E6");
    const tmp = new THREE.Color();
    pos.push(0, hillHeight(0, 0), 0);
    tmp.copy(low).lerp(high, hillHeight(0, 0));
    col.push(tmp.r, tmp.g, tmp.b);
    for (let r = 1; r <= rings; r++) {
      const rad = (r / rings) * HILL_R;
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const x = Math.cos(a) * rad;
        const z = Math.sin(a) * rad;
        const h = r === rings ? 0 : hillHeight(x, z);
        pos.push(x, h, z);
        tmp.copy(low).lerp(high, Math.min(1, h * 1.05));
        col.push(tmp.r, tmp.g, tmp.b);
      }
    }
    for (let s = 0; s < segs; s++) idx.push(0, 1 + ((s + 1) % segs), 1 + s);
    for (let r = 1; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const a = 1 + (r - 1) * segs + s;
        const b = 1 + (r - 1) * segs + ((s + 1) % segs);
        const c = 1 + r * segs + s;
        const d = 1 + r * segs + ((s + 1) % segs);
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  const curve = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const a = -2.4 + t * Math.PI * 2.6;
      const r = 1.38 * (1 - t * 0.86);
      const x = Math.cos(a) * r + 0.15 * t;
      const z = Math.sin(a) * r - 0.25 * t;
      pts.push(new THREE.Vector3(x, hillHeight(x, z) + 0.035, z));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, []);
  const road = useMemo(() => new THREE.TubeGeometry(curve, 240, 0.05, 8, false), [curve]);
  const done = useMemo(() => new THREE.TubeGeometry(curve, 240, 0.056, 8, false), [curve]);
  const base = useMemo(() => new THREE.CylinderGeometry(HILL_R, HILL_R * 1.04, 0.22, 96, 1, true), []);
  const baseCap = useMemo(() => new THREE.CircleGeometry(HILL_R * 1.04, 96), []);
  useDispose(terrain, road, done, base, baseCap);
  const marker = useRef();
  const shown = useRef({ x: 0, v: 0 });
  const end = curve.getPointAt(1);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const p = clamp01(springTo(shown.current, clamp01(steps / TARGETS.steps), dt, 40, 10));
    done.setDrawRange(0, Math.floor((done.index.count * p) / 6) * 6);
    marker.current.position.copy(curve.getPointAt(Math.max(0.001, p)));
    marker.current.position.y += 0.07;
  });
  return (
    <Float sway={0.18} amp={0.04}>
      <group rotation={[0.55, -0.5, 0]} position={[0, -0.15, 0]}>
        <mesh geometry={terrain}>
          <meshStandardMaterial vertexColors roughness={0.85} flatShading />
        </mesh>
        <mesh geometry={base} position={[0, -0.11, 0]}>
          <meshStandardMaterial color="#111B3D" roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={baseCap} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.22, 0]}>
          <meshStandardMaterial color="#0B1230" />
        </mesh>
        <mesh geometry={road}>
          <meshStandardMaterial color="#C9D4F2" roughness={0.5} />
        </mesh>
        <mesh geometry={done}>
          <meshStandardMaterial color="#F6D36B" emissive="#F6B53B" emissiveIntensity={0.35} roughness={0.4} />
        </mesh>
        <mesh ref={marker}>
          <sphereGeometry args={[0.085, 24, 16]} />
          <meshStandardMaterial color="#FFF6D8" emissive="#F6D36B" emissiveIntensity={0.8} />
        </mesh>
        <group position={[end.x, end.y, end.z]}>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.44, 8]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0.11, 0.37, 0]}>
            <boxGeometry args={[0.22, 0.13, 0.01]} />
            <meshStandardMaterial color="#F0607A" emissive="#A8243E" emissiveIntensity={0.4} />
          </mesh>
        </group>
        <mesh position={[-0.9, 1.25, -0.9]}>
          <sphereGeometry args={[0.2, 32, 20]} />
          <meshBasicMaterial color="#F6D36B" toneMapped={false} />
        </mesh>
      </group>
    </Float>
  );
}

/* ─── habits: rank medal ─────────────────────────────────────────────── */
function medalFace(title, sub, mirror = false) {
  return canvasTexture(512, 512, (g, w, h) => {
    if (mirror) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#5E7BFF");
    grad.addColorStop(1, "#9C7BFF");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.35)";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.4, 0, Math.PI * 2);
    g.stroke();
    // star
    g.fillStyle = "#FFFFFF";
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 26 : 62;
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      g.lineTo(w / 2 + Math.cos(a) * r, 170 + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
    g.textAlign = "center";
    g.font = '600 78px "Sora Variable", Sora, sans-serif';
    g.fillText(title, w / 2, 318);
    g.font = '700 30px "Manrope Variable", Manrope, sans-serif';
    g.fillStyle = "rgba(255,255,255,.8)";
    g.fillText(sub, w / 2, 372);
  });
}

function MedalObject({ ranked }) {
  const coin = useMemo(() => new THREE.CylinderGeometry(1, 1, 0.16, 96), []);
  const rim = useMemo(() => new THREE.TorusGeometry(1.0, 0.07, 16, 96), []);
  const front = useMemo(() => medalFace("Student", "135 XP"), []);
  const back = useMemo(() => medalFace("Lifter", "150 XP"), []);
  const face = useMemo(() => new THREE.CircleGeometry(0.93, 96), []);
  const mats = useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({ color: "#7D7BFF", metalness: 0.85, roughness: 0.28 });
    const f = new THREE.MeshPhysicalMaterial({ map: front, metalness: 0.25, roughness: 0.32, clearcoat: 1 });
    const b = new THREE.MeshPhysicalMaterial({ map: back, metalness: 0.25, roughness: 0.32, clearcoat: 1 });
    return [body, f, b];
  }, [front, back]);
  const rimMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#E4DBFF", metalness: 1, roughness: 0.2 }), []);
  useDispose(coin, rim, face, front, back, rimMat, ...mats);
  const g = useRef();
  const spin = useRef({ x: 0, v: 0 });
  useFrame((state, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const target = ranked ? Math.PI : 0;
    g.current.rotation.y = springTo(spin.current, target, dt, 40, 7) + Math.sin(state.clock.elapsedTime * 0.7) * 0.28;
  });
  return (
    <Float sway={0}>
      <group position={[0, 1.2, -0.1]}>
        <mesh position={[-0.22, 0, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.32, 0.9, 0.04]} />
          <meshStandardMaterial color="#17C98F" roughness={0.6} />
        </mesh>
        <mesh position={[0.22, 0, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.32, 0.9, 0.04]} />
          <meshStandardMaterial color="#2E5CF6" roughness={0.6} />
        </mesh>
      </group>
      <group ref={g}>
        <mesh geometry={coin} material={mats[0]} rotation={[Math.PI / 2, 0, 0]} />
        {/* faces as flat discs so the artwork reads upright on both sides */}
        <mesh geometry={face} material={mats[1]} position={[0, 0, 0.082]} />
        <mesh geometry={face} material={mats[2]} position={[0, 0, -0.082]} rotation={[0, Math.PI, 0]} />
        <mesh geometry={rim} material={rimMat} />
      </group>
    </Float>
  );
}

/* ─── scene ───────────────────────────────────────────────────────────── */
function Environment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.8;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

/**
 * Places and scales the objects. With `bounds`, the scale also shrinks so
 * the object fits its box: a row of three rings is wider than it is tall, and
 * the camera's fixed field of view would otherwise cut the outer rings off in
 * a narrow box.
 */
function Fitted({ offset, scale, bounds, children }) {
  const vp = useThree((s) => s.viewport);
  const s = bounds ? Math.min(scale, (vp.width * 0.96) / bounds.w, (vp.height * 0.92) / bounds.h) : scale;
  return (
    <group position={offset} scale={s}>
      {children}
    </group>
  );
}

function Ready({ onReady }) {
  const n = useRef(0);
  useFrame(() => {
    if (n.current < 3 && ++n.current === 3) onReady?.();
  });
  return null;
}

export default function AppScene({ active, state, offset = [0, 0, 0], scale = 1, running = true, onReady }) {
  const beside = state.ringLayout === "column"; // beside the phone there's room for something about 2 wide; above it, for more
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={running ? "always" : "never"}
      camera={{ fov: 30, near: 0.1, far: 50, position: [0, 0, 9] }}
      gl={{ antialias: true, alpha: true }}
      resize={{ scroll: false }}
      style={{ touchAction: "pan-y", pointerEvents: state.onRing ? "auto" : "none" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <Ready onReady={onReady} />
      <Environment />
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 5, 6]} intensity={2} />
      <directionalLight position={[5, 1, -2]} intensity={1.2} color="#5C82FF" />
      <directionalLight position={[-3, -4, 2]} intensity={0.5} color="#17C98F" />
      <Fitted offset={offset} scale={scale} bounds={active === "today" && state.ringLayout === "row" ? ROW_BOUNDS : null}>
        <Show on={active === "today"}>
          <RingsObject meals={state.meals} kcal={state.kcal} water={state.water} steps={state.steps} layout={state.ringLayout} onRing={state.onRing} text={state.ringText} />
        </Show>
        <Show on={active === "food" && state.methodId === "snap"}>
          <group scale={0.86} position={[-0.18, -0.5, 0]}>
            <CameraObject run={state.foodRun} />
          </group>
        </Show>
        <Show on={active === "food" && state.methodId === "say"}>
          <group scale={beside ? 0.7 : 1}>
            <MicObject />
          </group>
        </Show>
        <Show on={active === "food" && state.methodId !== "snap" && state.methodId !== "say"}>
          <PackObject />
        </Show>
        <Show on={active === "body"}>
          <RadarObject scores={state.scores} />
        </Show>
        <Show on={active === "move"}>
          <group scale={0.8}>
            <HillObject steps={state.steps} />
          </group>
        </Show>
        <Show on={active === "coach"}>
          <group scale={beside ? 0.74 : 0.88} position={[0, beside ? 0 : 0.12, 0]}>
            <ChatObject />
          </group>
        </Show>
        <Show on={active === "score"}>
          <group scale={beside ? 0.6 : 0.8} position={[0, beside ? 0 : 0.08, 0]}>
            <ScoreObject />
          </group>
        </Show>
        <Show on={active === "habits"}>
          <MedalObject ranked={state.ranked} />
        </Show>
      </Fitted>
    </Canvas>
  );
}
