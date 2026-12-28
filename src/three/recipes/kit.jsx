// More of the kitchen, for the recipes: pans, jars and glasses, dosas, breads,
// prawns, fish, tikka and gravies. Same scale as goals/food.jsx (1 is about 11 cm).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Bowl, Cup, Heap, PAINT, Part, crumb, fill, folded, gloss, herbGeo, lathe, lumpy, std, taper, tray, useKit, usePicture } from "../goals/food.jsx";
import { blotches, paintTexture, seeded, speckle } from "../ThaliScene.jsx";

/* ─── pictures ─────────────────────────────────────────────────────────── */
/** A gravy or a baked surface: a base colour, soft patches, then specks of [count, colour, smallest, largest, how far out, stretch, alpha]. */
const mix = (seed, base, tones, specks = [], after) => (g, s) => {
  const [r, c] = [seeded(seed), s / 2];
  fill(g, s, base);
  blotches(g, r, { count: 60, colors: tones, rMin: 16, rMax: 62, area: s * 0.7, cx: c, cy: c, alpha: 0.55 });
  for (const [count, color, rMin, rMax, area = 0.92, stretch = 1, alpha = 0.8] of specks) speckle(g, r, { count, color, rMin, rMax, area: c * area, cx: c, cy: c, stretch, alpha });
  after?.(g, s, r);
};
const line = (g, color, width, draw) => {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  draw();
  g.stroke();
};
const swirl = (color, width, turns = 2.4, far = 0.62) => (g, s) =>
  line(g, color, width, () => {
    for (let i = 0; i <= 160; i++) {
      const [a, d] = [(i / 160) * turns * Math.PI * 2, (0.1 + (i / 160) * (far - 0.1)) * (s / 2)];
      g[i ? "lineTo" : "moveTo"](s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d * 0.92);
    }
  });
