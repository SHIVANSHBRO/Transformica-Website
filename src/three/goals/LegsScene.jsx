// "Same kilos, two different legs" on /glp-1: two men in glass from the hips
// down, each on a scale that shows the same loss. The muscle is inside, and the
// fat is an amber layer over the skin. As the kilos go, one keeps his muscle.
//   state.kg: kilos lost, 0 to 15
//   state.marks: functions, by leg, given where its label belongs
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { arms, beLike, standingLegs, trunk } from "../../app/formScan.js";
import { makeGlowTexture } from "../materials.js";
import { GlassFigure, useFigure } from "./glass.jsx";
import { box, kit, rod } from "./kit.js";
import { fibreGeometry, musclesOf } from "./muscles.js";
import { Shell, ease, useModels, useTurn } from "./shell.jsx";

const FOV = 22;
const LOOK = { at: [0, 0.8, 4], to: [0, 0.45, 0] };
const MOST = 15;
const APART = 0.33; // how far each stands from the middle
const THICK = 0.052; // the fat before, at its deepest
const mix = THREE.MathUtils.lerp;
const smooth = THREE.MathUtils.smoothstep;
const MODELS = { fibre: fibreGeometry };

const LOOKS = {
  skin: { deep: "#0E5C70", rim: "#A9F3FF", base: 0.08 },
  top: { deep: "#123A66", rim: "#7FD6F5", base: 0.1 },
  bottom: { deep: "#0F3F5C", rim: "#8FE2F5", base: 0.1 },
  shoes: { deep: "#EAF9FC", rim: "#FFFFFF", base: 0.82 },
  hair: { deep: "#0B2A3C", rim: "#5FB9D0", base: 0.7 },
  brows: { deep: "#0B2A3C", rim: "#0B2A3C", base: 0 },
  eyes: { deep: "#DFF9FF", rim: "#DFF9FF", base: 0.3 },
  shine: 0.7,
};

function standing() {
  beLike("man");
  const legs = standingLegs(1, 1.5, 0.125);
  const t = trunk(legs.hip, 0, 0);
  const c = t.chest;
  // arms folded, up out of the picture
  return { ...legs, ...t, ...arms(t, (s) => [c[0] + 0.24, c[1] - 0.05, s * -0.04], (s) => [-0.2, -0.6, s]) };
}

