// /wedding opening: a bride and groom in the mandap. They put their garlands on
// each other, petals come down, and a lamp burns on the steps for every week left.
//   state.weeks: 0–40    state.again: goes up to watch it from the start
//   state.go: false holds the start until they're looking    state.onOver(yes): when it ends or starts again
//   state.at: stops at one moment, in seconds
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { inSteps } from "../../lib/steps.js";
import { loadPerson } from "../lifter.js";
import { AXIS, face, ridge } from "./dress.js";
import { Bed, ORANGE, PINK, RED, Shower, WHITE, YELLOW } from "./flowers.js";
import { D, STEP, W, buildMandap, diya, fire, flames, rangoli } from "./mandap.js";
import { dressing } from "./outfits.js";
import { Shell, ease, seeded, useAhead, useTurn } from "./shell.jsx";

const LOOK = { at: [0, 2.12, 8.7], to: [0, 0.7, 0], fit: 1.1 };
const NEAR = { at: [0, 1.62, 6.9], to: [0, 1.03, 0] }; // while the garlands go on
const LAMPS = 40;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = THREE.MathUtils.smoothstep;
const V = (...a) => new THREE.Vector3(...a);

/* ─── the garlands ─────────────────────────────────────────────────────── */
/** Where a garland lies once it's on: from the back of the neck, over a shoulder, down to its lowest point. */
function worn(d, { neck, low, over }) {
  const wrap = { at: d.surf, top: d.body.top };
  const half = (s) => {
    const add = over === s ? 0.024 : 0; // the piece of cloth on one shoulder
    const at = (y, z, off) => V(AXIS + (face(d.surf, y, z, 1) ?? 0.03) + off + add, y, z * s);
    const r = d.surf(neck, 2.3) + 0.02;
    const top = ridge(wrap, 0.09) + 0.022 + add;
    const c = new THREE.CatmullRomCurve3([
      V(AXIS - d.surf(neck, Math.PI) - 0.018, neck, 0),
      V(AXIS + Math.cos(2.3) * r, neck + 0.002, Math.sin(2.3) * r * s),
      V(0.012, top, 0.09 * s),
      at(top - 0.075, 0.104, 0.024),
      at(mix(top - 0.075, low, 0.5), 0.1, 0.022),
      at(low + 0.075, 0.066, 0.024),
      at(low, 0, 0.026),
    ]);
    c.arcLengthDivisions = 160;
    return c;
  };
  const [r, l] = [half(1), half(-1)];
  return { long: (r.getLength() + l.getLength()) / 2, at: (a, out) => (a >= 0 ? r : l).getPointAt(Math.min(1, Math.abs(a)), out) };
}
/** Even steps along a hanging loop, as [across, down]. */
const LOOP = (() => {
  const c = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => V((i / 24 - 0.5) * 0.28, -(1 - Math.abs((i / 24) * 2 - 1) ** 2.5) * 0.36, 0)));
  return (q) => {
    const p = c.getPointAt(THREE.MathUtils.clamp(q, 0, 1));
    return [p.x / 0.28 + 0.5, p.y / 0.36];
  };
})();

