import { useId } from "react";

/**
 * Drawn stand-ins for products without a photo: a tub, jar or bottle by
 * category, labelled with what it is rather than a brand, so it reads as an
 * illustration. The band on the label takes the colour of the chosen flavour.
 * The 3D shelf (three/ShelfScene.jsx) uses the same colours and names.
 */
export const PACKS = {
  "Whey Protein": { lines: ["Whey", "protein"], color: "#2E5CF6", deep: "#1B3BB4", w: 116, h: 134, lid: 26 },
  Creatine: { lines: ["Creatine"], color: "#14B985", deep: "#0B7A57", w: 104, h: 86, lid: 24 },
  "Pre Workout": { lines: ["Pre-", "workout"], color: "#F08A3C", deep: "#A9500F", w: 96, h: 108, lid: 24 },
  "Multi Vitamins": { lines: ["Multi-", "vitamins"], color: "#6BA539", deep: "#3F6A1B", w: 78, h: 116, lid: 26, neck: 0.72 },
  Peptides: { lines: ["Peptides"], color: "#8566E8", deep: "#4F35A6", w: 108, h: 100, lid: 22 },
  Others: { lines: ["Everyday", "extras"], color: "#4B78A8", deep: "#28486B", w: 74, h: 108, lid: 24, neck: 0.72 },
};

const FLAVOURS = [
  [/cookie/i, "#8D93A8"],
  [/choc|mocha|caf/i, "#7A4A30"],
  [/vanilla|unflav|powder/i, "#F4E3AE"],
  [/blue|icy|razz/i, "#4DB4FF"],
  [/watermelon|punch|cherry|bomb/i, "#FF5468"],
  [/strawberry|berry|pixie|birthday/i, "#FF7FA6"],
  [/mango|peach|tropical|orange/i, "#FFAE34"],
  [/banana|lemon|pine/i, "#FFDC4E"],
  [/caramel|cinnamon/i, "#D49450"],
  [/grape/i, "#A06BE0"],
  [/apple|lime|kiwi|mint/i, "#8FD14F"],
];
export const flavourColor = (f) => (f ? FLAVOURS.find(([re]) => re.test(f))?.[1] : undefined);

/** 0 to 1, always the same for the same text. */
const vary = (s, k) => {
  let h = k * 7919;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % 101) / 100;
};

/** `seed` (a product's id) gives each product its own proportions. */
export function ProductArt({ category, flavour, seed = "", className = "" }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const p = PACKS[category] ?? PACKS.Others;
  const { lid, neck = 1 } = p;
  const w = Math.round(p.w * (seed ? 0.9 + vary(seed, 1) * 0.16 : 1));
  const h = Math.round(p.h * (seed ? 0.86 + vary(seed, 2) * 0.16 : 1));
  const x = 100 - w / 2;
  const bottom = 172;
  const top = bottom - h;
  const e = w * 0.075; // how much the round edges curve
  const shoulder = neck < 1 ? 18 : 5;
  const nw = w * neck;
  const nx = 100 - nw / 2;
  const l1 = top + shoulder + h * 0.1;
  const l2 = bottom - h * 0.1;
  const band = flavourColor(flavour) ?? "#FFFFFF";
  const arc = (y, dir) => (dir ? `A ${w / 2} ${e} 0 0 0 ${x + w} ${y}` : `A ${w / 2} ${e} 0 0 1 ${x} ${y}`);
  const body = `M ${nx} ${top} L ${nx} ${top + 2} C ${nx} ${top + shoulder * 0.7} ${x} ${top + shoulder * 0.5} ${x} ${top + shoulder} L ${x} ${bottom - 6} Q ${x} ${bottom} ${x + 6} ${bottom + 1.5} A ${w / 2} ${e} 0 0 0 ${x + w - 6} ${bottom + 1.5} Q ${x + w} ${bottom} ${x + w} ${bottom - 6} L ${x + w} ${top + shoulder} C ${x + w} ${top + shoulder * 0.5} ${nx + nw} ${top + shoulder * 0.7} ${nx + nw} ${top + 2} L ${nx + nw} ${top} Z`;
  const label = `M ${x} ${l1} ${arc(l1, 1)} L ${x + w} ${l2} ${arc(l2, 0)} Z`;
  const size = Math.min(23, (w * 1.55) / Math.max(...p.lines.map((l) => l.length)));
  const mid = l1 + (l2 - l1) * 0.4;

  return (
    <svg viewBox="0 0 200 190" className={`pa ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="1">
          <stop offset="0" stopColor="#05081A" stopOpacity=".5" />
          <stop offset=".16" stopColor="#05081A" stopOpacity=".08" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".36" />
          <stop offset=".4" stopColor="#fff" stopOpacity=".04" />
          <stop offset=".72" stopColor="#05081A" stopOpacity=".06" />
          <stop offset="1" stopColor="#05081A" stopOpacity=".56" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={p.color} />
          <stop offset="1" stopColor={p.deep} />
        </linearGradient>
        <pattern id={`${id}r`} width="4" height="10" patternUnits="userSpaceOnUse">
          <rect width="1.5" height="10" fill="#fff" opacity=".16" />
        </pattern>
        <clipPath id={`${id}c`}>
          <path d={label} />
        </clipPath>
      </defs>
      <ellipse cx="100" cy={bottom + 5} rx={w * 0.62} ry="7" fill="#0E1330" opacity=".18" />
      <g className="pa__pack">
        <path d={body} fill="#161D42" />
        <path d={label} fill={`url(#${id}l)`} />
        <g clipPath={`url(#${id}c)`}>
          <path className="pa__band" d={`M ${x} ${l2 - 20} C ${x + w * 0.3} ${l2 - 36} ${x + w * 0.62} ${l2 + 2} ${x + w} ${l2 - 22} V ${l2 + 20} H ${x} Z`} style={{ fill: band }} />
        </g>
        <text x="100" y={mid - (p.lines.length - 1) * size * 0.52} textAnchor="middle" fill="#fff" style={{ font: `600 ${size}px var(--tx-font-display)`, letterSpacing: "-.02em" }}>
          {p.lines.map((l, i) => (
            <tspan key={l} x="100" dy={i ? size * 1.08 : size * 0.36}>
              {l}
            </tspan>
          ))}
        </text>
        <path d={body} fill={`url(#${id}s)`} />
        <g className="pa__lid">
          <path d={`M ${nx - 4} ${top - lid + 7} V ${top - 3} A ${nw / 2 + 4} ${e} 0 0 0 ${nx + nw + 4} ${top - 3} V ${top - lid + 7} Z`} fill="#0C1131" />
          <path d={`M ${nx - 4} ${top - lid + 7} V ${top - 3} A ${nw / 2 + 4} ${e} 0 0 0 ${nx + nw + 4} ${top - 3} V ${top - lid + 7} Z`} fill={`url(#${id}r)`} />
          <path d={`M ${nx - 4} ${top - lid + 7} V ${top - 3} A ${nw / 2 + 4} ${e} 0 0 0 ${nx + nw + 4} ${top - 3} V ${top - lid + 7} Z`} fill={`url(#${id}s)`} opacity=".8" />
          <ellipse cx="100" cy={top - lid + 7} rx={nw / 2 + 4} ry={e} fill="#2A3467" />
          <ellipse cx="100" cy={top - lid + 7} rx={nw / 2 - 3} ry={e * 0.7} fill="#1C2550" />
        </g>
      </g>
    </svg>
  );
}