const rings = (color, n, from, width) => (g, s, r) => {
  for (let i = 0; i < n; i++) line(g, color, width, () => g.ellipse(s / 2 + r() * 14 - 7, s / 2 + r() * 14 - 7, from + (i / n) * (s / 2 - from), from + (i / n) * (s / 2 - from) * (0.96 + r() * 0.06), r() * 6, 0, 5.4 + r()));
};
const HERBY = [34, "#3E8A32", 5, 9, 0.85, 1.6];
const OILY = [70, "#F4B45E", 3, 9, 0.95, 1, 0.5];
Object.assign(PAINT, {
  makhani: mix(41, "#D96A28", ["#EE8C44", "#BF501A", "#F2A060"], [[40, "#F9C08A", 2, 6, 0.95, 1, 0.5]], swirl("rgba(255, 244, 226, .92)", 15)),
  tikkaGravy: mix(42, "#C24A18", ["#E27436", "#97310F", "#EE8D4A"], [OILY, HERBY]),
  masala: mix(43, "#8E3413", ["#B4501F", "#6A220C", "#C9662C"], [OILY, [60, "#5A1C0A", 3, 8], HERBY]),
  tomato: mix(44, "#B92D16", ["#DB4F27", "#8E1C0C", "#E86A38"], [[36, "#F08A56", 6, 15, 0.92, 1.3, 0.55], [26, "#7A1608", 5, 12, 0.92, 1.4, 0.6], HERBY]),
  palakGravy: mix(45, "#4B6A24", ["#355018", "#6A8C36", "#7A9A42"], [[46, "#2C4714", 6, 15, 0.92, 1.8, 0.7], [30, "#D9B45A", 3, 7, 0.9, 1, 0.5]]),
  palak: mix(46, "#3F6B25", ["#5A8A34", "#2E521A", "#6B9A42"], [[70, "#28481A", 2, 6, 0.95, 1.4, 0.6]], swirl("rgba(255, 250, 236, .9)", 11, 1.6, 0.5)),
  coconutCurry: mix(47, "#E5AC3C", ["#F4CB6E", "#CC8A22", "#F7DA92"], [[60, "#D9701E", 3, 9, 0.95, 1, 0.55], [30, "#2A1710", 3, 4, 0.85]]),
  greenCurry: mix(48, "#C79A34", ["#E0BC5C", "#8F8A2C", "#A87A1E"], [[40, "#4B7A24", 8, 18, 0.92, 1.8, 0.75], [40, "#E8712E", 3, 8, 0.9, 1, 0.5]]),
  mustardGravy: mix(49, "#C9851F", ["#E2A53C", "#A35F10", "#D8952E"], [[90, "#F2C45A", 3, 10, 0.96, 1, 0.55], HERBY]),
  yellowDal: mix(50, "#E8B436", ["#F6D06A", "#CF9420", "#F2C452"], [[60, "#F9E09A", 3, 7, 0.95, 1.2, 0.5], [46, "#6B4318", 2, 4, 0.7, 2.2], [26, "#D8561E", 4, 11, 0.6, 1.4, 0.55]]),
  tadkaCurd: mix(51, "#FBF6E6", ["#FFFFFF", "#F1E6C6"], [[34, "#EFA52E", 8, 24, 0.85, 1.6, 0.6], [22, "#D8561E", 5, 14, 0.8, 1.4, 0.6], [70, "#2A1710", 3, 4.5, 0.8], [30, "#8A5E1C", 2, 4, 0.8, 2.2]]),
  curd: mix(52, "#FBFAF4", ["#FFFFFF", "#ECE8DA"], [[10, "#EDE8D8", 10, 24, 0.8, 2, 0.6]]),
  cucumberRaita: mix(53, "#F6F6EC", ["#FFFFFF", "#E4EAD2"], [[46, "#9CC07A", 6, 13, 0.9, 1.8, 0.75], [40, "#6B4A22", 2, 4, 0.85, 1.8]]),
  yogurtSauce: mix(54, "#F2DDB4", ["#FBEFD6", "#E2BC7C", "#EFC98E"], [[50, "#D9822E", 3, 9, 0.92, 1, 0.5], HERBY]),
  oats: mix(55, "#EBDCBC", ["#F8EDD6", "#D6BF92"], [[420, "#F9F0DC", 5, 9, 1, 1.5, 0.6], [240, "#C9AE7C", 3, 6, 1, 1.6, 0.4], [50, "#9A5A22", 2, 5, 0.6, 1, 0.5]]),
  pulao: mix(56, "#E3B95A", ["#F2D48C", "#C99430"], [[300, "#FFF0C2", 3, 5, 1, 2.4, 0.7]]),
  lentils: mix(57, "#D98A3A", ["#EBA85A", "#B86A20"], [[500, "#F2BC78", 5, 8, 1, 1.1, 0.7], [40, "#3E8A32", 4, 8, 0.8, 1.5]]),
  beet: mix(58, "#D2417A", ["#E8699A", "#A8285A"], [[60, "#8E1C48", 4, 9, 0.95, 1.8, 0.7]]),
  thecha: mix(59, "#5E8A2E", ["#7FAE44", "#456B1E"], [[90, "#D9C08A", 4, 9, 0.95, 1.2, 0.8], [60, "#2F5216", 4, 9, 0.95, 1.6, 0.8]]),
  ketchup: mix(60, "#B5200F", ["#D23A22", "#94160A"], []),
  smoothie: mix(61, "#EFDCA8", ["#FFF3CF", "#DDBF7C"], [[70, "#FFFFFF", 2, 6, 0.95, 1, 0.5], [40, "#9A5A22", 2, 4, 0.6, 1, 0.7]]),
  peanutShake: mix(62, "#DDB684", ["#F0D2A6", "#C4945A"], [[70, "#FFF6E6", 2, 6, 0.95, 1, 0.5], [40, "#8A4E1C", 2, 5, 0.6, 1, 0.7]]),
  coffee: mix(63, "#C59A6A", ["#E8CBA2", "#9A6A3C"], [[110, "#F6E6CC", 3, 10, 0.95, 1, 0.55]]),
  ragi: mix(64, "#A9785A", ["#C69A7A", "#865236"], [[70, "#E2C4A8", 2, 6, 0.95, 1, 0.5], [16, "#F4E4C4", 8, 14, 0.6, 1.8, 0.95]]),
  sattu: mix(65, "#D8BC82", ["#EAD6A8", "#BE9C5A"], [[40, "#6B4A22", 2, 4, 0.85, 1.8], [16, "#4F8E3A", 8, 14, 0.6, 1.7]]),
  /* breads and batters */
  paratha: mix(71, "#E6BC78", ["#F6DCA8", "#CF9646", "#DDA65A"], [[30, "#9A5418", 8, 24, 0.92, 1.4, 0.6], [16, "#6E3408", 5, 13, 0.9, 1.3, 0.6], [30, "#5E9A3E", 4, 7, 0.85, 1.5, 0.5]], swirl("rgba(150, 90, 30, .3)", 6, 5, 0.95)),
  dosa: mix(72, "#DE9E48", ["#F4CE8A", "#C07420", "#EDB866"], [[70, "#8E4A10", 2, 6, 1, 1.2, 0.5]], rings("rgba(148, 80, 20, .34)", 13, 20, 7)),
  greenDosa: mix(73, "#A9A046", ["#CBBE66", "#7F8430", "#D8B85A"], [[90, "#5E6A20", 2, 7, 1, 1.2, 0.6], [30, "#EBC3D3", 5, 9, 0.9, 1.8, 0.8]], rings("rgba(96, 88, 24, .32)", 12, 20, 8)),
  adai: mix(74, "#D58A38", ["#EBAE60", "#A85F1C"], [[120, "#8A4410", 3, 8, 1, 1.3, 0.6], [40, "#3E7A2A", 5, 10, 0.92, 2, 0.85], [30, "#B02A16", 4, 8, 0.9, 1.6, 0.8]], rings("rgba(120, 60, 14, .28)", 9, 24, 9)),
  methiChilla: mix(75, "#C9A53E", ["#E4C868", "#A07E22", "#D8B650"], [[150, "#3F6B25", 5, 12, 1, 1.8, 0.85], [30, "#8E5E18", 4, 12, 0.9, 1.2, 0.5]]),
  moongChilla: mix(76, "#E3BE58", ["#F4DA8E", "#C89A34", "#EBCB70"], [[50, "#A86E1C", 4, 13, 0.95, 1.2, 0.42], [50, "#EBD3C4", 5, 10, 0.92, 1.7, 0.8], [30, "#4C8E32", 4, 8, 0.9, 1.6]]),
  omelette: mix(77, "#F0C040", ["#FBDC78", "#D9982A", "#F6CE5C"], [[26, "#B9701C", 8, 22, 0.92, 1.3, 0.5], [54, "#3E8A32", 5, 11, 0.94, 1.6], [34, "#EBC3D3", 5, 10, 0.92, 1.7], [18, "#D6452C", 5, 9, 0.9, 1.4]]),
  whiteOmelette: mix(78, "#F8EFD2", ["#FFFDF2", "#EED9A0", "#F4E2AE"], [[24, "#D9A44A", 8, 20, 0.92, 1.3, 0.45], [40, "#3E6E28", 7, 15, 0.9, 1.8, 0.85], [18, "#D6452C", 6, 11, 0.9, 1.4, 0.85]]),
  eggToast: mix(79, "#E8AC40", ["#F9D070", "#C67E20"], [[40, "#8E4A10", 6, 18, 1.1, 1.3, 0.5], [50, "#3E8A32", 6, 11, 1.1, 1.6], [36, "#D6452C", 6, 11, 1.1, 1.4], [34, "#F2D3DE", 6, 11, 1.1, 1.7]]),
  besanToast: mix(80, "#DDA13A", ["#F2C468", "#B4741C"], [[50, "#8E4A10", 6, 18, 1.1, 1.3, 0.5], [90, "#2A1710", 3, 5, 1.1], [30, "#3E7A2A", 7, 13, 1.1, 2]]),
  dhokla: mix(81, "#F4CF3E", ["#FCE27A", "#DFAE22"], [[340, "#D9A41C", 2, 5, 1.4, 1, 0.6], [200, "#FFF0A8", 2, 4, 1.4, 1, 0.6]]),
  bun: (g, s) => {
    const l = g.createLinearGradient(0, 0, 0, s);
    [[0, "#A85E20"], [0.42, "#C67C32"], [0.62, "#E8C084"], [1, "#F6E2BC"]].forEach(([k, v]) => l.addColorStop(k, v));
    g.fillStyle = l;
    g.fillRect(0, 0, s, s);
    speckle(g, seeded(82), { count: 200, color: "#8E4A14", rMin: 1, rMax: 3, area: s, cx: s / 2, cy: 0, alpha: 0.35 });
  },
  /* meat and fish */
  grill: mix(83, "#D99A52", ["#EDBE80", "#B8702A", "#F2CC96"], [[130, "#6E3408", 2, 5, 1.3, 1, 0.55], [70, "#3E7A2A", 3, 6, 1.3, 1.7, 0.7], [36, "#B02A16", 3, 5, 1.3, 1.5, 0.7]], (g, s) => {
    for (let i = 0; i < 6; i++) line(g, "rgba(62, 26, 8, .78)", s * 0.034, () => { g.moveTo(s * (0.02 + i * 0.19), s * 1.02); g.lineTo(s * (0.16 + i * 0.19), -s * 0.02); });
  }),
  chickenCut: mix(84, "#FBEFDC", ["#FFFFFF", "#F0D9B6"], [[120, "#EBD2A8", 3, 9, 1, 3.4, 0.4]], (g, s) => line(g, "#C98A42", s * 0.05, () => g.arc(s / 2, s / 2, s * 0.485, 0, 7))),
  butterChicken: mix(85, "#E0A24C", ["#F4CA84", "#BD7422", "#EBB868"], [[70, "#8E4A10", 4, 14, 1.2, 1.3, 0.5], [90, "#3E8A32", 3, 7, 1.2, 1.7, 0.8], [60, "#FFF1CF", 5, 9, 1.2, 1.3, 0.8]]),
  creamyChicken: mix(86, "#E3AE66", ["#F6D7A2", "#C78334"], [[80, "#A3521A", 3, 9, 1.2, 1.2, 0.5], [40, "#3E8A32", 3, 7, 1.2, 1.7, 0.8]]),
  gravyChicken: mix(92, "#B9682F", ["#DB9252", "#8E4418", "#C97A3C"], [[90, "#6A2A0C", 3, 10, 1.3, 1.3, 0.5], [70, "#E8702E", 4, 12, 1.3, 1.2, 0.5], [30, "#3E8A32", 4, 7, 1.2, 1.6, 0.8]]),
  tandooriChar: mix(93, "#C8441A", ["#E86E30", "#9E2E0E", "#F08A42"], [[120, "#5E1C0A", 2, 6, 1.3, 1, 0.6], [40, "#FFC07A", 2, 4, 1.3, 1, 0.5]], (g, s) => {
    for (let i = 0; i < 5; i++) line(g, "rgba(44, 14, 6, .74)", s * 0.036, () => { g.moveTo(s * (0.06 + i * 0.22), s * 1.02); g.lineTo(s * (0.18 + i * 0.22), -s * 0.02); });
  }),
  crust: mix(87, "#DC9A34", ["#F2C468", "#B66C18", "#E8AE4C"], [[160, "#8A4410", 2, 6, 1.3, 1.2, 0.5], [60, "#5B3510", 2, 4, 1.3, 1.8, 0.7]]),
  whiteFish: mix(88, "#F4E6C8", ["#FFFFFF", "#DDBE84"], [[50, "#C9862E", 6, 18, 1.2, 1.3, 0.45], [40, "#3E8A32", 3, 6, 1.2, 1.6, 0.7]]),
  rohuSteak: mix(89, "#D9A048", ["#F0C47E", "#A8641C"], [[80, "#7A3E10", 3, 9, 1.2, 1.4, 0.5]]),
  kebab: mix(90, "#7E3524", ["#A24C34", "#56200F", "#8E2F2A"], [[120, "#3A1408", 3, 9, 1.2, 1.2, 0.6], [50, "#C9704A", 2, 5, 1.2, 1.2, 0.6]]),
  prawn: (g, s) => {
    const r = seeded(91);
    fill(g, s, "#E88850");
    for (let i = 0; i < 8; i++) {
      const l = g.createLinearGradient((i / 8) * s, 0, ((i + 1) / 8) * s, 0);
      [[0, "#C4430F"], [0.3, "#E8763A"], [0.72, "#F8B07E"], [1, "#D65A20"]].forEach(([k, v]) => l.addColorStop(k, v));
      g.fillStyle = l;
      g.fillRect((i / 8) * s, 0, s / 8 + 1, s);
    }
    speckle(g, r, { count: 260, color: "#7E2206", rMin: 1.5, rMax: 5, area: s * 0.72, cx: s / 2, cy: s / 2, alpha: 0.55 });
  },
  /* layers in the overnight oats jar, bottom to top */
  layers: (g, s) => {
    const r = seeded(92);
    [["#EADBB8", 0], ["#FBFAF4", 0.36], ["#E8D6AE", 0.52], ["#FBFAF4", 0.8]].forEach(([c, at]) => {
      g.fillStyle = c;
      g.fillRect(0, 0, s, s * (1 - at));
    });
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() > 0.72 ? "#3A3430" : r() > 0.5 ? "#FFF8E8" : "#C9AE7C";
      g.globalAlpha = 0.75;
      const y = r() * s;
      const milky = (y < s * 0.2 || (y > s * 0.48 && y < s * 0.64)) && r() > 0.12;
      if (!milky) g.fillRect(r() * s, y, 3 + r() * 5, 3 + r() * 3);
    }
    g.globalAlpha = 1;
  },
});

