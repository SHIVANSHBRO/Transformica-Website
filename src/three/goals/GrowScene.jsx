// The opening of /building-muscle: someone lifting, with one side of them peeled
// back to the muscle and bone. As the weeks go by the muscles fill out on both
// sides, and the dumbbells gain plates.
//   state.move: "curl" | "press" | "squat"
//   state.week: 0 to 12
//   state.who: "man" | "woman"
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import model from "../../assets/goals/anatomy/bones.bin?url";
import { beLike, liftById } from "../../app/formScan.js";
import { prefersReducedMotion } from "../../lib/capabilities.js";
import { Lifter, loadPerson } from "../lifter.js";
import { makeGlowTexture } from "../materials.js";
import { Skeleton } from "./bones.js";
import { useCast } from "./cast.js";
import { cutAway, outline } from "./ghost.js";
import { PLATES, SLEEVE, buildBar, buildPlate, buildRack } from "./iron.js";
import { kit, rod } from "./kit.js";
import { MOVES, blend } from "./moves.js";
import { Shell, ease, seeded, spring, useTurn } from "./shell.jsx";
import { Strung } from "./strung.js";

const FOV = 24;
const LOOK = { at: [3, 1, 4], to: [0, 0.9, 0] };
const WEEKS = 12;
const smooth = (t) => t * t * (3 - 2 * t);

const LIFTS = {
  curl: { solve: (d) => liftById("curl").solve(d, 0), hands: "curl", works: { biceps: 1, fore: 0.45 }, round: 3.6, turn: 1.08, pitch: 0.06, h: 1.94, y: 0.88 },
  press: { solve: (d) => liftById("press").solve(d, 0), hands: "press", works: { shoulders: 1, triceps: 0.85, upper: 0.3 }, round: 3.6, turn: 1.12, pitch: 0.06, h: 2.3, y: 1.05 },
  squat: { solve: (d) => MOVES.gymsquat.solve(d), hands: "squat", goblet: true, works: { quads: 1, glutes: 0.95, core: 0.35 }, round: 4, turn: 0.86, pitch: 0.08, h: 1.94, y: 0.88 },
};
// how much thicker each gets by the end. Drawn a few times as much as it is in life, so it can be seen: the page says so
const GAIN = { biceps: 0.34, triceps: 0.34, shoulders: 0.32, chest: 0.3, upper: 0.26, lats: 0.26, fore: 0.18, quads: 0.26, hams: 0.24, glutes: 0.24, calves: 0.18, core: 0.1, low: 0.16 };
const START = 0.86;

/* ─── the skin swells where the muscle under it does ──────────────────── */
// [from, to, how far between them] twice, a nudge each [x, y, z], how far the swelling reaches and how far it goes out, in metres
const SWELL = [
  ["armR", "foreR", 0.02, [0, 0.012, 0.012], "armR", "foreR", 0.4, [0, 0, 0.008], 0.062, 0.0125], // shoulder
  ["armR", "foreR", 0.42, [0.024, 0, 0], "armR", "foreR", 0.84, [0.022, 0, 0], 0.05, 0.0125], // biceps
  ["armR", "foreR", 0.34, [-0.026, 0, 0], "armR", "foreR", 0.8, [-0.022, 0, 0], 0.048, 0.0115], // triceps
  ["foreR", "handR", 0.12, [0, 0, 0], "foreR", "handR", 0.42, [0, 0, 0], 0.05, 0.0055], // forearm
  ["armR", "armR", 0, [0.09, -0.05, -0.05], "armR", "armR", 0, [0.1, -0.09, -0.1], 0.08, 0.016], // chest
  ["armR", "armR", 0, [-0.07, -0.03, -0.05], "armR", "armR", 0, [-0.08, -0.14, -0.08], 0.09, 0.012], // upper back
  ["armR", "armR", 0, [-0.02, -0.12, -0.02], "armR", "armR", 0, [-0.02, -0.24, -0.05], 0.075, 0.013], // sides of the back
  ["thighR", "shinR", 0.16, [0.05, 0, 0.012], "thighR", "shinR", 0.72, [0.044, 0, 0.008], 0.08, 0.0125], // thigh, front
  ["thighR", "shinR", 0.2, [-0.05, 0, 0], "thighR", "shinR", 0.74, [-0.044, 0, 0], 0.075, 0.0105], // thigh, back
  ["thighR", "thighR", 0, [-0.08, 0, -0.01], "thighR", "thighR", 0, [-0.08, -0.05, 0.0], 0.09, 0.012], // seat
  ["shinR", "footR", 0.16, [-0.036, 0, 0], "shinR", "footR", 0.4, [-0.034, 0, 0], 0.055, 0.006], // calf
];
const SWELL_HEAD = `uniform vec4 uSA[${SWELL.length}]; uniform vec4 uSB[${SWELL.length}]; uniform float uGrow;`;
const SWELL_BODY = `
vec3 rp = vec3(position.xy, abs(position.z)); float out1 = 0.0;
for (int i = 0; i < ${SWELL.length}; i++) {
  vec3 pa = rp - uSA[i].xyz; vec3 ba = uSB[i].xyz - uSA[i].xyz;
  float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
  float d = length(pa - ba * h) / uSA[i].w;
  out1 = max(out1, uSB[i].w * exp(-d * d));
}
transformed += objectNormal * out1 * uGrow;`;
const PEEL = `uniform float uCut; uniform vec4 uHand; uniform vec3 uFore; uniform vec3 uEdge; uniform float uNeck;
bool peeled(vec3 p){ return p.z > uCut && p.y < uNeck && (dot(p - uHand.xyz, uFore) < uHand.w || distance(p, uHand.xyz) > 0.26); }`;

