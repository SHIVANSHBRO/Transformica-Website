// "Inside the shoulder" on /injury-rehab: one right shoulder that lifts the way
// a shoulder does. The ball rolls in its dish, the blade tips up with it, and
// every muscle, tendon and ligament follows the bones it's tied to.
//   state.view: "front" | "back" | "inside" | "gap"
//   state.lift: how far the arm is up, 0 to 150 degrees
//   state.part: the part that's lit, or null
//   state.issue: "pinch" | "tear" | "frozen" | "slip" | "joint" | "biceps" | "rim", acted out, or null
//   state.why: { swollen, tired, stuck }, what takes room away under the roof
//   state.names: the parts to follow ("spot": where it hurts), state.mark(name, x, y): where each one is now
//   state.clear: "atlas" leaves room for names round the model
//   state.room(0 to 1): how much room is left under the roof
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import model from "../../assets/goals/anatomy/shoulder.bin?url";
import { Band, strands } from "./band.js";
import { useCast } from "./cast.js";
import { ghostly, haunt } from "./ghost.js";
import { fibreGeometry } from "./muscles.js";
import { Sheet, Sleeve } from "./sheet.js";
import { Shell, ease, useTurn } from "./shell.jsx";

const FOV = 24;
const SIZE = 10; // drawn ten times as large, so the light behaves
const LOOK = { at: [0, 0, 8], to: [0, 0, 0] };
const DEG = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { clamp, lerp, smoothstep } = THREE.MathUtils;

// where the camera stands: round the shoulder, tipped, what it looks at, and how much it takes in
const VIEWS = {
  front: { yaw: 0.72, pitch: 0.1, x: 0, y: -0.024, z: -0.022, h: 0.216, w: 0.19 },
  back: { yaw: 2.92, pitch: 0.16, x: 0, y: -0.026, z: -0.034, h: 0.216, w: 0.195 },
  inside: { yaw: 0.6, pitch: 0.12, x: 0, y: -0.012, z: 0.004, h: 0.17, w: 0.17 },
  gap: { yaw: 0.36, pitch: 0.03, x: 0, y: 0.014, z: -0.006, h: 0.112, w: 0.12 },
};
const ACTS = {
  pinch: { yaw: 0.44, pitch: 0.05, y: 0.012, z: 0.002, h: 0.132, w: 0.14 },
  tear: { yaw: 1.12, pitch: 0.5, y: 0.008, z: -0.014, h: 0.13, w: 0.135 },
  frozen: { yaw: 0.86, pitch: 0.06, y: -0.01, z: -0.008, h: 0.17, w: 0.16 },
  slip: { yaw: 0.62, pitch: 0.12, y: -0.006, z: -0.01, h: 0.18, w: 0.17 },
  joint: { yaw: 0.62, pitch: 0.24, y: 0.026, z: -0.026, h: 0.15, w: 0.16 },
  biceps: { yaw: 0.86, pitch: 0.08, y: -0.014, z: 0, h: 0.17, w: 0.15 },
  rim: { yaw: 1.02, pitch: 0.16, y: 0.002, z: -0.016, h: 0.13, w: 0.13 },
};

