// The site's steel thali on /pcos: a usual lunch that turns into a steadier
// one, dish by dish, with the rise in blood sugar standing behind it as a
// glass hill. The hill is a sketch of the direction, not a reading.
//   state.on: which of "carbs" | "protein" | "order" | "walk" are switched on
//   state.level: how high the hill stands, 1 (usual lunch) … 0
//   state.dish: the dish that's lifted, or null    state.pick: called with a tapped dish
//   state.marks: functions given where the hill's labels belong
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Katori, Rice, Roti, Salad, makeShadowTexture, makeTextures, plateGeometry, steelProps } from "../ThaliScene.jsx";
import { Shell, ease, spring, useTurn } from "./shell.jsx";

const FOV = 27;
const LOOK = { at: [0, 5, 7], to: [0, 0, 0] };
const at = (deg) => [Math.cos((deg * Math.PI) / 180) * 1.36, Math.sin((deg * Math.PI) / 180) * 1.36];
const PLACE = { dal: at(-150), sabzi: at(-90), curd: at(-30), rice: [-0.78, 0.86], roti: [0.84, 0.84], salad: [0, 0] };
const ORDER = { salad: 1, sabzi: 1, dal: 2, curd: 2, rice: 3, roti: 3 };
const RADIUS = { dal: 0.6, sabzi: 0.6, curd: 0.6, rice: 0.72, roti: 0.72, salad: 0.56 };
const MINT = new THREE.Color("#17C98F");
const PINK = new THREE.Color("#F0457F");

/* ─── the hill ────────────────────────────────────────────────────────── */
const N = 90;
const W = 4.7;
const DEPTH = 0.34;
/** Blood sugar over three hours, 0 … 1 of its height. `k` is how much of the usual rise is left. */
export function rise(x, k) {
  const wide = 0.115 + (1 - k) * 0.07;
  const top = 0.27 + (1 - k) * 0.06;
  const up = Math.exp(-(((x - top) / (x < top ? wide : wide * 1.75)) ** 2));
  return k * up * THREE.MathUtils.smoothstep(x, 0, 0.12) + 0.05;
}

function Hill({ level }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3));
    const side = new Float32Array(N * 4);
    const index = [];
    for (let i = 0; i < N; i++) {
      side.set([0, 0, 1, 1], i * 4);
      if (i === N - 1) break;
      const a = i * 4;
      const b = a + 4;
      index.push(a, b, a + 1, b, b + 1, a + 1); // front
      index.push(a + 1, b + 1, a + 2, b + 1, b + 2, a + 2); // top
    }
    g.setAttribute("aTop", new THREE.BufferAttribute(side, 1));
    g.setIndex(index);
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: PINK.clone() }, uTall: { value: 2 } },
        vertexShader: "attribute float aTop; varying float vTop; varying vec3 vP; void main(){ vTop = aTop; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader: `uniform vec3 uColor; uniform float uTall; varying float vTop; varying vec3 vP;
          void main(){
            float h = clamp(vP.y / uTall, 0.0, 1.0);
            float line = smoothstep(0.93, 1.0, 1.0 - fract(vP.x * 1.277)) * 0.12;
            vec3 c = mix(uColor * 1.15, uColor + vec3(0.25), vTop * 0.8);
            gl_FragColor = vec4(c, mix(0.1 + h * 0.62 + line, 0.95, step(0.02, vTop)));
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  const dots = useRef();
  const dotGeo = useMemo(() => new THREE.SphereGeometry(0.026, 12, 8), []);
  const dotMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#C98BA3", transparent: true, opacity: 0 }), []);
  useEffect(() => () => [geo, mat, dotGeo, dotMat].forEach((x) => x.dispose()), [geo, mat, dotGeo, dotMat]);
  useEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < 46; i++) {
      const x = i / 45;
      dots.current.setMatrixAt(i, m.makeTranslation((x - 0.5) * W, rise(x, 1) * 1.95, 0));
    }
    dots.current.instanceMatrix.needsUpdate = true;
  }, []);
  const now = useRef(level);
  useFrame((_, raw) => {
    const k = (now.current = ease(now.current, level, Math.min(raw, 1 / 30), 3.2));
    const a = geo.attributes.position;
    for (let i = 0; i < N; i++) {
      const x = i / (N - 1);
      const px = (x - 0.5) * W;
      const y = rise(x, k) * 1.95;
      a.setXYZ(i * 4, px, 0, 0);
      a.setXYZ(i * 4 + 1, px, y, 0);
      a.setXYZ(i * 4 + 2, px, y, -DEPTH);
      a.setXYZ(i * 4 + 3, px, 0, -DEPTH);
    }
    a.needsUpdate = true;
    mat.uniforms.uColor.value.copy(PINK).lerp(MINT, THREE.MathUtils.smoothstep(1 - k, 0.05, 0.62));
    dotMat.opacity = THREE.MathUtils.smoothstep(1 - k, 0.04, 0.2) * 0.9;
  });
  return (
    <group position={[0, 0, -2.75]}>
      <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={2} />
      <instancedMesh ref={dots} args={[dotGeo, dotMat, 46]} frustumCulled={false} />
    </group>
  );
}

