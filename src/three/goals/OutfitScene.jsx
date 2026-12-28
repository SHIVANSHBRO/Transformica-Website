// /wedding: the fitting room. Pick an outfit: the curtain closes, and opens on
// someone wearing it, turning in front of three mirrors. A tape measure slides
// to the part of the body each move works on. Drag to turn them yourself.
//   state.wear: "lehenga" | "saree" | "sherwani" | "suit"
//   state.zone: "shoulders" | "back" | "waist" | "hips" | "arms" | "legs" | null
//   state.marks.current.tape(x, y, show): where the tape's end is, for its label
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { inSteps } from "../../lib/steps.js";
import { loadPerson } from "../lifter.js";
import { AXIS, Loom, TAU, flower, mango, sheet } from "./dress.js";
import { Bed, GREEN, ORANGE, PINK, RED, YELLOW } from "./flowers.js";
import { fairy } from "./mandap.js";
import { WEARS, dressing } from "./outfits.js";
import { Shell, ease, seeded, useAhead } from "./shell.jsx";

const LOOK = { at: [0, 1.46, 6.05], to: [0, 1.0, 0], fit: 0.84 };
const mix = (a, b, t) => a + (b - a) * t;
const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;
const TALL = 2.62; // the brass rail the curtain runs on
const WIDE = 1.62; // half its length

/* ─── the room ─────────────────────────────────────────────────────────── */
function rug() {
  const s = 1024;
  const L = new Loom(s, s, "#5E0A2A", { rough: 0.95 });
  L.thread((g) => {
    g.translate(s / 2, s / 2);
    for (const [r, t] of [[500, 14], [470, 4], [372, 4], [350, 9], [180, 4]]) {
      g.lineWidth = t;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    }
    const ring = (n, r, fn) => {
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate((i / n) * TAU);
        g.translate(0, -r);
        fn(i);
        g.restore();
      }
    };
    ring(24, 421, (i) => (i % 2 ? flower(g, 0, 0, 30, 8) : mango(g, 0, 0, 40, Math.PI)));
    ring(16, 268, () => mango(g, 0, 0, 78, 0));
    ring(32, 206, () => flower(g, 0, 0, 12, 5));
    ring(10, 96, () => flower(g, 0, 0, 34, 6));
    flower(g, 0, 0, 58, 12);
  }, { metal: 0.55, rough: 0.5 });
  return L.done(false);
}
/** The tape: centimetres along the edge, on yellow. */
function tapeCloth() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#FFD23F";
  g.fillRect(0, 0, 1024, 64);
  g.fillStyle = "#3A1B00";
  for (let i = 0; i < 64; i++) g.fillRect(i * 16, 0, 2.5, i % 10 === 0 ? 40 : i % 5 === 0 ? 28 : 17);
  g.font = "700 25px Manrope, sans-serif";
  for (let i = 0; i < 7; i++) g.fillText(String((i + 1) * 10), i * 160 + 7, 60);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
/** A pointed arch, for the mirrors. */
function arch(w, h, r = 0) {
  const s = new THREE.Shape();
  const x = w / 2 + r;
  s.moveTo(-x, -r);
  s.lineTo(x, -r);
  s.lineTo(x, h * 0.72);
  s.bezierCurveTo(x, h * 0.88, x * 0.42, h * 0.92, 0, h + r * 1.5);
  s.bezierCurveTo(-x * 0.42, h * 0.92, -x, h * 0.88, -x, h * 0.72);
  s.closePath();
  return s;
}

