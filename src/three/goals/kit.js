// What the 3D sets are made with: shapes with soft edges, and a kit that joins
// everything sharing a material into one piece, so a full desk or a cradle
// costs a handful of draws. In metres: x forward, y up, z towards the camera.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seeded } from "./shell.jsx";

export const TAU = Math.PI * 2;
export const V = (...a) => new THREE.Vector3(...a);
export const box = (w, h, d, r = 0.008, n = 3) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const rod = (a, b, n = 20) => new THREE.CylinderGeometry(a, b ?? a, 1, n);
export const turned = (points, n = 48) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n);
export const cord = (points, r, n = 40, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p)), closed), n, r, 10, closed);

/** Collects shapes by material, then joins them. */
export function kit(materials) {
  const parts = {};
  const root = new THREE.Group();
  return {
    put(mat, geo, at = [0, 0, 0], turn = [0, 0, 0], size = 1) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
      const s = typeof size === "number" ? [size, size, size] : size;
      g.applyMatrix4(new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), V(...s)));
      (parts[mat] ??= []).push(g);
      geo.dispose();
    },
    done() {
      const meshes = Object.entries(parts).map(([k, list]) => {
        const m = new THREE.Mesh(mergeGeometries(list), materials[k]);
        list.forEach((g) => g.dispose());
        m.castShadow = !materials[k].isMeshBasicMaterial;
        m.receiveShadow = true;
        root.add(m);
        return m;
      });
      return {
        root,
        dispose() {
          meshes.forEach((m) => m.geometry.dispose());
          for (const m of Object.values(materials)) {
            m.map?.dispose();
            m.bumpMap?.dispose();
            m.dispose();
          }
        },
      };
    },
  };
}

export function painted(w, h, draw, color = true) {
  const c = document.createElement("canvas");
  [c.width, c.height] = [w, h];
  // drawn by the processor: a long queue of strokes would hold up the graphics card just when the scene needs it
  draw(c.getContext("2d", { willReadFrequently: true }), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Wood with a long grain. */
export const grain = (base, dark) =>
  painted(512, 256, (g, w, h) => {
    const r = seeded(11);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const y = r() * h;
      g.strokeStyle = dark;
      g.globalAlpha = 0.05 + r() * 0.16;
      g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 16, w * 0.65, y + (r() - 0.5) * 16, w, y + (r() - 0.5) * 10);
      g.stroke();
    }
  });

/** Leaves on arching stems, for a pot. */
export function plant(k, mats, at, size, seed) {
  const r = seeded(seed);
  for (let i = 0; i < 17; i++) {
    const long = (0.13 + r() * 0.1) * size;
    const leaf = new THREE.PlaneGeometry(0.052 * size, long, 4, 10);
    const p = leaf.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) / long + 0.5;
      const wide = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.8;
      const x = p.getX(j);
      p.setXYZ(j, x * wide, t * long, -(t ** 2) * long * (0.35 + 0.5 * ((i * 7) % 5) / 5) + Math.abs(x) * 0.55);
    }
    leaf.computeVertexNormals();
    k.put(mats[i % mats.length], leaf, at, [-0.12 - r() * 0.75, i * 2.39996, 0, "YXZ"]);
  }
}
