// /wedding: a walk to the day. Every arch is one week, its flowers in the colour
// of that part of the plan, with the week and its date on a plate. The mandap
// waits, lit, at the end.
//   state.weeks: 1–52    state.at: 0 today, then the week whose arch is in front of you, up to weeks
//   state.parts: [{ id, w }], how the weeks are split    state.start: today, in ms
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Loom, TAU, flower, mango } from "./dress.js";
import { Bed, GREEN, ORANGE, PINK, RED, WHITE, YELLOW, petal } from "./flowers.js";
import { STEP, buildMandap, fairy, flames } from "./mandap.js";
import { Shell, ease, seeded, useTurn } from "./shell.jsx";

const LOOK = { at: [0, 1.5, 2], to: [0, 1.4, -4] };
const S = 2.5; // between two arches
const P = 9; // arches in sight
const HALF = 1.28; // half an arch's width
const POST = 1.42; // where its curve begins
const mix = (a, b, t) => a + (b - a) * t;
const smooth = THREE.MathUtils.smoothstep;
const LILAC = ["#A66BD0", "#BE8CE4", "#8A52B8", "#E3C8F5"];
const INKS = { base: LILAC, lean: [...RED, ...PINK], hold: ORANGE, week: [...YELLOW, ...WHITE.slice(0, 2)] };
const FOG = "#3B1033";

const partOf = (parts, k) => {
  let n = 0;
  for (const p of parts) if (k <= (n += p.w)) return p.id;
  return parts[parts.length - 1].id;
};

/** Places along an arch: up one side, over the top, down the other. */
const BOW = (() => {
  const long = POST * 2 + Math.PI * HALF;
  const n = 58;
  return Array.from({ length: n }, (_, i) => {
    let d = ((i + 0.5) / n) * long;
    if (d < POST) return { x: -HALF, y: d, out: [-1, 0] };
    d -= POST;
    if (d < Math.PI * HALF) {
      const a = Math.PI - d / HALF;
      return { x: Math.cos(a) * HALF, y: POST + Math.sin(a) * HALF, out: [Math.cos(a), Math.sin(a)] };
    }
    return { x: HALF, y: POST - (d - Math.PI * HALF), out: [1, 0] };
  });
})();

