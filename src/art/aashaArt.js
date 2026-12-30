// Aasha, Transformica's AI coach: one drawing, used everywhere.
//
// `aashaSvg()` returns the inner markup of an <svg> and its viewBox, so the
// same art can be shown as a React component (components/AashaCharacter.jsx)
// and painted onto a canvas for the 3D hero (three/HeroScene.jsx).
//
// A grown-up coach, drawn soft: rounded features, a warm smile, a neat side
// ponytail and a zipped team jacket. The light comes from the upper left, with
// a mint edge on the right. Two framings:
//   bust     - head to chest, waving or with her arms down
//   portrait - her face filling a small disc, for chat heads

const SKIN = { palm: "#F6C69C", hi: "#FAD3AE", base: "#EDB287", mid: "#DB986B", sh: "#B9744C" };
const HAIR = { hi: "#A8705F", a: "#5A3431", b: "#2A161B", line: "#1C0D12" };
const JACKET = { hi: "#4760D6", a: "#2C3F9E", b: "#161F52" };
const MINT = "#2BE0A6";
const GOLD = "#F4C65A";
const INK = "#2A151A";

const FRAMES = {
  bust: { viewBox: "6 30 308 310", disc: { cx: 160, cy: 188, r: 146 } },
  portrait: { viewBox: "75 56 176 176", disc: { cx: 163, cy: 144, r: 88 } },
};

/** Where her raised arm bends; the page (styles/tx.css) and the 3D hero turn the forearm here. */
const ELBOW = [83, 293];

const FACE = "M106 140 C106 104 130 82 163 82 C196 82 220 104 220 140 C220 162 216 177 206 189 C195 201 180 209 163 209 C146 209 131 201 120 189 C110 177 106 162 106 140 Z";
const HAIRLINE = "M101 156 C92 104 116 57 166 56 C214 55 236 104 225 156 C223 145 219 134 211 125 C197 117 187 105 183 89 C171 109 146 122 121 127 C111 136 105 146 101 156 Z";

const ellipse = (cx, cy, rx, ry, fill, more = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const fill = (d, colour, more = "") => `<path d="${d}" fill="${colour}" ${more}/>`;
const line = (d, colour, w, more = "") => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

/** A rounded limb from (x1,y1, radius r1) to (x2,y2, radius r2). */
function limb(x1, y1, r1, x2, y2, r2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const [nx, ny] = [-(y2 - y1) / len, (x2 - x1) / len];
  const p = (x, y, r, s) => `${(x + nx * r * s).toFixed(1)} ${(y + ny * r * s).toFixed(1)}`;
  return `M${p(x1, y1, r1, 1)} L${p(x2, y2, r2, 1)} A${r2} ${r2} 0 0 0 ${p(x2, y2, r2, -1)} L${p(x1, y1, r1, -1)} A${r1} ${r1} 0 0 0 ${p(x1, y1, r1, 1)} Z`;
}

function defs(u, disc) {
  const stops = (list) => list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("");
  const lin = (id, list, x2 = 0.3, y2 = 1) => `<linearGradient id="${u}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
  const rad = (id, cx, cy, r, list) => `<radialGradient id="${u}${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
  return `<defs>
    ${lin("bg", [[0, "#C3D5FF"], [0.5, "#5A80FB"], [1, "#1FCB97"]], 0.8)}
    ${rad("gloss", 0.3, 0.18, 0.62, [[0, "#FFFFFF", 0.5], [1, "#FFFFFF", 0]])}
    ${rad("face", 0.4, 0.34, 0.74, [[0, SKIN.hi], [0.58, SKIN.base], [1, SKIN.mid]])}
    ${lin("skin", [[0, SKIN.hi], [0.55, SKIN.base], [1, SKIN.mid]], 0.9, 0.8)}
    ${lin("neck", [[0, SKIN.sh], [0.45, SKIN.mid], [1, SKIN.base]], 0)}
    ${lin("hair", [[0, HAIR.a], [0.55, "#40242A"], [1, HAIR.b]], 0.55)}
    ${lin("tail", [[0, "#40242A"], [0.5, HAIR.a], [1, HAIR.b]], 0.35)}
    ${lin("coat", [[0, JACKET.hi], [0.38, JACKET.a], [1, JACKET.b]], 0.55)}
    ${lin("sleeve", [[0, JACKET.hi], [0.6, JACKET.a], [1, "#22307E"]], 1, 0.3)}
    ${lin("tee", [[0, "#D5DDF5"], [0.4, "#FFFFFF"]], 0)}
    ${lin("iris", [[0, "#3A1C12"], [0.5, "#6B3A20"], [1, "#B8743F"]], 0)}
    ${rad("cheek", 0.5, 0.5, 0.5, [[0, "#F4606C", 0.58], [0.5, "#F46C70", 0.3], [1, "#F4736F", 0]])}
    <clipPath id="${u}disc"><circle cx="${disc.cx}" cy="${disc.cy}" r="${disc.r}"/></clipPath>
    <clipPath id="${u}armclip"><circle cx="${disc.cx}" cy="${disc.cy}" r="${disc.r}"/><rect x="0" y="40" width="130" height="210"/></clipPath>
    <clipPath id="${u}faceclip"><path d="${FACE}"/></clipPath>
    <clipPath id="${u}hairclip"><path d="${HAIRLINE}"/></clipPath>
  </defs>`;
}

function backdrop(u, { cx, cy, r }) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}bg)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}gloss)"/>
  <circle cx="${cx}" cy="${cy}" r="${r - 0.9}" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.6"/>`;
}

