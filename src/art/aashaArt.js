// Aasha, Transformica's AI coach: one drawing, used everywhere.
//
// `aashaSvg()` returns the inner markup of an <svg> and its viewBox, so the
// same art can be shown as a React component (components/AashaCharacter.jsx)
// and painted onto a canvas for the 3D hero (three/HeroScene.jsx).
//
// Written by design/aasha/make-site.mjs in the app repo (look: ponytail).
// Change the drawing there, not here.

const INK = "#2B1822";
const LINE = "#8A4B33";
const MINT = "#2BE0A6";
const GOLD = "#F2C14E";

const SKIN = { hi: "#FFDDBD", base: "#F3BD92", mid: "#E5A273", sh: "#C97F55" };

export const FRAMES = {
  bust: { viewBox: "6 30 308 310", disc: { cx: 160, cy: 188, r: 146 } },
  portrait: { viewBox: "63 46 200 200", disc: { cx: 163, cy: 146, r: 100 } },
};

/** Where her raised arm bends; the page and the 3D hero turn the forearm here. */
export const ELBOW = [70, 282];

const FACE = "M91 148 C90 107 121 85 163 85 C205 85 236 107 235 148 C235 188 206 213 163 214 C120 213 91 188 91 148 Z";
const TIED = "M81 158 C74 102 110 58 163 57 C216 58 252 102 245 158 C244 172 238 182 230 186 C216 196 110 196 96 186 C88 182 82 172 81 158 Z";
const SKULL = "M81 160 C74 102 110 58 163 57 C216 58 252 102 245 160 C245 178 238 190 228 196 L98 196 C88 190 81 178 81 160 Z";

export const LOOKS = {
  ponytail: {
    hair: { a: "#5B3445", b: "#2C1825", hi: "#A8697F" }, bg: ["#B9CFFF", "#4A74FA", "#1FCB97"], glow: "#8FF3CF",
    top: { a: "#34479C", b: "#1B2454", trim: MINT }, tie: MINT, eyes: "open", iris: ["#B5713C", "#5A2E1B"],
  },
};

const ellipse = (cx, cy, rx, ry, fill, more = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const stroke = (d, colour, w, more = "") => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

/** A rounded limb from (x1,y1, radius r1) to (x2,y2, radius r2). */
function limb(x1, y1, r1, x2, y2, r2) {
  const len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  const p = (x, y, r, s) => `${(x + nx * r * s).toFixed(1)} ${(y + ny * r * s).toFixed(1)}`;
  return `M${p(x1, y1, r1, 1)} L${p(x2, y2, r2, 1)} A${r2} ${r2} 0 0 0 ${p(x2, y2, r2, -1)} L${p(x1, y1, r1, -1)} A${r1} ${r1} 0 0 0 ${p(x1, y1, r1, 1)} Z`;
}

function defs(u, L, d) {
  const lin = (id, stops, x2 = 0.3, y2 = 1) => `<linearGradient id="${u}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
  const rad = (id, cx, cy, r, stops) => `<radialGradient id="${u}${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
  return `<defs>
    ${lin("bg", [[0, L.bg[0]], [0.5, L.bg[1]], [1, L.bg[2]]], 0.8)}
    ${rad("gloss", 0.32, 0.18, 0.62, [[0, "#FFFFFF", 0.5], [1, "#FFFFFF", 0]])}
    ${rad("floor", 0.5, 1, 0.55, [[0, "#0B1636", 0.26], [1, "#0B1636", 0]])}
    ${rad("face", 0.42, 0.36, 0.72, [[0, SKIN.hi], [0.6, SKIN.base], [1, SKIN.mid]])}
    ${lin("skin", [[0, SKIN.hi], [0.55, SKIN.base], [1, SKIN.mid]], 0.8, 0.8)}
    ${lin("neck", [[0, SKIN.sh], [1, SKIN.base]], 0)}
    ${lin("hair", [[0, L.hair.a], [1, L.hair.b]], 0.5)}
    ${lin("top", [[0, L.top.a], [1, L.top.b]], 0.5)}
    ${lin("iris", [[0, L.iris[1]], [0.45, L.iris[1]], [1, L.iris[0]]], 0)}
    ${rad("cheek", 0.5, 0.5, 0.5, [[0, "#FF6B7F", 0.62], [0.55, "#FF7A88", 0.34], [1, "#FF7A88", 0]])}
    ${rad("body", 0.38, 0.28, 0.85, [[0, "#B9FFE6"], [0.45, "#4FE6B6"], [1, "#16A98C"]])}
    <clipPath id="${u}disc"><circle cx="${d.cx}" cy="${d.cy}" r="${d.r}"/></clipPath>
    <clipPath id="${u}armclip"><circle cx="${d.cx}" cy="${d.cy}" r="${d.r}"/><rect x="0" y="40" width="130" height="190"/></clipPath>
    <clipPath id="${u}faceclip"><path d="${FACE}"/></clipPath>
    <clipPath id="${u}skull"><path d="${SKULL}"/></clipPath>
  </defs>`;
}

function backdrop(u, { cx, cy, r }) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}bg)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}gloss)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}floor)"/>
  <circle cx="${cx}" cy="${cy}" r="${r - 0.9}" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.6"/>`;
}

