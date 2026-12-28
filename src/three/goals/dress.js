// The tailoring for /wedding: measures a posed figure and cuts cloth to fit it.
// The figure looks along +x; its right hand is on +z. `measure` slices the body
// into rings, and every garment is a sheet of points held a little off them.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const TAU = Math.PI * 2;
export const AXIS = 0.012; // the upright line cloth hangs round
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;
const mix = (a, b, t) => a + (b - a) * t;

/* ─── the tape measure ─────────────────────────────────────────────────── */
const NY = 128;
const NT = 128;
const LOW = 0.02;
const STEP = 0.0122;

/** Rings round a posed figure, without the arms and head: `at(y, angle)` is how far out it reaches. In steps. */
export function* measure(lifter, geo, head) {
  const n = geo.attributes.position.count;
  const P = new Float32Array(n * 2);
  const Y = new Float32Array(n);
  const skip = new Uint8Array(n);
  const v = new THREE.Vector3();
  const [si, sw] = [geo.attributes.skinIndex, geo.attributes.skinWeight];
  const off = head.bones.map((b) => /^(arm|fore|twist|hand|fing|tip|thumb|head)/.test(b));
  for (let i = 0; i < n; i++) {
    if (i % 700 === 699) yield;
    lifter.mesh.getVertexPosition(i, v);
    P[i * 2] = v.x - AXIS;
    P[i * 2 + 1] = v.z;
    Y[i] = v.y;
    let w = 0;
    for (let k = 0; k < 4; k++) if (off[si.getComponent(i, k)]) w += sw.getComponent(i, k);
    skip[i] = w > 0.55 ? 1 : 0;
  }
  const R = new Float32Array(NY * NT);
  const ix = geo.index;
  const cut = (k, a, b) => {
    // the edge a–b where it crosses this height
    const t = (LOW + k * STEP - Y[a]) / (Y[b] - Y[a]);
    return [mix(P[a * 2], P[b * 2], t), mix(P[a * 2 + 1], P[b * 2 + 1], t)];
  };
  for (const [gi, g] of head.groups.entries()) {
    if (!["skin", "top", "bottom", "shoes"].includes(g.mat)) continue;
    const part = geo.groups[gi];
    for (let i = part.start; i < part.start + part.count; i += 3) {
      if (i % 900 === 0) yield;
      const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
      if (skip[t[0]] || skip[t[1]] || skip[t[2]]) continue;
      t.sort((a, b) => Y[a] - Y[b]);
      const from = Math.max(0, Math.ceil((Y[t[0]] - LOW) / STEP));
      const to = Math.min(NY - 1, Math.floor((Y[t[2]] - LOW) / STEP));
      for (let k = from; k <= to; k++) {
        const y = LOW + k * STEP;
        const p = cut(k, t[0], t[2]);
        const q = y < Y[t[1]] ? cut(k, t[0], t[1]) : cut(k, t[1], t[2]);
        let a = Math.atan2(p[1], p[0]);
        let d = Math.atan2(q[1], q[0]) - a;
        if (d > Math.PI) d -= TAU;
        if (d < -Math.PI) d += TAU;
        if (d < 0) a += d;
        d = Math.abs(d);
        const [ex, ez] = [q[0] - p[0], q[1] - p[1]];
        for (let j = Math.floor((a / TAU) * NT); j <= Math.ceil(((a + d) / TAU) * NT); j++) {
          const th = (j / NT) * TAU;
          const den = Math.cos(th) * ez - Math.sin(th) * ex;
          const r = Math.abs(den) < 1e-6 ? Math.hypot(...p) : (p[0] * ez - p[1] * ex) / den;
          const m = Math.max(Math.hypot(...p), Math.hypot(...q));
          const at = k * NT + ((j % NT) + NT) % NT;
          if (r > R[at]) R[at] = Math.min(r, m);
        }
      }
    }
  }
  // cloth is pulled straight across hollows, so every ring becomes convex
  const has = [];
  for (let k = 0; k < NY; k++) {
    if (k % 8 === 0) yield;
    const pts = [];
    for (let j = 0; j < NT; j++) {
      const r = R[k * NT + j];
      if (r > 0) pts.push([Math.cos((j / NT) * TAU) * r, Math.sin((j / NT) * TAU) * r]);
    }
    if (pts.length < 24) continue;
    has.push(k);
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const side = (list) => {
      const h = [];
      for (const p of list) {
        while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0) h.pop();
        h.push(p);
      }
      h.pop();
      return h;
    };
    const hull = [...side(pts), ...side([...pts].reverse())];
    for (let j = 0; j < NT; j++) {
      const [cx, cz] = [Math.cos((j / NT) * TAU), Math.sin((j / NT) * TAU)];
      let far = 0;
      for (let i = 0; i < hull.length; i++) {
        const [a, b] = [hull[i], hull[(i + 1) % hull.length]];
        const [ex, ez] = [b[0] - a[0], b[1] - a[1]];
        const den = cx * ez - cz * ex;
        if (Math.abs(den) < 1e-9) continue;
        const r = (a[0] * ez - a[1] * ex) / den;
        const s = (a[0] * cz - a[1] * cx) / den;
        if (r > 0 && s >= -1e-6 && s <= 1 + 1e-6) far = Math.max(far, r);
      }
      R[k * NT + j] = far;
    }
  }
  for (let k = 0; k < NY; k++) {
    if (has.includes(k)) continue;
    const near = has.reduce((a, b) => (Math.abs(b - k) < Math.abs(a - k) ? b : a));
    R.copyWithin(k * NT, near * NT, (near + 1) * NT);
  }
  const top = has[has.length - 1];
  for (let pass = 0; pass < 3; pass++)
    for (let j = 0; j < NT; j++) {
      let was = R[j];
      for (let k = 1; k < NY - 1; k++) {
        const now = R[k * NT + j];
        R[k * NT + j] = (was + now * 2 + R[(k + 1) * NT + j]) / 4;
        was = now;
      }
    }
  const at = (y, th) => {
    const k = clamp((y - LOW) / STEP, 0, NY - 1.001);
    const j = (((th / TAU) % 1) + 1) * NT;
    const [k0, j0] = [Math.floor(k), Math.floor(j)];
    const row = (kk) => mix(R[kk * NT + (j0 % NT)], R[kk * NT + ((j0 + 1) % NT)], j - j0);
    return mix(row(k0), row(k0 + 1), k - k0);
  };
  return { at, top: LOW + top * STEP };
}

