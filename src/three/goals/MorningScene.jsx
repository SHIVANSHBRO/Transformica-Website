// "Plan the morning around your tablet" on /thyroid: a kitchen counter as the
// sun comes up. The tablet goes first, with water. Chai, calcium and soya wait
// under glass covers; a ring round each one fills with the hours, and the
// cover lifts when its time has come. The clock, the sky and the shadows keep
// the same time.
//   state.at: when the tablet is taken, in hours (6.5 is half past six)
//   state.look: "pill" | "chai" | "mineral" | "soya" to stop there, or null to let the morning run
//   state.marks: functions given where each label belongs, whether it's time yet, and the clock
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeShadowTexture, paintTexture } from "../ThaliScene.jsx";
import { makeGlowTexture } from "../materials.js";
import { Dish, KitchenFor, SteelPlate } from "./food.jsx";
import { RING_F, shrub } from "./MoveScene.jsx";
import { Shell, ease, seeded, useModels, useTurn } from "./shell.jsx";
import { tablet } from "./SignalScene.jsx";

const FOV = 25;
const LOOK = { at: [0, 4, 11], to: [0, 1.2, 0] };
const IDS = ["pill", "chai", "mineral", "soya"];
/** Hours after the tablet. */
const WAIT = { pill: 0, chai: 1, mineral: 4, soya: 4 };
const smooth = THREE.MathUtils.smoothstep;
const box = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// one long counter on computers, a square one on phones
const WIDE = { w: 9.1, h: 3.35, d: 2.6, at: { pill: [-3.2, 0.3], chai: [-1.06, 0.3], mineral: [1.12, 0.3], soya: [3.22, 0.3] }, clock: [-2.95, 2.2, 0.62], win: [0.75, 2.12, 2.7, 1.62], pitch: 0.3, mid: 1.18, span: [9.5, 4.9] };
const TALL = { w: 4.75, h: 2.7, d: 4.75, at: { pill: [-1.14, -0.98], chai: [1.14, -0.98], mineral: [-1.14, 1.32], soya: [1.14, 1.32] }, clock: [-1.52, 1.86, 0.5], win: [0.68, 1.82, 2.36, 1.24], pitch: 0.58, mid: 0.62, span: [5.0, 5.3] };

/* ─── pictures ─────────────────────────────────────────────────────────── */
function terrazzo() {
  return paintTexture(1024, (g, s) => {
    const r = seeded(13);
    g.fillStyle = "#F7F5FC";
    g.fillRect(0, 0, s, s);
    const chips = ["#B7ACF2", "#8E7CF6", "#A7E6CF", "#F5C9A6", "#D9D4F0", "#C9C6DA", "#6D5BE0"];
    for (let i = 0; i < 620; i++) {
      const [x, y, k] = [r() * s, r() * s, 3 + r() * r() * 16];
      g.fillStyle = chips[Math.floor(r() * chips.length)];
      g.globalAlpha = 0.45 + r() * 0.5;
      g.beginPath();
      const n = 5 + Math.floor(r() * 3);
      for (let j = 0; j < n; j++) {
        const a = (j / n) * 6.28 + r() * 0.5;
        const d = k * (0.6 + r() * 0.5);
        g.lineTo(x + Math.cos(a) * d * 0.62, y + Math.sin(a) * d);
      }
      g.fill();
    }
    g.globalAlpha = 1;
  });
}
function clockFace() {
  return paintTexture(512, (g, s) => {
    const c = s / 2;
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, s, s);
    g.strokeStyle = g.fillStyle = "#1E1850";
    g.lineCap = "round";
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2;
      const big = k % 5 === 0;
      g.lineWidth = big ? 9 : 3.5;
      g.globalAlpha = big ? 1 : 0.5;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * 232, c + Math.sin(a) * 232);
      g.lineTo(c + Math.cos(a) * (big ? 212 : 222), c + Math.sin(a) * (big ? 212 : 222));
      g.stroke();
    }
    g.globalAlpha = 1;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "600 58px Sora, sans-serif";
    for (let k = 1; k <= 12; k++) {
      const a = (k / 12) * Math.PI * 2 - Math.PI / 2;
      g.fillText(String(k), c + Math.cos(a) * 172, c + Math.sin(a) * 172 + 3);
    }
  });
}
/** The band round a bottle, with its name on the side that faces us. */
function bottleLabel(word, color, ink) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#FFFFFF";
  g.fillRect(0, 0, 1024, 256);
  g.fillStyle = color;
  g.fillRect(0, 0, 1024, 46);
  g.fillRect(0, 222, 1024, 34);
  g.fillStyle = ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "700 70px Sora, sans-serif";
  for (const x of [256, 768]) g.fillText(word, x, 134);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The sky in the window, from before dawn to midday. */
const skyMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { uHour: { value: 6.5 }, uTime: { value: 0 }, uWide: { value: 1.7 } },
    vertexShader: "varying vec2 vT; void main(){ vT = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 vT; uniform float uHour, uTime, uWide;
      float puff(vec2 p, vec2 at, float r){ vec2 d = (p - at) / vec2(r * 1.7, r); return exp(-dot(d, d) * 1.6); }
      float cloud(vec2 p, vec2 at, float r){ return puff(p, at, r) + puff(p, at + vec2(r * 1.3, r * 0.3), r * 0.8) + puff(p, at + vec2(-r * 1.2, -r * 0.1), r * 0.7); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
      void main(){
        float day = smoothstep(5.4, 8.4, uHour);
        float dawn = exp(-pow((uHour - 6.5) / 1.15, 2.0));
        vec2 p = vec2(vT.x * uWide, vT.y);
        vec3 top = mix(vec3(0.05, 0.05, 0.22), vec3(0.16, 0.45, 0.92), day);
        vec3 low = mix(vec3(0.24, 0.13, 0.42), vec3(0.72, 0.89, 1.0), day);
        low = mix(low, vec3(1.0, 0.58, 0.32), dawn * 0.88);
        top = mix(top, vec3(0.52, 0.33, 0.62), dawn * 0.45);
        vec3 c = mix(low, top, smoothstep(0.12, 0.95, vT.y));
        // stars go out as it gets light
        vec2 cell = floor(p * 26.0);
        c += step(0.965, hash(cell)) * smoothstep(0.35, 0.05, length(fract(p * 26.0) - 0.5)) * (1.0 - smoothstep(5.2, 6.4, uHour)) * 0.8;
        float s = (uHour - 5.5) / 8.5;
        vec2 sun = vec2(uWide * (0.14 + 0.66 * s), 0.1 + 0.86 * sin(clamp(s, 0.0, 1.0) * 1.5));
        float d = distance(p, sun);
        vec3 gold = mix(vec3(1.0, 0.56, 0.22), vec3(1.0, 0.95, 0.72), smoothstep(6.0, 9.0, uHour));
        c += gold * exp(-d * 5.0) * 0.6;
        c = mix(c, mix(gold, vec3(1.0), 0.45), smoothstep(0.088, 0.078, d));
        float cl = cloud(p, vec2(mod(0.3 + uTime * 0.012, uWide + 0.8) - 0.4, 0.74), 0.085) + cloud(p, vec2(mod(1.2 + uTime * 0.008, uWide + 0.8) - 0.4, 0.58), 0.062);
        c = mix(c, mix(vec3(0.55, 0.42, 0.62), vec3(1.0), day) + gold * dawn * 0.25, clamp(cl, 0.0, 1.0) * 0.82);
        // hills, then trees
        float hill = 0.2 + 0.045 * sin(p.x * 3.4 + 1.0) + 0.02 * sin(p.x * 8.0);
        c = mix(mix(vec3(0.16, 0.12, 0.34), vec3(0.42, 0.62, 0.74), day) + gold * dawn * 0.18, c, smoothstep(hill - 0.006, hill + 0.006, vT.y));
        float tree = 0.1 + 0.04 * abs(sin(p.x * 7.0)) + 0.022 * abs(sin(p.x * 19.0 + 1.0)) + 0.01 * abs(sin(p.x * 43.0));
        c = mix(mix(vec3(0.07, 0.08, 0.2), vec3(0.16, 0.48, 0.36), day), c, smoothstep(tree - 0.008, tree + 0.008, vT.y));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });

/** Glass covers on a light page. */
const coverMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uShow: { value: 1 } },
    vertexShader: "varying vec3 vN; varying vec3 vE; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vE = -m.xyz; gl_Position = projectionMatrix * m; }",
    fragmentShader: `varying vec3 vN; varying vec3 vE; uniform float uShow;
      void main(){
        vec3 n = normalize(vN); vec3 e = normalize(vE);
        float f = pow(1.0 - abs(dot(n, e)), 2.0);
        float shine = smoothstep(0.962, 0.985, dot(n, normalize(vec3(-0.52, 0.5, 0.69)))) * 0.75 + smoothstep(0.988, 0.996, dot(n, normalize(vec3(0.55, 0.3, 0.78)))) * 0.5;
        vec3 c = mix(vec3(0.86, 0.88, 1.0), vec3(0.42, 0.38, 0.86), f);
        gl_FragColor = vec4(mix(c, vec3(1.0), min(1.0, shine)), clamp(0.13 + f * 0.7 + shine, 0.0, 0.95) * uShow);
        #include <colorspace_fragment>
      }`,
  });

