// A drawn cover for each article topic, so a list of articles has pictures
// without anyone having to find them.
const ART = {
  "fat-loss": (
    <>
      <rect width="320" height="200" fill="#DCE6FF" />
      {[50, 90, 130].map((y) => <path key={y} d={`M28 ${y}H292`} stroke="#B9CBFB" strokeWidth="2" />)}
      <path d="M28 46C100 58 190 112 292 138" fill="none" stroke="#2E5CF6" strokeWidth="9" strokeLinecap="round" />
      <path d="M28 40L50 62L70 44L94 70L114 60L138 92L160 74L182 108L204 96L228 128L250 112L272 142L292 130" fill="none" stroke="#0E1330" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {[[28, 40], [70, 44], [114, 60], [160, 74], [204, 96], [250, 112], [292, 130]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5.5" fill="#fff" stroke="#0E1330" strokeWidth="3" />)}
    </>
  ),
  food: (
    <>
      <rect width="320" height="200" fill="#FFE39A" />
      <circle cx="160" cy="108" r="104" fill="#C5CCDC" /><circle cx="160" cy="106" r="96" fill="#EEF1F6" />
      <circle cx="122" cy="82" r="33" fill="#AAB4C9" /><circle cx="122" cy="81" r="28" fill="#E8B93C" />
      <circle cx="196" cy="76" r="33" fill="#AAB4C9" /><circle cx="196" cy="75" r="28" fill="#5E8E45" />
      {[[186, 68], [203, 66], [196, 82], [209, 80]].map(([x, y]) => <rect key={x} x={x - 5} y={y - 5} width="10" height="10" rx="2" fill="#FFF8E6" />)}
      <circle cx="160" cy="148" r="42" fill="#E6BE85" />
      {[[146, 138, 6], [170, 152, 7], [158, 166, 5], [178, 134, 4], [138, 156, 4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#8A4B1C" opacity=".6" />)}
    </>
  ),
  training: (
    <>
      <rect width="320" height="200" fill="#FFD6C2" />
      <path d="M0 158H320V200H0Z" fill="#F4B79C" />
      <ellipse cx="160" cy="160" rx="112" ry="11" fill="#7A2A10" opacity=".22" />
      <rect x="92" y="100" width="136" height="16" rx="8" fill="#7C86A6" />
      {[[62, 62, 92], [90, 48, 120], [208, 48, 120], [236, 62, 92]].map(([x, y, h]) => <rect key={x} x={x} y={y} width="24" height={h} rx="9" fill="#171D3D" />)}
      {[[67, 70, 40], [95, 56, 52], [213, 56, 52], [241, 70, 40]].map(([x, y, h]) => <rect key={x} x={x} y={y} width="5" height={h} rx="2.5" fill="#5A6594" />)}
    </>
  ),
  "womens-health": (
    <>
      <rect width="320" height="200" fill="#FBD5E3" />
      {Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
        const r = i < 5 ? 10 : i > 11 && i < 16 ? 9 : 6.5;
        return <circle key={i} cx={Math.round((160 + 74 * Math.cos(a)) * 10) / 10} cy={Math.round((100 + 74 * Math.sin(a)) * 10) / 10} r={r} fill={i < 5 ? "#A8305F" : i > 11 && i < 16 ? "#F29E38" : i < 12 ? "#E58CAE" : "#8E6AC4"} />;
      })}
      <circle cx="160" cy="100" r="40" fill="#fff" opacity=".55" />
    </>
  ),
  habits: (
    <>
      <rect width="320" height="200" fill="#1A2252" />
      <path d="M206 44A46 46 0 1 0 236 116A37 37 0 1 1 206 44Z" fill="#F6D98A" />
      {[[60, 48], [104, 84], [140, 36], [276, 40], [80, 122], [282, 96]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 2 ? 2.4 : 3.6} fill="#C9D3FB" />)}
      <path d="M0 160C60 138 120 150 170 158S270 142 320 156V200H0Z" fill="#2E3B86" />
      <path d="M0 178C80 162 200 182 320 170V200H0Z" fill="#4C5FC4" />
    </>
  ),
};

export function TopicArt({ topic, className = "" }) {
  return (
    <svg className={`ar-art ${className}`} viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {ART[topic] ?? ART.food}
    </svg>
  );
}
