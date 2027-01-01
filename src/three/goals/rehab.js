// The corner where people get back to strength: wooden wall bars with bands
// over them, a ball, a ribbed roller, a wobble cushion, a low step with light
// weights on it, and a plant. In metres, about the middle of the bars.
import * as THREE from "three";
import { Band } from "./band.js";
import { TAU, box, cord, grain, kit, painted, plant, rod, turned } from "./kit.js";

const WIDE = 0.98;
const TALL = 2.04;
const RUNGS = 13;

/** Even ridges round a ball or a cushion. */
const ridges = (n) =>
  painted(8, 256, (g, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = Math.round(128 + 110 * Math.sin((y / h) * TAU * n));
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, w, 1);
    }
  }, false);

/** A flat band: a cord pressed thin across the wall. */
function band(points, wide = 0.03, thin = 0.16, closed = false) {
  const g = cord(points, wide / 2, 90, closed);
  const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed);
  const p = g.attributes.position;
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    line.getPointAt(Math.min(1, Math.floor(i / 11) / 90), c);
    p.setZ(i, c.z + (p.getZ(i) - c.z) * thin);
  }
  g.computeVertexNormals();
  return g;
}

function buildScenery(colors) {
  const k = kit({
    wood: new THREE.MeshPhysicalMaterial({ map: grain("#E3B884", "#8A5A2C"), roughness: 0.42, clearcoat: 0.4 }),
    rung: new THREE.MeshPhysicalMaterial({ map: grain("#EBC697", "#A06E3B"), roughness: 0.36, clearcoat: 0.5 }),
    steel: new THREE.MeshPhysicalMaterial({ color: "#D3DEE6", roughness: 0.24, metalness: 0.9 }),
    ball: new THREE.MeshPhysicalMaterial({ color: colors.ball, roughness: 0.5, clearcoat: 0.3, bumpScale: 1.2, bumpMap: ridges(19) }),
    cushion: new THREE.MeshPhysicalMaterial({ color: colors.seat, roughness: 0.55, clearcoat: 0.25, bumpScale: 1, bumpMap: ridges(9) }),
    foam: new THREE.MeshStandardMaterial({ color: "#22324A", roughness: 0.9 }),
    core: new THREE.MeshPhysicalMaterial({ color: colors.glow, roughness: 0.5, clearcoat: 0.3 }),
    bandA: new THREE.MeshPhysicalMaterial({ color: colors.glow, roughness: 0.6, clearcoat: 0.2, side: THREE.DoubleSide }),
    bandB: new THREE.MeshPhysicalMaterial({ color: "#3FB58F", roughness: 0.6, clearcoat: 0.2, side: THREE.DoubleSide }),
    bandC: new THREE.MeshPhysicalMaterial({ color: "#F6C453", roughness: 0.6, clearcoat: 0.2, side: THREE.DoubleSide }),
    step: new THREE.MeshPhysicalMaterial({ color: "#2F4A72", roughness: 0.6, clearcoat: 0.25 }),
    grip: new THREE.MeshStandardMaterial({ color: "#1B2B45", roughness: 0.95 }),
    weight: new THREE.MeshPhysicalMaterial({ color: "#F6C453", roughness: 0.42, clearcoat: 0.5 }),
    towel: new THREE.MeshStandardMaterial({ color: "#FFFDF6", roughness: 0.95 }),
    leaf: new THREE.MeshStandardMaterial({ color: "#3E9A63", roughness: 0.6, side: THREE.DoubleSide }),
    leaf2: new THREE.MeshStandardMaterial({ color: "#6CBF84", roughness: 0.6, side: THREE.DoubleSide }),
    pot: new THREE.MeshPhysicalMaterial({ color: "#F7F6F2", roughness: 0.35, clearcoat: 0.6 }),
  });

  // the wall bars: two uprights, thirteen oval rungs, and the top one set forward to hang from
  const back = -0.14;
  for (const s of [1, -1]) {
    const x = (s * WIDE) / 2;
    k.put("wood", box(0.042, TALL, 0.115, 0.012, 4), [x, TALL / 2, back]);
    k.put("wood", box(0.042, 0.1, 0.2, 0.02, 4), [x, TALL - 0.07, back + 0.05]);
    k.put("wood", box(0.05, 0.05, 0.3, 0.014), [x, 0.025, back + 0.08]);
    for (const y of [0.3, 1.02, 1.72]) {
      k.put("steel", rod(0.012, 0.012, 20), [x + s * 0.022, y, back - 0.01], [0, 0, Math.PI / 2], [1, 0.005, 1]);
      k.put("grip", rod(0.0055, 0.0055, 6), [x + s * 0.0235, y, back - 0.01], [0, 0, Math.PI / 2], [1, 0.005, 1]);
    }
  }
  const rung = (i) => [0.2 + (i / (RUNGS - 1)) * (TALL - 0.34), i === RUNGS - 1 ? back + 0.115 : back + 0.022];
  for (let i = 0; i < RUNGS; i++) {
    const [y, z] = rung(i);
    k.put("rung", rod(0.0175, 0.0175, 22), [0, y, z], [0, 0, Math.PI / 2], [1.24, WIDE - 0.03, 0.86]);
  }

  // three bands over a rung, each a strength of its own, and a towel
  const [ty, tz] = rung(9);
  [["bandA", -0.27, 0.6, 0.034], ["bandB", -0.185, 0.72, 0.026], ["bandC", -0.115, 0.5, 0.02]].forEach(([mat, x, drop, wide], i) => {
    const f = tz + 0.026;
    k.put(mat, band([[x - 0.022, ty, tz - 0.03], [x - 0.012, ty + 0.026, tz], [x, ty, f], [x + 0.01, ty - drop * 0.5, f + 0.012], [x + 0.004, ty - drop * 0.94, f + 0.014], [x - 0.02, ty - drop, f + 0.008], [x - 0.046, ty - drop * 0.93, f + 0.002], [x - 0.036, ty - drop * 0.4, tz - 0.026]], wide, 0.14 + i * 0.03, true));
  });
  const [wy, wz] = rung(7);
  k.put("towel", box(0.21, 0.36, 0.011, 0.005, 2), [0.24, wy - 0.17, wz + 0.026], [0.02, 0, 0.02]);
  k.put("towel", box(0.21, 0.05, 0.05, 0.022, 4), [0.24, wy + 0.004, wz + 0.002]);
  for (const y of [0.29, 0.315]) k.put("bandA", box(0.212, 0.008, 0.013, 0.002, 1), [0.246, wy - y, wz + 0.027], [0.02, 0, 0.02]);

  // the big ball
  k.put("ball", new THREE.SphereGeometry(0.285, 64, 44), [0.76, 0.285, 0.12], [0.35, 0, 0.3]);
  k.put("grip", rod(0.012, 0.012, 16), [0.76 + 0.13, 0.285 + 0.225, 0.12 + 0.117], [0.5, 0, -0.5], [1, 0.012, 1]);

  // the ribbed roller, on its end: a hollow core with blocks of foam round it
  const at = [-0.72, 0, 0.14];
  k.put("core", turned([[0.049, 0], [0.049, 0.335], [0.0555, 0.34], [0.0575, 0.336], [0.0575, 0.004], [0.049, 0]], 44), at);
  for (let ring = 0; ring < 7; ring++)
    for (let i = 0; i < 12; i++) {
      const a = ((i + (ring % 2) * 0.5) / 12) * TAU;
      k.put("foam", box(0.0285, 0.036, 0.015, 0.0055, 2), [at[0] + Math.sin(a) * 0.063, 0.032 + ring * 0.0455, at[2] + Math.cos(a) * 0.063], [0, a, 0]);
    }

  // a low step with a pair of light weights on it
  const st = [-0.25, 0, 0.13];
  k.put("step", box(0.52, 0.05, 0.27, 0.022, 5), [st[0], 0.125, st[2]]);
  k.put("grip", box(0.46, 0.006, 0.21, 0.003, 1), [st[0], 0.151, st[2]]);
  for (let i = 0; i < 9; i++) k.put("step", box(0.44, 0.0035, 0.006, 0.0015, 1), [st[0], 0.1552, st[2] - 0.088 + i * 0.022]);
  for (const s of [1, -1]) k.put("step", box(0.085, 0.1, 0.24, 0.018, 4), [st[0] + s * 0.19, 0.05, st[2]]);
  [[-0.09, 0.02, 0.3], [0.07, -0.03, -0.2]].forEach(([x, z, turn], i) => {
    const mat = i ? "weight" : "core";
    const [cx, cy, cz] = [st[0] + x, 0.186, st[2] + z];
    for (const e of [1, -1]) k.put(mat, rod(0.029, 0.029, 6), [cx + Math.sin(turn) * e * 0.057, cy, cz + Math.cos(turn) * e * 0.057], [Math.PI / 2, turn, 0, "YXZ"], [1, 0.042, 1]);
    k.put(mat, rod(0.0125, 0.0125, 16), [cx, cy, cz], [Math.PI / 2, turn, 0, "YXZ"], [1, 0.09, 1]);
  });

  // the wobble cushion and two small balls for the feet
  k.put("cushion", turned([[0, 0.012], [0.09, 0.004], [0.158, 0.012], [0.17, 0.03], [0.16, 0.052], [0.1, 0.068], [0, 0.072]], 56), [0.3, 0, 0.26]);
  for (let ring = 1; ring < 5; ring++)
    for (let i = 0; i < ring * 7; i++) {
      const a = (i / (ring * 7)) * TAU;
      const r = ring * 0.03;
      k.put("cushion", new THREE.SphereGeometry(0.0052, 10, 8), [0.3 + Math.sin(a) * r, 0.0725 - (r / 0.17) ** 2.4 * 0.022, 0.26 + Math.cos(a) * r]);
    }
  k.put("weight", new THREE.SphereGeometry(0.033, 28, 20), [0.05, 0.033, 0.3]);
  k.put("bandB", new THREE.SphereGeometry(0.026, 26, 18), [0.115, 0.026, 0.345]);

  k.put("pot", turned([[0, 0], [0.085, 0], [0.096, 0.008], [0.114, 0.19], [0.118, 0.2], [0.111, 0.202], [0.102, 0.188], [0, 0.18]]), [-0.82, 0, -0.16]);
  plant(k, ["leaf", "leaf2", "leaf"], [-0.82, 0.18, -0.16], 2.5, 23);
  return k.done();
}