/** How far forward (s = 1) or back (s = -1) the body reaches at a height and a sideways place. */
export function face(at, y, z, s) {
  let x = 0.08 * s;
  for (let i = 0; i < 9; i++) {
    const th = Math.atan2(z, x);
    const r = at(y, th);
    if (r <= Math.abs(z)) return null; // off the side of the body
    x = (x + s * Math.sqrt(Math.max(0, r * r - z * z))) / 2;
  }
  return x;
}
/** The height of the shoulder at a sideways place. */
export function ridge(body, z) {
  const th = z > 0 ? Math.PI / 2 : -Math.PI / 2;
  for (let y = body.top; y > 1; y -= 0.004) if (body.at(y, th) >= Math.abs(z)) return y;
  return 1;
}

/* ─── cutting ──────────────────────────────────────────────────────────── */
/** A sheet of cloth. `f(u, v)` gives [x, y, z, s, t]: a point and its place on the pattern. */
export function sheet(nu, nv, f, loop = false) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3);
  const uv = new Float32Array((nu + 1) * (nv + 1) * 2);
  const ix = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const k = j * (nu + 1) + i;
      const p = f(i / nu, j / nv);
      pos.set([p[0], p[1], p[2]], k * 3);
      uv.set([p[3], p[4]], k * 2);
      if (i < nu && j < nv) ix.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  if (loop) {
    // both edges of the seam share one normal
    const nor = g.attributes.normal;
    const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
    for (let j = 0; j <= nv; j++) {
      const [p, q] = [j * (nu + 1), j * (nu + 1) + nu];
      a.fromBufferAttribute(nor, p).add(b.fromBufferAttribute(nor, q)).normalize();
      nor.setXYZ(p, a.x, a.y, a.z);
      nor.setXYZ(q, a.x, a.y, a.z);
    }
  }
  return g;
}

