// "How much of it is your thyroid?" on /thyroid: the weight someone has put on,
// in a glass jar on a kitchen scale. Blue salt water stands for what a slow
// thyroid can add, golden beads for the rest. Moving the slider pours beads in
// or takes them out, and the needle follows.
//   state.kg: 2 … 25       state.most: how much of it may be the thyroid, in kg
//   state.marks: functions given where the two labels belong
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makeShadowTexture, paintTexture } from "../ThaliScene.jsx";
import { Shell, ease, seeded, spring, useModels, useTurn } from "./shell.jsx";

const FOV = 24;
const LOOK = { at: [0, 2.6, 11], to: [0, 2.2, 0] };
const MAX = 25; // kg on the dial
const PER = 0.094; // how high one kilo stands in the jar
const R = 0.8; // inside the jar
const BEAD = 0.115;
const JAR = 1.86; // the jar's floor, above the table
const GOLD = ["#FFC44F", "#FFB02C", "#FFD582", "#F7A41C", "#FFBE3D"];

/* ─── beads that rest on one another ──────────────────────────────────── */
/** Drops beads one at a time, each into the lowest gap it can find. */
function* pack(room, tall) {
  const rand = seeded(7);
  const out = [];
  while (out.length < 400) {
    let best = null;
    for (let k = 0; k < 46; k++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * (room - BEAD);
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      let y = BEAD * 0.45; // the first layer floats, half under
      for (const o of out) {
        const h = (x - o.x) ** 2 + (z - o.z) ** 2;
        if (h < 4 * BEAD * BEAD) y = Math.max(y, o.y + Math.sqrt(4 * BEAD * BEAD - h));
      }
      if (!best || y < best.y) best = { x, y, z };
    }
    if (best.y + BEAD * 0.4 > tall) break;
    out.push(best);
    yield;
  }
  return out;
}

/* ─── glass on a light page: edges darken, highlights stay white ──────── */
const glass = (side) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side,
    vertexShader: "varying vec3 vN; varying vec3 vE; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vE = -m.xyz; gl_Position = projectionMatrix * m; }",
    fragmentShader: `varying vec3 vN; varying vec3 vE;
      void main(){
        vec3 n = normalize(vN); vec3 e = normalize(vE);
        float f = pow(1.0 - abs(dot(n, e)), 2.1);
        float soft = smoothstep(0.972, 0.995, dot(n, normalize(vec3(-0.6, 0.02, 0.8))));
        float thin = smoothstep(0.9925, 0.9985, dot(n, normalize(vec3(0.42, 0.02, 0.9))));
        float shine = max(soft * 0.5, thin * 0.36);
        vec3 c = mix(vec3(0.86, 0.9, 1.0), vec3(0.36, 0.38, 0.82), f);
        gl_FragColor = vec4(mix(c, vec3(1.0), shine), clamp(0.06 + f * 0.8 + shine, 0.0, 0.94));
        #include <colorspace_fragment>
      }`,
  });

/** Deep blue at the foot, lighter towards the top, with light on the waves. */
const waterMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uLevel: { value: 0.4 } },
    vertexShader: "uniform float uLevel; varying vec3 vN; varying vec3 vE; varying float vUp; varying float vTop; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normalize(normal)); vE = -m.xyz; vUp = clamp(position.y / max(0.05, uLevel), 0., 1.); vTop = smoothstep(0.35, 0.8, normalize(normal).y); gl_Position = projectionMatrix * m; }",
    fragmentShader: `varying vec3 vN; varying vec3 vE; varying float vUp; varying float vTop;
      void main(){
        vec3 n = normalize(vN); vec3 e = normalize(vE);
        float f = pow(1.0 - abs(dot(n, e)), 2.2);
        float spark = pow(max(0.0, dot(n, normalize(normalize(vec3(-0.4, 0.9, 0.35)) + e))), 70.0);
        vec3 side = mix(vec3(0.02, 0.09, 0.5), vec3(0.05, 0.27, 0.92), vUp) + vec3(0.22, 0.38, 0.55) * f + vec3(0.35, 0.5, 0.6) * smoothstep(0.93, 1.0, vUp);
        vec3 top = mix(vec3(0.08, 0.34, 0.95), vec3(0.4, 0.68, 1.0), f) + vec3(1.0) * spark;
        gl_FragColor = vec4(mix(side, top, vTop), mix(0.78 + f * 0.2, 0.68 + spark, vTop));
        #include <colorspace_fragment>
      }`,
  });

