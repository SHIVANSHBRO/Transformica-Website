// For the after-pregnancy exercises: a wooden cradle hung from its stand, with
// a swaddled baby asleep on their back inside, and felt stars above them.
// The cradle's long side is along x, and its middle is at 0.
import * as THREE from "three";
import { blanket, swaddle } from "./baby.js";
import { TAU, V, box, cord, grain, kit, rod, turned } from "./kit.js";

const BAR = 0.86; // the rail the cradle swings from
const BED = 0.36; // the top of the mattress

/** A turned leg or spindle: rings and swells along a rod one unit long, about its middle. */
const spindle = (r, beads, n = 14) => {
  const pts = [[0, -0.5]];
  for (let i = 0; i <= 60; i++) {
    const y = i / 60 - 0.5;
    let k = 1;
    for (const [at, wide, size] of beads) k += size * Math.exp(-(((y - at) / wide) ** 2));
    pts.push([r * k, y]);
  }
  pts.push([0, 0.5]);
  return turned(pts, n);
};
/** Lays a unit-long rod from a to b. */
function between(k, mat, geo, a, b) {
  const [p, q] = [V(...a), V(...b)];
  const d = q.clone().sub(p);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
  k.put(mat, geo, p.lerp(q, 0.5).toArray(), [e.x, e.y, e.z], [1, d.length(), 1]);
}
/** A flat shape with soft, stuffed edges. */
function felt(draw, deep = 0.012) {
  const s = new THREE.Shape();
  draw(s);
  return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, -deep / 2);
}
const star = (r) =>
  felt((s) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const d = i % 2 ? r * 0.52 : r;
      s[i ? "lineTo" : "moveTo"](Math.sin(a) * d, Math.cos(a) * d);
    }
    s.closePath();
  });
const moon = (r) =>
  felt((s) => {
    s.absarc(0, 0, r, 0.72, TAU - 0.72, false);
    s.absarc(r * 0.62, 0, r * 0.68, TAU - 1.32, 1.32, true);
    s.closePath();
  });

