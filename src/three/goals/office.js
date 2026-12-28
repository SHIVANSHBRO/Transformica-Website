// What the working-day exercises are done with: an office desk with everything
// on it, a laptop bag, and the corner of a hotel room. Everything that shares a
// material is joined into one piece, so a full desk costs a handful of draws.
// Directions as in moves.js: x forward, y up, z towards the camera; in metres.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { DESK } from "./moves.js";
import { seeded } from "./shell.jsx";

const TAU = Math.PI * 2;
const V = (...a) => new THREE.Vector3(...a);
const box = (w, h, d, r = 0.008, n = 3) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const rod = (a, b, n = 20) => new THREE.CylinderGeometry(a, b ?? a, 1, n);
const turned = (points, n = 48) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n);
const cord = (points, r, n = 40, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p)), closed), n, r, 10, closed);

/** Collects shapes by material, then joins them. */
function kit(materials) {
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

function painted(w, h, draw, color = true) {
  const c = document.createElement("canvas");
  [c.width, c.height] = [w, h];
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Wood with a long grain. */
const grain = (base, dark) =>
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

/** A day's calendar on the laptop: meetings all day, and one slot that's yours. */
const calendar = (green) =>
  painted(512, 320, (g, w, h) => {
    g.fillStyle = "#F7F9FF";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#141B3D";
    g.fillRect(0, 0, w, 42);
    for (const [i, c] of ["#FF7F6B", "#FFC24B", green].entries()) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(24 + i * 22, 21, 6.5, 0, TAU);
      g.fill();
    }
    const r = seeded(5);
    for (let d = 0; d < 5; d++) {
      const x = 14 + d * 98;
      g.fillStyle = "#E5EAF8";
      g.fillRect(x, 56, 90, h - 70);
      for (let y = 62; y < h - 34; ) {
        const tall = 22 + r() * 34;
        g.fillStyle = ["#AFC1FF", "#C9D3F2", "#93A9F5"][Math.floor(r() * 3)];
        g.beginPath();
        g.roundRect(x + 5, y, 80, Math.min(tall, h - 20 - y), 6);
        g.fill();
        y += tall + 6 + r() * 12;
      }
    }
    g.fillStyle = green;
    g.beginPath();
    g.roundRect(14 + 2 * 98 - 3, 150, 96, 62, 10);
    g.fill();
    g.fillStyle = "#04271B";
    g.font = "800 34px Manrope, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("20 min", 14 + 2 * 98 + 45, 182, 86);
  });

/** Leaves on arching stems, for a pot. */
function plant(k, mats, at, size, seed) {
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

/** The desk. Its near edge is at x = 0 and its top at DESK. */
export function buildDesk(colors) {
  const k = kit({
    wood: new THREE.MeshPhysicalMaterial({ map: grain("#D9A870", "#7A4A22"), roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35 }),
    steel: new THREE.MeshPhysicalMaterial({ color: "#2A3158", roughness: 0.38, metalness: 0.55, clearcoat: 0.4 }),
    silver: new THREE.MeshPhysicalMaterial({ color: "#C9D0E2", roughness: 0.3, metalness: 0.85 }),
    keys: new THREE.MeshStandardMaterial({ color: "#20264A", roughness: 0.6 }),
    screen: new THREE.MeshBasicMaterial({ map: calendar(colors.glow), toneMapped: false }),
    white: new THREE.MeshPhysicalMaterial({ color: "#F7F6F2", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    accent: new THREE.MeshPhysicalMaterial({ color: colors.seat, roughness: 0.45, clearcoat: 0.5 }),
    tea: new THREE.MeshPhysicalMaterial({ color: "#A7673A", roughness: 0.2, clearcoat: 1 }),
    leaf: new THREE.MeshStandardMaterial({ color: "#3E9A63", roughness: 0.6, side: THREE.DoubleSide }),
    leaf2: new THREE.MeshStandardMaterial({ color: "#6CBF84", roughness: 0.6, side: THREE.DoubleSide }),
    soil: new THREE.MeshStandardMaterial({ color: "#4A3428", roughness: 1 }),
    bulb: new THREE.MeshBasicMaterial({ color: "#FFF0C4", toneMapped: false }),
    paper: new THREE.MeshStandardMaterial({ color: "#FFFDF6", roughness: 0.9 }),
  });
  const y = DESK;
  const [deep, wide] = [0.64, 1.26];
  k.put("wood", box(wide, 0.036, deep, 0.012, 4), [deep / 2, y - 0.018, 0], [0, Math.PI / 2, 0]);
  // a frame at each end, a rail between them and a drawer under the far side
  for (const s of [1, -1]) {
    for (const x of [0.07, deep - 0.07]) {
      k.put("steel", box(0.042, y - 0.04, 0.042, 0.008), [x, (y - 0.04) / 2, s * (wide / 2 - 0.06)]);
      k.put("steel", turned([[0, 0], [0.028, 0], [0.03, 0.006], [0.024, 0.014], [0, 0.014]], 20), [x, 0, s * (wide / 2 - 0.06)]);
    }
    k.put("steel", box(deep - 0.14, 0.03, 0.03, 0.006), [deep / 2, y - 0.055, s * (wide / 2 - 0.06)]);
    k.put("steel", box(deep - 0.14, 0.03, 0.03, 0.006), [deep / 2, 0.13, s * (wide / 2 - 0.06)]);
  }
  k.put("steel", box(0.026, 0.05, wide - 0.14, 0.006), [deep - 0.07, y - 0.07, 0]);
  k.put("wood", box(0.4, 0.11, 0.36, 0.01), [deep / 2 + 0.02, y - 0.095, -0.36]);
  k.put("silver", box(0.012, 0.012, 0.13, 0.005), [deep / 2 - 0.19, y - 0.095, -0.36]);

  // the laptop, open, and pushed aside at an angle to make room for the hands
  const aside = 0.96;
  const lap = V(0.455, y, -0.13);
  const turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), aside);
  const on = (mat, geo, at, lean = 0) => {
    geo.rotateZ(-lean).translate(...at).applyQuaternion(turn);
    k.put(mat, geo, lap.toArray());
  };
  on("silver", box(0.225, 0.013, 0.325, 0.006), [-0.02, 0.0075, 0]);
  for (let row = 0; row < 5; row++) for (let c = 0; c < 12; c++) on("keys", box(0.0165, 0.004, 0.0205, 0.0015, 1), [-0.052 + row * 0.0205, 0.0155, -0.129 + c * 0.0235]);
  on("keys", box(0.05, 0.002, 0.09, 0.001, 1), [-0.1, 0.0147, 0]);
  const tip = 0.3;
  const lid = (x, up) => [0.09 + Math.sin(tip) * up + Math.cos(tip) * x, 0.012 + Math.cos(tip) * up - Math.sin(tip) * x, 0];
  on("silver", box(0.009, 0.215, 0.325, 0.004), lid(0, 0.108), tip);
  on("screen", new THREE.PlaneGeometry(0.303, 0.19).rotateY(-Math.PI / 2), lid(-0.0052, 0.11), tip);

  // a cup of chai on its coaster
  const cup = [0.2, y, 0.34];
  k.put("accent", turned([[0, 0], [0.052, 0], [0.054, 0.003], [0.052, 0.006], [0, 0.006]]), cup);
  k.put("white", turned([[0, 0.006], [0.03, 0.006], [0.037, 0.012], [0.04, 0.05], [0.0405, 0.09], [0.0385, 0.092], [0.037, 0.09], [0.036, 0.05], [0.032, 0.016], [0, 0.014]]), cup);
  k.put("tea", turned([[0, 0.08], [0.0365, 0.08]]), cup);
  k.put("white", new THREE.TorusGeometry(0.024, 0.0055, 10, 28), [cup[0], y + 0.05, cup[2] + 0.052], [0, Math.PI / 2, 0], [1, 1.15, 1]);

  // a notebook with a pen across it
  k.put("accent", box(0.15, 0.012, 0.21, 0.004), [0.36, y + 0.006, 0.42], [0, 0.22, 0]);
  k.put("paper", box(0.143, 0.009, 0.204, 0.002), [0.361, y + 0.0095, 0.42], [0, 0.22, 0]);
  k.put("accent", box(0.15, 0.003, 0.21, 0.0014, 1), [0.36, y + 0.0155, 0.42], [0, 0.22, 0]);
  k.put("steel", rod(0.004, 0.004, 12), [0.35, y + 0.022, 0.42], [Math.PI / 2, 0, 0.9], [1, 0.14, 1]);
  k.put("silver", rod(0.0042, 0.001, 12), [0.35 - 0.0605, y + 0.022, 0.42 + 0.048], [Math.PI / 2, 0, 0.9], [1, 0.012, 1]);

  // a plant, and a lamp that bends over the keyboard
  const pot = [0.47, y, -0.49];
  k.put("white", turned([[0, 0], [0.047, 0], [0.052, 0.006], [0.063, 0.1], [0.066, 0.104], [0.062, 0.107], [0.057, 0.1], [0, 0.096]]), pot);
  k.put("soil", turned([[0, 0.096], [0.057, 0.094]]), pot);
  plant(k, ["leaf", "leaf2", "leaf"], [pot[0], y + 0.09, pot[2]], 1.15, 21);
  const foot = [0.54, y, 0.17];
  k.put("steel", turned([[0, 0], [0.07, 0], [0.074, 0.006], [0.068, 0.014], [0.012, 0.018], [0, 0.018]]), foot);
  const knee = V(foot[0] + 0.07, y + 0.23, foot[2]);
  const head = V(foot[0] - 0.09, y + 0.42, foot[2] - 0.05);
  const arm = (a, b) => {
    const d = b.clone().sub(a);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
    k.put("silver", rod(0.0055), a.clone().lerp(b, 0.5).toArray(), [e.x, e.y, e.z], [1, d.length(), 1]);
  };
  arm(V(foot[0], y + 0.015, foot[2]), knee);
  arm(knee, head);
  k.put("accent", new THREE.SphereGeometry(0.0125, 20, 14), knee.toArray());
  const shade = [0, 0, 0.62];
  k.put("accent", turned([[0.012, 0.035], [0.02, 0.034], [0.03, 0.012], [0.062, -0.05], [0.0605, -0.0515], [0.028, 0.008], [0.012, 0.028]]), [head.x - 0.012, head.y, head.z], shade);
  k.put("bulb", new THREE.SphereGeometry(0.026, 24, 16), [head.x - 0.026, head.y - 0.022, head.z]);
  return k.done();
}

const BAG = { h: 0.285, w: 0.4, d: 0.082, grip: 0.215 };
/** The laptop bag, about its middle: its front looks along x, its handle is `grip` above. */
export function buildBag(colors) {
  const weave = painted(64, 64, (g, w, h) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4)
      for (let x = 0; x < w; x += 4) {
        g.fillStyle = ((x + y) / 4) % 2 ? "#A8A8A8" : "#5C5C5C";
        g.fillRect(x, y, 3, 3);
      }
  }, false);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(5, 4);
  const k = kit({
    cloth: new THREE.MeshPhysicalMaterial({ color: "#323C70", roughness: 0.86, bumpMap: weave, bumpScale: 0.9, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color("#8FA4FF") }),
    leather: new THREE.MeshPhysicalMaterial({ color: "#B87342", roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5 }),
    seam: new THREE.MeshStandardMaterial({ color: "#1B2247", roughness: 0.8 }),
    metal: new THREE.MeshPhysicalMaterial({ color: "#E9C98A", roughness: 0.25, metalness: 0.9 }),
    tab: new THREE.MeshPhysicalMaterial({ color: colors.glow, roughness: 0.5 }),
  });
  const { h, w, d, grip } = BAG;
  const body = box(d, h, w, 0.034, 6);
  // a full bag bulges a little in the middle
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [y, z] = [p.getY(i) / (h / 2), p.getZ(i) / (w / 2)];
    p.setX(i, p.getX(i) * (1 + 0.26 * Math.max(0, 1 - y * y) * Math.max(0, 1 - z * z)));
  }
  body.computeVertexNormals();
  k.put("cloth", body);
  k.put("cloth", box(0.03, h * 0.56, w * 0.84, 0.014, 4), [d / 2 + 0.007, -h * 0.15, 0]);
  // piping round both faces, and round the pocket
  const round = (x, tall, wide, r, at = 0) =>
    Array.from({ length: 20 }, (_, i) => {
      const a = ((Math.floor(i / 5) + (i % 5) / 4) * Math.PI) / 2;
      const [sz, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][Math.floor(i / 5)];
      return [x, at + sy * (tall - r) + Math.sin(a) * r, sz * (wide - r) + Math.cos(a) * r];
    });
  for (const s of [1, -1]) k.put("seam", cord(round(s * (d / 2 - 0.007), h / 2, w / 2, 0.036), 0.0036, 120, true));
  k.put("seam", cord(round(d / 2 + 0.021, h * 0.28, w * 0.42, 0.018, -h * 0.15), 0.0025, 100, true));
  // the zip along the top, with its pull
  k.put("seam", box(0.018, 0.005, w * 0.86, 0.002), [0, h / 2 + 0.0005, 0]);
  k.put("metal", box(0.008, 0.005, w * 0.84, 0.002), [0, h / 2 + 0.0025, 0]);
  k.put("metal", box(0.014, 0.01, 0.016, 0.003), [0, h / 2 + 0.007, w * 0.3]);
  k.put("leather", box(0.007, 0.034, 0.011, 0.003), [0.014, h / 2 - 0.008, w * 0.3], [0, 0, 0.35]);
  // two leather straps with buckles
  for (const s of [1, -1]) {
    const z = s * w * 0.27;
    k.put("leather", box(0.005, h * 0.62, 0.026, 0.002), [d / 2 + 0.021, h * 0.13, z]);
    k.put("leather", box(d + 0.03, 0.005, 0.026, 0.002), [0.008, h / 2 + 0.003, z]);
    k.put("leather", box(0.005, h * 0.4, 0.026, 0.002), [-d / 2 - 0.006, h * 0.27, z]);
    const by = -h * 0.11;
    for (const [yy, zz, hh, ww] of [[0.017, 0, 0.005, 0.038], [-0.017, 0, 0.005, 0.038], [0, 0.0175, 0.036, 0.005], [0, -0.0175, 0.036, 0.005], [0, 0, 0.004, 0.034]]) k.put("metal", box(0.005, hh, ww, 0.002, 2), [d / 2 + 0.026, by + yy, z + zz]);
    // where the handle joins
    k.put("metal", new THREE.TorusGeometry(0.0115, 0.0026, 10, 24), [0, h / 2 + 0.014, s * 0.075], [0, 0, 0]);
  }
  k.put("leather", cord([[0, h / 2 + 0.018, 0.075], [0, h / 2 + 0.05, 0.068], [0, grip - 0.002, 0.044], [0, grip, 0], [0, grip - 0.002, -0.044], [0, h / 2 + 0.05, -0.068], [0, h / 2 + 0.018, -0.075]], 0.0082, 60));
  k.put("tab", box(0.004, 0.02, 0.034, 0.0015), [d / 2 + 0.0235, -h * 0.33, w * 0.33]);
  return k.done();
}
buildBag.grip = BAG.grip;

