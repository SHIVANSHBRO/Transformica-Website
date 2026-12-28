// "Why it feels harder" on /pcos, as a working model on a table: muscle,
// insulin, ovaries and waist, joined in a ring by glass pipes. What flows in
// each pipe is what really passes between them: sugar left in the blood,
// insulin (drawn as keys), testosterone, and fat. Food, strength, sleep and
// medical care each slow the ring and calm the part they act on.
//   state.on: which of "food" | "strength" | "sleep" | "doctor" are switched on
//   state.look: a station's id to move in on, or null for the whole table
//   state.marks: functions, by station id, given where its label belongs
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeGlowTexture } from "../materials.js";
import { FOLLICLES, OVARY, fatCells, keyGeometry, muscleGeometry, ovaryGeometry, pancreasGeometry, tapeGeometry, tapeTexture, wombGeometry } from "./organs.js";
import { PUSH, STATIONS } from "../../goals/loop.js";
import { Shell, ease, seeded, useModels, useTurn } from "./shell.jsx";

const FOV = 26;
const LOOK = { at: [0, 6, 9], to: [0, 0, 0] };
const MINT = new THREE.Color("#2BE3A6");
const HOT = new THREE.Color("#FF4F8B");
const MID = new THREE.Color("#9A7BFF");
const smooth = THREE.MathUtils.smoothstep;
/** From hot pink to mint by way of violet, so halfway never looks muddy. */
const heat = (out, k) => (k < 0.5 ? out.copy(HOT).lerp(MID, k * 2) : out.copy(MID).lerp(MINT, k * 2 - 1));

/** Where the four stand: a wide ring on computers, a deep one on phones. */
function layout(aspect) {
  const wide = smooth(aspect, 0.85, 1.7);
  const A = THREE.MathUtils.lerp(1.66, 3.5, wide);
  const B = THREE.MathUtils.lerp(2.35, 2.2, wide);
  return { A, B, at: { muscle: [0, -B], insulin: [A, 0], ovaries: [0, B], waist: [-A, 0] } };
}