/* ─── pots, pans, plates ───────────────────────────────────────────────── */
export const TONE = { white: "#F6F5F2", blue: "#2F5F86", teal: "#2F7F78", copper: "#B8683A", steelblue: "#2B3B63", slate: "#2B3040", haldi: "#E9B949", coral: "#DC6A4E", sky: "#6FA3D8", pista: "#A9CFA2", plum: "#7A4468", cream: "#F0E3C8", rose: "#E9A9A0" };
const metal = (color, roughness = 0.28) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, clearcoat: 0.4, clearcoatRoughness: 0.25, side: THREE.DoubleSide });

const shade = (hex, by) => `#${new THREE.Color(hex).offsetHSL(0, 0, by).getHexString()}`;
/** A stoneware plate: speckled glaze, a raised rim and bare clay where the glaze stops. Food sits at 0.08. */
export function Platter({ tone = "white", r = 1.38 }) {
  const k = useKit();
  const color = TONE[tone];
  const geo = k.get("platter", () => lathe([[0, 0], [0.56, 0], [0.62, 0.03], [0.84, 0.075], [0.97, 0.185], [1, 0.235], [0.995, 0.262], [0.975, 0.262], [0.94, 0.215], [0.83, 0.115], [0.7, 0.07], [0.55, 0.06], [0, 0.058]], 128));
  const m = k.get(`platter-${tone}`, () => {
    const map = paintTexture(1024, (g, s) => {
      // along the picture: once round the plate; up it: from underneath, over the rim, to the middle
      const [r2, dark] = [seeded(17), tone === "slate" || tone === "steelblue"];
      const at = (i) => s * (1 - i / 12);
      const l = g.createLinearGradient(0, s, 0, 0);
      [[0, color], [0.42, color], [0.47, "#A9713F"], [0.6, "#8A5530"], [0.63, shade(color, dark ? 0.05 : -0.09)], [0.72, shade(color, dark ? 0.03 : -0.045)], [0.8, shade(color, dark ? -0.02 : -0.07)], [0.86, color], [1, shade(color, dark ? 0.02 : 0.03)]].forEach(([p, c]) => l.addColorStop(p, c));
      g.fillStyle = l;
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 1500; i++) {
        const up = 7.4 + r2() * 4.2;
        const wide = 2.6 / Math.max(0.14, up < 11 ? 1 - (up - 7) * 0.11 : 0.5);
        g.globalAlpha = 0.16 + r2() * 0.34;
        g.fillStyle = dark ? "#C9D2E8" : "#5B3A22";
        g.beginPath();
        g.ellipse(r2() * s, at(up), 0.5 + r2() * wide * 0.5, 0.8 + r2() * 2.4, 0, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    });
    return Object.assign(gloss("#FFFFFF", 0.3, { map, clearcoat: 0.8, clearcoatRoughness: 0.2 }), { map });
  });
  return <Part geometry={geo} material={m} scale={[r, 1, r]} />;
}
/** What's inside a round pot, sitting `y` up. */
export function Filling({ picture, r = 0.92, y = 0.5, dome = 0.04, rough = 0.38 }) {
  const k = useKit();
  const map = usePicture(picture);
  const geo = k.get("filling", () => {
    const g = new THREE.RingGeometry(0.0001, 1, 64, 12).rotateX(-Math.PI / 2);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, 1 - at.getX(i) ** 2 - at.getZ(i) ** 2);
    g.computeVertexNormals();
    return g;
  });
  return <mesh geometry={geo} material={k.get(`fill-${picture}-${rough}`, () => gloss("#FFFFFF", rough, { map, clearcoat: 0.35 }))} position={[0, y, 0]} scale={[r, dome, r]} receiveShadow />;
}
/** A serving bowl in one of the shared colours. */
export const Dished = ({ tone = "white", ...p }) => <Bowl color={TONE[tone]} name={`t-${tone}`} {...p} />;

