import { ArrowDown } from "lucide-react";
import { PLANS, inFull, perMonth } from "../data/plans.js";
import { tapHaptic } from "../lib/haptics.js";
import { PageLink } from "../lib/router.jsx";

const LINE = {
  lite: "A coach-made plan you follow on your own",
  pro: "Your own coach, checking in every week",
  "pro-max": "Experts you can message day or night",
};

/** The three prices early on the page. Each one jumps to its card further down. */
export function PriceStrip() {
  return (
    <section className="tx-prices" aria-labelledby="prices-title">
      <div className="tx-wrap tx-prices__in">
        <div className="tx-prices__head">
          <h2 id="prices-title" className="tx-h3">
            What it costs
          </h2>
          <p>
            Pro and Pro Max come with a 7-day money-back guarantee.{" "}
            <PageLink className="tx-link" to="fitness-test">
              Not sure? The free test picks one
            </PageLink>
          </p>
        </div>
        <ul className="tx-prices__list">
          {PLANS.map((p) => (
            <li key={p.id}>
              <PageLink className={`tx-price tx-price--${p.id}`} to="home" anchor={`plan-${p.id}`} onClick={() => tapHaptic(6)}>
                <span className="tx-price__name">
                  {p.name}
                  {p.badge && <em>{p.badge}</em>}
                </span>
                <span className="tx-price__n tx-num">
                  {perMonth(p)}
                  <small>/month</small>
                </span>
                <span className="tx-price__line">{LINE[p.id]}</span>
                <span className="tx-price__full tx-num">{inFull(p)}</span>
                <ArrowDown className="tx-price__go" size={18} aria-hidden="true" />
              </PageLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
