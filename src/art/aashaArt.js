// Aasha, Transformica's AI coach: one drawing, used everywhere.
//
// `aashaSvg()` returns the inner markup of an <svg> and its viewBox, so the
// same art can be shown as a React component (components/AashaCharacter.jsx)
// and painted onto a canvas for the 3D hero (three/HeroScene.jsx).
//
// She's drawn in a soft, lit style: one key light from the upper left, a mint
// rim light from the right, on her blue → green disc. Two framings:
//   bust     – head to chest, her right hand raised in a wave (or both arms
//              down), the hand and elbow breaking out of the disc
//   portrait – head and shoulders filling a small disc, for chat heads

const SKIN_HI = "#F4C6A0";
const SKIN = "#DFA175";
const SKIN_MID = "#C98A5F";
const SKIN_SH = "#AD6E48";
const SKIN_DEEP = "#8A5134";
const PALM = "#EDB892";
const HAIR = "#221720";
const HAIR_MID = "#36242F";
const HAIR_HI = "#6E4B60";
const RIM = "#8FF3CF";
const TOP = "#1C2552";
const TOP_HI = "#2E3F86";
const TOP_SH = "#111734";
const MINT = "#2BE0A6";
const GOLD = "#EBBE4D";
const LINER = "#1B1116";

const FRAMES = {
  bust: { viewBox: "6 30 308 310", disc: { cx: 160, cy: 188, r: 146 } },
  portrait: { viewBox: "77 62 172 172", disc: { cx: 163, cy: 148, r: 86 } },
};

/** Shape of her face, shared by the fill, its shading clip and the rim light. */
const FACE =
  "M122 130 C121 104 140 90 162.5 90 C185 90 204 104 203 130 C203 152 200 168 193 181 C185 196 174 205 162.5 205 C151 205 140 196 132 181 C125 168 122 152 122 130 Z";

const HAIRLINE =
  "M119 152 C114 112 134 82 162.5 81 C192 81 211 110 206 152 C204 134 196 120 185 112 C175 105 165 103 156 104 C146 106 136 112 130 122 C125 131 121 141 119 152 Z";
const NECK = "M145 186 L180 186 L184.5 230 C177 240 148 240 140.5 230 Z";
const BACKHAIR = "M118 162 C109 124 122 80 162.5 74 C203 72 217 110 208 162 Z";
const PONY =
  "M195 78 C224 60 254 76 257 110 C259 140 249 168 233 190 C241 160 242 132 231 112 C223 99 210 94 200 96 Z";
const MOUTH = "M150.5 181.5 C156.5 183.6 168.5 183.6 174.5 181.5 C173 186.8 168.4 189.2 162.5 189.2 C156.6 189.2 152 186.8 150.5 181.5 Z";
const TALK = "M153.5 181.8 C158.6 183.4 166.4 183.4 171.5 181.8 C171 191 167 196 162.5 196 C158 196 154 191 153.5 181.8 Z";

/** A rounded capsule from (x1,y1, radius r1) to (x2,y2, radius r2). */
function capsule(x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const p = (x, y, r, s) => `${(x + nx * r * s).toFixed(1)} ${(y + ny * r * s).toFixed(1)}`;
  return `M${p(x1, y1, r1, 1)} L${p(x2, y2, r2, 1)} A${r2} ${r2} 0 0 0 ${p(x2, y2, r2, -1)} L${p(x1, y1, r1, -1)} A${r1} ${r1} 0 0 0 ${p(x1, y1, r1, 1)} Z`;
}