/* ─── the face ─────────────────────────────────────────────────────────── */
/** One eye. `out` is -1 when its outer corner is on the left, 1 on the right. */
function eye(u, cx, cy, out) {
  const p = (x, y) => `${(cx + x * out).toFixed(1)} ${(cy + y).toFixed(1)}`;
  const white = `M${p(-12, 2.6)} C${p(-11.6, -11.4)} ${p(7.6, -16.4)} ${p(12.6, -1.6)} C${p(13, 10.4)} ${p(-9.6, 13.6)} ${p(-12, 2.6)} Z`;
  return `<clipPath id="${u}eye${out}"><path d="${white}"/></clipPath>
    ${fill(white, "#FFFDFB")}
    <g clip-path="url(#${u}eye${out})">${ellipse(cx, cy - 0.6, 9.2, 10.4, `url(#${u}iris)`)}${ellipse(cx, cy - 1, 4.8, 5.6, "#1A0A0C")}
      ${line(`M${p(-14, -5)} C${p(-9, -13)} ${p(6, -15.4)} ${p(14, -3)}`, "#5B2F28", 4, 'opacity="0.2"')}</g>
    <circle cx="${cx - 3.2}" cy="${cy - 4.6}" r="3.3" fill="#FFFFFF"/><circle cx="${cx + 3.6}" cy="${cy + 3.6}" r="1.6" fill="#FFFFFF" opacity="0.85"/>
    ${line(`M${p(-11.6, -0.4)} C${p(-9.6, -11.6)} ${p(7.4, -15.8)} ${p(12.6, -2)}`, INK, 3.1)}
    ${line(`M${p(12.2, -3)} C${p(13.8, -3.6)} ${p(15.2, -5.2)} ${p(16, -7.4)}`, INK, 2.3)}
    ${line(`M${p(-5, -15)} C${p(-1, -17)} ${p(6, -16.8)} ${p(10.4, -13)}`, SKIN.sh, 1.1, 'opacity="0.34"')}`;
}

const EYES = { l: 139.5, r: 186.5, y: 153 };
const EYE = 1.2; // how big they're drawn
const closed = (cx) => line(`M${cx - 12} ${EYES.y + 1} C${cx - 7} ${EYES.y + 8} ${cx + 7} ${EYES.y + 8} ${cx + 12} ${EYES.y + 1}`, INK, 3.6);

function mouth(u) {
  const smile = "M148.6 181 C156 184.4 170 184.4 177.4 181 C176.8 191.4 171 197 163 197 C155 197 149.2 191.4 148.6 181 Z";
  const open = "M151.4 181 C157 183.4 169 183.4 174.6 181 C176 192.6 170.6 199.4 163 199.4 C155.4 199.4 150 192.6 151.4 181 Z";
  const draw = (id, d, tongue) => `<clipPath id="${u}${id}"><path d="${d}"/></clipPath>${fill(d, "#7A2230")}
    <g clip-path="url(#${u}${id})">${ellipse(163, tongue, 9.4, 6, "#F27E86")}${fill("M144 178 H182 V186.2 C174 190.4 152 190.4 144 186.2 Z", "#FFFFFF")}</g>${line(d, "#A8434C", 2.2)}`;
  return `<g class="tx-aasha__smile">${draw("m1", smile, 199)}${line("M145 179.4 C146 181 147.4 181.8 149 181.8 M181 179.4 C180 181 178.6 181.8 177 181.8", SKIN.sh, 1.8, 'opacity="0.7"')}</g>
    <g class="tx-aasha__open" opacity="0">${draw("m2", open, 200)}</g>`;
}

function face(u, blink) {
  return `${fill(FACE, `url(#${u}face)`)}
    <g clip-path="url(#${u}faceclip)">${fill("M98 168 C90 108 116 74 166 74 C214 74 236 108 228 168 C225 150 220 140 211 131 C197 123 187 112 183 97 C170 116 146 128 122 133 C112 142 103 152 98 168 Z", SKIN.sh, 'opacity="0.3"')}</g>
    <g class="tx-aasha__cheeks">${ellipse(124, 176, 15.5, 10.5, `url(#${u}cheek)`)}${ellipse(202, 176, 15.5, 10.5, `url(#${u}cheek)`)}</g>
    ${line("M126 129.4 C131.6 123.8 141.6 122.6 149 126", HAIR.a, 3.8)}${line("M177 126 C184.4 122.6 194.4 123.8 200 129.4", HAIR.a, 3.8)}
    <g class="tx-aasha__eyes">${blink ? closed(EYES.l) + closed(EYES.r) : [[EYES.l, -1], [EYES.r, 1]].map(([x, out]) => `<g transform="translate(${x} ${EYES.y}) scale(${EYE})">${eye(u, 0, 0, out)}</g>`).join("")}</g>
    ${line("M159.4 171 C161 173 165 173 166.6 171", SKIN.sh, 2.2, 'opacity="0.85"')}${ellipse(162.4, 166, 2, 2.6, "#FFFFFF", 'opacity="0.34"')}
    ${mouth(u)}`;
}

const ears = [104.5, 221.5].map((x, i) => `${ellipse(x, 160, 7.2, 10.8, SKIN.mid)}${line(i ? `M${x - 1} 154 C${x + 4} 155 ${x + 4} 162 ${x} 165` : `M${x + 1} 154 C${x - 4} 155 ${x - 4} 162 ${x} 165`, SKIN.sh, 1.8, 'opacity="0.6"')}`).join("");

/* ─── the hair ─────────────────────────────────────────────────────────── */
const hairBack = (u) => fill("M100 158 C90 104 116 55 166 54 C216 53 238 104 227 160 C229 184 225 206 210 220 C196 228 178 222 172 210 L130 200 C112 194 103 178 100 158 Z", `url(#${u}hair)`);

function hairFront(u) {
  return `${fill(HAIRLINE, `url(#${u}hair)`)}
    <g clip-path="url(#${u}hairclip)">
      ${fill("M108 122 C112 92 136 66 172 64 C150 72 128 90 119 116 C116 122 109 126 108 122 Z", HAIR.hi, 'opacity="0.5"')}${fill("M117 108 C124 90 140 76 162 71 C146 80 131 92 122 110 C120 113 116 112 117 108 Z", "#E0B39B", 'opacity="0.5"')}
      ${line("M106 140 C116 122 150 116 176 88", HAIR.line, 1.8, 'opacity="0.4"')}${line("M104 128 C116 106 146 104 178 76", HAIR.line, 1.6, 'opacity="0.32"')}
      ${line("M186 84 C192 100 204 112 216 122", HAIR.line, 1.6, 'opacity="0.36"')}${fill("M194 68 C210 78 221 96 224 122 C216 104 206 86 194 68 Z", HAIR.hi, 'opacity="0.45"')}</g>
    ${line("M183 88 C181 78 182 68 186 60", HAIR.line, 2, 'opacity="0.55"')}
    ${fill("M119 126 C107 138 103 158 108 178 C109 183.6 113.6 186 116.4 183.4 C112.4 178 110.6 166 113 152 C114.6 142 118 134 124 128 Z", `url(#${u}hair)`)}`;
}

/** The ponytail, brought forward over her shoulder. */
const tail = (u) => `<g class="tx-aasha__pony">
    ${fill("M199 207 C214 204 228 214 233 232 C240 258 236 288 214 314 C210 319 203 317 205 310 C209 294 203 282 197 268 C189 250 187 224 199 207 Z", `url(#${u}tail)`)}
    ${fill("M209 219 C224 232 230 266 214 298 C219 270 217 242 209 219 Z", HAIR.hi, 'opacity="0.55"')}${line("M203 222 C203 244 214 262 212 292", HAIR.line, 1.7, 'opacity="0.42"')}${line("M224 224 C232 246 230 272 218 296", HAIR.line, 1.6, 'opacity="0.34"')}
    <g transform="translate(205 211) rotate(28)"><rect x="-12" y="-5.6" width="24" height="11.2" rx="5.6" fill="${MINT}"/><rect x="-8" y="-3.4" width="11" height="2.8" rx="1.4" fill="#FFFFFF" opacity="0.7"/></g></g>`;

const stud = (x) => `<circle cx="${x}" cy="173" r="3.6" fill="${GOLD}"/><circle cx="${x - 1}" cy="172" r="1.2" fill="#FFF6DC"/>`;

/* ─── the jacket ───────────────────────────────────────────────────────── */
const LOGO = `<path d="M0 0 H22 L19.5 4.6 H12.6 V15 L8.2 19.6 V4.6 H0 Z" fill="#FFFFFF"/><path d="M10.4 24 L21.4 6.4 H26 L15.2 24 Z M22.6 9.6 L26.6 4.4 V24 H22.6 Z" fill="#9DB9FF"/><circle cx="28.4" cy="1.4" r="2.9" fill="${MINT}"/>`;

function body(u) {
  return `${fill("M139 214 C150 206 176 206 187 214 L190 250 H136 Z", "#1A2460")}${fill("M134 236 C146 246 180 246 192 236 L206 262 L164 292 L122 262 Z", `url(#${u}tee)`)}${line("M141 240 C147 257.4 179 257.4 185 240", "#C5CFEC", 2.6)}
    ${fill("M148 196 H178 V230 L184 238 C178 254 148 254 142 238 L148 230 Z", `url(#${u}neck)`)}
    ${fill("M140 226 C124 236 98 240 86 256 C76 270 74 310 73 372 L253 372 C252 310 250 270 240 256 C228 240 202 236 186 226 C186 246 176 266 163 286 C150 266 140 246 140 226 Z", `url(#${u}coat)`)}
    ${line("M163 288 V350", "#0E1540", 5)}${line("M163 288 V350", MINT, 2, 'stroke-dasharray="1 3.4"')}<rect x="159.4" y="286" width="7.2" height="13" rx="3.4" fill="${MINT}"/>
    ${fill("M141 217 C132 222 126 231 125 243 C134 260 146 274 161 287 C153 266 146 244 145 222 Z", "#3A50BE")}${fill("M185 217 C194 222 200 231 201 243 C192 260 180 274 165 287 C173 266 180 244 181 222 Z", "#24337F")}
    ${line("M141 217 C132 222 126 231 125 243 C134 260 146 274 161 287", MINT, 2.4)}${line("M185 217 C194 222 200 231 201 243 C192 260 180 274 165 287", MINT, 2.4)}
    ${line("M118 243 C108 262 104 296 104 350", "#101848", 1.8, 'opacity="0.4"')}${line("M208 243 C218 262 222 296 222 350", "#101848", 1.8, 'opacity="0.4"')}
    <g transform="translate(116 290) scale(0.96)">${LOGO}</g>`;
}

const sleeve = (u, s) => fill(limb(163 + s * 70, 266, 20, 163 + s * 82, 356, 17), `url(#${u}${s < 0 ? "sleeve" : "coat"})`) + line(`M${163 + s * 78} 262 C${163 + s * 88} 286 ${163 + s * 94} 318 ${163 + s * 96} 350`, MINT, 2.4, 'opacity="0.9"');
const upperArm = (u) => fill(limb(101, 264, 20, ELBOW[0], ELBOW[1], 16.5), `url(#${u}sleeve)`);

function foreArm(u, wave) {
  const fingers = [[-10.4, -14, -17, -31], [-3.8, -18, -6.8, -38.4], [3.4, -18, 4, -37.6], [10, -14.6, 14.4, -30.6]];
  const all = fingers.map(([a, b, c, d]) => `M${a} ${b} L${c} ${d}`).join(" ");
  return `<g class="tx-aasha__forearm"${wave ? ` transform="rotate(${wave} ${ELBOW[0]} ${ELBOW[1]})"` : ""}>
    ${fill(limb(62, 250, 9.6, 57, 227, 8.8), `url(#${u}skin)`)}
    <g transform="translate(55 212) rotate(-6)">
      ${line("M9 -1 C15 -4 19 -9 22 -16", SKIN.mid, 10.4)}${line(all, SKIN.mid, 10.4)}
      ${fill("M-15.6 -14 C-16 -20 15 -20.6 15.4 -14 C16.4 -2 13 12 8 17 C3 20 -5 20 -9 16.6 C-13.6 10 -15.8 -2 -15.6 -14 Z", SKIN.mid)}
      ${line("M9 -1 C15 -4 19 -9 22 -16", SKIN.palm, 8.6)}${line(all, SKIN.palm, 8.6)}
      ${fill("M-14.6 -14 C-15 -19 14 -19.6 14.4 -14 C15.4 -2 12 11.4 7.4 16 C3 19 -5 19 -8.4 15.8 C-12.6 9.6 -14.8 -2 -14.6 -14 Z", SKIN.palm)}
      ${line("M-7 -14 L-7.6 -18.6 M-0.4 -15.4 V-20.4 M6.6 -14.4 L7.4 -19", SKIN.sh, 1.5, 'opacity="0.42"')}${line("M10.6 -4 C5 -1 2 5 3.6 12", SKIN.sh, 1.6, 'opacity="0.34"')}${line("M-10 -5 C-5 -8 2 -8 7 -6", SKIN.sh, 1.4, 'opacity="0.26"')}</g>
    ${fill(limb(ELBOW[0], ELBOW[1], 16.5, 65, 253, 13.4), `url(#${u}sleeve)`)}
    <g transform="translate(61.4 242.6) rotate(-22)"><rect x="-14.4" y="-3.4" width="28.8" height="9" rx="4.5" fill="${MINT}"/></g>
    <g transform="translate(58.4 231.6) rotate(-12)"><rect x="-10.6" y="-4" width="21.2" height="8" rx="3.4" fill="#10173F"/><rect x="-6.8" y="-6.8" width="13.6" height="13.6" rx="4" fill="#0A1030" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="1"/>${line("M-3.4 1.2 L-1.2 -1.6 L0.8 0.6 L3.6 -2.6", MINT, 1.6)}</g>
  </g>`;
}

/**
 * framing  "bust" | "portrait"      arm    "wave" | "down"
 * wave     forearm angle in degrees, for still frames       blink  eyes closed
 */
export function aashaSvg({ id = "aasha", framing = "bust", arm = "wave", wave = 0, blink = false } = {}) {
  const u = `${id}-`;
  const f = FRAMES[framing];
  const waving = framing === "bust" && arm === "wave";
  const inDisc = (s) => `<g clip-path="url(#${u}disc)">${s}</g>`;
  const tilt = 'transform="translate(163 212) rotate(-3) scale(1.05) translate(-163 -210)"';
  const figure = [
    inDisc(`<g ${tilt}>${hairBack(u)}</g>${sleeve(u, 1)}${waving ? "" : sleeve(u, -1)}`),
    waving ? `<g clip-path="url(#${u}armclip)">${upperArm(u)}</g>` : "",
    inDisc(`${body(u)}${tail(u)}<g class="tx-aasha__head" ${tilt}>${face(u, blink)}${ears}${hairFront(u)}${stud(104)}${stud(222)}</g>`),
    waving ? foreArm(u, wave) : "",
  ].join("");
  return { viewBox: f.viewBox, markup: `${defs(u, f.disc)}${backdrop(u, f.disc)}<g class="tx-aasha__breathe">${figure}</g>` };
}

/** Where the disc sits in a framing's viewBox: { x, y, w, h, cx, cy, r }. */
export function aashaFrame(framing = "bust") {
  const f = FRAMES[framing];
  const [x, y, w, h] = f.viewBox.split(" ").map(Number);
  return { x, y, w, h, ...f.disc };
}

/** Height : width of each framing's viewBox. */
export function aashaAspect(framing = "bust") {
  const [, , w, h] = FRAMES[framing].viewBox.split(" ").map(Number);
  return h / w;
}
