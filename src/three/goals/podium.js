// The prizes of /challenge: a podium with three steps, and the tubs, bottles
// and shakers that stand on them. The labels say what's inside, never a brand.
import * as THREE from "three";
import { box, kit, painted, rod, turned } from "./kit.js";

const SORA = '"Sora Variable", "Sora", sans-serif';
const BODY = '"Manrope Variable", "Manrope", sans-serif';

/* ─── the tubs ─────────────────────────────────────────────────────────── */
const KINDS = {
  whey: { words: ["Whey", "protein"], ink: ["#3B6BFF", "#1D3FC4"], r: 0.135, h: 0.31, lid: "#12183A" },
  creatine: { words: ["Creatine"], ink: ["#FF7E57", "#D8452A"], r: 0.092, h: 0.15, lid: "#12183A" },
  vitamins: { words: ["Multi", "vitamins"], ink: ["#24B788", "#0C7E5C"], r: 0.062, h: 0.17, lid: "#F4F6FC", neck: 0.76 },
  omega: { words: ["Omega 3"], ink: ["#F6B93B", "#CF8410"], r: 0.062, h: 0.17, lid: "#F4F6FC", neck: 0.76 },
  pre: { words: ["Pre", "workout"], ink: ["#8B6CFF", "#5638C9"], r: 0.092, h: 0.18, lid: "#12183A" },
};

const labels = {};
function label(kind) {
  if (labels[kind]) return labels[kind];
  const { words, ink } = KINDS[kind];
  const t = painted(1024, 256, (g, w, h) => {
    const run = g.createLinearGradient(0, 0, 0, h);
    run.addColorStop(0, ink[0]);
    run.addColorStop(1, ink[1]);
    g.fillStyle = run;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255, 255, 255, .95)";
    g.fillRect(0, h - 46, w, 46);
    g.fillStyle = ink[1];
    g.fillRect(0, h - 56, w, 5);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const size = words.length > 1 ? 76 : 88;
    for (const x of [w * 0.25, w * 0.75]) {
      g.fillStyle = "#fff";
      g.font = `800 ${size}px ${SORA}`;
      g.letterSpacing = "-3px";
      words.forEach((l, i) => g.fillText(l, x, 100 + (i - (words.length - 1) / 2) * size * 0.98));
      g.letterSpacing = "0px";
      g.fillStyle = ink[1];
      g.font = `700 28px ${BODY}`;
      g.fillText("Food supplement", x, h - 22);
    }
  });
  t.anisotropy = 8;
  return t;
}

/** One tub or bottle, its front towards +z. */
function tub(kind) {
  const { r, h, neck = 0.95, lid } = KINDS[kind];
  const map = label(kind);
  const mats = {
    body: new THREE.MeshPhysicalMaterial({ color: "#F7F8FC", roughness: 0.3, clearcoat: 0.7 }),
    print: new THREE.MeshPhysicalMaterial({ map, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.24 }),
    lid: new THREE.MeshPhysicalMaterial({ color: lid, roughness: 0.42, clearcoat: 0.4 }),
  };
  const n = r * neck;
  const s = neck < 0.9 ? h * 0.2 : 0.014;
  const k = kit(mats);
  k.put("body", turned([[0, 0], [r - 0.014, 0], [r, 0.012], [r, h - s], [n + (r - n) * 0.7, h - s * 0.45], [n, h - 0.002], [n, h]], 56));
  k.put("print", new THREE.CylinderGeometry(r + 0.0012, r + 0.0012, (h - s) * 0.8, 56, 1, true).rotateY(-Math.PI / 2), [0, (h - s) * 0.5, 0]);
  const grip = new THREE.CylinderGeometry(n + 0.007, n + 0.007, 0.044, 168, 1);
  const p = grip.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const q = Math.hypot(p.getX(i), p.getZ(i));
    if (q < 0.004) continue;
    const w = 1 + Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 42) * 0.014;
    p.setX(i, p.getX(i) * w);
    p.setZ(i, p.getZ(i) * w);
  }
  grip.computeVertexNormals();
  k.put("lid", grip, [0, h + 0.022, 0]);
  k.put("lid", new THREE.TorusGeometry(n + 0.001, 0.006, 8, 56).rotateX(Math.PI / 2), [0, h + 0.042, 0]);
  const made = k.done();
  return { ...made, high: h + 0.048 };
}
/** A shaker with its spring ball showing through. */
function shaker() {
  const mats = {
    cup: new THREE.MeshPhysicalMaterial({ color: "#CFE0FF", roughness: 0.16, transparent: true, opacity: 0.46, clearcoat: 1, depthWrite: false }),
    lid: new THREE.MeshPhysicalMaterial({ color: "#E2452F", roughness: 0.38, clearcoat: 0.5 }),
    steel: new THREE.MeshStandardMaterial({ color: "#D7DCE8", metalness: 0.9, roughness: 0.22 }),
  };
  const k = kit(mats);
  k.put("steel", new THREE.TorusKnotGeometry(0.02, 0.0024, 120, 8, 5, 7), [0.008, 0.03, 0.004]);
  k.put("cup", turned([[0, 0.002], [0.036, 0.002], [0.039, 0.008], [0.046, 0.168]], 48));
  k.put("lid", rod(0.05, 0.049, 48), [0, 0.186, 0], [0, 0, 0], [1, 0.036, 1]);
  k.put("lid", rod(0.017, 0.019, 32), [0.02, 0.215, 0], [0, 0, 0], [1, 0.03, 1]);
  k.put("lid", box(0.05, 0.01, 0.022, 0.004), [0.004, 0.234, 0]);
  return { ...k.done(), high: 0.24 };
}