function defs(u, disc) {
  return `
  <defs>
    <linearGradient id="${u}bg" x1="0.12" y1="0.05" x2="0.88" y2="1">
      <stop offset="0" stop-color="#A9C4FF"/>
      <stop offset="0.5" stop-color="#3563F4"/>
      <stop offset="1" stop-color="#16C690"/>
    </linearGradient>
    <radialGradient id="${u}gloss" cx="0.32" cy="0.2" r="0.62">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.42"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${u}floor" cx="0.5" cy="1" r="0.6">
      <stop offset="0" stop-color="#0B1636" stop-opacity="0.38"/>
      <stop offset="1" stop-color="#0B1636" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${u}face" cx="0.36" cy="0.34" r="0.78">
      <stop offset="0" stop-color="${SKIN_HI}"/>
      <stop offset="0.55" stop-color="${SKIN}"/>
      <stop offset="1" stop-color="${SKIN_MID}"/>
    </radialGradient>
    <linearGradient id="${u}skin" x1="0" y1="0" x2="1" y2="0.35">
      <stop offset="0" stop-color="${SKIN_HI}"/>
      <stop offset="0.5" stop-color="${SKIN}"/>
      <stop offset="1" stop-color="${SKIN_SH}"/>
    </linearGradient>
    <linearGradient id="${u}arm" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${SKIN_MID}"/>
      <stop offset="0.45" stop-color="${SKIN_HI}"/>
      <stop offset="1" stop-color="${SKIN}"/>
    </linearGradient>
    <linearGradient id="${u}upper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${SKIN_HI}"/>
      <stop offset="0.55" stop-color="${SKIN}"/>
      <stop offset="1" stop-color="${SKIN_SH}"/>
    </linearGradient>
    <linearGradient id="${u}neck" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${SKIN_SH}"/>
      <stop offset="0.6" stop-color="${SKIN_MID}"/>
      <stop offset="1" stop-color="${SKIN}"/>
    </linearGradient>
    <linearGradient id="${u}top" x1="0" y1="0" x2="1" y2="0.6">
      <stop offset="0" stop-color="${TOP_HI}"/>
      <stop offset="0.55" stop-color="${TOP}"/>
      <stop offset="1" stop-color="${TOP_SH}"/>
    </linearGradient>
    <linearGradient id="${u}hair" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${HAIR_MID}"/>
      <stop offset="1" stop-color="${HAIR}"/>
    </linearGradient>
    <radialGradient id="${u}iris" cx="0.5" cy="0.62" r="0.6">
      <stop offset="0" stop-color="#9A6438"/>
      <stop offset="0.55" stop-color="#5A321D"/>
      <stop offset="1" stop-color="#2A160E"/>
    </radialGradient>
    <radialGradient id="${u}jaw" cx="0.5" cy="0.35" r="0.6">
      <stop offset="0" stop-color="${SKIN_DEEP}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${SKIN_DEEP}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${u}shade" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.35" stop-color="${SKIN_SH}" stop-opacity="0.42"/>
      <stop offset="1" stop-color="${SKIN_SH}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${u}rimglow" cx="1" cy="0.5" r="1">
      <stop offset="0" stop-color="${RIM}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${RIM}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${u}sheen" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#8A6A80" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#8A6A80" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${u}blush" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#F0707A" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#F0707A" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="${u}disc"><circle cx="${disc.cx}" cy="${disc.cy}" r="${disc.r}"/></clipPath>
    <!-- the raised hand may break out of the disc; the elbow may not -->
    <clipPath id="${u}armclip"><circle cx="${disc.cx}" cy="${disc.cy}" r="${disc.r}"/><rect x="0" y="40" width="130" height="200"/></clipPath>
    <clipPath id="${u}rimside"><rect x="184" y="96" width="40" height="112"/></clipPath>
    <clipPath id="${u}hairclip"><path d="${HAIRLINE}"/><path d="${BACKHAIR}"/></clipPath>
    <clipPath id="${u}ponyclip"><path d="${PONY}"/></clipPath>
    <clipPath id="${u}neckclip"><path d="${NECK}"/></clipPath>
    <clipPath id="${u}faceclip"><path d="${FACE}"/></clipPath>
    <clipPath id="${u}eyeL"><path d="M133.5 149.5 C137 142 150.5 140 156.5 148.5 C151.5 154 139.5 155 133.5 149.5 Z"/></clipPath>
    <clipPath id="${u}eyeR"><path d="M191.5 149.5 C188 142 174.5 140 168.5 148.5 C173.5 154 185.5 155 191.5 149.5 Z"/></clipPath>
    <clipPath id="${u}mouth"><path d="${MOUTH}"/></clipPath>
    <clipPath id="${u}talk"><path d="${TALK}"/></clipPath>
  </defs>`;
}

