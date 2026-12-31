// Puts the sculpted skeleton (scripts/sculpt/bones.mjs) into a figure: every
// bone follows the two joints it runs between, whatever the pose.
import * as THREE from "three";

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const X = new THREE.Vector3(1, 0, 0);
const MAN = { thigh: 0.427, shin: 0.442, upper: 0.257, fore: 0.262, torso: 0.499, hipZ: 0.11, shoulderZ: 0.19 };
const LUMBAR = 5;
const SPINE = 24;

/** `one`: only one side's limbs, 0 the right, 1 the left. */
export class Skeleton {
  constructor(cast, bone, disc, { one = null } = {}) {
    this.root = new THREE.Group();
    this.discGeo = new THREE.CylinderGeometry(1, 1, 1, 36, 1);
    const p = this.discGeo.attributes.position;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 0.51) p.setXYZ(i, p.getX(i) * 0.96, p.getY(i), p.getZ(i));
    const mesh = (name, side = 1) => {
      const m = new THREE.Mesh(cast[name], bone);
      m.matrixAutoUpdate = false;
      m.frustumCulled = false;
      m.userData.side = side;
      this.root.add(m);
      return m;
    };
    const both = (name) => [1, -1].map((s, i) => (one === null || one === i ? mesh(name, s) : null));
    this.limbs = Object.fromEntries(["femur", "shin", "kneecap", "foot", "blade", "collar", "humerus", "forearm"].map((n) => [n, both(n)]));
    this.pelvis = mesh("pelvis");
    this.cage = mesh("cage");
    this.vert = Array.from({ length: SPINE }, (_, i) => mesh(i < LUMBAR ? "lumbar" : "thoracic"));
    this.discs = Array.from({ length: SPINE }, () => {
      const m = new THREE.Mesh(this.discGeo, disc);
      m.matrixAutoUpdate = false;
      m.frustumCulled = false;
      this.root.add(m);
      return m;
    });
    this.m = { a: new THREE.Matrix4(), b: new THREE.Matrix4(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), s: new THREE.Vector3() };
  }
  /** Stands a bone between two joints: its own down is the way from `a` to `b`, its front stays towards `ahead`. */
  put(mesh, a, b, long, ahead, size = 1) {
    if (!mesh) return;
    const { x, y, z, s } = this.m;
    y.subVectors(a, b);
    const l = y.length();
    y.divideScalar(l);
    x.copy(ahead).addScaledVector(y, -ahead.dot(y)).normalize();
    z.crossVectors(x, y);
    s.set(size, l / long, size * mesh.userData.side);
    mesh.matrix.makeBasis(x, y, z).scale(s).setPosition(a);
  }
  pose(p, size = 1) {
    const { a, x } = this.m;
    const lean = (p.lean * Math.PI) / 180;
    const hip = V(p.hip);
    const chest = V(p.chest);
    const turn = (angle) => new THREE.Matrix4().makeRotationZ(-angle);
    const wide = (p.hips[0][2] - p.hips[1][2]) / 2 / 0.09;
    this.pelvis.matrix.copy(turn(lean)).scale(new THREE.Vector3(size, size, size * 0.99)).setPosition(hip);
    const up = chest.clone().sub(hip);
    const tall = up.length() / MAN.torso;
    // the back: an S from the pelvis to the skull
    const at = (t) => {
      const k = Math.sin(Math.PI * Math.min(1, t * 2.35)) * 0.021 - Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 0.36) / 0.62))) * 0.026 - 0.05 - 0.004 * t;
      return new THREE.Vector3(k * size, (0.106 + t * 0.482) * tall, 0).applyMatrix4(a.makeRotationZ(-lean)).add(hip);
    };
    let base = 0;
    const heights = Array.from({ length: SPINE }, (_, i) => (i < LUMBAR ? 0.0345 : i < 17 ? 0.0238 - (i - 5) * 0.0002 : 0.0172));
    const whole = heights.reduce((n, h) => n + h, 0);
    for (let i = 0; i < SPINE; i++) {
      const t0 = base / whole;
      base += heights[i];
      const t1 = base / whole;
      const [q0, q1] = [at(t0), at(t1)];
      const mid = q0.clone().lerp(q1, 0.5);
      const dir = q1.clone().sub(q0);
      const angle = -Math.atan2(dir.y, dir.x) + Math.PI / 2;
      const k = size * (i < LUMBAR ? 0.98 - i * 0.03 : i < 17 ? 1.03 - (i - 5) * 0.016 : 0.72);
      this.vert[i].matrix.copy(turn(angle)).scale(new THREE.Vector3(k, dir.length() / (i < LUMBAR ? 0.036 : 0.0245), k)).setPosition(mid);
      const r = i < LUMBAR ? [0.0178, 0.025] : [0.0148, 0.016];
      this.discs[i].matrix.copy(turn(angle)).scale(new THREE.Vector3(r[0] * k, dir.length() * 0.3, r[1] * k)).setPosition(q0);
    }
    this.cage.matrix.copy(turn(lean)).scale(new THREE.Vector3(size, tall, size)).setPosition(chest);
    const ahead = X.clone().applyMatrix4(turn(lean));
    [0, 1].forEach((i) => {
      const L = this.limbs;
      const [H, K, A, S, E, W] = [p.hips, p.knees, p.ankles, p.shoulders, p.elbows, p.wrists].map((j) => V(j[i]));
      const s = i ? -1 : 1;
      // the hip joint sits a little further in than the figure's own
      const socket = new THREE.Vector3(0, 0, s * 0.09 * size).add(hip);
      const front = (from, to) => {
        x.subVectors(to, from);
        return new THREE.Vector3(-x.y, x.x, 0).normalize();
      };
      this.put(L.femur[i], socket, K, MAN.thigh, front(socket, K), size);
      this.put(L.shin[i], K, A, MAN.shin, front(K, A), size);
      if (L.foot[i]) {
        const f = (p.feet[i] * Math.PI) / 180;
        L.foot[i].matrix.makeRotationZ(f).scale(new THREE.Vector3(size, size, size * s)).setPosition(A);
      }
      if (L.kneecap[i]) {
        // halfway round between the thigh and the shin
        const [f1, f2] = [front(socket, K), front(K, A)];
        const out = f1.clone().multiplyScalar(0.45).add(f2.clone().multiplyScalar(0.55)).normalize();
        const bent = Math.max(0, Math.acos(Math.min(1, f1.dot(f2))));
        const angle = Math.atan2(out.y, out.x);
        L.kneecap[i].matrix.makeRotationZ(angle).scale(new THREE.Vector3(size, size, size)).setPosition(K.clone().addScaledVector(out, (0.037 - 0.004 * Math.min(1, bent)) * size).add(new THREE.Vector3(-out.y, out.x, 0).multiplyScalar(0.012 * Math.max(0, 1 - bent))));
      }
      // the blade and the collarbone go up with a raised arm
      const raise = Math.max(0, (E.y - S.y) / MAN.upper);
      for (const n of ["blade", "collar"])
        if (L[n][i]) {
          const m = L[n][i].matrix.copy(turn(lean));
          if (raise) m.multiply(new THREE.Matrix4().makeRotationX(-s * raise * (n === "blade" ? 0.62 : 0.24)));
          m.scale(new THREE.Vector3(size, size, size * s * (n === "collar" ? wide / (0.11 / 0.09) : 1)));
          m.setPosition(S.x, S.y + raise * 0.026, S.z);
        }
      S.y += raise * 0.026;
      const inward = s * 0.004;
      S.z -= inward;
      this.put(L.humerus[i], S, E, MAN.upper, ahead, size);
      this.put(L.forearm[i], E, W, MAN.fore, new THREE.Vector3().crossVectors(E.clone().sub(S), W.clone().sub(E)).z > 0.0004 ? front(W, E).multiplyScalar(-1) : ahead, size);
    });
  }
  dispose() {
    this.discGeo.dispose();
  }
}
