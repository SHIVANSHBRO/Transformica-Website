// The pictures inside the three Today rings: Meal (a thali), Water (a glass
// that fills) and Move (a running shoe). Every shape is defined once here and
// drawn two ways, so the 3D rings, the App page phone and the hero's 3D phone
// all show exactly the same art: as SVG for HTML screens, and on a canvas for
// 3D textures. All shapes live in a 64 × 64 box.
import { useId } from "react";
import thali from "../assets/thali/thali.webp";

export const THALI_SRC = thali;

/* ─── glass of water ──────────────────────────────────────────────────── */
const GLASS_OUTLINE = "M15 8 H49 L45 52 Q44.6 57 40 57 H24 Q19.4 57 19 52 Z";
const GLASS_TOP = 8;
const GLASS_BOTTOM = 55;
const GLASS_HIGHLIGHT = "M21 13 L23.4 49";
/** y of the water surface for a level from 0 (empty) to 1 (full). */
const waterY = (level) => GLASS_BOTTOM - 2 - Math.min(1, Math.max(0, level)) * 41;
/** inner half-width of the glass at height y. */
const halfWidthAt = (y) => {
  const t = (y - GLASS_TOP) / (GLASS_BOTTOM - GLASS_TOP);
  return 17 - 4 * t - 1.4;
};

export function GlassArt({ size = 40, level = 0.7, className = "" }) {
  const y = waterY(level);
  const id = `glass${useId().replace(/:/g, "")}`;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8DBBFF" />
          <stop offset="1" stopColor="#2E5CF6" />
        </linearGradient>
        <clipPath id={`${id}-c`}>
          <path d={GLASS_OUTLINE} />
        </clipPath>
      </defs>
      <path d={GLASS_OUTLINE} fill="rgba(214,230,255,.16)" />
      <g clipPath={`url(#${id}-c)`}>
        <rect x="0" y={y} width="64" height={64 - y} fill={`url(#${id}-w)`} />
        <ellipse cx="32" cy={y} rx={halfWidthAt(y)} ry="2.3" fill="#BCD7FF" />
        <circle cx="27" cy={Math.min(52, y + 10)} r="1.5" fill="#FFFFFF" opacity=".55" />
        <circle cx="36" cy={Math.min(53, y + 17)} r="1.1" fill="#FFFFFF" opacity=".45" />
      </g>
      <path d={GLASS_OUTLINE} fill="none" stroke="#E6EFFF" strokeWidth="2.2" strokeLinejoin="round" />
      <path d={GLASS_HIGHLIGHT} stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}

export function drawGlass(g, x, y0, size, level) {
  g.save();
  g.translate(x, y0);
  g.scale(size / 64, size / 64);
  const outline = new Path2D(GLASS_OUTLINE);
  g.fillStyle = "rgba(214,230,255,.16)";
  g.fill(outline);
  g.save();
  g.clip(outline);
  const y = waterY(level);
  const grad = g.createLinearGradient(0, y, 0, 64);
  grad.addColorStop(0, "#8DBBFF");
  grad.addColorStop(1, "#2E5CF6");
  g.fillStyle = grad;
  g.fillRect(0, y, 64, 64 - y);
  g.fillStyle = "#BCD7FF";
  g.beginPath();
  g.ellipse(32, y, halfWidthAt(y), 2.3, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.55)";
  g.beginPath();
  g.arc(27, Math.min(52, y + 10), 1.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.45)";
  g.beginPath();
  g.arc(36, Math.min(53, y + 17), 1.1, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.lineJoin = "round";
  g.lineCap = "round";
  g.lineWidth = 2.2;
  g.strokeStyle = "#E6EFFF";
  g.stroke(outline);
  g.globalAlpha = 0.55;
  g.strokeStyle = "#FFFFFF";
  g.stroke(new Path2D(GLASS_HIGHLIGHT));
  g.restore();
}

/* ─── running shoe (side view, facing right) ──────────────────────────── */
const SHOE = [
  { d: "M6 45.5 L6.4 48.5 Q7 52 12 52 H54 Q60.6 52 61 47 L60.6 45.5 Z", fill: "#AEB6CF" }, // outsole
  { d: "M6.4 45.5 L7.6 38 H40 Q50.5 38.4 56.2 40.4 Q61 42.2 60.6 45.5 Z", fill: "#FFFFFF" }, // midsole
  { d: "M7.6 38 L9 24 Q10 17.6 16.2 18.4 L22.4 19.4 Q25.4 24.2 30.4 27 L43.4 31.4 Q53.4 34.4 56.2 40.4 Q50.5 38.4 40 38 Z", fill: "#F0A84B" }, // upper
  { d: "M43.4 31.4 Q53.4 34.4 56.2 40.4 Q50.5 38.4 44.4 38.1 Q46.2 34.2 43.4 31.4 Z", fill: "#D9822A" }, // toe cap
  { d: "M9.6 22.2 Q11 17.4 16.2 18.4 L22.4 19.4 Q19 21.6 15 22.6 Q12 23.2 9.6 22.2 Z", fill: "#F8CF94" }, // collar
  { d: "M8.4 27 L9.4 20.6 L12.6 21 L11.6 27.6 Z", fill: "#17C98F" }, // heel tab
  { d: "M13 33.6 C20 30.2 27 31.6 33.4 35.2", stroke: "#FFF1DA", width: 2.4 }, // side stripe
  { d: "M23.6 22.6 L27.6 20.6 M26.6 25 L30.6 23 M29.6 27.4 L33.6 25.4", stroke: "#FFFFFF", width: 2 }, // laces
  { d: "M14 48.6 H20 M25 48.6 H31 M36 48.6 H42 M47 48.6 H53", stroke: "#8A93B0", width: 1.6 }, // tread
];

export function ShoeArt({ size = 40, className = "" }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {SHOE.map((p, i) =>
        p.fill ? (
          <path key={i} d={p.d} fill={p.fill} />
        ) : (
          <path key={i} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.width} strokeLinecap="round" />
        ),
      )}
    </svg>
  );
}

export function drawShoe(g, x, y, size) {
  g.save();
  g.translate(x, y);
  g.scale(size / 64, size / 64);
  g.lineCap = "round";
  for (const p of SHOE) {
    const path = new Path2D(p.d);
    if (p.fill) {
      g.fillStyle = p.fill;
      g.fill(path);
    } else {
      g.strokeStyle = p.stroke;
      g.lineWidth = p.width;
      g.stroke(path);
    }
  }
  g.restore();
}

/* ─── meal: the thali, framed in a circle ─────────────────────────────── */
export function MealArt({ size = 40, className = "" }) {
  return (
    <span className={`art-meal ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <img src={thali} alt="" />
    </span>
  );
}

/** Draws the thali photo inside a circle of radius r centred on (cx, cy). */
export function drawMeal(g, img, cx, cy, r) {
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.clip();
  const bg = g.createRadialGradient(cx, cy - r * 0.15, r * 0.1, cx, cy, r * 1.05);
  bg.addColorStop(0, "#F3F5FB");
  bg.addColorStop(1, "#C9D0E6");
  g.fillStyle = bg;
  g.fillRect(cx - r, cy - r, r * 2, r * 2);
  if (img) {
    const w = r * 2.34;
    const h = (w * img.height) / img.width;
    g.drawImage(img, cx - w / 2, cy - h * 0.56, w, h);
  }
  g.restore();
}
