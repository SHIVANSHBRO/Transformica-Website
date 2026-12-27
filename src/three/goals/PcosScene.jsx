// /pcos: an ovary as a glass orb with its follicles inside, like pearls. With
// insulin high, hormone sparks crowd round it and the pearls all stall at the
// same small size. As insulin settles, one pearl grows, glows and is released.
//   state.insulin: 0 (settled) … 1 (high)
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Shell, ease, seeded } from "./shell.jsx";

const LOOK = { at: [0, 0.5, 9.3], to: [0, 0.12, 0], fit: 0.95 };
const PEARLS = 11;
const SPARKS = 90;
const LEAD = 2; // the pearl that gets to grow

const rimMaterial = (inner, rim, power, strength) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { a: { value: new THREE.Color(inner) }, b: { value: new THREE.Color(rim) }, p: { value: power }, s: { value: strength } },
    vertexShader: "varying vec3 n; varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix*normal); v = normalize(-m.xyz); gl_Position = projectionMatrix*m; }",
    fragmentShader:
      "uniform vec3 a; uniform vec3 b; uniform float p; uniform float s; varying vec3 n; varying vec3 v; void main(){ float f = pow(1. - abs(dot(normalize(n), normalize(v))), p); gl_FragColor = vec4(mix(a, b, f), s * (.10 + f)); }",
  });