function build(person, cast, colors) {
  const lifter = new Lifter(person);
  const { J } = lifter;
  const size = person.who === "man" ? 1 : 0.93;
  const at = (a, b, t, n) => J[a].clone().lerp(J[b], t).add(new THREE.Vector3(...n));
  const ends = SWELL.map(([a, b, t, n, c, d, u, m, r, o]) => [new THREE.Vector4(...at(a, b, t, n), r * size), new THREE.Vector4(...at(c, d, u, m), o * size)]);
  const u = {
    uSA: { value: ends.map((e) => e[0]) }, uSB: { value: ends.map((e) => e[1]) }, uGrow: { value: 0 },
    uCut: { value: 0.0005 }, uNeck: { value: J.neck.y - 0.015 }, uHand: { value: new THREE.Vector4(...J.handR, -0.012) },
    uFore: { value: J.handR.clone().sub(J.foreR).normalize() }, uEdge: { value: new THREE.Color(colors.glow) },
  };
  const swell = (mat) => {
    const before = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, gl) => {
      before?.call(mat, s, gl);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${SWELL_HEAD}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${SWELL_BODY}`);
    };
  };
  const edge = "float edgeAt = exp(-pow(abs(vRest.z - uCut) / 0.0032, 2.0)) * step(vRest.y, uNeck) + exp(-pow(abs(dot(vRest - uHand.xyz, uFore) - uHand.w) / 0.0032, 2.0)) * step(0.0, vRest.z) * step(distance(vRest, uHand.xyz), 0.26) + exp(-pow(abs(vRest.y - uNeck) / 0.0032, 2.0)) * step(0.0, vRest.z);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uEdge * 1.5, clamp(edgeAt, 0.0, 1.0));";
  person.head.groups.forEach((g, i) => {
    const m = lifter.mats[i];
    if (g.mat === "top") {
      m.color.set(colors.top);
      m.side = THREE.FrontSide; // the lining is what shows inside
    }
    if (g.mat === "bottom") m.color.set(colors.bottom);
    if (!/skin|top|bottom/.test(g.mat)) return;
    swell(m);
    m.shadowSide = THREE.DoubleSide;
    cutAway(m, { uniforms: u, head: PEEL, hide: "peeled(vRest)", glow: edge, key: "peel" });
  });
  const none = new THREE.MeshBasicMaterial({ visible: false });
  const over = (mat) => {
    const m = new THREE.SkinnedMesh(person.geo, person.head.groups.map((g) => (/skin|top|bottom/.test(g.mat) ? mat : none)));
    m.bindMode = THREE.DetachedBindMode;
    m.bind(lifter.mesh.skeleton, new THREE.Matrix4());
    m.frustumCulled = false;
    return m;
  };
  // the side that was peeled leaves its outline, and the other is dark inside
  const pale = outline({ uniforms: u, head: PEEL, hide: "!peeled(vRest)", color: colors.rim, strong: 0.6 });
  const inside = cutAway(new THREE.MeshStandardMaterial({ color: "#4A0E16", roughness: 0.8, side: THREE.BackSide }), { uniforms: u, head: PEEL, hide: "peeled(vRest)", key: "inside" });
  const [ghost, lining] = [over(pale), over(inside)];
  ghost.renderOrder = 6;
  const bone = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, clearcoat: 0.25, clearcoatRoughness: 0.45 });
  const disc = new THREE.MeshPhysicalMaterial({ color: "#8FB6D8", roughness: 0.25, clearcoat: 0.8 });
  const flesh = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.65, clearcoatRoughness: 0.3, emissive: "#4A0710", emissiveIntensity: 0.32 });
  const bones = new Skeleton(cast, bone, disc, { one: 0 });
  const muscles = new Strung(flesh, 0);
  // no shadow from the part that isn't there
  lifter.mesh.customDepthMaterial = cutAway(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { uniforms: u, head: PEEL, hide: "peeled(vRest)", key: "shade" });
  return {
    lifter, ghost, lining, bones, muscles, u, size,
    dispose() {
      [lifter, bones, muscles].forEach((x) => x.dispose());
      [none, pale, inside, bone, disc, flesh, lifter.mesh.customDepthMaterial].forEach((m) => m.dispose());
    },
  };
}

function Body({ person, cast, state, live }) {
  const made = useMemo(() => build(person, cast, state.colors), [person, cast, state.colors]);
  useEffect(() => () => made.dispose(), [made]);
  const still = useMemo(() => prefersReducedMotion(), []);
  const glow = useMemo(() => new THREE.Color(state.colors.glow), [state.colors.glow]);
  const run = useRef({ move: null, t: 0.35, mix: 1, from: null, lit: {}, k: null });
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const R = run.current;
    const L = live.current;
    const lift = LIFTS[state.move];
    beLike(person.who);
    if (R.move !== state.move) {
      if (R.move && L.pose) Object.assign(R, { from: L.pose, mix: 0, hands: LIFTS[R.move].hands });
      Object.assign(R, { move: state.move, t: 0.2 });
    }
    R.mix = Math.min(1, R.mix + dt / 0.9);
    if (R.mix > 0.85) R.t += dt;
    const p = (R.t / lift.round) % 1;
    const d = still ? 0.62 : smooth(p < 0.36 ? p / 0.36 : p < 0.48 ? 1 : p < 0.92 ? 1 - (p - 0.48) / 0.44 : 0);
    const to = lift.solve(d);
    L.pose = R.mix < 1 ? blend(R.from, to, smooth(R.mix)) : to;
    L.goblet = R.mix > 0.5 ? !!lift.goblet : !!L.goblet;
    L.swap = R.mix < 1 ? Math.min(1, Math.abs(R.mix - 0.5) * 4) : 1; // the weights shrink out and in while they change grip
    if (R.move && LIFTS[state.move].goblet === undefined && !R.hands) R.hands = lift.hands;
    made.lifter.pose({ id: R.mix < 0.5 ? (R.hands ?? lift.hands) : lift.hands }, L.pose, Math.sin(st.clock.elapsedTime * 1.8) * 0.006);
    L.lifter = made.lifter;
    R.k = R.k === null ? state.week / WEEKS : ease(R.k, state.week / WEEKS, dt, 3.2);
    L.k = R.k;
    made.u.uGrow.value = R.k * 1.75 - 0.15;
    made.bones.pose(L.pose, made.size);
    const hard = R.mix < 0.6 ? 0.15 : 0.3 + 0.7 * d;
    made.muscles.pose(
      L.pose,
      made.size,
      (g) => START + (GAIN[g] ?? 0.12) * R.k,
      (g) => (R.lit[g] = ease(R.lit[g] ?? 0, (lift.works[g] ?? 0) * hard, dt / 6, 7)),
      glow,
    );
  });
  return (
    <>
      <primitive object={made.lifter.mesh} />
      <primitive object={made.lining} />
      <primitive object={made.bones.root} />
      <primitive object={made.muscles.root} />
      <primitive object={made.ghost} />
    </>
  );
}

/* ─── dumbbells that gain plates ──────────────────────────────────────── */
// what's on each end, from the hand outwards, and the week it goes on
const LOAD = [["2.5", 0], ["2.5", 0], ["1.25", 2.5], ["1.25", 5.5], ["1.25", 8.5], ["1.25", 11.5]];
const SMALL = 0.62;
function Weights({ live, state }) {
  const made = useMemo(() => {
    const handle = () => {
      const k = kit({
        steel: new THREE.MeshPhysicalMaterial({ color: "#D0D8E4", roughness: 0.24, metalness: 0.93 }),
        grip: new THREE.MeshPhysicalMaterial({ color: "#262C3F", roughness: 0.7, clearcoat: 0.2 }),
        nut: new THREE.MeshPhysicalMaterial({ color: state.colors.glow, roughness: 0.4, clearcoat: 0.6 }),
      });
      k.put("steel", rod(0.0125, 0.0125, 28), [0, 0, 0], [Math.PI / 2, 0, 0], [1, 0.34, 1]);
      k.put("grip", new THREE.LatheGeometry([[0.0135, -0.056], [0.0155, -0.03], [0.0168, 0], [0.0155, 0.03], [0.0135, 0.056]].map(([r, y]) => new THREE.Vector2(r, y)), 28).rotateX(Math.PI / 2));
      for (const s of [1, -1]) k.put("steel", rod(0.025, 0.025, 32), [0, 0, s * 0.061], [Math.PI / 2, 0, 0], [1, 0.008, 1]);
      return k.done();
    };
    const nut = () => {
      const k = kit({ nut: new THREE.MeshPhysicalMaterial({ color: state.colors.glow, roughness: 0.4, clearcoat: 0.6 }) });
      k.put("nut", new THREE.CylinderGeometry(0.026, 0.026, 0.014, 6), [0, 0, 0], [Math.PI / 2, 0, 0]);
      k.put("nut", rod(0.019, 0.019, 24), [0, 0, 0.009], [Math.PI / 2, 0, 0], [1, 0.006, 1]);
      return k.done();
    };
    return [0, 1].map(() => {
      const root = new THREE.Group();
      const [bar, plates, nuts] = [handle(), [], []];
      root.add(bar.root);
      for (const s of [1, -1]) {
        LOAD.forEach(([kg, week]) => {
          const p = buildPlate(kg, SMALL);
          root.add(p.root);
          plates.push({ ...p, s, week, x: week ? 0 : 1, v: 0 });
        });
        const n = nut();
        n.root.rotation.y = s > 0 ? 0 : Math.PI;
        root.add(n.root);
        nuts.push({ ...n, s });
      }
      return { root, plates, nuts, dispose: () => [bar, ...plates, ...nuts].forEach((x) => x.dispose()) };
    });
  }, [state.colors.glow]);
  useEffect(() => () => made.forEach((m) => m.dispose()), [made]);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 40);
    const L = live.current;
    if (!L.lifter) return;
    made.forEach((m, i) => {
      const g = m.root;
      g.visible = !(L.goblet && i === 1);
      if (!g.visible) return;
      if (L.goblet) {
        g.position.fromArray(L.pose.hold ?? L.pose.wrists[0]);
        g.position.y -= 0.056;
        g.rotation.set(Math.PI / 2, 0, (-L.pose.lean * 0.5 * Math.PI) / 180, "ZXY");
        g.scale.setScalar(1.12);
      } else L.lifter.grips[i].decompose(g.position, g.quaternion, g.scale);
      g.scale.multiplyScalar(Math.max(0.001, L.swap ?? 1));
      let out = [0.066, 0.066];
      for (const p of m.plates) {
        const on = state.week + 0.001 >= p.week ? 1 : 0;
        spring(p, on, dt, 90, 13);
        const k = THREE.MathUtils.clamp(p.x, 0, 1.1);
        const side = p.s > 0 ? 0 : 1;
        const thick = p.root.userData.thick;
        p.root.visible = k > 0.03;
        // it slides on from the end of the bar
        p.root.position.z = p.s * (out[side] + thick / 2 + (1 - Math.min(1, k)) * 0.13);
        p.root.scale.setScalar(0.5 + 0.5 * k);
        out[side] += thick * Math.min(1, k) + 0.0008;
      }
      for (const n of m.nuts) n.root.position.z = n.s * (out[n.s > 0 ? 0 : 1] + 0.009);
    });
  });
  return made.map((m) => <primitive key={m.root.uuid} object={m.root} />);
}

/* ─── the gym round them ──────────────────────────────────────────────── */
const RING_F = `varying vec3 vAt; uniform float uFill; uniform vec3 uOn; uniform vec3 uOff;
void main(){
  float a = fract(1.25 - atan(vAt.z, vAt.x) / 6.2831853);
  float on = 1.0 - smoothstep(uFill - 0.003, uFill + 0.002, a);
  float tick = 1.0 - smoothstep(0.0, 0.0022, abs(fract(a * 12.0 + 0.5) - 0.5) / 12.0);
  float head = exp(-pow((a - uFill) / 0.018, 2.0)) * step(a, uFill + 0.01);
  gl_FragColor = vec4(mix(uOff, uOn, on) + vec3(1.0) * (head * 0.4 + tick * 0.25), mix(0.5, 1.0, on));
  #include <colorspace_fragment>
}`;
function Room({ colors, live, state }) {
  const made = useMemo(() => {
    const speck = (g) => {
      const r = seeded(5);
      g.fillStyle = "#17171D";
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = i % 9 ? ["#23232C", "#101015", "#2B2B36"][i % 3] : colors.glow;
        g.globalAlpha = i % 9 ? 0.8 : 0.35;
        g.fillRect(r() * 512, r() * 512, 1 + r() * 2.4, 1 + r() * 2.4);
      }
    };
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    speck(c.getContext("2d"));
    const rubber = new THREE.CanvasTexture(c);
    rubber.colorSpace = THREE.SRGBColorSpace;
    rubber.wrapS = rubber.wrapT = THREE.RepeatWrapping;
    rubber.repeat.set(2.4, 2.4);
    const rack = buildRack({ frame: "#3A3E50", glow: colors.glow });
    const bar = buildBar();
    const plates = [["20", 1], ["10", 1], ["20", -1], ["10", -1]].map(([kg, s]) => ({ ...buildPlate(kg), s, kg }));
    const load = new THREE.Group();
    load.add(bar.root);
    const out = { 1: SLEEVE + 0.018, [-1]: SLEEVE + 0.018 };
    plates.forEach((p) => {
      p.root.position.z = p.s * (out[p.s] + PLATES[p.kg].t / 2);
      out[p.s] += PLATES[p.kg].t + 0.001;
      load.add(p.root);
    });
    load.position.set(0.075, 1.298, 0);
    const set = new THREE.Group();
    set.add(rack.root, load);
    set.position.set(-1.0, 0, -0.42);
    const r = seeded(23);
    const dust = new THREE.BufferGeometry();
    dust.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 70 }, () => [(r() - 0.5) * 2.2, r() * 2.1, (r() - 0.5) * 2.2]).flat(), 3));
    dust.setAttribute("aK", new THREE.Float32BufferAttribute(Array.from({ length: 70 }, () => r()), 1));
    return {
      set, things: [rack, bar, ...plates], rubber, dust,
      map: makeGlowTexture(),
      top: new THREE.LatheGeometry([[0, -0.08], [0.76, -0.08], [0.79, -0.068], [0.8, -0.04], [0.794, -0.012], [0.78, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 128),
      ring: new THREE.RingGeometry(0.712, 0.728, 180).rotateX(-Math.PI / 2),
      floor: new THREE.MeshPhysicalMaterial({ map: rubber, roughness: 0.78, clearcoat: 0.18, clearcoatRoughness: 0.6 }),
      line: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uFill: { value: 0 }, uOn: { value: new THREE.Color(colors.glow) }, uOff: { value: new THREE.Color(colors.edge) } }, vertexShader: "varying vec3 vAt; void main(){ vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: RING_F }),
      motes: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color("#FFD9C2") }, uPx: { value: 1 } }, vertexShader: "attribute float aK; uniform float uT; uniform float uPx; varying float vK; void main(){ vec3 p = position; p.y = mod(p.y + uT * (0.03 + aK * 0.05), 2.1); p.x += sin(uT * 0.3 + aK * 40.0) * 0.06; vK = smoothstep(0.0, 0.3, p.y) * (1.0 - smoothstep(1.6, 2.1, p.y)) * (0.35 + 0.65 * sin(uT * (0.6 + aK) + aK * 30.0) * sin(uT * (0.6 + aK) + aK * 30.0)); vec4 m = modelViewMatrix * vec4(p, 1.0); gl_PointSize = uPx * (0.006 + aK * 0.01) / -m.z; gl_Position = projectionMatrix * m; }", fragmentShader: "varying float vK; uniform vec3 uC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uC, exp(-d * d * 3.0) * (1.0 - smoothstep(0.8, 1.0, d)) * vK * 0.5); }" }),
    };
  }, [colors]);
  useEffect(
    () => () => {
      made.things.forEach((x) => x.dispose());
      ["rubber", "map", "dust", "top", "ring", "floor", "line", "motes"].forEach((k) => made[k].dispose());
    },
    [made],
  );
  const { gl, size } = useThree();
  useFrame((st) => {
    made.line.uniforms.uFill.value = live.current.k ?? state.week / WEEKS;
    made.motes.uniforms.uT.value = st.clock.elapsedTime;
    made.motes.uniforms.uPx.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((FOV * Math.PI) / 360));
  });
  return (
    <>
      <mesh geometry={made.top} material={made.floor} receiveShadow />
      <mesh geometry={made.ring} material={made.line} position={[0, 0.0025, 0]} />
      <primitive object={made.set} />
      <points geometry={made.dust} material={made.motes} frustumCulled={false} renderOrder={8} />
    </>
  );
}

function Rig({ state }) {
  const { camera, size } = useThree();
  const drag = useTurn(1.4);
  const now = useRef(null);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const { turn, pitch, h, y } = LIFTS[state.move];
    const to = { turn, pitch, h, y };
    const n = (now.current ??= { ...to });
    for (const k in to) n[k] = ease(n[k], to[k], dt, 2.6);
    const yaw = n.turn - drag.current + st.pointer.x * 0.12 + Math.sin(st.clock.elapsedTime * 0.4) * 0.07;
    const half = Math.tan((FOV * Math.PI) / 360);
    const far = Math.max(n.h / (2 * half), 1.12 / (2 * half * (size.width / size.height)));
    camera.position.set(Math.sin(yaw) * Math.cos(n.pitch) * far, n.y + Math.sin(n.pitch) * far, Math.cos(yaw) * Math.cos(n.pitch) * far);
    camera.lookAt(0, n.y, 0);
    camera.updateMatrixWorld();
  }, -1);
  return null;
}

export default function GrowScene({ state, onFallback, ...rest }) {
  const { who = "man", colors } = state;
  const cast = useCast(model, onFallback);
  const [person, setPerson] = useState(null);
  const live = useRef({});
  useEffect(() => {
    let alive = true;
    loadPerson(who)
      .then((p) => alive && setPerson(p))
      .catch(() => alive && onFallback?.());
    return () => {
      alive = false;
    };
  }, [who, onFallback]);
  if (!person || !cast) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={FOV} env={0.5} shadows>
      <directionalLight position={[2.6, 3.6, 2.2]} intensity={2.5} color="#FFF0E2" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-1.1} shadow-camera-right={1.1} shadow-camera-top={1.7} shadow-camera-bottom={-1.4} shadow-camera-near={0.5} shadow-camera-far={9} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={4} />
      <directionalLight position={[-2.4, 2.2, -2.8]} intensity={2.4} color={colors.glow} />
      <directionalLight position={[-1, 1.4, 3.4]} intensity={1.1} color={colors.rim} />
      <Rig state={state} />
      <Room colors={colors} live={live} state={state} />
      <Body key={person.who} person={person} cast={cast} state={state} live={live} />
      <Weights live={live} state={state} />
    </Shell>
  );
}
