// What stands on the running track of /challenge, modelled in code: the track
// itself, the start and finish arch, lane boxes, a weighing scale with a lit
// number, today's newspaper, a phone on a tripod and a kit bag. In metres; the
// people face +x, so their things are built that way too.
import * as THREE from "three";
import { V, box, cord, kit, painted, rod, turned } from "./kit.js";
import { seeded } from "./shell.jsx";

export const RED = "#A8311F";
const SORA = '"Sora Variable", "Sora", sans-serif';
const BODY = '"Manrope Variable", "Manrope", sans-serif';

/* ─── the ground ───────────────────────────────────────────────────────── */
/** Rubber granules: darker and lighter specks all over the red. */
function granules(g, w, h, n, seed) {
  const r = seeded(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 3 ? "rgba(92, 18, 10, .26)" : "rgba(255, 168, 136, .24)";
    const s = 0.8 + r() * 1.8;
    g.fillRect(r() * w, r() * h, s, s);
  }
}

/** A square of straight track that fades out towards its edges. `side` metres long. */
export function straight(side = 13, words = "START") {
  const S = 1536;
  const m = S / side;
  const map = painted(S, S, (g) => {
    g.fillStyle = RED;
    g.fillRect(0, 0, S, S);
    // each lane a shade of its own, as rolled out
    for (let i = -6; i < 6; i++) {
      g.fillStyle = i % 2 ? "rgba(120, 24, 12, .1)" : "rgba(255, 150, 110, .06)";
      g.fillRect(S / 2 + (i * 1.22 + 0.61) * m, 0, 1.22 * m, S);
    }
    granules(g, S, S, 15000, 5);
    g.fillStyle = "#FFF7EF";
    for (let i = -5; i < 6; i++) g.fillRect(S / 2 + (i * 1.22 + 0.61) * m - 0.028 * m, 0, 0.056 * m, S);
    if (words) {
      g.fillRect(0, S / 2 + 0.4 * m, S, 0.07 * m); // the start line
      g.font = `800 ${0.34 * m}px ${SORA}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.save();
      g.translate(S / 2, S / 2 + 0.86 * m);
      g.scale(1, 1.55); // painted long, so it reads from up the track
      g.fillText(words, 0, 0);
      g.restore();
    }
  });
  map.anisotropy = 12;
  const fade = fadeOut();
  const mat = new THREE.MeshStandardMaterial({ map, alphaMap: fade, transparent: true, roughness: 0.92 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(side, side).rotateX(-Math.PI / 2), mat);
  mesh.receiveShadow = true;
  return { root: mesh, dispose: () => [mesh.geometry, mat, map, fade].forEach((x) => x.dispose()) };
}
/** White in the middle, black at the rim: the ground melts away towards its edges. */
export const fadeOut = () =>
  painted(256, 256, (g) => {
    const c = g.createRadialGradient(128, 128, 34, 128, 128, 127);
    c.addColorStop(0, "#fff");
    c.addColorStop(0.45, "#cfcfcf");
    c.addColorStop(1, "#000");
    g.fillStyle = "#000";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = c;
    g.fillRect(0, 0, 256, 256);
  }, false);

/* ─── the stadium behind ───────────────────────────────────────────────── */
/** Full stands in a wide curve, a lit board along the front and a roof with lamps. `r`: how far away; `words` run along the board. */
export function stands(r = 11, words = "Finish 13 weeks", { high = 2.9, half = 0.95 } = {}) {
  const wide = 4096;
  const tall = 560;
  const map = painted(wide, tall, (g) => {
    const run = seeded(23);
    const sky = g.createLinearGradient(0, 0, 0, tall);
    sky.addColorStop(0, "#0D1846");
    sky.addColorStop(1, "#1B2E78");
    g.fillStyle = sky;
    g.fillRect(0, 0, wide, tall);
    // row after row of people: heads, shoulders, and a phone held up here and there
    const shirts = ["#F2C14E", "#E4604B", "#EDEFF8", "#5E86FF", "#34B48A", "#F08AA8", "#8D7BEA", "#23356F"];
    for (let row = 0; row < 11; row++) {
      const y = 96 + row * 34;
      g.fillStyle = "rgba(6, 12, 44, .5)";
      g.fillRect(0, y + 21, wide, 5);
      for (let x = 6 + (row % 2) * 9; x < wide; x += 19) {
        if (run() < 0.1) continue;
        const dx = x + (run() - 0.5) * 6;
        g.globalAlpha = 0.34 + run() * 0.42;
        g.fillStyle = shirts[Math.floor(run() * shirts.length)];
        g.beginPath();
        g.roundRect(dx - 7, y + 6, 14, 17, 6);
        g.fill();
        g.fillStyle = ["#7A4E36", "#A06E4C", "#5C3A28"][Math.floor(run() * 3)];
        g.beginPath();
        g.arc(dx, y, 5.4, 0, 7);
        g.fill();
        if (run() < 0.02) {
          g.globalAlpha = 1;
          g.fillStyle = "#FFF9E6";
          g.shadowColor = "#FFF3C4";
          g.shadowBlur = 16;
          g.fillRect(dx - 2, y - 13, 5, 8);
          g.shadowBlur = 0;
        }
      }
    }
    g.globalAlpha = 1;
    // stairs between the blocks
    g.fillStyle = "#101C50";
    for (let x = 200; x < wide; x += 410) g.fillRect(x, 78, 26, tall - 170);
    // the roof and its row of lamps
    g.fillStyle = "#0A1238";
    g.fillRect(0, 0, wide, 62);
    g.fillStyle = "#FFF4D6";
    g.shadowColor = "#FFE7A8";
    g.shadowBlur = 22;
    for (let x = 40; x < wide; x += 82) g.fillRect(x, 48, 44, 9);
    g.shadowBlur = 0;
    // the board
    g.fillStyle = "#2E5CF6";
    g.fillRect(0, tall - 88, wide, 88);
    g.fillStyle = "#fff";
    g.font = `700 54px ${SORA}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let x = 340; x < wide; x += 683) g.fillText(words, x, tall - 42);
  });
  const mat = new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, toneMapped: false });
  // seen from inside the curve, so the picture is turned the right way round again
  const geo = new THREE.CylinderGeometry(r * 1.05, r, high, 64, 1, true, Math.PI - half, half * 2).translate(0, high / 2, 0);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const mesh = new THREE.Mesh(geo, mat);
  return { root: mesh, dispose: () => [geo, mat, map].forEach((x) => x.dispose()) };
}
/** The grass inside the track. */
export function grass(r = 12) {
  const map = painted(512, 512, (g) => {
    const run = seeded(31);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#1E6B4B" : "#23784F";
      g.fillRect(0, i * 64, 512, 64);
    }
    for (let i = 0; i < 7000; i++) {
      g.fillStyle = i % 2 ? "rgba(255, 255, 210, .06)" : "rgba(0, 24, 20, .13)";
      g.fillRect(run() * 512, run() * 512, 1.4, 3.4);
    }
  });
  const fade = fadeOut();
  const mat = new THREE.MeshStandardMaterial({ map, alphaMap: fade, transparent: true, roughness: 1 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), mat);
  mesh.receiveShadow = true;
  mesh.renderOrder = -1;
  return { root: mesh, dispose: () => [mesh.geometry, mat, map, fade].forEach((x) => x.dispose()) };
}