/* ─── glass pipe: clear in the middle, bright at the edge ─────────────── */
export const pipeMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uRim: { value: HOT.clone() }, uTime: { value: 0 }, uSpeed: { value: 1 } },
    vertexShader: "varying vec3 vN; varying vec3 vE; varying vec2 vT; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vE = -m.xyz; vT = uv; gl_Position = projectionMatrix * m; }",
    fragmentShader: `uniform vec3 uRim; uniform float uTime; varying vec3 vN; varying vec3 vE; varying vec2 vT;
      void main(){
        vec3 n = normalize(vN); vec3 e = normalize(vE);
        float f = pow(1.0 - abs(dot(n, e)), 2.2);
        float shine = pow(max(0.0, dot(n, normalize(normalize(vec3(-0.3, 0.9, 0.4)) + e))), 60.0);
        float run = pow(0.5 + 0.5 * sin(vT.x * 18.0 - uTime), 14.0);
        vec3 c = uRim * (0.25 + f * 1.3 + run * 0.7) + vec3(1.0) * shine * 0.9;
        gl_FragColor = vec4(c, clamp(0.07 + f * 0.75 + shine * 0.8 + run * 0.12, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

const MODELS = { muscle: muscleGeometry, pancreas: pancreasGeometry, womb: wombGeometry, ovary: ovaryGeometry, key: keyGeometry };

function Machine({ state, models }) {
  const { size, camera } = useThree();
  const aspect = size.width / size.height;
  const L = useMemo(() => layout(aspect), [aspect]);
  const drag = useTurn(0.6);
  const root = useRef();
  const refs = useRef({});
  const keep = (k) => (el) => (refs.current[k] = el);
  const calm = useRef({ muscle: 0, insulin: 0, ovaries: 0, waist: 0, all: 0 });
  const seg = useRef([0, 0, 0, 0]);
  const clock = useRef(0);
  const cam = useRef({ x: 0, y: 0.35, z: 0.36, k: 1 });
  const month = useRef(0.1);

  const geo = useMemo(
    () => ({
      ...models, tape: tapeGeometry(0.2),
      ball: new THREE.SphereGeometry(1, 28, 20), cube: new RoundedBoxGeometry(1, 1, 1, 3, 0.14), pad: new THREE.CylinderGeometry(1, 1.04, 0.14, 72), ring: new THREE.TorusGeometry(1, 0.022, 10, 96),
      collar: new THREE.TorusGeometry(0.2, 0.045, 14, 40), lock: new THREE.CylinderGeometry(0.2, 0.2, 0.07, 48), hole: new THREE.CircleGeometry(0.042, 24), slot: new THREE.PlaneGeometry(0.034, 0.1), plane: new THREE.PlaneGeometry(1, 1),
      arc: new THREE.TorusGeometry(0.62, 0.075, 18, 48, Math.PI / 2 - 0.3), post: new THREE.CylinderGeometry(0.03, 0.05, 1, 16),
    }),
    [models],
  );
  const tape = useMemo(() => tapeTexture(), []);
  const blob = useMemo(() => makeGlowTexture(), []);
  const mats = useMemo(() => {
    const flesh = (emissive) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.22, emissive, emissiveIntensity: 0.05 });
    const lamp = () => new THREE.MeshBasicMaterial({ color: HOT.clone(), toneMapped: false });
    return {
      muscle: flesh("#FF2E2E"), pancreas: flesh("#FF8A2B"), womb: flesh("#FF5E8A"),
      pearl: new THREE.MeshPhysicalMaterial({ color: "#FFF0F4", roughness: 0.14, clearcoat: 1, emissive: "#FF9CBB", emissiveIntensity: 0.2 }),
      egg: new THREE.MeshPhysicalMaterial({ color: "#FFE2A6", roughness: 0.16, clearcoat: 1, emissive: "#FFB02E", emissiveIntensity: 0.7 }),
      fat: new THREE.MeshPhysicalMaterial({ color: "#FFBE4A", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: "#B25B00", emissiveIntensity: 0.3 }),
      sugar: new THREE.MeshPhysicalMaterial({ color: "#FFF3DD", roughness: 0.5, clearcoat: 0.35, emissive: "#FFB057", emissiveIntensity: 0.22 }),
      key: new THREE.MeshPhysicalMaterial({ color: "#4C7DFF", metalness: 0.45, roughness: 0.22, clearcoat: 1, emissive: "#2246D8", emissiveIntensity: 0.5 }),
      hormone: new THREE.MeshPhysicalMaterial({ color: "#C79BFF", roughness: 0.2, clearcoat: 1, emissive: "#8B4DFF", emissiveIntensity: 0.6 }),
      drop: new THREE.MeshPhysicalMaterial({ color: "#FFC861", roughness: 0.15, clearcoat: 1, emissive: "#C46A00", emissiveIntensity: 0.4 }),
      steel: new THREE.MeshStandardMaterial({ color: "#D9DEEE", metalness: 1, roughness: 0.24 }),
      dark: new THREE.MeshBasicMaterial({ color: "#0B0F28" }),
      table: new THREE.MeshPhysicalMaterial({ color: "#181C46", roughness: 0.55, metalness: 0.1, clearcoat: 0.45, clearcoatRoughness: 0.45 }),
      pad: new THREE.MeshPhysicalMaterial({ color: "#232A5C", roughness: 0.4, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.3 }),
      tape: new THREE.MeshStandardMaterial({ map: tape, roughness: 0.6, side: THREE.DoubleSide }),
      shade: new THREE.MeshBasicMaterial({ map: blob, color: "#04061A", transparent: true, opacity: 0.85, depthWrite: false }),
      off: new THREE.MeshPhysicalMaterial({ color: "#2B3266", roughness: 0.4, clearcoat: 0.6 }),
      lamps: Object.fromEntries(STATIONS.map((s) => [s, lamp()])), rim: lamp(), lock: lamp(),
      arcs: [0, 1, 2, 3].map(() => new THREE.MeshPhysicalMaterial({ color: "#2B3266", roughness: 0.28, clearcoat: 1, emissive: MINT, emissiveIntensity: 0 })),
      glow: Object.fromEntries(STATIONS.map((s) => [s, new THREE.MeshBasicMaterial({ map: blob, color: HOT.clone(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })])),
      pipes: [0, 1, 2, 3].map(pipeMaterial),
    };
  }, [tape, blob]);
  useEffect(
    () => () => {
      [tape, blob, ...Object.values(geo)].forEach((x) => x.dispose());
      Object.values(mats).forEach((x) => (x.dispose ? x.dispose() : Object.values(x).forEach((y) => y.dispose())));
    },
    [geo, mats, tape, blob],
  );

  // a pipe hops from each station to the next, round the ring
  const pipes = useMemo(() => {
    const cut = Math.min(0.5, 0.98 / Math.min(L.A, L.B));
    return [0, 1, 2, 3].map((i) => {
      const from = -Math.PI / 2 + (i * Math.PI) / 2;
      const pts = Array.from({ length: 13 }, (_, k) => {
        const t = k / 12;
        const a = from + cut + t * (Math.PI / 2 - cut * 2);
        return new THREE.Vector3(Math.cos(a) * L.A, 0.42 + Math.sin(Math.PI * t) * 0.34, Math.sin(a) * L.B);
      });
      const line = new THREE.CatmullRomCurve3(pts);
      return { line, geo: new THREE.TubeGeometry(line, 72, 0.185, 24), ends: [0, 1].map((t) => ({ p: line.getPointAt(t), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), line.getTangentAt(t)) })) };
    });
  }, [L]);
  useEffect(() => () => pipes.forEach((p) => p.geo.dispose()), [pipes]);
  const rim = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => new THREE.Vector3(Math.cos((i / 64) * Math.PI * 2) * (L.A + 1.17), -0.02, Math.sin((i / 64) * Math.PI * 2) * (L.B + 1.17))), true), 220, 0.026, 8, true), [L]);
  useEffect(() => () => rim.dispose(), [rim]);

  const cells = useMemo(() => fatCells(26, 9), []);
  const flows = useMemo(() => {
    const r = seeded(3);
    return [0, 1, 2, 3].map(() => Array.from({ length: 15 }, (_, i) => ({ t: i / 15 + r() * 0.03, a: r() * 6.28, r: r() * 0.075, spin: r() * 6 })));
  }, []);
  const pile = useMemo(() => {
    const r = seeded(19);
    return Array.from({ length: 34 }, (_, i) => {
      const a = r() * 6.28;
      const n = i < 20 ? [i / 20, 0.76, 0.06] : i < 29 ? [i / 9, 0.58, 0.06] : [i / 5 + 0.05, 0.68, 0.17];
      const b = n[0] * Math.PI * 2 + a * 0.012;
      const d = n[1] + r() * 0.03;
      return { p: new THREE.Vector3(Math.cos(b) * d, n[2], Math.sin(b) * d), e: new THREE.Euler(0, r() * 3, 0), s: 0.115 + r() * 0.02, go: r() };
    });
  }, []);
  const halo = useMemo(() => {
    const r = seeded(29);
    return Array.from({ length: 12 }, (_, i) => ({ a: (i / 12) * 6.28 + r() * 0.3, r: 0.86 + r() * 0.16, y: (r() - 0.5) * 0.75, v: 0.35 + r() * 0.2, s: 0.27 + r() * 0.07, at: i / 12 }));
  }, []);

  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const eu = useMemo(() => new THREE.Euler(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  const c = useMemo(() => new THREE.Color(), []);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const R = refs.current;
    const { on, look, marks } = state.current;
    const C = calm.current;
    for (const s of STATIONS) C[s] = ease(C[s], Math.min(1, on.reduce((n, id) => n + (PUSH[id][s] ?? 0), 0)), dt, 2.6);
    C.all = ease(C.all, on.length / 4, dt, 2.6);
    const speed = 1 - C.all * 0.8;
    clock.current += dt * speed;
    const run = clock.current;

    // lamps and pipes go from hot pink to mint
    STATIONS.forEach((s, i) => {
      heat(c, smooth(C[s], 0.1, 0.8));
      mats.lamps[s].color.copy(c);
      mats.glow[s].color.copy(c);
      mats.glow[s].opacity = 0.34 + 0.12 * Math.sin(t * 2.2 + i) + (look === s ? 0.2 : 0);
      heat(mats.pipes[i].uniforms.uRim.value, smooth(C.all, 0.05, 0.95));
      mats.pipes[i].uniforms.uTime.value = run * 5;
    });
    heat(mats.rim.color, C.all);
    ["food", "strength", "sleep", "doctor"].forEach((id, i) => {
      const s = (seg.current[i] = ease(seg.current[i], on.includes(id) ? 1 : 0, dt, 6));
      mats.arcs[i].emissiveIntensity = s * 0.85;
      mats.arcs[i].color.set("#2B3266").lerp(MINT, s);
      R[`arc${i}`].position.y = 0.1 + s * 0.09;
    });

    // what travels in the pipes: fewer, slower, as the ring calms
    flows.forEach((f, i) => {
      const mesh = R[`flow${i}`];
      const line = pipes[i].line;
      f.forEach((o, k) => {
        const u = (((o.t + run * 0.17) % 1) + 1) % 1;
        line.getPointAt(u, p);
        p.x += Math.cos(o.a + u * 7) * o.r;
        p.y += Math.sin(o.a + u * 7) * o.r;
        const show = (i === 1 && k % 3 === 2 ? 0 : 1) * smooth(1 - C.all * 0.72 - k / 15, 0, 0.08) * smooth(Math.min(u, 1 - u), 0, 0.06);
        sc.setScalar(show * [0.085, 0.3, 0.07, 0.078][i]);
        if (i === 1) q.setFromEuler(eu.set(o.spin + run * 1.5, o.a + run, 0.4));
        else q.setFromEuler(eu.set(o.spin + run * 2, o.a, run));
        mesh.setMatrixAt(k, m.compose(p, q, sc));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });

    // muscle: sugar waits outside; training turns the lock and it goes in
    const open = C.muscle;
    const flex = open * (0.5 + 0.5 * Math.sin(t * 2.4));
    R.muscle.scale.set(0.92 * (1 - flex * 0.05), 1.08 * (1 + flex * 0.1), 1.08 * (1 + flex * 0.1));
    R.muscle.position.y = 0.9 + Math.sin(t * 1.1) * 0.02;
    mats.muscle.emissiveIntensity = 0.03 + open * (0.22 + flex * 0.12);
    pile.forEach((o, k) => {
      const go = (o.go + t * 0.22) % 1;
      const inn = open * smooth(go, 0.2, 0.9);
      p.copy(o.p).lerp(sc.set(o.p.x * 0.15, 0.85, 0.1), inn);
      p.y += Math.sin(Math.PI * inn) * 0.35;
      q.setFromEuler(eu.set(inn * 4, o.e.y, inn * 3));
      R.pile.setMatrixAt(k, m.compose(p, q, sc.setScalar(o.s * (1 - smooth(inn, 0.75, 1)) * (1 - open * 0.25 * (k % 3 === 0 ? 4 : 0)))));
    });
    R.pile.instanceMatrix.needsUpdate = true;
    const jam = Math.sin(t * 13) * 0.08 * (1 - smooth(open, 0.2, 0.6)) * smooth(Math.sin(t * 1.7), 0.1, 0.5);
    R.turnkey.rotation.x = jam + smooth(open, 0.2, 0.8) * 1.57;
    heat(mats.lock.color, smooth(open, 0.3, 0.7));

    // the pancreas: a crowd of keys when insulin is high, a handful when it isn't
    R.pancreas.position.y = 0.86 + Math.sin(t * 1.2 + 1) * 0.025;
    R.pancreas.scale.setScalar(0.88 * (1 + (1 - C.insulin) * 0.03 * Math.sin(t * 5)));
    mats.pancreas.emissiveIntensity = 0.05 + (1 - C.insulin) * 0.2;
    halo.forEach((o, k) => {
      const a = o.a + t * o.v * (1 - C.insulin * 0.5);
      p.set(Math.cos(a) * o.r, 0.9 + o.y + Math.sin(t + k) * 0.04, Math.sin(a) * o.r * 0.8);
      q.setFromEuler(eu.set(Math.sin(t + k) * 0.4, -a + 0.6, 0.5));
      R.halo.setMatrixAt(k, m.compose(p, q, sc.setScalar(o.s * smooth(1 - C.insulin * 0.82 - o.at, 0, 0.1))));
    });
    R.halo.instanceMatrix.needsUpdate = true;

    // the ovaries: many small follicles stall; settled, one ripens and is let go into the tube
    const ripe = C.ovaries * smooth(C.all, 0.2, 0.55);
    R.womb.position.y = 0.92 + Math.sin(t * 1.0 + 2) * 0.02;
    month.current = ripe > 0.25 ? (month.current + dt * 0.13) % 1 : ease(month.current, 0.02, dt, 1.5);
    const grow = smooth(month.current, 0.05, 0.55);
    const go = smooth(month.current, 0.62, 0.97);
    p.copy(FOLLICLES[1]);
    R.egg.position.set(OVARY.x + p.x * (1 + grow * 0.35), OVARY.y + p.y * (1 + grow * 0.5), OVARY.z + p.z * (1 + grow * 0.3));
    R.egg.position.lerp(sc.set(1.43, 0.02, 0.16), smooth(go, 0, 0.35)).lerp(sc.set(1.2, 0.62, 0.14), smooth(go, 0.35, 0.7)).lerp(sc.set(0.4, 0.5, 0.2), smooth(go, 0.7, 1));
    R.egg.scale.setScalar(0.05 + ripe * (grow * 0.1 - go * 0.05) - smooth(go, 0.92, 1) * 0.05);
    R.pearls.forEach((el, k) => el.scale.setScalar(0.055 * (1 - ripe * (0.35 + 0.2 * (k % 3)))));
    mats.womb.emissiveIntensity = 0.06 + 0.05 * Math.sin(t * 2);

    // the waist: cells shrink a little and the tape draws in
    const slim = C.waist;
    R.waist.position.y = 0.92 + Math.sin(t * 0.9 + 3) * 0.02;
    R.waist.scale.setScalar(0.82 * (1 - slim * 0.2) * (1 + (1 - slim) * 0.015 * Math.sin(t * 2)));
    R.waist.rotation.y = t * 0.12;
    tape.offset.x = -slim * 0.05;

    // the view
    root.current.rotation.y = drag.current + st.pointer.x * 0.05;
    const to = look ? L.at[look] : null;
    const v = cam.current;
    v.x = ease(v.x, to ? to[0] : 0, dt, 2.4);
    v.z = ease(v.z, to ? to[1] : 0.36, dt, 2.4);
    v.y = ease(v.y, to ? 0.75 : 0.35, dt, 2.4);
    v.k = ease(v.k, to ? 0.52 : 1, dt, 2.2);
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const far = Math.max((L.A + 1.16) / (tan * aspect), (L.B * 0.78 + 1.5) / tan) * v.k;
    const up = THREE.MathUtils.lerp(0.3, 0.74, v.k * 2 - 1);
    camera.position.set(v.x, v.y + far * Math.sin(up), v.z + far * Math.cos(up));
    camera.lookAt(v.x, v.y, v.z);
    camera.updateMatrixWorld();
    root.current.updateMatrixWorld();

    for (const s of STATIONS) {
      const mark = marks?.current?.[s];
      if (!mark) continue;
      p.set(L.at[s][0], 0, L.at[s][1]).applyMatrix4(root.current.matrixWorld);
      // on a phone the top one goes above its object, clear of the middle
      if (s === "muscle" && size.width < size.height * 1.25) p.y = 2.05;
      else p.z += 1.0;
      p.project(camera);
      mark((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height);
    }
    const mid = marks?.current?.middle;
    if (mid) {
      p.set(0, 0.1, 0).project(camera);
      mid((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height);
    }
  });

  const pad = (s, children) => (
    <group key={s} position={[L.at[s][0], 0, L.at[s][1]]}>
      <mesh geometry={geo.plane} material={mats.glow[s]} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} scale={3.3} />
      <mesh geometry={geo.pad} material={mats.pad} position={[0, 0.08, 0]} scale={[0.96, 1, 0.96]} />
      <mesh geometry={geo.ring} material={mats.lamps[s]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.152, 0]} scale={0.93} />
      <mesh geometry={geo.plane} material={mats.shade} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.157, 0.02]} scale={[1.9, 1.35, 1]} />
      {children}
    </group>
  );

  return (
    <group ref={root}>
      <mesh geometry={geo.pad} material={mats.table} position={[0, -0.12, 0]} scale={[L.A + 1.2, 1.4, L.B + 1.2]} />
      <mesh geometry={rim} material={mats.rim} />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} ref={keep(`arc${i}`)} geometry={geo.arc} material={mats.arcs[i]} rotation={[-Math.PI / 2, 0, Math.PI / 2 - (i + 1) * (Math.PI / 2) + 0.15]} position={[0, 0.1, 0]} scale={aspect < 1 ? 0.92 : 1.12} />
      ))}

      {pad(
        "muscle",
        <>
          <group ref={keep("muscle")} rotation={[0.1, -0.12, 0.12]} position={[0, 0.9, 0]}>
            <mesh geometry={geo.muscle} material={mats.muscle} />
          </group>
          <group position={[0.16, 0.8, 0.42]} rotation={[-0.2, 0.72, 0]} scale={1.35}>
            <mesh geometry={geo.lock} material={mats.steel} rotation={[Math.PI / 2, 0, 0]} />
            <mesh geometry={geo.ring} material={mats.lock} position={[0, 0, 0.037]} scale={[0.165, 0.165, 0.6]} />
            <mesh geometry={geo.hole} material={mats.dark} position={[0, 0.03, 0.037]} />
            <mesh geometry={geo.slot} material={mats.dark} position={[0, -0.03, 0.037]} />
            <group rotation={[0, Math.PI / 2, 0]} position={[0, 0.02, 0.23]}>
              <group ref={keep("turnkey")}>
                <mesh geometry={geo.key} material={mats.key} scale={0.5} position={[-0.04, 0, 0]} />
              </group>
            </group>
          </group>
          <instancedMesh ref={keep("pile")} args={[geo.cube, mats.sugar, pile.length]} position={[0, 0.15, 0.06]} frustumCulled={false} />
        </>,
      )}
      {pad(
        "insulin",
        <>
          <group ref={keep("pancreas")} rotation={[0.15, 0.1, -0.1]}>
            <mesh geometry={geo.pancreas} material={mats.pancreas} />
          </group>
          <instancedMesh ref={keep("halo")} args={[geo.key, mats.key, halo.length]} frustumCulled={false} />
        </>,
      )}
      {pad(
        "ovaries",
        <group ref={keep("womb")} scale={0.82} rotation={[-0.12, 0, 0]}>
          <mesh geometry={geo.womb} material={mats.womb} />
          {[-1, 1].map((s) => (
            <group key={s} position={[s * OVARY.x, OVARY.y, OVARY.z]}>
              <mesh geometry={geo.ovary} material={mats.womb} />
              {FOLLICLES.map((f, i) => (
                <mesh
                  key={i}
                  ref={(el) => {
                    refs.current.pearls ??= [];
                    if (el) refs.current.pearls[(s + 1) * 6 + i] = el;
                  }}
                  geometry={geo.ball}
                  material={mats.pearl}
                  position={f}
                />
              ))}
            </group>
          ))}
          <mesh ref={keep("egg")} geometry={geo.ball} material={mats.egg} />
        </group>,
      )}
      {pad(
        "waist",
        <group ref={keep("waist")}>
          {cells.map((o, i) => (
            <mesh key={i} geometry={geo.ball} material={mats.fat} position={o.p} scale={o.r} />
          ))}
          <mesh geometry={geo.tape} material={mats.tape} rotation={[0.06, 0, 0.05]} scale={[0.93, 1, 0.93]} />
        </group>,
      )}

      {pipes.map((o, i) => (
        <group key={i}>
          <mesh geometry={o.geo} material={mats.pipes[i]} renderOrder={4} />
          {o.ends.map((e, k) => (
            <mesh key={k} geometry={geo.collar} material={mats.steel} position={e.p} quaternion={e.q} />
          ))}
          <instancedMesh ref={keep(`flow${i}`)} args={[[geo.cube, geo.key, geo.ball, geo.ball][i], [mats.sugar, mats.key, mats.hormone, mats.drop][i], 15]} frustumCulled={false} />
        </group>
      ))}
    </group>
  );
}

export default function LoopScene({ state, ...rest }) {
  const models = useModels(MODELS);
  if (!models) return null;
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.42}>
      <directionalLight position={[-3, 7, 5]} intensity={2.6} />
      <directionalLight position={[6, 3, -5]} intensity={2.4} color="#8AA6FF" />
      <directionalLight position={[-6, 2, -4]} intensity={1.8} color="#FF7FA8" />
      <Machine state={state} models={models} />
    </Shell>
  );
}
