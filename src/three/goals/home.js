// For training at home: a school bag full of books, two filled water bottles,
// and the corner of a room, with a plant and a stool.
import * as THREE from "three";
import { TAU, box, cord, grain, kit, painted, rod, turned } from "./kit.js";
import { seeded } from "./shell.jsx";

const BAG = { h: 0.36, w: 0.275, d: 0.125, grip: 0.235 };
/** The school bag, about its middle: its front looks along x, its loop is `grip` above. */
function buildBag(colors) {
  const weave = painted(64, 64, (g, w, h) => {
    const r = seeded(9);
    for (let y = 0; y < h; y += 4)
      for (let x = 0; x < w; x += 4) {
        const v = 96 + ((x + y) / 4) % 2 * 50 + r() * 26;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x, y, 4, 4);
      }
  }, false);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(5, 6);
  const k = kit({
    cloth: new THREE.MeshPhysicalMaterial({ color: colors.bag, roughness: 0.84, bumpMap: weave, bumpScale: 0.8, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color("#FFB3CC") }),
    dark: new THREE.MeshPhysicalMaterial({ color: "#3B1C48", roughness: 0.8, bumpMap: weave, bumpScale: 0.6 }),
    seam: new THREE.MeshStandardMaterial({ color: "#2A1236", roughness: 0.8 }),
    sun: new THREE.MeshPhysicalMaterial({ color: "#FFC24B", roughness: 0.55, clearcoat: 0.3 }),
    metal: new THREE.MeshPhysicalMaterial({ color: "#E3E6F2", roughness: 0.25, metalness: 0.9 }),
    white: new THREE.MeshStandardMaterial({ color: "#FFF7F0", roughness: 0.85 }),
    ink: new THREE.MeshStandardMaterial({ color: "#6F7AA8", roughness: 0.9 }),
  });
  const { h, w, d, grip } = BAG;
  /** A bag is narrower and thinner at the top, and full in the middle. */
  const shape = (g) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / (h / 2);
      const z = p.getZ(i) / (w / 2);
      const top = THREE.MathUtils.smoothstep(y, 0.25, 1);
      p.setZ(i, p.getZ(i) * (1 - 0.17 * top * top));
      p.setX(i, p.getX(i) * (1 - 0.26 * top) * (1 + 0.24 * Math.max(0, 1 - y * y) * Math.max(0, 1 - z * z)));
    }
    g.computeVertexNormals();
    return g;
  };
  k.put("cloth", shape(box(d, h, w, 0.055, 9)));
  // the front pocket, and a smaller one on top of it
  const face = d / 2 + 0.012;
  k.put("dark", box(0.052, h * 0.47, w * 0.84, 0.024, 6), [face - 0.004, -h * 0.215, 0]);
  k.put("cloth", box(0.05, h * 0.27, w * 0.6, 0.02, 6), [face + 0.015, -h * 0.27, 0]);
  const loop = (x, y, tall, wide, r) =>
    Array.from({ length: 20 }, (_, i) => {
      const a = ((Math.floor(i / 5) + (i % 5) / 4) * Math.PI) / 2;
      const [sz, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][Math.floor(i / 5)];
      return [x, y + sy * (tall - r) + Math.sin(a) * r, sz * (wide - r) + Math.cos(a) * r];
    });
  k.put("seam", cord(loop(face + 0.018, -h * 0.215, h * 0.228, w * 0.41, 0.026), 0.0024, 100, true));
  k.put("seam", cord(loop(face + 0.036, -h * 0.27, h * 0.128, w * 0.29, 0.02), 0.0022, 90, true));
  // zips: over the top of the bag, and across each pocket, with bright pulls
  const over = (x) =>
    Array.from({ length: 15 }, (_, i) => {
      const a = Math.PI * (i / 14);
      return [x, h * 0.2 + Math.sin(a) ** 0.55 * h * 0.303, Math.cos(a) * w * 0.425];
    });
  k.put("metal", cord(over(0.02), 0.0036, 90));
  k.put("sun", box(0.008, 0.034, 0.011, 0.003), [0.036, h * 0.41, w * 0.3], [0.5, 0, 0.2]);
  k.put("metal", box(0.003, 0.006, w * 0.62, 0.0014), [face + 0.0225, h * 0.0, 0]);
  k.put("sun", box(0.006, 0.026, 0.01, 0.003), [face + 0.026, -h * 0.035, w * 0.24]);
  k.put("metal", box(0.003, 0.005, w * 0.42, 0.0014), [face + 0.0395, -h * 0.165, 0]);
  k.put("sun", box(0.006, 0.024, 0.009, 0.003), [face + 0.043, -h * 0.2, w * 0.15]);
  // a name label with a line of writing, and a felt star
  k.put("white", box(0.0035, 0.046, 0.088, 0.0015), [face + 0.0405, -h * 0.29, 0]);
  for (const [dy, l] of [[0.008, 0.058], [-0.007, 0.04]]) k.put("ink", box(0.002, 0.0032, l, 0.0009), [face + 0.0428, -h * 0.29 + dy, (0.058 - l) / 2]);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) star[i ? "lineTo" : "moveTo"](Math.sin((i / 10) * TAU) * (i % 2 ? 0.014 : 0.028), Math.cos((i / 10) * TAU) * (i % 2 ? 0.014 : 0.028));
  star.closePath();
  k.put("sun", new THREE.ExtrudeGeometry(star, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }).rotateY(Math.PI / 2), [d / 2 + 0.0085, h * 0.185, 0], [0, 0, 0.13]);
  // shoulder straps down the back, and the loop to carry it by
  for (const s of [1, -1]) {
    const at = [[-0.03, h / 2 - 0.02, s * 0.045], [-d / 2 - 0.012, h * 0.39, s * 0.056], [-d / 2 - 0.036, h * 0.12, s * 0.078], [-d / 2 - 0.03, -h * 0.2, s * 0.094], [-d / 2 + 0.008, -h * 0.43, s * 0.108]];
    const strap = cord(at, 0.02, 60);
    // flattened across the back
    const p = strap.attributes.position;
    const line = new THREE.CatmullRomCurve3(at.map((q) => new THREE.Vector3(...q)));
    for (let i = 0; i < p.count; i++) {
      const c = line.getPointAt(Math.min(1, Math.floor(i / 11) / 60));
      p.setX(i, c.x + (p.getX(i) - c.x) * 0.36);
    }
    strap.computeVertexNormals();
    k.put("dark", strap);
  }
  k.put("dark", cord([[-0.012, h / 2 - 0.006, 0.042], [-0.012, h / 2 + 0.028, 0.04], [-0.006, grip, 0.018], [-0.006, grip, -0.018], [-0.012, h / 2 + 0.028, -0.04], [-0.012, h / 2 - 0.006, -0.042]], 0.0078, 60));
  return k.done();
}