const N = 58;
/** One garland, from the giver's hands, over the bowed head, to the other's shoulders. */
class Varmala {
  constructor({ giver, taker, neck, low, over, ring, inks }) {
    Object.assign(this, { giver, taker, ring });
    this.path = worn(taker, { neck, low, over });
    this.rose = new Bed("rose", N);
    this.white = new Bed("marigold", N);
    this.drop = 0.36;
    this.list = Array.from({ length: N }, (_, i) => {
      const a = ((i + 0.5) / N) * 2 - 1; // 0 behind the neck, ±1 the lowest point
      const kind = i % 4 === 1 ? "white" : "rose";
      const size = kind === "white" ? 0.062 : 0.07;
      const id = this[kind].add([0, 0, 0], size, kind === "white" ? WHITE : inks);
      return { a, kind, size, id, u: LOOP(Math.abs(a) <= 0.5 ? a + 0.5 : a > 0 ? 1.5 - a : -0.5 - a) };
    });
    // a tassel at the lowest point
    this.tail = [0.045, 0.092, 0.136].map((d, i) => ({ d, size: [0.074, 0.062, 0.05][i], id: this.rose.add([0, 0, 0], 0.06, inks) }));
    for (const b of [this.rose, this.white]) b.mesh.castShadow = true;
    this.meshes = [this.rose.done(), this.white.done()];
    this.h = [V(), V()];
    this.c = V();
    this.p = V();
    this.q = V();
    this.o = V();
    this.look = V();
    this.last = V();
  }
  /** `t` seconds since the giver let go (negative: still in their hands). */
  tick(t) {
    const { giver, taker, h, c, p, q, o, look } = this;
    giver.lifter.grips.forEach((g, i) => h[i].setFromMatrixPosition(g).applyMatrix4(giver.root.matrixWorld));
    c.fromArray(this.ring.top).applyMatrix4(taker.lifter.M.head);
    const u = t / 2.3;
    const bounce = t > 2 ? Math.exp(-(t - 2) * 2.6) * Math.sin((t - 2) * 8) : 0;
    this.list.forEach((f) => {
      const { a } = f;
      const back = Math.abs(a) <= 0.5; // the half that goes over the head
      // in the hands: the giver's left hand is on the taker's right
      const [x, y] = f.u;
      p.lerpVectors(h[0], h[1], x);
      p.y += y * this.drop;
      p.addScaledVector(this.fore, back ? 0.03 * -y : -0.012 * -y);
      if (u > 0) {
        // over the head, as a ring with its near side lower
        const phi = a * Math.PI;
        const [k1, k2] = [smooth(u, 0, 0.42), smooth(u, 0.12, 0.56)];
        o.set(c.x - Math.cos(phi) * this.ring.r, c.y + 0.05 - 0.12 * (1 - Math.cos(phi)), c.z + Math.sin(phi) * this.ring.r * 0.92).applyMatrix4(taker.root.matrixWorld);
        p.y = mix(p.y, o.y, k1);
        p.x = mix(p.x, o.x, k2);
        p.z = mix(p.z, o.z, k2);
        // and down onto the shoulders, the front last
        const k3 = smooth(u, 0.46 + Math.abs(a) * 0.12, 0.84 + Math.abs(a) * 0.16);
        if (k3 > 0) {
          this.path.at(a, q);
          q.x += bounce * 0.02 * Math.abs(a) ** 3;
          q.applyMatrix4(taker.root.matrixWorld);
          p.lerp(q, k3);
        }
      }
      o.set(0.012, p.y - 0.02, 0).applyMatrix4(taker.root.matrixWorld);
      look.subVectors(p, o).setY(0.1).normalize().multiplyScalar(u > 0 ? smooth(u, 0.2, 0.9) : 0);
      look.z += 0.7;
      this[f.kind].set(f.id, p, f.size, look);
      if (a > 0.97) this.last.copy(p);
    });
    this.tail.forEach((f) => this.rose.set(f.id, p.copy(this.last).setY(this.last.y - f.d).addScaledVector(this.fore, u > 0.8 ? -0.006 : 0), f.size, look.set(0, 0, 1)));
    this.rose.moved();
    this.white.moved();
  }
  dispose() {
    this.rose.dispose();
    this.white.dispose();
  }
}

/* ─── who does what, when ──────────────────────────────────────────────── */
const HOLD = { bride: { hand: [0.3, 1.13, 0.135], neck: 7 }, groom: { hand: [0.33, 1.19, 0.14], neck: 9 } };
const RAISE = { bride: { hand: [0.41, 1.63, 0.15] }, groom: { hand: [0.41, 1.63, 0.16] } };
const REST = { bride: { hand: [0.215, 1.1, 0.028] }, groom: { hand: [0.225, 1.17, 0.028] } };
const PALM = { hold: [0.15, 0.9, -0.55], raise: [0.55, 0.15, -0.8], rest: [0, 0, -1] };
const BEATS = { bride: { up: 1.1, let: 2.3, bow: 5.4 }, groom: { up: 5, let: 6.2, bow: 1.5 } };
const END = 10.5;
const lerp3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t));

function pose(who, t) {
  const b = BEATS[who];
  const up = smooth(t, b.up, b.up + 1.3);
  const down = smooth(t, b.let + 1.1, b.let + 2.6);
  const bow = smooth(t, b.bow, b.bow + 1) - smooth(t, b.bow + 2.5, b.bow + 3.5);
  const hand = lerp3(lerp3(HOLD[who].hand, RAISE[who].hand, up), REST[who].hand, down);
  const palm = lerp3(lerp3(PALM.hold, PALM.raise, up), PALM.rest, down);
  // once the garlands are on, both join their hands
  const fore = lerp3([1, 0.35 + up * 0.5, -0.12], [0.3, 1, 0], down);
  return {
    right: hand,
    left: hand,
    palmR: palm,
    palmL: palm,
    fingers: fore,
    curl: mix(0.85, 0, smooth(t, b.let + 0.2, b.let + 1)),
    elbow: [-0.6 + up * 0.4 - down * 0.4, -0.7, 0.75],
    neck: HOLD[who].neck * (1 - down) + down * 2 + bow * 21 - up * (1 - down) * 9,
    look: [0, 0],
    calm: 0.4 + down * 0.6,
  };
}

