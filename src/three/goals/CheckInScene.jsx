// /challenge: the check-in photo, taken for real. Someone stands on a weighing
// scale at the start line and holds up a newspaper; the phone on the tripod
// takes the picture. Drag to walk round them.
//   state.who: "woman" | "man"      state.kg: what the scale shows
//   state.date: what the paper says  state.old: last month's paper
//   state.scale: false leaves the scale out of the picture
//   state.edited: true smooths them over, the way an app would
//   state.arch: [title, line] on the arch, once
//   state.shoot.current(): a picture of the scene as it is now
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { prefersReducedMotion } from "../../lib/capabilities.js";
import { Lifter, loadPerson } from "../lifter.js";
import { stand } from "./outfits.js";
import { Shell, ease, useTurn } from "./shell.jsx";
import { arch, cone, floodlights, grass, kitBag, newspaper, phoneOnTripod, stands, straight, weighingScale } from "./track.js";

const LOOK = { at: [0, 1.38, 5.7], to: [0, 0.97, 0], fit: 1.13 };
const COLORS = { woman: { top: "#F6C445", bottom: "#1B2550" }, man: { top: "#F1F3FA", bottom: "#1B2550" } };
const STEP = 0.058; // how high the scale's plate is
// where the wrists go for each of them, and where the paper hangs
const HOLD = {
  woman: { hands: [0.262, 1.115, 0.205], paper: [0.338, 1.128, 0] },
  man: { hands: [0.292, 1.225, 0.207], paper: [0.37, 1.238, 0] },
};

function Ground({ words }) {
  const p = useMemo(() => {
    const [title, line] = words;
    const things = [straight(13, "START"), arch(title, line), kitBag(), cone(), cone(), floodlights(), phoneOnTripod(), stands(), grass()];
    const [track, over, bag, c1, c2, lights, phone, crowd, field] = things;
    over.root.position.set(0, 0, -1.75);
    bag.root.position.set(-1.2, 0, 0.16);
    bag.root.rotation.y = 0.5;
    c1.root.position.set(1.42, 0, -0.65);
    c2.root.position.set(-1.46, 0, -0.95);
    lights.root.position.set(0, 0, -7.4);
    lights.root.scale.setScalar(1.3);
    crowd.root.position.set(0, 0, 1.6);
    field.root.position.set(0, -0.012, -2);
    phone.root.position.set(1.1, 0, 1.0);
    phone.root.rotation.y = Math.PI * 0.78;
    phone.root.scale.setScalar(0.92);
    const root = new THREE.Group();
    root.add(...things.map((t) => t.root));
    track.root.position.y = -0.001;
    return { root, things };
  }, [words]);
  useEffect(() => () => p.things.forEach((t) => t.dispose()), [p]);
  return <primitive object={p.root} />;
}

