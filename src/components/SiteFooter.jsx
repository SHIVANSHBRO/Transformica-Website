import { useRef } from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import counts from "virtual:counts";
import { BrandMark } from "./BrandMark.jsx";
import { Key } from "./Key.jsx";
import { COMPANY, OFFICES } from "../data/company.js";
import { GOAL_PAGES } from "../data/goalPages.js";
import { POPULAR } from "../data/guides.js";
import { EMAIL, PHONES, whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { PageLink } from "../lib/router.jsx";

const EXPLORE = [
  { label: "Plans and prices", to: "home", anchor: "pricing" },
  { label: "Member results", to: "home", anchor: "results" },
  { label: "The app", to: "app" },
  { label: "Supplements", to: "supplements" },
  { label: "Protein calculator", to: "protein-calculator" },
  { label: "Calorie calculator", to: "calorie-calculator" },
  counts.recipes > 0 && { label: "Recipes", to: "recipes" },
  counts.articles > 0 && { label: "Diet charts and guides", to: "articles" },
  { label: "About us", to: "about" },
  { label: "Common questions", to: "home", anchor: "faq" },
].filter(Boolean);

const RULES = [
  { label: "Contact us", to: "contact" },
  { label: "Cancellation and refunds", to: "refunds" },
  { label: "Delivery", to: "delivery" },
  { label: "Terms", to: "terms" },
  { label: "Privacy", to: "privacy" },
];

const WORD = [..."Transformıca"]; // the i has no dot of its own: the mint one is drawn on its key

/** The name as twelve keys that sink when they're pressed. Only for fun, so
 *  screen readers and the Tab key skip it. */
function KeyWord() {
  const row = useRef(null);
  const press = (e) => {
    const key = e.target.closest("[data-k]");
    if (!key || key.dataset.down) return;
    tapHaptic(6);
    key.dataset.down = "1";
    window.setTimeout(() => delete key.dataset.down, 170);
  };
  // sliding a mouse or finger along plays the whole row
  const slide = (e) => {
    if (e.pointerType === "mouse" || e.buttons) {
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-k]");
      if (under && under !== row.current.last) {
        row.current.last = under;
        press({ target: under });
      }
    }
  };
  return (
    <div className="foot-word" ref={row} aria-hidden="true" onPointerDown={press} onPointerMove={slide} onPointerLeave={() => (row.current.last = null)}>
      {WORD.map((c, i) => (
        <span key={i} className="foot-word__key" data-k={i}>
          <span>{c}</span>
        </span>
      ))}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="foot tx-on-ink">
      <div className="foot__in">
        <div className="foot__top">
          <div className="foot__brand">
            <BrandMark className="foot__mark" />
            <p className="foot__say">Diet and workout plans written by a real coach, around the food you already eat.</p>
            <Key variant="ink" href={whatsappLink("Hi Transformica, I'd like to know more about coaching.")} external>
              <MessageCircle size={19} className="tx-wa-glyph" aria-hidden="true" />
              Message us on WhatsApp
            </Key>
            <ul className="foot__reach">
              {PHONES.map((p) => (
                <li key={p}>
                  <a className="foot__link tx-num" href={`tel:${p.replace(/\s/g, "")}`}>
                    <Phone size={16} aria-hidden="true" />
                    {p}
                  </a>
                </li>
              ))}
              <li>
                <a className="foot__link" href={`mailto:${EMAIL}`}>
                  <Mail size={16} aria-hidden="true" />
                  {EMAIL}
                </a>
              </li>
            </ul>
          </div>

          <nav className="foot__col" aria-labelledby="foot-explore">
            <h2 id="foot-explore" className="foot__title">
              Explore
            </h2>
            <ul>
              {EXPLORE.map((l) => (
                <li key={l.label}>
                  <PageLink className="foot__link" to={l.to} anchor={l.anchor}>
                    {l.label}
                  </PageLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="foot__col" aria-labelledby="foot-goals">
            <h2 id="foot-goals" className="foot__title">
              Your goal
            </h2>
            <ul>
              {GOAL_PAGES.map((g) => (
                <li key={g.page}>
                  <PageLink className="foot__link" to={g.page}>
                    {g.label}
                  </PageLink>
                </li>
              ))}
            </ul>
          </nav>

          {counts.articles > 0 && (
            <nav className="foot__col" aria-labelledby="foot-guides">
              <h2 id="foot-guides" className="foot__title">
                Free guides
              </h2>
              <ul>
                {POPULAR.map((g) => (
                  <li key={g.slug}>
                    <PageLink className="foot__link" to={g.to} slug={g.slug}>
                      {g.label}
                    </PageLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="foot__col foot__col--offices">
            <h2 className="foot__title">Offices</h2>
            <ul className="foot__offices">
              {OFFICES.map((o) => (
                <li key={o.city}>
                  <b>{o.city}</b>
                  {o.line}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <KeyWord />

        <div className="foot__end">
          <p>
            © {new Date().getFullYear()} {COMPANY}
          </p>
          <ul>
            {RULES.map((l) => (
              <li key={l.to}>
                <PageLink className="foot__link" to={l.to}>
                  {l.label}
                </PageLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