/** A kadai with its two loops. What's inside sits at the same height as in a bowl. */
export function Kadai({ picture, metalName = "steel", dome, rough, children, ...p }) {
  const k = useKit();
  const geo = k.get("kadai", () => lathe([[0, 0], [0.3, 0.005], [0.56, 0.07], [0.8, 0.22], [0.96, 0.46], [1.02, 0.63], [1.07, 0.65], [1.07, 0.675], [1, 0.675], [0.93, 0.5], [0.76, 0.27], [0.54, 0.12], [0.3, 0.06], [0, 0.055]], 96));
  const loop = k.get("kadai-loop", () => new THREE.TorusGeometry(0.2, 0.036, 14, 36, Math.PI).rotateX(-Math.PI / 2 + 0.25));
  const m = k.get(`metal-${metalName}`, () => metal({ steel: "#C9CFDA", brass: "#D9A648", iron: "#4A4E5C" }[metalName], metalName === "iron" ? 0.5 : 0.26));
  return (
    <group {...p}>
      <Part geometry={geo} material={m} />
      <Part geometry={loop} material={m} position={[1.02, 0.6, 0]} rotation={[0, -Math.PI / 2, 0]} />
      <Part geometry={loop} material={m} position={[-1.02, 0.6, 0]} rotation={[0, Math.PI / 2, 0]} />
      <Filling picture={picture} dome={dome} rough={rough} r={0.94} />
      {children}
    </group>
  );
}
/** A frying pan; `flat` makes it a tawa. Food sits at 0.14. */
export function Pan({ picture, tone = "coral", turn = -0.7, dome = 0.03, rough, children, ...p }) {
  const k = useKit();
  const outside = k.get("pan", () => lathe([[0, 0], [0.86, 0], [0.95, 0.05], [1.03, 0.25], [1.06, 0.27], [1.045, 0.29], [1.01, 0.285]], 96));
  const inside = k.get("pan-in", () => lathe([[1.012, 0.285], [0.93, 0.08], [0.86, 0.05], [0, 0.05]], 96));
  const paint = k.get(`pan-${tone}`, () => gloss(TONE[tone], 0.3, { clearcoat: 1, clearcoatRoughness: 0.15, side: THREE.DoubleSide }));
  const dark = k.get("pan-dark", () => std("#33363F", 0.55, { metalness: 0.3, side: THREE.DoubleSide }));
  return (
    <group {...p}>
      <Part geometry={outside} material={paint} />
      <Part geometry={inside} material={dark} />
      <group rotation={[0, turn, 0]}>
        <Part geometry={k.get("pan-neck", () => new RoundedBoxGeometry(0.3, 0.05, 0.13, 3, 0.02))} material={k.get("metal-steel", () => metal("#C9CFDA"))} position={[1.14, 0.25, 0]} rotation={[0, 0, 0.16]} />
        <Part geometry={k.get("pan-grip", () => new THREE.CapsuleGeometry(0.075, 0.62, 8, 20).rotateZ(Math.PI / 2).scale(1, 0.62, 1.15))} material={k.get("pan-wood", () => std("#6B4028", 0.55))} position={[1.58, 0.33, 0]} rotation={[0, 0, 0.16]} />
      </group>
      {picture && <Filling picture={picture} y={0.13} r={0.93} dome={dome} rough={rough} />}
      {children}
    </group>
  );
}
export function SheetPan({ w = 1.75, d = 1.25 }) {
  const k = useKit();
  const geo = k.get("sheet", () => tray([[0, 0], [0.92, 0], [0.955, 0.03], [0.98, 0.14], [1.015, 0.165], [1.015, 0.185], [0.975, 0.18], [0.94, 0.05], [0.9, 0.03], [0, 0.03]], 1, 1, 0.24, 160));
  return <Part geometry={geo} material={k.get("sheet-m", () => metal("#9AA3B5", 0.36))} scale={[w, 1, d]} />;
}
export function Plank({ w = 1.7, d = 1.05 }) {
  const k = useKit();
  const map = usePicture("wood");
  const geo = k.get("plank", () => tray([[0, 0], [0.97, 0], [1, 0.03], [1, 0.09], [0.98, 0.115], [0, 0.115]], 1, 1, 0.3, 140));
  return <Part geometry={geo} material={k.get("plank-m", () => std("#FFE9CF", 0.6, { map }))} scale={[w, 1, d]} />;
}
const clear = () => new THREE.MeshPhysicalMaterial({ color: "#EAF4FF", roughness: 0.05, transparent: true, opacity: 0.24, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
/** A tall glass with a striped straw. */
export function Shake({ picture, color, straw = "#E4572E", children, ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  const shell = k.get("shake", () => lathe([[0, 0], [0.3, 0], [0.33, 0.04], [0.46, 1.5], [0.45, 1.52], [0.432, 1.5], [0.305, 0.1], [0, 0.09]], 64));
  const inside = k.get("shake-in", () => lathe([[0, 0.1], [0.296, 0.11], [0.415, 1.34], [0, 1.34]], 64));
  return (
    <group {...p}>
      <Part geometry={inside} material={k.get(`shake-${picture}`, () => std(color, 0.42))} />
      <mesh geometry={shell} material={k.get("clear2", clear)} renderOrder={3} />
      <Filling picture={picture} r={0.416} y={1.335} dome={0.07} />
      {straw && (
        <Part
          geometry={k.get("straw", () => new THREE.CylinderGeometry(0.036, 0.036, 1.25, 20))}
          material={k.get(`straw-${straw}`, () => {
            const stripes = paintTexture(128, (g, s) => {
              fill(g, s, "#FFFFFF");
              g.fillStyle = straw;
              for (let i = -2; i < 9; i++) {
                g.beginPath();
                g.moveTo(0, i * 32);
                g.lineTo(s, i * 32 + 32);
                g.lineTo(s, i * 32 + 48);
                g.lineTo(0, i * 32 + 16);
                g.fill();
              }
            });
            return Object.assign(std("#FFFFFF", 0.5, { map: stripes }), { map: stripes });
          })}
          position={[0.2, 1.5, -0.12]}
          rotation={[-0.14, 0, -0.2]}
        />
      )}
      {children}
    </group>
  );
}
/** A clay cup. */
export function Kulhad({ picture, children, ...p }) {
  const k = useKit();
  const geo = k.get("kulhad", () => lathe([[0, 0], [0.34, 0], [0.37, 0.03], [0.4, 0.3], [0.47, 0.42], [0.49, 0.5], [0.52, 0.86], [0.55, 0.93], [0.545, 0.96], [0.51, 0.95], [0.47, 0.86], [0.44, 0.5], [0, 0.1]], 72));
  return (
    <group {...p}>
      <Part geometry={geo} material={k.get("clay", () => std("#B4623A", 0.85))} />
      <Filling picture={picture} r={0.475} y={0.84} dome={0.03} />
      {children}
    </group>
  );
}
/** A clip-top jar with something in layers. */
export function Jar({ children, ...p }) {
  const k = useKit();
  const map = usePicture("layers");
  return (
    <group {...p}>
      <Part geometry={k.get("jar-in", () => lathe([[0, 0.05], [0.46, 0.06], [0.5, 0.14], [0.5, 0.92], [0, 0.92]], 64))} material={k.get("jar-m", () => std("#FFFFFF", 0.6, { map }))} />
      <mesh geometry={k.get("jar", () => lathe([[0, 0], [0.5, 0], [0.555, 0.06], [0.555, 0.98], [0.5, 1.08], [0.5, 1.18], [0.53, 1.2], [0.5, 1.22], [0.47, 1.18], [0.47, 1.06], [0.52, 0.96], [0.52, 0.1], [0.46, 0.05], [0, 0.045]], 72))} material={k.get("clear2", clear)} renderOrder={3} />
      <Filling picture="curd" r={0.5} y={0.92} dome={0.05} />
      <Part geometry={k.get("jar-ring", () => new THREE.TorusGeometry(0.525, 0.018, 10, 64).rotateX(Math.PI / 2))} material={k.get("metal-steel", () => metal("#C9CFDA"))} position={[0, 1.1, 0]} />
      {children}
    </group>
  );
}

/* ─── breads, dosas, omelettes ─────────────────────────────────────────── */
/** Anything round from a tawa. `fold` turns it over itself; `thick` is how puffed the fold is. */
export function Round({ picture, r = 0.74, fold = false, thick = 0.045, wave = 1, shine = 0.2, ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  const geo = k.get(`round-${fold}-${thick}-${r}-${wave}`, () => {
    const g = new THREE.RingGeometry(0.0001, r, 96, 24).rotateX(-Math.PI / 2);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i), at.getZ(i)];
      const [a, d] = [Math.atan2(z, x), Math.hypot(x, z) / r];
      const w = 1 + wave * (0.026 * Math.sin(a * 5) + 0.014 * Math.sin(a * 11 + 1));
      at.setXYZ(i, x * w, wave * (0.012 * Math.sin(x * 9) * Math.sin(z * 8) + 0.03 * d ** 6 * (0.5 + 0.5 * Math.sin(a * 7))), z * w);
    }
    g.computeVertexNormals();
    return fold ? folded(g, thick) : g;
  });
  return <Part geometry={geo} material={k.get(`round-${picture}`, () => gloss("#FFFFFF", 0.58, { map, side: THREE.DoubleSide, clearcoat: shine }))} {...p} />;
}
/** A dosa rolled into a long tube, crisp at the ends. */
export function RolledDosa({ picture = "dosa", long = 2.5, r = 0.27, ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  const geo = k.get(`rolled-${long}-${r}`, () => {
    const g = new THREE.PlaneGeometry(1, 1, 80, 90);
    const at = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < at.count; i++) {
      const [u, v] = [uv.getX(i), uv.getY(i)];
      const a = v * Math.PI * 2 * 1.75;
      const d = r * (0.62 + v * 0.42) * (1 + 0.02 * Math.sin(u * 22 + v * 9));
      const edge = 1 + 0.05 * Math.sin(v * 15) * Math.abs(u - 0.5) * 2;
      at.setXYZ(i, (u - 0.5) * long * edge, Math.cos(a) * d * 0.86, Math.sin(a) * d);
      uv.setXY(i, u, v * 1.5);
    }
    g.computeVertexNormals();
    return g;
  });
  return <Part geometry={geo} material={k.get(`rolled-${picture}`, () => gloss("#FFFFFF", 0.5, { map, side: THREE.DoubleSide, clearcoat: 0.25 }))} position={[0, 0.27, 0]} {...p} />;
}
const slab = (shape, depth, unit) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 24 });
  const at = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / unit + 0.5, at.getY(i) / unit + 0.5);
  return g.rotateX(-Math.PI / 2);
};
/** A quarter of a stuffed paratha, the filling showing at the cut. */
export function Quarter({ picture = "paratha", inside = "#FFF3D6", r = 0.86, ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  const geo = (depth) => () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.absarc(0, 0, r, 0, Math.PI / 2);
    s.lineTo(0, 0);
    return slab(s, depth, r * 2);
  };
  const skin = k.get(`quarter-${picture}`, () => std("#FFFFFF", 0.7, { map }));
  const edge = k.get("quarter-edge", () => std("#D9A25A", 0.8));
  const thin = k.get(`quarter-thin-${r}`, geo(0.008));
  return (
    <group {...p}>
      <Part geometry={thin} material={[skin, edge]} />
      <Part geometry={k.get(`quarter-mid-${r}`, () => lumpy(geo(0.03)(), 0.01, 16, 5))} material={k.get(`quarter-in-${inside}`, () => std(inside, 0.7))} position={[0.012, 0.045, -0.012]} scale={[0.96, 1, 0.96]} />
      <Part geometry={thin} material={[skin, edge]} position={[0, 0.115, 0]} />
    </group>
  );
}
/** A slice cut corner to corner. */
export function Triangle({ picture = "toast", ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  const geo = k.get("triangle", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.5, -0.5);
    s.lineTo(0.44, -0.5);
    s.quadraticCurveTo(0.5, -0.5, 0.46, -0.45);
    s.lineTo(-0.45, 0.46);
    s.quadraticCurveTo(-0.5, 0.5, -0.5, 0.44);
    s.lineTo(-0.5, -0.5);
    return slab(s, 0.075, 1.05);
  });
  return <Part geometry={geo} material={[k.get(`tri-${picture}`, () => std("#FFFFFF", 0.82, { map })), k.get("crust", () => std("#9C5E28", 0.8))]} {...p} />;
}
/** A whole slice with its own picture: French toasts. */
export function Slice({ picture, ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  const geo = k.get("slice-bread", () => {
    const s = new THREE.Shape();
    s.moveTo(-0.42, -0.44);
    s.lineTo(0.42, -0.44);
    s.quadraticCurveTo(0.47, -0.44, 0.47, -0.38);
    s.lineTo(0.46, 0.2);
    s.bezierCurveTo(0.58, 0.32, 0.5, 0.5, 0.3, 0.5);
    s.lineTo(-0.3, 0.5);
    s.bezierCurveTo(-0.5, 0.5, -0.58, 0.32, -0.46, 0.2);
    s.lineTo(-0.47, -0.38);
    s.quadraticCurveTo(-0.47, -0.44, -0.42, -0.44);
    return slab(s, 0.09, 1.1);
  });
  return <Part geometry={geo} material={[k.get(`slice-${picture}`, () => gloss("#FFFFFF", 0.6, { map, clearcoat: 0.2 })), k.get(`slice-${picture}-edge`, () => std("#C98A2E", 0.7))]} {...p} />;
}
export function Pav(p) {
  const k = useKit();
  const map = usePicture("bun");
  const geo = k.get("pav", () => {
    const g = lumpy(new RoundedBoxGeometry(0.86, 0.5, 0.86, 10, 0.2), 0.012, 5, 3);
    const at = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) + 0.5, 0.5 + at.getY(i) * 2);
    return g;
  });
  return <Part geometry={geo} material={k.get("pav-m", () => gloss("#FFFFFF", 0.55, { map, clearcoat: 0.25 }))} {...p} />;
}