function disc(u, { cx, cy, r }) {
  return `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}bg)"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}gloss)"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}floor)"/>
  <circle cx="${cx}" cy="${cy}" r="${r - 0.9}" fill="none" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="1.4"/>`;
}

/** Her left arm (on the viewer's right), hanging at her side. */
function armDown(u, side) {
  const x = side === "right" ? 1 : -1;
  const cx = 162.5;
  const sx = (v) => (cx + (v - cx) * x).toFixed(1);
  const shape = capsule(+sx(237), 268, 21, +sx(250), 356, 15);
  const rim = side === "right"
    ? `<path d="M${sx(256)} 262 C${sx(262)} 286 ${sx(266)} 318 ${sx(268)} 352" fill="none" stroke="${RIM}" stroke-opacity="0.55" stroke-width="2.4" stroke-linecap="round"/>`
    : "";
  return `<path d="${shape}" fill="url(#${u}arm)"/>
    <path d="M${sx(226)} 300 C${sx(232)} 316 ${sx(236)} 332 ${sx(238)} 352" fill="none" stroke="${SKIN_SH}" stroke-opacity="0.4" stroke-width="3" stroke-linecap="round"/>
    ${rim}`;
}

function torso(u, waving) {
  const left = waving
    ? "C84 245 74 252 71 262 C74 276 82 288 88 296 L86 360"
    : "C78 247 66 262 64 282 L64 360";
  return `
    <!-- shoulders and chest -->
    <path d="M141 224 C128 236 112 240 96 243 ${left} L261 360 L259 282 C257 262 246 247 228 243 C212 240 196 236 184 224 Z" fill="url(#${u}skin)"/>
    <!-- neck -->
    <path d="${NECK}" fill="url(#${u}neck)"/>
    <ellipse cx="162.5" cy="209" rx="24" ry="15" fill="url(#${u}jaw)" clip-path="url(#${u}neckclip)"/>
    <!-- collarbones -->
    <path d="M147 243 C139 243 130 244 121 247 M178 243 C186 243 195 244 204 247" fill="none" stroke="${SKIN_SH}" stroke-opacity="0.32" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M147 240.5 C139 240.5 130 241.5 121 244.5 M178 240.5 C186 240.5 195 241.5 204 244.5" fill="none" stroke="${SKIN_HI}" stroke-opacity="0.55" stroke-width="1.2" stroke-linecap="round"/>
    <!-- training top: scoop neck, racer cut, mint trim -->
    <path d="M110 244 L131 236 C137 257 148 268 162.5 268 C177 268 188 257 194 236 L215 244 C222 262 228 276 238 292 L242 360 L83 360 L87 292 C97 276 103 262 110 244 Z" fill="url(#${u}top)"/>
    <path d="M131 236 C137 257 148 268 162.5 268 C177 268 188 257 194 236" fill="none" stroke="${MINT}" stroke-width="3" stroke-linecap="round"/>
    <path d="M110 244 C103 262 97 276 87 292 M215 244 C222 262 228 276 238 292" fill="none" stroke="${MINT}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M110 244 L131 236 M194 236 L215 244" fill="none" stroke="${TOP_HI}" stroke-width="1.4" stroke-linecap="round"/>
    <!-- form: light on her right side, the curve under the chest -->
    <path d="M110 330 C132 343 192 343 216 330 C214 340 212 352 210 360 L114 360 C113 352 111 340 110 330 Z" fill="${TOP_SH}" opacity="0.55"/>
    <path d="M206 266 C222 290 230 320 232 360 L242 360 L238 292 C230 278 222 264 215 244 Z" fill="${TOP_SH}" opacity="0.6"/>
    <!-- the logo, embroidered on her chest -->
    <g transform="translate(189 284) scale(0.62)">
      <path d="M0 0 H22 L19.5 4.6 H12.6 V15 L8.2 19.6 V4.6 H0 Z" fill="#F3F6FF"/>
      <path d="M10.4 24 L21.4 6.4 H26 L15.2 24 Z" fill="#6E95FF"/>
      <path d="M22.6 9.6 L26.6 4.4 V24 H22.6 Z" fill="#6E95FF"/>
      <circle cx="28.4" cy="1.4" r="2.9" fill="${MINT}"/>
    </g>`;
}