function buildStand() {
  const k = kit({
    wood: new THREE.MeshPhysicalMaterial({ map: grain("#CF9558", "#7A4319"), roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    brass: new THREE.MeshPhysicalMaterial({ color: "#E8BE72", roughness: 0.24, metalness: 0.9 }),
  });
  for (const s of [1, -1]) {
    const x = s * 0.43;
    for (const z of [0.2, -0.2]) {
      between(k, "wood", spindle(0.0145, [[-0.36, 0.03, 0.5], [-0.28, 0.02, 0.35], [0.0, 0.16, 0.35], [0.3, 0.02, 0.45], [0.37, 0.03, 0.55]], 20), [x, 0.012, z], [x, BAR - 0.005, z * 0.09]);
      k.put("wood", new THREE.SphereGeometry(0.02, 20, 14), [x, 0.018, z]);
    }
    between(k, "wood", spindle(0.0105, [[0, 0.12, 0.6], [-0.2, 0.02, 0.5], [0.2, 0.02, 0.5]], 16), [x, 0.17, -0.165], [x, 0.17, 0.165]);
    k.put("wood", new THREE.SphereGeometry(0.03, 24, 18), [x, BAR, 0]);
    k.put("brass", turned([[0, -0.004], [0.02, -0.004], [0.01, 0.002], [0.014, 0.012], [0.012, 0.022], [0, 0.026]], 24), [x, BAR + 0.03, 0]);
  }
  between(k, "wood", spindle(0.0125, [[-0.42, 0.02, 0.5], [0.42, 0.02, 0.5], [0, 0.03, 0.4], [-0.1, 0.012, 0.35], [0.1, 0.012, 0.35]], 20), [-0.43, BAR, 0], [0.43, BAR, 0]);
  between(k, "wood", spindle(0.0125, [[0, 0.1, 0.45]], 18), [-0.43, 0.17, 0], [0.43, 0.17, 0]);
  return k.done();
}

/** What swings: the cradle, its mattress and the baby. Measured down from the rail. */
function buildBed(colors) {
  const skin = "#DFA17D";
  const k = kit({
    wood: new THREE.MeshPhysicalMaterial({ map: grain("#DDA868", "#8A5222"), roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    brass: new THREE.MeshPhysicalMaterial({ color: "#E8BE72", roughness: 0.24, metalness: 0.9 }),
    linen: new THREE.MeshPhysicalMaterial({ color: "#FFF7EC", roughness: 0.92, sheen: 0.5, sheenRoughness: 0.6 }),
    piping: new THREE.MeshStandardMaterial({ color: colors.glow, roughness: 0.8 }),
    cloth: new THREE.MeshPhysicalMaterial({ map: blanket(), roughness: 0.84, sheen: 0.6, sheenColor: new THREE.Color("#FFE0C8"), sheenRoughness: 0.5, side: THREE.DoubleSide }),
    skin: new THREE.MeshPhysicalMaterial({ color: skin, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color("#FFD0B4") }),
    blush: new THREE.MeshStandardMaterial({ color: "#D98570", roughness: 0.7 }),
    hair: new THREE.MeshStandardMaterial({ color: "#3A2520", roughness: 0.85 }),
  });
  const y = (h) => h - BAR;
  // headboards, with an arch and a heart cut through
  for (const s of [1, -1]) {
    const b = new THREE.Shape();
    b.moveTo(-0.15, 0);
    b.lineTo(0.15, 0);
    b.lineTo(0.172, 0.19);
    b.bezierCurveTo(0.15, 0.205, 0.12, 0.2, 0.105, 0.225);
    b.bezierCurveTo(0.075, 0.275, -0.075, 0.275, -0.105, 0.225);
    b.bezierCurveTo(-0.12, 0.2, -0.15, 0.205, -0.172, 0.19);
    b.closePath();
    const heart = new THREE.Path();
    heart.moveTo(0, 0.168);
    heart.bezierCurveTo(-0.04, 0.195, -0.032, 0.226, -0.012, 0.224);
    heart.bezierCurveTo(-0.004, 0.223, 0, 0.217, 0, 0.212);
    heart.bezierCurveTo(0, 0.217, 0.004, 0.223, 0.012, 0.224);
    heart.bezierCurveTo(0.032, 0.226, 0.04, 0.195, 0, 0.168);
    b.holes.push(heart);
    const g = new THREE.ExtrudeGeometry(b, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 18 }).translate(0, 0, -0.006).rotateY(Math.PI / 2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 2.2);
    k.put("wood", g, [s * 0.355, y(0.29), 0]);
    // brass rods up to the rail
    for (const z of [0.1, -0.1]) {
      between(k, "brass", rod(0.0042, 0.0042, 12), [s * 0.355, y(0.5), z], [s * 0.355, 0.004, 0]);
      k.put("brass", new THREE.SphereGeometry(0.0085, 16, 12), [s * 0.355, y(0.5), z]);
    }
    k.put("brass", new THREE.TorusGeometry(0.019, 0.0042, 10, 28), [s * 0.355, 0, 0], [0, Math.PI / 2, 0]);
  }
  // rails and spindles down both long sides
  for (const s of [1, -1]) {
    const [low, high] = [[y(0.315), s * 0.148], [y(0.462), s * 0.164]];
    k.put("wood", rod(0.0092, 0.0092, 16), [0, low[0], low[1]], [0, 0, Math.PI / 2], [1, 0.71, 1]);
    k.put("wood", rod(0.0118, 0.0118, 18), [0, high[0], high[1]], [0, 0, Math.PI / 2], [1, 0.71, 1]);
    for (let i = 0; i < 12; i++) {
      const x = -0.302 + i * (0.604 / 11);
      between(k, "wood", spindle(0.0052, [[0, 0.1, 0.75], [-0.2, 0.03, 0.4], [0.2, 0.03, 0.4]], 10), [x, low[0], low[1]], [x, high[0], high[1]]);
    }
  }
  k.put("wood", box(0.7, 0.012, 0.3, 0.005), [0, y(0.306), 0]);
  // a firm, flat mattress with a coloured edge
  k.put("linen", box(0.672, 0.046, 0.278, 0.02, 6), [0, y(BED - 0.023), 0]);
  const edge = Array.from({ length: 24 }, (_, i) => {
    const a = ((Math.floor(i / 6) + (i % 6) / 5) * Math.PI) / 2;
    const [sx, sz] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][Math.floor(i / 6)];
    return [sx * 0.312 + Math.cos(a) * 0.022, y(BED - 0.008), sz * 0.115 + Math.sin(a) * 0.022];
  });
  k.put("piping", cord(edge, 0.0036, 120, true));

  // the baby, on their back, with the face turned a little towards us
  const size = 1.36;
  const lie = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);
  const place = new THREE.Matrix4().makeTranslation(-0.235, y(BED) + 0.0705 * size, 0.005).multiply(new THREE.Matrix4().makeScale(size, size, size)).multiply(lie);
  const on = (mat, g, m = new THREE.Matrix4()) => k.put(mat, g.applyMatrix4(place.clone().multiply(m)));
  on("cloth", swaddle());
  const head = new THREE.Matrix4().compose(V(0.012, 0.294, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.62, 0.04)), V(1, 1, 1));
  const face = (mat, g, at = [0, 0, 0], spin = [0, 0, 0]) => on(mat, g, head.clone().multiply(new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...spin)), V(1, 1, 1))));
  face("skin", new THREE.SphereGeometry(0.052, 48, 36).scale(0.98, 1.05, 0.97));
  face("hair", new THREE.SphereGeometry(0.0537, 48, 24, 0, TAU, 0, Math.PI * 0.43).scale(0.98, 1.05, 0.97), [0.001, 0.0008, 0], [0, 0, -0.72]);
  face("skin", new THREE.SphereGeometry(0.0066, 18, 14).scale(1, 0.85, 1.05), [-0.0508, -0.009, 0]);
  for (const s of [1, -1]) {
    face("skin", new THREE.SphereGeometry(0.0115, 18, 14).scale(0.9, 1.2, 0.45), [0.004, -0.008, s * 0.0495]);
    face("skin", new THREE.SphereGeometry(0.0175, 24, 18), [-0.0345, -0.0185, s * 0.0195]);
    // closed eyes
    face("hair", new THREE.TorusGeometry(0.0078, 0.00125, 8, 20, Math.PI * 0.8).rotateZ(Math.PI * 1.1).rotateY(-Math.PI / 2), [-0.0478, 0.0068, s * 0.0185], [0, s * 0.36, 0]);
  }
  face("blush", new THREE.SphereGeometry(0.0052, 16, 12).scale(0.5, 0.55, 1.15), [-0.0478, -0.0232, 0]);
  return k.done();
}

