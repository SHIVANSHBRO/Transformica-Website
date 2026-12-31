// /challenge: the winners' podium. First place stands on the top step with a
// medal on; each step carries its supplement stack and what it's worth. Tap a
// step and its stack jumps.
//   state.who: "woman" | "man"    state.pick: 1 | 2 | 3    state.onPick(n)
//   state.prices: { 1: "₹20,000", … }
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { prefersReducedMotion } from "../../lib/capabilities.js";
import { Lifter, loadPerson } from "../lifter.js";
import { stand } from "./outfits.js";
import { HIGH, medal, podium } from "./podium.js";
import { Shell, ease, spring, useTurn } from "./shell.jsx";
import { confetti, floodlights, grass, stands } from "./track.js";

const LOOK = { at: [0, 1.7, 6.6], to: [0.04, 1.24, 0], fit: 1.24 };
const COLORS = { woman: { top: "#F6C445", bottom: "#1B2550" }, man: { top: "#F1F3FA", bottom: "#1B2550" } };

function Set({ state }) {
  const [over, setOver] = useState(0);
  const p = useMemo(() => {
    const steps = podium(state.prices);
    const crowd = stands(11, "Winners on 15 April", { high: 3.1, half: 1 });
    crowd.root.position.set(0, 0, 1.8);
    const field = grass(12);
    field.root.position.y = -0.006;
    const lights = floodlights();
    lights.root.position.set(0, 0, -7.6);
    lights.root.scale.set(1.5, 1.35, 1.35);
    const paper = confetti(140, 5, { wide: 1.9, high: 3, deep: 1.5 });
    paper.root.rotation.y = -Math.PI / 2;
    paper.root.position.z = 0.3;
    const root = new THREE.Group();
    root.add(crowd.root, field.root, lights.root, paper.root);
    return { steps, paper, root, all: [steps, crowd, field, lights, paper] };
  }, [state.prices]);
  useEffect(() => () => p.all.forEach((x) => x.dispose()), [p]);
  useEffect(() => {
    if (!over) return undefined;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [over]);
  const still = useMemo(() => prefersReducedMotion(), []);
  const run = useRef({ 1: { x: 0, v: 0 }, 2: { x: 0, v: 0 }, 3: { x: 0, v: 0 }, was: state.pick });
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const R = run.current;
    if (R.was !== state.pick) {
      R.was = state.pick;
      R[state.pick].v = 1.55; // a hop
    }
    for (const n of [1, 2, 3]) {
      const s = R[n];
      s.v -= 6.4 * dt;
      s.x += s.v * dt;
      if (s.x < 0) {
        s.x = 0;
        s.v = Math.abs(s.v) > 0.4 ? -s.v * 0.3 : 0;
      }
      const g = p.steps.steps[n];
      g.stack.position.y = HIGH[n] + s.x;
      const lit = state.pick === n ? 0.62 : over === n ? 0.34 : 0.1;
      g.front.emissiveIntensity = ease(g.front.emissiveIntensity, lit, dt, 9);
    }
    p.paper.fall(still ? -1 : st.clock.elapsedTime + 3);
  });
  const step = (e) => e.object.userData.step;
  return (
    <>
      <primitive object={p.root} />
      <primitive
        object={p.steps.root}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta < 8 && step(e)) state.onPick?.(step(e));
        }}
        onPointerOver={(e) => (e.stopPropagation(), setOver(step(e) ?? 0))}
        onPointerOut={() => setOver(0)}
      />
    </>
  );
}

function Winner({ person }) {
  const { who } = person;
  const still = useMemo(() => prefersReducedMotion(), []);
  const p = useMemo(() => {
    const lifter = new Lifter(person);
    lifter.mesh.bindMode = THREE.DetachedBindMode;
    person.head.groups.forEach((g, i) => COLORS[who][g.mat] && lifter.mats[i].color.set(COLORS[who][g.mat]));
    const J = person.head.joints;
    const tall = J.head[1];
    const pose = stand(person.head, { right: [0.07, tall * 1.25, 0.42], left: [0.07, tall * 1.25, 0.42], elbow: [0.1, -0.2, 1], neck: -6, feet: 0.12 });
    const m = medal();
    const hang = [J.chest?.[0] ?? 0, tall * 0.785, 0];
    m.root.position.set(hang[0] + (who === "man" ? 0.158 : 0.152), hang[1], 0);
    // the ribbon: from the back of the neck, over the chest, to the medal
    const lines = [-1, 1].map((s) => {
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.05, tall * 0.957, s * 0.052), new THREE.Vector3(0.02, tall * 0.95, s * 0.07), new THREE.Vector3(0.1, tall * 0.885, s * 0.052), new THREE.Vector3(m.root.position.x, hang[1] + 0.036, s * 0.006)]);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.0062, 6), m.ribbon);
      mesh.castShadow = true;
      return mesh;
    });
    const root = new THREE.Group();
    root.add(lifter.mesh, m.root, ...lines);
    root.position.set(0, HIGH[1], -0.1);
    return { lifter, pose, root, trash: [lifter, m, ...lines.map((l) => l.geometry)] };
  }, [person, who]);
  useEffect(() => () => p.trash.forEach((x) => x.dispose()), [p]);
  const base = useMemo(() => ({ w: p.pose.wrists.map((x) => [...x]), e: p.pose.elbows.map((x) => [...x]) }), [p]);
  useFrame((st) => {
    const t = still ? 0 : st.clock.elapsedTime;
    const pump = Math.sin(t * 2.6) * 0.022;
    p.pose.wrists = base.w.map((w, i) => [w[0], w[1] + (i ? pump : -pump), w[2] + Math.sin(t * 1.3 + i) * 0.012]);
    p.pose.elbows = base.e.map((w, i) => [w[0], w[1] + (i ? pump : -pump) * 0.6, w[2]]);
    p.pose.face = [Math.sin(t * 0.6) * 0.28 - st.pointer.x * 0.15, -0.05];
    p.lifter.pose({ id: "easy" }, p.pose, Math.sin(t * 2.2) * 0.009);
    p.root.rotation.y = -Math.PI / 2;
  });
  return <primitive object={p.root} />;
}

function Turn({ children }) {
  const g = useRef();
  const drag = useTurn(0.6);
  const still = useMemo(() => prefersReducedMotion(), []);
  useFrame((st) => {
    g.current.rotation.y = drag.current + (still ? 0 : Math.sin(st.clock.elapsedTime * 0.3) * 0.07) + st.pointer.x * 0.05;
  });
  return <group ref={g}>{children}</group>;
}

export default function PodiumScene({ state, onFallback, ...rest }) {
  const [person, setPerson] = useState(null);
  const { who } = state;
  useEffect(() => {
    let alive = true;
    loadPerson(who).then((x) => alive && setPerson(x)).catch(() => alive && onFallback?.());
    return () => {
      alive = false;
    };
  }, [who, onFallback]);
  if (!person) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={28} env={0.6} shadows>
      <directionalLight position={[2.2, 5, 4.2]} intensity={2.7} color="#FFF0D6" castShadow shadow-mapSize={[1536, 1536]} shadow-camera-left={-2.6} shadow-camera-right={2.6} shadow-camera-top={2.9} shadow-camera-bottom={-1.6} shadow-camera-near={0.5} shadow-camera-far={12} shadow-bias={-0.0004} shadow-normalBias={0.018} />
      <directionalLight position={[-3, 3, -3]} intensity={2} color="#7FA0FF" />
      <Turn>
        <Set state={state} />
        <Winner key={person.who} person={person} />
      </Turn>
    </Shell>
  );
}
