import { useMemo } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import { ProductArt } from "../art/productArt.jsx";
import { Key } from "../components/Key.jsx";
import { CATEGORY_INFO, categoryLabel } from "../data/supplements.js";
import { whatsappLink } from "../lib/contact.js";
import { useProducts } from "../lib/supplementsStore.js";

// One product from each of these, in this order, and when it's worth having.
const PICKS = [
  { cat: "Whey Protein", when: "The easy way to reach your daily protein when dal and paneer fall short." },
  { cat: "Creatine", when: "One of the most researched supplements for strength and recovery." },
  { cat: "Multi Vitamins", when: "Fills common gaps, ideally guided by your blood report." },
];

export function SupplementsTeaser() {
  const { items } = useProducts();
  const cards = useMemo(
    () =>
      PICKS.map((p) => {
        const inCat = items.filter((x) => x.category === p.cat);
        return { ...p, product: inCat.find((x) => x.image) ?? inCat[0] };
      }),
    [items],
  );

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
          <Key variant="light" to="supplements" className="tx-supps__all">
            See all supplements <ArrowRight size={18} aria-hidden="true" />
          </Key>
        </div>

        <ul className="tx-products">
          {cards.map(({ cat, when, product }) => (
            <li key={cat} className="tx-product">
              <div className="tx-product__shot" style={{ "--tint": CATEGORY_INFO[cat].tint }}>
                {product?.image ? (
                  <img src={product.image} alt={`${product.brand} ${product.name}`} loading="lazy" decoding="async" />
                ) : (
                  <ProductArt category={cat} />
                )}
              </div>
              <div className="tx-product__body">
                <h3 className="tx-product__name">{categoryLabel(cat)}</h3>
                <p className="tx-product__blurb">{when}</p>
                <div className="tx-product__row">
                  <span className="tx-product__from">
                    {product ? (
                      <>
                        {product.brand} {product.name}
                        {product.price && <b className="tx-num"> {product.price}</b>}
                      </>
                    ) : null}
                  </span>
                  <Key
                    variant="light"
                    size="sm"
                    href={whatsappLink(`Hi Transformica, do I need ${categoryLabel(cat).toLowerCase()} for my goal?`)}
                    external
                  >
                    <MessageCircle size={16} className="tx-wa-glyph" aria-hidden="true" />
                    <span>
                      Do I need it?<span className="tx-sr"> Ask about {categoryLabel(cat).toLowerCase()} on WhatsApp</span>
                    </span>
                  </Key>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