/* ─── the arch over the line ───────────────────────────────────────────── */
export function arch(title, line, { wide = 3.5, high = 2.62, color = "#2E5CF6", both = false } = {}) {
  const sign = painted(1536, 300, (g, w, h) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255, 255, 255, .13)";
    for (let x = -h; x < w; x += 92) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + h * 0.6, 0);
      g.lineTo(x + h * 0.6 + 38, 0);
      g.lineTo(x + 38, h);
      g.fill();
    }
    g.fillStyle = "#fff";
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.font = `800 150px ${SORA}`;
    g.letterSpacing = "-4px";
    g.fillText(title, w / 2, h * 0.41);
    g.font = `700 68px ${BODY}`;
    g.letterSpacing = "0px";
    g.fillText(line, w / 2, h * 0.79);
  });
  const mats = {
    post: new THREE.MeshPhysicalMaterial({ color: "#F4F6FC", roughness: 0.34, clearcoat: 0.5 }),
    band: new THREE.MeshStandardMaterial({ color, roughness: 0.5 }),
    foot: new THREE.MeshStandardMaterial({ color: "#1B2142", roughness: 0.7 }),
    sign: new THREE.MeshBasicMaterial({ map: sign, toneMapped: false }),
  };
  const k = kit(mats);
  const tall = high - 0.3;
  for (const s of [-1, 1]) {
    k.put("post", box(0.13, tall, 0.13, 0.03), [(s * wide) / 2, tall / 2, 0]);
    k.put("band", box(0.138, 0.3, 0.138, 0.03), [(s * wide) / 2, 0.66, 0]);
    k.put("foot", box(0.42, 0.06, 0.5, 0.02), [(s * wide) / 2, 0.03, 0]);
  }
  k.put("post", box(wide + 0.2, 0.6, 0.12, 0.04), [0, high - 0.3, -0.012]);
  k.put("sign", new THREE.PlaneGeometry(wide + 0.1, 0.53), [0, high - 0.3, 0.052]);
  if (both) k.put("sign", new THREE.PlaneGeometry(wide + 0.1, 0.53), [0, high - 0.3, -0.076], [0, Math.PI, 0]);
  return k.done();
}