// one part of the blade: the roof, or the hook
const ZONES = { roof: [-0.012, 0.036, 0.004, 0.038], hook: [0.029, 0.0165, -0.032, 0.0235], whole: [0, 0, 0, 9] };
// what turns to glass so a part can be seen; `zone` is the part of the blade that does
const CUFF = { supra: 1, infra: 1, minor: 1, sub: 1 };
const all = (k, v) => Object.fromEntries(Object.keys(k).map((id) => [id, v]));
const REST = { deltoid: 0.96, sleeve: 0.97, bursa: 0.25 };
const GLASS = {
  ball: { ...all(CUFF, 0.93), long: 0.8, bursa: 0.95 },
  socket: { ...all(CUFF, 0.95), arm: 0.95, capArm: 0.95, long: 0.85, bursa: 0.97 },
  rim: { ...all(CUFF, 0.95), arm: 0.95, capArm: 0.95, bursa: 0.97 },
  sleeve: { ...all(CUFF, 0.93), sleeve: 0, bursa: 0.95, long: 0.8 },
  bursa: { bursa: 0, blade: 0.8, hang: 0.7, zone: "roof" },
  supra: { blade: 0.5, collar: 0.45, bursa: 0.95, hang: 0.4, zone: "roof" },
  biceps: { bursa: 0.9 },
  deltoid: { deltoid: 0 },
  infra: { bursa: 0.9 },
  minor: { bursa: 0.9 },
};
const INSIDE = { ...all(CUFF, 2), deltoid: 2, sleeve: 0.86, bursa: 0.1, short: 2, belly: 0 };
const IN_GLASS = { sleeve: { sleeve: 0.3 } };
const ACT_GLASS = {
  tear: { blade: 1.55, collar: 1.5, bursa: 2, hang: 1.5, cap: 1.5, deltoid: 1.6, sleeve: 2, zone: "roof" },
  frozen: { ...all(CUFF, 1.5), sleeve: 0, bursa: 2, long: 1.4, deltoid: 1.3 },
  slip: { ...all(CUFF, 1.6), bursa: 2, long: 1.3, short: 1.5, sleeve: 1.4, deltoid: 1.5 },
  joint: { bursa: 2, sleeve: 2 },
  biceps: { bursa: 2, sub: 1.4, supra: 0.5, sleeve: 2, deltoid: 1.5 },
  rim: { ...all(CUFF, 2), arm: 0.96, capArm: 1.2, bursa: 2, deltoid: 2, sleeve: 2, short: 1.4 },
};
const GAP = { collar: 0.7, bursa: 0.1, hang: 0.9, short: 1.4, belly: 1.5, sub: 1.6, deltoid: 1.7, sleeve: 2, long: 1.2 };
ACT_GLASS.pinch = { ...GAP, bursa: 0 };
const LIT = {
  collar: ["collar"], joint: ["cap"], roof: ["blade"], hook: ["blade"], blade: ["blade"], ball: ["capArm"], socket: ["capDish"], rim: ["labrum"],
  sleeve: ["sleeve"], bursa: ["bursa"], supra: ["supra"], infra: ["infra"], minor: ["minor"], sub: ["sub"], biceps: ["long", "belly"], deltoid: ["deltoid"],
};
const HURT = { pinch: ["bursa", "supra"], tear: ["supra"], frozen: ["sleeve"], slip: ["labrum"], joint: ["cap", "trap"], biceps: ["long"], rim: ["labrum"] };