/** What stands on each step, [what, x, z, turn, on top of the one before]. */
const STACKS = {
  1: [["whey", -0.47, 0.1, 0.2], ["creatine", -0.47, 0.1, -0.12, true], ["whey", 0.47, 0.1, -0.2], ["pre", 0.47, 0.1, 0.14, true], ["omega", -0.3, 0.27, 0.26], ["vitamins", 0.3, 0.27, -0.26], ["shaker", 0.61, 0.28, -0.4]],
  2: [["whey", -0.19, 0, 0.16], ["creatine", -0.19, 0, -0.16, true], ["pre", 0.1, 0.02, -0.1], ["omega", 0.28, 0.12, -0.3], ["shaker", -0.02, 0.19, 0.3]],
  3: [["whey", -0.13, 0, 0.14], ["creatine", 0.14, 0.05, -0.18]],
};
export const HIGH = { 1: 0.52, 2: 0.36, 3: 0.24 };
export const WIDE = { 1: 1.5, 2: 1.0, 3: 0.84 };
const DEEP = 0.86;
const AT = { 1: 0, 2: -(WIDE[1] + WIDE[2]) / 2 - 0.012, 3: (WIDE[1] + WIDE[3]) / 2 + 0.012 };

/** The three steps. `steps[n]`: { root, stack, front } */
export function podium(prices) {
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const root = new THREE.Group();
  const steps = {};
  const edge = keep(new THREE.MeshPhysicalMaterial({ color: "#F4B63C", metalness: 0.8, roughness: 0.28 }));
  const top = keep(new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.4, clearcoat: 0.4 }));
  for (const n of [1, 2, 3]) {
    const g = new THREE.Group();
    const [w, h] = [WIDE[n], HIGH[n]];
    const face = keep(
      painted(1024, Math.round((1024 * h) / w), (c, W, H) => {
        const run = c.createLinearGradient(0, 0, 0, H);
        run.addColorStop(0, "#2F5DF5");
        run.addColorStop(1, "#1A36B4");
        c.fillStyle = run;
        c.fillRect(0, 0, W, H);
        c.fillStyle = "rgba(255, 255, 255, .06)";
        for (let x = -H; x < W; x += 74) {
          c.beginPath();
          c.moveTo(x, H);
          c.lineTo(x + H * 0.6, 0);
          c.lineTo(x + H * 0.6 + 30, 0);
          c.lineTo(x + 30, H);
          c.fill();
        }
        c.fillStyle = "#fff";
        c.textAlign = "center";
        c.textBaseline = "middle";
        const size = W * (n === 1 ? 0.145 : 0.17);
        c.font = `800 ${size}px ${SORA}`;
        c.letterSpacing = "-5px";
        c.fillText(prices[n], W / 2, H * (n === 3 ? 0.4 : 0.46));
        c.letterSpacing = "0px";
        c.font = `700 ${size * 0.36}px ${BODY}`;
        c.fillStyle = "#FFD778";
        c.fillText(["", "First prize", "Second prize", "Third prize"][n], W / 2, H * (n === 3 ? 0.77 : 0.74));
      }),
    );
    face.anisotropy = 8;
    const front = keep(new THREE.MeshPhysicalMaterial({ map: face, roughness: 0.42, clearcoat: 0.5, emissive: "#fff", emissiveMap: face, emissiveIntensity: 0.12 }));
    const side = keep(new THREE.MeshPhysicalMaterial({ color: "#1B38B6", roughness: 0.45, clearcoat: 0.4 }));
    const add = (geo, mat, at) => {
      const m = new THREE.Mesh(keep(geo), mat);
      m.position.set(...at);
      m.castShadow = m.receiveShadow = true;
      m.userData.step = n;
      g.add(m);
    };
    add(box(w, h - 0.03, DEEP, 0.014), side, [0, (h - 0.03) / 2, 0]);
    add(new THREE.PlaneGeometry(w - 0.03, h - 0.055), front, [0, (h - 0.03) / 2, DEEP / 2 + 0.002]);
    add(box(w + 0.02, 0.022, DEEP + 0.02, 0.008), edge, [0, h - 0.032, 0]);
    add(box(w, 0.024, DEEP, 0.01), top, [0, h - 0.012, 0]);
    const stack = new THREE.Group();
    stack.position.y = h;
    let under = 0;
    for (const [kind, x, z, turn, up] of STACKS[n]) {
      const t = kind === "shaker" ? shaker() : tub(kind);
      trash.push(t);
      t.root.position.set(x, up ? under : 0, z);
      t.root.rotation.y = turn;
      t.root.traverse((m) => (m.userData.step = n));
      under = t.high;
      stack.add(t.root);
    }
    g.add(stack);
    g.position.x = AT[n];
    root.add(g);
    steps[n] = { root: g, stack, front };
  }
  return { root, steps, dispose: () => trash.forEach((x) => x.dispose()) };
}

/** A medal on a ribbon, to hang round a neck. Faces +x; the origin is at the nape. */
export function medal() {
  const mats = {
    ribbon: new THREE.MeshStandardMaterial({ color: "#E2452F", roughness: 0.8, side: THREE.DoubleSide }),
    gold: new THREE.MeshPhysicalMaterial({ color: "#F2B32E", metalness: 0.9, roughness: 0.22, clearcoat: 0.5 }),
  };
  const k = kit(mats);
  k.put("gold", rod(0.036, 0.036, 48), [0, 0, 0], [0, 0, Math.PI / 2], [1, 0.007, 1]);
  k.put("gold", new THREE.TorusGeometry(0.034, 0.0042, 10, 48).rotateY(Math.PI / 2), [0.004, 0, 0]);
  k.put("gold", new THREE.CylinderGeometry(0.017, 0.017, 0.004, 5).rotateZ(Math.PI / 2), [0.0055, 0, 0]);
  return { ...k.done(), ribbon: mats.ribbon };
}