/** Felt shapes on strings along the rail, well above the baby. */
function buildStars(colors) {
  const k = kit({
    string: new THREE.MeshStandardMaterial({ color: "#F3E4CF", roughness: 0.9 }),
    sun: new THREE.MeshPhysicalMaterial({ color: "#F8C55A", roughness: 0.86, sheen: 0.6 }),
    coral: new THREE.MeshPhysicalMaterial({ color: colors.glow, roughness: 0.86, sheen: 0.6 }),
    mint: new THREE.MeshPhysicalMaterial({ color: "#86C8AE", roughness: 0.86, sheen: 0.6 }),
  });
  for (const [x, drop, mat, geo] of [[-0.25, 0.075, "coral", star(0.024)], [-0.13, 0.12, "sun", star(0.03)], [0, 0.085, "sun", moon(0.03)], [0.13, 0.125, "mint", star(0.028)], [0.25, 0.08, "coral", star(0.024)]]) {
    k.put("string", rod(0.0011, 0.0011, 6), [x, -drop / 2, 0], [0, 0, 0], [1, drop, 1]);
    k.put(mat, geo, [x, -drop - 0.022, 0], [0, x * 1.6, 0]);
  }
  return k.done();
}

export function build(colors) {
  const parts = { stand: buildStand(), bed: buildBed(colors), stars: buildStars(colors) };
  const root = new THREE.Group();
  root.add(...Object.values(parts).map((p) => p.root));
  parts.bed.root.position.y = parts.stars.root.position.y = BAR;
  return {
    scenery: {
      root,
      /** A slow, steady rock, about as fast as a sleeping breath. */
      tick(t) {
        parts.bed.root.rotation.x = Math.sin(t * 1.25) * 0.05;
        parts.stars.root.rotation.x = Math.sin(t * 1.25 - 0.9) * 0.07;
      },
      dispose: () => Object.values(parts).forEach((p) => p.dispose()),
    },
  };
}
