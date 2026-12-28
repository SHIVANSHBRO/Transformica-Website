// What the anatomical models are built from. three.js can do most of this too,
// but it finds the points that belong together by comparing them as text, and
// on a phone that alone would hold the page up for a second.
//
// Most models here and in organs.js and thyroid.js are generators: they stop
// now and then, so that `useParts` can make them a little at a time.
import * as THREE from "three";

/** Numbers places as they come: the same number again for a point less than about `step` away. */
export function places(step = 1e-4) {
  const ids = new Map();
  const at = (v) => Math.round(v / step) + 65536;
  return (x, y, z) => {
    const key = (at(x) * 131072 + at(y)) * 131072 + at(z);
    const id = ids.get(key);
    if (id !== undefined) return id;
    ids.set(key, ids.size);
    return ids.size - 1;
  };
}

/** Joins the points that sit in the same place, so light runs smoothly over a seam. For shapes up to 6 units from the middle. */
export function weld(geo) {
  const from = geo.attributes.position;
  const place = places();
  const to = [];
  const kept = [];
  for (let i = 0; i < from.count; i++) {
    const id = place(from.getX(i), from.getY(i), from.getZ(i));
    if (id === kept.length) kept.push(i);
    to.push(id);
  }
  const out = new THREE.BufferGeometry();
  for (const name in geo.attributes) {
    const { array, itemSize: n } = geo.attributes[name];
    const list = new Float32Array(kept.length * n);
    for (let k = 0; k < kept.length; k++) for (let j = 0; j < n; j++) list[k * n + j] = array[kept[k] * n + j];
    out.setAttribute(name, new THREE.BufferAttribute(list, n));
  }
  out.setIndex(geo.index ? Array.from(geo.index.array, (i) => to[i]) : to);
  return out;
}

/** Several shapes as one. They all need the same attributes, and an index. */
export function* join(parts) {
  const out = new THREE.BufferGeometry();
  const points = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  for (const name in parts[0].attributes) {
    const n = parts[0].attributes[name].itemSize;
    const list = new Float32Array(points * n);
    let at = 0;
    for (const g of parts) {
      list.set(g.attributes[name].array, at);
      at += g.attributes.position.count * n;
    }
    out.setAttribute(name, new THREE.BufferAttribute(list, n));
    yield;
  }
  const index = new (points > 65535 ? Uint32Array : Uint16Array)(parts.reduce((n, g) => n + g.index.count, 0));
  let [i, from] = [0, 0];
  for (const g of parts) {
    for (const k of g.index.array) index[i++] = from + k;
    from += g.attributes.position.count;
    yield;
  }
  out.setIndex(new THREE.BufferAttribute(index, 1));
  return out;
}

const G = (1 + Math.sqrt(5)) / 2;
const CORNERS = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]];
const FACES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

/** A ball of radius 1 without a seam or poles, so bumps run right round it: 20 faces, each cut into (detail + 1)² triangles. */
export function* ball(detail) {
  const n = detail + 1;
  const place = places();
  const pos = [];
  const index = [];
  for (const [a, b, c] of FACES.map((f) => f.map((i) => CORNERS[i]))) {
    const rows = [];
    for (let i = 0; i <= n; i++) {
      const w = i / n;
      const row = [];
      for (let j = 0; j <= n - i; j++) {
        const u = i === n ? 0 : j / (n - i);
        const x = (a[0] + (c[0] - a[0]) * w) * (1 - u) + (b[0] + (c[0] - b[0]) * w) * u;
        const y = (a[1] + (c[1] - a[1]) * w) * (1 - u) + (b[1] + (c[1] - b[1]) * w) * u;
        const z = (a[2] + (c[2] - a[2]) * w) * (1 - u) + (b[2] + (c[2] - b[2]) * w) * u;
        const r = 1 / Math.sqrt(x * x + y * y + z * z);
        const id = place(x * r, y * r, z * r);
        if (id * 3 === pos.length) pos.push(x * r, y * r, z * r);
        row.push(id);
      }
      rows.push(row);
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < n - i; k++) {
        index.push(rows[i][k + 1], rows[i + 1][k], rows[i][k]);
        if (k + 1 < n - i) index.push(rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
      }
    yield;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

/** Moves every point of a shape. */
export function* reshape(geo, f) {
  const pos = geo.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    f(p.fromBufferAttribute(pos, i), i);
    pos.setXYZ(i, p.x, p.y, p.z);
    if (i % 400 === 399) yield;
  }
  geo.computeVertexNormals();
  yield;
  return geo;
}

/** Paints every point of a shape from a function of where it is. */
export function* paint(geo, colorAt) {
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    colorAt(c, p.fromBufferAttribute(pos, i), i);
    c.toArray(col, i * 3);
    if (i % 400 === 399) yield;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return geo;
}
