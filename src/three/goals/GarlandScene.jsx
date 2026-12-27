// /wedding: a marigold garland with one flower for each week left. Pick a later
// date and it grows; the leaves mark every fourth week.
//   state.weeks: 2–40
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Shell, ease, seeded } from "./shell.jsx";

const LOOK = { at: [0, 0.1, 9.4], to: [0, -0.1, 0], fit: 1.02 };
const MAX = 40;

/** A marigold: a round head packed with ruffled petals, about one unit wide.
 *  Petals are lit partly as if the head were a smooth ball, which keeps it soft. */
function marigold() {
  const rnd = seeded(11);
  const W = 0.2;
  const H = 0.27;
  const petal = new THREE.PlaneGeometry(1, 1, 4, 4);
  const base = petal.attributes.position;
  for (let i = 0; i < base.count; i++) {
    const u = base.getX(i) * 2; // -1 … 1 across
    const k = base.getY(i) + 0.5; // 0 at the root, 1 at the tip
    const wide = 0.3 + 0.7 * Math.sin(Math.min(1, k * 0.72 + 0.12) * Math.PI * 0.62);
    const ruffle = k * k * 0.024 * Math.cos(u * 7);
    base.setXYZ(i, (u * W * wide) / 2, H * (k - u * u * k * 0.24), ruffle - k * k * 0.075);
  }
  petal.computeVertexNormals();
  const list = [];
  const N = 86;
  const dir = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) {
    // from the centre of the face outwards, a little past the edge
    const z = 1 - (i / (N - 1)) * 1.42;
    const a = i * 2.39996;
    const rad = Math.sqrt(Math.max(0, 1 - z * z));
    dir.set(Math.cos(a) * rad, Math.sin(a) * rad, z).normalize();
    const out = Math.min(1, i / (N * 0.55)); // the middle is still in bud
    const g = petal.clone();
    const s = (0.5 + out * 0.5) * (0.92 + rnd() * 0.16);
    g.scale(s, s, s);
    g.rotateX(0.5 - out * 0.12 + (rnd() - 0.5) * 0.22);
    spin.setFromAxisAngle(up, a + rnd() * 0.7);
    turn.setFromUnitVectors(up, dir).multiply(spin);
    g.applyQuaternion(turn);
    const core = 0.23 + out * 0.03;
    g.translate(dir.x * core, dir.y * core, dir.z * core * 0.8);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const c = new Float32Array(p.count * 3);
    for (let j = 0; j < p.count; j++) {
      const far = Math.hypot(p.getX(j), p.getY(j), p.getZ(j));
      const tip = THREE.MathUtils.smoothstep(far, 0.2, 0.47);
      const v = 0.5 + tip * 0.5;
      c[j * 3] = v;
      c[j * 3 + 1] = v * (0.72 + tip * 0.28);
      c[j * 3 + 2] = v * 0.8;
      nrm.set(n.getX(j), n.getY(j), n.getZ(j));
      dir.set(p.getX(j), p.getY(j), p.getZ(j)).normalize();
      if (nrm.dot(dir) < 0) nrm.negate();
      nrm.multiplyScalar(0.4).addScaledVector(dir, 0.6).normalize();
      n.setXYZ(j, nrm.x, nrm.y, nrm.z);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    list.push(g);
  }
  // a deep orange heart, so no gap shows between the petals
  const heart = new THREE.SphereGeometry(0.27, 18, 14).toNonIndexed();
  const shade = new Float32Array(heart.attributes.position.count * 3);
  for (let j = 0; j < shade.length; j += 3) shade.set([0.62, 0.4, 0.3], j);
  heart.setAttribute("color", new THREE.BufferAttribute(shade, 3));
  const m = mergeGeometries([...list.map((g) => g.toNonIndexed()), heart]);
  list.forEach((g) => g.dispose());
  petal.dispose();
  return m;
}

/** Where along the hanging loop a flower sits: t runs from -1 to 1. */
const hang = (t, w, out) => out.set(Math.sin(t * 1.42) * w * 1.02, Math.abs(t) ** 1.75 * 2.9 - 1.5, Math.cos(t * 2) * 0.16);

