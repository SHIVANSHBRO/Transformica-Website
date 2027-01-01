// The two people in the form scan: loads a figure (assets/lifter), and moves
// its bones to follow the joints that app/formScan.js works out for each lift.
//
// Every bone gets a matrix straight from the joints it runs between, so hands
// and feet land exactly where the lift puts them, whatever the person's build.
import * as THREE from "three";
import womanBottom from "../assets/lifter/woman-bottom-n.webp";
import eyes from "../assets/lifter/eyes.webp";
import { FILES, fetchShape } from "./people.js";

const PEOPLE = {
  woman: { ...FILES.woman, bottom: womanBottom },
  man: { ...FILES.man, bottom: FILES.man.top },
};
const KIT = {
  woman: { skin: "#E3CDBF", top: "#CDD4EA", bottom: "#20274B", hair: "#4E4040", shoes: "#D9DEEA" },
  man: { skin: "#D6BDAC", top: "#39436F", bottom: "#1A1F38", hair: "#54484A", shoes: "#EDEFF6" },
};

/* ─── loading ─────────────────────────────────────────────────────────── */
const unzig = (v) => (v & 1 ? -(v + 1) >> 1 : v >> 1); // 0, 1, 2, 3, 4 … back to 0, -1, 1, -2, 2 …

/**
 * Unpacks a person's shape. To keep the download small, points are stored in the
 * order the triangles use them, each as its step from where the triangle next to
 * it suggests it should be, and a corner as how long ago it was last used.
 */
async function readBin(who) {
  const res = new Response(await fetchShape(who));
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const len = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
  const { n, i: corners, far, mid, half, fine } = head;
  let at = 4 + len;
  const take = (count) => new Uint8Array(buf, (at += count) - count, count);
  const [ago, farLow, farHigh] = [take(corners), take(far), take(far)];

  const index = new Uint16Array(corners);
  const from = new Int32Array(n * 3).fill(-1); // the points each one is guessed from
  let seen = 0;
  for (let c = 0, f = 0; c < corners; c++) {
    const back = ago[c];
    if (back === 0) index[c] = seen++;
    else if (back < 255) index[c] = index[c - back];
    else index[c] = seen - (farLow[f] + farHigh[f++] * 256);
    if (c % 3 < 2) continue;
    for (let k = 0; k < 3; k++) {
      const v = index[c - 2 + k];
      if (from[v * 3 + 1] !== -1) continue;
      const a = index[c - 2 + ((k + 1) % 3)];
      const b = index[c - 2 + ((k + 2) % 3)];
      from[v * 3 + 1] = -2;
      if (a > v || b > v) {
        from[v * 3] = a < v ? a : b < v ? b : v - 1;
        continue;
      }
      from[v * 3] = a;
      from[v * 3 + 1] = b;
      // the point across from the side they share, in either of the two triangles before
      for (let u = c - 5; u >= 0 && u >= c - 8 && from[v * 3 + 2] < 0; u -= 3) {
        const p = index[u];
        const q = index[u + 1];
        const r = index[u + 2];
        if ((p === a || q === a || r === a) && (p === b || q === b || r === b)) from[v * 3 + 2] = p + q + r - a - b;
      }
    }
  }
  // one number per point: `step` turns what was stored into the step, `slope` guesses along the surface
  const column = (step, slope) => {
    const out = new Int32Array(n);
    for (let v = 0; v < n; v++) {
      const a = from[v * 3];
      const b = from[v * 3 + 1];
      const o = from[v * 3 + 2];
      const guess = a < 0 ? (v ? out[v - 1] : 0) : b < 0 ? out[a] : slope && o >= 0 ? out[a] + out[b] - out[o] : (out[a] + out[b]) >> 1;
      out[v] = slope ? guess + step[v] : ((guess + step[v]) << 24) >> 24;
    }
    return out;
  };
  const wide = () => {
    const [low, high] = [take(n), take(n)];
    const step = new Int32Array(n);
    for (let v = 0; v < n; v++) step[v] = unzig(low[v] + high[v] * 256);
    return column(step, true);
  };
  const spots = new Float32Array(n * 3);
  for (let k = 0; k < 3; k++) {
    const c = wide();
    const size = (fine[0] / 32767) * half[k];
    for (let v = 0; v < n; v++) spots[v * 3 + k] = mid[k] + c[v] * size;
  }
  const normals = new Int8Array(n * 4);
  for (let k = 0; k < 3; k++) {
    const c = column(take(n), false);
    for (let v = 0; v < n; v++) normals[v * 4 + k] = c[v];
  }
  const uv = new Uint16Array(n * 2);
  for (let k = 0; k < 2; k++) {
    const c = wide();
    for (let v = 0; v < n; v++) uv[v * 2 + k] = Math.min(65535, c[v] * fine[1]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 4, true));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2, true));
  // as floats: whole numbers would make the driver build every shader a second time
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(new Float32Array(take(n * 4)), 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(take(n * 4), 4, true));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  head.groups.forEach((g, k) => geo.addGroup(g.start, g.count, k));
  return { geo, head };
}