const lathe = (pts, seg = 96) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/* ─── the salt water ──────────────────────────────────────────────────── */
const RINGS = 12;
const SEG = 60;
function waterGeometry() {
  const n = SEG + 1;
  const pos = new Float32Array((RINGS + 4) * n * 3);
  const index = [];
  const put = (i, r, a, y) => pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
  for (let j = 0; j < RINGS + 4; j++)
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      const top = j < RINGS;
      put(j * n + i, top ? (R * j) / (RINGS - 1) : j === RINGS + 3 ? 0 : R, a, 0);
    }
  const strip = (a, b, flip) => {
    for (let i = 0; i < SEG; i++) {
      const q = [a * n + i, b * n + i, a * n + i + 1, a * n + i + 1, b * n + i, b * n + i + 1];
      index.push(...(flip ? q.reverse() : q));
    }
  };
  for (let j = 0; j < RINGS - 1; j++) strip(j, j + 1, true); // the surface
  strip(RINGS, RINGS + 1, true); // the side
  strip(RINGS + 2, RINGS + 3, true); // the floor
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length), 3));
  g.setIndex(index);
  return g;
}
const swell = (x, z, t) => Math.sin(x * 5.2 + t * 2.1) + Math.sin(z * 6.1 - t * 1.7) + 0.6 * Math.sin((x + z) * 8.3 + t * 3.1);
function pour(g, level, high, t) {
  const at = g.attributes.position;
  const nr = g.attributes.normal;
  const n = SEG + 1;
  for (let j = 0; j < RINGS + 4; j++)
    for (let i = 0; i <= SEG; i++) {
      const k = j * n + i;
      const [x, z] = [at.getX(k), at.getZ(k)];
      if (j <= RINGS) at.setY(k, level + high * swell(x, z, t));
      if (j < RINGS) {
        const c = 0.6 * 8.3 * Math.cos((x + z) * 8.3 + t * 3.1);
        nr.setXYZ(k, -high * (5.2 * Math.cos(x * 5.2 + t * 2.1) + c), 1, -high * (6.1 * Math.cos(z * 6.1 - t * 1.7) + c));
      } else if (j < RINGS + 2) nr.setXYZ(k, x / R, 0, z / R);
      else nr.setXYZ(k, 0, -1, 0);
    }
  at.needsUpdate = nr.needsUpdate = true;
}

/* ─── printed things ──────────────────────────────────────────────────── */
const turnAt = (kg) => (kg / (MAX + 2)) * Math.PI * 2;

