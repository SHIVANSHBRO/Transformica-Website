// /wedding: a brass balance. Both pans hold the same weight lost, so the beam is
// level. Look inside and they part: the steady side is mostly fat with a little
// muscle gained, the rushed side has less fat and no muscle to show for it.
//   state.open: false = the weight only, true = what it was made of
//   state.marks.current[id](x, y, show): "steady" and "rush", for the labels
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { join } from "./shapes.js";
import { Shell, ease, seeded, spring, useModels, useTurn } from "./shell.jsx";
import { makeShadowTexture } from "../ThaliScene.jsx";

const LOOK = { at: [0, 1.95, 7.3], to: [0, 1.36, 0], fit: 1.2 };
const mix = (a, b, t) => a + (b - a) * t;
const smooth = THREE.MathUtils.smoothstep;
const TAU = Math.PI * 2;
const ARM = 1.16; // half the beam
const HANG = 1.34; // how far the pans hang below it
const TOP = 2.42;
const R = 0.72; // a pan
// one bead for each percent of body fat that went
export const FAT = { steady: 31, rush: 21 };
const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);

/** Beads settled in a bowl: rings from the middle outwards, then a second layer. */
function heap(n, r) {
  const out = [];
  const rows = [[1, 0, 0], [6, 0.215, 0], [12, 0.415, 0.012], [6, 0.13, 0.165], [9, 0.32, 0.175], [4, 0.1, 0.33]];
  for (const [m, rad, y] of rows)
    for (let i = 0; i < m && out.length < n; i++) {
      const a = (i / m) * TAU + rad * 9;
      out.push([Math.cos(a) * rad + (r() - 0.5) * 0.02, y + rad * rad * 0.34 + (r() - 0.5) * 0.015, Math.sin(a) * rad + (r() - 0.5) * 0.02]);
    }
  return out;
}

/** A muscle hanging by its tendon: two heads of red fibres that meet in a pale cord at each end. One unit long. */
function* muscle() {
  const [nu, nv] = [84, 64];
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = g.attributes.position;
  const col = [];
  const [c, red, dark, pale] = ["#000", "#DE3D4A", "#8C0F24", "#F6E6D2"].map((x) => new THREE.Color(x));
  for (let i = 0; i < p.count; i++) {
    const [a, k] = [(p.getX(i) + 0.5) * TAU, 0.5 - p.getY(i)]; // k: 0 at the top, 1 at the bottom
    const belly = Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.1) / 0.8)) ** 0.92) ** 1.5;
    const cleft = Math.exp(-((Math.sin(a - Math.PI / 2 - 0.25) / 0.2) ** 2)) * (Math.cos(a - Math.PI / 2) > 0 ? 1 : 0.5); // the groove between the heads
    const fibre = Math.cos(a * 23 + Math.sin(k * 4) * 2.6) * 0.7 + Math.cos(a * 41 - k * 3) * 0.3;
    const cord = 0.02 + 0.018 * (smooth(k, 0.1, 0) + smooth(k, 0.92, 1));
    const rad = cord + belly * (0.118 - 0.027 * cleft + 0.0013 * fibre + 0.008 * Math.cos(a * 2 + 0.5));
    p.setXYZ(i, Math.cos(a) * rad * 1.12, -k, Math.sin(a) * rad * 0.94);
    const flesh = smooth(belly, 0.04, 0.34);
    c.copy(red).lerp(dark, 0.3 - 0.3 * fibre + cleft * 0.4).lerp(pale, 1 - flesh);
    col.push(c.r, c.g, c.b);
    if (i % 400 === 399) yield;
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** The three chains a pan hangs by, link by link. */
function* chains() {
  const link = new THREE.TorusGeometry(0.019, 0.0062, 6, 12).scale(0.72, 1, 1);
  const links = [];
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * TAU + Math.PI / 6;
    const [from, to] = [new THREE.Vector3(0, HANG - 0.05, 0), new THREE.Vector3(Math.cos(a) * R, 0.03, Math.sin(a) * R)];
    const n = Math.round(from.distanceTo(to) / 0.031);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    for (let i = 0; i <= n; i++) {
      const at = from.clone().lerp(to, i / n);
      links.push(link.clone().rotateY(i % 2 ? Math.PI / 2 : 0).applyQuaternion(q).translate(at.x, at.y, at.z));
      yield;
    }
  }
  return yield* join(links);
}