/** Her right arm (on the viewer's left), raised: the upper arm, behind her shoulder. */
function upperArm(u) {
  return `
    <path d="${capsule(86, 258, 20, 42, 289, 13.5)}" fill="url(#${u}upper)"/>
    <ellipse cx="72" cy="258" rx="14" ry="7" transform="rotate(-32 72 258)" fill="#FFFFFF" opacity="0.14"/>`;
}

/** ...and the forearm and hand, which wave from the elbow. */
function foreArm(u, wave) {
  return `
    <g class="tx-aasha__forearm"${wave ? ` transform="rotate(${wave} 42 289)"` : ""}>
      <path d="${capsule(42, 289, 13.5, 60, 195, 8.2)}" fill="url(#${u}arm)"/>
      <!-- smartwatch -->
      <g transform="rotate(10.8 57.4 209)">
        <rect x="47.9" y="203" width="19" height="12" rx="4" fill="#10142A"/>
        <rect x="50.4" y="200.5" width="14" height="17" rx="4.2" fill="#1E2547" stroke="#454F7E" stroke-width="1"/>
        <rect x="52.8" y="203" width="9.2" height="12" rx="2.6" fill="#0B1022"/>
        <path d="M54.6 211.4 L56.8 208.6 L58.6 210.6 L60.4 206.6" fill="none" stroke="${MINT}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      ${hand()}
    </g>`;
}

function hand() {
  // drawn with the wrist at 0,0 and the fingers pointing up, palm to us;
  // her thumb is on the side nearer her face
  const fingers = [
    [-13.5, -27, -20.5, -49.5, 4.1], // little
    [-6, -30.5, -8.6, -60.5, 4.6], // ring
    [2.5, -31.5, 3, -64, 4.8], // middle
    [10.8, -30, 14.6, -59.5, 4.6], // index
  ];
  const fingerMarks = fingers
    .map(
      ([x1, y1, x2, y2, r]) =>
        `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${SKIN_SH}" stroke-width="${(r * 2 + 1.8).toFixed(1)}" stroke-linecap="round"/>
         <path d="M${x1} ${y1} L${x2} ${y2}" stroke="${PALM}" stroke-width="${(r * 2).toFixed(1)}" stroke-linecap="round"/>`,
    )
    .join("");
  const creases = fingers
    .map(([x1, y1, x2, y2]) => {
      const at = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
      const [ax, ay] = at(0.42);
      const [bx, by] = at(0.72);
      return `<path d="M${(ax - 2.4).toFixed(1)} ${ay.toFixed(1)} h4.8 M${(bx - 2).toFixed(1)} ${by.toFixed(1)} h4" stroke="${SKIN_SH}" stroke-opacity="0.45" stroke-width="0.9" stroke-linecap="round"/>`;
    })
    .join("");
  return `
      <g transform="translate(61 196) rotate(-6)">
        ${fingerMarks}
        <path d="M14 -8 L28.5 -27.5" stroke="${SKIN_SH}" stroke-width="13.6" stroke-linecap="round"/>
        <path d="M14 -8 L28.5 -27.5" stroke="${PALM}" stroke-width="11.8" stroke-linecap="round"/>
        <path d="M-11.5 2 C-15.5 -6 -18.5 -18 -17.6 -29 C-16 -35.5 16 -36 17.6 -30.5 C19.5 -20 17 -6 11.5 2 Z" fill="${PALM}"/>
        <path d="M-17.6 -29 C-18.5 -18 -15.5 -6 -11.5 2" fill="none" stroke="${SKIN_SH}" stroke-opacity="0.55" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M-10 -21 C-3 -16 4 -15 10 -18 M-3 -4 C-1 -10 3 -15 9 -19" fill="none" stroke="${SKIN_SH}" stroke-opacity="0.35" stroke-width="1" stroke-linecap="round"/>
        ${creases}
      </g>`;
}

