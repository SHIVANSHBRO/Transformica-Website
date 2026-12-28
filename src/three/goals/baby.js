// A swaddled baby: the blanket wrapped round, and the stars printed on it.
// It stands on its feet at y = 0 with the face towards -x.
import * as THREE from "three";
import { paintTexture, seeded as rand } from "../ThaliScene.jsx";

export function swaddle() {
  const [nu, nv] = [88, 64];
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const at = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < at.count; i++) {
    const [u, v] = [uv.getX(i), uv.getY(i)];
    const a = u * Math.PI * 2;
    // round at the bottom, widest at the hips, drawn in at the neck
    const end = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - v / 0.2) ** 2));
    const r = 0.076 * end * (1 - 0.18 * v) * (1 - 0.52 * THREE.MathUtils.smoothstep(v, 0.82, 1));
    // the blanket crosses over itself, with soft folds running down from the edge
    const edge = (((a - 1.1 - v * 2.6) % 6.283) + 6.283) % 6.283;
    const lap = 0.0075 * (1 - THREE.MathUtils.smoothstep(edge, 0.0, 0.12)) + 0.0075 * THREE.MathUtils.smoothstep(edge, 5.2, 6.28);
    const folds = 0.0026 * Math.sin(a * 5 + v * 8) * Math.sin(v * 3.1) + 0.0016 * Math.sin(a * 11 - v * 15);
    const d = r + (lap + folds) * end;
    at.setXYZ(i, Math.cos(a) * d * 1.02, v * 0.255, Math.sin(a) * d * 0.94);
  }
  g.computeVertexNormals();
  return g;
}
export const blanket = () =>
  paintTexture(512, (g, s) => {
    g.fillStyle = "#FFF3E4";
    g.fillRect(0, 0, s, s);
    const r = rand(5);
    for (let y = 0; y < 9; y++) for (let x = 0; x < 11; x++) {
      g.fillStyle = ["#F7A98C", "#F6CF7F", "#9CC9B8"][(x + y) % 3];
      const [cx, cy] = [(x + (y % 2) * 0.5 + 0.25) * (s / 11), (y + 0.5) * (s / 9)];
      const w = 7 + r() * 2;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const d = k % 2 ? w * 0.45 : w;
        g.lineTo(cx + Math.sin(a) * d * 0.8, cy + Math.cos(a) * d * 1.5);
      }
      g.fill();
    }
  });
