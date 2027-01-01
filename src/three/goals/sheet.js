// A muscle as a sheet of fibres between two edges: broad and red where it
// starts, drawn together into a pale tendon where it holds on, and wrapped
// round the ball of the joint on the way. It's shaped again as the joint moves.
import * as THREE from "three";
import { seeded } from "./shell.jsx";

const ROWS = 34;
const COLS = 44;
const ACROSS = 8; // fibres worked out in full; the rest lie between them
const V = () => new THREE.Vector3();
const step = THREE.MathUtils.smoothstep;

export class Sheet {
  /**
   * `belly`: half its thickness at the fullest, `flat`: the same in the tendon,
   * `tendon`: how far along the tendon begins, `out`: 1 or -1, whichever way its outside faces.
   */
  constructor({ belly, flat, tendon, out = 1, seed = 3 }) {
    Object.assign(this, { belly, flat, tendon, out, tear: 0, swell: 1 });
    const n = (ROWS + 1) * (COLS + 1);
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const uv = new Float32Array(n * 2);
    const col = new Float32Array(n * 3);
    const index = [];
    const r = seeded(seed);
    const [red, dark, cream, c] = ["#E9474B", "#8C1828", "#FFEBDA", "#000000"].map((x) => new THREE.Color(x));
    const shade = Array.from({ length: COLS + 1 }, () => r());
    const ragged = Array.from({ length: COLS + 1 }, () => (r() - 0.5) * 0.09);
    for (let i = 0; i <= ROWS; i++)
      for (let j = 0; j <= COLS; j++) {
        const k = i * (COLS + 1) + j;
        const [t, q] = [i / ROWS, j % COLS];
        uv.set([0.5 - 0.5 * Math.cos((j / COLS) * Math.PI * 2), t], k * 2);
        const pale = Math.max(step(t, tendon - 0.1 + ragged[q], tendon + 0.05 + ragged[q]), 1 - step(t, 0, 0.05));
        c.copy(dark).lerp(red, 0.45 + 0.55 * shade[q]).lerp(cream, pale * 0.94).toArray(col, k * 3);
        if (i < ROWS && j < COLS) {
          if (out > 0) index.push(k, k + COLS + 1, k + 1, k + 1, k + COLS + 1, k + COLS + 2);
          else index.push(k, k + 1, k + COLS + 1, k + 1, k + COLS + 2, k + COLS + 1);
        }
      }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setIndex(index);
    this.grid = Array.from({ length: ROWS + 1 }, () => Array.from({ length: ACROSS + 1 }, V));
    this.side = Array.from({ length: ROWS + 1 }, () => Array.from({ length: ACROSS + 1 }, V));
    this.frayed = Array.from({ length: ACROSS + 1 }, () => 0.7 + r() * 0.6);
    this.t = { a: V(), b: V(), c: V(), d: V(), r: V(), p: V(), n: V() };
  }
  thick(t) {
    const full = step(t, 0, 0.3) * (1 - step(t, this.tendon * 0.55, this.tendon + 0.06));
    return (this.flat + (this.belly - this.flat) * full) * this.swell;
  }
  /** `from(s, v)` and `to(s, v)` put the two ends of a fibre into v, `by(s, v)` a point it passes; s runs 0 to 1 across. `ball`: { at, r } it can't go through. */
  move(from, by, to, ball) {
    const { a, b, c, d, r, p, n } = this.t;
    const { grid, side } = this;
    for (let j = 0; j <= ACROSS; j++) {
      const s = j / ACROSS;
      from(s, a);
      by(s, b);
      to(s, d);
      // it leaves the bone it holds along the ball's own curve
      r.subVectors(d, ball.at).normalize();
      c.subVectors(b, d);
      const long = c.length();
      c.addScaledVector(r, -c.dot(r)).normalize().multiplyScalar(long * 0.5).add(d);
      b.sub(a).multiplyScalar(0.8).add(a);
      const end = 1 - this.tear * this.frayed[j] * Math.exp(-(((s - 0.42) / 0.27) ** 2));
      for (let i = 0; i <= ROWS; i++) {
        const t = (i / ROWS) * end;
        const u = 1 - t;
        const g = grid[i][j];
        g.set(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t);
        const need = ball.r + this.thick(i / ROWS);
        r.subVectors(g, ball.at);
        const l = r.length();
        const over = (need - l) / 0.0014;
        if (over > -5) g.copy(ball.at).addScaledVector(r, (l + 0.0014 * Math.log1p(Math.exp(Math.min(30, over)))) / l);
      }
    }
    for (let i = 0; i <= ROWS; i++)
      for (let j = 0; j <= ACROSS; j++) {
        a.subVectors(grid[Math.min(ROWS, i + 1)][j], grid[Math.max(0, i - 1)][j]);
        b.subVectors(grid[i][Math.min(ACROSS, j + 1)], grid[i][Math.max(0, j - 1)]);
        side[i][j].crossVectors(a, b).normalize().multiplyScalar(this.out);
      }
    const [pos, nor] = [this.geo.attributes.position, this.geo.attributes.normal];
    for (let i = 0; i <= ROWS; i++) {
      const h = this.thick(i / ROWS);
      const wide = Math.max(1e-4, grid[i][0].distanceTo(grid[i][ACROSS]) / 2);
      for (let j = 0; j <= COLS; j++) {
        const f = (j / COLS) * Math.PI * 2;
        const x = (0.5 - 0.5 * Math.cos(f)) * ACROSS;
        const q = Math.min(ACROSS - 1, Math.floor(x));
        const m = x - q;
        n.copy(side[i][q]).lerp(side[i][q + 1], m).normalize();
        p.copy(grid[i][q]).lerp(grid[i][q + 1], m);
        d.subVectors(grid[i][ACROSS], grid[i][0]).normalize();
        const up = Math.sin(f);
        p.addScaledVector(n, h * Math.sign(up) * Math.abs(up) ** 0.75);
        const k = i * (COLS + 1) + j;
        pos.setXYZ(k, p.x, p.y, p.z);
        n.multiplyScalar(up * wide).addScaledVector(d, -Math.cos(f) * h).normalize();
        nor.setXYZ(k, n.x, n.y, n.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
  /** A point on its outside, part way along and across. */
  on(t, s, out) {
    const [i, j] = [Math.round(t * ROWS), Math.round(s * ACROSS)];
    return out.copy(this.grid[i][j]).addScaledVector(this.side[i][j], this.thick(t));
  }
}

/** The sleeve round the joint, from the rim of the dish to the neck of the ball: folds hang below it until the arm goes up. */
export class Sleeve {
  constructor() {
    const [rows, cols] = [18, 56];
    Object.assign(this, { rows, cols });
    const n = (rows + 1) * (cols + 1);
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const uv = new Float32Array(n * 2);
    const index = [];
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const k = i * (cols + 1) + j;
        uv.set([(j / cols) * 3, i / rows], k * 2);
        if (i < rows && j < cols) index.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
      }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    this.t = [V(), V(), V(), V()];
  }
  /** `tight`: 0 loose … 1 thick and drawn together. */
  move(rim, neck, at, r, tight) {
    const [a, b, p, d] = this.t;
    const pos = this.geo.attributes.position;
    for (let j = 0; j <= this.cols; j++) {
      const f = (j / this.cols) * Math.PI * 2;
      rim(f, a);
      neck(f, b);
      const slack = Math.max(0, 0.034 - a.distanceTo(b)) * (1 - 0.75 * tight);
      for (let i = 0; i <= this.rows; i++) {
        const t = i / this.rows;
        p.copy(a).lerp(b, t);
        d.subVectors(p, at);
        const l = Math.max(1e-5, d.length());
        const hang = Math.sin(Math.PI * t) * slack * 0.42 * (0.35 + 0.65 * Math.max(0, -Math.sin(f)));
        const fold = Math.sin(Math.PI * t) * 0.0007 * Math.sin(f * 9 + t * 5) * (slack / 0.02 + 0.4);
        const need = r + 0.0012 + 0.0011 * tight * (1 + 0.6 * Math.sin(f * 7 + 1)) + hang + fold;
        const over = (need - l) / 0.0012;
        p.copy(at).addScaledVector(d, (l + 0.0012 * Math.log1p(Math.exp(Math.min(40, over)))) / l);
        pos.setXYZ(i * (this.cols + 1) + j, p.x, p.y, p.z);
      }
    }
    pos.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}