/* ─── numbers to eat by, and footsteps round the plate ────────────────── */
function coinTexture(n) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#17C98F";
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = "#06241A";
  x.font = "700 82px Sora, sans-serif";
  x.textAlign = "center";
  x.fillText(String(n), 64, 94);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function footGeometry() {
  // the print of a shoe: a sole and a heel
  const sole = new THREE.Shape();
  sole.moveTo(-0.042, -0.02);
  sole.bezierCurveTo(-0.07, 0.03, -0.072, 0.1, -0.058, 0.15);
  sole.bezierCurveTo(-0.036, 0.215, 0.044, 0.215, 0.062, 0.14);
  sole.bezierCurveTo(0.074, 0.07, 0.05, 0.02, 0.044, -0.02);
  sole.closePath();
  const heel = new THREE.Shape();
  heel.moveTo(-0.042, -0.065);
  heel.lineTo(0.044, -0.065);
  heel.bezierCurveTo(0.05, -0.16, 0.03, -0.175, 0, -0.175);
  heel.bezierCurveTo(-0.03, -0.175, -0.048, -0.16, -0.042, -0.065);
  const g = new THREE.ExtrudeGeometry([sole, heel], { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 14 });
  return g.rotateX(-Math.PI / 2);
}

function Lunch({ state }) {
  const { on, level, dish, pick } = state;
  const { camera, size } = useThree();
  const drag = useTurn(0.7);
  const tex = useMemo(() => makeTextures(), []);
  const plate = useMemo(() => plateGeometry(), []);
  const shadow = useMemo(() => makeShadowTexture(), []);
  const cube = useMemo(() => new RoundedBoxGeometry(0.15, 0.12, 0.15, 3, 0.028), []);
  const coin = useMemo(() => new THREE.CylinderGeometry(0.15, 0.15, 0.045, 40).rotateX(Math.PI / 2), []);
  const face = useMemo(() => new THREE.CircleGeometry(0.15, 40).translate(0, 0, 0.024), []);
  const foot = useMemo(() => footGeometry(), []);
  const ringGeo = useMemo(() => new THREE.RingGeometry(1.03, 1.12, 64), []);
  const mats = useMemo(
    () => ({
      paneer: new THREE.MeshStandardMaterial({ color: "#FFF6DF", roughness: 0.55 }),
      coins: [1, 2, 3].map((n) => {
        return [new THREE.MeshStandardMaterial({ color: "#0E9A6C", roughness: 0.4 }), new THREE.MeshBasicMaterial({ map: coinTexture(n), toneMapped: false })];
      }),
      feet: Array.from({ length: 22 }, () => new THREE.MeshStandardMaterial({ color: "#17C98F", roughness: 0.5, transparent: true, opacity: 0 })),
      ring: new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.95, toneMapped: false }),
    }),
    [],
  );
  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose());
      [plate, shadow, cube, coin, face, foot, ringGeo, mats.paneer, mats.ring, ...mats.feet].forEach((x) => x.dispose());
      mats.coins.flat().forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
    },
    [tex, plate, shadow, cube, coin, face, foot, ringGeo, mats],
  );

  const cubes = useMemo(
    () =>
      [[-0.18, 0.1, 0.6], [0.16, -0.12, 1.4], [0.05, 0.24, 0.2], [-0.2, -0.19, 2.2], [0.29, 0.09, 1.0], [-0.02, 0.0, 1.8], [-0.36, -0.02, 0.4], [0.22, 0.31, 2.6], [0.03, -0.35, 1.1], [0.35, -0.17, 0.3]].map(([x, z, r], i) => ({
        x, z, r, wait: i * 0.055, s: { x: 0, v: 0 },
      })),
    [],
  );
  const steps = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2 + 0.9;
        const r = 2.62 + (i % 2 ? 0.12 : -0.12);
        return { p: [Math.cos(a) * r, 0.0, Math.sin(a) * r], ry: -a + Math.PI };
      }),
    [],
  );
  const refs = useRef({ cubes: [], dishes: {}, coins: {}, rotis: [] });
  const s = useRef({ rice: { x: 1.3, v: 0 }, r2: { x: 1, v: 0 }, coin: 0, lift: {}, since: 0 });

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const R = refs.current;
    const S = s.current;
    const k = (id) => on.includes(id);
    // rice comes down to half a katori, and one of the two rotis leaves
    R.rice.scale.setScalar(spring(S.rice, k("carbs") ? 0.94 : 1.3, dt, 110, 12));
    const stay = spring(S.r2, k("carbs") ? 0 : 1, dt, 60, 11);
    R.rotis[0].position.set((1 - stay) * 3.4, 0.05 + (1 - stay) * 0.9, (1 - stay) * 0.6);
    R.rotis[0].rotation.set(0, (1 - stay) * 2.4, (1 - stay) * -0.5);
    R.rotis[0].visible = stay > 0.02;
    // paneer tumbles in, one cube after another
    S.since = k("protein") ? S.since + dt : 0;
    cubes.forEach((c, i) => {
      const x = spring(c.s, k("protein") && S.since > c.wait ? 1 : 0, dt, 130, 11);
      const el = R.cubes[i];
      el.visible = x > 0.01;
      el.position.set(c.x, 0.32 + (1 - x) * 1.7, c.z);
      el.rotation.set((1 - x) * 3 + 0.08, c.r + (1 - x) * 2, 0.06);
      el.scale.setScalar(Math.min(1, x * 1.6 + 0.001));
    });
    // what to eat first: the dishes rise in turn under their numbers
    S.coin = ease(S.coin, k("order") ? 1 : 0, dt, 5);
    const turn = Math.floor(t / 1.5) % 3;
    for (const id in PLACE) {
      const mine = k("order") && !dish && ORDER[id] === turn + 1;
      const to = dish === id ? 0.2 : mine ? 0.12 : 0;
      S.lift[id] = ease(S.lift[id] ?? 0, to, dt, 8);
      R.dishes[id].position.y = 0.03 + S.lift[id];
      const el = R.coins[id];
      el.visible = S.coin > 0.02;
      el.position.y = 0.56 + S.lift[id] * 1.3 + Math.sin(t * 2 + ORDER[id]) * 0.015;
      el.scale.setScalar(S.coin * (mine ? 1.18 : 1));
      el.quaternion.copy(refs.current.table.quaternion).invert().multiply(camera.quaternion);
    }
    const chosen = R.ring;
    chosen.visible = !!dish;
    if (dish) {
      chosen.position.set(PLACE[dish][0], 0.045, PLACE[dish][1]);
      chosen.scale.setScalar(RADIUS[dish]);
    }
    // ten minutes on your feet, round the plate
    mats.feet.forEach((f, i) => {
      const step = (t * 4.2) % 22;
      const ago = (step - i + 22) % 22;
      f.opacity = ease(f.opacity, k("walk") ? 0.42 + 0.58 * Math.max(0, 1 - ago / 9) : 0, dt, 9);
    });

    R.table.rotation.y = -0.16 + drag.current + st.pointer.x * 0.08;
    const aspect = size.width / size.height;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const far = Math.max(2.95 / (tan * aspect), 2.78 / tan) + 1.1;
    camera.position.set(0, 0.5 + far * 0.68, -0.52 + far * 0.733);
    camera.lookAt(0, 0.5, -0.52);
    camera.updateMatrixWorld();
    const m = state.marks?.current;
    if (m) {
      const put = (fn, x, y, z) => {
        if (!fn) return;
        const p = new THREE.Vector3(x, y, z).project(camera);
        fn((p.x * 0.5 + 0.5) * size.width, (0.5 - p.y * 0.5) * size.height);
      };
      put(m.start, -W / 2, 0, -2.75);
      put(m.end, W / 2, 0, -2.75);
      put(m.top, (0.27 - 0.5) * W, rise(0.27, S.shown ?? 1) * 1.95, -2.75);
      S.shown = ease(S.shown ?? level, level, dt, 3.2);
    }
  });

  const put = (id, children) => (
    <group key={id} position={[PLACE[id][0], 0, PLACE[id][1]]}>
      <group
        ref={(el) => el && (refs.current.dishes[id] = el)}
        onClick={(e) => {
          e.stopPropagation();
          pick?.(id);
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        {children}
      </group>
      <group ref={(el) => el && (refs.current.coins[id] = el)} position={[RADIUS[id] * 0.62, 0.56, RADIUS[id] * 0.5]} visible={false}>
        <mesh geometry={coin} material={mats.coins[ORDER[id] - 1][0]} />
        <mesh geometry={face} material={mats.coins[ORDER[id] - 1][1]} />
      </group>
    </group>
  );

  return (
    <>
      <Hill level={level} />
      <group ref={(el) => el && (refs.current.table = el)}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, -0.02, 0.16]}>
          <planeGeometry args={[5.6, 5.6]} />
          <meshBasicMaterial map={shadow} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh geometry={plate} castShadow receiveShadow>
          <meshPhysicalMaterial {...steelProps} roughnessMap={tex.brushed} />
        </mesh>
        <mesh ref={(el) => el && (refs.current.ring = el)} geometry={ringGeo} material={mats.ring} rotation={[-Math.PI / 2, 0, 0]} visible={false} />
        {steps.map((o, i) => (
          <mesh key={i} geometry={foot} material={mats.feet[i]} position={o.p} rotation={[0, o.ry, 0]} scale={0.92} />
        ))}
        {put("dal", <Katori fillMap={tex.dal} fillRoughness={0.3} />)}
        {put(
          "sabzi",
          <Katori fillMap={tex.palak} fillRoughness={0.5}>
            {cubes.map((c, i) => (
              <mesh key={i} ref={(el) => el && (refs.current.cubes[i] = el)} geometry={cube} material={mats.paneer} castShadow />
            ))}
          </Katori>,
        )}
        {put("curd", <Katori fillMap={tex.raita} fillRoughness={0.5} dome={0.07} />)}
        {put(
          "rice",
          <group ref={(el) => el && (refs.current.rice = el)}>
            <Rice />
          </group>,
        )}
        {put(
          "roti",
          <>
            <Roti map={tex.roti} />
            <group ref={(el) => el && (refs.current.rotis[0] = el)}>
              <Roti map={tex.roti} />
            </group>
          </>,
        )}
        {put("salad", <Salad cucumberMap={tex.cucumber} tomatoMap={tex.tomato} />)}
      </group>
    </>
  );
}

export default function CalmThaliScene({ state, ...rest }) {
  useEffect(() => () => void (document.body.style.cursor = ""), []);
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.95} shadows>
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[-3.2, 6.5, 3.4]}
        intensity={2.3}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-3.4}
        shadow-camera-right={3.4}
        shadow-camera-top={3.4}
        shadow-camera-bottom={-3.4}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <directionalLight position={[4, 3, -2]} intensity={0.7} color="#9DB4FF" />
      <Lunch state={state} />
    </Shell>
  );
}