/** A hotel room's corner: a cabin bag, and a lamp on the bedside table. */
export function buildRoom(colors) {
  const k = kit({
    shell: new THREE.MeshPhysicalMaterial({ color: colors.seat, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.25 }),
    dark: new THREE.MeshStandardMaterial({ color: "#1B2247", roughness: 0.6 }),
    metal: new THREE.MeshPhysicalMaterial({ color: "#C9D0E2", roughness: 0.28, metalness: 0.85 }),
    wood: new THREE.MeshPhysicalMaterial({ map: grain("#B9814E", "#5E3416"), roughness: 0.45, clearcoat: 0.35 }),
    white: new THREE.MeshPhysicalMaterial({ color: "#F7F6F2", roughness: 0.35, clearcoat: 0.6 }),
    shade: new THREE.MeshStandardMaterial({ color: "#FFE9BF", emissive: "#FFC766", emissiveIntensity: 0.75, roughness: 0.9, side: THREE.DoubleSide }),
    tag: new THREE.MeshStandardMaterial({ color: "#FF8A4C", roughness: 0.6 }),
    glass: new THREE.MeshPhysicalMaterial({ color: "#DDF3FF", roughness: 0.06, transparent: true, opacity: 0.45, clearcoat: 1 }),
  });
  // the cabin bag
  const c = [-0.56, 0, -0.36];
  const at = (x, y, z) => [c[0] + x, y, c[2] + z];
  k.put("shell", box(0.23, 0.53, 0.37, 0.045, 6), at(0, 0.325, 0));
  for (let i = 0; i < 7; i++) {
    const z = -0.126 + i * 0.042;
    for (const s of [1, -1]) k.put("shell", box(0.012, 0.44, 0.022, 0.006, 3), at(s * 0.115, 0.325, z));
  }
  k.put("dark", box(0.012, 0.535, 0.375, 0.005), at(0, 0.325, 0));
  for (const [x, z] of [[0.075, 0.13], [0.075, -0.13], [-0.075, 0.13], [-0.075, -0.13]]) {
    k.put("dark", rod(0.026, 0.026, 24), at(x, 0.026, z), [Math.PI / 2, 0, 0], [1, 0.02, 1]);
    k.put("metal", rod(0.009, 0.009, 16), at(x, 0.026, z), [Math.PI / 2, 0, 0], [1, 0.024, 1]);
    k.put("dark", box(0.032, 0.03, 0.034, 0.008), at(x, 0.052, z));
  }
  for (const z of [0.085, -0.085]) k.put("metal", rod(0.0065), at(-0.085, 0.75, z), [0, 0, 0], [1, 0.36, 1]);
  k.put("dark", box(0.03, 0.026, 0.21, 0.012), at(-0.085, 0.935, 0));
  k.put("dark", cord([[0, 0.592, 0.06], [0, 0.622, 0.05], [0, 0.63, 0], [0, 0.622, -0.05], [0, 0.592, -0.06]].map(([x, y, z]) => at(x + 0.02, y, z)), 0.0085, 30));
  k.put("tag", box(0.005, 0.1, 0.052, 0.003), at(0.128, 0.5, 0.1), [0.16, 0, 0]);
  k.put("dark", cord([at(0.03, 0.62, 0.05), at(0.1, 0.6, 0.075), at(0.129, 0.55, 0.092)], 0.0022, 16));
  // the bedside table, its lamp and a glass of water
  const b = [0.5, 0, -0.5];
  k.put("wood", turned([[0, 0.425], [0.168, 0.425], [0.176, 0.432], [0.178, 0.442], [0.172, 0.45], [0, 0.45]], 64), b);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    k.put("wood", rod(0.013, 0.009), [b[0] + Math.cos(a) * 0.115, 0.214, b[2] + Math.sin(a) * 0.115], [Math.sin(a) * 0.13, 0, -Math.cos(a) * -0.13], [1, 0.43, 1]);
  }
  k.put("wood", new THREE.TorusGeometry(0.1, 0.007, 10, 48), [b[0], 0.2, b[2]], [Math.PI / 2, 0, 0]);
  k.put("white", turned([[0, 0.45], [0.05, 0.45], [0.055, 0.456], [0.062, 0.5], [0.05, 0.56], [0.022, 0.6], [0.013, 0.62], [0.012, 0.66], [0, 0.66]], 48), [b[0] + 0.02, 0, b[2]]);
  k.put("shade", turned([[0.112, 0.65], [0.074, 0.82]], 64), [b[0] + 0.02, 0, b[2]]);
  k.put("metal", new THREE.TorusGeometry(0.112, 0.0025, 8, 64), [b[0] + 0.02, 0.65, b[2]], [Math.PI / 2, 0, 0]);
  k.put("metal", new THREE.TorusGeometry(0.074, 0.0025, 8, 64), [b[0] + 0.02, 0.82, b[2]], [Math.PI / 2, 0, 0]);
  k.put("glass", turned([[0, 0.452], [0.022, 0.452], [0.027, 0.54], [0.0255, 0.54], [0.021, 0.457], [0, 0.457]], 32), [b[0] - 0.09, 0, b[2] + 0.09]);
  return k.done();
}
