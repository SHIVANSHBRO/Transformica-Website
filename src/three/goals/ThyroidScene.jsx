// /thyroid: the gland really is shaped like a butterfly, so here it is one. Its
// wings beat in time with the hormone level: slow and faded when it's low,
// bright and steady when it's right.
//   state.level: 0 (low) … 1 (steady)
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Shell, ease, seeded } from "./shell.jsx";

const LOOK = { at: [0.12, 0.95, 9.3], to: [0.12, 0.05, 0], fit: 1.16 };
const DOTS = 46;

const upper = () => {
  const s = new THREE.Shape();
  s.moveTo(0.05, -0.1);
  s.bezierCurveTo(0.5, 0.5, 0.85, 1.75, 1.75, 1.82);
  s.bezierCurveTo(2.45, 1.86, 2.55, 1.1, 2.25, 0.5);
  s.bezierCurveTo(1.98, -0.02, 1.2, -0.32, 0.05, -0.3);
  return s;
};
const lower = () => {
  const s = new THREE.Shape();
  s.moveTo(0.05, -0.15);
  s.bezierCurveTo(0.9, -0.12, 1.85, -0.4, 1.72, -1.05);
  s.bezierCurveTo(1.6, -1.72, 0.85, -1.75, 0.5, -1.2);
  s.bezierCurveTo(0.28, -0.85, 0.12, -0.6, 0.05, -0.42);
  return s;
};

const RINGS = 22;
const AROUND = 120;

/** A wing: a soft pillow, cupped a little, coloured from body to tip. Built as
 *  rings round its middle, so light runs over it without a crease. */
function wing(shape, near, far) {
  const edge = shape.getSpacedPoints(AROUND).slice(0, AROUND);
  const mid = edge.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(edge.length);
  const bend = (x, y) => Math.min(1, Math.hypot(x, y * 0.8) / 2.5) ** 2 * 0.42;
  const puff = (r) => 0.1 * Math.sqrt(Math.max(0, 1 - r ** 3));
  const pos = [];
  const color = [];
  const index = [];
  const c = new THREE.Color();
  const from = new THREE.Color(near);
  const to = new THREE.Color(far);
  for (const side of [1, -1]) {
    const start = pos.length / 3;
    for (let i = 0; i <= RINGS; i++) {
      const r = i / RINGS;
      for (const p of edge) {
        const x = mid.x + (p.x - mid.x) * r;
        const y = mid.y + (p.y - mid.y) * r;
        pos.push(x, y, bend(x, y) + side * puff(r));
        c.copy(from).lerp(to, Math.min(1, Math.hypot(x, y * 0.8) / 2.5) ** 1.2);
        // a paler rim
        c.lerp(WHITE, THREE.MathUtils.smoothstep(r, 0.88, 1) * 0.35);
        color.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < RINGS; i++)
      for (let j = 0; j < AROUND; j++) {
        const k = (j + 1) % AROUND;
        const [p, q, s, t] = [start + i * AROUND + j, start + i * AROUND + k, start + (i + 1) * AROUND + j, start + (i + 1) * AROUND + k];
        if (side > 0) index.push(p, s, q, q, s, t);
        else index.push(p, q, s, q, t, s);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // which way round the outline runs decides which side is out
  if (g.attributes.normal.getZ(AROUND * 3) < 0) {
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    g.setIndex(index);
    g.computeVertexNormals();
  }
  return g;
}
const WHITE = new THREE.Color("#ffffff");

function vein(points) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0.095 + Math.min(1, Math.hypot(x, y * 0.8) / 2.5) ** 2 * 0.42)));
  return new THREE.TubeGeometry(curve, 28, 0.016, 6);
}
const VEINS_UP = [
  [[0.15, 0], [0.8, 0.75], [1.6, 1.62]],
  [[0.15, -0.05], [1, 0.52], [2.18, 1.3]],
  [[0.15, -0.1], [1.05, 0.2], [2.12, 0.6]],
];
const VEINS_LOW = [
  [[0.15, -0.28], [0.85, -0.5], [1.55, -0.85]],
  [[0.13, -0.32], [0.65, -0.8], [1.12, -1.42]],
];