/* ─── small things on the ground ───────────────────────────────────────── */
/** Lane boxes that count the weeks: white on the front, green on the back. Each turns round once its week is done. */
export function weekBoxes(n) {
  const [w, h] = [150, 170];
  const map = painted(w * n, h * 2, (g) => {
    for (let i = 0; i < n; i++)
      for (const done of [0, 1]) {
        const [x, y] = [i * w, done * h];
        g.fillStyle = done ? "#0E9468" : "#FFFFFF";
        g.fillRect(x, y, w, h);
        g.fillStyle = done ? "#FFFFFF" : "#141A38";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = `800 ${i > 8 ? 88 : 98}px ${SORA}`;
        g.letterSpacing = "-4px";
        g.fillText(String(i + 1), x + w / 2 - 2, y + h * 0.42);
        g.letterSpacing = "0px";
        g.font = `700 27px ${BODY}`;
        g.fillText(done ? "done" : "week", x + w / 2, y + h * 0.83);
      }
  });
  const face = new THREE.MeshStandardMaterial({ map, roughness: 0.6 });
  const shell = new THREE.MeshPhysicalMaterial({ color: "#E9EDF8", roughness: 0.5, clearcoat: 0.3 });
  const body = box(0.4, 0.46, 0.2, 0.03).translate(0, 0.24, 0);
  const geos = [];
  const items = Array.from({ length: n }, (_, i) => {
    const root = new THREE.Group();
    const add = (geo, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      root.add(m);
    };
    add(body, shell);
    for (const done of [0, 1]) {
      const geo = new THREE.PlaneGeometry(0.36, 0.41);
      const uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + uv.getX(k)) / n, (1 - done + uv.getY(k)) / 2);
      if (done) geo.rotateY(Math.PI);
      geo.translate(0, 0.24, done ? -0.102 : 0.102);
      geos.push(geo);
      add(geo, face);
    }
    return root;
  });
  return { items, dispose: () => [map, face, shell, body, ...geos].forEach((x) => x.dispose()) };
}

/** The photo sent in each week, on instant film: someone holding that day's paper. */
export function weekPhotos(n) {
  const [w, h] = [176, 210];
  const map = painted(w * n, h, (g) => {
    for (let i = 0; i < n; i++) {
      const x = i * w;
      g.fillStyle = "#FFFFFF";
      g.fillRect(x, 0, w, h);
      g.save();
      g.beginPath();
      g.rect(x + 12, 12, w - 24, h - 58);
      g.clip();
      g.fillStyle = ["#BFD4FF", "#FFE0B8", "#C8EEDD"][i % 3];
      g.fillRect(x, 0, w, h);
      const c = x + w / 2;
      const wide = 34 - (i / (n - 1)) * 7; // a little slimmer every week
      g.fillStyle = "#1B2550";
      g.beginPath();
      g.roundRect(c - wide * 0.92, 112, wide * 1.84, 60, 9);
      g.fill();
      g.fillStyle = "#F2B632";
      g.beginPath();
      g.roundRect(c - wide, 66, wide * 2, 60, 15);
      g.fill();
      g.fillStyle = "#8A5A40";
      g.fillRect(c - 7, 54, 14, 17);
      g.beginPath();
      g.ellipse(c, 43, 14.5, 18, 0, 0, 7);
      g.fill();
      g.fillStyle = "#2C201D";
      g.beginPath();
      g.ellipse(c, 34, 16, 13, 0, Math.PI, 0);
      g.fill();
      g.fillStyle = "#F8F5EC";
      g.fillRect(c - 22, 80, 44, 54);
      g.fillStyle = "#C02A1E";
      g.fillRect(c - 18, 90, 36, 9);
      g.fillStyle = "#5A5A62";
      for (let k = 0; k < 4; k++) g.fillRect(c - 18, 105 + k * 6, 36, 2.6);
      g.restore();
      g.fillStyle = "#141A38";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `700 27px ${BODY}`;
      g.fillText(`Week ${i + 1}`, x + w / 2, h - 24);
    }
  });
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.5, side: THREE.DoubleSide, emissive: "#fff", emissiveMap: map, emissiveIntensity: 0.22 });
  const peg = new THREE.MeshStandardMaterial({ color: "#E2452F", roughness: 0.5 });
  const pegs = box(0.028, 0.07, 0.03, 0.006).translate(0, 0.015, 0);
  const geos = [];
  const items = Array.from({ length: n }, (_, i) => {
    const geo = new THREE.PlaneGeometry(0.42, 0.5).translate(0, -0.26, 0);
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / n);
    geos.push(geo);
    const root = new THREE.Group();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    root.add(m, new THREE.Mesh(pegs, peg));
    return root;
  });
  return { items, dispose: () => [map, mat, peg, pegs, ...geos].forEach((x) => x.dispose()) };
}