/* ─── the scene ───────────────────────────────────────────────────────── */
const MODELS = {
  tile: () => box(0.36, 0.36, 0.05, 0.02), bezel: () => new THREE.TorusGeometry(1, 0.085, 18, 72), disc: () => new THREE.CircleGeometry(0.97, 64), hour: () => box(0.07, 0.6, 0.03, 0.015).translate(0, 0.22, 0), minute: () => box(0.045, 0.86, 0.03, 0.015).translate(0, 0.34, 0), pin: () => new THREE.CylinderGeometry(0.07, 0.07, 0.06, 24).rotateX(Math.PI / 2),
  ring: () => new THREE.RingGeometry(0.9, 0.97, 120, 1).rotateX(-Math.PI / 2), base: () => lathe([[0, 0], [0.86, 0], [0.89, 0.012], [0.89, 0.03], [0.86, 0.042], [0, 0.042]], 96), plane: () => new THREE.PlaneGeometry(1, 1),
  dome: () => lathe([[0.86, 0], [0.86, 0.5], [0.835, 0.66], [0.76, 0.84], [0.62, 0.99], [0.42, 1.09], [0.2, 1.135], [0.02, 1.14]], 96), lip: () => new THREE.TorusGeometry(0.862, 0.022, 12, 96).rotateX(Math.PI / 2), knob: () => new THREE.SphereGeometry(0.1, 28, 20),
  foil: () => box(1.0, 0.018, 0.46, 0.008), bump: () => new THREE.SphereGeometry(0.082, 20, 10, 0, 6.29, 0, 1.57), tab: () => lathe([[0, -0.028], [0.06, -0.028], [0.068, -0.012], [0.068, 0.012], [0.06, 0.028], [0, 0.028]], 28), big: () => tablet(), ball: () => new THREE.SphereGeometry(1, 12, 8),
  glass: () => lathe([[0, 0], [0.24, 0], [0.26, 0.03], [0.31, 0.94], [0.302, 0.955], [0.29, 0.94], [0.24, 0.08], [0, 0.07]], 56), water: () => lathe([[0, 0], [0.236, 0], [0.284, 0.8], [0, 0.8]], 56),
  cup: () => lathe([[0, 0], [0.19, 0], [0.205, 0.03], [0.225, 0.2], [0.235, 0.24], [0.225, 0.28], [0.262, 0.6], [0.254, 0.612], [0.243, 0.6], [0.208, 0.28], [0.19, 0.07], [0, 0.06]], 40), chai: () => lathe([[0, 0.065], [0.186, 0.075], [0.206, 0.27], [0.234, 0.5], [0, 0.5]], 40), foam: () => new THREE.CircleGeometry(0.232, 40).rotateX(-Math.PI / 2),
  jarA: () => lathe([[0, 0], [0.29, 0], [0.32, 0.03], [0.32, 0.6], [0.3, 0.68], [0.22, 0.74], [0.21, 0.76], [0, 0.76]], 64), capA: () => lathe([[0, 0], [0.235, 0], [0.24, 0.015], [0.24, 0.17], [0.225, 0.19], [0, 0.19]], 56), bandA: () => new THREE.CylinderGeometry(0.3225, 0.3225, 0.36, 64, 1, true),
  jarB: () => lathe([[0, 0], [0.235, 0], [0.26, 0.03], [0.26, 0.46], [0.24, 0.54], [0.17, 0.59], [0.165, 0.61], [0, 0.61]], 64), capB: () => lathe([[0, 0], [0.19, 0], [0.194, 0.012], [0.194, 0.14], [0.18, 0.16], [0, 0.16]], 56), bandB: () => new THREE.CylinderGeometry(0.2625, 0.2625, 0.28, 64, 1, true),
  caplet: () => new THREE.CapsuleGeometry(0.052, 0.1, 8, 20).rotateZ(Math.PI / 2),
  shelf: () => box(1.7, 0.07, 0.34, 0.02), bracket: () => box(0.05, 0.2, 0.22, 0.012), spice: () => lathe([[0, 0], [0.12, 0], [0.135, 0.015], [0.135, 0.25], [0.12, 0.29], [0.1, 0.3], [0, 0.3]], 40), fill: () => lathe([[0, 0.012], [0.124, 0.012], [0.124, 0.22], [0.05, 0.236], [0, 0.23]], 40), lid: () => lathe([[0, 0], [0.112, 0], [0.114, 0.01], [0.114, 0.07], [0.1, 0.082], [0, 0.082]], 40),
  pot: () => lathe([[0, 0], [0.15, 0], [0.2, 0.26], [0.225, 0.265], [0.225, 0.33], [0.205, 0.335], [0.19, 0.3], [0, 0.29]], 48), leaves: () => shrub(), stem: () => new THREE.CylinderGeometry(0.012, 0.018, 0.3, 10),
};

