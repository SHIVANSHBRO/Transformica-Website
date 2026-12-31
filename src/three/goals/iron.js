// Barbells, plates and a rack, in metres. A bar and its plates lie along z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kit, painted } from "./kit.js";

/** Plates by their weight: how far across and how thick they are, and their colour. */
export const PLATES = {
  20: { r: 0.225, t: 0.05, color: "#2D6BE0" },
  15: { r: 0.2, t: 0.044, color: "#F2B632" },
  10: { r: 0.165, t: 0.038, color: "#2FA565" },
  5: { r: 0.12, t: 0.03, color: "#F1F2F5" },
  2.5: { r: 0.095, t: 0.024, color: "#E8434A" },
  1.25: { r: 0.075, t: 0.018, color: "#A9B3C2" },
};
const HOLE = 0.0265;

const lathe = (pts, n = 72) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n).rotateX(Math.PI / 2);

/** The number on a plate, printed round its hub. */
const face = (kg, dark) =>
  painted(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    g.translate(256, 256);
    g.fillStyle = g.strokeStyle = dark ? "rgba(20,24,38,0.86)" : "rgba(255,255,255,0.94)";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const flip of [0, Math.PI]) {
      g.save();
      g.rotate(flip);
      g.font = '700 104px "Sora Variable", Sora, sans-serif';
      g.fillText(String(kg), 0, -172);
      g.restore();
      g.save();
      g.rotate(flip + Math.PI / 2);
      g.font = '700 46px "Sora Variable", Sora, sans-serif';
      g.fillText("KG", 0, -186);
      g.restore();
    }
    g.lineWidth = 4;
    for (const r of [112, 244]) {
      g.globalAlpha = 0.6;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
    }
  });

/** One plate about its middle. Call `dispose` when done. */
export function buildPlate(kg, size = 1) {
  const { r: R, t: T, color } = PLATES[kg];
  const [r, h] = [R * size, (T * size) / 2];
  const inner = r * 0.72;
  const body = lathe([[HOLE + 0.012, -h * 0.55], [inner, -h * 0.55], [inner + r * 0.05, -h], [r * 0.965, -h], [r, -h * 0.72], [r, h * 0.72], [r * 0.965, h], [inner + r * 0.05, h], [inner, h * 0.55], [HOLE + 0.012, h * 0.55]]);
  const hub = lathe([[HOLE, -h * 0.94], [HOLE + 0.015, -h * 0.94], [HOLE + 0.018, -h * 0.7], [HOLE + 0.019, h * 0.7], [HOLE + 0.015, h * 0.94], [HOLE, h * 0.94], [HOLE, -h * 0.94]], 40);
  const ring = new THREE.RingGeometry(HOLE + 0.02, inner * 0.985, 64);
  const label = mergeGeometries([ring.clone().translate(0, 0, h * 0.55 + 0.0006), ring.clone().rotateY(Math.PI).translate(0, 0, -h * 0.55 - 0.0006)]);
  ring.dispose();
  const pale = new THREE.Color(color).getHSL({}).l > 0.62;
  const mats = [
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.46, clearcoat: 0.4, clearcoatRoughness: 0.35 }),
    new THREE.MeshPhysicalMaterial({ color: "#D6DDE8", roughness: 0.24, metalness: 0.92 }),
    new THREE.MeshPhysicalMaterial({ map: face(kg, pale), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1 }),
  ];
  const root = new THREE.Group();
  [body, hub, label].forEach((g, i) => {
    const m = new THREE.Mesh(g, mats[i]);
    m.castShadow = i < 2;
    m.receiveShadow = true;
    root.add(m);
  });
  root.userData.thick = h * 2;
  return {
    root,
    dispose() {
      [body, hub, label].forEach((g) => g.dispose());
      mats[2].map.dispose();
      mats.forEach((m) => m.dispose());
    },
  };
}

const knurl = () =>
  painted(64, 64, (g) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = "#F0F0F0";
    g.lineWidth = 3;
    for (let i = -64; i < 128; i += 16) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 64, 64);
      g.moveTo(i + 64, 0);
      g.lineTo(i, 64);
      g.stroke();
    }
  }, false);