function head(u, blink) {
  return `
  <g class="tx-aasha__head" transform="translate(0 5) rotate(-4 162.5 206)">
    <!-- high ponytail -->
    <g class="tx-aasha__pony">
      <path d="${PONY}" fill="url(#${u}hair)"/>
      <g clip-path="url(#${u}ponyclip)">
        <ellipse cx="236" cy="96" rx="22" ry="12" transform="rotate(28 236 96)" fill="url(#${u}sheen)"/>
        <path d="M226 118 C236 140 238 160 233 190 C246 166 250 140 246 120 Z" fill="${HAIR}" opacity="0.6"/>
        <ellipse cx="257" cy="128" rx="7" ry="34" fill="url(#${u}rimglow)" opacity="0.7"/>
      </g>
    </g>
    <!-- hair over the back of her head -->
    <path d="${BACKHAIR}" fill="url(#${u}hair)"/>
    <!-- ears and gold hoops -->
    <path d="M125 144 C114.5 140.5 110 151.5 113 160.5 C115 167.5 120.5 170.5 126 168.5 Z" fill="${SKIN_MID}"/>
    <path d="M122 149.5 C117.6 149.5 116 155.5 118 160.5" fill="none" stroke="${SKIN_SH}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M200 144 C210.5 140.5 215 151.5 212 160.5 C210 167.5 204.5 170.5 199 168.5 Z" fill="${SKIN_MID}"/>
    <path d="M203 149.5 C207.4 149.5 209 155.5 207 160.5" fill="none" stroke="${SKIN_SH}" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="118.5" cy="174.5" r="4.8" fill="none" stroke="${GOLD}" stroke-width="2.1"/>
    <circle cx="206.5" cy="174.5" r="4.8" fill="none" stroke="${GOLD}" stroke-width="2.1"/>
    <!-- face -->
    <path d="${FACE}" fill="url(#${u}face)"/>
    <g clip-path="url(#${u}faceclip)">
      <path d="M118 156 C114 116 136 90 162.5 90 C190 90 212 116 208 156 C204 138 196 124 186 117 C176 110 166 108 158 109 C148 111 138 117 132 127 C126 136 121 146 118 156 Z" fill="${SKIN_SH}" opacity="0.36"/>
      <ellipse cx="216" cy="160" rx="38" ry="74" fill="url(#${u}shade)"/>
      <ellipse cx="204" cy="160" rx="9" ry="40" fill="url(#${u}rimglow)"/>
      <ellipse cx="150" cy="121" rx="17" ry="7" fill="#FFFFFF" opacity="0.06"/>
      <ellipse cx="162.5" cy="201" rx="9" ry="3" fill="#FFFFFF" opacity="0.12"/>
    </g>
    <path d="${FACE}" fill="none" stroke="${SKIN_SH}" stroke-opacity="0.32" stroke-width="1.2"/>
    <!-- blush -->
    <ellipse cx="139" cy="170" rx="13" ry="8" fill="url(#${u}blush)"/>
    <ellipse cx="186" cy="170" rx="13" ry="8" fill="url(#${u}blush)"/>
    <!-- brows -->
    <path d="M155 136.6 C155.2 134.8 154.6 133.4 153 132.6 C147.6 130 140.4 129.6 135.4 132 C133.4 133 132 134.6 131.2 136.4 C134.6 134.6 139 134 143.8 134.4 C147.8 134.8 151.8 135.6 155 136.6 Z" fill="#2A1A1F"/>
    <path d="M170 136.6 C169.8 134.8 170.4 133.4 172 132.6 C177.4 130 184.6 129.6 189.6 132 C191.6 133 193 134.6 193.8 136.4 C190.4 134.6 186 134 181.2 134.4 C177.2 134.8 173.2 135.6 170 136.6 Z" fill="#2A1A1F"/>
    <!-- eyes -->
    <g class="tx-aasha__eyes"${blink ? ` transform="translate(0 147.6) scale(1 0.1) translate(0 -147.6)"` : ""}>
      ${eye(u, "L")}
      ${eye(u, "R")}
    </g>
    <!-- nose -->
    <path d="M165.5 151 C167 159 168.5 164 169.3 167.6" fill="none" stroke="${SKIN_SH}" stroke-opacity="0.38" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M156.6 167.4 C158 171 160.8 171.6 162.5 171 C164.2 171.6 167 171 168.4 167.4" fill="none" stroke="${SKIN_DEEP}" stroke-opacity="0.5" stroke-width="1.4" stroke-linecap="round"/>
    <ellipse cx="161.4" cy="165.4" rx="2.8" ry="1.9" fill="#FFFFFF" opacity="0.36"/>
    <ellipse cx="162.5" cy="174.4" rx="5" ry="1.4" fill="${SKIN_SH}" opacity="0.3"/>
    <!-- mouth: a warm, open smile; a rounder shape alternates with it while she talks -->
    <g class="tx-aasha__smile">
      <path d="M150.5 181.5 C152 190.8 157.6 193.4 162.5 193.4 C167.4 193.4 173 190.8 174.5 181.5 Z" fill="#B75562" opacity="0.85"/>
      <ellipse cx="163.4" cy="191.7" rx="3.6" ry="0.8" fill="#FFFFFF" opacity="0.3"/>
      <path d="${MOUTH}" fill="#5E1E2D"/>
      <g clip-path="url(#${u}mouth)">
        <path d="M152.5 179.6 H172.5 V183.4 C168.4 186.4 156.6 186.4 152.5 183.4 Z" fill="#FFF8F2"/>
        <ellipse cx="162.5" cy="189.6" rx="6" ry="2.6" fill="#D46B79"/>
      </g>
      <path d="M148.6 181.6 C153 179 158 179.4 162.5 180.6 C167 179.4 172 179 176.4 181.6 C170 183.6 155 183.6 148.6 181.6 Z" fill="#B04E5B"/>
      <path d="M148.2 179.6 C146.8 180.6 146.4 182 146.9 183.2 M176.8 179.6 C178.2 180.6 178.6 182 178.1 183.2" fill="none" stroke="${SKIN_SH}" stroke-opacity="0.4" stroke-width="1.2" stroke-linecap="round"/>
    </g>
    <g class="tx-aasha__open" opacity="0">
      <path d="M153.5 181.8 C154 195 158.4 199.4 162.5 199.4 C166.6 199.4 171 195 171.5 181.8 Z" fill="#B75562" opacity="0.85"/>
      <path d="${TALK}" fill="#5E1E2D"/>
      <g clip-path="url(#${u}talk)">
        <path d="M154.5 179.8 H170.5 V183.6 C167 186 158 186 154.5 183.6 Z" fill="#FFF8F2"/>
        <ellipse cx="162.5" cy="195" rx="6.5" ry="3.8" fill="#D46B79"/>
      </g>
      <path d="M151.4 181.6 C155.4 179.4 159 179.8 162.5 180.8 C166 179.8 169.6 179.4 173.6 181.6 C167.6 183.8 157.4 183.8 151.4 181.6 Z" fill="#B04E5B"/>
    </g>
    <!-- hair: pulled back from the face, with a soft shine -->
    <path d="${HAIRLINE}" fill="url(#${u}hair)"/>
    <g clip-path="url(#${u}hairclip)">
      <ellipse cx="146" cy="98" rx="30" ry="12" transform="rotate(-24 146 98)" fill="url(#${u}sheen)"/>
      <path d="M150 104 C164 92 182 86 200 86 C184 90 168 96 156 106 Z" fill="${HAIR}" opacity="0.7"/>
      <ellipse cx="210" cy="128" rx="7" ry="30" fill="url(#${u}rimglow)" opacity="0.6"/>
    </g>
    <!-- mint hair tie -->
    <rect x="190.5" y="78.5" width="14" height="10" rx="5" fill="${MINT}" transform="rotate(-36 197.5 83.5)"/>
    <rect x="193" y="80" width="6" height="2.4" rx="1.2" fill="#C6FCE8" opacity="0.85" transform="rotate(-36 197.5 83.5)"/>
  </g>`;
}

