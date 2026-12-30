// "When the medicine stops" on /glp-1: a six-month course and the year after it
// as a roller coaster at a night fair. The height of each track is a group's
// average weight. Both trains go down together; past the gate, one climbs
// further back.
// The fair is built in fair.js, the trains in train.js.
//   state.current.week: how far along the ride is, from ../../goals/ride.js
//   state.current.marks: functions, by label, given where that label belongs
//     and whether that place is in view
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FROM, STOP, TO } from "../../goals/ride.js";
import { makeGlowTexture } from "../materials.js";
import { CAROUSEL, COLORS, HALF, HIGH, LINES, SKY, WHEEL, bulbMaterial, fairground, finePicture, groundPicture, leafPicture, signPicture, skyPicture, timberPicture, trackOf, xOf } from "./fair.js";
import { painted } from "./kit.js";
import { lit } from "./mesher.js";
import { Shell, ease, useModels, useTurn } from "./shell.jsx";
import { GAP, liveryPicture, trains } from "./train.js";

const FOV = 24;
const LOOK = { at: [0, 3, 12], to: [0, 1.6, 0] };
const V = (...a) => new THREE.Vector3(...a);
const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;
const MOON = [-2.75, 3.7, -10.7];
const CABINS = ["#FF6E5C", "#F6C453", "#3FE0D0", "#8FA8FF"];

const moonPicture = () =>
  painted(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 60, 128, 128, 128);
    g.addColorStop(0, "rgba(190, 220, 255, .34)");
    g.addColorStop(1, "rgba(120, 170, 230, 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    c.beginPath();
    c.arc(128, 128, 58, 0, 7);
    c.fillStyle = "#EEF3FA";
    c.fill();
    c.clip();
    // its seas, soft at the edges, and a few bright craters
    for (const [x, y, r, a] of [[106, 100, 24, 0.42], [122, 116, 20, 0.34], [146, 98, 15, 0.36], [152, 118, 17, 0.3], [102, 134, 15, 0.26], [132, 146, 13, 0.18], [92, 116, 14, 0.3], [138, 84, 10, 0.2]]) {
      const m = c.createRadialGradient(x, y, r * 0.2, x, y, r);
      m.addColorStop(0, `rgba(104, 120, 148, ${a})`);
      m.addColorStop(0.6, `rgba(104, 120, 148, ${a * 0.62})`);
      m.addColorStop(1, "rgba(104, 120, 148, 0)");
      c.fillStyle = m;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const [x, y, r] of [[126, 170, 4], [112, 160, 2.4], [150, 148, 2.6], [166, 112, 2.2], [118, 82, 2]]) {
      const m = c.createRadialGradient(x, y, 0, x, y, r * 3);
      m.addColorStop(0, "rgba(255, 255, 255, .8)");
      m.addColorStop(1, "rgba(255, 255, 255, 0)");
      c.fillStyle = m;
      c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
    const s = c.createRadialGradient(104, 104, 30, 128, 128, 74);
    s.addColorStop(0, "rgba(20, 34, 66, 0)");
    s.addColorStop(1, "rgba(20, 34, 66, .6)");
    c.fillStyle = s;
    c.fillRect(0, 0, 256, 256);
  });

function* pictures() {
  const out = {};
  for (const [k, make] of Object.entries({ timber: timberPicture, leaves: leafPicture, ground: groundPicture, fine: finePicture, signs: signPicture, sky: () => skyPicture(MOON), livery: liveryPicture, moon: moonPicture, glow: makeGlowTexture })) {
    out[k] = make();
    yield;
  }
  return out;
}
const MODELS = { fair: fairground, trains, pictures };

