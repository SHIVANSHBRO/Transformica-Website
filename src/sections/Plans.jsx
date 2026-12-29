import { PlanCard } from "../components/PlanCard.jsx";
import { PLANS } from "../data/plans.js";
import { PageLink } from "../lib/router.jsx";

export function Plans() {
  return (
    <section id="pricing" className="tx-sec tx-sec--field" aria-labelledby="plans-title">
      <div className="tx-wrap">
        <header className="tx-head tx-head--center">
          <h2 id="plans-title" className="tx-h2">
            Choose how much support you want.
          </h2>
          <p className="tx-lede">
            Every plan is written for you by a coach. Pro and Pro Max add blood work, weekly check-ins and a 7-day
            money-back guarantee.
          </p>
        </header>

        <div className="tx-plans">
          {PLANS.map((p) => (
            <PlanCard key={p.id} id={`plan-${p.id}`} plan={p} />
          ))}
        </div>

        <div className="tx-plans__foot">
          <p>
            Not sure which one?{" "}
            <PageLink className="tx-link" to="fitness-test">
              Take the 2-minute test
            </PageLink>{" "}
            and it recommends a plan.
          </p>
          <p className="tx-plans__fine">
            Pro and Pro Max include a 7-day money-back guarantee from the day the plan is activated. Lite isn't refundable
            once activated. Supplements are sold separately.
          </p>
        </div>
      </div>
    </section>
  );
}
