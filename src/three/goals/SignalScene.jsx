// "Why TSH goes up when the thyroid slows" on /thyroid, as a working model:
// brain, gland and body joined by glass pipes. Amber beads are TSH, the brain's
// call for hormone; mint ones are T4, the gland's answer. Each pipe carries the
// same gauge a blood report does. A thin line runs back so the brain can check.
//   state.mode: "well" | "low" (underactive) | "dose" (on the right tablet)
//   state.marks: functions given where the labels belong
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { paintTexture } from "../ThaliScene.jsx";
import { makeGlowTexture } from "../materials.js";
import { GlassFigure, useWoman } from "./glass.jsx";
import { pipeMaterial } from "./LoopScene.jsx";
import { brainGeometry } from "./organs.js";
import { Shell, ease, seeded, spring, useModels, useTurn } from "./shell.jsx";
import { BLUE_GLASS, makePose, stance } from "./stances.js";
import { glandGeometry, heartGeometry, pipeGeometry, pipeWall, vesselGeometry, voiceBoxGeometry } from "./thyroid.js";

const FOV = 26;
const LOOK = { at: [0, 0.6, 10], to: [0, 0, 0] };
const AMBER = "#FFB03B";
const MINT = "#2BE3A6";
const COLD = "#6FA8FF";
const smooth = THREE.MathUtils.smoothstep;
const vec = (p) => new THREE.Vector3(...p);

// how much is on its way, how fast, and where each needle points (0 … 1; the middle third is normal)
const MODES = {
  well: { tsh: 0.3, call: 0.2, t4: 0.72, flow: 0.2, pill: 0, gland: 1, body: 1, dialTsh: 0.46, dialT4: 0.56, beat: 1.12 },
  low: { tsh: 1, call: 1, t4: 0.16, flow: 0.1, pill: 0, gland: 0, body: 0, dialTsh: 0.93, dialT4: 0.13, beat: 0.72 },
  dose: { tsh: 0.3, call: 0.2, t4: 0.72, flow: 0.2, pill: 1, gland: 0.12, body: 1, dialTsh: 0.47, dialT4: 0.56, beat: 1.12 },
};

/** In a row on computers, in a triangle on phones. */
const WIDE = {
  box: [9.7, 4.35], mid: 0.02,
  brain: { p: [-3.52, 0.34], s: 0.98, pad: true, tag: [-3.52, 1.8] },
  gland: { p: [0, 0.32], s: 0.6, pad: true, tag: [0, 1.8] },
  body: { p: [3.5, -0.93], s: 1.48, pad: true, tag: [3.5, 1.8] },
  floor: -0.97,
  tsh: [[-3.14, -0.3, 0.12], [-2.62, -0.36, 0.26], [-1.8, -0.06, 0.24], [-0.94, 0.16, 0.08]],
  t4: [[0.94, 0.16, 0.08], [1.4, 0.04, 0.2], [2.0, 0.0, 0.24], [2.72, 0.16, 0.1]],
  back: [[3.5, -1.12, 0], [3.3, -1.62, 0.1], [2.4, -1.78, 0.12], [0, -1.8, 0.12], [-2.4, -1.78, 0.12], [-3.3, -1.62, 0.1], [-3.62, -1.12, 0]],
  dials: { tsh: { u: 0.56, c: [-1.86, 0.88], r: 0.5 }, t4: { u: 0.64, c: [2.06, 0.88], r: 0.5 } },
  drop: 0.2,
  ask: [0, -1.8],
};
const TALL = {
  box: [4.45, 5.7], mid: 0.22,
  brain: { p: [-0.1, 1.78], s: 0.98, tag: [-0.1, 2.93] },
  gland: { p: [1.3, -0.92], s: 0.5, pad: true, tag: [1.3, -2.42] },
  body: { p: [-1.24, -1.96], s: 1.2, pad: true, tag: [-1.24, -2.42] },
  floor: -2.0,
  tsh: [[0.26, 1.1, 0.12], [0.72, 0.96, 0.26], [1.26, 0.7, 0.24], [1.36, 0.16, 0.06]],
  t4: [[0.56, -1.02, 0.08], [0.24, -1.14, 0.2], [-0.24, -1.14, 0.22], [-0.68, -1.0, 0.12]],
  back: [[-1.24, 0.3, 0], [-1.48, 0.6, 0.06], [-1.52, 1.0, 0.08], [-1.2, 1.46, 0.06], [-0.94, 1.6, 0]],
  dials: { tsh: { u: 0.62, c: [1.52, 1.56], r: 0.42 }, t4: { u: 0.66, c: [-0.22, -0.32], r: 0.42 } },
  drop: 0.2,
  ask: null,
};