const loadImage = (url, color) =>
  new THREE.TextureLoader().loadAsync(url).then((t) => {
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

/** The light of the scan passing over whatever it's added to. */
export function addScan(mat, uScan) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uScan = uScan;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vScanY;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvScanY = (modelMatrix * vec4(transformed, 1.0)).y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vScanY;\nuniform float uScan;")
      .replace(
        "#include <tonemapping_fragment>",
        `float band = exp(-pow((vScanY - uScan) / 0.03, 2.0));
         float wake = smoothstep(uScan, uScan + 0.5, vScanY) * (1.0 - smoothstep(uScan + 0.5, uScan + 0.9, vScanY));
         float grid = smoothstep(0.82, 1.0, sin(vScanY * 160.0)) * wake;
         gl_FragColor.rgb += vec3(0.37, 0.9, 0.72) * (band * 1.0 + wake * 0.1 + grid * 0.22) * step(-0.5, uScan);
         #include <tonemapping_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => "tx-scan";
  return mat;
}

const shapes = {};
/** Only the shape and the hair picture, for scenes that light the figure their own way. */
export function loadShape(who) {
  return (shapes[who] ??= Promise.all([readBin(who), loadImage(PEOPLE[who].hair, true)])
    .then(([{ geo, head }, hair]) => ({ who, geo, head, hair }))
    .catch((e) => {
      delete shapes[who];
      throw e;
    }));
}

const kept = {};
/** Loads a person once; the page may show the same one more than once. */
export function loadPerson(who) {
  return (kept[who] ??= (async () => {
    const p = PEOPLE[who];
    const [{ geo, head }, skin, top, bottom, shoes, hair, brows, eye] = await Promise.all([
      readBin(who),
      loadImage(p.skin, true),
      loadImage(p.top),
      loadImage(p.bottom),
      loadImage(p.shoes, true),
      loadImage(p.hair, true),
      loadImage(p.brows, true),
      loadImage(eyes, true),
    ]);
    return { who, geo, head, tex: { skin, top, bottom, shoes, hair, brows, eye } };
  })().catch((e) => {
    delete kept[who];
    throw e;
  }));
}

function materials({ who, head, tex }, uScan) {
  const kit = KIT[who];
  const make = {
    skin: () => new THREE.MeshPhysicalMaterial({ map: tex.skin, color: kit.skin, roughness: 0.52, clearcoat: 0.22, clearcoatRoughness: 0.45, sheen: 0.2, sheenColor: new THREE.Color("#FFC4AC"), sheenRoughness: 0.6 }),
    // brought forward by a hair, so the waistband never shows through the shirt
    top: () => new THREE.MeshPhysicalMaterial({ polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -140, color: kit.top, normalMap: tex.top, normalScale: new THREE.Vector2(1.9, 1.9), roughness: 0.86, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color("#8FA8FF"), side: THREE.DoubleSide }),
    bottom: () => new THREE.MeshPhysicalMaterial({ color: kit.bottom, normalMap: tex.bottom, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.62, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color("#7C93E8") }),
    // set back a little in depth, so socks never show through the leggings
    shoes: () => new THREE.MeshStandardMaterial({ map: tex.shoes, color: kit.shoes, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 400 }),
    hair: () => new THREE.MeshPhysicalMaterial({ map: tex.hair, color: kit.hair, roughness: 0.5, alphaTest: 0.42, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color("#B9A79A") }),
    brows: () => new THREE.MeshStandardMaterial({ map: tex.brows, color: "#3A2A22", roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    eyes: () => new THREE.MeshPhysicalMaterial({ map: tex.eye, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
  };
  return head.groups.map((g) => addScan(make[g.mat](), uScan));
}

/* ─── bones ───────────────────────────────────────────────────────────── */
const V = (a) => new THREE.Vector3().fromArray(a);
const Z = new THREE.Vector3(0, 0, 1);
const t1 = new THREE.Vector3();
const t2 = new THREE.Vector3();
const t3 = new THREE.Vector3();
const mA = new THREE.Matrix4();
const mB = new THREE.Matrix4();

/** Columns: across, along `dir`, and `hinge` squared up to it. */
function basis(out, dir, hinge) {
  t1.copy(dir).normalize();
  t2.copy(hinge).addScaledVector(t1, -hinge.dot(t1)).normalize();
  t3.crossVectors(t1, t2);
  return out.makeBasis(t3, t1, t2);
}
/** out = move to `to` · turn `now` (from `rest`) · stretch along the bone · move from `from` */
function place(out, to, now, restInv, from, stretch = 1) {
  out.copy(now);
  if (stretch !== 1) out.multiply(mA.makeScale(1, stretch, 1));
  out.multiply(restInv);
  out.multiply(mA.makeTranslation(-from.x, -from.y, -from.z));
  return out.premultiply(mA.makeTranslation(to.x, to.y, to.z));
}
/** out = parent · turn by `angle` about `axis` through `pivot` */
function turn(out, parent, pivot, axis, angle) {
  out.makeTranslation(pivot.x, pivot.y, pivot.z).multiply(mA.makeRotationAxis(axis, angle)).multiply(mA.makeTranslation(-pivot.x, -pivot.y, -pivot.z));
  return out.premultiply(parent);
}
/** Angle from `a` to `b` around `axis`. */
function around(a, b, axis) {
  t1.copy(a).addScaledVector(axis, -a.dot(axis)).normalize();
  t2.copy(b).addScaledVector(axis, -b.dot(axis)).normalize();
  return Math.atan2(t3.crossVectors(t1, t2).dot(axis), t1.dot(t2));
}

// how each lift holds its hands: which way the palm faces and the fingers point
// (`fore` is the direction of the forearm, s is 1 for the right hand)
const FLAT = { a: 0.12, b: 0.1, thumb: 0 };
const GRIP = { a: 1.12, b: 1.5, thumb: 0.75 };
const HANDS = {
  squat: (s, fore, palm, fing) => {
    palm.set(-0.1, 0.35, -s);
    fing.copy(fore).multiplyScalar(0.7).add(t1.set(0.5, 0.6, 0));
    return { a: 0.5, b: 0.55, thumb: 0.2 };
  },
  pushup: (s, fore, palm, fing) => {
    palm.set(0, -1, 0);
    fing.set(1, 0, -s * 0.12);
    return FLAT;
  },
  hinge: (s, fore, palm, fing) => {
    palm.set(-1, 0, -s * 0.15);
    fing.copy(fore);
    return GRIP;
  },
  curl: (s, fore, palm, fing) => {
    palm.set(-fore.y, fore.x, 0);
    fing.copy(fore);
    return GRIP;
  },
  press: (s, fore, palm, fing) => {
    palm.set(1, 0, 0);
    fing.copy(fore);
    return GRIP;
  },
  // both hands round a barbell, pressing it
  bar: (s, fore, palm, fing) => {
    palm.set(1, 0, 0);
    fing.copy(fore);
    return { a: 1.25, b: 1.05, thumb: 0.95, slant: true };
  },
  // both arms loose
  easy: (s, fore, palm, fing) => {
    palm.set(0, -0.15, -s);
    fing.copy(fore);
    return { a: 0.32, b: 0.4, thumb: 0.2 };
  },
  // the backs of the hands on a wall behind
  wall: (s, fore, palm, fing) => {
    palm.set(1, 0, 0);
    fing.copy(fore);
    return FLAT;
  },
  // palms on the floor, lying down
  floor: (s, fore, palm, fing) => {
    palm.set(0, -1, 0);
    fing.copy(fore);
    return FLAT;
  },
  // standing easy: the right hand rests on the hip, the left hangs
  stand: (s, fore, palm, fing) => {
    palm.set(0, 0, -s);
    if (s > 0) fing.set(0.78, -0.5, -0.3);
    else fing.copy(fore);
    return { a: 0.34, b: 0.42, thumb: 0.2 };
  },
  // the pose says which way each palm faces
  free: (s, fore, palm, fing, p) => {
    const i = s > 0 ? 0 : 1;
    palm.fromArray(p.palms[i]);
    if (p.fingers) fing.set(p.fingers[0], p.fingers[1], p.fingers[2] * s);
    else fing.copy(fore).addScaledVector(palm, 0.12);
    const c = p.curl ?? 0; // 0: open, 1: closed round something
    return { a: 0.26 + c * 0.75, b: 0.34 + c * 0.95, thumb: 0.12 + c * 0.4 };
  },
  // a baby on the left shoulder: the right hand under it, the left on its back
  hold: (s, fore, palm, fing) => {
    if (s > 0) {
      palm.set(-0.2, 0.95, 0);
      fing.set(0.06, 0.04, -1);
    } else {
      palm.set(-1, 0.05, 0.12);
      fing.set(-0.04, 0.5, 0.86);
    }
    return { a: 0.3, b: 0.28, thumb: 0.1 };
  },
  // a bag held to the chest, a hand on either side of it
  hug: (s, fore, palm, fing) => {
    palm.set(-0.12, 0.2, -s);
    fing.copy(fore).multiplyScalar(0.55).add(t1.set(0.75, 0.05, -s * 0.12));
    return { a: 0.3, b: 0.34, thumb: 0.1 };
  },
  // the right hand round a handle, the left flat on a desk
  brace: (s, fore, palm, fing) => {
    if (s > 0) {
      palm.set(0, 0, -1);
      fing.copy(fore);
      return GRIP;
    }
    palm.set(0, -1, 0);
    fing.set(1, 0, 0.1);
    return FLAT;
  },
  // the right hand round a handle, the left over the back of a chair
  chairback: (s, fore, palm, fing) => {
    if (s > 0) {
      palm.set(0, 0, -1);
      fing.copy(fore);
      return GRIP;
    }
    palm.set(-0.12, -1, 0);
    fing.set(1, -0.12, 0.1);
    return { a: 0.62, b: 0.8, thumb: 0.35 };
  },
  // leaning on a chair with the left, the right hanging loose
  dangle: (s, ...rest) => HANDS[s > 0 ? "easy" : "chairback"](s, ...rest),
  // lying down: the right hand on the floor, the left on the lower belly
  belly: (s, fore, palm, fing) => {
    palm.set(0, -1, 0);
    if (s > 0) {
      fing.copy(fore);
      return FLAT;
    }
    fing.set(0.62, -0.06, 0.78);
    return { a: 0.2, b: 0.2, thumb: 0.1 };
  },
  lunge: (s, fore, palm, fing) => {
    palm.set(0, 0, -s);
    fing.copy(fore);
    return GRIP;
  },
};

export class Lifter {
  /** `mats`: materials to use instead of the person's own, one for each part. */
  constructor(person, mats) {
    this.uScan = { value: -1 };
    const { geo, head } = person;
    this.mats = mats ?? materials(person, this.uScan);
    this.mesh = new THREE.SkinnedMesh(geo, this.mats);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.bones = head.bones.map(() => {
      const b = new THREE.Bone();
      b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false;
      return b;
    });
    this.at = Object.fromEntries(head.bones.map((b, i) => [b, i]));
    this.mesh.bind(new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    this.M = Object.fromEntries(head.bones.map((b, i) => [b, this.bones[i].matrixWorld]));

    // the resting pose
    const J = Object.fromEntries(Object.entries(head.joints).map(([k, v]) => [k, Array.isArray(v) ? V(v) : v]));
    this.J = J;
    this.hip0 = J.thighR.clone().add(J.thighL).multiplyScalar(0.5);
    this.sh0 = J.armR.clone().add(J.armL).multiplyScalar(0.5);
    this.side = ["R", "L"].map((s, i) => {
      const r = i ? -1 : 1;
      const dir = (a, b) => J[b + s].clone().sub(J[a + s]).normalize();
      const inv = (d, h) => basis(new THREE.Matrix4(), d, h).transpose();
      const upper = dir("arm", "fore");
      const fore = dir("fore", "hand");
      const elbow = new THREE.Vector3().crossVectors(upper, fore).normalize();
      const toe = dir("foot", "toe").setY(0).normalize();
      const knee = new THREE.Vector3().crossVectors(toe, new THREE.Vector3(0, 1, 0)).normalize();
      const thigh = dir("thigh", "shin");
      const shin = dir("shin", "foot");
      const fing = dir("hand", "fing");
      const knuckles = J[`pinky${s}`].clone().sub(J[`index${s}`]).normalize();
      const palm = new THREE.Vector3().crossVectors(fing, knuckles).multiplyScalar(r).normalize();
      const curl = new THREE.Vector3().crossVectors(fing, palm).normalize();
      return {
        s, r, elbow, knee, fore, fing, palm,
        upperInv: inv(upper, elbow),
        foreInv: inv(fore, elbow),
        thighInv: inv(thigh, knee),
        shinInv: inv(shin, knee),
        handInv: inv(fing, palm),
        upperL: J[`arm${s}`].distanceTo(J[`fore${s}`]),
        foreL: J[`fore${s}`].distanceTo(J[`hand${s}`]),
        thighL: J[`thigh${s}`].distanceTo(J[`shin${s}`]),
        shinL: J[`shin${s}`].distanceTo(J[`foot${s}`]),
        knuckles,
        twist0: around(elbow, knuckles, fore),
        twistAt: J[`fore${s}`].distanceTo(J[`twist${s}`]) / J[`fore${s}`].distanceTo(J[`hand${s}`]),
        curl,
        slant: knuckles.clone().multiplyScalar(Math.sign(knuckles.dot(curl))), // fingers fold along the knuckles, which aren't square to them
        hold: J[`hand${s}`].clone().addScaledVector(fing, 0.082).addScaledVector(palm, 0.032),
        hinge: elbow.clone(),
      };
    });
    this.grips = [new THREE.Matrix4(), new THREE.Matrix4()]; // where a dumbbell sits in each hand
    this.points = Array.from({ length: 17 }, () => [0, 0, 0]);
  }

  /** Moves the body to a pose from formScan's `solve`. */
  pose(lift, p, breath = 0) {
    const { M, J } = this;
    const lean = new THREE.Matrix4().makeRotationZ((-p.lean * Math.PI) / 180);
    const id = new THREE.Matrix4();
    const hip = V(p.hip);
    const sh = V(p.shoulders[0]).add(V(p.shoulders[1])).multiplyScalar(0.5);
    place(M.hips, hip, lean, id, this.hip0);
    place(M.chest, sh, lean, id, this.sh0);
    // the waist follows both, half and half
    for (let i = 0; i < 16; i++) M.spine.elements[i] = (M.hips.elements[i] + M.chest.elements[i]) / 2;
    if (breath) M.chest.multiply(mA.makeTranslation(this.sh0.x, this.sh0.y, 0)).multiply(mB.makeScale(1 + breath, 1 + breath * 0.4, 1 + breath * 0.6)).multiply(mA.makeTranslation(-this.sh0.x, -this.sh0.y, 0));

    const neckAt = J.neck.clone().applyMatrix4(M.chest);
    // `face`: how far the head turns to the side and tilts, shared between neck and head
    const [side = 0, tilt = 0] = p.face ?? [];
    const look = (m, k) => (p.face ? m.premultiply(mA.makeRotationY(side * k)).premultiply(mA.makeRotationX(tilt * k)) : m);
    place(M.neck, neckAt, look(new THREE.Matrix4().makeRotationZ((-(p.lean * 0.45 + p.neck * 0.55) * Math.PI) / 180), 0.45), id, J.neck);
    const headAt = J.head.clone().applyMatrix4(M.neck);
    place(M.head, headAt, look(new THREE.Matrix4().makeRotationZ((-p.neck * Math.PI) / 180), 1), id, J.head);

    this.side.forEach((b, i) => {
      const { s, r } = b;
      // legs
      const [h, k, a] = [V(p.hips[i]), V(p.knees[i]), V(p.ankles[i])];
      place(M[`thigh${s}`], h, basis(mB, t1.copy(k).sub(h).clone(), b.knee), b.thighInv, J[`thigh${s}`], k.distanceTo(h) / b.thighL);
      place(M[`shin${s}`], k, basis(mB, t1.copy(a).sub(k).clone(), b.knee), b.shinInv, J[`shin${s}`], a.distanceTo(k) / b.shinL);
      const foot = (p.feet[i] * Math.PI) / 180;
      place(M[`foot${s}`], a, new THREE.Matrix4().makeRotationZ(foot), id, J[`foot${s}`]);
      turn(M[`toe${s}`], M[`foot${s}`], J[`toe${s}`], Z, -foot * 0.92);

      // arms: raised arms lift the shoulder with them
      const [e, w] = [V(p.elbows[i]), V(p.wrists[i])];
      const s0 = V(p.shoulders[i]);
      const raise = Math.max(0, (e.y - s0.y) / b.upperL);
      const up = t1.set(Math.sin((p.lean * Math.PI) / 180), Math.cos((p.lean * Math.PI) / 180), 0).clone();
      s0.addScaledVector(up, raise * 0.035);
      turn(M[`clav${s}`], M.chest, J[`clav${s}`], new THREE.Vector3(1, 0, 0), -r * raise * 0.3);
      const du = e.clone().sub(s0);
      const df = w.clone().sub(e);
      const fore = df.clone().normalize();
      const hinge = new THREE.Vector3().crossVectors(du, df);
      if (hinge.length() > 0.02 * b.upperL * b.foreL) b.hinge.copy(hinge.normalize());
      place(M[`arm${s}`], s0, basis(mB, du.clone(), b.hinge), b.upperInv, J[`arm${s}`], du.length() / b.upperL);
      place(M[`fore${s}`], e, basis(mB, df.clone(), b.hinge), b.foreInv, J[`fore${s}`], df.length() / b.foreL);

      // hands: turn the wrist, and let half of the turn run up the forearm
      const palm = new THREE.Vector3();
      const fing = new THREE.Vector3();
      const grip = HANDS[lift.id](r, fore, palm, fing, p);
      fing.normalize();
      const hand = place(M[`hand${s}`], w, basis(mB, fing.clone(), palm), b.handInv, J[`hand${s}`]);
      const knuckles = b.knuckles.clone().transformDirection(hand);
      let twist = around(b.hinge, knuckles, fore) - b.twist0;
      twist = Math.atan2(Math.sin(twist), Math.cos(twist));
      const mid = J[`fore${s}`].clone().lerp(J[`hand${s}`], b.twistAt);
      turn(M[`twist${s}`], M[`fore${s}`], mid, b.fore, twist * 0.62);
      const fold = grip.slant ? b.slant : b.curl;
      turn(M[`fing${s}`], hand, J[`fing${s}`], fold, grip.a);
      turn(M[`tip${s}`], M[`fing${s}`], J[`tip${s}`], fold, grip.b);
      turn(M[`thumb${s}`], hand, J[`thumb${s}`], b.fing, -r * grip.thumb);

      this.grips[i].makeBasis(
        t1.copy(palm).normalize().clone(),
        t2.copy(fing).clone(),
        knuckles,
      );
      this.grips[i].setPosition(b.hold.clone().applyMatrix4(hand));
    });
    this.mesh.skeleton.update();

    // the 17 points, on this person's own face and joints
    const q = this.points;
    const face = (n, at) => at.clone().applyMatrix4(M.head).toArray(q[n]);
    face(0, J.nose);
    face(1, J.eyeR);
    face(2, J.eyeL);
    face(3, J.earR);
    face(4, J.earL);
    [p.shoulders, p.elbows, p.wrists, p.hips, p.knees, p.ankles].forEach((pair, j) => pair.forEach((v, i) => (q[5 + j * 2 + i] = v)));
  }

  dispose() {
    this.mats.forEach((m) => m.dispose());
    this.mesh.skeleton.dispose();
  }
}