/* ─── where everything holds on ───────────────────────────────────────── */
const JOINT = V(0.009, 0.0415, -0.011); // where the collarbone meets the roof
const line = (...points) => {
  const p = points.map((x) => V(...x));
  return (s, out) => {
    const x = clamp(s, 0, 1) * (p.length - 1);
    const i = Math.min(p.length - 2, Math.floor(x));
    return out.copy(p[i]).lerp(p[i + 1], x - i);
  };
};
const MUSCLES = {
  supra: {
    make: { belly: 0.0088, flat: 0.0023, tendon: 0.72, out: -1, seed: 11 },
    from: line([0.0035, 0.0185, -0.101], [-0.0135, 0.0035, -0.101]),
    by: line([0.0085, 0.031, -0.036], [-0.0135, 0.0285, -0.036]),
    to: line([0.0105, 0.0192, 0.0178], [-0.0115, 0.0182, 0.0192]),
  },
  infra: {
    make: { belly: 0.0072, flat: 0.0018, tendon: 0.76, out: -1, seed: 23 },
    from: line([-0.0145, -0.0135, -0.11], [-0.0145, -0.045, -0.1125], [-0.0135, -0.088, -0.1045]),
    by: line([-0.026, 0.008, -0.036], [-0.027, -0.004, -0.038], [-0.0255, -0.017, -0.042]),
    to: line([-0.0138, 0.0162, 0.0198], [-0.0185, -0.0015, 0.0185]),
  },
  minor: {
    make: { belly: 0.0056, flat: 0.0017, tendon: 0.8, out: -1, seed: 31 },
    from: line([-0.0105, -0.056, -0.059], [-0.0115, -0.086, -0.0755]),
    by: line([-0.0225, -0.0215, -0.03], [-0.0205, -0.0345, -0.033]),
    to: line([-0.0185, -0.0045, 0.0182], [-0.0165, -0.0155, 0.0165]),
  },
  sub: {
    make: { belly: 0.0078, flat: 0.002, tendon: 0.78, out: 1, seed: 47 },
    from: line([0.0065, 0.0095, -0.105], [0.0015, -0.045, -0.109], [0, -0.108, -0.0965]),
    by: line([0.024, 0.0095, -0.033], [0.026, -0.008, -0.035], [0.0225, -0.029, -0.041]),
    to: line([0.0248, 0.0065, 0.0045], [0.0228, -0.0145, 0.0052]),
  },
};
// the shoulder muscle starts along the collarbone, the roof and the ridge of the blade
const CAPE = [["collar", 0.05, 0.0085, -0.043], ["collar", 0.026, 0.0085, -0.03], ["blade", 0.0215, 0.039, 0.0045], ["blade", 0.007, 0.0385, 0.0205], ["blade", -0.0125, 0.036, 0.0265], ["blade", -0.0335, 0.0315, 0.0125], ["blade", -0.0435, 0.026, -0.0125], ["blade", -0.0405, 0.0195, -0.042], ["blade", -0.0355, 0.012, -0.0645]];
const CAPE_BY = line([0.05, -0.012, -0.012], [0.044, -0.006, 0.018], [0.026, 0.0, 0.04], [0, 0.002, 0.05], [-0.026, 0, 0.042], [-0.044, -0.006, 0.02], [-0.046, -0.014, -0.012]);
const CAPE_TO = line([0.0105, -0.093, 0.0185], [0.002, -0.1, 0.0235], [-0.0085, -0.096, 0.019]);
// the rim of the dish, and the neck of the ball that the sleeve runs to
const RIM = (a, out) => out.set(0.0148 * Math.cos(a) * (1 - 0.23 * Math.max(0, Math.sin(a))), -0.0008 + 0.0206 * Math.sin(a), -0.0236);
const NECK = (a, out) => {
  const [c, s] = [Math.cos(a) * 0.0246, Math.sin(a) * 0.0246];
  return out.set(c, 0.835 * s - 0.0024 - 0.004 * Math.max(0, -Math.sin(a)), 0.55 * s + 0.0044);
};
const HOOK = V(0.0405, 0.009, -0.0215);

/** Where each name points, in whose frame, and which muscle it rides on. */
const TAGS = {
  collar: ["collar", V(0.05, 0.0085, -0.0465)], joint: ["collar", V(-0.0005, 0.0075, -0.002)], roof: ["blade", V(-0.012, 0.041, 0.015)], hook: ["blade", V(0.0385, 0.0155, -0.0245)],
  blade: ["blade", V(-0.006, -0.108, -0.09)], ball: ["arm", V(0.0165, 0.006, 0.017)], socket: ["blade", V(0.003, -0.004, -0.0255)], rim: ["blade", V(0.0115, -0.0095, -0.022)], sleeve: ["blade", V(0.0165, -0.022, -0.006)],
  bursa: ["blade", V(0.0135, 0.0265, 0.0165)], biceps: ["arm", V(0.0205, -0.03, 0.0165)], supra: ["supra", 0.42, 0.45], infra: ["infra", 0.42, 0.5], tendon: ["supra", 0.86, 0.12], minor: ["minor", 0.42, 0.6], sub: ["sub", 0.42, 0.45], deltoid: ["deltoid", 0.55, 0.45],
};
const VIEW_TAGS = { gap: { ball: ["blade", V(0.0195, -0.003, -0.0125)] }, inside: { ball: ["arm", V(0.0165, 0.0085, -0.0155)] } };
VIEW_TAGS.back = { blade: ["blade", V(-0.0125, -0.096, -0.088)], deltoid: ["deltoid", 0.55, 0.62], roof: ["blade", V(-0.0385, 0.0325, 0.004)], collar: ["collar", V(0.04, 0.0115, -0.042)] };

