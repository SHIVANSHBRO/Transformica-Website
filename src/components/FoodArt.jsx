// Small drawings of Indian food: rotis, katoris, glasses. The protein
// calculator puts them on its tray, and a recipe without a photo is drawn with
// them. kind + colour come from the data (portions.js, content/recipes).
const steel = { rim: "#C3CADA", body: "#DCE1EC", dark: "#A9B2C7", lite: "#F4F6FB" };

const Garnish = ({ y = 28, rx = 15, ry = 4.4, c = "#4F9A46" }) =>
  [[-0.7, 0.1], [-0.2, -0.6], [0.25, 0.5], [0.7, -0.2], [-0.35, 0.75]].map(([a, b], i) => (
    <ellipse key={i} cx={32 + a * rx} cy={y + b * ry} rx="2.1" ry="1.2" fill={c} transform={`rotate(${i * 37} ${32 + a * rx} ${y + b * ry})`} />
  ));

const DRAW = {
  bowl: (c, extra) => (
    <>
      <path d="M8 27C8 44 18 54 32 54S56 44 56 27Z" fill={steel.body} />
      <path d="M40 52.6C50 49 56 40 56 27H49C49 40 46 48 40 52.6Z" fill={steel.dark} opacity=".5" />
      <path d="M13 34C15 42 19 47 24 49.6" fill="none" stroke={steel.lite} strokeWidth="2.6" strokeLinecap="round" />
      <ellipse cx="32" cy="27" rx="25" ry="9.4" fill={steel.rim} />
      <ellipse cx="32" cy="27" rx="22.4" ry="7.7" fill={steel.dark} />
      <ellipse cx="32" cy="28.2" rx="21.4" ry="6.6" fill={c} />
      <ellipse cx="26" cy="26.6" rx="11" ry="2.4" fill="#fff" opacity=".22" />
      {extra === "meat" && [[24, 27], [34, 25.4], [41, 29], [30, 30.6]].map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x} cy={y + 0.9} rx="5" ry="2.9" fill="#000" opacity=".18" />
          <ellipse cx={x} cy={y} rx="4.8" ry="2.7" fill={c} />
          <ellipse cx={x - 1} cy={y - 0.8} rx="2.6" ry="1" fill="#fff" opacity=".3" />
        </g>
      ))}
      {!/^#F[A-F0-9]F[A-F0-9]/i.test(c) && c !== "#FFFFFF" && <Garnish />}
    </>
  ),
  plate: (c) => (
    <>
      <ellipse cx="32" cy="42" rx="29" ry="10" fill={steel.dark} opacity=".55" />
      <ellipse cx="32" cy="39" rx="29" ry="10.4" fill={steel.rim} />
      <ellipse cx="32" cy="38.4" rx="24" ry="7.8" fill={steel.lite} />
      <path d="M12 38C13 27 22 20 32 20S51 27 52 38C46 44 18 44 12 38Z" fill={c} />
      <path d="M17 33C19 27 25 23.4 31 23" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".5" />
      <Garnish y={31} rx={14} ry={7} />
      {[[25, 36], [38, 27], [40, 36], [30, 27]].map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="2.1" ry="1.6" fill="#B06A35" />
      ))}
    </>
  ),
  roti: (c = "#E6BE85") => (
    <>
      <ellipse cx="32" cy="43" rx="26" ry="11.4" fill="#000" opacity=".12" />
      <ellipse cx="32" cy="39" rx="26" ry="11.4" fill={c} />
      <ellipse cx="32" cy="39" rx="26" ry="11.4" fill="#5B3413" opacity=".22" />
      <ellipse cx="32" cy="35" rx="26" ry="11.4" fill={c} />
      <ellipse cx="29" cy="32.6" rx="18" ry="6" fill="#fff" opacity=".2" />
      {[[20, 33, 3.2], [31, 39, 2.6], [40, 32, 3.6], [45, 38, 2], [27, 29, 2], [36, 28.4, 1.6], [16, 38, 1.8]].map(([x, y, r]) => (
        <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.5} fill="#8A4B1C" opacity=".62" />
      ))}
    </>
  ),
  chilla: (c) => (
    <>
      <path d="M5 42A27 22 0 0 1 59 42Z" fill="#000" opacity=".12" transform="translate(0 4)" />
      <path d="M5 42A27 23 0 0 1 59 42Q32 50 5 42Z" fill={c} />
      <path d="M5 42Q32 50 59 42Q58 46.4 32 48.4T5 42Z" fill="#8A5A14" opacity=".45" />
      <path d="M14 34C17 27 23 23.4 30 22.6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".45" />
      {[[20, 36, "#4F9A46"], [30, 29, "#C4442E"], [40, 34, "#4F9A46"], [47, 38, "#C4442E"], [32, 39, "#8A4B1C"], [25, 31, "#8A4B1C"], [42, 28, "#4F9A46"]].map(([x, y, f]) => (
        <ellipse key={x} cx={x} cy={y} rx="2.2" ry="1.4" fill={f} opacity=".85" />
      ))}
    </>
  ),
  dosa: () => (
    <>
      <ellipse cx="32" cy="46" rx="29" ry="6" fill="#000" opacity=".12" />
      <path d="M4 36C4 28 10 24 16 24H52C58 24 60 29 60 34S58 45 52 45H14C8 45 4 42 4 36Z" fill="#DE9E4A" />
      <path d="M10 28C20 25 40 25 56 28" fill="none" stroke="#F6D79B" strokeWidth="3" strokeLinecap="round" />
      <path d="M14 45C7 44 6 32 14 30C20 29 21 38 16 40" fill="none" stroke="#9A5C1C" strokeWidth="2.4" strokeLinecap="round" />
      {[[28, 34], [38, 38], [48, 33], [33, 40], [44, 41]].map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="3" ry="1.4" fill="#A8641F" opacity=".5" />
      ))}
    </>
  ),
  idli: () => (
    <>
      <ellipse cx="32" cy="46" rx="25" ry="7" fill="#000" opacity=".12" />
      <path d="M7 38C7 29 18 25 32 25S57 29 57 38 46 48 32 48 7 46 7 38Z" fill="#E7E3D6" />
      <ellipse cx="32" cy="34.4" rx="23" ry="9.6" fill="#FFFEF8" />
      {[[24, 33], [33, 37], [41, 32], [30, 30]].map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="1.2" ry=".7" fill="#CFC9B6" />
      ))}
    </>
  ),
  bread: () => (
    <>
      <path d="M12 26C6 24 7 12 18 12H46C57 12 58 24 52 26V50C52 53 50 54 48 54H16C14 54 12 53 12 50Z" fill="#8C5526" />
      <path d="M16 26C10 23 12 16 20 16H44C52 16 54 23 48 26V48C48 50 47 50 46 50H18C17 50 16 50 16 48Z" fill="#D9A668" />
      {[[24, 26], [36, 22], [40, 34], [26, 40], [33, 32], [38, 44]].map(([x, y]) => (
        <ellipse key={x + y} cx={x} cy={y} rx="1.8" ry="1.1" fill="#8C5526" opacity=".55" />
      ))}
    </>
  ),
  glass: (c) => (
    <>
      <ellipse cx="32" cy="57" rx="14" ry="3" fill="#000" opacity=".12" />
      <path d="M16 9H48L44 55C44 57 42 58 40 58H24C22 58 20 57 20 55Z" fill="#DDE6F6" opacity=".85" />
      <path d="M17.3 20H46.7L43.6 53.4C43.5 55 42 56 40 56H24C22 56 20.5 55 20.4 53.4Z" fill={c} />
      <ellipse cx="32" cy="20" rx="14.7" ry="3.6" fill={c} />
      <ellipse cx="32" cy="20" rx="14.7" ry="3.6" fill="#8FA0C8" opacity=".22" />
      <ellipse cx="32" cy="9.6" rx="16" ry="3.8" fill="none" stroke="#B4C2DE" strokeWidth="1.8" />
      <path d="M22 26L24 50" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".75" />
    </>
  ),
  cubes: (c) => (
    <>
      <ellipse cx="32" cy="51" rx="25" ry="6" fill="#000" opacity=".12" />
      {[[20, 34], [44, 35], [32, 18]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M-12 0L0 -6.4L12 0L0 6.4Z" fill={c} />
          <path d="M-12 0L0 6.4V19L-12 12Z" fill={c} />
          <path d="M-12 0L0 6.4V19L-12 12Z" fill="#9C7A3E" opacity=".2" />
          <path d="M12 0L0 6.4V19L12 12Z" fill={c} />
          <path d="M12 0L0 6.4V19L12 12Z" fill="#7C5A24" opacity=".36" />
          <path d="M-7 1.4L2 -3.4" stroke="#C98A3E" strokeWidth="1.8" strokeLinecap="round" opacity=".7" />
        </g>
      ))}
    </>
  ),
  egg: () => (
    <>
      <ellipse cx="32" cy="51" rx="19" ry="5" fill="#000" opacity=".12" />
      <path d="M32 9C43 9 51 24 51 35S43 53 32 53 13 46 13 35 21 9 32 9Z" fill="#E3E1D8" />
      <path d="M31 11C41 11 48 25 48 34.6S41 50 31 50 14.6 44 14.6 34.6 21 11 31 11Z" fill="#FFFFFF" />
      <circle cx="31" cy="35" r="9.6" fill="#F3A92B" />
      <ellipse cx="28" cy="31.6" rx="3.6" ry="2.4" fill="#FFE08A" />
    </>
  ),
  leg: (c) => (
    <>
      <ellipse cx="33" cy="50" rx="23" ry="6" fill="#000" opacity=".12" />
      <path d="M8 34C8 22 20 13 35 13S58 21 58 32 48 48 34 48 8 46 8 34Z" fill={c} />
      <path d="M8 34C8 46 20 48 34 48S58 43 58 32C54 40 44 43 33 43S12 42 8 34Z" fill="#6B2F12" opacity=".4" />
      {[[20, 21, 15, 34], [30, 17, 26, 38], [41, 17, 38, 38], [50, 21, 49, 34]].map(([a, b, d, e]) => (
        <path key={a} d={`M${a} ${b}L${d} ${e}`} stroke="#5E2A10" strokeWidth="2.8" strokeLinecap="round" opacity=".6" />
      ))}
      <path d="M15 27C18 21 24 18 29 17" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".4" />
    </>
  ),
  fish: () => (
    <>
      <ellipse cx="32" cy="50" rx="24" ry="5" fill="#000" opacity=".12" />
      <path d="M4 32C12 18 26 15 38 20C44 23 47 27 49 30L60 20C61 28 61 36 60 45L49 35C46 40 42 44 36 46C24 50 11 45 4 32Z" fill="#8FA6B8" />
      <path d="M6 34C16 44 30 47 40 42C44 40 47 37 49 35L46 32C34 39 18 39 6 34Z" fill="#E6EDF2" />
      <path d="M17 24C20 29 20 36 17 41" fill="none" stroke="#5F7788" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="30" r="2" fill="#22303B" />
      {[[26, 26], [33, 25], [30, 31], [37, 31], [40, 27]].map(([x, y]) => (
        <path key={x} d={`M${x} ${y}q3 2.4 0 5`} fill="none" stroke="#6E8698" strokeWidth="1.6" strokeLinecap="round" />
      ))}
    </>
  ),
  nuts: (c) => (
    <>
      <ellipse cx="32" cy="49" rx="24" ry="6" fill="#000" opacity=".12" />
      {[[18, 42, -20], [32, 45, 10], [46, 41, 35], [24, 32, 30], [39, 32, -25], [31, 21, 5]].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <ellipse rx="9" ry="6.4" fill={c} />
          <path d="M-9 0A9 6.4 0 0 0 9 0A9 4 0 0 1 -9 0Z" fill="#000" opacity=".16" />
          <ellipse cx="-2.6" cy="-2.4" rx="4" ry="1.6" fill="#fff" opacity=".35" />
        </g>
      ))}
    </>
  ),
  scoop: () => (
    <>
      <ellipse cx="28" cy="52" rx="20" ry="4.6" fill="#000" opacity=".12" />
      <path d="M38 34L58 21C60 20 62 22 60 24L42 40Z" fill="#26304F" />
      <path d="M8 30H42L39 48C38.6 51 37 52 35 52H15C13 52 11.4 51 11 48Z" fill="#33406B" />
      <path d="M8 30C10 20 18 15 25 15S40 20 42 30Z" fill="#E9D8B8" />
      <path d="M14 25C16 20.6 20 18.4 24 18" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".7" />
      <ellipse cx="25" cy="30" rx="17" ry="3.6" fill="#D9C49C" />
      <path d="M14 35L16 47" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".25" />
    </>
  ),
};

export function FoodArt({ art = ["bowl", "#E8B93C"], size = 44, className = "" }) {
  const [kind, colour, extra] = art;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {(DRAW[kind] ?? DRAW.bowl)(colour ?? undefined, extra)}
    </svg>
  );
}