export const SLEEVE = 0.57; // where a bar's sleeves begin, from its middle
/** A bar about 1.8 m long, with grip marks, sleeves that turn and end caps. */
export function buildBar() {
  const rough = knurl();
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(8, 60);
  const k = kit({
    steel: new THREE.MeshPhysicalMaterial({ color: "#CBD3DF", roughness: 0.26, metalness: 0.94 }),
    grip: new THREE.MeshPhysicalMaterial({ color: "#AEB8C7", roughness: 0.42, metalness: 0.9, bumpMap: rough, bumpScale: 1.4 }),
    sleeve: new THREE.MeshPhysicalMaterial({ color: "#E3E8EF", roughness: 0.18, metalness: 0.96 }),
    dark: new THREE.MeshPhysicalMaterial({ color: "#20273B", roughness: 0.4, metalness: 0.5, clearcoat: 0.6 }),
  });
  const turn = [Math.PI / 2, 0, 0];
  const cyl = (r, l, n = 32) => new THREE.CylinderGeometry(r, r, l, n);
  k.put("steel", cyl(0.014, SLEEVE * 2), [0, 0, 0], turn);
  for (const s of [1, -1]) {
    k.put("grip", cyl(0.0146, 0.3), [0, 0, s * 0.32], turn);
    k.put("dark", cyl(0.0149, 0.006), [0, 0, s * 0.4], turn);
    k.put("sleeve", cyl(0.034, 0.016), [0, 0, s * (SLEEVE - 0.004)], turn);
    k.put("sleeve", cyl(0.0255, 0.012), [0, 0, s * (SLEEVE + 0.01)], turn);
    k.put("sleeve", cyl(0.025, 0.34), [0, 0, s * (SLEEVE + 0.17)], turn);
    k.put("dark", cyl(0.0215, 0.004), [0, 0, s * (SLEEVE + 0.341)], turn);
    k.put("steel", cyl(0.006, 0.003), [0, 0, s * (SLEEVE + 0.344)], turn);
    for (let i = 0; i < 6; i++) k.put("steel", new THREE.TorusGeometry(0.0251, 0.0006, 6, 40), [0, 0, s * (SLEEVE + 0.24 + i * 0.012)]);
  }
  const made = k.done();
  const drop = made.dispose;
  made.dispose = () => (rough.dispose(), drop());
  return made;
}

/** A spring clip that keeps the plates on. */
export function buildClip(color) {
  const k = kit({ a: new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.6 }), steel: new THREE.MeshPhysicalMaterial({ color: "#D6DDE8", roughness: 0.24, metalness: 0.92 }) });
  k.put("a", lathe([[HOLE - 0.001, -0.013], [0.04, -0.013], [0.043, -0.009], [0.043, 0.009], [0.04, 0.013], [HOLE - 0.001, 0.013], [HOLE - 0.001, -0.013]], 44));
  k.put("a", new RoundedBoxGeometry(0.016, 0.034, 0.02, 3, 0.005), [0, 0.053, 0], [0, 0, 0.12]);
  k.put("steel", new THREE.CylinderGeometry(0.004, 0.004, 0.028, 14), [0.006, 0.042, 0], [Math.PI / 2, 0, 0]);
  return k.done();
}