/** Flowers open as you come near. */
function opens(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       { float away = cameraPosition.z - (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).z;
         transformed *= mix(1.0, 0.52, smoothstep(3.2, 8.5, away)); }`,
    );
  };
  mat.customProgramCacheKey = () => "tx-opens";
}

function runner() {
  const [w, h] = [512, 1024];
  const L = new Loom(w, h, "#6A0A28", { rough: 0.95 });
  L.wash("#7E0F2E", 60, 0, w - 120, h);
  L.thread((g) => {
    for (const x of [10, 26, 60, w - 60, w - 26, w - 10]) g.fillRect(x - 3, 0, 6, h);
    for (let i = 0; i < 16; i++) for (const x of [43, w - 43]) flower(g, x, 32 + i * 64, 14, 6);
    for (const y of [256, 768]) {
      flower(g, w / 2, y, 54, 10);
      for (let i = 0; i < 12; i++) flower(g, w / 2 + Math.cos((i / 12) * TAU) * 92, y + Math.sin((i / 12) * TAU) * 92, 15, 5, i);
    }
    for (const [x, y, s] of [[130, 512, 1], [w - 130, 512, -1], [130, 0, 1], [w - 130, 0, -1], [130, h, 1], [w - 130, h, -1]]) mango(g, x, y, 56, 0, s);
  }, { metal: 0.55, rough: 0.55 });
  return L.done("both");
}

/** The plate on an arch: which week it is, and its last day. */
function plate() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return {
    map,
    write(week, date, last) {
      g.fillStyle = last ? "#FFC83D" : "#FFF6E6";
      g.fillRect(0, 0, 256, 256);
      g.textAlign = "center";
      g.fillStyle = "#7A1236";
      g.font = "600 34px Sora, sans-serif";
      g.fillText(last ? "The" : "Week", 128, 66);
      g.font = `600 ${last ? 82 : 112}px Sora, sans-serif`;
      g.fillText(last ? "day" : week, 128, last ? 144 : 164);
      g.font = "700 30px Manrope, sans-serif";
      g.fillStyle = "#5B3A2A";
      g.fillText(date, 128, 210);
      map.needsUpdate = true;
    },
  };
}
const day = (ms) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** A tall brass oil lamp. */
const samai = () => new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.13, 0.018], [0.06, 0.05], [0.028, 0.1], [0.022, 0.2], [0.034, 0.22], [0.022, 0.25], [0.018, 0.62], [0.032, 0.65], [0.018, 0.68], [0.018, 0.82], [0.06, 0.855], [0.105, 0.885], [0.1, 0.892], [0.03, 0.875], [0.012, 0.88], [0.012, 0.95], [0.02, 0.965], [0, 1.0]].map(([x, y]) => new THREE.Vector2(x, y)), 26);

function Walk({ state }) {
  const { camera, size } = useThree();
  const live = useRef(state);
  live.current = state;
  const turn = useTurn(0.35);
  const p = useMemo(() => {
    const root = new THREE.Group();
    const junk = [];
    const keep = (x) => (junk.push(x), x);
    const near = new THREE.Group(); // everything that repeats with the arches
    root.add(near);
    const add = (g, m, to = near) => {
      const mesh = new THREE.Mesh(keep(g), m);
      mesh.frustumCulled = false;
      to.add(mesh);
      return mesh;
    };
    const gold = keep(new THREE.MeshStandardMaterial({ color: "#EFB64A", metalness: 0.95, roughness: 0.28 }));
    const r = seeded(19);

    // the arches
    const bow = new Bed("marigold", P * BOW.length);
    const buds = new Bed("rose", P * 28);
    const leaves = new Bed("leaf", P * 30);
    for (const b of [bow, buds, leaves]) opens(b.mesh.material);
    const rails = [];
    for (let j = 0; j < P; j++) {
      const z = -(j + 1) * S;
      BOW.forEach((b, i) => {
        const d = [b.out[0] * 0.5 + (r() - 0.5) * 0.7, b.out[1] * 0.5 + (r() - 0.5) * 0.5, 1];
        bow.add([b.x + (r() - 0.5) * 0.05, b.y, z + (r() - 0.5) * 0.08], 0.17 + r() * 0.05, "#fff", d);
        if (i % 2 === 0 && buds.n < (j + 1) * 28) buds.add([b.x + b.out[0] * 0.09 * (i % 4 ? 1 : -1), b.y + b.out[1] * 0.09 * (i % 4 ? 1 : -1), z + 0.06], 0.14 + r() * 0.05, "#fff", [d[0], d[1], 1]);
        if (i % 2 && leaves.n < (j + 1) * 28) leaves.hang([b.x + b.out[0] * 0.08, b.y + b.out[1] * 0.08, z], [(r() - 0.5) * 1.6, 0.3 + r() * 0.8, Math.atan2(b.out[0], -b.out[1]) + (r() - 0.5) * 1.1], 0.24 + r() * 0.08, GREEN);
      });
    }
    // the hoop under the flowers
    const line = new THREE.CatmullRomCurve3(BOW.filter((_, i) => i % 3 === 0 || i === BOW.length - 1).map((b) => new THREE.Vector3(b.x, b.y, 0)));
    rails.push(new THREE.TubeGeometry(line, 40, 0.022, 6).toNonIndexed());
    for (const s of [-1, 1]) rails.push(new THREE.CylinderGeometry(0.14, 0.17, 0.07, 20).toNonIndexed().translate(s * HALF, 0.035, 0));
    const hoops = new THREE.InstancedMesh(keep(mergeGeometries(rails)), gold, P);
    rails.forEach((g) => g.dispose());
    hoops.frustumCulled = false;
    near.add(hoops);
    for (const b of [bow, buds, leaves]) near.add(b.done());

    // brass lamps between them, and flowers along the carpet
    const lamp = new THREE.InstancedMesh(keep(samai()), gold, P * 2);
    lamp.frustumCulled = false;
    const lit = flames(P * 2);
    const o = new THREE.Object3D();
    const edge = new Bed("marigold", P * 26);
    opens(edge.mesh.material);
    for (let j = 0; j < P; j++) {
      o.position.set(0, 0, -(j + 1) * S);
      o.updateMatrix();
      hoops.setMatrixAt(j, o.matrix);
      [-1, 1].forEach((s, k) => {
        o.position.set(s * 1.24, 0, -(j + 0.5) * S);
        o.updateMatrix();
        lamp.setMatrixAt(j * 2 + k, o.matrix);
        lit.spot.setXYZW(j * 2 + k, s * 1.24, 1.0, -(j + 0.5) * S, 0.2);
        for (let i = 0; i < 13; i++) edge.add([s * (0.98 + (r() - 0.5) * 0.05), 0.045, -(j + (i + 0.5) / 13) * S], 0.12 + r() * 0.03, i % 3 ? ORANGE : YELLOW, [s * 0.3, 1, 0.5]);
      });
    }
    near.add(lamp, lit.mesh, edge.done());

    // bulbs strung from arch to arch, and a garden full of lights either side
    const bulbs = [];
    for (let j = 0; j < P; j++)
      for (const s of [-1, 1])
        for (let i = 0; i < 11; i++) {
          const k = i / 11;
          bulbs.push([s * (HALF + 0.06), 2.12 - 0.34 * Math.sin(Math.PI * k), -(j + k) * S]);
        }
    const strung = fairy(bulbs, 0.085);
    near.add(strung);
    const far = [];
    for (let i = 0; i < 210; i++) {
      const s = i % 2 ? 1 : -1;
      far.push([s * (2.4 + r() * 6), 0.2 + r() ** 1.6 * 4.2, -r() * P * S]);
    }
    const garden = fairy(far, 0.13, "#FF9E6B");
    near.add(garden);
    // trees wound with lights
    const boughs = [];
    for (let j = 0; j < P; j++)
      for (const s of [-1, 1]) {
        const [x, z, tall] = [s * (3.1 + r() * 1.3), -(j + 0.5) * S, 0.85 + r() * 0.4];
        for (let i = 0; i < 22; i++) boughs.push([x + Math.cos(i * 0.95) * 0.09, (i / 22) * 1.35 * tall, z + Math.sin(i * 0.95) * 0.09]);
        for (let i = 0; i < 44; i++) {
          const [a, e] = [i * 2.39996, 1 - (i / 44) * 1.75];
          const c = Math.sqrt(1 - e * e);
          boughs.push([x + Math.cos(a) * c * 0.78 * tall, (2.05 + e * 0.62) * tall, z + Math.sin(a) * c * 0.78 * tall]);
        }
      }
    const trees = fairy(boughs, 0.105, "#FFC98A");
    near.add(trees);

    // plates
    const disc = keep(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 48).rotateX(Math.PI / 2));
    const ring = keep(new THREE.TorusGeometry(0.3, 0.02, 10, 48));
    const chain = keep(mergeGeometries([-1, 1].map((s) => new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6).rotateZ(s * 0.32).translate(s * 0.13, 0.4, 0))));
    const face = keep(new THREE.CircleGeometry(0.285, 40));
    const plates = Array.from({ length: P }, () => {
      const art = plate();
      const g = new THREE.Group();
      const m = keep(new THREE.MeshStandardMaterial({ map: art.map, roughness: 0.6, emissive: "#ffffff", emissiveMap: art.map, emissiveIntensity: 0.22 }));
      const front = new THREE.Mesh(face, m);
      front.position.z = 0.017;
      g.add(new THREE.Mesh(disc, gold), new THREE.Mesh(ring, gold), new THREE.Mesh(chain, gold), front);
      keep(art.map);
      g.traverse((x) => (x.frustumCulled = false));
      root.add(g);
      return { g, art, k: -1, key: "" };
    });

    // the carpet and the ground
    const [map, orm] = runner();
    [map, orm].forEach(keep);
    const strip = add(new THREE.PlaneGeometry(1.92, 1).rotateX(-Math.PI / 2).translate(0, 0.006, -0.5), keep(new THREE.MeshStandardMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1, side: THREE.DoubleSide })), root);
    add(new THREE.PlaneGeometry(60, 90).rotateX(-Math.PI / 2).translate(0, -0.004, -30), keep(new THREE.MeshStandardMaterial({ color: "#2B0E26", roughness: 0.95 })));

    // loose petals, lying on the carpet and still falling
    const M = 150;
    const loose = new THREE.InstancedMesh(keep(petal()), keep(new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, emissive: "#5A1020", emissiveIntensity: 0.3 })), M);
    loose.frustumCulled = false;
    const inks = [...RED, ...PINK, ...ORANGE, ...WHITE];
    const c = new THREE.Color();
    const drift = Array.from({ length: M }, (_, i) => {
      loose.setColorAt(i, c.set(inks[Math.floor(r() * inks.length)]));
      return { x: (r() - 0.5) * 2, z: r() * 12, down: i % 3 > 0, at: r(), a: r() * 6.28, s: 0.04 + r() * 0.03, v: 0.6 + r() * 0.6 };
    });
    root.add(loose);

    // the evening sky, which goes along with you
    const sky = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(160, 110)),
      keep(
        new THREE.ShaderMaterial({
          depthWrite: false,
          fog: false,
          uniforms: { uEnd: { value: 0 } },
          vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: `varying vec2 vUv; uniform float uEnd;
            float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            void main() {
              float y = vUv.y * 110.0 - 55.0; float x = (vUv.x - 0.5) * 160.0;
              vec3 c = mix(vec3(0.0437, 0.0052, 0.0331), vec3(0.0065, 0.0012, 0.0108), smoothstep(0.0, 15.0, y));
              float g = exp(-(x * x * 0.012 + (y - 1.5) * (y - 1.5) * 0.045));
              c += vec3(0.62, 0.17, 0.07) * g * (0.42 + uEnd * 0.4);
              vec2 q = floor(vec2(x, y) * 3.2);
              float s = step(0.988, h(q)) * smoothstep(4.0, 11.0, y) * (0.35 + 0.65 * h(q + 3.0));
              vec2 f = fract(vec2(x, y) * 3.2) - 0.5;
              c += vec3(1.0, 0.9, 0.8) * s * smoothstep(0.32, 0.0, length(f));
              gl_FragColor = vec4(c, 1.0);
              #include <colorspace_fragment>
            }`,
        }),
      ),
    );
    sky.renderOrder = -5;
    sky.frustumCulled = false;
    root.add(sky);

    const mandap = buildMandap({ rich: false });
    mandap.root.scale.setScalar(1.12);
    root.add(mandap.root);
    const glow = new THREE.PointLight("#FFC27A", 5, 9, 1.4);
    root.add(glow);
    return { root, near, bow, buds, edge, leaves, hoops, lamp, lit, strung, garden, trees, plates, strip, map, orm, loose, drift, sky, mandap, glow, junk, o, c };
  }, []);
  useEffect(
    () => () => {
      p.mandap.dispose();
      for (const b of [p.bow, p.buds, p.edge, p.leaves]) b.dispose();
      p.hoops.dispose();
      p.lamp.dispose();
      for (const x of [p.lit.mesh, p.strung, p.garden, p.trees]) {
        x.geometry.dispose();
        x.material.dispose();
      }
      p.loose.dispose();
      p.junk.forEach((x) => x.dispose());
    },
    [p],
  );
  // the plates are written again once the site's own letters have loaded
  useEffect(() => {
    let on = true;
    Promise.all(["600 40px Sora", "700 30px Manrope"].map((f) => document.fonts?.load(f)))
      .then(() => {
        if (!on) return;
        p.plates.forEach((d) => (d.key = ""));
        s.current.key = "";
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [p]);
  const s = useRef({ at: null, key: "", end: null, step: 0, sway: 0 });
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const { weeks, at, parts, start } = live.current;
    const q = s.current;
    // where to stand: a little back today, then before each arch, and past them all on the day
    const to = at >= weeks ? weeks : at < 1 ? -0.1 : at - 1;
    if (q.at === null) q.at = to;
    const was = q.at;
    q.at = ease(q.at, to, dt, 2.6);
    if (Math.abs(q.at - to) < 0.002) q.at = to;
    const pace = Math.abs(q.at - was) / dt;
    q.end = q.end === null ? weeks : ease(q.end, weeks, dt, 3);
    const base = Math.min(weeks, Math.max(0, Math.floor(q.at + 1e-4)));
    const key = `${base}|${weeks}|${start}|${parts.map((x) => x.id + x.w).join()}`;
    if (key !== q.key) {
      q.key = key;
      p.near.position.z = -base * S;
      const seen = Math.max(0, Math.min(P, weeks - base));
      for (let j = 0; j < P; j++) {
        const k = base + 1 + j;
        const inks = INKS[partOf(parts, Math.min(k, weeks))];
        BOW.forEach((_, i) => p.bow.mesh.setColorAt(j * BOW.length + i, p.c.set(inks[(i * 7 + k) % inks.length])));
        for (let i = 0; i < 28; i++) p.buds.mesh.setColorAt(j * 28 + i, p.c.set(inks[(i * 5 + 2) % inks.length]));
      }
      p.bow.mesh.count = seen * BOW.length;
      p.buds.mesh.count = seen * 28;
      p.leaves.mesh.count = seen * 28;
      p.hoops.count = seen;
      const pairs = Math.min(P, seen + 1);
      p.lamp.count = p.lit.mesh.geometry.instanceCount = pairs * 2;
      p.edge.mesh.count = pairs * 26;
      p.strung.geometry.setDrawRange(0, seen * 22);
      p.bow.mesh.instanceColor.needsUpdate = p.buds.mesh.instanceColor.needsUpdate = true;
      p.plates.forEach((d, i) => {
        // each plate keeps its arch until you've walked past it
        const k = base + 1 + ((i - ((base + 1) % P) + P) % P);
        const words = `${k}|${start}|${weeks}`;
        d.g.visible = k <= weeks;
        if (d.key === words || k > weeks) return;
        d.key = words;
        d.g.position.set(0, 2.08, -k * S + 0.1);
        d.art.write(k, day(start + (k * 7 - (k === weeks ? 0 : 1)) * 86400000), k === weeks);
      });
    }
    const z = -q.at * S;
    const last = -(q.end * S + 4.9);
    p.mandap.root.position.set(0, STEP * 2.2, last);
    p.glow.position.set(0, 2.2, last + 1.2);
    p.strip.scale.z = q.end * S + 9;
    p.strip.position.z = 5;
    p.map.repeat.set(1, (q.end * S + 9) / 3.6);
    p.orm.repeat.copy(p.map.repeat);

    // a walk, not a slide: a little up and down while moving
    q.step += pace * dt * 5.2;
    const walk = Math.min(1, pace * 1.4);
    q.sway = ease(q.sway, turn.current + st.pointer.x * 0.05, dt, 3);
    const tall = size.width / size.height < 0.95;
    camera.fov = tall ? 59 : 52;
    // on wide screens the words stand on the left, so the path moves over
    const [w, h] = [size.width, size.height];
    if (tall) camera.clearViewOffset();
    else camera.setViewOffset(w, h, w * -0.075, 0, w, h);
    const arrive = smooth(q.at, weeks - 1, weeks);
    camera.position.set(Math.sin(q.step * 0.5) * 0.03 * walk + Math.sin(t * 0.3) * 0.025, 1.5 + Math.sin(q.step) * 0.025 * walk + arrive * 0.12, z + 1.75 + arrive * (tall ? 0.9 : -0.55));
    camera.lookAt(q.sway * -5, 1.42 + arrive * 0.1, z - 5);
    p.sky.position.set(0, 0, z - 40);
    p.sky.material.uniforms.uEnd.value = smooth(q.at, weeks - 8, weeks);

    p.drift.forEach((d, i) => {
      // the same dozen metres of petals, met again and again
      const rel = (((d.z + z) % 12) + 12) % 12;
      const zz = z + 1 - rel;
      const k = (d.at + t * d.v * 0.12) % 1;
      if (d.down) {
        p.o.position.set(d.x * 0.92, 0.014, zz);
        p.o.rotation.set(-1.5, 0, d.a);
      } else {
        p.o.position.set(d.x * 1.7 + Math.sin(t * 1.2 + d.a) * 0.12, 2.9 * (1 - k), zz);
        p.o.rotation.set(t * 1.4 + d.a, t * d.v, d.a);
      }
      p.o.scale.setScalar(d.s * (d.down ? 1 : Math.min(1, k * 10, (1 - k) * 12)));
      p.o.updateMatrix();
      p.loose.setMatrixAt(i, p.o.matrix);
    });
    p.loose.instanceMatrix.needsUpdate = true;
    p.lit.tick(t);
    for (const x of [p.strung, p.garden, p.trees]) x.material.uniforms.uT.value = t;
    p.mandap.tick(t);
  });
  return <primitive object={p.root} />;
}

export default function AisleScene({ state, ...rest }) {
  return (
    <Shell {...rest} look={LOOK} fov={52} env={0.32}>
      <fog attach="fog" args={[FOG, 7, 24]} />
      <directionalLight position={[1.5, 4, 6]} intensity={2.1} color="#FFDDB8" />
      <directionalLight position={[-3, 3, -5]} intensity={1.5} color="#FF7FA0" />
      <Walk state={state} />
    </Shell>
  );
}
