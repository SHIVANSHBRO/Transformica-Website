// /challenge: the 13 weeks as a walk down a running track at night. A box
// turns green and a photo goes up on the line for every week done; the arch
// and the coin wait at the end. The camera follows, then comes round to the
// front at the finish.
//   state.week: 0 … 13, where to be      state.play: walk there by themselves
//   state.gets: whether the money comes back   state.who: "woman" | "man"
//   state.onWeek(n): told each week reached while walking   state.finish: the date on the arch
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { beLike, smooth } from "../../app/formScan.js";
import { prefersReducedMotion } from "../../lib/capabilities.js";
import { Lifter, loadPerson } from "../lifter.js";
import { cord, kit, rod } from "./kit.js";
import { MOVES } from "./moves.js";
import { stand } from "./outfits.js";
import { Shell, ease, spring, useTurn } from "./shell.jsx";
import { arch, coin, confetti, floodlights, grass, lanes, stands, weekBoxes, weekPhotos } from "./track.js";

const WEEKS = 13;
const GAP = 1.5; // metres to a week
const END = WEEKS * GAP;
const STRIDE = 0.5 / 0.62; // metres covered in one full step cycle (moves.js, walk)
const LOOK = { at: [-4.6, 2.3, -1.2], to: [3, 0.9, -0.5] };
const COLORS = { woman: { top: "#F6C445", bottom: "#1B2550" }, man: { top: "#F1F3FA", bottom: "#1B2550" } };

/* ─── the way there ────────────────────────────────────────────────────── */
// the track bends gently one way, then the other
const PATH = (() => {
  const list = [];
  let [x, z] = [0, 0];
  const step = 0.1;
  for (let s = -8; s <= END + 12; s += step) {
    const turn = 0.19 * Math.sin(((s - 1) / END) * Math.PI * 2);
    list.push({ x, z, turn });
    x += Math.cos(turn) * step;
    z += Math.sin(turn) * step;
  }
  return (s) => {
    const f = THREE.MathUtils.clamp((s + 8) / step, 0, list.length - 1.001);
    const a = list[Math.floor(f)];
    const b = list[Math.floor(f) + 1];
    const t = f % 1;
    const turn = a.turn + (b.turn - a.turn) * t;
    // rx, rz: towards the right-hand side of someone walking it
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, turn, rx: -Math.sin(turn), rz: Math.cos(turn) };
  };
})();
const beside = (s, right, y = 0) => {
  const p = PATH(s);
  return new THREE.Vector3(p.x + p.rx * right, y, p.z + p.rz * right);
};

const mixPose = (a, b, t) => {
  if (typeof b === "number") return a + (b - a) * t;
  if (Array.isArray(b)) return b.map((v, i) => mixPose(a[i], v, t));
  return b;
};
const KEYS = ["lean", "neck", "hip", "shoulders", "elbows", "wrists", "hips", "knees", "ankles", "feet"];
const between = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : Object.fromEntries(KEYS.map((k) => [k, mixPose(a[k], b[k], t)])));

/* ─── everything that stands still ─────────────────────────────────────── */
function useGround(finish) {
  const g = useMemo(() => {
    const root = new THREE.Group();
    const run = lanes(PATH, -7, END + 10);
    const field = grass(30);
    field.root.position.set(PATH(END / 2).x, -0.02, PATH(END / 2).z);
    const over = arch("Finish", finish, { wide: 4.5, high: 3.1, both: true });
    const e = PATH(END);
    over.root.position.set(e.x, 0, e.z);
    over.root.rotation.y = -Math.PI / 2 - e.turn;
    const crowd = stands(15, "Finish 13 weeks", { high: 3.8, half: 1.25 });
    const far = beside(END - 2, 0);
    crowd.root.position.copy(far);
    crowd.root.rotation.y = -Math.PI / 2 - e.turn;
    // more of the crowd behind the start, for when the camera turns round
    const behind = crowd.root.clone();
    behind.position.copy(beside(3, 0));
    behind.rotation.y = Math.PI / 2;
    root.add(behind);
    const lights = floodlights(5.4);
    lights.root.position.copy(beside(END + 9, 0));
    lights.root.rotation.y = -Math.PI / 2 - e.turn;
    lights.root.scale.setScalar(1.5);
    // the line the photos hang on
    const mats = { post: new THREE.MeshStandardMaterial({ color: "#E9EDF8", roughness: 0.45 }), string: new THREE.MeshStandardMaterial({ color: "#C9D2EA", roughness: 0.8 }) };
    const k = kit(mats);
    const hang = [];
    for (let i = 0; i <= WEEKS + 1; i += 2) {
      const at = beside((i - 0.5) * GAP, -2.75);
      k.put("post", rod(0.026, 0.03, 16), [at.x, 0.92, at.z], [0, 0, 0], [1, 1.84, 1]);
      k.put("post", new THREE.SphereGeometry(0.045, 20, 14), [at.x, 1.86, at.z]);
    }
    const line = [];
    for (let s = -0.5; s <= WEEKS + 0.5; s += 0.25) {
      const sag = Math.sin((((s + 0.5) % 2) / 2) * Math.PI) * 0.12;
      line.push(beside(s * GAP, -2.75, 1.82 - sag).toArray());
    }
    k.put("string", cord(line, 0.006, line.length * 3));
    for (let i = 1; i <= WEEKS; i++) hang.push(beside(i * GAP, -2.75, 1.82 - Math.sin((((i + 0.5) % 2) / 2) * Math.PI) * 0.12));
    const made = k.done();
    const boxes = weekBoxes(WEEKS);
    const photos = weekPhotos(WEEKS);
    boxes.items.forEach((b, i) => {
      b.position.copy(beside((i + 1) * GAP, -2.12));
      root.add(b);
    });
    photos.items.forEach((p, i) => {
      p.position.copy(hang[i]);
      root.add(p);
    });
    const things = [run, field, over, crowd, lights, made];
    root.add(...things.map((t) => t.root));
    return { root, boxes, photos, dispose: () => [...things, boxes, photos].forEach((t) => t.dispose()) };
  }, [finish]);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}