/** The two of them, dressed and facing each other, a garland in their hands. In steps, see lib/steps.js. */
function* couple([woman, man], ahead) {
  const bride = yield* dressing(woman, "lehenga", pose("bride", 0), ahead);
  const groom = yield* dressing(man, "sherwani", pose("groom", 0), ahead);
  bride.root.position.set(-0.36, 0, 0.02);
  bride.root.rotation.y = -0.44;
  groom.root.position.set(0.37, 0, -0.02);
  groom.root.rotation.y = Math.PI + 0.44;
  for (const [d, who] of [[bride, "bride"], [groom, "groom"]]) {
    d.root.updateMatrixWorld(true);
    d.reach(pose(who, 0));
    d.tick(0, 0.016);
    yield;
  }
  const one = new Varmala({ giver: bride, taker: groom, neck: 1.535, low: 0.99, over: 1, ring: { top: [0.05, 1.86, 0], r: 0.2 }, inks: RED });
  yield;
  const two = new Varmala({ giver: groom, taker: bride, neck: 1.437, low: 0.97, over: -1, ring: { top: [0.02, 1.7, 0], r: 0.17 }, inks: PINK });
  one.fore = V(1, 0, 0).transformDirection(bride.root.matrixWorld);
  two.fore = V(1, 0, 0).transformDirection(groom.root.matrixWorld);
  const root = new THREE.Group();
  root.add(bride.root, groom.root, ...one.meshes, ...two.meshes);
  one.tick(-1);
  two.tick(-1);
  return { root, bride, groom, one, two };
}

function Couple({ again, onMade, onFail }) {
  const ahead = useAhead();
  const [p, setP] = useState(null);
  const tell = useRef({});
  tell.current = { onMade, onFail };
  useEffect(() => {
    let on = true;
    Promise.all([loadPerson("woman"), loadPerson("man")])
      .then((both) => on && inSteps(couple(both, ahead), () => on))
      .then((made) => on && setP(made))
      .catch(() => on && tell.current.onFail?.());
    return () => {
      on = false;
    };
  }, [ahead]);
  useEffect(() => {
    if (!p) return undefined;
    tell.current.onMade();
    return () => {
      for (const x of [p.bride, p.groom, p.one, p.two]) x.dispose();
    };
  }, [p]);
  const from = useRef(null);
  const frame = useRef(0);
  const seen = useRef(again.n);
  const [still] = useState(() => new URLSearchParams(window.location.search).has("capture"));
  useFrame((st, raw) => {
    if (!p?.root.parent?.visible) return; // the ceremony waits until it can be seen
    const now = st.clock.elapsedTime;
    const wait = from.current === null && !again.go && again.at === undefined;
    if (from.current === null && !wait) from.current = now + 0.8;
    if (seen.current !== again.n) {
      seen.current = again.n;
      from.current = now;
    }
    const t = again.at ?? (still || wait ? 0 : Math.max(0, now - from.current));
    again.t = t;
    const dt = Math.min(raw, 1 / 30);
    const busy = t < END || again.at !== undefined;
    if (again.over !== !busy) {
      again.over = !busy;
      again.onOver?.(!busy);
    }
    // shadows are drawn again only while they move
    st.gl.shadowMap.autoUpdate = false;
    if (busy ? frame.current % 3 === 0 : frame.current % 40 === 0) st.gl.shadowMap.needsUpdate = true;
    frame.current++;
    if (busy) {
      p.bride.reach(pose("bride", t));
      p.groom.reach(pose("groom", t));
    }
    p.bride.tick(still ? 0 : now, dt);
    p.groom.tick(still ? 0 : now + 2, dt);
    if (busy) {
      p.one.tick(t - BEATS.bride.let);
      p.two.tick(t - BEATS.groom.let);
    }
  });
  return p && <primitive object={p.root} />;
}