function Garland({ weeks }) {
  const root = useRef();
  const flowers = useRef();
  const leaves = useRef();
  const n = useRef(0);
  const turn = useRef({ x: 0 });
  const p = useMemo(() => {
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0);
    leaf.quadraticCurveTo(0.15, 0.24, 0, 0.72);
    leaf.quadraticCurveTo(-0.15, 0.24, 0, 0);
    return {
      flower: marigold(),
      leaf: new THREE.ShapeGeometry(leaf, 14),
      fm: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: "#8A2E00", emissiveIntensity: 0.3 }),
      lm: new THREE.MeshPhysicalMaterial({ color: "#2F8B4C", roughness: 0.38, clearcoat: 0.5, side: THREE.DoubleSide }),
      bell: new THREE.LatheGeometry([[0, 0.42], [0.07, 0.41], [0.15, 0.32], [0.19, 0.16], [0.25, 0.03], [0.29, 0], [0.26, -0.01]].map(([x, y]) => new THREE.Vector2(x, y)), 40),
      gold: new THREE.MeshPhysicalMaterial({ color: "#F1B73C", metalness: 0.95, roughness: 0.2, side: THREE.DoubleSide }),
      clapper: new THREE.SphereGeometry(0.075, 20, 16),
    };
  }, []);
  useEffect(() => () => Object.values(p).forEach((x) => x.dispose()), [p]);
  const looks = useMemo(() => {
    const r = seeded(5);
    const kinds = ["#FF8A1F", "#FFA62B", "#FFC83D", "#FF7A1A"];
    return Array.from({ length: MAX }, (_, i) => {
      const place = i % 2 ? -(i + 1) / 2 : i / 2; // its spot along the string, 0 in the middle
      return { c: new THREE.Color(kinds[((place % 4) + 4) % 4]), spin: r() * 6.28, size: 0.95 + r() * 0.12, tilt: (r() - 0.5) * 0.5 };
    });
  }, []);
  useEffect(() => {
    looks.forEach((l, i) => flowers.current.setColorAt(i, l.c));
    flowers.current.instanceColor.needsUpdate = true;
  }, [looks]);

  const o = useMemo(() => new THREE.Object3D(), []);
  const at = useMemo(() => new THREE.Vector3(), []);
  const bell = useRef();
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    n.current = ease(n.current, weeks, dt, 3.2);
    const count = n.current;
    turn.current.x = ease(turn.current.x, st.pointer.x, dt, 2);
    root.current.rotation.set(0, turn.current.x * 0.32, Math.sin(t * 0.8) * 0.018 + turn.current.x * -0.03);
    const w = 1.86;
    // fewer weeks: bigger flowers, further apart; more weeks: a full, close string
    const reach = Math.min(1, 0.3 + count * 0.036);
    const size = THREE.MathUtils.clamp((8.6 * reach) / Math.max(1, count), 0.56, 0.98);
    let leafAt = 0;
    for (let i = 0; i < MAX; i++) {
      const alive = THREE.MathUtils.clamp(count - i, 0, 1);
      // flowers fill in from the middle, left and right in turn
      const k = i % 2 ? -(i + 1) / 2 : i / 2;
      const half = Math.max(1, (count - 1) / 2);
      const tt = THREE.MathUtils.clamp(k / half, -1.05, 1.05) * reach;
      hang(tt, w, at);
      const sway = Math.sin(t * 1.25 + tt * 2.2) * 0.035;
      const l = looks[i];
      o.position.set(at.x + sway, at.y, at.z + Math.sin(i * 2.4) * 0.05);
      o.rotation.set(l.tilt * 0.6 - 0.12, tt * 0.5 + l.tilt * 0.4, l.spin + sway);
      o.scale.setScalar(size * l.size * alive * (1 + Math.max(0, Math.sin(t * 1.1 - i * 0.35) - 0.93) * 0.8));
      o.updateMatrix();
      flowers.current.setMatrixAt(i, o.matrix);
      if (((k % 4) + 4) % 4 === 2 && leafAt < 20) {
        for (const s of [-1, 1]) {
          o.position.set(at.x + sway + s * size * 0.2, at.y - 0.02, at.z - 0.16);
          o.rotation.set(0.15, 0, s * -1.15 + Math.PI + at.x * -0.12);
          o.scale.setScalar(alive * (0.55 + size * 0.5));
          o.updateMatrix();
          leaves.current.setMatrixAt(leafAt++, o.matrix);
        }
      }
    }
    flowers.current.instanceMatrix.needsUpdate = true;
    leaves.current.instanceMatrix.needsUpdate = true;
    bell.current.rotation.z = Math.sin(t * 1.25) * 0.16;
  });
  return (
    <group ref={root} position={[0, 0.34, 0]}>
      <instancedMesh ref={flowers} args={[p.flower, p.fm, MAX]} frustumCulled={false} />
      <instancedMesh ref={leaves} args={[p.leaf, p.lm, 20]} frustumCulled={false} />
      <group ref={bell} position={[0, -1.78, 0.1]}>
        <mesh geometry={p.bell} material={p.gold} position={[0, -0.5, 0]} />
        <mesh geometry={p.clapper} material={p.gold} position={[0, -0.52, 0]} />
      </group>
    </group>
  );
}

export default function GarlandScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} env={0.55}>
      <directionalLight position={[2.5, 4, 6]} intensity={3} color="#FFF1DC" />
      <directionalLight position={[-4, 2, -3]} intensity={2.4} color="#FF6B8B" />
      <directionalLight position={[4, -1, 2]} intensity={0.9} color="#FFC46B" />
      <Garland weeks={state.weeks} />
    </Shell>
  );
}