/** A strip of track laid along `at(s)`, from `a` to `b` metres. */
export function lanes(at, a, b, wide = 3.66) {
  const S = 1024;
  const map = painted(S, S, (g) => {
    g.fillStyle = RED;
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 3; i += 2) {
      g.fillStyle = "rgba(255, 150, 110, .05)";
      g.fillRect((i * S) / 3, 0, S / 3, S);
    }
    granules(g, S, S, 8000, 9);
    g.fillStyle = "#FFF7EF";
    for (let i = 0; i < 4; i++) g.fillRect(Math.min(S - 16, Math.max(0, (i * S) / 3 - 8)), 0, 16, S);
  });
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 12;
  const n = Math.ceil((b - a) / 0.35);
  const [pos, uv, index] = [[], [], []];
  for (let i = 0; i <= n; i++) {
    const s = a + ((b - a) * i) / n;
    const p = at(s);
    for (const e of [-1, 1]) {
      pos.push(p.x + p.rx * e * (wide / 2), 0, p.z + p.rz * e * (wide / 2));
      uv.push((e + 1) / 2, s / wide);
    }
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setIndex(index);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { root: mesh, dispose: () => [geo, mat, map].forEach((x) => x.dispose()) };
}

/** What comes back at the end, as a coin half a metre across. Faces +x and -x. `dull(0…1)` takes the gold out of it. */
export function coin(words) {
  const S = 512;
  const paint = (color, [base, line, ink] = ["#808080", "#303030", "#F4F4F4"]) =>
    painted(S, S, (g) => {
      g.fillStyle = base;
      g.fillRect(0, 0, S, S);
      g.strokeStyle = line;
      g.lineWidth = 13;
      g.beginPath();
      g.arc(S / 2, S / 2, S * 0.415, 0, 7);
      g.stroke();
      g.fillStyle = ink;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `800 118px ${SORA}`;
      g.letterSpacing = "-6px";
      g.fillText(words, S / 2 - 3, S * 0.47);
      g.letterSpacing = "0px";
      g.font = `800 58px ${BODY}`;
      g.fillText("back", S / 2, S * 0.68);
    }, color);
  const map = paint(true, ["#F3B73A", "#C98812", "#7A4A00"]);
  const grey = paint(true, ["#8D96B4", "#6B7494", "#4C5576"]);
  const bump = paint(false);
  const face = new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 1.6, metalness: 0.5, roughness: 0.3, clearcoat: 0.6, emissive: "#fff", emissiveMap: map, emissiveIntensity: 0.34 });
  const rim = new THREE.MeshPhysicalMaterial({ color: "#F0B02E", metalness: 0.85, roughness: 0.24 });
  const k = 96;
  const edge = new THREE.CylinderGeometry(0.27, 0.27, 0.036, k * 2, 1, true);
  const p = edge.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const q = 1 + (Math.round((Math.atan2(p.getZ(i), p.getX(i)) / (Math.PI * 2)) * k * 2) % 2 ? 0.006 : -0.006);
    p.setX(i, p.getX(i) * q);
    p.setZ(i, p.getZ(i) * q);
  }
  edge.computeVertexNormals();
  edge.rotateZ(Math.PI / 2);
  const front = new THREE.CircleGeometry(0.27, 72).rotateY(Math.PI / 2).translate(0.018, 0, 0);
  const back = new THREE.CircleGeometry(0.27, 72).rotateY(-Math.PI / 2).translate(-0.018, 0, 0);
  const lips = [0.018, -0.018].map((x) => new THREE.TorusGeometry(0.262, 0.011, 10, 80).rotateY(Math.PI / 2).translate(x, 0, 0));
  const root = new THREE.Group();
  for (const [g, m] of [[edge, rim], [front, face], [back, face], [lips[0], rim], [lips[1], rim]]) {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    root.add(mesh);
  }
  const [bright, plain] = [new THREE.Color("#F0B02E"), new THREE.Color("#8D96B4")];
  const dull = (t) => {
    rim.color.lerpColors(bright, plain, t);
    face.map = face.emissiveMap = t > 0.5 ? grey : map;
    face.emissiveIntensity = 0.34 - t * 0.2;
  };
  return { root, dull, dispose: () => [map, grey, bump, face, rim, edge, front, back, ...lips].forEach((x) => x.dispose()) };
}