function Fair({ state, models }) {
  const { fair, pictures } = models;
  const { camera, size, gl, scene } = useThree();
  const drag = useTurn(0.5);
  const lines = useMemo(() => LINES.map(([id, z]) => trackOf(id, z)), []);
  const { mats, time, cars: passing } = useMemo(() => {
    const time = { value: 0 };
    const { glow } = pictures;
    const two = { side: THREE.DoubleSide };
    // where the trains are, and the light they throw on what they pass
    const cars = { at: { value: [V(), V()] }, inks: { value: LINES.map(([id]) => new THREE.Color(COLORS[id]).lerp(new THREE.Color("#FFD9A6"), 0.45).multiplyScalar(1.5)) } };
    return {
      time,
      cars,
      mats: {
        matte: lit(new THREE.MeshLambertMaterial({ map: pictures.timber, ...two }), { cars }),
        leaf: lit(new THREE.MeshLambertMaterial({ map: pictures.leaves, alphaTest: 0.36, alphaToCoverage: true, ...two }), { wave: time, cars, leaf: true }),
        gloss: lit(new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.4, ...two }), { cars }),
        paint: lit(new THREE.MeshPhysicalMaterial({ map: pictures.livery, roughness: 0.34, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12, ...two })),
        people: lit(new THREE.MeshLambertMaterial(), { wave: time }),
        crowd: lit(new THREE.MeshLambertMaterial(), { wave: time, cars }),
        glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, ...two }),
        ground: lit(new THREE.MeshLambertMaterial({ map: pictures.ground, transparent: true }), { cars, fine: pictures.fine }),
        sky: new THREE.MeshBasicMaterial({ map: pictures.sky, transparent: true, depthWrite: false, fog: false, toneMapped: false }),
        signs: new THREE.MeshBasicMaterial({ map: pictures.signs, toneMapped: false }),
        bulbs: bulbMaterial(),
        moon: new THREE.SpriteMaterial({ map: pictures.moon, transparent: true, depthWrite: false, fog: false, toneMapped: false }),
        mist: new THREE.SpriteMaterial({ map: glow, color: "#8DB4D0", transparent: true, opacity: 0.085, depthWrite: false, fog: false }),
        steam: Array.from({ length: 4 }, () => new THREE.SpriteMaterial({ map: glow, color: "#FFE6CC", transparent: true, depthWrite: false })),
        beam: new THREE.SpriteMaterial({ map: glow, color: "#FFF1C9", transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
        halo: LINES.map(([id]) => new THREE.SpriteMaterial({ map: glow, color: COLORS[id], transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })),
      },
    };
  }, [pictures]);
  useEffect(
    () => () => {
      const throwAway = (x) => (x.dispose ? x.dispose() : Object.values(x).forEach(throwAway));
      throwAway(models);
      for (const m of Object.values(mats).flat()) m.dispose();
    },
    [models, mats],
  );
  // distance takes the colour out of things, as it does at night
  useEffect(() => {
    scene.fog = new THREE.Fog("#123449", 10.5, 25);
    return () => {
      scene.fog = null;
    };
  }, [scene]);
  const moonlight = useRef();
  const refs = useRef({});
  const keep = (k) => (el) => (refs.current[k] = el);
  const cars = useRef([[], []]);
  const now = useRef({ w: FROM, x: -HALF, y: 1.7, z: 0, frames: 0 });
  const q = useMemo(() => ({ m: new THREE.Matrix4(), p: V(), a: V(), b: V(), c: new THREE.Color(), turn: new THREE.Quaternion(), s: V() }), []);

  useFrame((st, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const t = st.clock.elapsedTime;
    const n = now.current;
    const R = refs.current;
    time.value = t;
    mats.bulbs.uniforms.uTime.value = t;
    mats.bulbs.uniforms.uPx.value = (size.height * gl.getPixelRatio()) / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    // nothing that throws a shadow here moves, so the moon's shadows are worked out once
    if (n.frames < 6 && moonlight.current) {
      moonlight.current.shadow.autoUpdate = false;
      moonlight.current.shadow.needsUpdate = true;
      n.frames++;
    }
    n.w = ease(n.w, state.current.week, dt, 7);
    const x = xOf(n.w);
    let high = 0;
    lines.forEach((line, l) => {
      const long = line.getLength();
      const at = lengthAt(line, x);
      mats.bulbs.uniforms.uAt.value.setComponent(l, at);
      cars.current[l].forEach((car, i) => {
        if (!car) return;
        const u = THREE.MathUtils.clamp(at - (i * GAP) / long, 0.014, 0.985);
        // it sits on both its axles, so it follows the bends
        line.getPointAt(u - 0.112 / long, q.a);
        line.getPointAt(u + 0.112 / long, q.b);
        car.position.lerpVectors(q.a, q.b, 0.5);
        car.position.y += Math.sin(t * 33 + i * 2) * 0.0012;
        car.rotation.z = Math.atan2(q.b.y - q.a.y, q.b.x - q.a.x);
      });
      const lead = cars.current[l][0];
      if (!lead) return;
      high += lead.position.y / 2;
      const [c, s] = [Math.cos(lead.rotation.z), Math.sin(lead.rotation.z)];
      R[`beam${l}`].position.set(lead.position.x + c * 0.27 - s * 0.07, lead.position.y + s * 0.27 + c * 0.07, lead.position.z + 0.06);
      passing.at.value[l].set(lead.position.x - c * 0.3, lead.position.y - s * 0.3 + 0.02, lead.position.z + 0.12);
      R[`halo${l}`].position.set(lead.position.x - c * 0.55, lead.position.y - s * 0.55 + 0.08, lead.position.z);
    });
    R.wheel.rotation.z = t * 0.075;
    for (let i = 0; i < WHEEL.cabins; i++) {
      const a = (i / WHEEL.cabins) * Math.PI * 2 + t * 0.075;
      q.turn.setFromAxisAngle(q.s.set(0, 0, 1), Math.sin(t * 1.1 + i * 1.7) * 0.05);
      R.cabins.setMatrixAt(i, q.m.compose(q.p.set(Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r, 0), q.turn, q.s.setScalar(1)));
      if (!R.painted) R.cabins.setColorAt(i, q.c.set(CABINS[i % 4]));
    }
    R.painted = true;
    R.cabins.instanceMatrix.needsUpdate = true;
    R.carousel.rotation.y = -t * 0.32;
    for (let i = 0; i < 4; i++) R[`mist${i}`].position.x = -5 + i * 3.3 + Math.sin(t * 0.06 + i * 2) * 0.8;

    for (let i = 0; i < 4; i++) {
      const u = (t * 0.22 + i / 4) % 1;
      const s = R[`steam${i}`];
      s.position.set(2.8 + Math.sin(t * 0.7 + i * 2) * 0.03 * u + u * 0.06, 0.26 + u * 0.42, 1.6);
      s.scale.setScalar(0.1 + u * 0.24);
      s.material.opacity = 0.2 * Math.sin(u * Math.PI);
    }

    // the view: closer while the trains run, all of it when they've stopped; on a narrow box it follows them
    const aspect = size.width / size.height;
    const wide = smooth(aspect, 1.0, 1.65);
    const near = smooth(n.w, FROM, FROM + 5) * (1 - smooth(n.w, TO - 14, TO - 1));
    n.z = ease(n.z, near, dt, 1.5);
    const span = mix(mix(4.4, 9.5, wide), mix(3.1, 5.9, wide), n.z);
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const far = Math.max(span / 2 / (tan * aspect), mix(4.25, 2.75, n.z) / 2 / tan);
    const room = Math.max(0, 4.75 - far * tan * aspect);
    n.x = ease(n.x, THREE.MathUtils.clamp(x + mix(0.1, 0.35, n.z), -room - 0.1, room - 0.1), dt, 3);
    n.y = ease(n.y, mix(1.72, THREE.MathUtils.clamp(high * 0.78 + 0.5, 1.12, 2.5), n.z), dt, 2.4);
    const yaw = -0.17 - drag.current + st.pointer.x * 0.06 + Math.sin(t * 0.22) * 0.025;
    camera.position.set(n.x + Math.sin(yaw) * far, n.y + far * 0.115, Math.cos(yaw) * far * 0.99);
    camera.lookAt(n.x, n.y, 0);
    camera.updateMatrixWorld();
    const tell = (id, v) => {
      const el = state.current.marks?.[id];
      if (!el) return;
      q.p.copy(v).project(camera);
      el((q.p.x * 0.5 + 0.5) * size.width, (0.5 - q.p.y * 0.5) * size.height, Math.abs(q.p.x) < 1.02 && Math.abs(q.p.y) < 0.99);
    };
    // the coral train's label is over it, the teal one's under its track
    LINES.forEach(([id], l) => {
      const mid = cars.current[l][1];
      if (!mid) return;
      const steep = Math.abs(Math.sin(mid.rotation.z));
      tell(id, q.s.copy(mid.position).add(q.a.set(0.12, l ? -0.13 - 0.34 * steep : 0.42 + 0.2 * steep, 0)));
    });
    tell("gate", q.s.set(xOf(STOP), 2.17, 1.16));
    tell("start", q.s.set(wide > 0.5 ? -0.35 : n.x + far * tan * aspect * 0.52, HIGH + 0.1, -0.86));
  });
  return (
    <>
      <directionalLight
        ref={moonlight}
        position={[-5, 8.5, 6]}
        intensity={0.85}
        color="#C9DCFF"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-camera-far={24}
        shadow-bias={-0.0008}
        shadow-normalBias={0.012}
      />
      <mesh geometry={fair.ground} material={mats.ground} receiveShadow renderOrder={-1} />
      <mesh geometry={fair.matte} material={mats.matte} castShadow receiveShadow />
      <mesh geometry={fair.crowd} material={mats.crowd} castShadow receiveShadow />
      <mesh geometry={fair.leaf} material={mats.leaf} receiveShadow />
      <mesh geometry={fair.gloss} material={mats.gloss} castShadow receiveShadow />
      <mesh geometry={fair.glow} material={mats.glow} />
      <mesh geometry={fair.signs} material={mats.signs} />
      <points geometry={fair.bulbs} material={mats.bulbs} frustumCulled={false} renderOrder={4} />
      <group position={WHEEL.at}>
        <group ref={keep("wheel")}>
          <mesh geometry={fair.wheel.wheel} material={mats.gloss} />
          <points geometry={fair.wheel.bulbs} material={mats.bulbs} frustumCulled={false} renderOrder={4} />
        </group>
        <instancedMesh ref={keep("cabins")} args={[fair.wheel.cabin, mats.gloss, WHEEL.cabins]} frustumCulled={false} />
      </group>
      <group position={CAROUSEL} ref={keep("carousel")}>
        <mesh geometry={fair.carousel.matte} material={mats.matte} />
        <mesh geometry={fair.carousel.gloss} material={mats.gloss} />
        <points geometry={fair.carousel.bulbs} material={mats.bulbs} frustumCulled={false} renderOrder={4} />
      </group>
      <mesh material={mats.sky} position={[0, SKY[1] / 2, -11.2]} renderOrder={-5}>
        <planeGeometry args={SKY} />
      </mesh>
      <sprite material={mats.moon} position={MOON} scale={[1.7, 1.7, 1]} renderOrder={-4} />
      {[0, 1, 2, 3].map((i) => (
        <sprite key={i} ref={keep(`mist${i}`)} material={mats.mist} position={[0, 0.35, -3.6 - (i % 2)]} scale={[6.5, 1.5, 1]} />
      ))}
      {mats.steam.map((m, i) => (
        <sprite key={i} ref={keep(`steam${i}`)} material={m} />
      ))}
      {LINES.map(([id], l) => (
        <group key={id}>
          {models.trains[id].map((c, i) => (
            <group key={i} ref={(el) => (cars.current[l][i] = el)}>
              <mesh geometry={c.gloss} material={mats.paint} />
              <mesh geometry={c.cloth} material={mats.people} />
              <mesh geometry={c.glow} material={mats.glow} />
            </group>
          ))}
          <sprite ref={keep(`halo${l}`)} material={mats.halo[l]} scale={[2, 1.1, 1]} />
          <sprite ref={keep(`beam${l}`)} material={mats.beam} scale={[0.42, 0.42, 1]} />
        </group>
      ))}
    </>
  );
}

/** How far along a track (0 to 1) it is above a given x. */
function lengthAt(line, x) {
  let [a, b] = [0, 1];
  const p = (lengthAt.p ??= V());
  for (let i = 0; i < 18; i++) {
    const m = (a + b) / 2;
    if (line.getPointAt(m, p).x < x) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

export default function CoasterScene({ state, ...rest }) {
  const models = useModels(MODELS);
  if (!models) return null;
  return (
    <Shell {...rest} look={LOOK} fov={FOV} env={0.2} shadows>
      <hemisphereLight args={["#6FA2DC", "#2A2420", 0.62]} />
      <Fair state={state} models={models} />
    </Shell>
  );
}