function Room() {
  const p = useMemo(() => {
    const root = new THREE.Group();
    const junk = [];
    const keep = (x) => (junk.push(x), x);
    const put = (g, m, cast = true) => {
      const mesh = new THREE.Mesh(keep(g), m);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      root.add(mesh);
      return mesh;
    };
    const gold = keep(new THREE.MeshStandardMaterial({ color: "#EFB64A", metalness: 0.95, roughness: 0.25 }));
    const maps = rug();
    maps.forEach(keep);
    // the round step they stand on
    put(new THREE.CylinderGeometry(0.86, 0.9, 0.1, 80).translate(0, -0.06, 0), keep(new THREE.MeshStandardMaterial({ color: "#FFF1DA", roughness: 0.4 })), false);
    put(new THREE.TorusGeometry(0.87, 0.018, 12, 96).rotateX(Math.PI / 2).translate(0, -0.014, 0), gold, false);
    put(new THREE.TorusGeometry(0.905, 0.014, 12, 96).rotateX(Math.PI / 2).translate(0, -0.105, 0), gold, false);
    put(new THREE.CircleGeometry(0.862, 72).rotateX(-Math.PI / 2).translate(0, -0.008, 0), keep(new THREE.MeshStandardMaterial({ map: maps[0], metalnessMap: maps[1], roughnessMap: maps[1], metalness: 1, roughness: 1, side: THREE.DoubleSide })), false);
    // three mirrors behind
    const glass = keep(
      new THREE.ShaderMaterial({
        vertexShader: "varying vec2 vP; varying vec3 vN; varying vec3 vV; void main() { vP = position.xy; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
        fragmentShader: `varying vec2 vP; varying vec3 vN; varying vec3 vV;
          void main() {
            float k = clamp(vP.y / 2.2, 0.0, 1.0);
            vec3 c = mix(vec3(0.20, 0.045, 0.10), vec3(0.42, 0.16, 0.20), k);
            float s = vP.x * 0.9 + vP.y * 0.55 + dot(vN, vV) * 0.9;
            c += vec3(1.0, 0.82, 0.68) * (smoothstep(0.1, 0.0, abs(fract(s * 0.62) - 0.5) - 0.06) * 0.13 + smoothstep(0.03, 0.0, abs(fract(s * 0.62 + 0.2) - 0.5)) * 0.1);
            c += vec3(1.0, 0.62, 0.35) * exp(-dot(vP - vec2(0.0, 1.6), vP - vec2(0.0, 1.6)) * 2.2) * 0.22;
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    );
    for (const [x, z, yaw, w, h] of [[0, -1.02, 0, 0.98, 2.34], [-1.02, -0.72, 0.62, 0.8, 2.12], [1.02, -0.72, -0.62, 0.8, 2.12]]) {
      const g = new THREE.Group();
      const frame = arch(w, h, 0.055);
      frame.holes.push(arch(w, h, 0));
      const rim = new THREE.Mesh(keep(new THREE.ExtrudeGeometry(frame, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 18 })), gold);
      const pane = new THREE.Mesh(keep(new THREE.ShapeGeometry(arch(w, h, 0.01), 18)), glass);
      pane.position.z = 0.02;
      g.add(rim, pane);
      g.position.set(x, -0.1, z);
      g.rotation.y = yaw;
      root.add(g);
    }
    // flowers at the foot of the mirrors and along the rail
    const r = seeded(8);
    const beds = { marigold: new Bed("marigold", 200), rose: new Bed("rose", 200), leaf: new Bed("leaf", 90) };
    for (const [x, z, n] of [[-0.6, -0.86, 24], [0.6, -0.86, 24], [-1.4, -0.38, 22], [1.4, -0.38, 22]])
      for (let i = 0; i < n; i++) {
        const [a, e] = [i * 2.39996, 1 - (i / n) * 1.1];
        const c = Math.sqrt(Math.max(0, 1 - e * e));
        const d = [Math.cos(a) * c, e, Math.sin(a) * c];
        const kind = i % 3 ? "rose" : "marigold";
        beds[kind].add([x + d[0] * 0.17, -0.1 + d[1] * 0.19, z + d[2] * 0.17], 0.12 + r() * 0.03, kind === "rose" ? (i % 2 ? RED : PINK) : i % 2 ? YELLOW : ORANGE, d);
        if (i % 3 === 0) beds.leaf.hang([x + d[0] * 0.15, -0.04 + d[1] * 0.18, z + d[2] * 0.15], [Math.atan2(d[0], d[2]), 1.5 + r() * 0.6, (r() - 0.5) * 1.2], 0.2, GREEN);
      }
    for (const b of Object.values(beds)) root.add(b.done());
    // the rail, its ends, and lights along it
    put(new THREE.CylinderGeometry(0.024, 0.024, WIDE * 2 + 0.16, 16).rotateZ(Math.PI / 2).translate(0, TALL, 0.98), gold);
    for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.052, 20, 16).translate(s * (WIDE + 0.1), TALL, 0.98), gold);
    const bulbs = [];
    for (const [x, z, w, h, yaw] of [[0, -0.98, 0.98, 2.34, 0], [-1.0, -0.69, 0.8, 2.12, 0.62], [1.0, -0.69, 0.8, 2.12, -0.62]]) {
      const line = arch(w, h, 0.03).getSpacedPoints(46);
      line.forEach((q) => q.y > 0.05 && bulbs.push([x + q.x * Math.cos(yaw), q.y - 0.1, z + 0.06 - q.x * Math.sin(yaw)]));
    }
    const lights = fairy(bulbs, 0.075);
    root.add(lights);
    return { root, lights, beds, junk };
  }, []);
  useEffect(
    () => () => {
      Object.values(p.beds).forEach((b) => b.dispose());
      p.lights.geometry.dispose();
      p.lights.material.dispose();
      p.junk.forEach((x) => x.dispose());
    },
    [p],
  );
  useFrame((st) => (p.lights.material.uniforms.uT.value = st.clock.elapsedTime));
  return <primitive object={p.root} />;
}

/* ─── the curtain ──────────────────────────────────────────────────────── */
/** Two heavy halves on brass rings. `shut`: 0 drawn back, 1 closed. */
function velvet() {
  const uni = { uShut: { value: 0 }, uT: { value: 0 }, uMove: { value: 0 } };
  const make = (side) => {
    const g = new THREE.PlaneGeometry(1, 1, 110, 34);
    const m = new THREE.MeshPhysicalMaterial({ color: "#A3123C", roughness: 0.78, side: THREE.DoubleSide, sheen: 1, sheenRoughness: 0.42, sheenColor: new THREE.Color("#FF6F8E") });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uni);
      const place = `
        uniform float uShut, uT, uMove;
        varying vec3 vQ;
        vec3 hang(vec2 q) {
          // q.x: 0 at the outer end, 1 at the edge in the middle; q.y: 0 at the rail, 1 at the floor
          float wide = mix(0.3, ${(WIDE + 0.02).toFixed(3)}, uShut);
          float lag = uMove * 0.2 * q.y * q.x * sin(q.y * 2.6);
          float tie = (1.0 - uShut) * exp(-pow((q.y - 0.56) / 0.2, 2.0)) * 0.55;
          float along = q.x * wide * (1.0 - tie * 0.62) + (1.0 - uShut) * smoothstep(0.62, 1.0, q.y) * q.x * 0.07;
          float deep = mix(0.062, 0.036, uShut) * (0.45 + 0.55 * q.y) * (1.0 - tie * 0.5);
          float f = cos(q.x * 58.0) * deep + cos(q.x * 23.0 + 1.0) * deep * 0.35;
          float x = -${WIDE.toFixed(3)} + along + lag;
          float y = ${(TALL - 0.03).toFixed(3)} - q.y * ${(TALL + 0.07).toFixed(3)};
          return vec3(x * ${(-side).toFixed(1)} * -1.0, y, 0.98 + f + sin(uT * 0.8 + q.x * 5.0) * 0.008 * q.y);
        }`;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>\n${place}`)
        .replace(
          "#include <beginnormal_vertex>",
          `vec2 q0 = vec2(uv.x, 1.0 - uv.y);
           vec3 h0 = hang(q0);
           vec3 hx = hang(q0 + vec2(0.004, 0.0)) - h0;
           vec3 hy = hang(q0 + vec2(0.0, 0.01)) - h0;
           vec3 objectNormal = normalize(cross(hy, hx));
           vQ = vec3(q0, cos(q0.x * 58.0) * 0.5 + 0.5);`,
        )
        .replace("#include <begin_vertex>", "vec3 transformed = h0;");
      // darker between the folds, with a gold band near the floor
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vQ;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
           { float gild = smoothstep(0.937, 0.94, vQ.y) * smoothstep(0.978, 0.975, vQ.y) + smoothstep(0.92, 0.922, vQ.y) * smoothstep(0.928, 0.926, vQ.y);
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.5, 0.1), gild);
             diffuseColor.rgb *= mix(0.3, 1.18, smoothstep(0.0, 0.85, vQ.z)); }`,
        );
    };
    m.customProgramCacheKey = () => `tx-velvet${side}`;
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    return mesh;
  };
  const halves = [make(1), make(-1)];
  const RINGS = 12;
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.036, 0.006, 8, 22).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#EFB64A", metalness: 0.95, roughness: 0.25 }), RINGS * 2);
  rings.frustumCulled = false;
  const root = new THREE.Group();
  root.add(...halves, rings);
  const o = new THREE.Object3D();
  return {
    root,
    set(shut, move, t) {
      uni.uShut.value = shut;
      uni.uMove.value = move;
      uni.uT.value = t;
      const wide = mix(0.3, WIDE + 0.02, shut);
      for (let i = 0; i < RINGS; i++)
        [-1, 1].forEach((s, k) => {
          o.position.set(s * (WIDE - ((i + 0.3) / RINGS) * wide), TALL - 0.008, 0.98);
          o.updateMatrix();
          rings.setMatrixAt(i * 2 + k, o.matrix);
        });
      rings.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const m of [...halves, rings]) {
        m.geometry.dispose();
        m.material.dispose();
      }
      rings.dispose();
    },
  };
}

/* ─── the tape measure ─────────────────────────────────────────────────── */
// where each part sits, and how far out from the clothes the tape runs
const ZONES = {
  woman: { shoulders: 1.36, back: 1.27, arms: 1.24, waist: 1.045, hips: 0.9, legs: 0.62 },
  man: { shoulders: 1.43, back: 1.33, arms: 1.3, waist: 1.09, hips: 0.95, legs: 0.66 },
};
const NU = 120;
function tape(map) {
  const g = sheet(NU, 1, () => [0, 0, 0, 0, 0]);
  g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.5, side: THREE.DoubleSide, emissive: "#6A4A00", emissiveIntensity: 0.35 });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const end = new THREE.Vector3();
  return {
    mesh,
    end,
    /** Wraps it round `surf` at a height, with both ends hanging in front. */
    wrap(surf, y, open) {
      const p = g.attributes.position;
      const uv = g.attributes.uv;
      const wide = 0.017;
      let run = 0;
      let [px, pz] = [0, 0];
      for (let i = 0; i <= NU; i++) {
        const k = i / NU;
        // once round from the front, and a little further, sloping down where it crosses
        const th = 0.24 + k * open * (TAU + 0.3);
        const over = smooth(k * open, 0.955, 1);
        const yy = y + 0.018 * Math.cos(th - 0.24) - over * 0.03;
        const r = surf(yy, th) + 0.012 + over * 0.012;
        const [x, z] = [AXIS + Math.cos(th) * r, Math.sin(th) * r];
        if (i) run += Math.hypot(x - px, z - pz);
        [px, pz] = [x, z];
        for (const [row, s] of [[0, 1], [1, -1]]) {
          const n = row * (NU + 1) + i;
          p.setXYZ(n, x, yy + s * wide, z);
          uv.setXY(n, run / 0.64, row ? 0 : 1);
        }
        if (i === NU) end.set(x, yy, z);
      }
      p.needsUpdate = uv.needsUpdate = true;
      g.computeVertexNormals();
    },
    dispose() {
      g.dispose();
      m.dispose();
      map.dispose();
    },
  };
}

/* ─── who is inside ────────────────────────────────────────────────────── */
const BEHIND = 2.6; // how far they turn to show their back
function Fitting({ first, wear, zone, marks, onFail }) {
  const ahead = useAhead();
  const gl = useThree((s) => s.gl);
  const { camera, size } = useThree();
  const p = useMemo(() => {
    const root = new THREE.Group();
    const spin = new THREE.Group();
    const drape = velvet();
    const strip = tape(tapeCloth());
    spin.add(strip.mesh);
    root.add(spin, drape.root);
    return { root, spin, drape, strip };
  }, []);
  // each outfit is made once, behind the curtain, and kept
  const kept = useRef({});
  const on = useRef(null);
  const show = (id) => {
    if (on.current) p.spin.remove(on.current.root);
    on.current = kept.current[id];
    p.spin.add(on.current.root);
  };
  if (!on.current) {
    kept.current[first.wear] = first.person;
    show(first.wear);
  }
  useEffect(
    () => () => {
      Object.values(kept.current).forEach((d) => d.dispose());
      kept.current = {};
      p.drape.dispose();
      p.strip.dispose();
    },
    [p],
  );
  const want = useRef(wear);
  const s = useRef({ shut: 0, v: 0, phase: "open", now: first.wear, turn: 0.5, spin: 0, held: null, y: null, tape: 0, wait: 0, frame: 0 });
  useEffect(() => {
    want.current = wear;
    if (wear !== s.current.now) s.current.phase = "closing";
  }, [wear]);
  // dragging turns them; up and down still scrolls the page
  useEffect(() => {
    const el = gl.domElement;
    const q = s.current;
    const down = (e) => (q.held = { x: e.clientX, from: q.turn });
    const move = (e) => {
      if (!q.held) return;
      const to = q.held.from + (e.clientX - q.held.x) * 0.011;
      q.spin = clamp((to - q.turn) * 24, -5, 5);
      q.turn = to;
    };
    const up = () => (q.held = null);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const q = s.current;
    const id = want.current;
    // the curtain closes, whoever is inside changes, and it opens again
    const goal = q.phase === "open" ? 0 : 1;
    q.v += ((goal - q.shut) * 34 - q.v * 9.5) * dt;
    q.shut = clamp(q.shut + q.v * dt, 0, 1.0);
    if (q.phase === "closing" && q.shut > 0.985) {
      q.phase = "changing";
      const done = () => {
        if (want.current !== id) return void (q.phase = "closing");
        show(id);
        q.now = id;
        q.turn = 0.5;
        q.spin = 0;
        q.y = null;
        q.tape = 0;
        q.wait = 0.25;
        q.phase = "changed";
        q.frame = 0;
      };
      if (kept.current[id]) done();
      else
        loadPerson(WEARS[id])
          .then((who) => inSteps(dressing(who, id, {}, ahead), () => !!p.root.parent))
          .then((made) => {
            if (!made || !p.root.parent) return;
            kept.current[id] = made;
            // the new cloth is prepared before the curtain opens
            p.spin.add(kept.current[id].root);
            const ready = gl.compileAsync?.(st.scene, camera) ?? Promise.resolve();
            p.spin.remove(kept.current[id].root);
            return ready.then(done);
          })
          .catch(onFail);
    }
    if (q.phase === "changed" && (q.wait -= dt) < 0) q.phase = q.now === want.current ? "open" : "closing";
    p.drape.set(q.shut, clamp(q.v * 0.32, -0.5, 0.5), t);

    // turning by themselves, a bit to each side of facing you
    const rest = zone === "back" && q.phase === "open" ? BEHIND + 0.22 * Math.sin(t * 0.6) : 0.5 * Math.sin(t * 0.42);
    if (!q.held) {
      q.turn += q.spin * dt;
      q.spin = ease(q.spin, 0, dt, 1.6);
      if (Math.abs(q.spin) < 0.4) {
        const near = Math.round((q.turn - rest) / TAU) * TAU + rest;
        q.turn = ease(q.turn, near, dt, 1.5);
      }
    }
    p.spin.rotation.y = -Math.PI / 2 + q.turn;
    const d = on.current;
    d.tick(t, dt, q.turn);

    // the tape goes round the part this move works on
    const y = ZONES[WEARS[q.now]][zone];
    q.tape = ease(q.tape, y && q.shut < 0.2 ? 1 : 0, dt, y ? 2.4 : 6);
    if (y) q.y = q.y === null ? y : ease(q.y, y, dt, 4);
    p.strip.mesh.visible = q.tape > 0.02 && q.y !== null;
    if (p.strip.mesh.visible) p.strip.wrap(q.now === "lehenga" || q.now === "saree" ? (a, b) => Math.max(d.surf(a, b), d.fall?.(a, b) ?? 0) : d.surf, q.y, smooth(q.tape, 0, 0.96));
    if (marks?.current?.tape) {
      v.set(0, q.y ?? 1.2, 0).applyMatrix4(p.spin.matrixWorld);
      v.x += 0.34;
      v.z += 0.1;
      v.project(camera);
      marks.current.tape(((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height, smooth(q.tape, 0.6, 0.95));
    }
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = q.frame++ % 2 === 0;
  });
  return <primitive object={p.root} />;
}

/** The first outfit is made before anything is shown. */
function First({ state, onMade, onFail }) {
  const ahead = useAhead();
  const [first, setFirst] = useState(null);
  const tell = useRef({});
  tell.current = { onMade, onFail };
  const start = useRef(state.wear);
  useEffect(() => {
    let on = true;
    const wear = start.current;
    loadPerson(WEARS[wear])
      .then((who) => on && inSteps(dressing(who, wear, {}, ahead), () => on))
      .then((person) => on && setFirst({ wear, person }))
      .catch(() => on && tell.current.onFail?.());
    return () => {
      on = false;
    };
  }, [ahead]);
  useEffect(() => {
    if (first) tell.current.onMade();
  }, [first]);
  return first && <Fitting first={first} wear={state.wear} zone={state.zone} marks={state.marks} onFail={onFail} />;
}

export default function OutfitScene({ state, ...rest }) {
  const [whole, setWhole] = useState(false);
  return (
    <Shell {...rest} look={LOOK} fov={26} env={0.5} shadows whole={whole}>
      <directionalLight position={[1.8, 4.6, 4.6]} intensity={2.5} color="#FFEBD2" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-1.4} shadow-camera-right={1.4} shadow-camera-top={2} shadow-camera-bottom={-1.4} shadow-camera-near={2} shadow-camera-far={10} shadow-bias={-0.0004} shadow-normalBias={0.016} />
      <directionalLight position={[-3.2, 2.6, -1.4]} intensity={1.7} color="#FF86A2" />
      <Room />
      <First state={state} onMade={() => setWhole(true)} onFail={rest.onFallback} />
    </Shell>
  );
}
