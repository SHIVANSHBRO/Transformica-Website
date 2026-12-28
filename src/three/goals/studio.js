// The soft studio the goal scenes reflect. Working the room out takes a graphics
// card up to half a second, and every scene used to do it again; it was done once
// instead (studio.data.js), and a scene only has to upload it.
//
// It's laid out for the three.js in package.json: when three moves up a version,
// check that metal and glass still look right on the goal pages.
import * as THREE from "three";
import { HIGH, LOW, RARE, STEPS } from "./studio.data.js";

const SIZES = [128, 64, 32, 16, 8]; // each level blurrier than the last
const KEPT = 64; // the first level is stored at half its size
const TOP = 1023;

// numbers for the graphics card: 16 bits each, for light between 2^-14 and 2^15
const wide = new Float32Array(1);
const bits = new Int32Array(wide.buffer);
const half = (v) => {
  wide[0] = v;
  return (bits[0] >> 13) - 0x1c000;
};
const ONE = half(1) * 65536; // alpha, in the upper half of a pair

/** A level as RGBA, grey. With `n` twice as wide as what's given, points are blended in between. */
function level(code, s, n, value, halves) {
  const data = new Uint16Array(n * n * 4);
  const pairs = new Uint32Array(data.buffer); // red and green, then blue and alpha
  if (n === s) {
    for (let i = 0; i < code.length; i++) {
      const h = halves[code[i]];
      pairs[i * 2] = h * 65537;
      pairs[i * 2 + 1] = h + ONE;
    }
    return data;
  }
  const row = new Float32Array(s * 2);
  for (let y = 0; y < n; y++) {
    // three parts of the nearest row, one of the next nearest; then the same along the row
    const a = (y >> 1) * s;
    const b = Math.min(s - 1, Math.max(0, (y >> 1) + (y & 1 ? 1 : -1))) * s;
    for (let x = 0; x < s; x++) row[x] = value[code[a + x]] * 0.75 + value[code[b + x]] * 0.25;
    for (let x = 0; x < s; x++) {
      const v = row[x];
      const i = (y * n + x * 2) * 2;
      let h = half(v * 0.75 + (x ? row[x - 1] : v) * 0.25);
      pairs[i] = h * 65537;
      pairs[i + 1] = h + ONE;
      h = half(v * 0.75 + (x < s - 1 ? row[x + 1] : v) * 0.25);
      pairs[i + 2] = h * 65537;
      pairs[i + 3] = h + ONE;
    }
  }
  return data;
}

function unpack() {
  const low = atob(STEPS);
  const high = new Uint8Array(low.length);
  for (let i = 0; i < RARE.length; i += 2) high[RARE[i]] = RARE[i + 1];
  const value = new Float32Array(TOP + 1);
  const halves = new Uint16Array(TOP + 1);
  for (let c = 0; c <= TOP; c++) halves[c] = half((value[c] = 2 ** (LOW + (c / TOP) * (HIGH - LOW))));
  const faces = Array.from({ length: 6 }, () => ({ width: SIZES[0], height: SIZES[0], mipmaps: [] }));
  let i = 0;
  for (const n of SIZES) {
    const s = Math.min(n, KEPT);
    for (const f of faces) {
      const code = new Int16Array(s * s);
      for (let at = 0; at < code.length; at++, i++) {
        // every point is stored as its step from what its neighbours suggest
        const inRow = at % s > 0;
        const left = inRow ? code[at - 1] : at ? code[at - s] : 0;
        const up = at >= s ? code[at - s] : left;
        const corner = inRow && at >= s ? code[at - s - 1] : left;
        const lo = Math.min(left, up);
        const hi = Math.max(left, up);
        const step = low.charCodeAt(i) + high[i] * 256;
        code[at] = (corner >= hi ? lo : corner <= lo ? hi : left + up - corner) + (step & 1 ? -(step + 1) / 2 : step / 2);
      }
      f.mipmaps.push({ width: n, height: n, data: level(code, s, n, value, halves) });
    }
  }
  return faces;
}

let faces;
/** The room, for `scene.environment`. Every scene gets a texture of its own to throw away. */
export function studio() {
  faces ??= unpack();
  const t = new THREE.CompressedCubeTexture(faces, THREE.RGBAFormat, THREE.HalfFloatType);
  t.isPMREMTexture = true;
  t.colorSpace = THREE.LinearSRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