function Person({ person, state }) {
  const { who } = person;
  const { gl, scene, camera } = useThree();
  const still = useMemo(() => prefersReducedMotion(), []);
  const p = useMemo(() => {
    const lifter = new Lifter(person);
    lifter.mesh.bindMode = THREE.DetachedBindMode; // so they turn with the group they're in
    person.head.groups.forEach((g, i) => COLORS[who][g.mat] && lifter.mats[i].color.set(COLORS[who][g.mat]));
    const at = HOLD[who];
    const pose = stand(person.head, { right: at.hands, left: at.hands, elbow: [-0.55, -1, 0.5], palmR: [0.25, 0.1, -1], palmL: [0.25, 0.1, -1], neck: 1, look: [0, 0], feet: 0.092 });
    pose.curl = 0.62;
    pose.fingers = [0.86, 0.5, -0.34];
    const paper = newspaper();
    paper.root.position.set(...at.paper);
    paper.root.rotation.z = -0.1;
    const scale = weighingScale();
    const body = new THREE.Group();
    body.add(lifter.mesh, paper.root);
    body.position.y = STEP;
    const root = new THREE.Group();
    root.add(body, scale.root);
    const plain = lifter.mats.map((m) => ({ roughness: m.roughness, sheen: m.sheen, coat: m.clearcoat, n: m.normalScale?.x }));
    return { lifter, pose, paper, scale, body, root, plain };
  }, [person, who]);
  useEffect(() => () => [p.lifter, p.paper, p.scale].forEach((x) => x.dispose()), [p]);
  p.paper.print(state.date, state.old);
  p.scale.say(state.kg);
  // the picture: drawn and read in one go, so the browser can't throw it away in between
  useEffect(() => {
    const { shoot } = state;
    if (!shoot) return undefined;
    shoot.current = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/webp", 0.88);
    };
    return () => {
      shoot.current = null;
    };
  }, [gl, scene, camera, state]);
  const drag = useTurn(0.62);
  const run = useRef({ out: state.scale === false ? 1 : 0, smooth: 0, yaw: 0 });
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = still ? 0 : st.clock.elapsedTime;
    const R = run.current;
    // the scale slides out of the picture, and they step down onto the track
    R.out = ease(R.out, state.scale === false ? 1 : 0, dt, 5);
    p.scale.root.position.set(-R.out * 0.5, 0, -R.out * 2.6);
    p.scale.root.visible = R.out < 0.97;
    p.body.position.y = STEP * (1 - R.out);
    R.smooth = ease(R.smooth, state.edited ? 1 : 0, dt, 6);
    p.lifter.mats.forEach((m, i) => {
      const was = p.plain[i];
      m.roughness = was.roughness + (0.16 - was.roughness) * R.smooth * 0.8;
      if (was.n) m.normalScale.setScalar(was.n * (1 - R.smooth));
      if (was.coat) m.clearcoat = was.coat + (1 - was.coat) * R.smooth; // only where there's some already: starting from none would build a new shader
    });
    p.pose.face = [Math.sin(t * 0.5) * 0.05 - st.pointer.x * 0.12, -0.02 + Math.sin(t * 0.37) * 0.015];
    p.lifter.pose({ id: "free" }, p.pose, Math.sin(t * 1.9) * 0.007);
    p.paper.root.rotation.set(Math.sin(t * 0.8) * 0.006, Math.sin(t * 0.6) * 0.012, -0.1 + Math.sin(t * 1.9) * 0.004);
    p.paper.root.position.y = HOLD[who].paper[1] + Math.sin(t * 1.9) * 0.0016;
    R.yaw = drag.current + (still ? 0 : Math.sin(t * 0.33) * 0.05) + st.pointer.x * 0.05;
    p.root.rotation.y = -Math.PI / 2 + R.yaw;
  });
  return <primitive object={p.root} />;
}

export default function CheckInScene({ state, onFallback, ...rest }) {
  const [person, setPerson] = useState(null);
  const { who = "woman" } = state;
  useEffect(() => {
    let alive = true;
    loadPerson(who).then((p) => alive && setPerson(p)).catch(() => alive && onFallback?.());
    return () => {
      alive = false;
    };
  }, [who, onFallback]);
  if (!person) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={27} env={0.62} shadows>
      <directionalLight position={[2.4, 4.4, 3.8]} intensity={2.6} color="#FFE9CF" castShadow shadow-mapSize={[1536, 1536]} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2.4} shadow-camera-bottom={-1.4} shadow-camera-near={0.5} shadow-camera-far={11} shadow-bias={-0.0004} shadow-normalBias={0.018} shadow-radius={4} />
      <directionalLight position={[-3.4, 2.2, -2.6]} intensity={2.4} color="#FF9A66" />
      <directionalLight position={[-2, 3, 4]} intensity={0.5} color="#9FB8FF" />
      <Ground words={state.arch} />
      <Person key={person.who} person={person} state={state} />
    </Shell>
  );
}