function eye(u, side) {
  const m = side === "L" ? (x) => x : (x) => 325 - x;
  const white =
    side === "L"
      ? "M133.5 149.5 C137 142 150.5 140 156.5 148.5 C151.5 154 139.5 155 133.5 149.5 Z"
      : "M191.5 149.5 C188 142 174.5 140 168.5 148.5 C173.5 154 185.5 155 191.5 149.5 Z";
  const ix = m(145.5);
  const lid = `M${m(132.6)} 150.2 C${m(136)} 141.6 ${m(150.5)} 139 ${m(157.4)} 148.6`;
  const flick = `M${m(134)} 149.2 L${m(130)} 145 L${m(134.9)} 147.4 Z`;
  const lower = `M${m(136.4)} 151.8 C${m(141)} 155.2 ${m(150)} 154.8 ${m(154.6)} 150.8`;
  return `
      <path d="${white}" fill="#FFFDFB"/>
      <g clip-path="url(#${u}eye${side})">
        <circle cx="${ix}" cy="147.6" r="6.4" fill="url(#${u}iris)"/>
        <circle cx="${ix}" cy="147.6" r="2.9" fill="#120A08"/>
        <path d="${white}" fill="none" stroke="${SKIN_SH}" stroke-opacity="0.3" stroke-width="3" transform="translate(0 -1.4)"/>
      </g>
      <circle cx="${ix - 2.2}" cy="145.2" r="1.8" fill="#FFFFFF"/>
      <circle cx="${ix + 2.4}" cy="150.2" r="0.85" fill="#FFFFFF" opacity="0.75"/>
      <path d="${lid}" fill="none" stroke="${LINER}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="${flick}" fill="${LINER}" stroke="${LINER}" stroke-width="0.6" stroke-linejoin="round"/>
      <path d="${lower}" fill="none" stroke="${SKIN_SH}" stroke-opacity="0.7" stroke-width="1.2" stroke-linecap="round"/>`;
}

