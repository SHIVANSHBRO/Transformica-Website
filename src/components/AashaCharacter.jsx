import { useId } from "react";

/**
 * Aasha, Transformica's AI coach, as a friendly, fit character.
 *
 * Her face is the app's own avatar (D:\TRansformica App\app\src\components\
 * AashaOrb.tsx): same face, hair colour, cheeks and gold earrings, on the
 * same blue → green circle, so members meet the same person in the app and on
 * the site. Here she's half-body, with her hair tied up, in a training top,
 * waving, with a watch on her wrist.
 *
 * mode: "wave" (waves now and then) | "talk" (mouth moves, for chat) | "idle"
 * Motion is CSS only and switches off for "reduce motion".
 */
const SKIN = "#EEBB92";
const SKIN_SHADE = "#E0A276";
const HAIR = "#3B2B44";
const HAIR_HI = "#5C4468";
const INK = "#332B47";

export function AashaCharacter({ size = 240, mode = "wave", className = "", label = "Aasha, Transformica's AI coach" }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={`tx-aasha tx-aasha--${mode} ${className}`}
      width={size}
      height={(size * 300) / 260}
      viewBox="0 0 260 300"
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0.15" y1="0.1" x2="0.9" y2="1">
          <stop offset="0" stopColor="#8FB5FF" />
          <stop offset="0.55" stopColor="#2E5CF6" />
          <stop offset="1" stopColor="#17C98F" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.35" cy="0.25" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
          <stop offset="0.6" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7F9FF" />
          <stop offset="1" stopColor="#DCE4FA" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx="130" cy="160" r="122" />
          {/* the waving hand may rise past the circle */}
          <rect x="10" y="24" width="90" height="120" rx="40" />
        </clipPath>
      </defs>

      <circle cx="130" cy="160" r="122" fill={`url(#${id}-bg)`} />
      <circle cx="130" cy="160" r="122" fill={`url(#${id}-glow)`} />

      <g clipPath={`url(#${id}-clip)`}>
        <g className="tx-aasha__breathe">
        <g className="tx-aasha__body">
          {/* resting arm (her left) */}
          <path d="M184 202 C178 190 182 188 180 190" stroke="none" fill="none" />
          <path d="M180 190 C192 212 196 246 194 300" stroke={SKIN_SHADE} strokeWidth="24" strokeLinecap="round" fill="none" />
          <path d="M176 182 C182 190 186 198 188 206" stroke="#1D2442" strokeWidth="28" strokeLinecap="round" fill="none" />
          {/* torso: fitted training top with raglan sleeves */}
          <path
            d="M117 154 C104 156 90 162 82 172 C72 184 72 208 74 234 C76 256 78 280 80 304 L180 304 C182 280 184 256 186 234 C188 208 188 184 178 172 C170 162 156 156 143 154 Z"
            fill={`url(#${id}-top)`}
          />
          <path d="M117 154 C104 156 90 162 82 172 C77 178 74 186 73 196 L100 202 C102 186 108 170 117 162 Z" fill="#1D2442" />
          <path d="M143 154 C156 156 170 162 178 172 C183 178 186 186 187 196 L160 202 C158 186 152 170 143 162 Z" fill="#1D2442" />
          <path d="M100 202 C102 186 108 170 117 162" stroke="#17C98F" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M160 202 C158 186 152 170 143 162" stroke="#17C98F" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          {/* neckline */}
          <path d="M117 154 C120 171 140 171 143 154 Z" fill={SKIN_SHADE} />
          {/* small Ti mark on the chest */}
          <path d="M146 214 h11 M151.5 214 v10 M160 224 l5 -10" stroke="#2E5CF6" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <circle cx="166.5" cy="211" r="2" fill="#17C98F" />

          {/* waving arm (her right): upper arm, then forearm + hand that wave */}
          {mode === "wave" ? (
          <>
          <path d="M86 180 C74 166 64 152 58 140" stroke={SKIN} strokeWidth="22" strokeLinecap="round" fill="none" />
          <path d="M88 180 C82 172 78 166 75 160" stroke="#1D2442" strokeWidth="27" strokeLinecap="round" fill="none" />
          <g className="tx-aasha__forearm">
            <path d="M58 142 C52 124 48 108 46 92" stroke={SKIN} strokeWidth="19" strokeLinecap="round" fill="none" />
            {/* watch */}
            <path d="M44 111 l20 -3" stroke="#0E1330" strokeWidth="9" strokeLinecap="round" />
            <rect x="48" y="104" width="10" height="9" rx="2.5" fill="#17C98F" transform="rotate(-8 53 108)" />
            {/* open hand */}
            <ellipse cx="44" cy="78" rx="14" ry="17" fill={SKIN} transform="rotate(-8 44 78)" />
            <path d="M33 66 v-12 M40 62 v-15 M47 62 v-15 M54 66 v-12" stroke={SKIN} strokeWidth="7" strokeLinecap="round" />
            <path d="M58 84 l8 -9" stroke={SKIN} strokeWidth="7" strokeLinecap="round" />
            <path d="M37 70 v-4 M44 68 v-5 M51 70 v-4" stroke={SKIN_SHADE} strokeWidth="1.4" strokeLinecap="round" />
          </g>
          </>
          ) : (
            <>
              <path d="M80 190 C68 212 64 246 66 300" stroke={SKIN} strokeWidth="24" strokeLinecap="round" fill="none" />
              <path d="M84 182 C78 190 74 198 72 206" stroke="#1D2442" strokeWidth="28" strokeLinecap="round" fill="none" />
            </>
          )}
        </g>

        {/* head: the app avatar's face, scaled up, hair tied back */}
        <g className="tx-aasha__head" transform="translate(45 17) scale(1.7)">
          {/* ponytail + mint hair tie */}
          <path d="M66 24 C82 20 92 34 88 52 C86 62 80 70 74 74 C78 62 78 48 70 38 Z" fill={HAIR} />
          <path d="M72 30 C80 32 85 40 84 50" stroke={HAIR_HI} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6" />
          <rect x="64" y="22" width="9" height="7" rx="3" fill="#17C98F" transform="rotate(-30 68 25)" />
          {/* hair behind the head */}
          <ellipse cx="50" cy="40" rx="29" ry="27" fill={HAIR} />
          {/* neck */}
          <path d="M42 66 h16 v10 c0 5 -16 5 -16 0 Z" fill={SKIN_SHADE} />
          {/* ears + earrings */}
          <circle cx="26" cy="53" r="5" fill={SKIN} />
          <circle cx="74" cy="53" r="5" fill={SKIN} />
          <circle cx="26" cy="59" r="1.7" fill="#F2C14E" />
          <circle cx="74" cy="59" r="1.7" fill="#F2C14E" />
          {/* face */}
          <ellipse cx="50" cy="51" rx="24" ry="28" fill={SKIN} />
          <circle cx="37" cy="58" r="5" fill="#F58BA0" opacity="0.4" />
          <circle cx="63" cy="58" r="5" fill="#F58BA0" opacity="0.4" />
          {/* hairline, pulled back */}
          <path d="M25 46 C24 28 38 19 50 19 C62 19 76 28 75 46 C71 35 61 30 50 31 C39 30 29 35 25 46 Z" fill={HAIR} />
          <path d="M50 31 C43 30 36 33 31 41" stroke={HAIR_HI} strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.6" />
          {/* brows */}
          <path d="M35 43.5 Q41 40.5 47 43" stroke={HAIR} strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M53 43 Q59 40.5 65 43.5" stroke={HAIR} strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* eyes (blink) */}
          <g className="tx-aasha__eyes">
            <ellipse cx="41" cy="51" rx="3.7" ry="4.4" fill={INK} />
            <ellipse cx="59" cy="51" rx="3.7" ry="4.4" fill={INK} />
            <circle cx="42.4" cy="49.6" r="1.1" fill="#FFFFFF" />
            <circle cx="60.4" cy="49.6" r="1.1" fill="#FFFFFF" />
            <path d="M37 49.5 l-2 -1.5" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M63 49.5 l2 -1.5" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          </g>
          {/* nose */}
          <path d="M50 53 v4 q-2 1.4 -3 1.8" stroke="#D69A6E" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          {/* mouth: smile, and an open shape used while talking */}
          <g className="tx-aasha__smile">
            <path d="M43 62.5 Q50 60.5 57 62.5 Q53 67 50 67 Q47 67 43 62.5 Z" fill="#C65C72" />
            <path d="M43 62.5 Q50 63.5 57 62.5" stroke="#A6485E" strokeWidth="0.9" fill="none" />
          </g>
          <g className="tx-aasha__open">
            <path d="M44 61.5 Q50 60 56 61.5 Q55 69 50 69 Q45 69 44 61.5 Z" fill="#A6485E" />
            <path d="M46 62.4 Q50 61.6 54 62.4 L53.6 63.6 Q50 63 46.4 63.6 Z" fill="#FFFFFF" />
          </g>
        </g>
        </g>
      </g>
    </svg>
  );
}