/** A one-litre bottle, filled, lying along z with its waist in the hand. */
function buildBottle(colors) {
  const k = kit({
    water: new THREE.MeshPhysicalMaterial({ color: "#7CCBF5", roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.86 }),
    shell: new THREE.MeshPhysicalMaterial({ color: "#E9F7FF", roughness: 0.05, transparent: true, opacity: 0.34, clearcoat: 1, depthWrite: false }),
    cap: new THREE.MeshPhysicalMaterial({ color: colors.glow, roughness: 0.42, clearcoat: 0.6 }),
    label: new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.6 }),
  });
  // from the base, past the waist you hold, to the shoulder and the neck
  const side = (inset) => [[0, -0.128], [0.024, -0.13], [0.0345, -0.124], [0.0365, -0.115], [0.0365, -0.104], [0.0352, -0.1], [0.0365, -0.096], [0.0365, -0.085], [0.0352, -0.081], [0.0365, -0.077], [0.0362, -0.066], [0.029, -0.053], [0.0225, -0.042], [0.0205, -0.02], [0.0202, 0], [0.0205, 0.02], [0.0225, 0.042], [0.029, 0.053], [0.0362, 0.066], [0.0365, 0.078], [0.0365, 0.108], [0.034, 0.12], [0.025, 0.135], [0.0165, 0.143], [0.0155, 0.15]].map(([r, y]) => [Math.max(0, r - inset), y]);
  const lay = [Math.PI / 2, 0, 0];
  k.put("water", turned([...side(0.0016).slice(0, -2), [0, 0.139]], 40), [0, 0, 0], lay);
  k.put("shell", turned(side(0), 40), [0, 0, 0], lay);
  k.put("label", turned([[0.0369, 0.08], [0.0371, 0.081], [0.0371, 0.105], [0.0369, 0.106]], 40), [0, 0, 0], lay);
  k.put("cap", turned([[0.0372, 0.0875], [0.0374, 0.088], [0.0374, 0.098], [0.0372, 0.0985]], 40), [0, 0, 0], lay);
  k.put("cap", turned([[0.0178, 0.145], [0.0185, 0.146], [0.0185, 0.164], [0.0165, 0.168], [0, 0.168]], 32), [0, 0, 0], lay);
  for (let i = 0; i < 18; i++) k.put("cap", box(0.0016, 0.0024, 0.016, 0.0006, 1), [Math.cos((i / 18) * TAU) * 0.0187, Math.sin((i / 18) * TAU) * 0.0187, 0.155], [0, 0, (i / 18) * TAU]);
  return k.done();
}

