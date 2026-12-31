// Loads the anatomy that scripts/sculpt made: bones and joints, several meshes
// to a file, with the soft shadows in their creases already worked out.
import { useEffect, useState } from "react";
import * as THREE from "three";

const PAINT = Object.fromEntries(Object.entries({ bone: "#F4E9D2", warm: "#E3CBA2", deep: "#7A5236", gristle: "#DCEAF2", cold: "#7D9BB4" }).map(([k, v]) => [k, new THREE.Color(v)]));
const speck = (i) => {
  const v = Math.sin(i * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

/** One mesh: the corners of a grid that are inside, and where in its cell each point sits. */
function build({ paint, lo, step, n, count }, take) {
  const [nx, ny, nz] = n;
  const bits = take(Math.ceil((nx * ny * nz) / 8));
  const [ox, oy, oz, shade, soft] = [take(count), take(count), take(count), take(count), take(count)];
  const inside = (i) => (bits[i >> 3] >> (i & 7)) & 1;
  const slab = nx * ny;
  const ids = new Int32Array(slab * 2).fill(-1); // the points of this layer and the one before
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const index = [];
  const c = new THREE.Color();
  let p = 0;
  const quad = (a, b, d, e, flip) => {
    if (a < 0 || b < 0 || d < 0 || e < 0) return;
    if (flip) index.push(a, d, b, b, d, e);
    else index.push(a, b, d, b, e, d);
  };
  for (let k = 0; k < nz - 1; k++) {
    const [here, last] = [(k & 1) * slab, ((k + 1) & 1) * slab];
    ids.fill(-1, here, here + slab);
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = k * slab + j * nx + i;
        let mask = 0;
        for (let q = 0; q < 8; q++) mask += inside(o + (q & 1) + ((q >> 1) & 1) * nx + (q >> 2) * slab) << q;
        if (mask > 0 && mask < 255) {
          ids[here + j * nx + i] = p;
          pos[p * 3] = lo[0] + (i - 0.5 + (ox[p] / 63) * 2) * step;
          pos[p * 3 + 1] = lo[1] + (j - 0.5 + (oy[p] / 63) * 2) * step;
          pos[p * 3 + 2] = lo[2] + (k - 0.5 + (oz[p] / 63) * 2) * step;
          const s = shade[p] / 31;
          if (paint === "bone") {
            const g = soft[p] / 7;
            c.copy(PAINT.deep).lerp(PAINT.cold, g);
            const light = Math.min(1, 0.12 + s * 0.95);
            const k1 = 0.55 + 0.45 * speck(p);
            for (const [a, x] of [["r", 0], ["g", 1], ["b", 2]]) {
              const base = (PAINT.warm[a] + (PAINT.bone[a] - PAINT.warm[a]) * k1) * (1 - g) + PAINT.gristle[a] * g;
              col[p * 3 + x] = c[a] + (base - c[a]) * light;
            }
          } else col.fill(0.3 + 0.7 * Math.min(1, s * 1.1), p * 3, p * 3 + 3);
          p++;
        }
        if (!i || !j || !k) continue;
        const s = mask & 1;
        const [h, l] = [here + j * nx + i, last + j * nx + i];
        if (s !== ((mask >> 1) & 1)) quad(ids[l - nx], ids[l], ids[h - nx], ids[h], !s);
        if (s !== ((mask >> 2) & 1)) quad(ids[l - 1], ids[h - 1], ids[l], ids[h], !s);
        if (s !== ((mask >> 4) & 1)) quad(ids[h - nx - 1], ids[h - nx], ids[h - 1], ids[h], !s);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

async function read(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The model didn't load (${res.status})`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const len = new DataView(buf).getUint32(0, true);
  let at = 4 + len;
  const take = (size) => new Uint8Array(buf, (at += size) - size, size);
  const out = {};
  for (const m of JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)))) {
    out[m.name] = build(m, take);
    await new Promise((r) => setTimeout(r)); // room for a tap or a scroll
  }
  return out;
}

const kept = {};
/** A file's meshes by name, loaded once and kept: scenes share them, so they aren't theirs to throw away. */
export function loadCast(url) {
  return (kept[url] ??= read(url).catch((e) => {
    delete kept[url];
    throw e;
  }));
}

export function useCast(url, onFallback) {
  const [made, setMade] = useState(null);
  useEffect(() => {
    let alive = true;
    loadCast(url)
      .then((m) => alive && setMade(m))
      .catch(() => alive && onFallback?.());
    return () => {
      alive = false;
    };
  }, [url, onFallback]);
  return made;
}