/* ─── the two gauges ──────────────────────────────────────────────────── */
const A0 = Math.PI * 0.75;
const SWEEP = Math.PI * 1.5;
function dialPicture(word) {
  return paintTexture(512, (g, s) => {
    const c = s / 2;
    const back = g.createRadialGradient(c, c * 0.8, 30, c, c, c);
    back.addColorStop(0, "#FFFFFF");
    back.addColorStop(1, "#E9ECFA");
    g.fillStyle = back;
    g.fillRect(0, 0, s, s);
    g.lineWidth = 50;
    [["#7FA9FF", 0, 0.33], ["#17BF88", 0.33, 0.67], ["#FF5E8F", 0.67, 1]].forEach(([color, a, b]) => {
      g.strokeStyle = color;
      g.beginPath();
      g.arc(c, c, 196, A0 + SWEEP * a + 0.02, A0 + SWEEP * b - 0.02);
      g.stroke();
    });
    g.strokeStyle = "#14133A";
    for (let k = 0; k <= 24; k++) {
      const a = A0 + (SWEEP * k) / 24;
      const big = k % 4 === 0;
      g.lineWidth = big ? 7 : 3.5;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * 164, c + Math.sin(a) * 164);
      g.lineTo(c + Math.cos(a) * (big ? 136 : 148), c + Math.sin(a) * (big ? 136 : 148));
      g.stroke();
    }
    g.fillStyle = "#14133A";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 92px Sora, sans-serif";
    g.fillText(word, c, c + 118);
  });
}
/** A tablet with a line across it, 1 unit wide. */
export function tablet() {
  const g = new THREE.LatheGeometry([[0, -0.15], [0.42, -0.15], [0.48, -0.12], [0.5, -0.05], [0.5, 0.05], [0.48, 0.12], [0.42, 0.15], [0.28, 0.152], [0.14, 0.154], [0, 0.155]].map(([r, y]) => new THREE.Vector2(r, y)), 64);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) if (at.getY(i) > 0.12 && Math.abs(at.getX(i)) < 0.045) at.setY(i, at.getY(i) - 0.05);
  g.computeVertexNormals();
  return g;
}

const MODELS = { brain: () => brainGeometry(38), gland: () => glandGeometry(1), pipe: () => pipeGeometry(-1.55), box: voiceBoxGeometry, vessels: () => vesselGeometry({ trunks: false, bottom: -1.7 }), heart: heartGeometry, pill: tablet };