/** A corner of the room: a tall plant in a cane basket, and a stool with a steel tumbler and fruit. */
function buildCorner(colors) {
  const k = kit({
    cane: new THREE.MeshPhysicalMaterial({ color: "#D9AA6C", roughness: 0.72 }),
    band: new THREE.MeshStandardMaterial({ color: colors.glow, roughness: 0.8 }),
    soil: new THREE.MeshStandardMaterial({ color: "#4A3428", roughness: 1 }),
    stem: new THREE.MeshStandardMaterial({ color: "#7E9A57", roughness: 0.7 }),
    leaf: new THREE.MeshStandardMaterial({ color: "#3C9465", roughness: 0.55, side: THREE.DoubleSide }),
    leaf2: new THREE.MeshStandardMaterial({ color: "#69BC86", roughness: 0.55, side: THREE.DoubleSide }),
    wood: new THREE.MeshPhysicalMaterial({ map: grain("#CF9558", "#7A4319"), roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3 }),
    steel: new THREE.MeshPhysicalMaterial({ color: "#EEF2FA", roughness: 0.22, metalness: 0.62, clearcoat: 1, clearcoatRoughness: 0.12 }),
    banana: new THREE.MeshPhysicalMaterial({ color: "#F6C945", roughness: 0.5, clearcoat: 0.3 }),
    apple: new THREE.MeshPhysicalMaterial({ color: "#D8433F", roughness: 0.28, clearcoat: 0.8 }),
    guava: new THREE.MeshPhysicalMaterial({ color: "#B9CF62", roughness: 0.55 }),
    tip: new THREE.MeshStandardMaterial({ color: "#5A3B22", roughness: 0.9 }),
  });
  // the basket: canes wound round, one row on another
  const p = [-0.5, 0, 0];
  const wide = (t) => 0.098 + 0.036 * Math.sin(Math.PI * (0.12 + t * 0.72));
  for (let i = 0; i < 17; i++) {
    const r = wide(i / 16);
    const ring = Array.from({ length: 44 }, (_, j) => {
      const a = (j / 44) * TAU;
      const d = r + (j % 2 ? 0.0032 : -0.0032) * (i % 2 ? 1 : -1);
      return [p[0] + Math.cos(a) * d, 0.0085 + i * 0.0135, p[2] + Math.sin(a) * d];
    });
    k.put(i === 11 || i === 12 ? "band" : "cane", cord(ring, 0.0076, 132, true));
  }
  k.put("soil", turned([[0, 0.2], [0.11, 0.196]], 32), p);
  const r = seeded(14);
  // arching fronds, each with leaflets down both sides
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39996 + 0.4;
    const tall = 0.5 + r() * 0.26;
    const out = 0.11 + (i / 10) * 0.15;
    const at = (t) => new THREE.Vector3(p[0] + Math.cos(a) * (0.02 + out * t ** 1.9), 0.19 + tall * (t - 0.2 * t ** 3.2), p[2] + Math.sin(a) * (0.02 + out * t ** 1.9));
    k.put("stem", cord(Array.from({ length: 7 }, (_, j) => at(j / 6).toArray()), 0.0034, 24));
    for (let j = 0; j < 13; j++) {
      const t = 0.4 + (j / 13) * 0.6;
      const [c, d] = [at(t), at(Math.min(1, t + 0.02)).sub(at(t - 0.02)).normalize()];
      const across = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      for (const s of [1, -1]) {
        const long = (0.115 - 0.05 * Math.abs(t - 0.62) * 2) * (0.9 + r() * 0.2);
        const g = new THREE.PlaneGeometry(0.0155, long, 2, 6);
        const q = g.attributes.position;
        for (let m = 0; m < q.count; m++) {
          const u = q.getY(m) / long + 0.5;
          q.setXYZ(m, q.getX(m) * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) ** 0.7, u * long, -(u ** 2) * long * 0.34 + Math.abs(q.getX(m)) * 0.6);
        }
        g.computeVertexNormals();
        const dir = across.clone().multiplyScalar(s * 0.86).addScaledVector(d, 0.62).normalize();
        const face = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
        const side = new THREE.Vector3().crossVectors(dir, face);
        g.applyMatrix4(new THREE.Matrix4().makeBasis(side, dir, face).setPosition(c));
        k.put(j % 3 ? "leaf" : "leaf2", g);
      }
    }
  }
  // the stool
  const b = [0.5, 0, 0];
  const top = 0.43;
  k.put("wood", turned([[0, top - 0.03], [0.142, top - 0.03], [0.15, top - 0.024], [0.152, top - 0.01], [0.147, top], [0, top]], 56), b);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.6;
    k.put("wood", rod(0.0155, 0.0115, 16), [b[0] + Math.cos(a) * 0.115, top / 2 - 0.012, b[2] + Math.sin(a) * 0.115], [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12], [1, top - 0.02, 1]);
  }
  k.put("wood", new THREE.TorusGeometry(0.122, 0.0075, 10, 48), [b[0], 0.15, b[2]], [Math.PI / 2, 0, 0]);
  const on = (x, y, z) => [b[0] + x, top + y, b[2] + z];
  k.put("steel", turned([[0, 0.003], [0.024, 0.003], [0.026, 0], [0.028, 0.004], [0.0335, 0.084], [0.0352, 0.088], [0.0335, 0.0885], [0.0315, 0.083], [0.0265, 0.008], [0, 0.007]], 40), on(-0.085, 0, 0.035));
  // a steel bowl of fruit
  const bowl = [0.032, 0, -0.01];
  k.put("steel", turned([[0, 0.006], [0.035, 0.006], [0.037, 0], [0.041, 0.002], [0.042, 0.008], [0.072, 0.032], [0.084, 0.056], [0.0865, 0.058], [0.0845, 0.0605], [0.07, 0.036], [0.038, 0.012], [0, 0.011]], 56), on(...bowl));
  const fruit = (mat, r0, x, y, z) => {
    k.put(mat, turned(Array.from({ length: 22 }, (_, i) => { const a = (i / 21) * Math.PI; const s = Math.sin(a); return [Math.max(0, r0 * s * (1 + 0.06 * Math.cos(a))), -r0 * 0.94 * Math.cos(a) - r0 * 0.16 * Math.exp(-((s / 0.22) ** 2)) * -Math.cos(a)]; }), 32), on(bowl[0] + x, y, bowl[2] + z), [0.18, 0, -0.14]);
    k.put("tip", rod(0.0016, 0.0022, 8), on(bowl[0] + x + 0.003, y + r0 * 0.93, bowl[2] + z), [0.18, 0, -0.25], [1, 0.016, 1]);
  };
  fruit("apple", 0.034, -0.026, 0.058, 0.026);
  fruit("guava", 0.031, 0.034, 0.055, 0.03);
  fruit("apple", 0.032, 0.012, 0.056, -0.036);
  for (let i = 0; i < 3; i++) {
    const pts = Array.from({ length: 9 }, (_, j) => { const u = j / 8 - 0.5; return on(bowl[0] + u * 0.155, 0.112 - u * u * 0.17 + i * 0.004, bowl[2] - 0.012 + i * 0.021 + u * u * (i - 1) * 0.05); });
    const g = cord(pts, 0.0142, 40);
    const q = g.attributes.position;
    const line = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)));
    for (let m = 0; m < q.count; m++) {
      const u = Math.min(1, Math.floor(m / 11) / 40);
      const c = line.getPointAt(u);
      const s = Math.min(1, Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, u))) ** 0.55 + 0.1);
      q.setXYZ(m, c.x + (q.getX(m) - c.x) * s, c.y + (q.getY(m) - c.y) * s, c.z + (q.getZ(m) - c.z) * s);
    }
    g.computeVertexNormals();
    k.put("banana", g);
    for (const e of [pts[0], pts[8]]) k.put("tip", new THREE.SphereGeometry(0.0048, 10, 8), e);
  }
  return k.done();
}

export function build(colors) {
  return {
    scenery: buildCorner(colors),
    bag: { ...buildBag(colors), grip: BAG.grip },
    held: [buildBottle(colors), buildBottle(colors)],
  };
}
