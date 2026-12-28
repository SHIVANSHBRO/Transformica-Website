// "When the medicine stops" on /glp-1: two years of weight as a small roller
// coaster at night. The height of each track is the average weight in a real
// trial. Both trains go down together; past the gate, one climbs further back.
//   state.current.week: how far along the ride is, from ../../goals/ride.js
//   state.current.marks: functions, by label, given where that label belongs
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FROM, STOP, TO, lostAt } from "../../goals/ride.js";
import { makeGlowTexture } from "../materials.js";
import { kit, box, rod } from "./kit.js";
import { Shell, ease, seeded, useTurn } from "./shell.jsx";

const FOV = 24;
const LOOK = { at: [0, 3, 12], to: [0, 1.4, 0] };
const V = (...a) => new THREE.Vector3(...a);
const UP = V(0, 1, 0);
const HALF = 3.7; // half the length of the ride
const HIGH = 2.95;
const LOW = 0.42;
const DEEP = 17; // the kilos at LOW
export const COLORS = { med: "#FF6E5C", both: "#3FE0D0" };
const LINES = [["med", -0.5], ["both", 0.5]];
const xOf = (week) => -HALF + ((week - FROM) / (TO - FROM)) * HALF * 2;
const yOf = (lost) => HIGH - (lost / DEEP) * (HIGH - LOW);
const place = (id, z, week) => V(xOf(week), yOf(lostAt(id, week)), z);
const smooth = THREE.MathUtils.smoothstep;

/** A track as evenly spaced places, so the train runs at a steady pace along it. */
function trackOf(id, z) {
  const line = new THREE.CatmullRomCurve3(Array.from({ length: 113 }, (_, i) => place(id, z, FROM + i)));
  return line;
}

