// Ligaments and tendons: flat bands of pale strands that run through a few
// points and follow them, used inside the knee and the shoulder.
import * as THREE from "three";
import { painted } from "./kit.js";
import { seeded } from "./shell.jsx";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ROWS = 26;
const COLS = 14;
export class Band {
  /** `narrow`: how much of its width is gone at its last end. */
  constructor(wide, thick, across, narrow = 0) {
    Object.assign(this, { wide, thick, across, narrow });
    const n = (ROWS + 1) * (COLS + 1);
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const uv = new Float32Array(n * 2);
    const index = [];
    for (let i = 0; i <= ROWS; i++)
      for (let j = 0; j <= COLS; j++) {
        const k = i * (COLS + 1) + j;
        uv.set([j / COLS, i / ROWS], k * 2);
        if (i < ROWS && j < COLS) index.push(k, k + 1, k + COLS + 1, k + 1, k + COLS + 2, k + COLS + 1);
      }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    this.t = { a: V(), b: V(), c: V(), p: V(), n: V() };
  }
  /** Runs the band through these points. */
  move(points) {
    const curve = new THREE.CatmullRomCurve3(points);
    const { a: along, b: side, c: out, p, n } = this.t;
    const [pos, nor] = [this.geo.attributes.position, this.geo.attributes.normal];
    for (let i = 0; i <= ROWS; i++) {
      const u = i / ROWS;
      const at = curve.getPoint(u);
      along.copy(curve.getTangent(u));
      side.copy(this.across).addScaledVector(along, -this.across.dot(along)).normalize();
      out.crossVectors(along, side);
      const flare = this.narrow ? 1 - this.narrow * THREE.MathUtils.smoothstep(u, 0.45, 1) : 1 + 0.38 * Math.abs(2 * u - 1) ** 5; // it spreads where it grips the bone
      for (let j = 0; j <= COLS; j++) {
        const a = (j / COLS) * Math.PI * 2;
        const [x, y] = [Math.cos(a) * this.wide * flare, Math.sin(a) * this.thick];
        const k = i * (COLS + 1) + j;
        p.copy(at).addScaledVector(side, x).addScaledVector(out, y);
        n.copy(side).multiplyScalar(x / this.wide ** 2).addScaledVector(out, y / this.thick ** 2).normalize();
        pos.setXYZ(k, p.x, p.y, p.z);
        nor.setXYZ(k, n.x, n.y, n.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
}
/** Pale strands running along a tendon. */
export const strands = (color) =>
  painted(256, 256, (g, w, h) => {
    const r = seeded(5);
    g.fillStyle = "#808080";
    if (color) g.fillStyle = "#F0E4D2";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const x = r() * w;
      const v = Math.floor(70 + r() * 185);
      g.strokeStyle = color ? ["#FFFFFF", "#D9C2A2", "#C9A984", "#FFF6E8"][i % 4] : `rgb(${v},${v},${v})`;
      g.globalAlpha = 0.25 + r() * 0.35;
      g.lineWidth = 0.8 + r() * 2.4;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + (r() - 0.5) * 10, h * 0.3, x + (r() - 0.5) * 10, h * 0.7, x, h);
      g.stroke();
    }
  }, color);
