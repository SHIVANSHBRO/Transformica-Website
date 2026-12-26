import { Suspense, lazy, useMemo, useRef, useState } from "react";
import { MessageCircle, Minus, Package, Plus, RotateCcw, ShieldCheck, UserCheck } from "lucide-react";
import { FOODS, PER_KG, SCOOP, proteinCheck } from "../app/protein.js";
import { PACKS, ProductArt } from "../art/productArt.jsx";
import { Key } from "../components/Key.jsx";
import { CATEGORY_INFO, SUPPLEMENT_CATEGORIES, categoryLabel } from "../data/supplements.js";
import { canRun3D, prefersReducedMotion } from "../lib/capabilities.js";
import { whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { useProducts } from "../lib/supplementsStore.js";
import { useInView } from "../lib/useNearViewport.js";
import "../styles/supplements.css";

const ShelfScene = lazy(() => import("../three/ShelfScene.jsx"));

/* ─── the shelf: tap a tub to see that kind ───────────────────────────── */
function Shelf({ active, onPick }) {
  const box = useRef(null);
  const inView = useInView(box, "100px");
  const [use3D, setUse3D] = useState(() => canRun3D());
  const [ready, setReady] = useState(false);
  return (
    <div className="sp-shelf" ref={box} data-ready={ready}>
      {!use3D ? (
        <div className="sp-shelf__flat">
          {SUPPLEMENT_CATEGORIES.map((c) => (
            <button key={c} type="button" className="sp-shelf__pack" onClick={() => onPick(c)}>
              <span className="tx-sr">See {categoryLabel(c).toLowerCase()}</span>
              <span aria-hidden="true"><ProductArt category={c} /></span>
            </button>
          ))}
        </div>
      ) : (
        <div className="sp-shelf__3d" aria-hidden="true">
          <Suspense fallback={null}>
            <ShelfScene active={active} onPick={onPick} running={inView} onReady={() => setReady(true)} onFallback={() => setUse3D(false)} />
          </Suspense>
        </div>
      )}
    </div>
  );
}

/* ─── a product, as a card that tilts toward the mouse ────────────────── */
function ProductCard({ product }) {
  const [flavour, setFlavour] = useState(null);
  const card = useRef(null);
  const art = useRef(null);
  const info = CATEGORY_INFO[product.category];
  const flavours = product.flavours ?? [];
  const isForm = flavours.length === 1 || flavours.every((f) => /tablet|capsule|softgel|powder|unflavoured/i.test(f));
  const message = product.price
    ? `Hi Transformica, I'd like to order ${product.name} (${product.brand})${flavour ? `, ${flavour}` : ""}, ${product.price}.`
    : `Hi Transformica, what's today's price for ${product.name} (${product.brand})${flavour ? `, ${flavour}` : ""}?`;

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
  const pick = (f) => {
    tapHaptic(6);
    setFlavour((cur) => (cur === f ? null : f));
    if (!prefersReducedMotion())
      art.current?.animate?.([{ transform: "none" }, { transform: "translateY(-9px) rotate(-2deg)" }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.22, 1, .36, 1)" });
  };

  return (
    <li className="sp-card-wrap">
      <article className="sp-card" ref={card} onPointerMove={onMove} onPointerLeave={onLeave} aria-labelledby={`sp-${product.id}`}>
        <div className="sp-shot" style={{ "--tint": info?.tint ?? "#E4E8F2" }}>
          {product.image ? (
            <img src={product.image} alt={`${product.brand} ${product.name}`} loading="lazy" decoding="async" />
          ) : (
            <div className="sp-shot__art" ref={art}>
              <ProductArt category={product.category} flavour={flavour ?? flavours[0]} seed={product.id} />
            </div>
          )}
          {product.tag && <span className="sp-tag">{product.tag}</span>}
        </div>
        <div className="sp-body">
          <p className="sp-brand">
            {product.brand}, {categoryLabel(product.category)}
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
              <div className="sp-chips" role={isForm ? undefined : "group"} aria-label={isForm ? undefined : `Flavours of ${product.name}`}>
                {flavours.map((f) =>
                  isForm ? (
                    <span key={f} className="sp-chip sp-chip--static">
                      {f}
                    </span>
                  ) : (
                    <button key={f} type="button" aria-pressed={flavour === f} className="sp-chip" onClick={() => pick(f)}>
                      {f}
                    </button>
                  ),
                )}
              </div>
            </div>
          )}
          <div className="sp-buy">
            {product.price ? <span className="sp-price tx-num">{product.price}</span> : <span className="sp-ask">Today's price on WhatsApp</span>}
            <Key size="sm" haptic href={whatsappLink(message)} external>
              <MessageCircle size={16} aria-hidden="true" />
              <span>
                {product.price ? "Order" : "Ask"}
                <span className="tx-sr">{product.price ? "" : " the price of"} {product.name} on WhatsApp</span>
              </span>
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

/* ─── food first: how much protein is actually missing ────────────────── */
const JAR = { top: 26, bottom: 288, left: 26, right: 194 }; // inside of the jar, in its drawing

function ProteinJar({ target, counts }) {
  const layers = FOODS.flatMap((f) => Array.from({ length: counts[f.id] ?? 0 }, (_, i) => ({ ...f, key: `${f.id}${i}` })));
  const px = (JAR.bottom - JAR.top - 34) / Math.max(target, 60); // pixels per gram: the target line sits near the top
  let y = JAR.bottom;
  const line = JAR.bottom - target * px;
  return (
    <svg viewBox="0 0 280 312" className="pj" aria-hidden="true">
      <defs>
        <clipPath id="pj-in">
          <path d={`M ${JAR.left} ${JAR.top - 14} H ${JAR.right} V ${JAR.bottom - 24} Q ${JAR.right} ${JAR.bottom} ${JAR.right - 24} ${JAR.bottom} H ${JAR.left + 24} Q ${JAR.left} ${JAR.bottom} ${JAR.left} ${JAR.bottom - 24} Z`} />
        </clipPath>
        <linearGradient id="pj-glass" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" />
          <stop offset=".12" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".85" stopColor="#fff" stopOpacity=".02" />
          <stop offset="1" stopColor="#fff" stopOpacity=".34" />
        </linearGradient>
      </defs>
      <rect x="18" y="16" width="184" height="280" rx="34" fill="rgba(255,255,255,.07)" stroke="rgba(255,255,255,.34)" strokeWidth="2.5" />
      <g clipPath="url(#pj-in)">
        {layers.map((l, i) => {
          const h = l.g * px;
          y -= h;
          return (
            <g key={`${l.key}-${i}`} className="pj__layer" style={{ transform: `translateY(${y}px)` }}>
              <path d={`M ${JAR.left} 3 Q ${JAR.left + 42} ${i % 2 ? -5 : 9} 110 2 T ${JAR.right} 3 V ${h + 12} H ${JAR.left} Z`} fill={l.color} />
              <path d={`M ${JAR.left} 3 Q ${JAR.left + 42} ${i % 2 ? -5 : 9} 110 2 T ${JAR.right} 3`} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
            </g>
          );
        })}
      </g>
      <rect x="18" y="16" width="184" height="280" rx="34" fill="url(#pj-glass)" />
      <g className="pj__line" style={{ transform: `translateY(${line}px)` }}>
        <path d="M 10 0 H 212" stroke="#5EE6B8" strokeWidth="3" strokeDasharray="7 6" strokeLinecap="round" />
        <text x="218" y="-3" fill="#5EE6B8" style={{ font: "600 21px var(--tx-font-display)" }}>
          {target} g
        </text>
        <text x="218" y="16" fill="#C3C9DE" style={{ font: "600 13px var(--tx-font-body)" }}>
          a day
        </text>
      </g>
    </svg>
  );
}

function FoodFirst() {
  const [kg, setKg] = useState(65);
  const [counts, setCounts] = useState({ dal: 2, roti: 2, curd: 1 });
  const { target, have, gap, scoops } = proteinCheck(kg, counts);
  const add = (id, by) => {
    tapHaptic(8);
    setCounts((c) => ({ ...c, [id]: Math.min(4, Math.max(0, (c[id] ?? 0) + by)) }));
  };
  const verdict =
    gap === 0
      ? { title: "You don't need whey today.", body: `${have} g from food covers it. Spend the money on better vegetables.` }
      : scoops <= 0.6
        ? { title: `You're only ${gap} g short.`, body: "A bowl of curd or a couple of eggs would close it. Try that before buying anything." }
        : scoops <= 1.4
          ? { title: `You're ${gap} g short.`, body: `One scoop of whey (about ${SCOOP} g) closes the gap. So do 30 g of soya chunks and a glass of milk.` }
          : { title: `You're ${gap} g short.`, body: "That's more than one scoop should cover. Fix the meals first, and a coach can show you how." };

  return (
    <section className="sp-food tx-on-ink" aria-labelledby="sp-food-title">
      <div className="tx-wrap sp-food__in">
        <div className="sp-food__copy">
          <h2 id="sp-food-title" className="tx-h2">
            Check your food before you buy whey.
          </h2>
          <p className="tx-lede">Set your weight and add what you eat on a normal day. The jar shows how close food already gets you.</p>
          <label className="sp-weight">
            <span>
              Your weight <b className="tx-num">{kg} kg</b>
            </span>
            <input type="range" min="40" max="120" value={kg} onChange={(e) => setKg(Number(e.target.value))} style={{ "--p": `${((kg - 40) / 80) * 100}%` }} />
          </label>
          <ul className="sp-foods">
            {FOODS.map((f) => {
              const n = counts[f.id] ?? 0;
              return (
                <li key={f.id} data-on={n > 0 || undefined}>
                  <span className="sp-foods__dot" style={{ background: f.color }} aria-hidden="true" />
                  <span className="sp-foods__name">
                    {f.name}
                    <small className="tx-num">{f.g} g of protein</small>
                  </span>
                  <button type="button" onClick={() => add(f.id, -1)} disabled={!n} aria-label={`One less: ${f.name}`}>
                    <Minus size={17} aria-hidden="true" />
                  </button>
                  <output className="tx-num">{n}</output>
                  <button type="button" onClick={() => add(f.id, 1)} disabled={n >= 4} aria-label={`One more: ${f.name}`}>
                    <Plus size={17} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="sp-food__jar">
          <ProteinJar target={target} counts={counts} />
          <div className="sp-verdict" aria-live="polite">
            <p className="sp-verdict__sum tx-num">
              {have} g <span>from food</span>
            </p>
            <h3>{verdict.title}</h3>
            <p>{verdict.body}</p>
          </div>
        </div>
        <p className="sp-food__note">
          A guide for healthy adults who train: {PER_KG} g of protein per kg of body weight a day, with typical cooked portions.
          If you have kidney disease or another condition, ask your doctor for your number.
        </p>
      </div>
    </section>
  );
}

/* ─── page ────────────────────────────────────────────────────────────── */
export default function Supplements() {
  const { items, live, loading } = useProducts();
  const [cat, setCat] = useState("All");
  const PAGE = 9;
  const [limit, setLimit] = useState(PAGE);
  const shop = useRef(null);

  const counts = useMemo(() => {
    const c = { All: items.length };
    for (const k of SUPPLEMENT_CATEGORIES) c[k] = items.filter((p) => p.category === k).length;
    return c;
  }, [items]);
  const shown = cat === "All" ? items : items.filter((p) => p.category === cat);
  const tabs = ["All", ...SUPPLEMENT_CATEGORIES].filter((k) => k === "All" || counts[k] > 0 || loading);
  const choose = (k) => {
    tapHaptic(6);
    setCat(k);
    setLimit(PAGE);
  };
  const fromShelf = (k) => {
    choose(k);
    window.setTimeout(() => shop.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }), 420);
  };

  return (
    <div className="sp">
      <header className="sp-hero tx-on-ink">
        <div className="sp-hero__in">
          <div className="sp-hero__copy">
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
                <UserCheck size={18} aria-hidden="true" /> Advice from a coach first
              </li>
              <li>
                <Package size={18} aria-hidden="true" /> Order on WhatsApp
              </li>
            </ul>
          </div>
          <Shelf active={cat} onPick={fromShelf} />
        </div>
      </header>

      <section className="sp-shop" aria-labelledby="sp-shop-title" ref={shop}>
        <h2 id="sp-shop-title" className="tx-sr">Products</h2>
        <div className="sp-tabs-bar">
          <div className="tx-wrap">
            <div className="sp-tabs" role="group" aria-label="Filter by category">
              {tabs.map((k) => (
                <button key={k} type="button" className="sp-tab" aria-pressed={cat === k} onClick={() => choose(k)}>
                  {k !== "All" && <span className="sp-tab__dot" style={{ background: PACKS[k].color }} aria-hidden="true" />}
                  {k === "All" ? "All" : categoryLabel(k)}
                  {!loading && <span className="sp-tab__n tx-num">{counts[k]}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="tx-wrap">
          {!loading && !live && (
            <p className="sp-today">
              <MessageCircle size={18} aria-hidden="true" />
              <span>This is our usual range. Prices and stock change often, so ask for today's on WhatsApp.</span>
            </p>
          )}
          {!loading && shown.length === 0 ? (
            <div className="sp-state">
              <h2 className="tx-h3">Nothing here yet.</h2>
              <p>New products are added often. Ask on WhatsApp if you're looking for something specific.</p>
              <div className="sp-state__actions">
                <Key href={whatsappLink("Hi Transformica, I'm looking for a supplement.")} external>
                  <MessageCircle size={18} aria-hidden="true" /> Ask on WhatsApp
                </Key>
                <Key variant="light" onClick={() => choose("All")}>
                  <RotateCcw size={17} aria-hidden="true" /> See everything
                </Key>
              </div>
            </div>
          ) : (
            <ul className="sp-grid" aria-busy={loading}>
              {loading ? <Skeletons /> : shown.slice(0, limit).map((p) => <ProductCard key={p.id || p.name} product={p} />)}
            </ul>
          )}
          {!loading && shown.length > limit && (
            <div className="sp-more">
              <Key variant="light" onClick={() => setLimit((n) => n + PAGE)}>
                Show more ({shown.length - limit} left)
              </Key>
            </div>
          )}
          <p className="sp-note">
            Drawings show the kind of product, not its packaging. Supplements add to a good diet; they don't replace it. If
            you're pregnant, on medication or have a health condition, check with your doctor first.
          </p>
        </div>
      </section>

      <FoodFirst />

      <section className="sp-help" aria-labelledby="sp-help-title">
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
            <Key size="lg" variant="light" haptic to="fitness-test">
              Take the 2-minute test
            </Key>
          </div>
        </div>
      </section>
    </div>
  );
}