/** Everything that stands still, joined by material. */
function buildPark() {
  const mats = {
    ground: new THREE.MeshPhysicalMaterial({ color: "#0F2440", roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.5 }),
    edge: new THREE.MeshPhysicalMaterial({ color: "#1C3C5E", roughness: 0.4, clearcoat: 0.6 }),
    med: new THREE.MeshPhysicalMaterial({ color: COLORS.med, roughness: 0.32, metalness: 0.25, clearcoat: 0.7 }),
    both: new THREE.MeshPhysicalMaterial({ color: COLORS.both, roughness: 0.32, metalness: 0.25, clearcoat: 0.7 }),
    wood: new THREE.MeshStandardMaterial({ color: "#E9DCC8", roughness: 0.7 }),
    tie: new THREE.MeshStandardMaterial({ color: "#C9B79C", roughness: 0.75 }),
    gate: new THREE.MeshPhysicalMaterial({ color: "#F6C453", roughness: 0.35, clearcoat: 0.7 }),
    leaf: new THREE.MeshStandardMaterial({ color: "#1F6F63", roughness: 0.85 }),
    leaf2: new THREE.MeshStandardMaterial({ color: "#2F8E78", roughness: 0.85 }),
    trunk: new THREE.MeshStandardMaterial({ color: "#5A4334", roughness: 0.9 }),
    stripe: new THREE.MeshPhysicalMaterial({ color: "#FFF4E2", roughness: 0.5 }),
    tent: new THREE.MeshPhysicalMaterial({ color: "#E9574A", roughness: 0.5 }),
  };
  const k = kit(mats);
  /** A round bar from one place to another. */
  const beam = (mat, a, b, r, sides = 7) => {
    const d = b.clone().sub(a);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
    k.put(mat, rod(r, r, sides), a.clone().lerp(b, 0.5).toArray(), [e.x, e.y, e.z], [1, d.length(), 1]);
  };
  k.put("ground", box(8.9, 0.2, 3.3, 0.1, 5), [0, -0.1, -0.1]);
  k.put("edge", box(9.04, 0.1, 3.44, 0.05, 4), [0, -0.17, -0.1]);
  // three stretches of ground: the diet, the year of treatment, the year after
  for (const [a, b, mat] of [[FROM, 0, "edge"], [0, STOP, "edge"], [STOP, TO, "edge"]]) k.put(mat, box(xOf(b) - xOf(a) - 0.07, 0.03, 1.9, 0.012, 3), [(xOf(a) + xOf(b)) / 2, 0.008, 0]);
  for (const [id, z] of LINES) {
    const line = trackOf(id, z);
    const offset = (side, down) => {
      const pts = Array.from({ length: 121 }, (_, i) => {
        const t = i / 120;
        const n = V(0, 0, 1).cross(line.getTangentAt(t)).normalize();
        return line.getPointAt(t).addScaledVector(n, -down).add(V(0, 0, side));
      });
      return new THREE.CatmullRomCurve3(pts);
    };
    for (const s of [1, -1]) k.put(id, new THREE.TubeGeometry(offset(s * 0.13, 0), 200, 0.021, 8));
    k.put(id, new THREE.TubeGeometry(offset(0, 0.085), 160, 0.034, 8));
    const long = line.getLength();
    const count = Math.round(long / 0.145);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const T = line.getTangentAt(t);
      const p = line.getPointAt(t);
      const n = V(0, 0, 1).cross(T).normalize();
      k.put("tie", box(0.045, 0.022, 0.33, 0.006, 1), p.addScaledVector(n, -0.03).toArray(), [0, 0, Math.atan2(T.y, T.x)]);
    }
    // trestles: two legs that spread, rungs, and a cross between each pair of rungs
    for (let i = 0; i <= 18; i++) {
      const x = -HALF + 0.05 + (i / 18) * (HALF * 2 - 0.1);
      const week = FROM + ((x + HALF) / (HALF * 2)) * (TO - FROM);
      const top = yOf(lostAt(id, week)) - 0.13;
      const legAt = (s, y) => V(x, y, z + s * (0.11 + 0.17 * (1 - y / HIGH)));
      for (const s of [1, -1]) beam("wood", legAt(s, 0), legAt(s, top), 0.017);
      const rungs = Math.max(1, Math.round(top / 0.42));
      for (let r = 1; r <= rungs; r++) {
        const [y0, y1] = [((r - 1) / rungs) * top, (r / rungs) * top];
        beam("wood", legAt(1, y1), legAt(-1, y1), 0.011, 5);
        beam("wood", legAt(r % 2 ? 1 : -1, y0), legAt(r % 2 ? -1 : 1, y1), 0.0085, 5);
      }
      // and along the ride
      if (i < 18) {
        const x2 = -HALF + 0.05 + ((i + 1) / 18) * (HALF * 2 - 0.1);
        const top2 = yOf(lostAt(id, FROM + ((x2 + HALF) / (HALF * 2)) * (TO - FROM))) - 0.13;
        const level = Math.min(top, top2);
        for (let y = 0.42; y < level; y += 0.84) for (const s of [1, -1]) beam("wood", legAt(s, y), V(x2, y, legAt(s, y).z), 0.0095, 5);
        for (const s of [1, -1]) beam("wood", legAt(s, i % 2 ? 0 : level * 0.96), V(x2, i % 2 ? level * 0.96 : 0, z + s * 0.2), 0.0075, 5);
      }
    }
  }
  // the gate where the medicine stops
  const gx = xOf(STOP);
  for (const s of [1, -1]) {
    k.put("gate", box(0.12, 1.72, 0.12, 0.03, 4), [gx, 0.86, s * 1.06]);
    k.put("gate", new THREE.SphereGeometry(0.1, 24, 16), [gx, 1.8, s * 1.06]);
  }
  k.put("gate", box(0.1, 0.24, 2.3, 0.04, 4), [gx, 1.55, 0]);
  // trees round the edge, and a ticket tent by the start
  const r = seeded(14);
  for (const [x, z] of [[-4.1, -1.35], [-3.3, -1.5], [-2.2, -1.42], [-0.9, -1.5], [0.6, -1.42], [1.9, -1.5], [3.1, -1.44], [4.1, -1.3], [4.18, 1.05], [-4.2, 0.2], [2.7, 1.28], [-1.4, 1.28]]) {
    const h = 0.26 + r() * 0.24;
    k.put("trunk", rod(0.022, 0.03, 8), [x, 0.08, z], [0, 0, 0], [1, 0.18, 1]);
    for (let j = 0; j < 3; j++) k.put(j % 2 ? "leaf2" : "leaf", new THREE.ConeGeometry(0.2 - j * 0.045, h, 9), [x, 0.2 + j * h * 0.5 + h / 2, z], [0, j, 0]);
  }
  const tx = -3.42;
  for (let i = 0; i < 10; i++) k.put(i % 2 ? "tent" : "stripe", new THREE.CylinderGeometry(0.06, 0.34, 0.26, 3, 1, false, (i / 10) * Math.PI * 2, Math.PI / 5), [tx, 0.6, 1.16]);
  k.put("stripe", rod(0.26, 0.26, 28), [tx, 0.24, 1.16], [0, 0, 0], [1, 0.46, 1]);
  k.put("gate", new THREE.SphereGeometry(0.045, 16, 12), [tx, 0.77, 1.16]);
  return k.done();
}