/** A squat rack with holes down its posts. It stands across z, facing x. */
export function buildRack(colors, { high = 1.9, wide = 1.06 } = {}) {
  const k = kit({
    frame: new THREE.MeshPhysicalMaterial({ color: colors.frame, roughness: 0.42, metalness: 0.45, clearcoat: 0.5 }),
    hole: new THREE.MeshStandardMaterial({ color: "#05070D", roughness: 0.9 }),
    accent: new THREE.MeshPhysicalMaterial({ color: colors.glow, roughness: 0.42, clearcoat: 0.5 }),
    steel: new THREE.MeshPhysicalMaterial({ color: "#C6CEDA", roughness: 0.28, metalness: 0.9 }),
  });
  const bx = (w, h, d, r = 0.006) => new RoundedBoxGeometry(w, h, d, 3, r);
  for (const s of [1, -1]) {
    const z = (s * wide) / 2;
    k.put("frame", bx(0.06, high, 0.06), [0, high / 2, z]);
    k.put("frame", bx(0.62, 0.05, 0.06), [0.02, 0.026, z]);
    k.put("frame", bx(0.05, 0.62, 0.05), [-0.13, 0.27, z], [0, 0, -0.5]);
    k.put("accent", bx(0.066, 0.02, 0.066), [0, high + 0.008, z]);
    for (let y = 0.3; y < high - 0.08; y += 0.075) k.put("hole", new THREE.CylinderGeometry(0.0095, 0.0095, 0.0024, 18), [0.0302, y, z], [0, 0, Math.PI / 2]);
    // the hooks the bar rests in
    k.put("accent", bx(0.1, 0.022, 0.05), [0.07, 1.27, z]);
    k.put("accent", bx(0.018, 0.07, 0.05), [0.115, 1.295, z]);
    k.put("steel", new THREE.CylinderGeometry(0.008, 0.008, 0.09, 16), [0, 1.27, z], [Math.PI / 2, 0, 0]);
  }
  k.put("frame", bx(0.06, 0.06, wide), [0, high - 0.04, 0]);
  k.put("steel", new THREE.CylinderGeometry(0.016, 0.016, wide, 24), [0.14, high - 0.02, 0], [Math.PI / 2, 0, 0]);
  for (const s of [1, -1]) k.put("frame", bx(0.16, 0.05, 0.04), [0.07, high - 0.02, (s * wide) / 2]);
  return k.done();
}

/** A flat bench along x, under someone lying with their head towards -x; `posts` adds the uprights a bar rests in. */
export function buildBench(colors, top, { posts = false, at = [-0.2, 0] } = {}) {
  const k = kit({
    frame: new THREE.MeshPhysicalMaterial({ color: colors.frame ?? "#27455A", roughness: 0.4, metalness: 0.45, clearcoat: 0.5 }),
    pad: new THREE.MeshPhysicalMaterial({ color: colors.pad ?? colors.seat, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.5 }),
    seam: new THREE.MeshPhysicalMaterial({ color: colors.glow, roughness: 0.5, clearcoat: 0.4 }),
    iron: new THREE.MeshPhysicalMaterial({ color: "#12151F", roughness: 0.6 }),
    steel: new THREE.MeshPhysicalMaterial({ color: "#C6CEDA", roughness: 0.28, metalness: 0.9 }),
  });
  const bx = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const [x, z] = at;
  k.put("pad", bx(1.26, 0.07, 0.29, 0.03), [x, top - 0.035, z]);
  k.put("seam", bx(1.235, 0.007, 0.297, 0.003), [x, top - 0.043, z]);
  k.put("frame", bx(1.02, 0.055, 0.065), [x, top - 0.1, z]);
  for (const s of [1, -1]) {
    k.put("frame", bx(0.06, top - 0.12, 0.06), [x + s * 0.42, (top - 0.11) / 2, z]);
    k.put("frame", bx(0.065, 0.04, 0.5), [x + s * 0.42, 0.021, z]);
    for (const w of [1, -1]) k.put("iron", bx(0.074, 0.046, 0.045), [x + s * 0.42, 0.023, z + w * 0.245]);
  }
  if (posts)
    for (const s of [1, -1]) {
      const [px, pz] = [x - 0.4, z + s * 0.46];
      k.put("frame", bx(0.06, 1.12, 0.06), [px, 0.56, pz]);
      k.put("frame", bx(0.5, 0.045, 0.065), [px + 0.05, 0.023, pz]);
      k.put("frame", bx(0.05, 0.05, 0.34), [px, 0.3, z + s * 0.29]);
      for (let y = 0.5; y < 1.08; y += 0.075) k.put("iron", new THREE.CylinderGeometry(0.0095, 0.0095, 0.0024, 18), [px + 0.0302, y, pz], [0, 0, Math.PI / 2]);
      k.put("seam", bx(0.1, 0.022, 0.052, 0.006), [px + 0.07, 1.02, pz]);
      k.put("seam", bx(0.018, 0.075, 0.052, 0.006), [px + 0.115, 1.046, pz]);
      k.put("steel", new THREE.CylinderGeometry(0.008, 0.008, 0.09, 16), [px, 1.02, pz], [Math.PI / 2, 0, 0]);
    }
  return k.done();
}