/* ─── the fat: a second skin, thicker where legs carry it ─────────────── */
const COAT_V = `
#include <common>
#include <skinning_pars_vertex>
uniform float uThick; uniform float uTime;
varying vec3 vN; varying vec3 vE; varying vec3 vP; varying float vK;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  // most round the hips and thighs, a little on the calves, none at the knees and feet; thin where the legs face each other
  float y = position.y;
  float where = smoothstep(0.52, 0.72, y) + 0.42 * smoothstep(0.17, 0.3, y) * (1.0 - smoothstep(0.38, 0.47, y));
  float inner = clamp(-objectNormal.z * sign(position.z), 0.0, 1.0) * (1.0 - smoothstep(0.78, 0.9, y));
  vK = where * (1.0 - 0.62 * inner);
  vec3 p0 = position;
  float lumps = 0.86 + 0.14 * sin(p0.y * 46.0 + sin(p0.z * 38.0) * 1.6) * sin(p0.x * 41.0 + p0.z * 33.0);
  transformed += objectNormal * uThick * vK * lumps * (1.0 + 0.02 * sin(uTime * 1.4 + y * 9.0));
  #include <defaultnormal_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vN = normalize(transformedNormal); vE = -mvPosition.xyz; vP = p0;
}`;
const COAT_F = `
varying vec3 vN; varying vec3 vE; varying vec3 vP; varying float vK;
uniform vec3 uDeep; uniform vec3 uRim; uniform float uBase; uniform float uFade; uniform float uCells;
vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
void main(){
  vec3 n = normalize(vN); vec3 e = normalize(vE);
  if (dot(n, e) < 0.0) n = -n;
  float f = pow(1.0 - clamp(dot(n, e), 0.0, 1.0), 2.0);
  float shine = pow(clamp(dot(n, normalize(normalize(vec3(-0.45, 0.62, 0.64)) + e)), 0.0, 1.0), 46.0);
  float rim = f; float cells = 0.0;
  if (uCells > 0.5) {
    // fat cells, packed close: bright inside, a paler wall between two
    vec3 q = vP * 98.0; vec3 id = floor(q); vec3 w = fract(q);
    float a = 9.0; float b = 9.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 o = vec3(float(x), float(y), float(z)); vec3 r = o + 0.15 + 0.7 * h3(id + o) - w; float d = dot(r, r);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    cells = 1.0 - smoothstep(0.1, 0.62, sqrt(a)); // round and soft, like beads under honey
  }
  vec3 c = uDeep * (0.82 + 0.3 * cells) + uRim * (rim * 1.05 + cells * 0.16) + vec3(1.0, 0.95, 0.85) * shine * 0.55;
  float alpha = (uBase * (0.86 + 0.34 * cells) + rim * 0.72 + shine * 0.4) * uFade * smoothstep(0.02, 0.2, vK);
  gl_FragColor = vec4(c, clamp(alpha, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const coat = ({ deep, rim, base, cells }) =>
  new THREE.ShaderMaterial({
    vertexShader: COAT_V,
    fragmentShader: COAT_F,
    transparent: true,
    depthWrite: false,
    uniforms: { uThick: { value: 0 }, uTime: { value: 0 }, uFade: { value: 1 }, uCells: { value: cells ? 1 : 0 }, uDeep: { value: new THREE.Color(deep) }, uRim: { value: new THREE.Color(rim) }, uBase: { value: base } },
  });

/* ─── the scales ──────────────────────────────────────────────────────── */
const makeDisplay = () => {
  const c = document.createElement("canvas");
  [c.width, c.height] = [320, 128];
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  let last = null;
  return {
    t,
    show(kg) {
      const text = `${kg > 0.04 ? "−" : ""}${kg.toFixed(1)}`;
      if (text === last) return;
      last = text;
      const g = c.getContext("2d");
      g.fillStyle = "#04161F";
      g.fillRect(0, 0, 320, 128);
      g.fillStyle = "#8CF5F0";
      g.textBaseline = "middle";
      g.textAlign = "right";
      g.font = '700 78px "Sora Variable", Sora, sans-serif';
      g.fillText(text, 226, 69);
      g.textAlign = "left";
      g.font = '600 40px "Sora Variable", Sora, sans-serif';
      g.fillText("kg", 238, 82);
      t.needsUpdate = true;
    },
  };
};

const DECK = 0.042; // how thick a scale is
const FACE = [0, -0.004, 0.292]; // its display, tipped towards the reader
const TIP = 0.95;

/** A glass bathroom scale, and what lies between the two. */
function buildScale(strong) {
  const k = kit({
    top: new THREE.MeshPhysicalMaterial({ color: "#CFEAF1", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }),
    rim: new THREE.MeshPhysicalMaterial({ color: "#8FB2BF", roughness: 0.28, metalness: 0.75 }),
    pad: new THREE.MeshStandardMaterial({ color: "#9CC3CE", roughness: 0.7 }),
    iron: new THREE.MeshPhysicalMaterial({ color: "#22384A", roughness: 0.4, metalness: 0.35, clearcoat: 0.6 }),
    steel: new THREE.MeshPhysicalMaterial({ color: "#D7E2E8", roughness: 0.25, metalness: 0.9 }),
    band: new THREE.MeshPhysicalMaterial({ color: "#3FE0D0", roughness: 0.4, clearcoat: 0.5 }),
    shell: new THREE.MeshPhysicalMaterial({ color: "#F2CFA9", roughness: 0.5, clearcoat: 0.3 }),
    curd: new THREE.MeshPhysicalMaterial({ color: "#FFF8EA", roughness: 0.5, clearcoat: 0.4 }),
  });
  k.put("top", box(0.44, 0.022, 0.4, 0.011, 6), [0, -0.011, 0.05]);
  k.put("rim", box(0.43, 0.014, 0.39, 0.006, 3), [0, -0.029, 0.05]);
  for (const s of [1, -1]) {
    k.put("pad", box(0.115, 0.004, 0.3, 0.05, 6), [s * 0.125, 0.001, 0.045]);
    for (const z of [-0.12, 0.21]) k.put("iron", rod(0.016, 0.016, 24), [s * 0.18, -0.039, z], [0, 0, 0], [1, 0.008, 1]);
  }
  k.put("iron", box(0.212, 0.018, 0.094, 0.009, 5), FACE, [TIP, 0, 0]);
  if (strong) {
    // a dumbbell, two eggs and some paneer
    const [x, y, z] = [-0.285, -DECK + 0.036, 0.13];
    for (const s of [1, -1]) {
      k.put("iron", new THREE.CylinderGeometry(0.04, 0.04, 0.05, 6), [x, y, z + s * 0.062], [Math.PI / 2, Math.PI / 6, 0]);
      k.put("band", rod(0.024, 0.024, 32), [x, y, z + s * 0.088], [Math.PI / 2, 0, 0], [1, 0.003, 1]);
    }
    k.put("steel", rod(0.0085, 0.0085, 20), [x, y, z], [Math.PI / 2, 0, 0], [1, 0.09, 1]);
    for (const [ex, ez, a] of [[-0.27, 0.31, 0.4], [-0.325, 0.335, -0.7]]) k.put("shell", new THREE.SphereGeometry(0.021, 28, 20).scale(1.3, 0.96, 0.96), [ex, -DECK + 0.02, ez], [0, a, 0]);
  }
  return k.done();
}

function Man({ strong, kg, marks, shared, turn }) {
  const { shape, geo, pose, muscles } = shared;
  const { camera, size } = useThree();
  const x = strong ? APART : -APART;
  const scale = useMemo(() => buildScale(strong), [strong]);
  const display = useMemo(() => makeDisplay(), []);
  const mats = useMemo(
    () => ({
      face: new THREE.MeshBasicMaterial({ map: display.t, toneMapped: false }),
      muscle: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.28, emissive: "#5A0A12", emissiveIntensity: 0.35 }),
      fat: coat({ deep: "#F2A52E", rim: "#FFE2A0", base: 0.36, cells: true }),
      before: coat({ deep: "#7FD6F5", rim: "#CFF6FF", base: 0 }),
    }),
    [display],
  );
  const coats = useMemo(() => [mats.fat, mats.before], [mats]);
  useEffect(
    () => () => {
      scale.dispose();
      display.t.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    },
    [scale, display, mats],
  );
  const body = useRef();
  const fibres = useRef();
  const now = useRef(0);
  const q = useMemo(() => ({ m: new THREE.Matrix4(), s: new THREE.Vector3(), p: new THREE.Vector3(), c: new THREE.Color(), pale: new THREE.Color("#D9B4AE") }), []);
  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    now.current = ease(now.current, kg, dt, 3.4);
    const k = now.current / MOST;
    display.show(now.current);
    // drawn larger than life: the page says so
    const m = strong ? 1.12 - 0.02 * k : 1.12 - 0.6 * k;
    const pulse = strong ? k * (0.14 + 0.14 * Math.sin(t * 2.2)) : 0;
    muscles.forEach((u, i) => {
      fibres.current.setMatrixAt(i, q.m.compose(u.at, u.turn, q.s.set(u.size.x, u.size.y * m, u.size.z * m)));
      fibres.current.setColorAt(i, q.c.setScalar(1.12 + pulse).lerp(q.pale, strong ? 0 : k * 0.6));
    });
    fibres.current.instanceMatrix.needsUpdate = true;
    fibres.current.instanceColor.needsUpdate = true;
    const thick = mix(THICK, strong ? 0.007 : 0.02, k);
    mats.fat.uniforms.uThick.value = thick;
    mats.fat.uniforms.uTime.value = t;
    mats.fat.uniforms.uFade.value = 1 - (strong ? 0.42 : 0.24) * k;
    mats.before.uniforms.uThick.value = THICK;
    mats.before.uniforms.uFade.value = 0.5 * smooth(k, 0.04, 0.3);
    body.current.rotation.y = turn.current + (strong ? -0.1 : 0.1);
    const el = marks?.current?.[strong ? "strong" : "diet"];
    if (el) {
      q.p.set(x, 0.945, 0).project(camera);
      el((q.p.x * 0.5 + 0.5) * size.width, (0.5 - q.p.y * 0.5) * size.height);
    }
  });
  const drive = useMemo(
    () => (u) => {
      u.uWindow.value.set(0.05, 0.62, 0, 1.4);
      u.uOpen.value = 0.9;
    },
    [],
  );
  return (
    <group position={[x, 0, 0]}>
      <primitive object={scale.root} />
      <mesh material={mats.face} position={[0, FACE[1] + Math.cos(TIP) * 0.0096, FACE[2] + Math.sin(TIP) * 0.0096]} rotation={[TIP - Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.185, 0.074]} />
      </mesh>
      <group ref={body}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <instancedMesh ref={fibres} args={[geo.fibre, mats.muscle, muscles.length]} frustumCulled={false} />
          <GlassFigure shape={shape} looks={LOOKS} pose={pose} hands="easy" drive={drive} coats={coats} />
        </group>
      </group>
    </group>
  );
}

function Pair({ state, shape, models }) {
  const { camera, size } = useThree();
  const drag = useTurn(1.1);
  const turn = useRef(0);
  const shade = useMemo(() => makeGlowTexture(), []);
  const shared = useMemo(() => {
    const pose = standing();
    return { shape, geo: models, pose, muscles: musclesOf(pose, "legs") };
  }, [shape, models]);
  const floor = useMemo(() => new THREE.MeshBasicMaterial({ map: shade, color: "#38C6DA", transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }), [shade]);
  useEffect(() => () => [shade, floor].forEach((x) => x.dispose()), [shade, floor]);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    turn.current = Math.sin(t * 0.5) * 0.24 + st.pointer.x * 0.2 + drag.current;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const far = Math.max(1.16 / 2 / tan, 1.3 / 2 / (tan * (size.width / size.height)));
    camera.position.set(0, 0.44 + far * 0.2, far * 0.985);
    camera.lookAt(0, 0.44, 0);
    camera.updateMatrixWorld();
  });
  return (
    <>
      {[-APART, APART].map((x) => (
        <mesh key={x} material={floor} rotation={[-Math.PI / 2, 0, 0]} position={[x, -DECK - 0.002, 0.06]} scale={[1.1, 1.0, 1]}>
          <planeGeometry />
        </mesh>
      ))}
      <Man kg={state.kg} marks={state.marks} shared={shared} turn={turn} />
      <Man strong kg={state.kg} marks={state.marks} shared={shared} turn={turn} />
    </>
  );
}

export default function LegsScene({ state, onReady, onFallback, ...rest }) {
  const shape = useFigure("man", onFallback);
  const models = useModels(MODELS);
  if (!shape || !models) return null;
  return (
    <Shell {...rest} onReady={onReady} onFallback={onFallback} look={LOOK} fov={FOV} env={0.6}>
      <directionalLight position={[-2, 3, 4]} intensity={2.4} />
      <directionalLight position={[3, 1, -2]} intensity={2} color="#7FE0FF" />
      <Pair state={state} shape={shape} models={models} />
    </Shell>
  );
}