function Counter({ state, models: geo }) {
  const { camera, size } = useThree();
  const aspect = size.width / size.height;
  const L = aspect > 1.2 ? WIDE : TALL;
  const drag = useTurn(0.45);
  const refs = useRef({});
  const keep = (k) => (el) => (refs.current[k] = el);
  const S = useRef({ h: -0.35, hold: 0, lift: { chai: 0, mineral: 0, soya: 0 }, cam: null, shown: "" });

  const pics = useMemo(() => ({ top: terrazzo(), face: clockFace(), a: bottleLabel("Calcium", "#7C6BF2", "#2A2070"), b: bottleLabel("Iron", "#C8502E", "#6B2310"), shade: makeShadowTexture(), glow: makeGlowTexture() }), []);
  const mats = useMemo(() => {
    const enamel = (color, more) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2, ...more });
    const ring = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uFill: { value: 0 }, uOn: { value: new THREE.Color("#F2A02E") }, uOff: { value: new THREE.Color("#CFC9EE") }, uDim: { value: 0.8 } }, vertexShader: "varying vec3 vAt; void main(){ vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: RING_F });
    return {
      top: new THREE.MeshPhysicalMaterial({ map: pics.top, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 }), wall: new THREE.MeshStandardMaterial({ color: "#D9D2FF", roughness: 0.85 }), wood: new THREE.MeshPhysicalMaterial({ color: "#C58E5C", roughness: 0.5, clearcoat: 0.3 }), tile: enamel("#FFFFFF", { roughness: 0.2 }),
      frame: enamel("#FFFFFF"), sky: skyMaterial(), violet: enamel("#6A57E8"), face: new THREE.MeshBasicMaterial({ map: pics.face, toneMapped: false }), hand: enamel("#1E1850"), red: enamel("#F0452E"),
      base: enamel("#FFFFFF", { roughness: 0.45 }), shade: new THREE.MeshBasicMaterial({ map: pics.shade, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false }),
      foil: new THREE.MeshStandardMaterial({ color: "#E6E8F2", metalness: 0.9, roughness: 0.3 }), blister: new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.3, roughness: 0.05, clearcoat: 1, depthWrite: false }), tab: enamel("#FFFFFF", { roughness: 0.55, emissive: "#CFFFEA", emissiveIntensity: 0.1 }), star: enamel("#FFFFFF", { roughness: 0.5, emissive: "#19C98F", emissiveIntensity: 0.05 }), halo: new THREE.MeshBasicMaterial({ map: pics.glow, color: "#19C98F", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), spark: new THREE.MeshBasicMaterial({ color: "#19C98F", toneMapped: false }),
      clear: new THREE.MeshPhysicalMaterial({ color: "#EAF2FF", roughness: 0.04, transparent: true, opacity: 0.3, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), water: new THREE.MeshPhysicalMaterial({ color: "#7DB8FF", roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false }),
      chai: new THREE.MeshPhysicalMaterial({ color: "#B5723A", roughness: 0.35, clearcoat: 0.6 }), foam: new THREE.MeshStandardMaterial({ color: "#D9A268", roughness: 0.7 }), steam: new THREE.MeshBasicMaterial({ map: pics.glow, color: "#FFFFFF", transparent: true, opacity: 0.5, depthWrite: false }),
      plastic: enamel("#FFFFFF", { roughness: 0.4 }), amber: new THREE.MeshPhysicalMaterial({ color: "#B4581C", roughness: 0.16, clearcoat: 1, transparent: true, opacity: 0.94 }), a: new THREE.MeshPhysicalMaterial({ map: pics.a, roughness: 0.45, clearcoat: 0.3 }), b: new THREE.MeshPhysicalMaterial({ map: pics.b, roughness: 0.45, clearcoat: 0.3 }), rust: enamel("#A8391F"),
      clay: new THREE.MeshStandardMaterial({ color: "#C4693F", roughness: 0.85 }), spices: ["#E9A91C", "#B9301F", "#8A5A2C", "#5C7A2E"].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.95 })), leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), soil: new THREE.MeshStandardMaterial({ color: "#3B2A22", roughness: 1 }),
      rings: Object.fromEntries(IDS.map((k) => [k, ring()])), covers: Object.fromEntries(IDS.map((k) => [k, coverMaterial()])),
    };
  }, [pics]);
  const room = useMemo(() => {
    const [w, h, d] = [L.w, L.h, L.d];
    const [x, y, a, b] = L.win;
    const t = 0.09;
    return { slab: box(w, 0.34, d, 0.13), apron: box(w - 0.24, 0.3, d - 0.24, 0.08), wall: box(w, h, 0.2, 0.09), sill: box(a + 0.36, 0.09, 0.42, 0.03), sky: new THREE.PlaneGeometry(a, b), bars: [[x, y + b / 2, a + t * 2, t], [x, y - b / 2, a + t * 2, t], [x - a / 2, y, t, b], [x + a / 2, y, t, b], [x, y, 0.06, b]].map(([p, q, u, v]) => ({ p: [p, q], g: box(u, v, 0.14, 0.025) })) };
  }, [L]);
  useEffect(() => () => [room.slab, room.apron, room.wall, room.sill, room.sky, ...room.bars.map((b) => b.g)].forEach((g) => g.dispose()), [room]);
  useEffect(
    () => () => {
      [...Object.values(pics), ...Object.values(geo)].forEach((x) => x.dispose());
      Object.values(mats).forEach((x) => (x.dispose ? [x] : Object.values(x)).forEach((y) => y.dispose()));
    },
    [pics, geo, mats],
  );

  // a row of tiles above the counter
  const tiles = useMemo(() => {
    const n = Math.floor((L.w - 0.3) / 0.385);
    const r = seeded(4);
    return Array.from({ length: n * 2 }, (_, i) => ({ x: ((i % n) - (n - 1) / 2) * 0.385, y: 0.24 + Math.floor(i / n) * 0.385, c: ["#FFFFFF", "#F4F1FF", "#EAE5FF", "#FFFFFF", "#CFC6FF"][Math.floor(r() * 5)] }));
  }, [L]);
  const back = -L.d / 2;
  const [m4, q, e, p, sc] = useMemo(() => [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()], []);
  useEffect(() => {
    const c = new THREE.Color();
    tiles.forEach((o, i) => {
      refs.current.tiles.setMatrixAt(i, m4.makeTranslation(o.x, o.y, back + 0.12));
      refs.current.tiles.setColorAt(i, c.set(o.c));
    });
    refs.current.tiles.instanceMatrix.needsUpdate = refs.current.tiles.instanceColor.needsUpdate = true;
  }, [tiles, back, m4]);
  const steam = useMemo(() => {
    const r = seeded(8);
    return Array.from({ length: 14 }, (_, i) => ({ at: i / 14, x: (r() - 0.5) * 0.2, w: r() * 6, s: 0.26 + r() * 0.16 }));
  }, []);
  const light = useRef();

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const R = refs.current;
    const s = S.current;

    // the morning runs from just before the tablet to five hours after it, or stops where it's told to
    if (state.look) {
      s.h = ease(s.h, WAIT[state.look] + (state.look === "pill" ? 0 : 0.12), dt, 3.6);
      s.hold = 0;
    } else if (s.hold > 0) {
      s.hold -= dt;
      if (s.hold <= 0) s.h = -0.35;
    } else {
      s.h += dt * (s.h < 0 ? 0.34 : s.h < 1.1 ? 0.3 : s.h < 3.7 ? 0.72 : 0.36);
      if (s.h > 5) s.hold = 1.6;
    }
    const hour = state.at + s.h;
    mats.sky.uniforms.uHour.value = hour;
    mats.sky.uniforms.uTime.value = t;
    mats.sky.uniforms.uWide.value = L.win[2] / L.win[3];
    R.hour.rotation.z = -(hour / 12) * Math.PI * 2;
    R.minute.rotation.z = -(hour % 1) * Math.PI * 2;
    // light gets whiter and higher, and the shadows swing round
    const day = smooth(hour, 5.4, 9);
    const sweep = -0.95 + Math.min(1, Math.max(0, (hour - 5) / 9)) * 1.6;
    light.current.position.set(Math.sin(sweep) * 6, 4.2 + day * 2.6, 5);
    light.current.intensity = 1.5 + day * 1.1;
    light.current.color.setRGB(1, 0.8 + day * 0.17, 0.62 + day * 0.31);

    for (const k of IDS) {
      const wait = WAIT[k];
      const open = s.h >= wait - 0.02;
      const u = mats.rings[k].uniforms;
      u.uFill.value = open ? 1.02 : Math.max(0, s.h) / Math.max(0.01, wait);
      u.uOn.value.set(open ? "#17BF88" : "#F2A02E");
      const f = state.marks?.current?.[k];
      if (k !== "pill") {
        s.lift[k] = ease(s.lift[k], open ? 1 : 0, dt, open ? 3.4 : 5);
        const l = s.lift[k];
        R[`dome-${k}`].position.y = 0.045 + l * 1.15;
        R[`dome-${k}`].rotation.z = l * 0.16;
        mats.covers[k].uniforms.uShow.value = 1 - smooth(l, 0.25, 0.85);
        R[`dome-${k}`].visible = l < 0.9;
        R[`food-${k}`].scale.setScalar(1 + 0.07 * Math.sin(Math.PI * smooth(l, 0.1, 0.9)));
      }
      if (f) {
        const [x, z] = L.at[k];
        p.set(x, 0.02, z + (L === TALL && z < 0 ? 0.8 : 0.98)).project(camera);
        f((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height, open);
      }
    }

    // the tablet: up it goes, and the water with it
    const take = smooth(s.h, -0.16, 0.02);
    const gone = smooth(s.h, 0.04, 0.13);
    R.star.position.set(-0.28, 0.24 + take * 0.62 + Math.sin(t * 2.4) * 0.02 * take, 0.3);
    R.star.rotation.set(0.35 + take * 0.75, 0.5 + Math.sin(t * 1.4) * 0.6 * take, 0.15);
    R.star.scale.setScalar(Math.max(0.0001, 0.42 * (1 - gone)));
    R.halo.position.set(R.star.position.x, R.star.position.y, 0.1);
    R.halo.quaternion.copy(camera.quaternion);
    mats.halo.opacity = 0.75 * take * (1 - gone);
    R.water.scale.set(1, 1 - 0.62 * smooth(s.h, 0.05, 0.24), 1);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.28;
      const k = 0.03 * Math.sin(Math.PI * smooth(s.h, 0.05, 0.42)) * (i % 2 ? 1 : 0.7);
      const w = 0.1 + smooth(s.h, 0.05, 0.42) * 0.42;
      R.sparks.setMatrixAt(i, m4.makeScale(k, k, k).setPosition(-0.28 + Math.cos(a) * w, 0.86 + Math.sin(a) * w * 0.8, 0.3));
    }
    R.sparks.instanceMatrix.needsUpdate = true;

    // steam off the chai once the cover is up
    const hot = smooth(s.lift.chai, 0.6, 1);
    mats.steam.opacity = 0.95 * hot;
    q.copy(camera.quaternion);
    steam.forEach((o, i) => {
      const u = (o.at + t * 0.22) % 1;
      const k = o.s * (0.6 + u) * Math.sin(Math.PI * u) * hot + 0.0001;
      p.set(0.6 + o.x + Math.sin(u * 5 + o.w) * 0.07, 0.66 + u * 0.8, -0.24);
      R.steam.setMatrixAt(i, m4.compose(p, q, sc.setScalar(k)));
    });
    R.steam.instanceMatrix.needsUpdate = true;
    R.plant.rotation.z = Math.sin(t * 0.9) * 0.03;

    // the view: all of it, or in towards one place
    const near = state.look && L.at[state.look];
    const to = near ? { x: near[0] * 0.7, y: L === WIDE ? 0.95 : 0.62, z: near[1] * 0.5, k: L === WIDE ? 0.7 : 0.72 } : { x: 0, y: L.mid, z: 0, k: 1 };
    const c = (s.cam ??= { ...to });
    for (const k in to) c[k] = ease(c[k], to[k], dt, 2.6);
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const far = Math.max(L.span[1] / (2 * tan), L.span[0] / (2 * tan * aspect)) * c.k;
    const yaw = drag.current * -1 + st.pointer.x * 0.05 + Math.sin(t * 0.3) * 0.02;
    camera.position.set(c.x + Math.sin(yaw) * Math.cos(L.pitch) * far, c.y + Math.sin(L.pitch) * far, c.z + Math.cos(yaw) * Math.cos(L.pitch) * far);
    camera.lookAt(c.x, c.y, c.z);
    camera.updateMatrixWorld();
    const m = Math.round(hour * 60);
    if (state.marks?.current?.clock && m !== s.shown) state.marks.current.clock((s.shown = m) / 60);
  });

  const Part = (o) => <mesh castShadow receiveShadow {...o} />;
  const Place = ({ id, children }) => (
    <group key={id} position={[L.at[id][0], 0, L.at[id][1]]}>
      <mesh geometry={geo.plane} material={mats.shade} rotation={[-Math.PI / 2, 0, 0]} position={[0.05, 0.004, 0.08]} scale={2.3} />
      <Part geometry={geo.base} material={mats.base} />
      <mesh geometry={geo.ring} material={mats.rings[id]} position={[0, 0.03, 0]} scale={[1, 1, -1]} renderOrder={1} />
      <group ref={keep(`food-${id}`)} position={[0, 0.042, 0]}>
        {children}
      </group>
      {id !== "pill" && (
        <group ref={keep(`dome-${id}`)}>
          <mesh geometry={geo.dome} material={mats.covers[id]} renderOrder={8} />
          <mesh geometry={geo.lip} material={mats.covers[id]} renderOrder={8} />
          <mesh geometry={geo.knob} material={mats.covers[id]} position={[0, 1.22, 0]} renderOrder={9} />
        </group>
      )}
    </group>
  );
  const [wx, wy, ww, wh] = L.win;
  return (
    <>
      <directionalLight ref={light} castShadow shadow-mapSize={[1536, 1536]} shadow-camera-left={-L.w * 0.6} shadow-camera-right={L.w * 0.6} shadow-camera-top={4.4} shadow-camera-bottom={-3} shadow-camera-near={1} shadow-camera-far={18} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={5} />
      <mesh geometry={geo.plane} material={mats.shade} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.66, 0.3]} scale={[L.w * 1.18, L.d * 1.5, 1]} />
      <Part geometry={room.slab} material={mats.top} position={[0, -0.17, 0]} />
      <Part geometry={room.apron} material={mats.wood} position={[0, -0.47, 0]} />
      <Part geometry={room.wall} material={mats.wall} position={[0, L.h / 2 - 0.06, back + 0.02]} />
      <instancedMesh key={tiles.length} ref={keep("tiles")} args={[geo.tile, mats.tile, tiles.length]} receiveShadow frustumCulled={false} />

      <mesh geometry={room.sky} material={mats.sky} position={[wx, wy, back + 0.13]} />
      {room.bars.map((b, i) => (
        <Part key={i} geometry={b.g} material={mats.frame} position={[b.p[0], b.p[1], back + 0.17]} />
      ))}
      <Part geometry={room.sill} material={mats.frame} position={[wx, wy - wh / 2 - 0.08, back + 0.26]} />
      <group position={[wx + ww / 2 - 0.36, wy - wh / 2 - 0.035, back + 0.31]} scale={L === WIDE ? 1 : 0.86}>
        <Part geometry={geo.pot} material={mats.clay} />
        <group ref={keep("plant")} position={[0, 0.3, 0]}>
          <Part geometry={geo.leaves} material={mats.leaf} position={[0, 0.22, 0]} scale={0.21} />
          <Part geometry={geo.leaves} material={mats.leaf} position={[0.12, 0.1, 0.05]} rotation={[0, 2, 0.3]} scale={0.14} />
          <Part geometry={geo.leaves} material={mats.leaf} position={[-0.12, 0.12, 0.02]} rotation={[0, 4, -0.3]} scale={0.145} />
        </group>
      </group>

      {L === WIDE && (
        <group position={[3.42, 1.98, back + 0.3]}>
          <Part geometry={geo.shelf} material={mats.wood} />
          {[-0.62, 0.62].map((x) => (
            <Part key={x} geometry={geo.bracket} material={mats.violet} position={[x, -0.13, -0.05]} />
          ))}
          {mats.spices.map((m, i) => (
            <group key={i} position={[i * 0.39 - 0.585, 0.035, 0]}>
              <Part geometry={geo.fill} material={m} />
              <mesh geometry={geo.spice} material={mats.clear} renderOrder={5} />
              <Part geometry={geo.lid} material={mats.violet} position={[0, 0.3, 0]} />
            </group>
          ))}
        </group>
      )}

      <group position={[L.clock[0], L.clock[1], back + 0.17]} scale={L.clock[2]}>
        <mesh geometry={geo.disc} material={mats.face} />
        <Part geometry={geo.bezel} material={mats.violet} />
        <group ref={keep("hour")} position={[0, 0, 0.04]}>
          <Part geometry={geo.hour} material={mats.hand} />
        </group>
        <group ref={keep("minute")} position={[0, 0, 0.08]}>
          <Part geometry={geo.minute} material={mats.hand} />
        </group>
        <mesh geometry={geo.pin} material={mats.red} position={[0, 0, 0.11]} />
      </group>

      {Place({
        id: "pill",
        children: (
          <>
            <group position={[-0.16, 0, 0.16]}>
              <SteelPlate scale={0.27} />
            </group>
            <group position={[-0.1, 0.062, 0.02]} rotation={[0.1, 0.5, 0]}>
              <Part geometry={geo.foil} material={mats.foil} />
              {Array.from({ length: 10 }, (_, i) => (
                <group key={i} position={[(i % 5) * 0.185 - 0.37, 0.012, i < 5 ? -0.105 : 0.105]}>
                  {i !== 7 && <Part geometry={geo.tab} material={mats.tab} position={[0, 0.03, 0]} />}
                  <mesh geometry={geo.bump} material={mats.blister} renderOrder={5} />
                </group>
              ))}
            </group>
            <mesh ref={keep("halo")} geometry={geo.plane} material={mats.halo} scale={1.25} renderOrder={2} />
            <mesh ref={keep("star")} geometry={geo.big} material={mats.star} castShadow />
            <instancedMesh ref={keep("sparks")} args={[geo.ball, mats.spark, 12]} frustumCulled={false} />
            <group position={[0.5, 0, -0.2]}>
              <mesh ref={keep("water")} geometry={geo.water} material={mats.water} position={[0, 0.072, 0]} renderOrder={4} />
              <mesh geometry={geo.glass} material={mats.clear} renderOrder={6} castShadow />
            </group>
          </>
        ),
      })}
      {Place({
        id: "chai",
        children: (
          <>
            <group position={[-0.18, 0, 0.1]} scale={0.6}>
              <Dish name="chilla-curd" />
            </group>
            <group position={[0.6, 0, -0.24]}>
              <Part geometry={geo.chai} material={mats.chai} />
              <mesh geometry={geo.foam} material={mats.foam} position={[0, 0.502, 0]} />
              <mesh geometry={geo.cup} material={mats.clear} renderOrder={6} />
            </group>
            <instancedMesh ref={keep("steam")} args={[geo.plane, mats.steam, steam.length]} frustumCulled={false} renderOrder={7} />
          </>
        ),
      })}
      {Place({
        id: "mineral",
        children: (
          <>
            <group position={[-0.3, 0, -0.12]} rotation={[0, -0.08, 0]}>
              <Part geometry={geo.jarA} material={mats.plastic} />
              <Part geometry={geo.bandA} material={mats.a} position={[0, 0.34, 0]} rotation={[0, Math.PI / 2, 0]} />
              <Part geometry={geo.capA} material={mats.violet} position={[0, 0.75, 0]} />
            </group>
            <group position={[0.38, 0, -0.16]} rotation={[0, -0.24, 0]}>
              <Part geometry={geo.jarB} material={mats.amber} />
              <Part geometry={geo.bandB} material={mats.b} position={[0, 0.27, 0]} rotation={[0, Math.PI / 2, 0]} />
              <Part geometry={geo.capB} material={mats.plastic} position={[0, 0.6, 0]} />
            </group>
            {[[-0.34, 0.42, 0.3], [-0.12, 0.52, 1.2]].map(([x, z, r]) => (
              <Part key={x} geometry={geo.tab} material={mats.tab} position={[x, 0.045, z]} rotation={[0, r, 0]} scale={1.6} />
            ))}
            {[[0.22, 0.44, 0.4], [0.42, 0.34, -0.7]].map(([x, z, r]) => (
              <Part key={x} geometry={geo.caplet} material={mats.rust} position={[x, 0.052, z]} rotation={[0, r, 0]} />
            ))}
          </>
        ),
      })}
      {Place({
        id: "soya",
        children: (
          <group scale={0.8}>
            <Dish name="soya-tofu" />
          </group>
        ),
      })}
    </>
  );
}

export default function MorningScene({ state, ...rest }) {
  const models = useModels(MODELS);
  if (!models) return null;
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.55} shadows>
      <directionalLight position={[4, 3, -3]} intensity={0.9} color="#B9AEFF" />
      <KitchenFor>
        <Counter state={state} models={models} />
      </KitchenFor>
    </Shell>
  );
}
