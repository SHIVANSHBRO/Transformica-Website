import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { AashaCharacter } from "../components/AashaCharacter.jsx";

// Internal review page (open the site with #design). Shows the colour tokens,
// type scale and every key state on both surfaces. Not linked from the site.

const SWATCHES = [
  { name: "Ink", hex: "#0E1330", role: "Text, navy sections (the logo's T)", dark: true },
  { name: "Abyss", hex: "#080B1A", role: "Deepest stage behind 3D", dark: true },
  { name: "Field", hex: "#F5F6FB", role: "Light reading sections" },
  { name: "Signal Blue", hex: "#2E5CF6", role: "Every main button and link (the logo's i)", dark: true },
  { name: "Aasha Mint", hex: "#17C98F", role: "Progress, Aasha, the logo's dot. Never small text on light" },
  { name: "Ember", hex: "#F0A84B", role: "The Move ring only" },
];

const TYPE = [
  { label: "Display (.tx-h1), Sora 600", className: "tx-h1", text: "Coach-made plans" },
  { label: "Heading (.tx-h2), Sora 600", className: "tx-h2", text: "Real results, real members" },
  { label: "Subheading (.tx-h3), Sora 600", className: "tx-h3", text: "Your coach adjusts the plan every week" },
  { label: "Lede (.tx-lede), Manrope 400", className: "tx-lede", style: { color: "var(--tx-slate)" }, text: "A real coach builds your meals and workouts around your food and your schedule." },
  { label: "Small, Manrope 500", style: { font: "500 14px/1.5 var(--tx-font-body)" }, text: "Free, takes two minutes, no sign-up." },
];

function Section({ title, onInk, children }) {
  return (
    <section
      className={onInk ? "tx-on-ink" : ""}
      style={{
        padding: "40px var(--tx-gutter)",
        background: onInk ? "var(--tx-ink)" : "var(--tx-field)",
        color: onInk ? "var(--tx-on-ink)" : "var(--tx-ink)",
        fontFamily: "var(--tx-font-body)",
      }}
    >
      <div style={{ maxWidth: "var(--tx-max)", margin: "0 auto" }}>
        <h2 style={{ font: "700 22px/1.2 var(--tx-font-display)", letterSpacing: "-0.02em", margin: "0 0 24px" }}>{title}</h2>
        {children}
      </div>
    </section>
  );
}

function KeyRow({ onInk }) {
  const secondary = onInk ? "ink" : "light";
  return (
    <div style={{ display: "grid", gap: 22 }}>
      {[
        ["Default", {}],
        ["Pressed", { "data-pressed": "true" }],
        ["Disabled", { disabled: true }],
      ].map(([label, props]) => (
        <div key={label} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
          <span style={{ width: 80, fontSize: 14, fontWeight: 600, color: onInk ? "var(--tx-mist)" : "var(--tx-slate)" }}>{label}</span>
          <Key size="lg" {...props}>Take the 2-minute test</Key>
          <Key size="lg" variant={secondary} {...props}>
            <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
            Talk to a coach
          </Key>
          <Key size="sm" {...props}>Take the test</Key>
          <Key variant={secondary} iconOnly aria-label="Talk to a coach on WhatsApp" {...props}>
            <MessageCircle size={22} className="tx-wa-glyph" aria-hidden="true" />
          </Key>
        </div>
      ))}
    </div>
  );
}

export default function DesignPreview() {
  const [picked, setPicked] = useState(1);
  const options = ["Never", "1–2 times a week", "3–4 times a week", "5 or more times a week"];

  return (
    <main id="main" style={{ paddingTop: "var(--tx-nav-h)", background: "var(--tx-field)" }}>
      <Section title="Colours">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
          {SWATCHES.map((s) => (
            <figure key={s.hex} style={{ margin: 0, background: "#fff", borderRadius: "var(--tx-r-md)", border: "1px solid var(--tx-line)", overflow: "hidden" }}>
              <div style={{ height: 96, background: s.hex, borderBottom: "1px solid var(--tx-line)" }} />
              <figcaption style={{ padding: "12px 14px 16px" }}>
                <div style={{ font: "700 16px/1.2 var(--tx-font-display)" }}>{s.name}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--tx-slate)", margin: "4px 0 6px" }}>{s.hex}</div>
                <div style={{ fontSize: 13, lineHeight: 1.45, color: "var(--tx-slate)" }}>{s.role}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section title="Aasha" onInk>
        <div id="aasha-preview" style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 40 }}>
          {[["wave", 300], ["talk", 200], ["idle", 120], ["idle", 56]].map(([mode, size], i) => (
            <figure key={i} style={{ margin: 0 }}>
              <AashaCharacter mode={mode} size={size} />
              <figcaption style={{ marginTop: 10, fontSize: 13, color: "var(--tx-mist)" }}>{mode}, {size}px</figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section title="Type">
        <div style={{ display: "grid", gap: 22 }}>
          {TYPE.map((t) => (
            <div key={t.label}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--tx-slate)", marginBottom: 6 }}>{t.label}</div>
              <div className={t.className} style={t.style}>{t.text}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Keys on navy" onInk>
        <KeyRow onInk />
      </Section>

      <Section title="Keys on light">
        <KeyRow />
      </Section>

      <Section title="Answer keys (fitness test)" onInk>
        <div role="radiogroup" aria-label="How often do you exercise now?" style={{ display: "grid", gap: 14, maxWidth: 560 }}>
          {options.map((opt, i) => (
            <button
              key={opt}
              type="button"
              role="radio"
              aria-checked={picked === i}
              className="tx-choice"
              onClick={() => setPicked(i)}
            >
              <span className="tx-choice__kbd" aria-hidden="true">{i + 1}</span>
              {opt}
            </button>
          ))}
        </div>
      </Section>
    </main>
  );
}