/** A post on a heavy foot, to tie a band to. */
const POST = [0.16, 0, 0.98];
function buildPost() {
  const k = kit({
    steel: new THREE.MeshPhysicalMaterial({ color: "#D3DEE6", roughness: 0.24, metalness: 0.9 }),
    foot: new THREE.MeshPhysicalMaterial({ color: "#2F4A72", roughness: 0.5, clearcoat: 0.4 }),
    cap: new THREE.MeshPhysicalMaterial({ color: "#F6C453", roughness: 0.42, clearcoat: 0.5 }),
  });
  k.put("foot", turned([[0, 0], [0.15, 0], [0.158, 0.008], [0.154, 0.024], [0.11, 0.036], [0.032, 0.046], [0.03, 0.06], [0, 0.06]], 56), POST);
  k.put("steel", rod(0.0165, 0.0165, 28), [POST[0], 0.72, POST[2]], [0, 0, 0], [1, 1.36, 1]);
  k.put("cap", new THREE.SphereGeometry(0.024, 26, 18), [POST[0], 1.41, POST[2]]);
  for (let i = 0; i < 9; i++) k.put("foot", rod(0.0172, 0.0172, 28), [POST[0], 0.62 + i * 0.085, POST[2]], [0, 0, 0], [1, 0.004, 1]);
  return k.done();
}

