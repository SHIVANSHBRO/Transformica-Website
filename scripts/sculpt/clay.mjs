// Sculpting by formula: shapes are functions that say how far a point is from
// the surface, blended into each other like clay, then turned into a mesh with
// soft shadows in its creases. Used by bones.mjs and knee.mjs, never by the site.
import fs from "node:fs";
import zlib from "node:zlib";

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ─── shapes ──────────────────────────────────────────────────────────── */
export const ball = ([cx, cy, cz], r) => (x, y, z) => Math.hypot(x - cx, y - cy, z - cz) - r;
/** An egg, turned by [x, y, z] in degrees. */
export const egg = ([cx, cy, cz], [rx, ry, rz], turn) => {
  const m = turn && turning(turn);
  return (x, y, z) => {
    let [a, b, c] = [x - cx, y - cy, z - cz];
    if (m) [a, b, c] = [m[0] * a + m[3] * b + m[6] * c, m[1] * a + m[4] * b + m[7] * c, m[2] * a + m[5] * b + m[8] * c];
    const k0 = Math.hypot(a / rx, b / ry, c / rz);
    const k1 = Math.hypot(a / (rx * rx), b / (ry * ry), c / (rz * rz));
    return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
};
/** A rod with round ends that may be thicker at one of them. */
export const rod = ([ax, ay, az], [bx, by, bz], ra, rb = ra) => {
  const [ux, uy, uz] = [bx - ax, by - ay, bz - az];
  const l = ux * ux + uy * uy + uz * uz;
  return (x, y, z) => {
    const t = clamp(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / l);
    return Math.hypot(x - ax - ux * t, y - ay - uy * t, z - az - uz * t) - (ra + (rb - ra) * t);
  };
};
/** Skips the hard work far away: all of `f` lies in a ball round these points. */
const bounded = (points, f) => {
  const c = [0, 1, 2].map((a) => (Math.min(...points.map((p) => p[a])) + Math.max(...points.map((p) => p[a]))) / 2);
  const r = Math.max(...points.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))) + 0.012;
  return (x, y, z) => {
    const d = Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
    return d > 0.03 ? d : f(x, y, z);
  };
};
/** A smooth line through points, each with its own thickness: [[point, radius], …] */
export const chain = (list, cuts = 5) => {
  const q = list.map(([p, r]) => [...p, r]);
  const on = [];
  for (let i = 0; i < q.length - 1; i++) {
    const [a, b, c, d] = [q[i - 1] ?? q[i], q[i], q[i + 1], q[i + 2] ?? q[i + 1]];
    for (let j = 0; j < cuts; j++) {
      const t = j / cuts;
      on.push(b.map((v, k) => 0.5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t + (3 * v - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  on.push(q.at(-1));
  return bounded(on, any(...on.slice(1).map((p, i) => rod(on[i], p, on[i][3], p[3]))));
};
/** A sheet of bone between two lines, as thick as `t` at the first and `u` at the second. */
export const web = (from, to, t, u, n = 26, k = 0.007) => {
  const along = (line, s) => {
    const x = s * (line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(x));
    return line[i].map((v, a) => mix(v, line[i + 1][a], x - i));
  };
  return bounded([...from, ...to], blend(k, ...Array.from({ length: n }, (_, i) => rod(along(from, i / (n - 1)), along(to, i / (n - 1)), t, u))));
};
export const block = ([cx, cy, cz], [hx, hy, hz], r, turn) => {
  const m = turn && turning(turn);
  return (x, y, z) => {
    let [a, b, c] = [x - cx, y - cy, z - cz];
    if (m) [a, b, c] = [m[0] * a + m[3] * b + m[6] * c, m[1] * a + m[4] * b + m[7] * c, m[2] * a + m[5] * b + m[8] * c];
    const [p, q, s] = [Math.abs(a) - hx + r, Math.abs(b) - hy + r, Math.abs(c) - hz + r];
    return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r;
  };
};
/** Everything on the far side of a plane is cut away: `n` points out of what stays. */
export const side = ([nx, ny, nz], d) => {
  const l = Math.hypot(nx, ny, nz);
  return (x, y, z) => (x * nx + y * ny + z * nz) / l - d;
};
function turning([ax, ay, az]) {
  const [x, y, z] = [ax, ay, az].map((v) => (v * Math.PI) / 180);
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  // columns of Rz · Ry · Rx
  return [c * e, b * d * e - a * f, a * d * e + b * f, c * f, b * d * f + a * e, a * d * f - b * e, -d, b * c, a * c];
}

/* ─── putting them together ───────────────────────────────────────────── */
export const any = (...fs) => (x, y, z) => {
  let d = Infinity;
  for (const f of fs) d = Math.min(d, f(x, y, z));
  return d;
};
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** Melts shapes into one, `k` wide where they meet. */
export const blend = (k, ...fs) => (x, y, z) => {
  let d = fs[0](x, y, z);
  for (let i = 1; i < fs.length; i++) d = smin(d, fs[i](x, y, z), k);
  return d;
};
/** Carves the others out of the first. */
export const carve = (k, f, ...fs) => (x, y, z) => {
  let d = f(x, y, z);
  for (const g of fs) d = -smin(-d, g(x, y, z), k);
  return d;
};
/** Only what lies inside all of them. */
export const within = (k, ...fs) => (x, y, z) => {
  let d = -fs[0](x, y, z);
  for (let i = 1; i < fs.length; i++) d = smin(d, -fs[i](x, y, z), k);
  return -d;
};
export const mirror = (f) => (x, y, z) => f(x, y, -z);
export const grow = (f, r) => (x, y, z) => f(x, y, z) - r;
/** The skin of a shape, `t` thick to each side. */
export const shell = (f, t) => (x, y, z) => Math.abs(f(x, y, z)) - t;

/* ─── a little roughness ──────────────────────────────────────────────── */
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** Smooth noise from 0 to 1. */
export function noise(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t));
  let v = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) v += hash(i + a, j + b, k + c) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (c ? f[2] : 1 - f[2]);
  return v;
}
export const rough = (f, size, deep) => (x, y, z) => f(x, y, z) + (noise(x / size, y / size, z / size) - 0.5) * deep;

/* ─── from clay to a mesh ─────────────────────────────────────────────── */
/**
 * Surface nets: a point in every cell the surface runs through, pulled onto it.
 * Only which corners are inside is kept, and where in its cell each point sits:
 * src/three/goals/cast.js puts the triangles back.
 * `box`: [[x, y, z], [x, y, z]], `step`: the size of a cell, `gristle(p)`: 0 to 1, where it's cartilage and not bone.
 */
export function cast(name, f, box, step, gristle = () => 0, { around = f, reach = 0.022, paint = "bone" } = {}) {
  const [lo, hi] = box;
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 1);
  const at = (i, j, k) => (k * n[1] + j) * n[0] + i;
  const d = new Float32Array(n[0] * n[1] * n[2]).fill(1);
  // whole blocks away from the surface are skipped
  const B = 6;
  for (let k = 0; k < n[2]; k += B) for (let j = 0; j < n[1]; j += B) for (let i = 0; i < n[0]; i += B) {
    const c = f(lo[0] + (i + B / 2) * step, lo[1] + (j + B / 2) * step, lo[2] + (k + B / 2) * step);
    const skip = Math.abs(c) > step * B * 1.9;
    for (let z = k; z < Math.min(n[2], k + B); z++) for (let y = j; y < Math.min(n[1], j + B); y++) for (let x = i; x < Math.min(n[0], i + B); x++) d[at(x, y, z)] = skip ? c : f(lo[0] + x * step, lo[1] + y * step, lo[2] + z * step);
  }
  const bits = new Uint8Array(Math.ceil(d.length / 8));
  for (let i = 0; i < d.length; i++) if (d[i] < 0) bits[i >> 3] |= 1 << (i & 7);
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const v = new Float32Array(8);
  const off = [[], [], []];
  const shades = [];
  const soft = [];
  const h = step * 0.4;
  const slope = ([x, y, z]) => {
    const g = [f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)];
    const l = Math.hypot(...g) || 1;
    return [g.map((a) => a / l), l / (2 * h)];
  };
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      v[c] = d[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
      if (v[c] < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    const q = [0, 0, 0];
    let m = 0;
    for (const [a, b] of E) {
      if (v[a] < 0 === v[b] < 0) continue;
      const t = v[a] / (v[a] - v[b]);
      for (let x = 0; x < 3; x++) q[x] += ((a >> x) & 1) + (((b >> x) & 1) - ((a >> x) & 1)) * t;
      m++;
    }
    const cell = [i, j, k];
    const p = q.map((c, x) => lo[x] + (cell[x] + c / m) * step);
    // onto the surface, and how much sky it sees from there
    for (let r = 0; r < 3; r++) {
      const [dir, steep] = slope(p);
      const go = clamp(f(...p) / Math.max(0.3, steep), -step * 0.6, step * 0.6);
      for (let x = 0; x < 3; x++) p[x] -= dir[x] * go;
    }
    const [g] = slope(p);
    let [shade, weight] = [0, 0];
    for (let s = 1; s <= 5; s++) {
      const far = (reach * s) / 5;
      shade += clamp(around(p[0] + g[0] * far, p[1] + g[1] * far, p[2] + g[2] * far) / far) / s;
      weight += 1 / s;
    }
    // a point may leave its cell a little: 0 to 63 runs from half a cell before it to half a cell after
    p.forEach((c, x) => off[x].push(Math.round(clamp(((c - lo[x]) / step - cell[x] + 0.5) / 2) * 63)));
    shades.push(Math.round(clamp(shade / weight) * 31));
    soft.push(Math.round(clamp(gristle(p)) * 7));
  }
  console.log(name.padEnd(12), String(shades.length).padStart(6), "points");
  return { name, paint, lo, step, n, bits, count: shades.length, planes: [...off, shades, soft] };
}

/** Several meshes in one file, squeezed. */
export function save(file, list) {
  const head = Buffer.from(JSON.stringify(list.map(({ name, paint, lo, step, n, count }) => ({ name, paint, lo, step, n, count }))));
  const len = Buffer.alloc(4);
  len.writeUInt32LE(head.length);
  const out = zlib.gzipSync(Buffer.concat([len, head, ...list.flatMap((m) => [Buffer.from(m.bits), ...m.planes.map((p) => Buffer.from(p))])]), { level: 9 });
  fs.writeFileSync(file, out);
  console.log(decodeURI(String(file)), Math.round(out.length / 1024), "kB");
}