/** Paper that bursts out and drifts down. `fall(t)`: t seconds since the burst, below zero hides it. */
export function confetti(n = 150, seed = 3, { wide = 2.4, high = 3.1, deep = 1.6 } = {}) {
  const geo = new THREE.PlaneGeometry(0.05, 0.075);
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, emissive: "#fff", emissiveIntensity: 0.05 });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.frustumCulled = false;
  const r = seeded(seed);
  const inks = ["#FFD166", "#FF6B57", "#5E8BFF", "#3DDC97", "#FFFFFF", "#FF9CC2"].map((c) => new THREE.Color(c));
  const bits = Array.from({ length: n }, (_, i) => {
    mesh.setColorAt(i, inks[i % inks.length]);
    return { x: (r() - 0.5) * deep, z: (r() - 0.5) * wide * 2, up: high * (0.75 + r() * 0.5), late: r() * 1.4, sway: r() * 7, spin: 2 + r() * 5, slow: 0.42 + r() * 0.4 };
  });
  const o = new THREE.Object3D();
  const fall = (t) => {
    mesh.visible = t > 0;
    if (t <= 0) return;
    bits.forEach((b, i) => {
      const q = t - b.late * 0.5;
      const loop = b.up / b.slow;
      const y = q < 0 ? -1 : b.up - ((q * b.slow) % (loop + 0.6));
      o.position.set(b.x + Math.sin(q * 1.4 + b.sway) * 0.12, Math.max(y, 0.008), b.z + Math.cos(q * 1.1 + b.sway) * 0.14);
      o.rotation.set(y > 0.01 ? q * b.spin : Math.PI / 2, b.sway, y > 0.01 ? q * b.spin * 0.7 : b.sway);
      o.scale.setScalar(y < -0.5 || q < 0 ? 0 : 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  fall(-1);
  return { root: mesh, fall, dispose: () => [geo, mat, mesh].forEach((x) => x.dispose()) };
}

/** A kit bag, a bottle and two cones beside the lane. */
export function kitBag() {
  const mats = {
    bag: new THREE.MeshPhysicalMaterial({ color: "#1D2A6B", roughness: 0.82, sheen: 0.5, sheenRoughness: 0.5 }),
    trim: new THREE.MeshStandardMaterial({ color: "#F4B63C", roughness: 0.6 }),
    steel: new THREE.MeshStandardMaterial({ color: "#DDE3EE", metalness: 0.9, roughness: 0.26 }),
    cap: new THREE.MeshStandardMaterial({ color: "#14193A", roughness: 0.55 }),
    cone: new THREE.MeshPhysicalMaterial({ color: "#FF7A2F", roughness: 0.5, clearcoat: 0.3 }),
    white: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.6 }),
  };
  const k = kit(mats);
  // the bag: a soft barrel with straps, a zip and end panels
  k.put("bag", new THREE.CapsuleGeometry(0.135, 0.3, 8, 28), [0, 0.135, 0], [0, 0, Math.PI / 2], [1, 1, 0.92]);
  k.put("trim", rod(0.137, 0.137, 36), [0.13, 0.135, 0], [0, 0, Math.PI / 2], [1, 0.03, 0.925]);
  k.put("trim", rod(0.137, 0.137, 36), [-0.13, 0.135, 0], [0, 0, Math.PI / 2], [1, 0.03, 0.925]);
  k.put("cap", box(0.4, 0.008, 0.014, 0.004), [0, 0.27, 0]);
  for (const z of [0.05, -0.05]) k.put("trim", cord([[-0.13, 0.24, z], [-0.1, 0.36, z * 1.2], [0, 0.4, z * 1.2], [0.1, 0.36, z * 1.2], [0.13, 0.24, z]], 0.008));
  // the bottle
  k.put("steel", turned([[0, 0], [0.034, 0], [0.037, 0.006], [0.037, 0.17], [0.032, 0.19], [0.02, 0.205], [0.02, 0.22], [0, 0.22]]), [0.36, 0, 0.16]);
  k.put("cap", rod(0.023, 0.023, 28), [0.36, 0.232, 0.16], [0, 0, 0], [1, 0.034, 1]);
  k.put("trim", rod(0.0376, 0.0376, 36), [0.36, 0.09, 0.16], [0, 0, 0], [1, 0.022, 1]);
  return k.done();
}
export function cone() {
  const mats = { cone: new THREE.MeshPhysicalMaterial({ color: "#FF7A2F", roughness: 0.5, clearcoat: 0.3 }), white: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.6 }) };
  const k = kit(mats);
  k.put("cone", box(0.24, 0.018, 0.24, 0.008), [0, 0.009, 0]);
  k.put("cone", turned([[0.094, 0.018], [0.024, 0.3], [0.018, 0.306], [0, 0.306]]));
  k.put("white", turned([[0.0725, 0.106], [0.0545, 0.18]]));
  return k.done();
}

