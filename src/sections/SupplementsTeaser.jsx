import { useEffect, useState } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { whatsappLink } from "../lib/contact.js";
import { supabase } from "../supabase";

// One product from each of these, in this order.
const FEATURED_CATEGORIES = ["Whey Protein", "Creatine", "Multi Vitamins"];
const CATEGORY_NAMES = { "Whey Protein": "Whey protein", Creatine: "Creatine", "Multi Vitamins": "Multivitamins" };
const CATEGORY_BLURBS = {
  "Whey Protein": "The easy way to reach your daily protein when dal and paneer fall short.",
  Creatine: "One of the most researched supplements for strength and recovery.",
  "Multi Vitamins": "Fills common gaps, ideally guided by your blood work.",
};

/** Three products for the home page, from the same table the shop uses (one read, no live updates). */
function useFeaturedProducts() {
  const [state, setState] = useState({ items: [], status: "loading" });
  useEffect(() => {
    let alive = true;
    supabase
      .from("products")
      .select("id,name,brand,price,category,image_url,sort_order")
      .in("category", FEATURED_CATEGORIES)
      .order("sort_order", { ascending: true })
      .then(({ data, error }) => {
        if (!alive) return;
        if (error || !data?.length) {
          setState({ items: [], status: "empty" });
          return;
        }
        const pick = FEATURED_CATEGORIES.map((cat) => {
          const inCat = data.filter((p) => p.category === cat);
          return inCat.find((p) => p.image_url) ?? inCat[0];
        }).filter(Boolean);
        setState({ items: pick, status: "ready" });
      })
      .catch(() => alive && setState({ items: [], status: "empty" }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

function ProductCard({ product }) {
  const ask = whatsappLink(`Hi Transformica, I'd like to ask about ${product.name} (${product.brand}), ${product.price}.`);
  return (
    <li className="tx-product">
      <div className="tx-product__shot" aria-hidden={!product.image_url}>
        {product.image_url ? (
          <img src={product.image_url} alt={`${product.brand} ${product.name}`} loading="lazy" decoding="async" />
        ) : (
          <span className="tx-product__brand-mark">{product.brand}</span>
        )}
      </div>
      <div className="tx-product__body">
        <p className="tx-product__cat">{CATEGORY_NAMES[product.category] ?? product.category}</p>
        <h3 className="tx-product__name">{product.name}</h3>
        <p className="tx-product__brand">{product.brand}</p>
        <div className="tx-product__row">
          <span className="tx-product__price tx-num">{product.price}</span>
          <Key variant="light" size="sm" href={ask} external aria-label={`Ask about ${product.name} on WhatsApp`}>
            <MessageCircle size={16} className="tx-wa-glyph" aria-hidden="true" />
            Ask
          </Key>
        </div>
      </div>
    </li>
  );
}

export function SupplementsTeaser({ onOpenShop }) {
  const { items, status } = useFeaturedProducts();

  return (
    <section id="supplements" className="tx-sec tx-sec--white" aria-labelledby="supps-title">
      <div className="tx-wrap">
        <div className="tx-supps__head">
          <header className="tx-head">
            <h2 id="supps-title" className="tx-h2">
              Supplements, only if you need them.
            </h2>
            <p className="tx-lede">
              Genuine imported brands, at fair prices. Ask your coach what's actually worth taking before you buy anything.
            </p>
          </header>
          <Key variant="light" onClick={onOpenShop} className="tx-supps__all">
            See all supplements <ArrowRight size={18} aria-hidden="true" />
          </Key>
        </div>

        {status === "ready" ? (
          <ul className="tx-products">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </ul>
        ) : (
          <ul className="tx-products" aria-busy={status === "loading"}>
            {FEATURED_CATEGORIES.map((cat) => (
              <li key={cat} className="tx-product tx-product--category" data-loading={status === "loading" || undefined}>
                <button type="button" className="tx-product__link" onClick={onOpenShop}>
                  <span className="tx-product__name">{CATEGORY_NAMES[cat]}</span>
                  <span className="tx-product__blurb">{CATEGORY_BLURBS[cat]}</span>
                  <span className="tx-product__brand">
                    Browse the range <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