const MODELS = { muscle, chains };

/** What both weights say. */
function writing(text) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#FFD98A";
  g.textAlign = "center";
  g.font = "600 176px Sora, sans-serif";
  g.fillText(text, 256, 190);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Balance({ state, models }) {
  const live = useRef(state);
  live.current = state;
  const { camera, size } = useThree();
  const turn = useTurn(0.6);
  const p = useMemo(() => {
    const root = new THREE.Group();
    const junk = [];
    const keep = (x) => (junk.push(x), x);
    const brass = keep(new THREE.MeshPhysicalMaterial({ color: "#E9AE46", metalness: 0.96, roughness: 0.24, clearcoat: 0.4, clearcoatRoughness: 0.2, side: THREE.DoubleSide }));
    const mesh = (g, m, to = root, cast = true) => {
      const x = new THREE.Mesh(keep(g), m);
      x.castShadow = cast;
      x.receiveShadow = true;
      to.add(x);
      return x;
    };
    // the stand: a stepped foot, a turned column, a pointer's plate
    mesh(lathe([[0, 0], [0.62, 0], [0.62, 0.05], [0.56, 0.07], [0.55, 0.12], [0.4, 0.16], [0.2, 0.24], [0.1, 0.36], [0.075, 0.5], [0.11, 0.54], [0.075, 0.58], [0.062, 0.9], [0.085, 1.0], [0.12, 1.1], [0.085, 1.2], [0.058, 1.32], [0.052, 1.95], [0.085, 2.0], [0.052, 2.05], [0.045, 2.32], [0, 2.32]]), brass);
    // small petals round the foot
    const leaf = new THREE.SphereGeometry(1, 14, 10).scale(0.05, 0.022, 0.085);
    const ringOf = Array.from({ length: 26 }, (_, i) => leaf.clone().translate(0, 0.142, 0.47).rotateY((i / 26) * TAU));
    mesh(mergeGeometries(ringOf), brass);
    [leaf, ...ringOf].forEach((g) => g.dispose());

    // the beam, with its curled ends and pointer
    const beam = new THREE.Group();
    beam.position.y = TOP;
    root.add(beam);
    const s = new THREE.Shape();
    s.moveTo(-ARM, 0.02);
    s.bezierCurveTo(-ARM * 0.6, 0.05, -ARM * 0.3, 0.16, 0, 0.17);
    s.bezierCurveTo(ARM * 0.3, 0.16, ARM * 0.6, 0.05, ARM, 0.02);
    s.lineTo(ARM, -0.025);
    s.bezierCurveTo(ARM * 0.6, -0.02, ARM * 0.3, 0.0, 0, -0.06);
    s.bezierCurveTo(-ARM * 0.3, 0.0, -ARM * 0.6, -0.02, -ARM, -0.025);
    for (const k of [-1, 1]) {
      const h = new THREE.Path();
      h.moveTo(k * 0.12, 0.03);
      h.bezierCurveTo(k * 0.3, 0.07, k * 0.42, 0.08, k * 0.62, 0.045);
      h.bezierCurveTo(k * 0.42, 0.015, k * 0.3, 0.02, k * 0.12, 0.03);
      s.holes.push(h);
    }
    mesh(new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 28 }).translate(0, 0, -0.0225), brass, beam);
    mesh(new THREE.SphereGeometry(0.085, 28, 20).translate(0, 0.04, 0), brass, beam);
    mesh(new THREE.ConeGeometry(0.018, 0.52, 14).rotateX(Math.PI).translate(0, -0.3, 0.075), brass, beam);
    for (const k of [-1, 1]) mesh(new THREE.TorusGeometry(0.055, 0.016, 12, 30).translate(k * (ARM + 0.02), -0.03, 0), brass, beam);
    // the finial on top
    mesh(lathe([[0, 0.5], [0.012, 0.46], [0.03, 0.42], [0.014, 0.38], [0.055, 0.33], [0.07, 0.28], [0.045, 0.23], [0.02, 0.2], [0.05, 0.165], [0, 0.16]], 30), brass, beam);

    // two pans on three chains each
    const dish = keep(lathe([[0, -0.2], [0.2, -0.19], [0.42, -0.145], [0.6, -0.068], [R - 0.02, 0.01], [R, 0.025], [R + 0.018, 0.018], [R + 0.004, -0.004], [0.62, -0.09], [0.43, -0.168], [0.2, -0.213], [0, -0.222]], 72));
    const chain = keep(models.chains);
    const hook = keep(new THREE.TorusGeometry(0.04, 0.012, 10, 24).translate(0, HANG - 0.03, 0));
    const glass = keep(new THREE.SphereGeometry(1, 30, 22));
    const amber = keep(new THREE.MeshPhysicalMaterial({ color: "#FFC21A", roughness: 0.26, clearcoat: 0.6, clearcoatRoughness: 0.1, emissive: "#B07A00", emissiveIntensity: 0.38, envMapIntensity: 0.35 }));
    const flesh = keep(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.2, emissive: "#5A0010", emissiveIntensity: 0.2, side: THREE.DoubleSide }));
    const iron = keep(new THREE.MeshPhysicalMaterial({ color: "#5C2F78", metalness: 0.35, roughness: 0.36, clearcoat: 0.7 }));
    const strand = keep(models.muscle);
    const weight = keep(lathe([[0, 0], [0.27, 0], [0.285, 0.02], [0.285, 0.33], [0.27, 0.36], [0.12, 0.375], [0.075, 0.41], [0.075, 0.45], [0.13, 0.49], [0.145, 0.53], [0.12, 0.575], [0, 0.59]], 56));
    const art = keep(writing("5.5%"));
    const paint = keep(new THREE.MeshStandardMaterial({ map: art, transparent: true, metalness: 0.6, roughness: 0.4, emissive: "#FFD98A", emissiveMap: art, emissiveIntensity: 0.25 }));
    const label = keep(new THREE.CylinderGeometry(0.2875, 0.2875, 0.17, 24, 1, true, -0.6, 1.2).translate(0, 0.258, 0));
    const r = seeded(17);
    const pans = [["steady", -1], ["rush", 1]].map(([id, side]) => {
      const g = new THREE.Group();
      root.add(g);
      for (const x of [dish, chain, hook]) {
        const m = new THREE.Mesh(x, brass);
        m.castShadow = x !== hook;
        m.receiveShadow = true;
        g.add(m);
      }
      const n = FAT[id];
      const beads = new THREE.InstancedMesh(glass, amber, n);
      beads.castShadow = true;
      beads.frustumCulled = false;
      const at = heap(n, r).map((q, i) => ({ q, d: 0.25 + i * 0.028 + r() * 0.05, s: 0.098 + r() * 0.012 }));
      const block = new THREE.Mesh(weight, iron);
      block.castShadow = block.receiveShadow = true;
      block.position.y = -0.17;
      const words = new THREE.Mesh(label, paint);
      block.add(words);
      const belly = new THREE.Mesh(strand, flesh);
      belly.castShadow = true;
      g.add(beads, block, belly);
      return { id, side, g, beads, at, block, belly, swing: { x: 0, v: 0 }, mark: new THREE.Vector3() };
    });

    const shade = keep(makeShadowTexture());
    const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.6, 2.5)), keep(new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.5, depthWrite: false, color: "#3A1B00" })));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.002;
    root.add(ground);
    return { root, beam, pans, junk, o: new THREE.Object3D() };
  }, [models]);
  useEffect(
    () => () => {
      p.pans.forEach((x) => x.beads.dispose());
      p.junk.forEach((x) => x.dispose());
    },
    [p],
  );
  const s = useRef({ in: state.open ? 1 : 0, since: 9, was: state.open, tilt: { x: 0, v: 0 }, turn: 0 });
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const q = s.current;
    const open = Boolean(live.current.open);
    if (open !== q.was) {
      q.was = open;
      q.since = 0;
      q.tilt.v += open ? 0.5 : -0.4;
    }
    q.since += dt;
    q.in = ease(q.in, open ? 1 : 0, dt, 3.4);
    // it always settles level: both sides lost the same weight
    const lean = spring(q.tilt, 0, dt, 26, 2.1) + Math.sin(t * 0.7) * 0.006;
    p.beam.rotation.z = lean;
    q.turn = ease(q.turn, turn.current + st.pointer.x * 0.1, dt, 3);
    p.root.rotation.y = q.turn + 0.08;
    p.pans.forEach((x) => {
      const y = TOP - 0.03 + Math.sin(lean) * ARM * x.side - HANG;
      x.g.position.set(x.side * (ARM + 0.02) * Math.cos(lean), y, 0);
      x.g.rotation.z = Math.sin(t * 0.9 + x.side) * 0.008 - q.tilt.v * 0.05;
      x.g.rotation.y = Math.sin(t * 0.4 + x.side) * 0.05;
      // the plain weight melts away into what it was made of
      const w = 1 - smooth(q.in, 0.05, 0.4);
      x.block.scale.set(w, w, w);
      x.block.visible = w > 0.01;
      x.at.forEach((b, i) => {
        const k = open ? smooth(q.since, b.d, b.d + 0.42) : q.in * (q.since < 0.5 ? 1 : 0);
        const drop = open ? (1 - k) * 1.1 : 0;
        const hop = open && q.since > b.d + 0.4 ? Math.exp(-(q.since - b.d - 0.4) * 9) * Math.abs(Math.sin((q.since - b.d - 0.4) * 17)) * 0.07 : 0;
        p.o.position.set(b.q[0], b.q[1] - 0.105 + drop + hop, b.q[2]);
        p.o.scale.setScalar(Math.max(0.0001, b.s * Math.min(1, k * 2.2)));
        p.o.updateMatrix();
        x.beads.setMatrixAt(i, p.o.matrix);
      });
      x.beads.instanceMatrix.needsUpdate = true;
      // muscle: a little more on the steady side, a little less on the other
      const m = smooth(q.in, 0.45, 0.98);
      const grow = x.id === "steady" ? 1.02 + 0.2 * smooth(q.since, 1.3, 2.6) * m : 1.02 - 0.05 * smooth(q.since, 1.3, 2.6) * m;
      const beat = 1 + Math.sin(t * 1.8 + x.side) * 0.014;
      x.belly.visible = m > 0.01;
      x.belly.position.y = HANG - 0.05;
      x.belly.scale.set(m * grow * beat, 0.86 * m, m * grow * beat);
      x.belly.rotation.y = 0.2 * x.side + Math.sin(t * 0.5 + x.side) * 0.25;
      const mark = live.current.marks?.current?.[x.id];
      if (mark) {
        x.mark.set(0, -0.32, 0).applyMatrix4(x.g.matrixWorld).project(camera);
        mark(((x.mark.x + 1) / 2) * size.width, ((1 - x.mark.y) / 2) * size.height);
      }
    });
  });
  return <primitive object={p.root} />;
}

export default function BalanceScene({ state, ...rest }) {
  const models = useModels(MODELS);
  if (!models) return null;
  return (
    <Shell {...rest} look={LOOK} fov={27} env={0.75} shadows>
      <directionalLight position={[2.4, 5.4, 4.2]} intensity={2.5} color="#FFF3E0" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-2.3} shadow-camera-right={2.3} shadow-camera-top={2.6} shadow-camera-bottom={-2} shadow-camera-near={2} shadow-camera-far={12} shadow-bias={-0.0005} shadow-normalBias={0.02} />
      <directionalLight position={[-3.4, 2.2, -2.4]} intensity={1.8} color="#FF9AB4" />
      <Balance state={state} models={models} />
    </Shell>
  );
}