/** Two floodlights far behind, lit, each `off` metres from the middle. */
export function floodlights(off = 2.75) {
  const mats = { mast: new THREE.MeshStandardMaterial({ color: "#27345F", roughness: 0.6 }), lamp: new THREE.MeshBasicMaterial({ color: "#FFF6DF", toneMapped: false }) };
  const k = kit(mats);
  for (const s of [-1, 1]) {
    k.put("mast", rod(0.03, 0.055, 12), [s * off, 1.7, 0], [0, 0, 0], [1, 3.4, 1]);
    k.put("mast", box(0.86, 0.46, 0.05, 0.02), [s * off, 3.5, 0], [0.16, -s * 0.3, 0]);
    for (let i = 0; i < 8; i++) k.put("lamp", rod(0.068, 0.068, 16), [s * off + ((i % 4) - 1.5) * 0.2, 3.6 - Math.floor(i / 4) * 0.2, 0.045 - s * ((i % 4) - 1.5) * 0.06], [Math.PI / 2 + 0.16, 0, -s * 0.3], [1, 0.03, 1]);
  }
  return k.done();
}

/* ─── the weighing scale ───────────────────────────────────────────────── */
/** The kind that stands in a clinic: a plate, a column and a lit number. Faces +x; stand on it at the origin. */
export function weighingScale() {
  const face = document.createElement("canvas");
  [face.width, face.height] = [512, 256];
  const map = new THREE.CanvasTexture(face);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const g = face.getContext("2d", { willReadFrequently: true });
  let shown = null;
  const say = (text) => {
    if (text === shown) return;
    shown = text;
    g.fillStyle = "#0A0D1C";
    g.fillRect(0, 0, 512, 256);
    g.font = "700 176px 'Courier New', monospace";
    g.textBaseline = "middle";
    g.textAlign = "right";
    g.shadowBlur = 0;
    g.fillStyle = "rgba(255, 70, 48, .1)";
    g.fillText("188.8", 424, 134);
    g.shadowColor = "#FF4630";
    g.shadowBlur = 24;
    g.fillStyle = "#FF6A54";
    g.fillText(text, 424, 134);
    g.shadowBlur = 0;
    g.font = `700 50px ${BODY}`;
    g.fillStyle = "#FF8A78";
    g.fillText("kg", 494, 182);
    map.needsUpdate = true;
  };
  const mats = {
    shell: new THREE.MeshPhysicalMaterial({ color: "#EEF1F8", roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#20274A", roughness: 0.92 }),
    steel: new THREE.MeshStandardMaterial({ color: "#CFD6E4", metalness: 0.92, roughness: 0.24 }),
    led: new THREE.MeshBasicMaterial({ map, toneMapped: false }),
  };
  const k = kit(mats);
  k.put("shell", box(0.4, 0.045, 0.42, 0.02), [0.03, 0.028, 0]);
  k.put("rubber", box(0.34, 0.006, 0.36, 0.003), [0.03, 0.053, 0]);
  for (let i = 0; i < 7; i++) k.put("rubber", box(0.3, 0.003, 0.012, 0.001), [0.03, 0.0575, -0.15 + i * 0.05]);
  k.put("shell", box(0.2, 0.05, 0.24, 0.02), [-0.06, 0.028, -0.3]);
  for (const [x, z] of [[0.18, 0.16], [0.18, -0.16], [-0.12, 0.16], [-0.12, -0.38]]) k.put("rubber", rod(0.018, 0.018, 16), [x, 0.004, z], [0, 0, 0], [1, 0.012, 1]);
  k.put("steel", rod(0.02, 0.02, 24), [-0.06, 0.5, -0.36], [0, 0, 0], [1, 0.9, 1]);
  k.put("shell", rod(0.032, 0.036, 24), [-0.06, 0.07, -0.36], [0, 0, 0], [1, 0.06, 1]);
  const tilt = 0.2;
  k.put("shell", box(0.055, 0.17, 0.3, 0.024), [-0.045, 1.0, -0.36], [0, 0, tilt]);
  k.put("led", new THREE.PlaneGeometry(0.25, 0.125), [-0.0165, 1.0056, -0.36], [0, Math.PI / 2, tilt, "ZYX"]);
  return { ...k.done(), say };
}

/* ─── the newspaper ────────────────────────────────────────────────────── */
const PW = 900;
const PH = 1180;
/** The front page. `date` is printed large, as the check-in needs it. */
function frontPage(g, { date, old }) {
  const r = seeded(old ? 91 : 17);
  const ink = old ? "#5B5140" : "#17171C";
  g.fillStyle = old ? "#E4D3A8" : "#F8F5EC";
  g.fillRect(0, 0, PW, PH);
  g.fillStyle = ink;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = "900 128px Georgia, 'Times New Roman', serif";
  g.letterSpacing = "-4px";
  g.fillText("Daily News", PW / 2, 138);
  g.letterSpacing = "0px";
  // the date, in a band of its own
  g.fillStyle = old ? "#8C7B58" : "#C02A1E";
  g.fillRect(44, 170, PW - 88, 92);
  g.fillStyle = "#fff";
  let size = 66;
  do g.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
  while (g.measureText(date).width > PW - 120 && --size > 30);
  g.fillText(date, PW / 2, 170 + 46 + size * 0.34);
  g.fillStyle = ink;
  g.fillRect(44, 282, PW - 88, 5);
  // the lead story
  g.textAlign = "left";
  g.font = "700 67px Georgia, 'Times New Roman', serif";
  const lead = old ? ["Last month's news,", "still lying around"] : ["Thirteen weeks", "start here"];
  lead.forEach((l, i) => g.fillText(l, 48, 372 + i * 82));
  // its picture: a track at sunrise
  const sky = g.createLinearGradient(0, 500, 0, 760);
  sky.addColorStop(0, old ? "#A99A78" : "#7FA3D8");
  sky.addColorStop(1, old ? "#CDBB90" : "#F6C79A");
  g.fillStyle = sky;
  g.fillRect(48, 496, 500, 300);
  g.fillStyle = old ? "#E9DBB4" : "#FFE9B8";
  g.beginPath();
  g.arc(298, 676, 52, 0, 7);
  g.fill();
  g.fillStyle = old ? "#8B7A56" : "#B54A35";
  g.fillRect(48, 690, 500, 106);
  g.strokeStyle = "rgba(255, 255, 255, .85)";
  g.lineWidth = 5;
  for (let i = -3; i < 4; i++) {
    g.beginPath();
    g.moveTo(298 + i * 22, 690);
    g.lineTo(298 + i * 108, 796);
    g.stroke();
  }
  // columns of print
  g.fillStyle = ink;
  const column = (x, y, w, lines, a = 0.62) => {
    g.globalAlpha = a;
    for (let i = 0; i < lines; i++) g.fillRect(x, y + i * 17, i % 9 === 8 ? w * (0.3 + r() * 0.4) : w * (0.94 + r() * 0.06), 6.5);
    g.globalAlpha = 1;
  };
  const head = (x, y, w, n) => {
    for (let i = 0; i < n; i++) g.fillRect(x, y + i * 30, w * (i === n - 1 ? 0.62 : 0.97), 17);
  };
  column(48, 818, 238, 19);
  column(310, 818, 238, 19);
  head(588, 326, 264, 3);
  column(588, 426, 264, 14);
  g.fillRect(588, 680, 264, 3);
  head(588, 704, 264, 2);
  column(588, 774, 264, 21);
  g.globalAlpha = 0.35;
  g.fillRect(567, 312, 2, 836);
  g.globalAlpha = 1;
}

/** A broadsheet, folded once and held up. `print(date, old)` puts a new front page on it. Faces +x, centred on the origin. */
export function newspaper() {
  const [W, H] = [0.385, 0.505];
  const c = document.createElement("canvas");
  [c.width, c.height] = [PW, PH];
  const g = c.getContext("2d", { willReadFrequently: true });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 12;
  let shown = "";
  const print = (date, old = false) => {
    if (shown === date + old) return;
    shown = date + old;
    frontPage(g, { date, old });
    map.needsUpdate = true;
  };
  const sheet = (dx, k) => {
    const geo = new THREE.PlaneGeometry(W * k, H * k, 26, 30);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [u, v] = [p.getX(i) / W, p.getY(i) / H];
      // held at both edges, it bows a little; the fold across the middle never quite goes; the top corner curls
      const bow = -0.034 * (1 - (2 * u) ** 2);
      const fold = 0.008 * Math.exp(-(((v - 0.02) / 0.03) ** 2));
      const curl = 0.05 * Math.max(0, u + v - 0.68) ** 1.4;
      p.setZ(i, bow + fold + curl + dx);
    }
    geo.computeVertexNormals();
    return geo.rotateY(Math.PI / 2);
  };
  const front = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
  const back = new THREE.MeshStandardMaterial({ color: "#E9E4D6", roughness: 0.95, side: THREE.DoubleSide });
  const root = new THREE.Group();
  const geos = [sheet(0, 1), sheet(-0.004, 1), sheet(-0.009, 0.992), sheet(-0.013, 1.004)];
  geos.forEach((geo, i) => {
    const m = new THREE.Mesh(geo, i ? back : front);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
  });
  return { root, print, dispose: () => [...geos, front, back, map].forEach((x) => x.dispose()) };
}

/* ─── the phone that takes the photo ───────────────────────────────────── */
/** On a tripod, its lens towards +x. */
export function phoneOnTripod() {
  const mats = {
    leg: new THREE.MeshStandardMaterial({ color: "#1A2040", roughness: 0.5, metalness: 0.3 }),
    joint: new THREE.MeshStandardMaterial({ color: "#F4B63C", roughness: 0.5 }),
    case: new THREE.MeshPhysicalMaterial({ color: "#2A5BF5", roughness: 0.3, clearcoat: 0.8 }),
    lens: new THREE.MeshPhysicalMaterial({ color: "#070A18", roughness: 0.08, clearcoat: 1 }),
    lamp: new THREE.MeshBasicMaterial({ color: "#8E95AE", toneMapped: false }),
  };
  const k = kit(mats);
  const top = V(0, 1.06, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const foot = V(Math.cos(a) * 0.3, 0.01, Math.sin(a) * 0.3);
    const d = foot.clone().sub(top);
    const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d.clone().normalize()));
    k.put("leg", rod(0.009, 0.013, 12), top.clone().addScaledVector(d, 0.5).toArray(), [q.x, q.y, q.z], [1, d.length(), 1]);
    k.put("joint", rod(0.016, 0.016, 14), top.clone().addScaledVector(d, 0.55).toArray(), [q.x, q.y, q.z], [1, 0.04, 1]);
  }
  k.put("leg", rod(0.02, 0.026, 20), [0, 1.08, 0], [0, 0, 0], [1, 0.09, 1]);
  k.put("leg", box(0.03, 0.05, 0.04, 0.01), [-0.012, 1.135, 0]);
  k.put("case", box(0.012, 0.165, 0.08, 0.006), [0, 1.23, 0]);
  k.put("case", box(0.006, 0.052, 0.034, 0.003), [0.008, 1.276, -0.016]);
  for (const y of [1.288, 1.264]) k.put("lens", rod(0.0092, 0.0092, 24), [0.0118, y, -0.016], [0, 0, Math.PI / 2], [1, 0.005, 1]);
  k.put("lamp", rod(0.0045, 0.0045, 16), [0.0112, 1.29, 0.012], [0, 0, Math.PI / 2], [1, 0.003, 1]);
  return { ...k.done(), lamp: mats.lamp };
}