/**
 * The art as SVG markup.
 *  id       unique prefix for gradient and clip ids (several Aashas per page)
 *  framing  "bust" | "portrait"
 *  arm      "wave" | "down" (bust only)
 *  wave     forearm angle in degrees, for drawing frames of the wave (the page
 *           animates it with CSS instead)
 *  blink    eyes closed, for the same frames
 */
export function aashaSvg({ id = "aasha", framing = "bust", arm = "wave", wave = 0, blink = false } = {}) {
  const u = `${id}-`;
  const frame = FRAMES[framing];
  const waving = framing === "bust" && arm === "wave";
  const body = `
    <g clip-path="url(#${u}disc)">${armDown(u, "right")}${waving ? "" : armDown(u, "left")}</g>
    ${waving ? `<g clip-path="url(#${u}armclip)">${upperArm(u)}</g>` : ""}
    <g clip-path="url(#${u}disc)">${torso(u, waving)}</g>`;
  const markup = `
  ${defs(u, frame.disc)}
  ${disc(u, frame.disc)}
  <g class="tx-aasha__breathe">
    ${body}
    ${framing === "portrait" ? `<g clip-path="url(#${u}disc)">${head(u, blink)}</g>` : head(u, blink)}
    ${waving ? `<g clip-path="url(#${u}armclip)">${foreArm(u, wave)}</g>` : ""}
  </g>`;
  return { viewBox: frame.viewBox, markup };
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