/** A tube along a bent line of points, for sleeves. `r(t)` is its radius. */
export function sleeve(pts, r, seg = 26, round = 22) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), false, "centripetal");
  const frames = curve.computeFrenetFrames(seg, false);
  const len = curve.getLength();
  return sheet(
    round,
    seg,
    (u, v) => {
      const k = Math.round(v * seg);
      const c = curve.getPointAt(v);
      const a = u * TAU;
      // the cloth gathers a little at the bend of the arm
      const fold = 1 + 0.035 * Math.sin(v * 34) * Math.exp(-(((v - 0.52) / 0.12) ** 2));
      const rr = r(v) * fold;
      const n = frames.normals[k];
      const b = frames.binormals[k];
      return [c.x + (n.x * Math.cos(a) + b.x * Math.sin(a)) * rr, c.y + (n.y * Math.cos(a) + b.y * Math.sin(a)) * rr, c.z + (n.z * Math.cos(a) + b.z * Math.sin(a)) * rr, u * 3, v * len * 6];
    },
    true,
  );
}

/** A band round the body between two heights, `off` metres away from it. */
export const band = (surf, y0, y1, off, { rows = 4, reps = 12, from = 0, to = TAU } = {}) =>
  sheet(
    96,
    rows,
    (u, v) => {
      const th = mix(from, to, u);
      const y = mix(y1, y0, v);
      const r = surf(y, th) + off + Math.sin(v * Math.PI) * 0.0025;
      return [AXIS + Math.cos(th) * r, y, Math.sin(th) * r, u * reps, 1 - v];
    },
    to - from > 6.2,
  );

/** The skirt of a lehenga: sixteen panels, close at the waist and wide at the floor. */
export function lehenga(body, { waist = 1.02, hem = 0.012, wide = 0.53 } = {}) {
  const surf = (y, th) => {
    const t = clamp((waist - y) / (waist - hem), 0, 1);
    const at = mix(body.at(waist, th) + 0.013, wide + 0.02 * Math.cos(th), t ** 1.1);
    return Math.max(body.at(y, th) + 0.013, at);
  };
  const folds = (t, th) => {
    const panel = Math.abs(Math.cos(th * 8)) ** 0.75;
    return (0.003 + 0.034 * t ** 1.35) * (panel - 0.62) + 0.013 * t * t * (Math.sin(th * 3 + 1) + 0.6 * Math.sin(th * 5 + 2.6));
  };
  const at = (y, th) => surf(y, th) + folds(clamp((waist - y) / (waist - hem), 0, 1), th);
  const geo = sheet(
    208,
    34,
    (u, v) => {
      const th = u * TAU;
      const y = mix(waist, hem, v) + 0.006 * v * Math.cos(th * 16);
      const r = at(y, th);
      return [AXIS + Math.cos(th) * r, y, Math.sin(th) * r, u * 16, 1 - v];
    },
    true,
  );
  return { geo, at };
}

/** The wrapped part of a saree, with its pleats falling in front. */
export function sareeSkirt(body, { waist = 1.03, hem = 0.012 } = {}) {
  const PLEATS = 7;
  const at = (y, th0) => {
    let th = th0;
    if (th > Math.PI) th -= TAU;
    const t = clamp((waist - y) / (waist - hem), 0, 1);
    const loose = mix(body.at(waist, th) + 0.014, 0.222 + 0.045 * Math.max(0, Math.cos(th)), t ** 0.9);
    const r = Math.max(body.at(y, th) + 0.013, loose);
    // the pleats: knife folds, all laid the same way, opening towards the floor
    const half = mix(0.2, 0.46, t);
    const k = (th + 0.04) / half;
    const inside = smooth(1 - Math.abs(k), 0, 0.12);
    const saw = (((k + 1) / 2) * PLEATS) % 1;
    const pleat = (saw < 0.82 ? saw / 0.82 : (1 - saw) / 0.18) - 0.3;
    // elsewhere the cloth lies in long slanting lines
    const drape = 0.0045 * Math.sin(y * 17 + th * 5) * smooth(t, 0.04, 0.3) + 0.003 * Math.sin(y * 31 - th * 3) * t;
    return r + inside * (0.012 + mix(0.004, 0.03, t) * pleat + 0.03 * t) + (1 - inside) * drape;
  };
  const geo = sheet(
    240,
    34,
    (u, v) => {
      const th = u * TAU - Math.PI;
      const y = mix(waist, hem, v);
      const r = at(y, th);
      return [AXIS + Math.cos(th) * r, y, Math.sin(th) * r, u * 6, 1 - v];
    },
    true,
  );
  return { geo, at };
}