function dialFace() {
  return paintTexture(1024, (g, s) => {
    const c = s / 2;
    const back = g.createRadialGradient(c, c * 0.86, 40, c, c, c);
    back.addColorStop(0, "#FFFFFF");
    back.addColorStop(1, "#ECEAFB");
    g.fillStyle = back;
    g.fillRect(0, 0, s, s);
    const from = -Math.PI / 2;
    // what the thyroid may account for, as a coloured arc
    g.lineWidth = 34;
    g.strokeStyle = "#DAD6F6";
    g.beginPath();
    g.arc(c, c, 432, from, from + turnAt(MAX));
    g.stroke();
    g.strokeStyle = "#4C8DFF";
    g.beginPath();
    g.arc(c, c, 432, from, from + turnAt(4.5));
    g.stroke();
    g.lineCap = "round";
    for (let k = 0; k <= MAX * 2; k++) {
      const a = from + turnAt(k / 2);
      const [big, mid] = [k % 10 === 0, k % 2 === 0];
      g.strokeStyle = big ? "#120D3A" : "#4A4585";
      g.lineWidth = big ? 14 : mid ? 7 : 4;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * 402, c + Math.sin(a) * 402);
      g.lineTo(c + Math.cos(a) * (big ? 338 : mid ? 366 : 380), c + Math.sin(a) * (big ? 338 : mid ? 366 : 380));
      g.stroke();
    }
    g.fillStyle = "#120D3A";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 112px Sora, sans-serif";
    for (let k = 0; k <= MAX; k += 5) {
      const a = from + turnAt(k);
      g.fillText(String(k), c + Math.cos(a) * 262, c + Math.sin(a) * 262);
    }
    g.fillStyle = "#5B5690";
    g.font = "600 58px Sora, sans-serif";
    g.fillText("kg", c, c + 128);
  });
}
function jarScale() {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = g.strokeStyle = "#241C66";
  g.textBaseline = "middle";
  g.font = "600 62px Sora, sans-serif";
  for (let k = 1; k <= MAX; k++) {
    const y = 1024 - (k / (MAX + 1)) * 1024;
    const big = k % 5 === 0;
    g.globalAlpha = big ? 0.9 : 0.55;
    g.fillRect(20, y - (big ? 5 : 3), big ? 110 : 62, big ? 10 : 6);
    if (big) g.fillText(String(k), 152, y + 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The scale's body: a soft trapezium, wider at the foot. */
function bodyGeometry() {
  const s = new THREE.Shape();
  const [w, W, h, r] = [0.72, 1.04, 1.4, 0.2];
  s.moveTo(-W + r, 0);
  s.lineTo(W - r, 0);
  s.quadraticCurveTo(W, 0, W - 0.03, r);
  s.lineTo(w + 0.04, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w - 0.04, h - r);
  s.lineTo(-W + 0.03, r);
  s.quadraticCurveTo(-W, 0, -W + r, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.86, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 8, curveSegments: 20 });
  return g.translate(0, 0.09, -0.43);
}

function Scales({ state, pile }) {
  const { camera, size } = useThree();
  const drag = useTurn(0.7);
  const geo = useMemo(() => {
    const face = new THREE.CircleGeometry(0.585, 80);
    return {
      body: bodyGeometry(),
      foot: new THREE.CylinderGeometry(0.1, 0.12, 0.1, 28),
      bezel: new THREE.TorusGeometry(0.605, 0.052, 20, 96),
      face,
      dome: new THREE.SphereGeometry(1.2, 48, 16, 0, Math.PI * 2, 0, Math.asin(0.585 / 1.2)).rotateX(Math.PI / 2).translate(0, 0, -Math.sqrt(1.2 ** 2 - 0.585 ** 2)),
      hand: mergeGeometries([new RoundedBoxGeometry(0.026, 0.5, 0.012, 2, 0.006).translate(0, 0.17, 0), new RoundedBoxGeometry(0.05, 0.15, 0.012, 2, 0.006).translate(0, -0.12, 0)]),
      pin: new THREE.CylinderGeometry(0.052, 0.052, 0.05, 32).rotateX(Math.PI / 2),
      stem: new THREE.CylinderGeometry(0.15, 0.19, 0.24, 40),
      dish: lathe([[0, 0], [0.3, 0], [0.34, 0.025], [0.96, 0.06], [1.12, 0.105], [1.19, 0.17], [1.215, 0.19], [1.2, 0.21], [1.165, 0.19], [1.09, 0.135], [0.94, 0.095], [0, 0.075]], 128),
      jar: lathe([[0, -0.1], [0.72, -0.1], [0.82, -0.085], [0.875, -0.02], [0.885, 0.08], [0.885, 2.34], [0.875, 2.45], [0.83, 2.53], [0.79, 2.57], [0.785, 2.66], [0.8, 2.7]], 128),
      inner: lathe([[0, 0], [R - 0.05, 0], [R + 0.01, 0.05], [R + 0.015, 0.1], [R + 0.015, 2.34], [0.76, 2.5], [0.735, 2.58], [0.735, 2.7]], 128),
      lip: new THREE.TorusGeometry(0.775, 0.045, 18, 96).rotateX(Math.PI / 2),
      ticks: new THREE.CylinderGeometry(0.892, 0.892, (MAX + 1) * PER, 32, 1, true, -0.52, 0.56),
      ball: new THREE.SphereGeometry(1, 16, 12),
      salt: new RoundedBoxGeometry(1, 1, 1, 1, 0.12),
      water: waterGeometry(),
      plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      stand: lathe([[0, -0.16], [0.95, -0.16], [0.99, -0.13], [1, -0.08], [0.985, -0.025], [0.955, 0], [0, 0]], 128),
    };
  }, []);
  const [dial, print, shade] = useMemo(() => [dialFace(), jarScale(), makeShadowTexture()], []);
  const mats = useMemo(
    () => ({
      enamel: new THREE.MeshPhysicalMaterial({ color: "#6A57E8", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }),
      chrome: new THREE.MeshStandardMaterial({ color: "#EDEBFA", metalness: 1, roughness: 0.17 }),
      rubber: new THREE.MeshStandardMaterial({ color: "#2A2552", roughness: 0.8 }),
      face: new THREE.MeshStandardMaterial({ map: dial, roughness: 0.6, emissive: "#FFFFFF", emissiveMap: dial, emissiveIntensity: 0.28 }),
      cover: new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.13, roughness: 0.03, clearcoat: 1, depthWrite: false }),
      hand: new THREE.MeshPhysicalMaterial({ color: "#F0452E", roughness: 0.35, clearcoat: 0.8 }),
      bead: new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, emissive: "#C46A00", emissiveIntensity: 0.22 }),
      water: waterMaterial(),
      salt: new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.22, clearcoat: 1, emissive: "#BFD6FF", emissiveIntensity: 0.35 }),
      bubble: new THREE.MeshBasicMaterial({ color: "#D9EBFF", transparent: true, opacity: 0.75, depthWrite: false }),
      ticks: new THREE.MeshBasicMaterial({ map: print, transparent: true, depthWrite: false }),
      stand: new THREE.MeshPhysicalMaterial({ color: "#ECE9FF", roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.4 }),
      shade: new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }),
      back: glass(THREE.BackSide),
      front: glass(THREE.FrontSide),
      lip: glass(THREE.FrontSide),
    }),
    [dial, print, shade],
  );
  useEffect(() => () => [dial, print, shade, ...Object.values(geo), ...Object.values(mats)].forEach((x) => x.dispose()), [dial, print, shade, geo, mats]);

  const each = pile.length / (MAX - state.most);
  const { salt, bubbles } = useMemo(() => {
    const r = seeded(23);
    return {
      // most lie on the jar's floor, a few were spilt on the stand
      salt: Array.from({ length: 78 }, (_, i) => {
        const spilt = i >= 64;
        const a = spilt ? 0.12 + r() * 0.7 : r() * 6.28;
        const d = spilt ? 1.18 + r() * 0.24 : Math.sqrt(r()) * 0.7;
        const s = 0.035 + r() * 0.045;
        return { x: Math.cos(a) * d, y: spilt ? s / 2 : JAR + s / 2 + (1 - d / 0.7) * r() * 0.1, z: Math.sin(a) * d, s, e: new THREE.Euler(spilt ? 0 : r(), r() * 3, spilt ? 0 : r()) };
      }),
      bubbles: Array.from({ length: 22 }, () => ({ a: r() * 6.28, d: Math.sqrt(r()) * 0.7, at: r(), v: 0.14 + r() * 0.2, s: 0.008 + r() * 0.014 })),
    };
  }, []);

  const root = useRef();
  const [hand, dish, beads, grains, air] = [useRef(), useRef(), useRef(), useRef(), useRef()];
  const s = useRef({ kg: 0, live: [], needle: { x: 0, v: 0 }, dip: { x: 0, v: 0 }, stir: 0, wait: 0, was: 0 });
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const [p, sc] = useMemo(() => [new THREE.Vector3(), new THREE.Vector3()], []);
  useEffect(() => {
    const c = new THREE.Color();
    pile.forEach((_, i) => beads.current.setColorAt(i, c.set(GOLD[(i * 7) % GOLD.length])));
    beads.current.instanceColor.needsUpdate = true;
    salt.forEach((o, i) => grains.current.setMatrixAt(i, m.compose(p.set(o.x, o.y, o.z), q.setFromEuler(o.e), sc.setScalar(o.s))));
    grains.current.instanceMatrix.needsUpdate = true;
  }, [pile, salt, m, p, q, sc]);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const S = s.current;
    S.kg = ease(S.kg, state.kg, dt, 3.4);
    S.stir = Math.max(0, S.stir * Math.exp(-dt * 1.4) + Math.abs(S.kg - S.was) * 0.05);
    S.was = S.kg;
    const level = Math.max(0.02, Math.min(S.kg, state.most) * PER);
    const high = 0.006 + Math.min(0.03, S.stir);
    pour(geo.water, level, high, t);
    mats.water.uniforms.uLevel.value = level;

    // beads fall in one after another, bounce once and settle on the pile
    const want = Math.max(0, Math.round((S.kg - state.most) * each));
    S.wait -= dt;
    for (let i = 0; i < pile.length; i++) {
      const o = pile[i];
      const b = (S.live[i] ??= { on: false, y: 0, v: 0, s: 0 });
      const rest = level + o.y;
      if (i < want && !b.on && S.wait <= 0) {
        Object.assign(b, { on: true, y: 3.05 + (i % 5) * 0.12, v: -1.2, s: 0.0001, set: false });
        S.wait += 0.006;
      } else if (i >= want && b.on) {
        b.on = false;
        b.v = 1.6;
      }
      if (b.on) {
        b.s = ease(b.s, 1, dt, 16);
        if (b.set) b.y = rest + 0.006 * Math.sin(t * 1.6 + o.x * 4 + o.z * 3);
        else {
          b.v -= 15 * dt;
          b.y += b.v * dt;
          if (b.y <= rest) {
            b.y = rest;
            if (b.v < -0.9) S.stir = Math.min(0.5, S.stir + 0.004);
            b.v *= -0.3;
            if (b.v < 0.4) b.set = true;
          }
        }
      } else if (b.s > 0.001) {
        b.s = ease(b.s, 0, dt, 10);
        b.y += b.v * dt;
      }
      const k = b.s * BEAD;
      beads.current.setMatrixAt(i, m.makeScale(k, k, k).setPosition(o.x, JAR + b.y, o.z));
    }
    if (S.wait < 0) S.wait = 0;
    beads.current.instanceMatrix.needsUpdate = true;

    bubbles.forEach((o, i) => {
      const u = (o.at + t * o.v) % 1;
      const k = o.s * Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 0.5;
      air.current.setMatrixAt(i, m.makeScale(k, k, k).setPosition(Math.cos(o.a) * o.d + Math.sin(t * 2 + i) * 0.01, JAR + 0.03 + u * Math.max(0, level - 0.05), Math.sin(o.a) * o.d));
    });
    air.current.instanceMatrix.needsUpdate = true;

    // the needle overshoots a little, the dish gives under the weight
    hand.current.rotation.z = -turnAt(spring(S.needle, S.kg, dt, 70, 7));
    dish.current.position.y = -spring(S.dip, S.kg / MAX, dt, 160, 9) * 0.05;

    const aspect = size.width / size.height;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const far = Math.max(5.5 / (2 * tan), 3.6 / (2 * tan * aspect));
    root.current.rotation.y = drag.current + st.pointer.x * 0.09 + Math.sin(t * 0.42) * 0.05;
    camera.position.set(0, 2.12 + far * 0.15, far);
    camera.lookAt(0, 2.12, 0);
    // the jar stands right of the middle, and its labels to the left
    camera.setViewOffset(size.width, size.height, -size.width * (aspect < 1 ? 0.125 : 0.09), 0, size.width, size.height);
    camera.updateMatrixWorld();
    const tell = (id, y, show) => {
      const f = state.marks?.current?.[id];
      if (!f) return;
      p.set(-0.9, JAR + y, 0).project(camera);
      f((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height, show);
    };
    const over = Math.max(0, S.kg - state.most) * PER;
    tell("water", level * 0.5, 1);
    tell("rest", level + Math.max(0.36, over * 0.55), Math.min(1, Math.max(0, S.kg - state.most) / 0.9));
  });
  useEffect(() => () => camera.clearViewOffset(), [camera]);

  const Part = (o) => <mesh castShadow receiveShadow {...o} />;
  return (
    <group ref={root}>
      <mesh geometry={geo.plane} material={mats.shade} position={[0.12, -0.17, 0.2]} scale={[4.6, 1, 4.2]} />
      <mesh geometry={geo.stand} material={mats.stand} scale={[1.66, 1, 1.5]} receiveShadow />
      <mesh geometry={geo.plane} material={mats.shade} position={[0.05, 0.004, 0.06]} scale={[3.1, 1, 2.1]} />
      {[[-0.82, 0.3], [0.82, 0.3], [-0.82, -0.3], [0.82, -0.3]].map(([x, z]) => (
        <Part key={`${x}${z}`} geometry={geo.foot} material={mats.rubber} position={[x, 0.05, z]} />
      ))}
      <Part geometry={geo.body} material={mats.enamel} />
      <group position={[0, 0.8, 0.525]}>
        <mesh geometry={geo.face} material={mats.face} position={[0, 0, 0.012]} receiveShadow />
        <group ref={hand} position={[0, 0, 0.035]}>
          <Part geometry={geo.hand} material={mats.hand} />
        </group>
        <Part geometry={geo.pin} material={mats.chrome} position={[0, 0, 0.04]} />
        <Part geometry={geo.bezel} material={mats.chrome} position={[0, 0, 0.03]} />
        <mesh geometry={geo.dome} material={mats.cover} position={[0, 0, 0.05]} renderOrder={12} />
      </group>
      <Part geometry={geo.stem} material={mats.chrome} position={[0, 1.6, 0]} />
      <instancedMesh ref={grains} args={[geo.salt, mats.salt, salt.length]} castShadow receiveShadow frustumCulled={false} />
      <group ref={dish}>
        <Part geometry={geo.dish} material={mats.chrome} position={[0, 1.67, 0]} />
        <mesh geometry={geo.jar} material={mats.back} position={[0, JAR, 0]} renderOrder={2} />
        <instancedMesh ref={beads} args={[geo.ball, mats.bead, pile.length]} castShadow receiveShadow frustumCulled={false} />
        <instancedMesh ref={air} args={[geo.ball, mats.bubble, bubbles.length]} frustumCulled={false} renderOrder={3} />
        <mesh geometry={geo.water} material={mats.water} position={[0, JAR, 0]} renderOrder={4} frustumCulled={false} />
        <mesh geometry={geo.inner} material={mats.lip} position={[0, JAR, 0]} renderOrder={5} />
        <mesh geometry={geo.ticks} material={mats.ticks} position={[0, JAR + ((MAX + 1) * PER) / 2, 0]} rotation={[0, 0.86, 0]} renderOrder={6} />
        <mesh geometry={geo.jar} material={mats.front} position={[0, JAR, 0]} renderOrder={7} />
        <mesh geometry={geo.lip} material={mats.front} position={[0, JAR + 2.7, 0]} renderOrder={8} />
      </group>
    </group>
  );
}

export default function JarScene({ state, ...rest }) {
  const models = useModels(useMemo(() => ({ pile: () => pack(R, (MAX - state.most) * PER) }), [state.most]));
  if (!models) return null;
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.6} shadows>
      <directionalLight
        position={[-3, 7.5, 5]}
        intensity={2.4}
        color="#FFF6EA"
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={4}
        shadow-camera-bottom={-3}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <directionalLight position={[4, 3, -3]} intensity={1.4} color="#A79BFF" />
      <Scales state={state} pile={models.pile} />
    </Shell>
  );
}