// ── eyes, mouth ─────────────────────────────────────────────────────────────
function openEye(u, cx, cy, out) {
  // out: -1 when her outer corner is on the left, 1 when it is on the right
  const x = (v) => (cx + v * out).toFixed(1);
  return `${ellipse(cx, cy, 16.4, 19.6, "#FFFFFF")}
    ${ellipse(cx - out * 1.2, cy + 0.8, 13.8, 17.4, `url(#${u}iris)`)}
    ${ellipse(cx - out * 1.2, cy - 0.6, 7, 9.6, "#170B10")}
    ${stroke(`M${cx - 8} ${cy + 11.4} C${cx - 4} ${cy + 16} ${cx + 3} ${cy + 16} ${cx + 7} ${cy + 11.4}`, "#FFD9A6", 3, 'opacity="0.5"')}
    <circle cx="${cx - 5}" cy="${cy - 7.2}" r="5.6" fill="#FFFFFF"/><circle cx="${cx + 5.4}" cy="${cy + 6}" r="2.7" fill="#FFFFFF" opacity="0.92"/><circle cx="${cx + 5.6}" cy="${cy - 8.4}" r="1.5" fill="#FFFFFF" opacity="0.8"/>
    ${stroke(`M${x(-15.6)} ${cy - 8.6} C${x(-10)} ${cy - 22.4} ${x(9.4)} ${cy - 25} ${x(17.4)} ${cy - 8.6}`, INK, 5)}
    ${stroke(`M${x(16.6)} ${cy - 10} L${x(23.6)} ${cy - 15.4} M${x(18)} ${cy - 4.4} L${x(24.8)} ${cy - 7}`, INK, 3.4)}`;
}
const happyEye = (cx, cy, out) => stroke(`M${cx - 14.5} ${cy + 6} C${cx - 9.5} ${cy - 11} ${cx + 9.5} ${cy - 11} ${cx + 14.5} ${cy + 6}`, INK, 5.4) + stroke(`M${cx + out * 14} ${cy + 3.4} L${cx + out * 20.6} ${cy - 0.4}`, INK, 3.4);

const EYE = { l: 129.5, r: 196.5, y: 158 };
function eyes(u, L, mood, blink) {
  const kind = mood === "happy" ? "happy" : L.eyes;
  const left = kind === "happy" ? happyEye(EYE.l, EYE.y, -1) : openEye(u, EYE.l, EYE.y, -1);
  const right = kind === "open" ? openEye(u, EYE.r, EYE.y, 1) : happyEye(EYE.r, EYE.y, 1);
  if (blink) return stroke(`M${EYE.l - 14} ${EYE.y + 3} C${EYE.l - 8} ${EYE.y + 11} ${EYE.l + 8} ${EYE.y + 11} ${EYE.l + 14} ${EYE.y + 3} M${EYE.r - 14} ${EYE.y + 3} C${EYE.r - 8} ${EYE.y + 11} ${EYE.r + 8} ${EYE.y + 11} ${EYE.r + 14} ${EYE.y + 3}`, INK, 4.8);
  return left + right;
}

function mouth(u) {
  const S = "M150.5 187 C156 190 170 190 175.5 187 C175 199 169.4 204 163 204 C156.6 204 151 199 150.5 187 Z";
  const T = "M153.6 187.4 C158 185.4 168 185.4 172.4 187.4 C174.6 198 169.6 206.6 163 206.6 C156.4 206.6 151.4 198 153.6 187.4 Z";
  const inside = (id, d, tongue) => `<clipPath id="${u}${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#7C2138"/><g clip-path="url(#${u}${id})">${ellipse(163, tongue, 8.6, 5.6, "#FF8492")}<path d="M150 185.6 H176 V190.6 C170 193 156 193 150 190.6 Z" fill="#FFFFFF"/></g>${stroke(d, "#6A1B30", 3)}`;
  return `<g class="tx-aasha__smile">${inside("m1", S, 203)}</g><g class="tx-aasha__open" opacity="0">${inside("m2", T, 204.6)}</g>`;
}

function features(u, L, mood, blink) {
  return `<g class="tx-aasha__cheeks">${ellipse(114, 185, 18, 12.5, `url(#${u}cheek)`)}${ellipse(212, 185, 18, 12.5, `url(#${u}cheek)`)}
      ${stroke("M110 183 l-3.2 4.8 M117 184 l-3.2 4.8 M209 184 l3.2 4.8 M216 183 l3.2 4.8", "#F2566E", 2, 'opacity="0.5"')}</g>
    ${L.freckles ? [[116, 175], [122, 179], [110, 177], [204, 179], [210, 175], [216, 177]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${SKIN.sh}" opacity="0.75"/>`).join("") : ""}
    ${L.mascot ? "" : stroke("M117 128.5 C122 124.6 131 123.8 137.6 126.4 M188.4 126.4 C195 123.8 204 124.6 209 128.5", L.hair.b, 4, 'opacity="0.85"')}
    <g class="tx-aasha__eyes">${eyes(u, L, mood, blink)}</g>
    ${L.mascot ? "" : stroke("M159.6 176.4 C161.4 178.6 164.6 178.6 166.4 176.4", SKIN.sh, 2.6)}
    ${mouth(u)}`;
}

// ── hair ────────────────────────────────────────────────────────────────────
const sheen = (L, d, w = 7) => stroke(d, L.hair.hi, w, 'opacity="0.6"');
const strands = (u) => `<path d="M96 128 C84 146 80 172 88 194 C90 200 97 201 99 196 C93 186 92 168 97 154 C99 146 102 140 106 134 Z" fill="url(#${u}hair)"/><path d="M230 128 C242 146 246 172 238 194 C236 200 229 201 227 196 C233 186 234 168 229 154 C227 146 224 140 220 134 Z" fill="url(#${u}hair)"/>`;
const tie = (L, x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-10" y="-6.4" width="20" height="12.8" rx="6.4" fill="${L.tie}"/><rect x="-6" y="-4" width="11" height="3" rx="1.5" fill="#FFFFFF" opacity="0.7"/></g>`;

const HAIR = {
  ponytail: {
    back: (u, L) => `<g class="tx-aasha__pony"><path d="M205 78 C226 44 272 42 290 76 C305 106 298 146 276 172 C270 180 259 182 263 170 C267 156 266 146 260 134 C250 114 230 104 212 98 Z" fill="url(#${u}hair)"/>
        ${sheen(L, "M232 68 C250 60 268 68 276 88", 7)}${stroke("M240 92 C260 104 276 124 275 152", L.hair.b, 4, 'opacity="0.55"')}</g><path d="${TIED}" fill="url(#${u}hair)"/>${tie(L, 214, 80, 48)}`,
    front: (u, L) => `${strands(u)}<path d="M84 160 C76 104 110 57 163 56 C216 57 250 104 242 160 C239 146 233 136 224 128 C206 130 188 122 176 106 C168 120 142 134 112 131 C100 136 91 146 84 160 Z" fill="url(#${u}hair)"/>
        ${stroke("M176 106 C172 96 172 88 176 78", L.hair.b, 3, 'opacity="0.5"')}${sheen(L, "M106 106 C116 90 132 80 150 76", 8)}${sheen(L, "M200 82 C212 88 222 98 228 110", 5)}`,
    hoops: true,
  },
};

function head(u, key, L, mood, blink) {
  const H = HAIR[key];
  const hoop = (x) => H.hoops ? `<circle cx="${x}" cy="192" r="6" fill="none" stroke="${GOLD}" stroke-width="2.8"/>` : H.jhumka ? `<circle cx="${x}" cy="187" r="3.4" fill="${GOLD}" stroke="#A8620F" stroke-width="1.4"/><path stroke="#A8620F" stroke-width="1.4" stroke-linejoin="round" d="M${x - 6.4} 198 C${x - 6} 190.6 ${x + 6} 190.6 ${x + 6.4} 198 Z" fill="${GOLD}"/>${[-4, 0, 4].map((d) => `<circle cx="${x + d}" cy="200.4" r="1.6" fill="#FFF1C9" stroke="#A8620F" stroke-width="0.8"/>`).join("")}` : "";
  return `<g class="tx-aasha__head" transform="rotate(-4 163 214)">
    ${H.back(u, L)}
    ${ellipse(91, 170, 10, 13, SKIN.mid)}${ellipse(235, 170, 10, 13, SKIN.mid)}${ellipse(92, 170, 5, 7.6, SKIN.sh, 'opacity="0.5"')}${ellipse(234, 170, 5, 7.6, SKIN.sh, 'opacity="0.5"')}
    <path d="${FACE}" fill="url(#${u}face)"/>
    <g clip-path="url(#${u}faceclip)"><path d="M84 160 C80 104 112 80 163 80 C214 80 246 104 242 160 C236 142 226 134 214 132 C190 128 136 128 112 132 C100 134 90 142 84 160 Z" fill="${SKIN.sh}" opacity="0.28"/>${stroke("M233 128 C240 160 228 196 196 210", L.glow, 5, 'opacity="0.5"')}</g>
    ${stroke(FACE, LINE, 1.6, 'opacity="0.35"')}
    ${features(u, L, mood, blink)}
    ${L.bindi ? `<circle cx="163" cy="136" r="3.6" fill="${L.bindi}"/>` : ""}
    ${H.front(u, L)}
    ${L.glasses ? `<circle cx="${EYE.l}" cy="${EYE.y + 1}" r="26" fill="#FFFFFF" fill-opacity="0.13" stroke="#F2A93B" stroke-width="4.2"/><circle cx="${EYE.r}" cy="${EYE.y + 1}" r="26" fill="#FFFFFF" fill-opacity="0.13" stroke="#F2A93B" stroke-width="4.2"/>${stroke(`M${EYE.l + 26} ${EYE.y - 1} C${EYE.l + 30} ${EYE.y - 6} ${EYE.r - 30} ${EYE.y - 6} ${EYE.r - 26} ${EYE.y - 1}`, "#F2A93B", 4.2)}` : ""}
    ${hoop(L.bindi ? 95 : 90)}${L.bindi ? "" : hoop(236)}
  </g>${H.over ? H.over(u, L) : ""}`;
}

// ── body ────────────────────────────────────────────────────────────────────
const LOGO = (c1, c2) => `<path d="M0 0 H22 L19.5 4.6 H12.6 V15 L8.2 19.6 V4.6 H0 Z" fill="${c1}"/><path d="M10.4 24 L21.4 6.4 H26 L15.2 24 Z M22.6 9.6 L26.6 4.4 V24 H22.6 Z" fill="${c2}"/><circle cx="28.4" cy="1.4" r="2.9" fill="${MINT}"/>`;
function body(u, L) {
  const light = L.top.a === "#FFFFFF" || L.top.a === "#FFD46B";
  return `<g transform="translate(163 210) scale(0.9 0.96) translate(-163 -219)"><path d="M150 222 C138 234 120 236 110 248 C98 262 96 292 94 370 L232 370 C230 292 228 262 216 248 C206 236 188 234 176 222 Z" fill="url(#${u}skin)"/>
    <path d="M149 200 H177 V228 C175 240 151 240 149 228 Z" fill="url(#${u}neck)"/>
    <path d="M124 239 L140 234 C144 250 152 258 163 258 C174 258 182 250 186 234 L202 239 C205 256 211 270 221 282 L226 370 L100 370 L105 282 C115 270 121 256 124 239 Z" fill="url(#${u}top)"/>
    ${stroke("M140 234 C144 250 152 258 163 258 C174 258 182 250 186 234", L.top.trim, 4.4)}${stroke("M124 239 C121 256 115 270 105 282 M202 239 C205 256 211 270 221 282", L.top.trim, 3.8)}
    <g transform="translate(147 ${L.whistle ? 290 : 284}) scale(1.16)">${LOGO(light ? "#2E3F86" : "#FFFFFF", light ? "#4A74FA" : "#8FB0FF")}</g>
    ${L.whistle ? `${stroke("M144 232 C147 252 156 260 163 262 C170 260 179 252 182 232", "#FFD166", 3)}<g transform="translate(162 266)"><rect x="-4" y="-4" width="20" height="8" rx="3" fill="#FFD166"/><circle cx="-3" cy="2" r="9" fill="#FFD166"/><circle cx="-3" cy="2" r="3.6" fill="#B5761B"/></g>` : ""}</g>`;
}
const armDown = (u, s) => `<path d="${limb(163 + s * 45, 254, 14, 163 + s * 56, 345, 11.5)}" fill="url(#${u}skin)"/>`;
const upperArm = (u) => `<path d="${limb(118, 254, 14, ELBOW[0], ELBOW[1], 11.5)}" fill="url(#${u}skin)"/>`;
function foreArm(u, wave) {
  const fingers = [[-10, -22, -15.6, -35], [-3.4, -26, -5, -42], [4, -26, 6.4, -41.4], [10.6, -21, 16.4, -33]];
  const line = (w, c) => fingers.map(([a, b, c2, d]) => `M${a} ${b} L${c2} ${d}`).join(" ") + `|${w}|${c}`;
  const draw = (s) => { const [d, w, c] = s.split("|"); return stroke(d, c, w); };
  return `<g class="tx-aasha__forearm"${wave ? ` transform="rotate(${wave} ${ELBOW[0]} ${ELBOW[1]})"` : ""}>
    <path d="${limb(ELBOW[0], ELBOW[1], 11.5, 57, 232, 9)}" fill="url(#${u}skin)"/>
    <g transform="translate(56 226) rotate(-7) scale(1.04)">${draw(line(12.4, SKIN.sh))}${stroke("M10 -8 L21.4 -17", SKIN.sh, 12.4)}<circle cx="0" cy="-14" r="16" fill="${SKIN.sh}"/>
      ${draw(line(9.8, "#FFD9B8"))}${stroke("M10 -8 L21.4 -17", "#FFD9B8", 9.8)}<circle cx="0" cy="-14" r="14.7" fill="#FFD9B8"/>
      ${ellipse(0, -10, 6.6, 5, "#FF9A94", 'opacity="0.5"')}</g>
    <g transform="translate(58.6 239) rotate(-13)"><rect x="-12" y="-5" width="24" height="10" rx="4" fill="#1B2454"/><rect x="-7.6" y="-8" width="15.2" height="16" rx="4.6" fill="#0F1636" stroke="${MINT}" stroke-width="1.6"/>${stroke("M-3.8 1.4 L-1.2 -1.8 L0.8 0.6 L3.8 -3", MINT, 1.8)}</g>
  </g>`;
}

const twinkle = (x, y, r, c = "#FFFFFF", o = 0.95) => `<path d="M${x} ${y - r} C${x + r * 0.16} ${y - r * 0.16} ${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y} C${x + r * 0.16} ${y + r * 0.16} ${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r} C${x - r * 0.16} ${y + r * 0.16} ${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y} C${x - r * 0.16} ${y - r * 0.16} ${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r} Z" fill="${c}" opacity="${o}"/>`;

/**
 * framing  "bust" | "portrait"      arm   "wave" | "down"
 * mood     "" | "happy" (eyes closed from smiling)
 * wave     forearm angle in degrees, for still frames       blink  eyes closed
 */
export function aashaSvg({ id = "aasha", look = "ponytail", framing = "bust", arm = "wave", wave = 0, blink = false, mood = "" } = {}) {
  const u = `${id}-`, L = LOOKS[look], f = FRAMES[framing], waving = framing === "bust" && arm === "wave";
  const inDisc = (s) => `<g clip-path="url(#${u}disc)">${s}</g>`;
  let figure;
  figure = inDisc(armDown(u, 1) + (waving ? "" : armDown(u, -1))) + (waving ? `<g clip-path="url(#${u}armclip)">${upperArm(u)}</g>` : "") + inDisc(body(u, L));
  const h = head(u, look, L, mood, blink);
  figure += framing === "portrait" ? inDisc(h) : h;
  if (waving) figure += foreArm(u, wave);
  const stars = framing === "bust" ? twinkle(80, 92, 9) + twinkle(58, 128, 5, "#FFFFFF", 0.8) + twinkle(262, 236, 6, "#FFFFFF", 0.7) : "";
  return { viewBox: f.viewBox, markup: `${defs(u, L, f.disc)}${backdrop(u, f.disc)}${stars}<g class="tx-aasha__breathe">${figure}</g>` };
}

/** Where the disc sits in a framing's viewBox: { x, y, w, h, cx, cy, r }. */
export function aashaFrame(framing = "bust") {
  const f = FRAMES[framing];
  const [x, y, w, h] = f.viewBox.split(" ").map(Number);
  return { x, y, w, h, ...f.disc };
}

/** Width : height of each framing's viewBox. */
export function aashaAspect(framing = "bust") {
  const [, , w, h] = FRAMES[framing].viewBox.split(" ").map(Number);
  return h / w;
}