/**
 * Cloth over one shoulder: down the front to `front`, down the back to `back`.
 * `path(s)` gives the middle of the front part, as [z, y], from the shoulder (0)
 * to its end (1); without one it hangs straight.
 */
export function drape(body, surf, { side = -1, at = 0.106, front = 0.45, back = 0.34, wide = [0.1, 0.26], path, pleats = 5, thick = 0.011 }) {
  const zc = side * at;
  const over = (y, z, s) => {
    const x = face((yy, th) => Math.max(body.at(yy, th), surf ? surf(yy, th) : 0), y, z, s);
    return x === null ? null : x * s;
  };
  const NU = 30;
  const NV = 56;
  const rows = [];
  const top = Array.from({ length: NU + 1 }, (_, i) => {
    const z = zc + (i / NU - 0.5) * wide[0];
    return ridge(body, z);
  });
  // from the shoulder down each side, cloth never comes back in once it has hung clear
  for (const s of [1, -1]) {
    const reach = new Float32Array(NU + 1).fill(-9);
    const half = [];
    for (let j = 0; j <= NV / 2; j++) {
      const v = j / (NV / 2);
      const row = [];
      for (let i = 0; i <= NU; i++) {
        const u = i / NU - 0.5;
        let y;
        let z;
        const w = mix(wide[0], wide[1], smooth(v, 0.02, 0.75));
        if (s > 0 && path) {
          const [pz, py] = path(v);
          const [qz, qy] = path(Math.min(1, v + 0.02));
          const l = Math.hypot(qz - pz, qy - py) || 1;
          // across the strip, square to its path
          const [nz, ny] = [-(qy - py) / l, (qz - pz) / l];
          const k = u * w * side * -1;
          z = pz + nz * k;
          y = mix(top[i], py + ny * k, smooth(v, 0, 0.16));
        } else {
          z = zc + u * w;
          y = mix(top[i], s > 0 ? front : back, v ** 1.25);
        }
        const x = over(y, z, s);
        if (x !== null) reach[i] = path && s > 0 ? x : Math.max(reach[i], x);
        else if (reach[i] < -8) reach[i] = 0;
        const rib = Math.cos((u + 0.5) * TAU * pleats);
        const lift = thick + 0.0055 * (1 + rib) * (0.6 + 0.8 * v) + (path && s > 0 ? 0 : 0.012 * v * Math.sin(u * 5 + v * 3));
        row.push([AXIS + (reach[i] + lift) * s, y + thick * 1.5 * (1 - smooth(v, 0, 0.16)), z, u + 0.5, (s > 0 ? 0.5 - v / 2 : 0.5 + v / 2)]);
      }
      half.push(row);
    }
    if (s > 0) rows.push(...half.reverse());
    else rows.push(...half.slice(1));
  }
  // over the top of the shoulder the two halves meet in one soft fold
  for (let pass = 0; pass < 3; pass++)
    for (let j = NV / 2 - 4; j <= NV / 2 + 4; j++)
      for (let i = 0; i <= NU; i++) {
        const [a, b, c] = [rows[j - 1][i], rows[j][i], rows[j + 1][i]];
        for (let k = 0; k < 3; k++) b[k] = (a[k] + b[k] * 2 + c[k]) / 4 + (k === 1 && pass === 2 ? 0.002 : 0);
      }
  return sheet(NU, NV, (u, v) => rows[Math.round(v * NV)][Math.round(u * NU)]);
}

/**
 * A long coat that opens in front, or a jacket with its V. `edge(y)` is the angle
 * where the cloth starts, `rise(angle)` how much higher it climbs round the neck.
 */
export function coat(surf, { top, hem, edge, rise = () => 0, rows = 44 }) {
  return sheet(132, rows, (u, v) => {
    // more rows over the shoulders, where the cloth turns
    const at = (t) => (v < 0.36 ? mix(t, top - 0.16, v / 0.36) : mix(top - 0.16, hem, (v - 0.36) / 0.64));
    const a = edge(at(top));
    const th = mix(a, TAU - a, u);
    const y = at(top + rise(th));
    const r = surf(y, th);
    return [AXIS + Math.cos(th) * r, y, Math.sin(th) * r, (th / TAU) * 8, y * 7];
  });
}