/* ─── a lamp for every week ────────────────────────────────────────────── */
/** Two rows: the edge of the stage, and the step below it. */
function places(n) {
  const a = Math.min(n, Math.max(Math.min(n, 5), Math.round(n * 0.44)));
  const b = n - a;
  const row = (k, m, half, y, z) => [m === 1 ? 0 : mix(-half, half, k / (m - 1)), y, z];
  return Array.from({ length: n }, (_, i) => (i < a ? row(i, a, Math.min(W + 0.02, 0.09 * a), 0, D + 0.49) : row(i - a, b, Math.min(W + 0.3, 0.1 * b), -STEP, D + 0.73)));
}
function Lamps({ weeks }) {
  const p = useMemo(() => {
    const bowls = new THREE.InstancedMesh(diya(), new THREE.MeshStandardMaterial({ color: "#D9733A", roughness: 0.42, side: THREE.DoubleSide }), LAMPS);
    bowls.frustumCulled = false;
    const lit = flames(LAMPS);
    const at = Array.from({ length: LAMPS }, (_, i) => ({ x: 0, y: 0, z: D + 0.49, s: 0, f: 0, d: i * 0.018 }));
    const root = new THREE.Group();
    root.add(bowls, lit.mesh);
    return { root, bowls, lit, at, o: new THREE.Object3D() };
  }, []);
  useEffect(
    () => () => {
      p.bowls.geometry.dispose();
      p.bowls.material.dispose();
      p.bowls.dispose();
      p.lit.mesh.geometry.dispose();
      p.lit.mesh.material.dispose();
    },
    [p],
  );
  const first = useRef(true);
  const to = useMemo(() => places(Math.min(LAMPS, weeks)), [weeks]);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const jump = first.current;
    first.current = false;
    p.at.forEach((l, i) => {
      const q = to[i];
      if (q) {
        const fresh = l.s < 0.02;
        [l.x, l.y, l.z] = ["x", "y", "z"].map((k, j) => (jump || fresh ? q[j] : ease(l[k], q[j], dt, 5)));
      }
      l.s = jump ? (q ? 1 : 0) : ease(l.s, q ? 1 : 0, dt, 6);
      l.f = jump ? l.s : ease(l.f, q ? smooth(l.s, 0.6, 1) : 0, dt, 5);
      p.o.position.set(l.x, l.y, l.z);
      p.o.scale.setScalar(Math.max(0.0001, l.s * 0.92));
      p.o.updateMatrix();
      p.bowls.setMatrixAt(i, p.o.matrix);
      p.lit.spot.setXYZW(i, l.x, l.y + 0.03, l.z, 0.088 * l.f);
    });
    p.bowls.instanceMatrix.needsUpdate = true;
    p.lit.spot.needsUpdate = true;
    p.lit.tick(st.clock.elapsedTime);
  });
  return <primitive object={p.root} />;
}

/* ─── the fire, and everything round it ────────────────────────────────── */
function Kund() {
  const glow = useRef();
  const p = useMemo(() => {
    const root = new THREE.Group();
    const frame = new THREE.LatheGeometry([[0.1, 0], [0.12, 0.045], [0.14, 0.045], [0.158, 0.09], [0.178, 0.09], [0.196, 0.135], [0.218, 0.135], [0.218, 0.152], [0.16, 0.152], [0.12, 0.07], [0, 0.06]].map(([x, y]) => new THREE.Vector2(x, y)), 4).toNonIndexed();
    frame.rotateY(Math.PI / 4);
    frame.computeVertexNormals();
    const copper = new THREE.MeshStandardMaterial({ color: "#D07A3C", metalness: 0.9, roughness: 0.34, side: THREE.DoubleSide });
    root.add(new THREE.Mesh(frame, copper));
    const wood = new THREE.MeshStandardMaterial({ color: "#6B4226", roughness: 0.95, emissive: "#FF4A10", emissiveIntensity: 0.25 });
    const stick = new THREE.CylinderGeometry(0.014, 0.017, 0.25, 9);
    const r = seeded(3);
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(stick, wood);
      m.position.set((r() - 0.5) * 0.07, 0.13 + Math.floor(i / 3) * 0.024, (r() - 0.5) * 0.07);
      m.rotation.set(Math.PI / 2 - 0.12 + r() * 0.24, 0, i * 1.1 + r() * 0.5, "YXZ");
      m.rotation.y = i * 1.05 + r();
      root.add(m);
    }
    const ring = new Bed("marigold", 60);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      ring.add([Math.cos(a) * 0.25, 0.02, Math.sin(a) * 0.25], 0.06, i % 2 ? ORANGE : YELLOW, [Math.cos(a), 0.9, Math.sin(a)]);
    }
    root.add(ring.done());
    const burn = fire(0.33);
    burn.mesh.position.y = 0.135;
    root.add(burn.mesh);
    root.traverse((m) => m.isMesh && !m.isInstancedMesh && m !== burn.mesh && (m.castShadow = m.receiveShadow = true));
    root.position.set(0, 0, D + 0.12);
    return { root, burn, junk: [frame, copper, wood, stick, ring, burn.mesh.geometry, burn.mesh.material] };
  }, []);
  useEffect(() => () => p.junk.forEach((x) => x.dispose()), [p]);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    p.burn.tick(t);
    glow.current.intensity = 1.15 + Math.sin(t * 11) * 0.12 + Math.sin(t * 17.3) * 0.1;
  });
  return (
    <>
      <primitive object={p.root} />
      <pointLight ref={glow} position={[0, 0.42, D + 0.16]} color="#FF8A3C" distance={3.2} decay={1.6} />
    </>
  );
}