/* ─── how much room there is ──────────────────────────────────────────── */
const egg = (p, c, r) => {
  const [x, y, z] = [p.x - c[0], p.y - c[1], p.z - c[2]];
  const a = Math.hypot(x / r[0], y / r[1], z / r[2]);
  return (a * (a - 1)) / Math.max(1e-6, Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2));
};
const bump = (p) => Math.min(p.length() - 0.0236, egg(p, [-0.003, -0.001, 0.0175], [0.0165, 0.0185, 0.0108]), egg(p, [-0.003, 0.0082, 0.0181], [0.0138, 0.0104, 0.011])); // the arm bone up here
const RISE = (up) => 0.0017 * Math.exp(-(((up - 88) / 34) ** 2)); // the ball rides up a little on the way, in everyone
const UNDER = [];
for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) UNDER.push(V(lerp(-0.016, 0.015, i / 5), 0.0332 + 0.0008 * (i / 5), lerp(-0.004, 0.0205, j / 3)));

function Shoulder({ state, made }) {
  const { camera, size } = useThree();
  const drag = useTurn(1.4);
  const glow = useMemo(() => new THREE.Color(state.colors.glow), [state.colors.glow]);
  const kit = useMemo(() => {
    const [map, bumps] = [strands(true), strands(false)];
    const far = [0.134 * SIZE, 0.16 * SIZE];
    const mid = V();
    const hurt = new THREE.Color("#FF2A1C");
    const glows = { emissive: glow, emissiveIntensity: 0 };
    const bone = (zones) => ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.45, ...glows }), { far, mid, zones });
    const shiny = () => ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, color: "#CFE3F2", roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.1, ...glows }), { far, mid });
    const band = (color) => ghostly(new THREE.MeshPhysicalMaterial({ map, bumpMap: bumps, bumpScale: 1.6, color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.3, ...glows, side: THREE.DoubleSide }), { far, mid });
    const flesh = () => ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, bumpMap: bumps, bumpScale: 2.2, roughness: 0.4, clearcoat: 0.55, clearcoatRoughness: 0.32, ...glows, side: THREE.DoubleSide }), { far, mid });
    const sheets = Object.fromEntries(Object.entries(MUSCLES).map(([id, m]) => [id, new Sheet(m.make)]));
    sheets.deltoid = new Sheet({ belly: 0.0082, flat: 0.0016, tendon: 0.86, out: -1, seed: 59 });
    const sleeve = new Sleeve();
    const [X, Z, Y] = [V(1, 0, 0), V(0, 0, 1), V(0, 1, 0)];
    const bands = { long: new Band(0.0031, 0.0022, X, 0.5), short: new Band(0.0042, 0.0026, Z, 0.7), hang: new Band(0.0072, 0.0014, V(0.4, 0.2, 0.9)), cone: new Band(0.0052, 0.002, X), trap: new Band(0.0056, 0.0021, V(0.5, 0, 0.85)), cap: new Band(0.0078, 0.0013, V(1, 0, 0.25)), top: new Band(0.0046, 0.0016, Y) };
    const mats = {
      blade: bone(true), collar: bone(), arm: bone(), capArm: shiny(), capDish: shiny(),
      labrum: ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, color: "#F7DDC4", roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2, ...glows }), { far, mid }),
      bursa: ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, color: "#6FC3E8", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, ...glows, opacity: 0.86 }), { far, mid, rim: "#8FDBFF" }),
      sleeve: ghostly(new THREE.MeshPhysicalMaterial({ map, bumpMap: bumps, bumpScale: 1.4, color: "#F1E2D3", roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25, ...glows, side: THREE.DoubleSide }), { far, mid }),
      long: band("#FFF3E2"), short: band("#FFF3E2"), hang: band("#F2DFC4"), cone: band("#FFE9CF"), trap: band("#FFE9CF"), cap: band("#FFF1DE"), top: band("#F2DFC4"),
      belly: ghostly(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, ...glows }), { far, mid }),
    };
    for (const id in sheets) mats[id] = flesh();
    return { map, bumps, mid, sheets, sleeve, bands, mats, hurt, belly: fibreGeometry(), spot: spot() };
  }, [glow]);
  useEffect(
    () => () => {
      [kit.map, kit.bumps, kit.belly, kit.sleeve.geo, kit.spot.material.map, kit.spot.material, ...Object.values(kit.mats), ...Object.values(kit.bands).map((b) => b.geo), ...Object.values(kit.sheets).map((b) => b.geo)].forEach((x) => x.dispose());
    },
    [kit],
  );
  const refs = useRef({});
  const [blade, collar, arm, bellies] = [useRef(), useRef(), useRef(), useRef([])];
  const now = useRef({ up: null, key: "", view: null, lit: {}, sore: {}, swell: 1, tired: 0, stuck: 0, tear: 0, act: 0, room: -1 });
  const q = useMemo(() => ({ p: V(), r: V(), d: V(), along: V(1, 0, 0), zero: { at: V(), r: 0.0256 }, wide: { at: V(), r: 0.0415 }, back: new THREE.Matrix4(), col: [new THREE.Color(), new THREE.Color()] }), []);

  /** Puts every bone and every soft part where it belongs with the arm this far up. */
  const pose = (up, { swell, tired, stuck, tear, slip, lifted, peel, tight, apart, limit }) => {
    const total = Math.min(up, limit) * DEG;
    const tip = Math.max(0, up - 25) * 0.4 * DEG * (1 - 0.35 * stuck); // the blade tips up with the arm
    const own = Math.max(0, total - tip);
    blade.current.rotation.x = -tip;
    blade.current.position.y = -0.0024 * stuck * smoothstep(up, 15, 80); // a roof that stays low
    blade.current.updateMatrix();
    const B = blade.current.matrix;
    const a = arm.current;
    a.rotation.set(-(own + tip), -Math.min(38, up * 0.42) * DEG * (1 - 0.3 * tight), 0, "XYZ");
    q.p.set(slip * 0.021, RISE(up) + 0.0021 * tired * smoothstep(up, 5, 70) - slip * 0.0165, apart * 0.044 - slip * 0.004).applyQuaternion(blade.current.quaternion);
    a.position.copy(q.p);
    a.updateMatrix();
    const A = a.matrix;
    const c = collar.current;
    c.position.copy(JOINT).applyMatrix4(B);
    c.position.y += lifted * 0.0125;
    c.position.x -= lifted * 0.001;
    c.rotation.set(-tip * 0.3, 0, lifted * 0.05);
    c.updateMatrix();
    const C = c.matrix;
    const of = (M, x, y, z) => V(x, y, z).applyMatrix4(M);
    const { sheets, bands, sleeve } = kit;
    q.zero.at.copy(a.position);
    q.wide.at.copy(a.position);
    sheets.supra.swell = swell;
    sheets.supra.tear = tear;
    for (const id in MUSCLES) {
      const m = MUSCLES[id];
      sheets[id].move((s, v) => m.from(s, v).applyMatrix4(B), (s, v) => m.by(s, v).applyMatrix4(B), (s, v) => m.to(s, v).applyMatrix4(A), q.zero);
    }
    const cape = CAPE.map(([f, x, y, z]) => of(f === "blade" ? B : C, x, y, z));
    const start = line(...cape.map((v) => v.toArray()));
    sheets.deltoid.move(start, (s, v) => {
      CAPE_BY(s, v).applyMatrix4(A);
      return v.lerp(CAPE_BY(s, q.r).applyMatrix4(B), 0.45);
    }, (s, v) => CAPE_TO(s, v).applyMatrix4(A), q.wide);
    sleeve.move((f, v) => RIM(f, v).applyMatrix4(B), (f, v) => NECK(f, v).applyMatrix4(A), a.position, 0.0252, tight);
    // the biceps' long tendon starts on the rim, runs over the ball and down its groove
    const [root, enter] = [of(B, 0.0012, 0.0205 + peel * 0.004, -0.0225), of(A, 0.0178, 0.0208, 0.0172)];
    const over = [0.34, 0.68].map((k) => {
      const [u, w] = [root.clone().sub(a.position), enter.clone().sub(a.position)];
      const l = lerp(u.length(), w.length(), k);
      return u.normalize().lerp(w.normalize(), k).normalize().multiplyScalar(Math.max(0.0272, l)).add(a.position);
    });
    bands.long.move([root, ...over, enter, of(A, 0.0212, 0.002, 0.0166), of(A, 0.0198, -0.022, 0.0166), of(A, 0.0172, -0.052, 0.0162), of(A, 0.0166, -0.084, 0.0137), of(A, 0.0138, -0.112, 0.0134)]);
    const tipOf = HOOK.clone().applyMatrix4(B);
    const meet = of(A, 0.0186, -0.12, 0.002);
    bands.short.move([tipOf, tipOf.clone().lerp(meet, 0.36).add(q.r.set(0.004, 0, 0)), of(A, 0.0226, -0.088, 0.0024), meet]);
    bands.hang.move([of(B, 0.0375, 0.0148, -0.0225), of(B, 0.0305, 0.0262, -0.009), of(B, 0.0178, 0.0362, 0.0045)]);
    bands.cone.move([of(B, 0.006, 0.0245, -0.0425), of(B, 0.006, 0.0245, -0.0425).lerp(of(C, 0.026, 0.001, -0.034), 0.5), of(C, 0.026, 0.001, -0.034)]);
    bands.trap.move([of(B, 0.0215, 0.0265, -0.036), of(B, 0.0215, 0.0265, -0.036).lerp(of(C, 0.0145, -0.001, -0.0225), 0.5), of(C, 0.0145, -0.001, -0.0225)]);
    bands.cap.move([of(C, 0.0062, 0.0068, -0.0135), of(C, 0.003, 0.0076, -0.0055), of(B, 0.0078, 0.0462, -0.0085), of(B, 0.002, 0.0438, 0.0005)]);
    bands.top.move([of(B, 0.022, 0.0215, -0.0375), of(B, 0.006, 0.021, -0.0555), of(B, 0.0015, 0.0195, -0.0745)]);
    // two bellies of the biceps
    [[of(A, 0.0178, -0.07, 0.0145), of(A, 0.021, -0.225, 0.012), 0.0118, 0.0105], [of(A, 0.0238, -0.085, 0.003), of(A, 0.021, -0.225, 0), 0.0112, 0.0098]].forEach(([from, to, w, d], i) => {
      const b = bellies.current[i];
      q.d.subVectors(to, from);
      const long = q.d.length();
      b.position.copy(from).addScaledVector(q.d, 0.5);
      b.quaternion.setFromUnitVectors(q.along, q.d.normalize());
      b.scale.set(long, d, w);
    });
    refs.current.labrum.position.set(0.0012 * peel, 0.0042 * peel, 0.0016 * peel);
    refs.current.labrum.rotation.x = 0.13 * peel;
    const high = clamp(up / 150, 0, 1);
    kit.mid.set(0, lerp(-0.02, -0.005, high), lerp(-0.03, 0.01, high) + apart * 0.03).multiplyScalar(SIZE);
    // the room left under the roof
    q.back.copy(A).invert().multiply(B);
    let left = 1;
    for (const p of UNDER) left = Math.min(left, bump(q.p.copy(p).applyMatrix4(q.back)));
    return left - 0.0038 * (swell - 1);
  };

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const time = st.clock.elapsedTime;
    const N = now.current;
    const act = state.issue ?? null;
    if (act !== N.was) [N.was, N.since] = [act, time];
    const at = time - (N.since ?? 0);
    const wave = 0.5 - 0.5 * Math.cos(at * 1.15);
    // each problem has a way of moving of its own
    const up = { pinch: 28 + 92 * wave, tear: 12 + 34 * wave, frozen: 8 + 74 * wave, slip: 62 + 14 * wave, joint: 8 + 10 * wave, biceps: 14 + 40 * wave, rim: 70 + 20 * wave }[act] ?? state.lift + Math.sin(time * 1.1) * 0.7;
    N.up = N.up === null ? up : ease(N.up, up, dt, 6.5);
    const why = state.why ?? {};
    const to = (id, v, speed = 3.4) => (N[id] = ease(N[id] ?? 0, v, dt, speed));
    const out = act === "slip" ? smoothstep((at % 5.2) / 5.2, 0.24, 0.36) * (1 - smoothstep((at % 5.2) / 5.2, 0.78, 0.94)) : 0;
    const how = {
      swell: 1 + to("swollen", why.swollen || act === "pinch" ? 1 : 0) * 0.75,
      tired: to("tired", why.tired ? 1 : 0),
      stuck: to("stuck", why.stuck ? 1 : 0),
      tear: to("tear", act === "tear" ? 0.1 + 0.15 * wave : 0, 5),
      slip: to("slip", out, 12),
      lifted: to("lifted", act === "joint" ? 0.35 + 0.65 * wave : 0, 5),
      peel: to("peel", act === "rim" ? 0.25 + 0.75 * wave : 0, 5),
      apart: to("apart", !act && state.view === "inside" ? 1 : 0, 3.6),
      tight: to("tight", act === "frozen" ? 1 : 0),
      limit: act === "frozen" ? 44 : 200,
    };
    const key = [N.up.toFixed(2), ...Object.values(how).map((v) => v.toFixed(3))].join();
    if (key !== N.key) {
      N.key = key;
      N.left = pose(N.up, how);
      const room = clamp((N.left + 0.0002) / 0.0085, 0, 1);
      if (state.room && Math.abs(room - N.room) > 0.004) state.room((N.room = room));
    }
    // what's lit, what hurts, and what's glass
    const k = 1 - Math.exp(-6 * dt);
    const pulse = 0.62 + 0.38 * Math.sin(time * 2.6);
    const glass = { ...REST, ...(act ? ACT_GLASS[act] : state.view === "gap" ? GAP : state.view === "inside" ? { ...INSIDE, ...IN_GLASS[state.part] } : GLASS[state.part]) };
    kit.mats.blade.userData.lit.set(...(ZONES[state.part] ?? ZONES.whole));
    if (glass.zone) kit.mats.blade.userData.clear.set(...ZONES[glass.zone]);
    const lit = state.view === "gap" ? ["supra"] : act ? [] : (LIT[state.part] ?? []);
    const tight = state.view === "gap" ? clamp(1 - N.room * 2.1, 0, 1) : 0;
    const sore = act ? HURT[act] : tight > 0.02 ? ["supra", "bursa"] : [];
    for (const id in refs.current) haunt(refs.current[id], glass[id] ?? 0, k, ["bursa", "sleeve", "deltoid"].includes(id) ? 3 : 0);
    bellies.current.forEach((b) => haunt(b, glass.belly ?? 0, 1));
    for (const id in kit.mats) {
      const m = kit.mats[id];
      const on = (N.lit[id] = ease(N.lit[id] ?? 0, lit.includes(id) ? 1 : 0, dt, 6));
      const bad = (N.sore[id] = ease(N.sore[id] ?? 0, sore.includes(id) ? (act ? 1 : tight) : 0, dt, 6));
      m.emissive.copy(kit.hurt).multiplyScalar(bad * (0.34 + 0.34 * pulse));
      m.emissive.add(q.col[0].copy(glow).multiplyScalar(on * (["blade", "collar"].includes(id) ? 0.09 + 0.15 * pulse : 0.16 + 0.26 * pulse)));
      m.emissiveIntensity = 1;
    }
    // the camera
    const v = act ? { x: 0, ...ACTS[act] } : VIEWS[state.view];
    const n = (N.view ??= { ...v });
    for (const id in v) n[id] = ease(n[id], v[id], dt, 3);
    const yaw = n.yaw - drag.current * (state.view === "back" ? 1 : 1) + st.pointer.x * 0.1 + Math.sin(time * 0.35) * 0.04;
    const half = Math.tan((FOV * Math.PI) / 360);
    const clear = state.clear !== "atlas" ? [1, 1] : size.width < 620 ? [0.96, 0.66] : [0.64, 0.94]; // the part of the box that's free of names
    const far = Math.max(n.h / clear[1], n.w / clear[0] / (size.width / size.height)) / (2 * half) * SIZE;
    q.p.set(n.x, n.y, n.z).multiplyScalar(SIZE);
    camera.position.set(q.p.x + Math.cos(yaw) * Math.cos(n.pitch) * far, q.p.y + Math.sin(n.pitch) * far, q.p.z + Math.sin(yaw) * Math.cos(n.pitch) * far);
    camera.lookAt(q.p);
    camera.updateMatrixWorld();
    // the names, and the sore spot
    const place = (id) => {
      const [on, a, b] = VIEW_TAGS[state.view]?.[id] ?? TAGS[id];
      if (kit.sheets[on]) return kit.sheets[on].on(a, b, q.p);
      return q.p.copy(a).applyMatrix4({ blade, collar, arm }[on].current.matrix);
    };
    const where = act ? { pinch: "bursa", tear: "supra", frozen: "sleeve", slip: "rim", joint: "joint", biceps: "biceps", rim: "rim" }[act] : tight > 0.02 ? "bursa" : null;
    if (where) kit.spot.position.copy(act === "tear" ? kit.sheets.supra.on(0.97, 0.5, q.p) : act === "rim" ? q.p.set(0, 0.0205, -0.021).applyMatrix4(blade.current.matrix) : place(where));
    if (state.mark)
      for (const id of state.names) {
        const p = (id === "spot" ? q.p.copy(kit.spot.position) : place(id)).multiplyScalar(SIZE).project(camera);
        state.mark(id, (p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height);
      }
    const s = to("spot", where ? (act ? (act === "pinch" ? smoothstep(N.up, 50, 80) : 1) : tight) : 0, 7);
    kit.spot.material.opacity = s * (0.5 + 0.3 * pulse) * (act === "tear" ? 0.55 : 1);
    kit.spot.scale.setScalar(0.03 + 0.016 * pulse);
  });
  const Part = (id, geo) => <mesh key={id} ref={(el) => el && (refs.current[id] = el)} geometry={geo} material={kit.mats[id]} frustumCulled={false} />;
  return (
    <group scale={SIZE}>
      {Object.entries(kit.bands).map(([id, b]) => Part(id, b.geo))}
      {Object.entries(kit.sheets).map(([id, b]) => Part(id, b.geo))}
      {Part("sleeve", kit.sleeve.geo)}
      <group ref={blade}>{["blade", "capDish", "labrum", "bursa"].map((id) => Part(id, made[id]))}</group>
      <group ref={collar}>{Part("collar", made.collar)}</group>
      <group ref={arm}>{["arm", "capArm"].map((id) => Part(id, made[id]))}</group>
      {[0, 1].map((i) => (
        <mesh key={i} ref={(el) => el && (bellies.current[i] = el)} geometry={kit.belly} material={kit.mats.belly} frustumCulled={false} />
      ))}
      <primitive object={kit.spot} />
    </group>
  );
}

/** A soft red glow that shows through whatever is in front of it: where it hurts. */
function spot() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const f = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  [[0, "rgba(255,236,210,1)"], [0.16, "rgba(255,120,80,.95)"], [0.42, "rgba(255,50,30,.5)"], [1, "rgba(255,30,20,0)"]].forEach(([k, v]) => f.addColorStop(k, v));
  g.fillStyle = f;
  g.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  s.renderOrder = 60;
  return s;
}

export default function ShoulderScene({ state, onFallback, ...rest }) {
  const made = useCast(model, onFallback);
  if (!made) return null;
  return (
    <Shell {...rest} onFallback={onFallback} look={LOOK} fov={FOV} env={0.5}>
      <directionalLight position={[5, 6, 5]} intensity={2.3} color="#FFF6EA" />
      <directionalLight position={[-5, 5, 2]} intensity={1.9} color="#FFF3E4" />
      <directionalLight position={[-2, 2, -6]} intensity={2.2} color={state.colors.rim} />
      <directionalLight position={[2, -4, 3]} intensity={0.5} color="#FFD9B0" />
      <Shoulder state={state} made={made} />
    </Shell>
  );
}