/** Beads or stones along a line of points, as one shape. */
export function beads(pts, r, make = () => new THREE.SphereGeometry(1, 8, 6)) {
  const one = make();
  const list = pts.map(([x, y, z, k = 1]) => one.clone().scale(r * k, r * k, r * k).translate(x, y, z));
  one.dispose();
  const g = mergeGeometries(list);
  list.forEach((x) => x.dispose());
  return g;
}

/* ─── the loom: gold thread on silk ────────────────────────────────────── */
/** Two pictures woven together: the colours, and which threads are metal. */
export class Loom {
  constructor(w, h, silk, { rough = 0.58, gold = "#F0BC4E" } = {}) {
    this.w = w;
    this.h = h;
    this.goldInk = gold;
    this.sheets = [0, 1].map(() => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      return c.getContext("2d");
    });
    const [a, b] = this.sheets;
    a.fillStyle = silk;
    a.fillRect(0, 0, w, h);
    b.fillStyle = `rgb(0,${Math.round(rough * 255)},0)`;
    b.fillRect(0, 0, w, h);
    // the weave
    a.globalAlpha = 0.05;
    for (let y = 0; y < h; y += 3) {
      a.fillStyle = y % 2 ? "#fff" : "#000";
      a.fillRect(0, y, w, 1);
    }
    a.globalAlpha = 1;
  }
  /** Draws the same thing in thread of one colour, on both pictures. */
  thread(fn, { ink = this.goldInk, metal = 0.92, rough = 0.3, line = 3 } = {}) {
    [ink, `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`].forEach((c, i) => {
      const g = this.sheets[i];
      g.save();
      g.fillStyle = g.strokeStyle = c;
      g.lineWidth = line;
      g.lineCap = g.lineJoin = "round";
      fn(g);
      g.restore();
    });
    return this;
  }
  wash(ink, x, y, w, h, alpha = 1) {
    const g = this.sheets[0];
    g.globalAlpha = alpha;
    g.fillStyle = ink;
    g.fillRect(x, y, w, h);
    g.globalAlpha = 1;
    return this;
  }
  done(repeat = true) {
    return this.sheets.map((g, i) => {
      const t = new THREE.CanvasTexture(g.canvas);
      if (!i) t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      t.wrapT = repeat === "both" ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      t.anisotropy = 8;
      return t;
    });
  }
}

/* motifs, each drawn about (0, 0) */
export const flower = (g, x, y, r, n = 6, turn = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  for (let i = 0; i < n; i++) {
    g.rotate(TAU / n);
    g.beginPath();
    g.ellipse(0, -r * 0.62, r * (1.7 / n + 0.02), r * 0.4, 0, 0, TAU);
    g.fill();
  }
  g.beginPath();
  g.arc(0, 0, r * 0.2, 0, TAU);
  g.fill();
  g.restore();
};
/** A mango: the paisley of every Indian border. */
export const mango = (g, x, y, s, turn = 0, flip = 1) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(s * flip, s);
  const shape = (k) => {
    g.beginPath();
    g.moveTo(0.1 * k, -1 * k);
    g.bezierCurveTo(-0.75 * k, -0.75 * k, -0.85 * k, 0.75 * k, 0, 0.8 * k);
    g.bezierCurveTo(0.85 * k, 0.78 * k, 0.72 * k, -0.28 * k, 0.12 * k, -0.42 * k);
    g.bezierCurveTo(-0.12 * k, -0.5 * k, -0.2 * k, -0.82 * k, 0.1 * k, -1 * k);
    g.closePath();
  };
  g.lineWidth = 0.09;
  shape(1);
  g.stroke();
  shape(0.72);
  g.fill();
  g.lineWidth = 0.05;
  shape(1.2);
  g.stroke();
  g.restore();
};
export const dots = (g, x0, x1, y, n, r) => {
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.arc(mix(x0, x1, (i + 0.5) / n), y, r, 0, TAU);
    g.fill();
  }
};
/** A row of temple points along a border. */
export const temple = (g, w, y, h, n) => {
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * w, ((i + 1) / n) * w];
    g.beginPath();
    g.moveTo(a, y);
    g.lineTo((a + b) / 2, y - h);
    g.lineTo(b, y);
    g.closePath();
    g.fill();
  }
};