/** A car with someone in it, arms up. Its nose looks along x. */
function buildCar(color) {
  const k = kit({
    paint: new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
    dark: new THREE.MeshStandardMaterial({ color: "#14203A", roughness: 0.6 }),
    trim: new THREE.MeshPhysicalMaterial({ color: "#FFE3A1", roughness: 0.25, metalness: 0.6 }),
    skin: new THREE.MeshStandardMaterial({ color: "#C98F6B", roughness: 0.6 }),
    shirt: new THREE.MeshStandardMaterial({ color: "#FFF4E2", roughness: 0.7 }),
    hair: new THREE.MeshStandardMaterial({ color: "#2A1C1A", roughness: 0.8 }),
  });
  k.put("paint", new RoundedBoxGeometry(0.34, 0.13, 0.25, 5, 0.05), [0, 0.09, 0]);
  k.put("paint", new RoundedBoxGeometry(0.09, 0.2, 0.25, 5, 0.04), [-0.125, 0.15, 0], [0, 0, 0.16]);
  k.put("dark", new RoundedBoxGeometry(0.17, 0.05, 0.19, 3, 0.02), [0.01, 0.142, 0]);
  k.put("trim", new RoundedBoxGeometry(0.3, 0.016, 0.262, 3, 0.007), [0.01, 0.075, 0]);
  k.put("trim", new THREE.SphereGeometry(0.02, 14, 10), [0.17, 0.1, 0.07]);
  k.put("trim", new THREE.SphereGeometry(0.02, 14, 10), [0.17, 0.1, -0.07]);
  for (const x of [0.1, -0.1]) for (const z of [0.13, -0.13]) k.put("dark", rod(0.034, 0.034, 16), [x, 0.025, z], [Math.PI / 2, 0, 0], [1, 0.03, 1]);
  k.put("shirt", new THREE.CapsuleGeometry(0.045, 0.06, 6, 14), [-0.03, 0.205, 0]);
  k.put("skin", new THREE.SphereGeometry(0.04, 20, 14), [-0.025, 0.31, 0]);
  k.put("hair", new THREE.SphereGeometry(0.0425, 20, 14, 0, Math.PI * 2, 0, 1.45), [-0.032, 0.315, 0], [0, 0, 0.35]);
  for (const s of [1, -1]) k.put("skin", new THREE.CapsuleGeometry(0.013, 0.12, 4, 8), [-0.005, 0.31, s * 0.07], [s * 0.32, 0, -0.25]);
  return k.done();
}

/** A big wheel turning in the distance. */
function buildWheel() {
  const k = kit({ steel: new THREE.MeshStandardMaterial({ color: "#2B5478", roughness: 0.5, metalness: 0.3 }), lit: new THREE.MeshBasicMaterial({ color: "#FFD88A", toneMapped: false }) });
  for (const z of [0.09, -0.09]) k.put("steel", new THREE.TorusGeometry(1.15, 0.016, 8, 72), [0, 0, z]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    k.put("steel", rod(0.009, 0.009, 6), [Math.cos(a) * 0.575, Math.sin(a) * 0.575, 0], [0, 0, a - Math.PI / 2], [1, 1.15, 1]);
    for (let j = 0; j < 3; j++) k.put("lit", new THREE.SphereGeometry(0.015, 8, 6), [Math.cos(a + j * 0.175) * 1.15, Math.sin(a + j * 0.175) * 1.15, 0.11]);
  }
  k.put("steel", new THREE.SphereGeometry(0.08, 16, 12));
  return k.done();
}

