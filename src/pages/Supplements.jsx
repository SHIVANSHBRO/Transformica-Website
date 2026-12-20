import { useMemo, useRef, useState } from "react";
import { MessageCircle, Package, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { CATEGORY_INFO, SEED_PRODUCTS, SUPPLEMENT_CATEGORIES, categoryLabel } from "../data/supplements.js";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { useSupplementsStore } from "../lib/supplementsStore.js";

/** A product as a card that tilts toward the mouse with a light sheen. */
function ProductCard({ product }) {
  const [flavour, setFlavour] = useState(null);
  const card = useRef(null);
  const info = CATEGORY_INFO[product.category];
  const flavours = product.flavours ?? [];
  const isForm = flavours.length === 1 || flavours.every((f) => /tablet|capsule|softgel|powder|unflavoured/i.test(f));
  const message = `Hi Transformica, I'd like to order ${product.name} (${product.brand})${flavour ? `, ${flavour}` : ""}, ${product.price}.`;

  const onMove = (e) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = card.current;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((x - 0.5) * 8).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    el.dataset.lit = "true";
  };
  const onLeave = () => {
    const el = card.current;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.dataset.lit = "false";
  };

  return (
    <li className="sp-card-wrap">
      <article className="sp-card" ref={card} onPointerMove={onMove} onPointerLeave={onLeave} aria-labelledby={`sp-${product.id}`}>
        <div className="sp-shot" style={{ "--tint": info?.tint ?? "#E4E8F2" }}>
          {product.image ? (
            <img src={product.image} alt={`${product.brand} ${product.name}`} loading="lazy" decoding="async" />
          ) : (
            <span className="sp-shot__brand" aria-hidden="true">
              {product.brand}
            </span>
          )}
          {product.tag && <span className="sp-tag">{product.tag}</span>}
        </div>
        <div className="sp-body">
          <p className="sp-brand">
            {product.brand} · {categoryLabel(product.category)}
          </p>
          <h3 className="sp-name" id={`sp-${product.id}`}>
            {product.name}
          </h3>
          {product.benefits?.length > 0 && (
            <ul className="sp-benefits">
              {product.benefits.slice(0, 3).map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
          {flavours.length > 0 && (
            <div className="sp-flavours">
              <p className="sp-flavours__label">{isForm ? "Form" : "Pick a flavour"}</p>
              <div className="sp-chips" role={isForm ? undefined : "radiogroup"} aria-label={isForm ? undefined : `Flavours of ${product.name}`}>
                {flavours.map((f) =>
                  isForm ? (
                    <span key={f} className="sp-chip sp-chip--static">
                      {f}
                    </span>
                  ) : (
                    <button
                      key={f}
                      type="button"
                      role="radio"
                      aria-checked={flavour === f}
                      className="sp-chip"
                      onClick={() => {
                        tapHaptic(6);
                        setFlavour((cur) => (cur === f ? null : f));
                      }}
                    >
                      {f}
                    </button>
                  ),
                )}
              </div>
            </div>
          )}
          <div className="sp-buy">
            <span className="sp-price tx-num">{product.price}</span>
            <Key size="sm" haptic href={whatsappLink(message)} external aria-label={`Order ${product.name} on WhatsApp`}>
              <MessageCircle size={16} aria-hidden="true" />
              Order
            </Key>
          </div>
        </div>
      </article>
    </li>
  );
}

function Skeletons() {
  return Array.from({ length: 6 }, (_, i) => (
    <li key={i} className="sp-card-wrap" aria-hidden="true">
      <div className="sp-card sp-card--ghost">
        <div className="sp-shot" />
        <div className="sp-body">
          <span className="sp-ghost sp-ghost--short" />
          <span className="sp-ghost" />
          <span className="sp-ghost sp-ghost--mid" />
        </div>
      </div>
    </li>
  ));
}

export default function Supplements({ setPage }) {
  const demo = import.meta.env.DEV && new URLSearchParams(window.location.search).has("demo");
  const store = useSupplementsStore();
  const items = demo ? SEED_PRODUCTS : store.items;
  const loading = demo ? false : store.loading;
  const error = demo ? null : store.error;
  const [cat, setCat] = useState("All");
  const PAGE = 12;
  const [limit, setLimit] = useState(PAGE);

  const counts = useMemo(() => {
    const c = { All: items.length };
    for (const k of SUPPLEMENT_CATEGORIES) c[k] = items.filter((p) => p.category === k).length;
    return c;
  }, [items]);
  const shown = cat === "All" ? items : items.filter((p) => p.category === cat);
  const tabs = ["All", ...SUPPLEMENT_CATEGORIES].filter((k) => k === "All" || counts[k] > 0 || loading);

  return (
    <div className="sp">
      <header className="sp-hero tx-on-ink">
        <div className="tx-wrap">
          <h1 className="tx-h1 sp-title">Genuine supplements, picked by coaches.</h1>
          <p className="tx-lede sp-lede">
            Imported brands at fair prices. Tell us your goal on WhatsApp and a coach will tell you what's worth taking, and
            what isn't.
          </p>
          <ul className="sp-trust">
            <li>
              <ShieldCheck size={18} aria-hidden="true" /> Genuine, imported brands
            </li>
            <li>
              <Sparkles size={18} aria-hidden="true" /> Advice from a coach first
            </li>
            <li>
              <Package size={18} aria-hidden="true" /> Order on WhatsApp
            </li>
          </ul>
        </div>
      </header>

      <section className="sp-shop" aria-label="Products">
        <div className="sp-tabs-bar">
          <div className="tx-wrap">
            <div className="sp-tabs" role="group" aria-label="Filter by category">
              {tabs.map((k) => (
                <button
                  key={k}
                  type="button"
                  className="sp-tab"
                  aria-pressed={cat === k}
                  onClick={() => {
                    tapHaptic(6);
                    setCat(k);
                    setLimit(PAGE);
                  }}
                >
                  {k === "All" ? "All" : categoryLabel(k)}
                  {!loading && <span className="sp-tab__n tx-num">{counts[k]}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="tx-wrap">
          {error ? (
            <div className="sp-state">
              <h2 className="tx-h3">We couldn't load the shop just now.</h2>
              <p>Tell us what you're after on WhatsApp and we'll send you prices.</p>
              <div className="sp-state__actions">
                <Key href={whatsappLink("Hi Transformica, I'd like to ask about supplements.")} external>
                  <MessageCircle size={18} aria-hidden="true" /> Ask on WhatsApp
                </Key>
                <Key variant="light" onClick={() => window.location.reload()}>
                  <RotateCcw size={17} aria-hidden="true" /> Try again
                </Key>
              </div>
            </div>
          ) : !loading && shown.length === 0 ? (
            <div className="sp-state">
              <h2 className="tx-h3">Nothing here yet.</h2>
              <p>New products are added often. Ask on WhatsApp if you're looking for something specific.</p>
              <div className="sp-state__actions">
                <Key href={whatsappLink("Hi Transformica, I'm looking for a supplement.")} external>
                  <MessageCircle size={18} aria-hidden="true" /> Ask on WhatsApp
                </Key>
              </div>
            </div>
          ) : (
            <ul className="sp-grid" aria-busy={loading}>
              {loading ? <Skeletons /> : shown.slice(0, limit).map((p) => <ProductCard key={p.id || p.name} product={p} />)}
            </ul>
          )}
          {!loading && !error && shown.length > limit && (
            <div className="sp-more">
              <Key variant="light" onClick={() => setLimit((n) => n + PAGE)}>
                Show more ({shown.length - limit} left)
              </Key>
            </div>
          )}
          <p className="sp-note">
            Supplements add to a good diet; they don't replace it. If you're pregnant, on medication or have a health
            condition, check with your doctor first.
          </p>
        </div>
      </section>

      <section className="sp-help tx-on-ink" aria-labelledby="sp-help-title">
        <div className="tx-wrap sp-help__inner">
          <div>
            <h2 id="sp-help-title" className="tx-h2">
              Not sure what you need?
            </h2>
            <p className="tx-lede">
              Most people need far fewer supplements than they're sold. Tell a coach your goal and your diet, and they'll
              tell you what's actually worth it.
            </p>
          </div>
          <div className="sp-help__actions">
            <Key size="lg" href={whatsappLink("Hi Transformica, which supplements should I take for my goal?")} external>
              <MessageCircle size={20} aria-hidden="true" /> Ask a coach
            </Key>
            <Key size="lg" variant="ink" haptic onClick={() => setPage("fitness-test")}>
              Take the 2-minute test
            </Key>
          </div>
        </div>
      </section>
    </div>
  );
}