/** What the hands hold: a band that narrows as it stretches, and a stick. */
function buildGear(colors) {
  const root = new THREE.Group();
  const rubber = new THREE.MeshPhysicalMaterial({ color: colors.glow, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
  const [Y, V] = [new THREE.Vector3(0, 1, 0), () => new THREE.Vector3()];
  const long = new Band(0.02, 0.0014, Y);
  const tails = [new Band(0.013, 0.0014, new THREE.Vector3(1, 0, 0.3)), new Band(0.013, 0.0014, new THREE.Vector3(1, 0, -0.3))];
  const meshes = [long, ...tails].map((b) => {
    const m = new THREE.Mesh(b.geo, rubber);
    m.frustumCulled = false;
    m.castShadow = true;
    root.add(m);
    return m;
  });
  const wood = new THREE.MeshPhysicalMaterial({ map: grain("#EBC697", "#A06E3B"), roughness: 0.36, clearcoat: 0.5 });
  const tip = new THREE.MeshPhysicalMaterial({ color: colors.seat, roughness: 0.5, clearcoat: 0.4 });
  const stick = new THREE.Group();
  const [pole, end] = [new THREE.CylinderGeometry(0.0125, 0.0125, 1.06, 24), new THREE.CapsuleGeometry(0.0155, 0.035, 8, 20)];
  stick.add(new THREE.Mesh(pole, wood), ...[1, -1].map((s) => {
    const m = new THREE.Mesh(end, tip);
    m.position.y = s * 0.53;
    return m;
  }));
  stick.children.forEach((m) => (m.castShadow = true));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0065, 12, 32).rotateX(Math.PI / 2), tip);
  root.add(stick, collar);
  const show = { band: 0, stick: 0, post: 0 };
  const [a, b, mid, d, tie] = [V(), V(), V(), V(), V()];
  const tail = (band, at, side, k) => band.move([at.clone(), at.clone().add(d.set(0.012, -0.035, side * 0.008)), at.clone().add(d.set(0.02, -0.062 - 0.03 * k, side * 0.012))]);
  return {
    root,
    dispose() {
      [rubber, wood, wood.map, tip, pole, end, collar.geometry, ...[long, ...tails].map((x) => x.geo)].forEach((x) => x.dispose());
    },
    follow(L, m, dt) {
      const gear = L.mix > 0.55 ? m.gear : null;
      for (const id in show) show[id] += ((gear === id ? 1 : 0) - show[id]) * (1 - Math.exp(-9 * dt));
      const k = Math.max(show.band, show.post);
      a.setFromMatrixPosition(L.lifter.grips[0]);
      b.setFromMatrixPosition(L.lifter.grips[1]);
      stick.visible = show.stick > 0.02;
      if (stick.visible) {
        stick.position.copy(a).add(b).multiplyScalar(0.5);
        stick.quaternion.setFromUnitVectors(Y, d.subVectors(a, b).normalize());
        stick.scale.setScalar(show.stick);
      }
      collar.visible = show.post > 0.02;
      meshes.forEach((x, i) => (x.visible = k > 0.02 && (i < 2 || show.band > show.post)));
      if (k < 0.02) return;
      const post = show.post > show.band;
      if (post) {
        tie.set(POST[0], L.pose.elbows[0][1] + 0.012, POST[2]);
        collar.position.copy(tie);
        collar.scale.setScalar(show.post);
        b.copy(tie).add(d.set(0, 0, -0.022));
      }
      const far = a.distanceTo(b);
      const rest = post ? 0.56 : 0.36;
      long.wide = 0.021 * k * Math.sqrt(Math.min(1.1, rest / far));
      mid.copy(a).add(b).multiplyScalar(0.5);
      mid.y -= 0.42 * Math.sqrt(Math.max(0, rest * rest - far * far)); // slack hangs
      if (!post) mid.x = Math.max(mid.x, L.pose.chest[0] + 0.165); // it passes in front of the chest
      long.move([a.clone(), a.clone().lerp(mid, 0.5), mid.clone(), mid.clone().lerp(b, 0.5), b.clone()]);
      tails.forEach((x) => (x.wide = 0.013 * k));
      tail(tails[0], a, 1, k);
      if (!post) tail(tails[1], b, -1, k);
    },
  };
}

export const build = (colors) => ({ stands: { post: buildPost() }, gear: buildGear(colors), scenery: buildScenery(colors) });