function Park({ state }) {
  const { camera, size } = useThree();
  const drag = useTurn(0.5);
  const made = useMemo(() => ({ park: buildPark(), wheel: buildWheel(), cars: LINES.map(([id]) => [0, 1, 2].map(() => buildCar(COLORS[id]))) }), []);
  const lines = useMemo(() => LINES.map(([id, z]) => trackOf(id, z)), []);
  const glowMap = useMemo(() => makeGlowTexture(), []);
  const mats = useMemo(
    () => ({
      bulb: new THREE.MeshBasicMaterial({ toneMapped: false }),
      dot: new THREE.MeshBasicMaterial({ color: "#DDF6FF", transparent: true, opacity: 0.8, toneMapped: false }),
      glow: LINES.map(([id]) => new THREE.MeshBasicMaterial({ map: glowMap, color: COLORS[id], transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })),
      shade: new THREE.MeshBasicMaterial({ map: glowMap, color: "#01060F", transparent: true, opacity: 0.8, depthWrite: false }),
      cabin: new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.6 }),
      star: new THREE.MeshBasicMaterial({ color: "#CFEFFF", transparent: true, opacity: 0.75 }),
      leg: new THREE.MeshStandardMaterial({ color: "#2B5478", roughness: 0.5 }),
    }),
    [glowMap],
  );
  const geo = useMemo(() => ({ ball: new THREE.SphereGeometry(1, 12, 9), plane: new THREE.PlaneGeometry(1, 1), cabin: new RoundedBoxGeometry(1, 1, 1, 3, 0.25), leg: rod(0.02, 0.035, 8) }), []);
  useEffect(
    () => () => {
      [made.park, made.wheel, ...made.cars.flat()].forEach((x) => x.dispose());
      [glowMap, ...Object.values(geo), ...Object.values(mats).flat()].forEach((x) => x.dispose());
    },
    [made, geo, mats, glowMap],
  );
  // a string of bulbs down both sides of each track, and round the gate
  const bulbs = useMemo(() => {
    const out = [];
    lines.forEach((line, l) => {
      const n = Math.round(line.getLength() / 0.12);
      for (let i = 0; i <= n; i++) for (const s of [1, -1]) out.push({ p: line.getPointAt(i / n).add(V(0, 0.012, s * 0.18)), t: i / n, line: l, r: 0.0165 });
    });
    const gx = xOf(STOP);
    for (let i = 0; i <= 18; i++) for (const s of [1, -1]) out.push({ p: V(gx + s * 0.058, 1.55, -1.05 + (i / 18) * 2.1), t: -1, line: 2, r: 0.021, i });
    return out;
  }, [lines]);
  const dots = useMemo(() => Array.from({ length: 47 }, (_, i) => V(-HALF + (i / 46) * HALF * 2, HIGH, -0.86)), []);
  const stars = useMemo(() => {
    const r = seeded(31);
    return Array.from({ length: 70 }, () => ({ p: V((r() - 0.5) * 15, 1.4 + r() * 4.2, -4.5 - r() * 2), s: 0.008 + r() * 0.016, a: r() * 6 }));
  }, []);
  const refs = useRef({});
  const keep = (k) => (el) => (refs.current[k] = el);
  const cars = useRef([[], []]);
  const now = useRef({ w: FROM, x: 0 });
  const q = useMemo(() => ({ m: new THREE.Matrix4(), p: V(), c: new THREE.Color(), a: new THREE.Color(), turn: new THREE.Quaternion(), s: V() }), []);
  const tint = useMemo(() => [new THREE.Color(COLORS.med), new THREE.Color(COLORS.both), new THREE.Color("#FFF1C2")], []);
  useEffect(() => {
    dots.forEach((d, i) => refs.current.dots.setMatrixAt(i, q.m.makeScale(0.016, 0.016, 0.016).setPosition(d)));
    refs.current.dots.instanceMatrix.needsUpdate = true;
    bulbs.forEach((b, i) => refs.current.bulbs.setMatrixAt(i, q.m.makeScale(b.r, b.r, b.r).setPosition(b.p)));
    refs.current.bulbs.instanceMatrix.needsUpdate = true;
  }, [dots, bulbs, q]);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const n = now.current;
    const R = refs.current;
    n.w = ease(n.w, state.current.week, dt, 7);
    const x = xOf(n.w);
    lines.forEach((line, l) => {
      const at = lengthAt(line, x);
      n[l] = at;
      cars.current[l].forEach((car, i) => {
        if (!car) return;
        const u = THREE.MathUtils.clamp(at - (i * 0.37) / line.getLength(), 0.0005, 0.9995);
        line.getPointAt(u, car.position);
        const T = line.getTangentAt(u, q.p);
        car.rotation.z = Math.atan2(T.y, T.x);
        car.visible = at - (i * 0.37) / line.getLength() > -0.004 || i === 0;
        car.position.y += 0.02 + Math.abs(Math.sin(t * 21 + i)) * 0.004;
      });
      const lead = cars.current[l][0];
      if (lead) R[`glow${l}`].position.set(lead.position.x, lead.position.y + 0.15, lead.position.z + 0.02);
    });
    // lights come on behind each train; the gate's chase one another
    bulbs.forEach((b, i) => {
      const on = b.line === 2 ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 5 - b.i * 0.9)) : smooth(n[b.line] - b.t, -0.006, 0.012) * (0.82 + 0.18 * Math.sin(t * 3 + i));
      R.bulbs.setColorAt(i, q.c.copy(tint[b.line]).multiplyScalar(0.16 + on * 1.5));
    });
    R.bulbs.instanceColor.needsUpdate = true;
    // the wheel turns, and its cabins hang level
    R.wheel.rotation.z = t * 0.1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.1;
      R.cabins.setMatrixAt(i, q.m.compose(q.p.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15 - 0.09, 0), q.turn.identity(), q.s.set(0.13, 0.13, 0.13)));
      if (!R.painted) R.cabins.setColorAt(i, q.c.set(["#FF6E5C", "#F6C453", "#3FE0D0", "#8FA8FF"][i % 4]).multiplyScalar(0.75));
    }
    R.painted = true;
    R.cabins.instanceMatrix.needsUpdate = true;

    // the view: all of it on a wide box, following the trains on a narrow one
    const aspect = size.width / size.height;
    const wide = smooth(aspect, 1.0, 1.65);
    const span = THREE.MathUtils.lerp(4.5, 9.0, wide);
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const far = Math.max(span / 2 / (tan * aspect), 4.1 / 2 / tan);
    const room = Math.max(0, 4.4 - far * tan * aspect);
    n.x = ease(n.x, THREE.MathUtils.clamp(x + 0.25, -room, room), dt, 3);
    const yaw = -0.16 + drag.current * -1 + st.pointer.x * 0.07 + Math.sin(t * 0.25) * 0.03;
    camera.position.set(n.x + Math.sin(yaw) * far, 1.45 + far * 0.17, Math.cos(yaw) * far * 0.98);
    camera.lookAt(n.x, 1.5, 0);
    camera.updateMatrixWorld();
    const tell = (id, v) => {
      const el = state.current.marks?.[id];
      if (!el) return;
      q.p.copy(v).project(camera);
      el((q.p.x * 0.5 + 0.5) * size.width, (0.5 - q.p.y * 0.5) * size.height);
    };
    [...LINES.entries()].reverse().forEach(([l, [id]]) => cars.current[l][0] && tell(id, q.s.copy(cars.current[l][0].position).add(V(0, 0.42, 0))));
    tell("gate", q.s.set(xOf(STOP), 1.92, 0));
    tell("start", q.s.set(wide > 0.5 ? HALF - 0.9 : n.x + far * tan * aspect * 0.52, HIGH + 0.1, -0.86));
  });
  return (
    <>
      <mesh geometry={geo.plane} material={mats.shade} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0.2]} scale={[13, 6, 1]} />
      <primitive object={made.park.root} />
      <group position={[2.5, 1.75, -2.7]} scale={1.25}>
        <primitive ref={keep("wheel")} object={made.wheel.root} />
        <instancedMesh ref={keep("cabins")} args={[geo.cabin, mats.cabin, 12]} frustumCulled={false} />
        {[0.5, -0.5].map((s) => (
          <mesh key={s} geometry={geo.leg} material={mats.leg} position={[s * 0.6, -0.72, 0]} rotation={[0, 0, s * 0.8]} scale={[1, 1.58, 1]} />
        ))}
      </group>
      <Stars at={stars} geo={geo.ball} mat={mats.star} />
      <instancedMesh ref={keep("bulbs")} args={[geo.ball, mats.bulb, bulbs.length]} frustumCulled={false} />
      <instancedMesh ref={keep("dots")} args={[geo.ball, mats.dot, dots.length]} frustumCulled={false} />
      {made.cars.map((train, l) => (
        <group key={l}>
          {train.map((c, i) => (
            <primitive key={i} ref={(el) => (cars.current[l][i] = el)} object={c.root} />
          ))}
          <sprite ref={keep(`glow${l}`)} scale={[1.5, 1.5, 1]}>
            <spriteMaterial map={glowMap} color={COLORS[LINES[l][0]]} transparent opacity={0.34} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      ))}
    </>
  );
}

function Stars({ at, geo, mat }) {
  const mesh = useRef();
  useEffect(() => {
    const m = new THREE.Matrix4();
    at.forEach((s, i) => mesh.current.setMatrixAt(i, m.makeScale(s.s, s.s, s.s).setPosition(s.p)));
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [at]);
  return <instancedMesh ref={mesh} args={[geo, mat, at.length]} frustumCulled={false} />;
}

/** How far along a track (0 to 1) it is above a given x. */
function lengthAt(line, x) {
  let [a, b] = [0, 1];
  const p = (lengthAt.p ??= V());
  for (let i = 0; i < 18; i++) {
    const m = (a + b) / 2;
    if (line.getPointAt(m, p).x < x) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

export default function CoasterScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.42}>
      <ambientLight intensity={0.35} color="#8FC7FF" />
      <directionalLight position={[-4, 6, 6]} intensity={1.7} color="#FFE9C8" />
      <directionalLight position={[5, 3, -5]} intensity={1.5} color="#5FB8FF" />
      <Park state={state} />
    </Shell>
  );
}