/* ─── eggs, meat, fish ─────────────────────────────────────────────────── */
export function FriedEgg(p) {
  const k = useKit();
  const white = k.get("fried", () => {
    const g = new THREE.RingGeometry(0.0001, 1, 60, 14).rotateX(-Math.PI / 2);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i), at.getZ(i)];
      const [a, d] = [Math.atan2(z, x), Math.hypot(x, z)];
      const w = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7);
      at.setXYZ(i, x * w * 0.36, 0.06 * (1 - d ** 5) + 0.008 * Math.sin(a * 6) * d, z * w * 0.36);
    }
    g.computeVertexNormals();
    return g;
  });
  return (
    <group {...p}>
      <Part geometry={white} material={k.get("fried-m", () => gloss("#FFFDF6", 0.3, { side: THREE.DoubleSide }))} />
      <Part geometry={k.get("fried-yolk", () => new THREE.SphereGeometry(0.14, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1))} material={k.get("fried-yolk-m", () => gloss("#F6A81C", 0.22, { clearcoat: 1 }))} position={[0.01, 0.055, 0.01]} />
    </group>
  );
}
/** A piece of something, soft-cornered and painted: chicken, fish, paneer. */
export function Piece({ picture, w = 0.4, h = 0.28, d = 0.36, soft = 0.12, rough = 0.03, seed = 5, ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  return <Part geometry={k.get(`piece-${w}-${h}-${d}-${seed}`, () => lumpy(new RoundedBoxGeometry(w, h, d, 7, Math.min(soft, h / 2 - 0.005)), rough, 7, seed))} material={k.get(`piece-${picture}`, () => gloss("#FFFFFF", 0.44, { map, clearcoat: 0.45 }))} {...p} />;
}
/** Pieces set out in a rough circle, each turned its own way: [x, y, z, turn] each. */
export const Pieces = ({ at, tilt = 0.12, ...piece }) => at.map(([x, y, z, a], i) => <Piece key={i} {...piece} seed={5 + (i % 3)} position={[x, y, z]} rotation={[tilt * Math.sin(i * 2.1), a, tilt * Math.cos(i * 1.7)]} />);
const breastGeo = () => {
  const g = new THREE.SphereGeometry(1, 64, 44);
  const at = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    at.setXYZ(i, x * 0.74, y * (y > 0 ? 0.24 : 0.12), z * (0.42 - x * 0.13) + 0.06 * x * x);
    uv.setXY(i, x * 0.48 + 0.5, z * 0.48 + 0.5);
  }
  g.computeVertexNormals();
  return lumpy(g, 0.012, 8, 6);
};
/** A whole breast or fillet, with its picture laid over the top. */
export function Fillet({ picture = "grill", ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  return <Part geometry={k.get("fillet", breastGeo)} material={k.get(`fillet-${picture}`, () => gloss("#FFFFFF", 0.42, { map, clearcoat: 0.5 }))} {...p} />;
}
/** A breast cut into slices and fanned out. */
export function Fanned({ picture = "grill", n = 7, ...p }) {
  const k = useKit();
  const skin = usePicture(picture);
  const cut = usePicture("chickenCut", 256);
  const mats = [k.get(`fan-${picture}`, () => gloss("#FFFFFF", 0.45, { map: skin, clearcoat: 0.4 })), k.get("fan-cut", () => std("#FFFFFF", 0.6, { map: cut }))];
  const geo = k.get("fan", () => new THREE.CylinderGeometry(1, 1, 0.15, 44, 1).rotateZ(Math.PI / 2));
  return (
    <group {...p}>
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        const w = Math.sin(Math.PI * Math.min(0.97, t * 0.86 + 0.12)) ** 0.6;
        return <Part key={i} geometry={geo} material={[mats[0], mats[1], mats[1]]} position={[(t - 0.5) * n * 0.2, 0.17 * w, 0.05 * Math.sin(i)]} rotation={[0, 0.12, 0.62]} scale={[1, 0.2 * w + 0.02, 0.4 * w]} />;
      })}
    </group>
  );
}
export function Prawn({ picture = "prawn", ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  const body = k.get("prawn", () => {
    const pts = Array.from({ length: 12 }, (_, i) => {
      const a = -0.5 + (i / 11) * 4.1;
      const d = 0.3 - (i / 11) * 0.06;
      return [Math.cos(a) * d, 0.03 * Math.sin(i), Math.sin(a) * d];
    });
    return taper(pts, (t) => (0.025 + 0.105 * Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.36)) ** 0.8) * (1 + 0.07 * Math.abs(Math.sin(t * 24))) * (t < 0.03 ? 0.6 : 1), 90, 22);
  });
  const fan = k.get("prawn-tail", () => new THREE.SphereGeometry(1, 16, 10).scale(0.055, 0.016, 0.13));
  const m = k.get(`prawn-${picture}`, () => gloss("#FFFFFF", 0.32, { map, clearcoat: 0.8 }));
  const red = k.get("prawn-red", () => gloss("#D0481C", 0.35));
  const a = 3.6;
  return (
    <group {...p}>
      <Part geometry={body} material={m} />
      {[-0.5, 0, 0.5].map((s) => (
        <Part key={s} geometry={fan} material={red} position={[Math.cos(a) * 0.24 + Math.sin(a) * -0.09 + s * 0.06, 0, Math.sin(a) * 0.24 + Math.cos(a) * 0.09]} rotation={[0, -a + s * 0.8, 0]} />
      ))}
    </group>
  );
}
/** A drumstick, for chicken on the bone. */
export function Drum({ picture = "tandoori", ...p }) {
  const k = useKit();
  const map = usePicture(picture);
  const bone = k.get("bone", () => gloss("#F3E6CC", 0.45));
  return (
    <group {...p}>
      <Part geometry={k.get("drum2", () => lumpy(lathe([[0, -0.02], [0.07, 0], [0.085, 0.1], [0.11, 0.24], [0.18, 0.44], [0.245, 0.64], [0.25, 0.8], [0.19, 0.95], [0.08, 1.02], [0, 1.03]], 48), 0.022, 7, 3))} material={k.get(`drum-${picture}`, () => gloss("#FFFFFF", 0.42, { map, clearcoat: 0.6 }))} />
      <Part geometry={k.get("bone-bar", () => new THREE.CapsuleGeometry(0.045, 0.16, 6, 14))} material={bone} position={[0, -0.1, 0]} />
      {[-1, 1].map((s) => (
        <Part key={s} geometry={k.get("knob", () => new THREE.SphereGeometry(0.058, 18, 14))} material={bone} position={[s * 0.036, -0.22, 0]} />
      ))}
    </group>
  );
}
/** Chicken tikka or paneer on a stick lives in food.jsx; this is a flat kebab from a tawa. */
export function Kebab(p) {
  const k = useKit();
  const map = usePicture("kebab");
  return <Part geometry={k.get("kebab", () => lumpy(new THREE.SphereGeometry(1, 48, 32).scale(0.31, 0.11, 0.31), 0.018, 9, 4))} material={k.get("kebab-m", () => gloss("#FFFFFF", 0.55, { map, clearcoat: 0.3 }))} {...p} />;
}
export function Dhokla(p) {
  const k = useKit();
  const map = usePicture("dhokla");
  return <Part geometry={k.get("dhokla", () => lumpy(new RoundedBoxGeometry(0.44, 0.3, 0.44, 4, 0.035), 0.006, 14, 3))} material={k.get("dhokla-m", () => std("#FFFFFF", 0.85, { map }))} {...p} />;
}