function Orb({ insulin }) {
  const root = useRef();
  const pearls = useRef([]);
  const halo = useRef();
  const sparks = useRef();
  const level = useRef(insulin);
  const cycle = useRef(0.2);

  const mats = useMemo(
    () => ({
      shell: rimMaterial("#7A2D55", "#FFB6CF", 2.1, 0.95),
      back: rimMaterial("#4B1C44", "#FF8FB1", 1.4, 0.55),
      core: new THREE.MeshPhysicalMaterial({ color: "#C2517F", roughness: 0.62, sheen: 1, sheenColor: new THREE.Color("#FFC2D6"), emissive: "#5A1838", emissiveIntensity: 0.5 }),
      pearl: Array.from(
        { length: PEARLS },
        () => new THREE.MeshPhysicalMaterial({ color: "#FFE9F0", roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.35, iridescence: 0.35, emissive: "#FF9CBB", emissiveIntensity: 0.22 }),
      ),
      spark: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 0.8, emissive: "#ffffff", emissiveIntensity: 0.06 }),
      halo: new THREE.MeshBasicMaterial({ color: "#FFD9A0", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    }),
    [],
  );
  const geos = useMemo(() => ({ ball: new THREE.SphereGeometry(1, 64, 48), small: new THREE.SphereGeometry(1, 32, 24), dot: new THREE.SphereGeometry(1, 16, 12), ring: new THREE.RingGeometry(0.955, 1, 72) }), []);
  useEffect(
    () => () => {
      [...Object.values(geos), ...Object.values(mats).flat()].forEach((x) => x.dispose());
    },
    [geos, mats],
  );

  const spots = useMemo(
    () =>
      Array.from({ length: PEARLS }, (_, i) => {
        const a = (i / PEARLS) * Math.PI * 2 + 0.35;
        return new THREE.Vector3(Math.cos(a) * 1.42, Math.sin(a) * 1.02, 0.62 + Math.sin(a * 2.3) * 0.22);
      }),
    [],
  );
  const orbits = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: SPARKS }, (_, i) => ({ r: 2.3 + r() * 0.85, tilt: (r() - 0.5) * 1.5, turn: r() * 6.28, speed: 0.12 + r() * 0.3, size: 0.026 + r() * 0.034, blue: i % 2 === 0, at: i / SPARKS }));
  }, []);
  useEffect(() => {
    const c = new THREE.Color();
    orbits.forEach((o, i) => sparks.current.setColorAt(i, c.set(o.blue ? "#6E8FFF" : "#FFB057")));
    sparks.current.instanceColor.needsUpdate = true;
  }, [orbits]);

  const m = useMemo(() => new THREE.Matrix4(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    level.current = ease(level.current, insulin, dt, 2.4);
    const hi = level.current;
    const calm = 1 - hi;
    root.current.rotation.set(-0.08 + st.pointer.y * -0.12, Math.sin(t * 0.25) * 0.16 + st.pointer.x * 0.28, 0.12);
    root.current.scale.setScalar(1 + Math.sin(t * (1 + hi)) * 0.008);

    // one pearl's month: grows, travels to the edge, is let go, and starts over
    cycle.current = calm > 0.45 ? (cycle.current + dt * 0.14 * calm) % 1 : ease(cycle.current, 0.12, dt, 1.2);
    const month = cycle.current;
    const grow = calm * THREE.MathUtils.smoothstep(month, 0.05, 0.62);
    const leave = calm * THREE.MathUtils.smoothstep(month, 0.7, 0.96);
    pearls.current.forEach((p, i) => {
      const jitter = hi * 0.018;
      v.copy(spots[i]);
      if (i === LEAD) v.multiplyScalar(1 + grow * 0.1 + leave * 0.72);
      p.position.set(v.x + Math.sin(t * 9 + i * 2) * jitter, v.y + Math.cos(t * 8 + i) * jitter, v.z + (i === LEAD ? grow * 0.25 : 0));
      const base = 0.235 - calm * 0.055;
      p.scale.setScalar(i === LEAD ? base + grow * 0.27 - leave * 0.3 : base + Math.sin(i * 1.7) * 0.02);
      const mat = mats.pearl[i];
      mat.emissiveIntensity = i === LEAD ? 0.22 + grow * 0.6 : 0.22;
      if (i === LEAD) mat.emissive.set("#FF9CBB").lerp(new THREE.Color("#FFC168"), grow);
    });
    halo.current.position.copy(pearls.current[LEAD].position);
    halo.current.scale.setScalar(0.42 + leave * 0.34);
    mats.halo.opacity = leave > 0.02 ? (1 - leave) * 0.7 * calm : 0;

    const shown = 0.16 + hi * 0.84;
    orbits.forEach((o, i) => {
      const a = o.turn + t * o.speed * (0.7 + hi * 1.2);
      const rr = o.r - hi * 0.28;
      v.set(Math.cos(a) * rr, Math.sin(a) * rr * Math.sin(o.tilt) * 0.95 + Math.sin(a * 2 + i) * 0.1, Math.sin(a) * rr * Math.cos(o.tilt));
      const k = THREE.MathUtils.clamp((shown - o.at) * 9, 0, 1) * o.size;
      m.makeScale(k, k, k).setPosition(v);
      sparks.current.setMatrixAt(i, m);
    });
    sparks.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={root}>
      <mesh geometry={geos.ball} material={mats.back} scale={[1.95, 1.5, 1.42]} renderOrder={0} />
      <mesh geometry={geos.ball} material={mats.core} scale={[1.05, 0.72, 0.62]} position={[0, 0, -0.05]} />
      {spots.map((_, i) => (
        <mesh key={i} ref={(el) => (pearls.current[i] = el)} geometry={geos.small} material={mats.pearl[i]} />
      ))}
      <mesh ref={halo} geometry={geos.ring} material={mats.halo} />
      <mesh geometry={geos.ball} material={mats.shell} scale={[2, 1.55, 1.48]} renderOrder={3} />
      <instancedMesh ref={sparks} args={[geos.dot, mats.spark, SPARKS]} frustumCulled={false} />
    </group>
  );
}

export default function PcosScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} env={0.7}>
      <directionalLight position={[3, 4, 5]} intensity={2.4} />
      <directionalLight position={[-4, 1, -2]} intensity={2.6} color="#FF8FB1" />
      <directionalLight position={[2, -3, 2]} intensity={0.9} color="#8AA6FF" />
      <Orb insulin={state.insulin} />
    </Shell>
  );
}