function Butterfly({ level }) {
  const root = useRef();
  const left = useRef();
  const right = useRef();
  const dots = useRef();
  const l = useRef(level);
  const beat = useRef(0);
  const parts = useMemo(() => {
    const g = {
      up: wing(upper(), "#3E5BE8", "#A98BFF"),
      low: wing(lower(), "#4A5DF0", "#5EE6B8"),
      veins: [...VEINS_UP, ...VEINS_LOW].map(vein),
      body: new THREE.CapsuleGeometry(0.2, 1.7, 12, 28),
      ring: new THREE.TorusGeometry(0.215, 0.045, 10, 36),
      dot: new THREE.SphereGeometry(1, 12, 10),
    };
    const m = {
      wing: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.2, iridescence: 0.7, iridescenceIOR: 1.35, emissive: "#26359F", emissiveIntensity: 0.35 }),
      vein: new THREE.MeshBasicMaterial({ color: "#DCE4FF", transparent: true, opacity: 0.55 }),
      body: new THREE.MeshPhysicalMaterial({ color: "#C9D3F7", roughness: 0.4, clearcoat: 0.6 }),
      ring: new THREE.MeshPhysicalMaterial({ color: "#8EA0DE", roughness: 0.35, clearcoat: 0.8 }),
      dot: new THREE.MeshBasicMaterial({ color: "#7CF0C8" }),
    };
    return { g, m };
  }, []);
  useEffect(
    () => () => {
      [...Object.values(parts.g).flat(), ...Object.values(parts.m)].forEach((x) => x.dispose());
    },
    [parts],
  );
  const paths = useMemo(() => {
    const r = seeded(21);
    return Array.from({ length: DOTS }, (_, i) => ({ side: i % 2 ? 1 : -1, y: r() * 2 - 1, start: r(), speed: 0.1 + r() * 0.12, wave: r() * 6, size: 0.035 + r() * 0.035, at: i / DOTS }));
  }, []);
  const grey = useMemo(() => new THREE.Color("#4E5674"), []);
  const white = useMemo(() => new THREE.Color("#ffffff"), []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    l.current = ease(l.current, level, dt, 2.2);
    const v = l.current;
    beat.current += dt * (0.7 + v * 2.6);
    const open = 0.5 - v * 0.18 + Math.sin(beat.current) * (0.07 + v * 0.26);
    left.current.rotation.y = open;
    right.current.rotation.y = -open;
    const droop = (1 - v) * 0.2;
    left.current.rotation.z = droop;
    right.current.rotation.z = -droop;
    root.current.position.y = Math.sin(beat.current - 0.8) * 0.05 * (0.4 + v) - (1 - v) * 0.12;
    root.current.rotation.set(-0.16 - st.pointer.y * 0.14, st.pointer.x * 0.36 + Math.sin(t * 0.3) * 0.1, 0);
    parts.m.wing.color.copy(grey).lerp(white, v ** 0.8);
    parts.m.wing.emissiveIntensity = 0.02 + v * 0.4;
    parts.m.vein.opacity = 0.2 + v * 0.45;
    // hormone, drifting out from the wings
    paths.forEach((p, i) => {
      const k = (p.start + t * p.speed * (0.35 + v)) % 1;
      const s = THREE.MathUtils.clamp((0.06 + v - p.at) * 8, 0, 1) * Math.sin(k * Math.PI) * p.size;
      m4.makeScale(s, s, s).setPosition(p.side * (0.6 + k * 2.6), p.y * 0.9 + Math.sin(k * 5 + p.wave) * 0.28 + k * 0.4, 0.75 + Math.cos(p.wave) * 0.5);
      dots.current.setMatrixAt(i, m4);
    });
    dots.current.instanceMatrix.needsUpdate = true;
  });

  const half = (
    <>
      <mesh geometry={parts.g.up} material={parts.m.wing} />
      <mesh geometry={parts.g.low} material={parts.m.wing} position={[0, 0, -0.04]} />
      {parts.g.veins.map((g, i) => (
        <mesh key={i} geometry={g} material={parts.m.vein} />
      ))}
    </>
  );
  return (
    <group ref={root}>
      <group ref={right} position={[0.1, 0, 0]}>
        {half}
      </group>
      <group scale={[-1, 1, 1]}>
        <group ref={left} position={[0.1, 0, 0]}>
          {half}
        </group>
      </group>
      {/* the windpipe it sits on */}
      <mesh geometry={parts.g.body} material={parts.m.body} position={[0, 0, -0.05]} />
      {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((y) => (
        <mesh key={y} geometry={parts.g.ring} material={parts.m.ring} position={[0, y, -0.05]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      <instancedMesh ref={dots} args={[parts.g.dot, parts.m.dot, DOTS]} frustumCulled={false} />
    </group>
  );
}

export default function ThyroidScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} env={0.75}>
      <directionalLight position={[2, 4, 6]} intensity={2.2} />
      <directionalLight position={[-5, 2, -2]} intensity={2.4} color="#8E7BFF" />
      <directionalLight position={[4, -2, 3]} intensity={1.1} color="#5EE6B8" />
      <Butterfly level={state.level} />
    </Shell>
  );
}