/** Lamplight on the ground around the steps. */
function pool() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const f = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  for (const [at, a] of [[0, 0.6], [0.45, 0.42], [0.7, 0.18], [1, 0]]) f.addColorStop(at, `rgba(255, 148, 74, ${a})`);
  g.fillStyle = f;
  g.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function Stage({ again }) {
  const p = useMemo(() => {
    const mandap = buildMandap();
    const petals = new Shower(130, { wide: W - 0.1, deep: 0.95, top: 2.3, floor: 0.012, size: 0.046 });
    const powder = rangoli();
    const mat = new THREE.MeshStandardMaterial({ map: powder, transparent: true, roughness: 1, depthWrite: false });
    const art = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), mat);
    art.rotation.x = -Math.PI / 2;
    art.position.set(0, -STEP * 2 + 0.003, D + 1.44);
    art.receiveShadow = true;
    const warm = pool();
    const light = new THREE.MeshBasicMaterial({ map: warm, transparent: true, depthWrite: false });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.5), light);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -STEP * 2 - 0.004, 0.95);
    ground.renderOrder = -1;
    const root = new THREE.Group();
    root.add(mandap.root, petals.mesh, ground, art);
    return { root, mandap, petals, junk: [powder, mat, art.geometry, warm, light, ground.geometry] };
  }, []);
  useEffect(
    () => () => {
      p.mandap.dispose();
      p.petals.dispose();
      p.junk.forEach((x) => x.dispose());
    },
    [p],
  );
  const share = useRef(0.3);
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    p.mandap.tick(t);
    // more petals when a garland lands
    const s = again.t ?? 0;
    const rain = (s > 4 && s < 5.5) || (s > 8 && s < 16) ? 1 : 0.32;
    share.current = ease(share.current, rain, Math.min(dt, 1 / 30), 2);
    p.petals.tick(t, share.current);
  });
  return <primitive object={p.root} />;
}

function View({ again }) {
  const turn = useTurn(0.55);
  const { camera, size } = useThree();
  const s = useRef({ x: 0 });
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const back = Math.max(1, LOOK.fit / (size.width / size.height));
    // closer while the garlands go on, then back to the whole scene
    const near = smooth(again.t ?? 0, 0.4, 2.2) - smooth(again.t ?? 0, 9, 13);
    s.current.x = ease(s.current.x, turn.current + st.pointer.x * 0.06 + Math.sin(t * 0.22) * 0.03, dt, 3);
    const a = s.current.x;
    const far = mix(LOOK.at[2], NEAR.at[2], near) * back;
    camera.position.set(Math.sin(a) * far, mix(LOOK.at[1], NEAR.at[1], near), Math.cos(a) * far);
    camera.lookAt(0, mix(LOOK.to[1], NEAR.to[1], near), 0);
  });
  return null;
}

export default function MandapScene({ state, ...rest }) {
  const [whole, setWhole] = useState(false);
  const again = useRef({ n: 0, t: 0 }).current;
  again.n = state.again ?? 0;
  again.at = state.at;
  again.onOver = state.onOver;
  again.go = state.go ?? true;
  return (
    <Shell {...rest} look={LOOK} fov={26} env={0.62} shadows whole={whole}>
      <directionalLight position={[1.6, 4.4, 5]} intensity={2.3} color="#FFE9CC" castShadow shadow-mapSize={[1536, 1536]} shadow-camera-left={-2.1} shadow-camera-right={2.1} shadow-camera-top={2.4} shadow-camera-bottom={-1.4} shadow-camera-near={1} shadow-camera-far={11} shadow-bias={-0.0004} shadow-normalBias={0.014} />
      <directionalLight position={[-3.4, 2.4, -2.6]} intensity={1.7} color="#FF7F9E" />
      <Stage again={again} />
      <Kund />
      <Lamps weeks={state.weeks} />
      <Couple again={again} onMade={() => setWhole(true)} onFail={rest.onFallback} />
      <View again={again} />
    </Shell>
  );
}