/* ─── small things in heaps ────────────────────────────────────────────── */
const box = (x, y, z, soft = 0.25) => () => new RoundedBoxGeometry(x, y, z, 3, soft);
const curl = () => new THREE.TorusGeometry(0.8, 0.32, 10, 18, 3.6);
const cashewGeo = () => lumpy(new THREE.TorusGeometry(0.85, 0.42, 12, 20, 3.2), 0.05, 3, 2);
const petalGeo = () => {
  const g = new RoundedBoxGeometry(2, 0.32, 1.7, 5, 0.14);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + 0.28 * (1 - at.getX(i) ** 2));
  g.computeVertexNormals();
  return g;
};
const leafGeo = () => {
  const g = new THREE.SphereGeometry(1, 16, 10).scale(1.7, 0.16, 0.8);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + 0.22 * Math.sin(at.getX(i) * 2.2) + 0.2 * at.getZ(i) ** 2);
  g.computeVertexNormals();
  return g;
};
const seedGeo = () => new THREE.SphereGeometry(1, 14, 10).scale(1.5, 0.45, 0.85);
const grainGeo = () => new THREE.CapsuleGeometry(0.34, 1.5, 3, 8);
const shredGeo = () => {
  const g = new THREE.CapsuleGeometry(0.2, 3.4, 3, 8, 8);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + 0.5 * Math.sin(at.getY(i) * 0.9));
  g.computeVertexNormals();
  return g;
};
const lensGeo = () => new THREE.SphereGeometry(1, 14, 10).scale(1, 0.55, 1);
const ball = () => new THREE.SphereGeometry(1, 18, 14);
const shiny = (r = 0.3) => () => gloss("#FFFFFF", r);
const matte = (r = 0.65) => () => std("#FFFFFF", r);
// name: [shape, surface, sizes, colours, how flat]
const HEAPS = {
  paneer: [box(1.8, 1.45, 1.8), matte(0.5), [0.085, 0.1], ["#FFF6DF", "#FBEED0", "#FFFAEB"]],
  tofu: [box(1.8, 1.5, 1.8, 0.2), shiny(0.5), [0.12, 0.135], ["#E9B45A", "#DDA045", "#F2C676"]],
  thecha: [() => lumpy(new RoundedBoxGeometry(1.8, 1.6, 1.8, 6, 0.3), 0.09, 3.2, 4), matte(0.7), [0.14, 0.155], ["#7F9A38", "#6A8A2C", "#98AE4C"]],
  seared: [box(1.8, 1.45, 1.8), shiny(0.5), [0.09, 0.105], ["#F6DDA2", "#EFC87A", "#FFF0CC"]],
  peas: [ball, shiny(0.35), [0.05, 0.062], ["#5FA23A", "#74B84A", "#4C8C2E"]],
  edamame: [() => ball().scale(1.25, 0.86, 0.95), shiny(0.35), [0.075, 0.09], ["#8CC152", "#A3D168", "#76AC3E"]],
  corn: [ball, shiny(0.35), [0.05, 0.06], ["#F6CF4A", "#EDBB2E"]],
  kala: [() => ball().scale(1.06, 0.95, 0.95), matte(0.55), [0.066, 0.08], ["#5A3A22", "#6E4A2C", "#46290F"]],
  kabuli: [() => ball().scale(1.08, 0.96, 0.96), matte(0.6), [0.082, 0.098], ["#E6BE78", "#D9AC60", "#F0CE92"]],
  lentil: [lensGeo, matte(0.6), [0.042, 0.052], ["#E08A3A", "#EDA25A", "#CC7426"]],
  mince: [crumb, matte(0.6), [0.05, 0.085], ["#7E4422", "#965530", "#66341A", "#A8663C"]],
  darkMince: [crumb, matte(0.55), [0.05, 0.085], ["#5E2E18", "#74401F", "#4A2110", "#875030"]],
  soya: [crumb, matte(0.75), [0.045, 0.075], ["#B07A40", "#946230", "#C6935A", "#825024"]],
  crisp: [crumb, matte(0.7), [0.045, 0.075], ["#A8561E", "#C06C2A", "#8A4214", "#D08440"]],
  nuggets: [crumb, matte(0.8), [0.115, 0.15], ["#C79A5E", "#D9B27A", "#B08048", "#A87238"], 0.85],
  glazed: [crumb, shiny(0.22), [0.13, 0.165], ["#7A2A0E", "#93381A", "#651F08", "#A34820"], 0.86],
  popcorn: [crumb, shiny(0.26), [0.125, 0.17], ["#C8451A", "#DB6430", "#AF330E", "#E27A3C"], 0.9],
  paneerCrumb: [crumb, matte(0.6), [0.055, 0.09], ["#FFEFC6", "#FBDF9C", "#FFF6DE", "#F4CC78"]],
  tofuCrumb: [crumb, matte(0.6), [0.055, 0.095], ["#F6D886", "#FBE6A8", "#EDC562", "#FFF2CC"]],
  suji: [crumb, matte(0.75), [0.04, 0.068], ["#F7E8C0", "#F0D99E", "#FBF2D8", "#EACB82"]],
  egg: [crumb, matte(0.5), [0.055, 0.1], ["#F7D35B", "#FBE28A", "#F2BF3C", "#FFF0B8"]],
  masala: [crumb, shiny(0.4), [0.045, 0.08], ["#A8401A", "#C4582A", "#8A2E10", "#D9703A"]],
  greens: [leafGeo, matte(0.5), [0.07, 0.115], ["#2F5E20", "#3F7A2C", "#26501A", "#528C38"]],
  curry: [leafGeo, shiny(0.4), [0.05, 0.066], ["#2F6B2A", "#3E8234", "#245520"]],
  capsicum: [petalGeo, shiny(0.28), [0.1, 0.13], ["#4C9A32", "#5FAE40", "#3F8628"]],
  peppers: [petalGeo, shiny(0.28), [0.1, 0.13], ["#4C9A32", "#D8321E", "#F0A81E", "#5FAE40", "#E2452C"]],
  onion: [petalGeo, shiny(0.35), [0.085, 0.115], ["#E9B4CC", "#F2CBDC", "#D898B6"]],
  tomato: [box(1.7, 1.2, 1.6, 0.42), shiny(0.25), [0.075, 0.1], ["#D8321E", "#E44A30", "#C42614"]],
  cherry: [() => new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), shiny(0.2), [0.12, 0.14], ["#DB2F1C", "#EA4C30"]],
  cucumber: [box(1.7, 1.2, 1.6, 0.3), shiny(0.35), [0.07, 0.092], ["#CFE6A4", "#B9D98A", "#DDEFBE", "#6BA244"]],
  carrot: [box(1.6, 1.1, 1.5, 0.28), shiny(0.35), [0.05, 0.068], ["#EE7A22", "#F6943C", "#DB6614"]],
  gratedCarrot: [shredGeo, shiny(0.45), [0.05, 0.065], ["#EE7A22", "#F6943C", "#DB6614"]],
  cabbage: [shredGeo, shiny(0.45), [0.055, 0.075], ["#DCEBB4", "#C6DE92", "#EEF6D2", "#A9CC74"]],
  mushroom: [() => lathe([[0, -0.2], [0.3, -0.2], [0.34, 0.2], [0.95, 0.26], [1, 0.5], [0.7, 0.86], [0, 1]], 22), matte(0.6), [0.09, 0.12], ["#EBDCC4", "#DCC6A4", "#F4EADA"]],
  potato: [crumb, shiny(0.5), [0.17, 0.21], ["#E6B95A", "#D9A242", "#F2CE7C"], 0.62],
  cashew: [cashewGeo, matte(0.5), [0.062, 0.072], ["#F3DCB0", "#E9C98E", "#F9E8C8"]],
  peanut: [() => ball().scale(1.35, 0.92, 0.92), matte(0.6), [0.05, 0.06], ["#C9814A", "#B06A35", "#E0B27C"]],
  almond: [() => ball().scale(1.5, 0.5, 0.86), matte(0.7), [0.07, 0.082], ["#A4672F", "#8F5626", "#B5773C"]],
  pumpkin: [seedGeo, matte(0.5), [0.05, 0.06], ["#6E8F3C", "#8AAA52", "#5A7A2C"]],
  ruby: [herbGeo, shiny(0.16), [0.045, 0.055], ["#B3122E", "#D22645", "#8E0B22"]],
  sesame: [seedGeo, matte(0.5), [0.022, 0.028], ["#F9EED2", "#EEDDB4"]],
  rai: [ball, shiny(0.4), [0.017, 0.022], ["#241510", "#3A231A"]],
  jeera: [grainGeo, matte(0.6), [0.018, 0.024], ["#7A5222", "#5E3C16"]],
  coconut: [shredGeo, matte(0.7), [0.03, 0.04], ["#FFFFFF", "#F6F0E0"]],
  garlic: [box(1.8, 0.5, 1.2, 0.2), shiny(0.4), [0.04, 0.055], ["#F2D48E", "#E2B05A", "#FBE8BC"]],
  chilli: [curl, shiny(0.3), [0.035, 0.045], ["#3E9A2E", "#57B23C"]],
  redChilli: [curl, shiny(0.3), [0.035, 0.045], ["#C81E10", "#E03A22"]],
  springOnion: [() => new THREE.CylinderGeometry(0.8, 0.8, 0.8, 16, 1, true), () => gloss("#FFFFFF", 0.4, { side: THREE.DoubleSide }), [0.045, 0.058], ["#6BB04A", "#8FCB62", "#4C8E32", "#D6EDB0"]],
  oats: [() => new THREE.SphereGeometry(1, 12, 8).scale(1.3, 0.22, 0.9), matte(0.8), [0.06, 0.078], ["#EAD7AC", "#DCC28C", "#F4E8CC"]],
  rice: [grainGeo, matte(0.6), [0.028, 0.034], ["#FFFDF4", "#F6EED8", "#FFFFFF"]],
  yellowRice: [grainGeo, matte(0.55), [0.034, 0.041], ["#F6D478", "#EDBE4E", "#FBE6A6", "#FFF6DC"]],
  brownRice: [grainGeo, matte(0.6), [0.03, 0.036], ["#C49A64", "#AF8450", "#D8B484"]],
  ice: [box(1.7, 1.7, 1.7, 0.25), () => new THREE.MeshPhysicalMaterial({ color: "#F4FAFF", roughness: 0.08, transparent: true, opacity: 0.6, clearcoat: 1 }), [0.1, 0.12], ["#FFFFFF"]],
};
/** One kind of small thing, heaped: `<Bits of="peas" n={20} r={0.5} h={0.1} at={[x, y, z]} />`. */
export function Bits({ of, n = 40, r = 0.5, h = 0.12, at = [0, 0, 0], seed = 4, base = 0.02, big = 1, ...p }) {
  const [geo, mat, size, colors, flat = 1] = HEAPS[of];
  return <Heap name={`b-${of}`} geo={geo} mat={mat} count={n} r={r} h={h} size={size.map((v) => v * big)} colors={colors} flat={flat} seed={seed} base={base} position={at} {...p} />;
}
/** Honey, chutney or curd in a zigzag. */
export function Drizzle({ color = "#C9780E", w = 1, d = 0.6, turns = 5, thick = 0.022, seed = 2, ...p }) {
  const k = useKit();
  const geo = k.get(`drizzle-${w}-${d}-${turns}-${thick}-${seed}`, () => {
    const r = seeded(seed * 97 + 3);
    const pts = Array.from({ length: turns * 2 + 1 }, (_, i) => {
      const t = i / (turns * 2);
      const wide = Math.sin(Math.PI * (0.12 + t * 0.76));
      return [(t - 0.5) * w, 0.012 * Math.sin(i * 2), (i % 2 ? 1 : -1) * d * 0.5 * wide * (0.8 + r() * 0.3)];
    });
    return taper(pts, (t) => thick * (0.75 + 0.4 * Math.sin(t * 40)) * (t < 0.02 || t > 0.98 ? 0.4 : 1), 200, 10);
  });
  return <Part geometry={geo} material={k.get(`drizzle-${color}`, () => gloss(color, 0.18, { clearcoat: 1 }))} {...p} />;
}
export function DryChilli(p) {
  const k = useKit();
  return <Part geometry={k.get("dry-chilli", () => taper([[-0.24, 0, 0], [-0.1, 0.03, 0.05], [0.08, 0.02, 0.04], [0.26, 0.05, -0.04]], (t) => 0.045 * Math.sin(Math.PI * Math.min(1, t * 0.75 + 0.22)) ** 0.7, 40, 12))} material={k.get("dry-chilli-m", () => gloss("#8E1610", 0.35))} {...p} />;
}
export function GreenChilli(p) {
  const k = useKit();
  return (
    <group {...p}>
      <Part geometry={k.get("green-chilli", () => taper([[-0.34, 0, 0], [-0.12, 0.02, 0.05], [0.12, 0.01, 0.05], [0.36, 0.02, -0.05]], (t) => 0.05 * Math.sin(Math.PI * Math.min(1, t * 0.66 + 0.3)) ** 0.8, 46, 14))} material={k.get("green-chilli-m", () => gloss("#3E9A2E", 0.25))} />
      <Part geometry={k.get("chilli-stalk", () => new THREE.CylinderGeometry(0.012, 0.018, 0.16, 8).rotateZ(1.3))} material={k.get("stalk-m", () => std("#6E8F3C", 0.6))} position={[-0.4, 0.02, -0.01]} />
    </group>
  );
}
export function Stick({ long = 0.3, ...p }) {
  const k = useKit();
  return <Part geometry={k.get(`cinnamon-${long}`, () => new THREE.CylinderGeometry(0.035, 0.035, long, 14, 1, true).rotateZ(Math.PI / 2))} material={k.get("cinnamon", () => std("#7A4420", 0.8, { side: THREE.DoubleSide }))} {...p} />;
}
export function BayLeaf(p) {
  const k = useKit();
  return <Part geometry={k.get("bay", () => leafGeo().scale(0.16, 0.1, 0.13))} material={k.get("bay-m", () => std("#6E7F42", 0.6))} {...p} />;
}
export function BananaSlices({ at }) {
  const k = useKit();
  const cut = usePicture("bananaCut", 256);
  const mats = k.get("banana-slice", () => ({ side: std("#F4E3A6", 0.6), cap: std("#FFFFFF", 0.55, { map: cut }) }));
  return at.map(([x, y, z], i) => (
    <Part key={i} geometry={k.get("banana-disc", () => new THREE.CylinderGeometry(0.155, 0.155, 0.07, 32))} material={[mats.side, mats.cap, mats.cap]} position={[x, y, z]} rotation={[0.2 * Math.sin(i * 2), i, 0.22 * Math.cos(i)]} />
  ));
}
export function LemonRound(p) {
  const k = useKit();
  const map = usePicture("lemon", 256);
  const mats = k.get("lemon-round", () => ({ side: gloss("#F4CC2C", 0.45), cap: gloss("#FFFFFF", 0.3, { map }) }));
  return <Part geometry={k.get("lemon-disc", () => new THREE.CylinderGeometry(0.21, 0.21, 0.045, 36))} material={[mats.side, mats.cap, mats.cap]} {...p} />;
}
/** A small steel cup of chutney or curd. */
export const Dip = ({ of = "mint", scale = 0.6, ...p }) => <Cup picture={of} scale={scale} {...p} />;
/** A spoon of thick curd. */
export function Dollop(p) {
  const k = useKit();
  return <Part geometry={k.get("dollop", () => lumpy(lathe([[0, 0], [0.24, 0], [0.27, 0.04], [0.2, 0.1], [0.12, 0.13], [0.06, 0.18], [0, 0.2]], 48), 0.012, 9, 4))} material={k.get("dollop-m", () => gloss("#FFFDF6", 0.35))} {...p} />;
}