function Walk({ person, state }) {
  const { who } = person;
  const ground = useGround(state.finish);
  const still = useMemo(() => prefersReducedMotion(), []);
  const p = useMemo(() => {
    const lifter = new Lifter(person);
    lifter.mesh.bindMode = THREE.DetachedBindMode;
    person.head.groups.forEach((g, i) => COLORS[who][g.mat] && lifter.mats[i].color.set(COLORS[who][g.mat]));
    const tall = person.head.joints.head[1];
    const rest = stand(person.head, { right: [0.05, tall * 0.56, 0.27], left: [0.05, tall * 0.56, 0.27], neck: 1, feet: 0.09 });
    const cheer = stand(person.head, { right: [0.05, tall * 1.27, 0.4], left: [0.05, tall * 1.27, 0.4], elbow: [0.1, -0.2, 1], neck: -7, feet: 0.13 });
    const gold = coin("₹2,999");
    const paper = confetti(170, 7, { wide: 2.2, high: 3.6, deep: 3.4 });
    const root = new THREE.Group();
    root.add(lifter.mesh);
    const sun = new THREE.DirectionalLight("#FFF1D8", 2.7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 0.5, far: 14 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    return { lifter, rest, cheer, gold, paper, root, sun };
  }, [person, who]);
  useEffect(() => () => [p.lifter, p.gold, p.paper].forEach((x) => x.dispose()), [p]);
  const drag = useTurn(0.8);
  const R = useRef(null);
  R.current ??= {
    s: state.week * GAP, v: 0, told: state.week, go: 0, end: 0, won: -1, dull: state.gets ? 0 : 1,
    turned: Array.from({ length: WEEKS }, (_, i) => ({ x: i < state.week ? 1 : 0, v: 0 })),
    pinned: Array.from({ length: WEEKS }, (_, i) => ({ x: i < state.week ? 1 : 0, v: 0 })),
    toss: { x: 0, v: 0 }, eye: new THREE.Vector3(), look: new THREE.Vector3(), set: false,
  };
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = still ? 0 : st.clock.elapsedTime;
    const q = R.current;
    beLike(who);
    // on by themselves at an easy walk, or straight to the week that was picked
    const goal = (state.play ? WEEKS : state.week) * GAP;
    const away = goal - q.s;
    const speed = state.play ? 1.16 : THREE.MathUtils.clamp(Math.abs(away) * 2.6, 0.9, 11);
    const want = Math.abs(away) < 0.012 ? 0 : Math.sign(away) * speed;
    q.v = ease(q.v, want, dt, 7);
    const step = q.v * dt;
    q.s = Math.abs(step) >= Math.abs(away) || still ? goal : q.s + step;
    const going = Math.abs(goal - q.s) > 0.01;
    q.go = ease(q.go, going ? 1 : 0, dt, going ? 6 : 4.5);
    const reached = Math.floor(q.s / GAP + 0.02);
    if (state.play && reached !== q.told) state.onWeek?.((q.told = reached));
    if (!state.play) q.told = state.week;
    // the person
    const here = PATH(q.s);
    p.root.position.set(here.x, 0, here.z);
    p.root.rotation.y = -here.turn;
    const stride = MOVES.walk.solve((((q.s / STRIDE) % 1) + 1) % 1);
    const arrived = q.s > END - 0.06;
    q.end = ease(q.end, arrived ? 1 : 0, dt, 3.4);
    const pose = between(between(p.rest, stride, smooth(q.go)), p.cheer, smooth(q.end));
    if (q.end > 0.2) {
      const pump = Math.sin(t * 5.2) * 0.022 * q.end;
      pose.wrists = pose.wrists.map((w, i) => [w[0], w[1] + (i ? pump : -pump), w[2]]);
      pose.elbows = pose.elbows.map((w, i) => [w[0], w[1] + (i ? pump : -pump) * 0.7, w[2]]);
    }
    pose.face = [0, q.end * -0.03];
    p.lifter.pose({ id: "easy" }, pose, Math.sin(t * 1.9) * 0.007);
    // boxes turn round and photos go up behind them
    for (let i = 0; i < WEEKS; i++) {
      const done = q.s > (i + 1) * GAP - 0.1;
      const flip = spring(q.turned[i], done ? 1 : 0, dt, 60, 11);
      const at = PATH((i + 1) * GAP);
      // they look back down the track, then round to the finish as the camera does
      ground.boxes.items[i].rotation.y = -Math.PI / 2 - at.turn + 0.22 + flip * Math.PI + q.end * (Math.PI - 0.72);
      ground.boxes.items[i].position.y = Math.sin(Math.min(1, Math.max(0, flip)) * Math.PI) * 0.12;
      const sent = q.s > (i + 0.5) * GAP; // the week's photo goes up a little before its box turns
      const pop = spring(q.pinned[i], sent ? 1 : 0, dt, 110, 10);
      const ph = ground.photos.items[i];
      ph.visible = pop > 0.02;
      ph.scale.setScalar(Math.max(0.001, pop));
      ph.rotation.set(0, -Math.PI / 2 - at.turn + 0.3 + q.end * (Math.PI - 0.85), Math.sin(t * 1.3 + i * 1.7) * 0.045);
    }
    // the coin waits beside the arch, then comes up next to them, clear of the sign
    q.dull = ease(q.dull, state.gets ? 0 : 1, dt, 6);
    p.gold.dull(q.dull);
    const toss = spring(q.toss, arrived && state.gets ? 1 : 0, dt, 34, 8);
    const from = beside(END - 0.7, 1.25, 0.86);
    const to = beside(END + 0.3, 0.98, 1.5);
    p.gold.root.position.lerpVectors(from, to, toss);
    p.gold.root.position.y += Math.sin(Math.min(1, Math.max(0, toss)) * Math.PI) * 0.5 + (still ? 0 : Math.sin(t * 1.7) * 0.025);
    p.gold.root.rotation.y = -here.turn + Math.sin(t * 0.8) * 0.5 * (1 - toss) + toss * Math.PI * 6;
    // paper comes down only for someone who gets it back
    if (arrived && state.gets && !still) q.won = q.won < 0 ? 0.01 : q.won + dt;
    else q.won = -1;
    p.paper.fall(q.won);
    const last = beside(END + 0.4, 0);
    p.paper.root.position.copy(last);
    p.paper.root.rotation.y = -PATH(END).turn;
    // the camera: behind and to their left, where the boxes and photos are, then round to the front
    const e = smooth(q.end);
    const tall = st.size.width / st.size.height < 1.15;
    const back = -(tall ? 5.3 : 4.5) + e * (tall ? 11.8 : 10.8);
    const side = -(tall ? 1.35 : 1.15) + e * 1.95 + Math.sin(e * Math.PI) * 3.6;
    const yaw = drag.current;
    const pivot = beside(q.s, 0, 0);
    const eye = beside(q.s + back, side, 2.3 - e * 0.75).sub(pivot).applyAxisAngle(UP, yaw).add(pivot);
    const look = beside(q.s + 3.4 * (1 - e), -0.95 * (1 - e), 1.02 + e * 0.56);
    const follow = q.set && !still ? 1 - Math.exp(-dt * 5.5) : 1;
    q.eye.lerp(eye, follow);
    q.look.lerp(look, follow);
    q.set = true;
    st.camera.position.copy(q.eye);
    st.camera.lookAt(q.look);
    // the light goes along with them
    p.sun.position.set(here.x - 2.2, 6.4, here.z + 3.4);
    p.sun.target.position.set(here.x + 0.6, 0, here.z);
    p.sun.target.updateMatrixWorld();
  });
  return (
    <>
      <primitive object={ground.root} />
      <primitive object={p.root} />
      <primitive object={p.gold.root} />
      <primitive object={p.paper.root} />
      <primitive object={p.sun} />
    </>
  );
}
const UP = new THREE.Vector3(0, 1, 0);

export default function TrackScene({ state, onFallback, ...rest }) {
  const [person, setPerson] = useState(null);
  const { who = "woman" } = state;
  useEffect(() => {
    let alive = true;
    loadPerson(who).then((x) => alive && setPerson(x)).catch(() => alive && onFallback?.());
    return () => {
      alive = false;
    };
  }, [who, onFallback]);
  if (!person) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={34} env={0.5} shadows>
      <fog attach="fog" args={["#101B4C", 13, 42]} />
      <hemisphereLight args={["#9FB4FF", "#23402F", 0.5]} />
      <Walk key={person.who} person={person} state={state} />
    </Shell>
  );
}