function Model({ state, shape, models }) {
  const { camera, size } = useThree();
  const aspect = size.width / size.height;
  const L = aspect > 1.2 ? WIDE : TALL;
  const drag = useTurn(0.5);
  const root = useRef();
  const refs = useRef({});
  const keep = (k) => (el) => (refs.current[k] = el);
  const pose = useMemo(() => stance(makePose(), {}), []);
  const now = useRef({ ...MODES[state.mode], a: 0, b: 0, c: 0, dt: { x: 0.3, v: 0 }, d4: { x: 0.3, v: 0 } });

  const geo = useMemo(() => {
    const { brain, gland, pipe, box, vessels, heart, pill } = models;
    return {
      brain, gland, pipe, box, pill, wall: pipeWall(-1.55), red: vessels.red, blue: vessels.blue,
      heart: heart.muscle, hr: heart.red, hb: heart.blue,
      ball: new THREE.SphereGeometry(1, 22, 16), plane: new THREE.PlaneGeometry(1, 1), pad: new THREE.CylinderGeometry(1, 1.04, 0.12, 72), ring: new THREE.TorusGeometry(1, 0.02, 10, 96),
      collar: new THREE.TorusGeometry(0.17, 0.042, 14, 40), wave: new THREE.RingGeometry(0.955, 1, 96),
      face: new THREE.CircleGeometry(0.88, 64), bezel: new THREE.TorusGeometry(0.93, 0.085, 18, 80), case: new THREE.CylinderGeometry(0.98, 0.98, 0.22, 64).rotateX(Math.PI / 2),
      hand: new THREE.ConeGeometry(0.05, 0.78, 14).translate(0, 0.24, 0).scale(1, 1, 0.4), pin: new THREE.SphereGeometry(0.1, 20, 14).scale(1, 1, 0.5), stem: new THREE.CylinderGeometry(0.05, 0.05, 1, 16), nut: new THREE.CylinderGeometry(0.1, 0.1, 0.1, 6),
      funnel: new THREE.LatheGeometry([[0.055, -0.3], [0.06, -0.06], [0.1, 0.02], [0.25, 0.2], [0.262, 0.215], [0.255, 0.225], [0.09, 0.04]].map(([r, y]) => new THREE.Vector2(r, y)), 48),
    };
  }, [models]);
  const made = useMemo(() => {
    const glow = makeGlowTexture();
    const flesh = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.22, ...o });
    const lamp = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
    const halo = (c) => new THREE.MeshBasicMaterial({ map: glow, color: c, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    const pics = [dialPicture("TSH"), dialPicture("T4")];
    return {
      glow, pics,
      m: {
        brain: flesh({ color: "#E2B6C4", vertexColors: true, emissive: AMBER, emissiveIntensity: 0.04 }), pit: flesh({ color: AMBER, emissive: "#FF8A00", emissiveIntensity: 0.8 }),
        gland: flesh({ vertexColors: true, emissive: "#FF4F86", emissiveIntensity: 0.2 }), bone: flesh({ color: "#B9C4EE", roughness: 0.5, side: THREE.DoubleSide }), skin: flesh({ color: "#A06296", side: THREE.DoubleSide }), artery: flesh({ color: "#E0394A" }), vein: flesh({ color: "#5B72DB" }),
        heart: flesh({ vertexColors: true, emissive: "#FF2E4A", emissiveIntensity: 0.1 }),
        tsh: flesh({ color: AMBER, emissive: "#FF8A00", emissiveIntensity: 0.75, roughness: 0.2 }), t4: flesh({ color: "#5BF0C0", emissive: "#0FBF86", emissiveIntensity: 0.75, roughness: 0.2 }), back: lamp("#BFD4FF"),
        steel: new THREE.MeshStandardMaterial({ color: "#DDE2F2", metalness: 1, roughness: 0.22 }), pad: new THREE.MeshPhysicalMaterial({ color: "#232A5C", roughness: 0.4, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.3 }),
        faceTsh: new THREE.MeshBasicMaterial({ map: pics[0], toneMapped: false }), faceT4: new THREE.MeshBasicMaterial({ map: pics[1], toneMapped: false }), hand: flesh({ color: "#14133A", roughness: 0.4 }),
        pill: flesh({ color: "#FFFFFF", roughness: 0.5, emissive: "#C9FFE9", emissiveIntensity: 0.25 }),
        lampBrain: lamp(MINT), lampGland: lamp(MINT), lampBody: lamp(MINT), haloBrain: halo(MINT), haloGland: halo(MINT), haloBody: halo(MINT),
        wave: new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
        pipeTsh: pipeMaterial(), pipeT4: pipeMaterial(), pipeBack: pipeMaterial(), funnel: pipeMaterial(),
      },
    };
  }, []);
  const { m: mats } = made;
  useEffect(
    () => () => [made.glow, ...made.pics, ...Object.values(geo), ...Object.values(mats)].forEach((x) => x.dispose()),
    [made, geo, mats],
  );

  const tubes = useMemo(() => {
    const up = new THREE.Vector3(0, 0, 1);
    const end = (line, t) => ({ p: line.getPointAt(t), q: new THREE.Quaternion().setFromUnitVectors(up, line.getTangentAt(t)) });
    const of = (pts, r, seg = 90) => {
      const line = new THREE.CatmullRomCurve3(pts.map(vec));
      return { line, geo: new THREE.TubeGeometry(line, seg, r, 24), ends: [end(line, 0.004), end(line, 0.996)] };
    };
    const out = { tsh: of(L.tsh, 0.155), t4: of(L.t4, 0.155), back: of(L.back, 0.062, 160) };
    out.stems = ["tsh", "t4"].map((k) => {
      const d = L.dials[k];
      const from = out[k].line.getPointAt(d.u);
      const c = new THREE.Vector3(d.c[0], d.c[1], from.z);
      const dir = c.clone().sub(from).normalize();
      const len = c.distanceTo(from) - d.r - 0.12;
      return { mid: from.clone().addScaledVector(dir, 0.13 + len / 2), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), len: Math.max(0.02, len + 0.1), nut: from.clone().addScaledVector(dir, 0.17), c };
    });
    out.inlet = out.t4.line.getPointAt(L.drop);
    return out;
  }, [L]);
  useEffect(() => () => [tubes.tsh, tubes.t4, tubes.back].forEach((t) => t.geo.dispose()), [tubes]);

  const N = 20;
  const spread = useMemo(() => {
    const r = seeded(5);
    return Array.from({ length: N }, (_, i) => ({ t: i / N + r() * 0.02, a: r() * 6.28, r: r() * 0.07, at: ((i * 7) % N) / N }));
  }, []);
  const [p, c, mint, cold, amber, rose] = useMemo(() => [new THREE.Vector3(), new THREE.Color(), new THREE.Color(MINT), new THREE.Color(COLD), new THREE.Color(AMBER), new THREE.Color("#FF6B93")], []);
  const [grey, white] = useMemo(() => [new THREE.Color("#8A82AE"), new THREE.Color("#FFFFFF")], []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const S = now.current;
    const to = MODES[state.mode];
    const R = refs.current;
    for (const k in to) S[k] = ease(S[k], to[k], dt, 2.6);
    S.a += dt * (0.14 + S.call * 0.2);
    S.b += dt * S.flow;
    S.c += dt * 0.12;
    const weak = 1 - S.gland;
    const ill = 1 - S.body;

    // TSH: a few when the level is right, a crowd when it isn't
    spread.forEach((o, i) => {
      const u = (o.t + S.a) % 1;
      tubes.tsh.line.getPointAt(u, p);
      const k = 0.062 * smooth(S.tsh - o.at, 0, 0.08) * smooth(Math.min(u, 1 - u), 0, 0.05);
      R.tsh.setMatrixAt(i, m4.makeScale(k, k, k).setPosition(p.x + Math.cos(o.a) * o.r, p.y + Math.sin(o.a) * o.r, p.z));
      // T4: what the gland makes, plus what the tablet brings in further along
      const w = (o.t + S.b) % 1;
      tubes.t4.line.getPointAt(w, p);
      const own = S.pill > 0.02 ? THREE.MathUtils.lerp(S.t4, 0.14, S.pill * (1 - smooth(w, L.drop, L.drop + 0.06))) : S.t4;
      const j = 0.062 * smooth(own - o.at, 0, 0.08) * smooth(Math.min(w, 1 - w), 0, 0.05);
      R.t4.setMatrixAt(i, m4.makeScale(j, j, j).setPosition(p.x + Math.cos(o.a) * o.r, p.y + Math.sin(o.a) * o.r, p.z));
    });
    R.tsh.instanceMatrix.needsUpdate = R.t4.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 9; i++) {
      const u = (i / 9 + S.c) % 1;
      tubes.back.line.getPointAt(u, p);
      const k = 0.027 * smooth(Math.min(u, 1 - u), 0, 0.04);
      R.back.setMatrixAt(i, m4.makeScale(k, k, k).setPosition(p));
    }
    R.back.instanceMatrix.needsUpdate = true;
    mats.back.color.copy(cold).lerp(mint, S.body);

    // the brain calls louder: rings run out from it
    const shout = 0.5 + 0.5 * Math.sin(t * (2.2 + S.call * 5));
    mats.brain.emissiveIntensity = 0.03 + S.call * 0.14 * shout;
    mats.pit.emissiveIntensity = 0.5 + S.call * 1.3 * shout;
    R.pit.scale.setScalar((0.088 + S.call * 0.03 * shout) / 1);
    R.brain.rotation.y = -0.18 + Math.sin(t * 0.5) * 0.08;
    R.brain.position.y = L.brain.p[1] + Math.sin(t * 0.9) * 0.02;
    R.waves.children.forEach((w, i) => {
      const u = (t * 0.42 + i / 3) % 1;
      w.scale.setScalar(L.brain.s * (0.95 + u * 0.62));
      w.material.opacity = S.call > 0.3 ? (1 - u) * smooth(u, 0, 0.15) * (S.call - 0.3) * 0.85 : 0;
    });

    // the gland: bright and beating, or pale and small
    const beat = Math.exp(-((((t * 0.6) % 1) - 0.2) ** 2) / 0.012) * (0.25 + 0.75 * S.gland);
    mats.gland.color.copy(white).lerp(grey, weak * 0.8);
    mats.gland.emissiveIntensity = 0.03 + S.gland * (0.14 + 0.4 * beat);
    R.lobe.scale.setScalar((1 - weak * 0.15) * (1 + 0.035 * beat));
    R.gland.rotation.y = Math.sin(t * 0.45) * 0.28;

    // the tablet falls in, breaks up, and the next one follows
    const cyc = (t * 0.36) % 1;
    const fall = smooth(cyc, 0.12, 0.42);
    const gone = smooth(cyc, 0.46, 0.72);
    const y0 = tubes.inlet.y;
    R.funnel.scale.setScalar(Math.max(0.001, S.pill));
    R.funnel.visible = S.pill > 0.02;
    R.pill.visible = S.pill > 0.02;
    R.pill.position.set(tubes.inlet.x, y0 + THREE.MathUtils.lerp(1.16, 0.4, fall * fall), tubes.inlet.z);
    R.pill.rotation.set(0.9 - fall * 0.4, 0, 0.3 * Math.sin(t * 1.3) + fall * 0.5);
    R.pill.scale.setScalar(0.4 * S.pill * smooth(cyc, 0, 0.1) * (1 - gone) + 0.0001);
    R.dust.visible = S.pill > 0.02;
    for (let i = 0; i < 14; i++) {
      const g = smooth(cyc, 0.46 + i * 0.012, 0.86 + i * 0.008);
      const a = i * 2.4;
      const w = 0.13 * (1 - g);
      const k = 0.03 * S.pill * Math.sin(Math.PI * g);
      R.dust.setMatrixAt(i, m4.makeScale(k, k, k).setPosition(tubes.inlet.x + Math.cos(a) * w, y0 + 0.4 - g * 0.42, tubes.inlet.z + Math.sin(a) * w));
    }
    R.dust.instanceMatrix.needsUpdate = true;

    // her: warm and upright, or cold and slumped
    stance(pose, { tired: ill * 0.8 });
    const h = (t * S.beat) % 1;
    const thump = Math.exp(-((h - 0.1) ** 2) / 0.004) + 0.55 * Math.exp(-((h - 0.34) ** 2) / 0.006);
    R.heart.scale.setScalar(0.05 * (1 - 0.06 * thump));
    mats.heart.emissiveIntensity = 0.05 + thump * (0.2 + 0.3 * S.body);

    // lamps, gauges and pipes
    mats.lampBrain.color.copy(mint).lerp(amber, S.call > 0.3 ? (S.call - 0.2) / 0.8 : 0);
    mats.lampGland.color.copy(mint).lerp(rose, smooth(weak, 0.3, 0.95));
    mats.lampBody.color.copy(mint).lerp(cold, ill);
    for (const [k, i] of [["Brain", 0], ["Gland", 1], ["Body", 2]]) {
      mats[`halo${k}`].color.copy(mats[`lamp${k}`].color);
      mats[`halo${k}`].opacity = 0.36 + 0.1 * Math.sin(t * 2 + i);
    }
    R.handTsh.rotation.z = Math.PI * 0.75 - SWEEP * spring(S.dt, S.dialTsh + S.call * 0.012 * Math.sin(t * 9), dt, 60, 9);
    R.handT4.rotation.z = Math.PI * 0.75 - SWEEP * spring(S.d4, S.dialT4, dt, 60, 9);
    mats.pipeTsh.uniforms.uRim.value.copy(c.set("#C98BFF")).lerp(amber, 0.35 + S.call * 0.5);
    mats.pipeT4.uniforms.uRim.value.copy(c.set("#7F8CE8")).lerp(mint, S.t4);
    mats.pipeBack.uniforms.uRim.value.set("#7F95E8");
    mats.funnel.uniforms.uRim.value.copy(mint);
    mats.pipeTsh.uniforms.uTime.value = S.a * 14;
    mats.pipeT4.uniforms.uTime.value = S.b * 14;
    mats.pipeBack.uniforms.uTime.value = S.c * 30;

    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const far = Math.max(L.box[1] / (2 * tan), L.box[0] / (2 * tan * aspect));
    root.current.rotation.set(0, drag.current + st.pointer.x * 0.07, 0);
    camera.position.set(0, L.mid + far * 0.1, far);
    camera.lookAt(0, L.mid, 0);
    camera.updateMatrixWorld();
    root.current.updateMatrixWorld();
    const tell = (id, at, z = 0) => {
      const f = state.marks?.current?.[id];
      if (!f) return;
      if (!at) return f(0, 0, 0);
      p.set(at[0], at[1], z).applyMatrix4(root.current.matrixWorld).project(camera);
      f((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height, 1);
    };
    for (const id of ["brain", "gland", "body"]) tell(id, L[id].tag);
    tell("ask", L.ask, 0.12);
  });

  const Stand = ({ id, lamp, halo }) => (
    <group position={[L[id].p[0], L.floor - 0.06, 0]}>
      <mesh geometry={geo.plane} material={halo} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} scale={2.9} />
      <mesh geometry={geo.pad} material={mats.pad} scale={[0.84, 1, 0.84]} />
      <mesh geometry={geo.ring} material={lamp} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.062, 0]} scale={0.8} />
    </group>
  );
  const Dial = ({ id, hand, face, i }) => {
    const d = L.dials[id];
    const s = tubes.stems[i];
    return (
      <>
        <mesh geometry={geo.stem} material={mats.steel} position={s.mid} quaternion={s.q} scale={[1, s.len, 1]} />
        <mesh geometry={geo.nut} material={mats.steel} position={s.nut} quaternion={s.q} />
        <group position={s.c} scale={d.r}>
          <mesh geometry={geo.case} material={mats.steel} position={[0, 0, -0.12]} />
          <mesh geometry={geo.face} material={face} />
          <mesh geometry={geo.bezel} material={mats.steel} position={[0, 0, 0.02]} />
          <group ref={keep(hand)} position={[0, 0, 0.05]}>
            <mesh geometry={geo.hand} material={mats.hand} />
          </group>
          <mesh geometry={geo.pin} material={mats.hand} position={[0, 0, 0.07]} />
        </group>
      </>
    );
  };
  return (
    <group ref={root}>
      {L.brain.pad && Stand({ id: "brain", lamp: mats.lampBrain, halo: mats.haloBrain })}
      {Stand({ id: "gland", lamp: mats.lampGland, halo: mats.haloGland })}
      {Stand({ id: "body", lamp: mats.lampBody, halo: mats.haloBody })}

      <group ref={keep("waves")} position={[L.brain.p[0], L.brain.p[1], -0.4]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={geo.wave}>
            <meshBasicMaterial color={AMBER} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <group ref={keep("brain")} position={[L.brain.p[0], L.brain.p[1], 0]} scale={L.brain.s}>
        <mesh geometry={geo.brain} material={mats.brain} />
        <mesh ref={keep("pit")} geometry={geo.ball} material={mats.pit} position={[0.32, -0.63, 0.1]} />
      </group>

      <group ref={keep("gland")} position={[L.gland.p[0], L.gland.p[1], 0]} scale={L.gland.s}>
        <mesh ref={keep("lobe")} geometry={geo.gland} material={mats.gland} />
        <mesh geometry={geo.pipe} material={mats.bone} />
        <mesh geometry={geo.wall} material={mats.skin} />
        <mesh geometry={geo.box} material={mats.bone} />
        <mesh geometry={geo.red} material={mats.artery} />
        <mesh geometry={geo.blue} material={mats.vein} />
      </group>

      <group position={[L.body.p[0], L.body.p[1], 0]} scale={L.body.s} rotation={[0, -Math.PI / 2, 0]}>
        <group ref={keep("heart")} position={[0.052, 1.262, -0.026]} rotation={[-0.42, Math.PI / 2 - 0.25, 0]}>
          <mesh geometry={geo.heart} material={mats.heart} />
          <mesh geometry={geo.hr} material={mats.artery} />
          <mesh geometry={geo.hb} material={mats.vein} />
        </group>
        <GlassFigure
          shape={shape}
          looks={BLUE_GLASS}
          pose={pose}
          hands="free"
          drive={(u, dt, t) => {
            const ill = 1 - now.current.body;
            u.uWindow.value.set(0.06, 1.27, -0.015, 0.13);
            u.uOpen.value = 1;
            u.uSpot.value[0].set(0.07, 1.2, 0, 0.3);
            u.uSpot.value[1].set(0.07, 0.86, 0, 0.4);
            for (const g of u.uGlow.value) g.copy(mint).lerp(cold, ill).multiplyScalar(0.46 + ill * 0.34 + 0.08 * Math.sin(t * 2));
          }}
        />
      </group>

      {[["tsh", mats.pipeTsh], ["t4", mats.pipeT4], ["back", mats.pipeBack]].map(([k, mat]) => (
        <group key={k}>
          <mesh geometry={tubes[k].geo} material={mat} renderOrder={6} />
          {k !== "back" && tubes[k].ends.map((e, i) => <mesh key={i} geometry={geo.collar} material={mats.steel} position={e.p} quaternion={e.q} />)}
        </group>
      ))}
      <instancedMesh ref={keep("tsh")} args={[geo.ball, mats.tsh, N]} frustumCulled={false} />
      <instancedMesh ref={keep("t4")} args={[geo.ball, mats.t4, N]} frustumCulled={false} />
      <instancedMesh ref={keep("back")} args={[geo.ball, mats.back, 9]} frustumCulled={false} />
      {Dial({ id: "tsh", hand: "handTsh", face: mats.faceTsh, i: 0 })}
      {Dial({ id: "t4", hand: "handT4", face: mats.faceT4, i: 1 })}
      <group ref={keep("funnel")} position={[tubes.inlet.x, tubes.inlet.y + 0.32, tubes.inlet.z]}>
        <mesh geometry={geo.funnel} material={mats.funnel} renderOrder={7} />
      </group>
      <mesh ref={keep("pill")} geometry={geo.pill} material={mats.pill} />
      <instancedMesh ref={keep("dust")} args={[geo.ball, mats.t4, 14]} frustumCulled={false} />
    </group>
  );
}

export default function SignalScene({ state, onFallback, ...rest }) {
  const shape = useWoman(onFallback);
  const models = useModels(MODELS);
  if (!shape || !models) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={FOV} env={0.45}>
      <directionalLight position={[-3, 6, 6]} intensity={2.6} />
      <directionalLight position={[6, 3, -5]} intensity={2.2} color="#8AA6FF" />
      <directionalLight position={[-6, 1, -4]} intensity={1.6} color="#C79BFF" />
      <Model state={state} shape={shape} models={models} />
    </Shell>
  );
}
