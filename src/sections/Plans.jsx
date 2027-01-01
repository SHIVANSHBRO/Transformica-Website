import { useState } from "react";
import { HeartPulse } from "lucide-react";
import { PlanCard } from "../components/PlanCard.jsx";
import { Key } from "../components/Key.jsx";
import { PayDialog } from "../components/PayDialog.jsx";
import { PLANS, PRO_CARE, inFull, perDay, planMessage, rupees, wasLabel } from "../data/plans.js";
import { whatsappLink } from "../lib/contact.js";
import { canPay } from "../lib/pay.js";
import { PageLink } from "../lib/router.jsx";

/** Pro for a medical condition: a card of its own under the three. */
function CareCard() {
  const [paying, setPaying] = useState(false);
  const p = PRO_CARE;
  return (
    <article id="plan-pro-care" className="tx-care" aria-labelledby="care-t">
      <span className="tx-care__icon" aria-hidden="true">
        <HeartPulse size={28} strokeWidth={1.9} />
      </span>
      <div className="tx-care__words">
        <h3 id="care-t" className="tx-h3">
          Thyroid, PCOS or another medical condition?
        </h3>
        <p>
          {p.name} is everything in Pro, planned around your condition, your medicines and your blood report. See how it works for{" "}
          <PageLink className="tx-link" to="thyroid">
            thyroid
          </PageLink>{" "}
          and{" "}
          <PageLink className="tx-link" to="pcos">
            PCOS
          </PageLink>
          .
        </p>
      </div>
      <p className="tx-care__price tx-num">
        <b>
          {perDay(p)}
          <small>/day</small>
        </b>
        <span>
          <s aria-label={wasLabel(p)}>{rupees(p.was)}</s> {inFull(p)}
        </span>
      </p>
      <Key haptic {...(canPay(p) ? { onClick: () => setPaying(true) } : { href: whatsappLink(planMessage(p)), external: true })}>
        Choose {p.name}
      </Key>
      {paying && <PayDialog plan={p} onClose={() => setPaying(false)} />}
    </article>
  );
}

export function Plans() {
  return (
    <section id="pricing" className="tx-sec tx-sec--field" aria-labelledby="plans-title">
      <div className="tx-wrap">
        <header className="tx-head tx-head--center">
          <h2 id="plans-title" className="tx-h2">
            Choose how much support you want.
          </h2>
          <p className="tx-lede">
            Every plan is written for you by a coach. Pro and Pro Max add a weekly 1-on-1 check-in, analysis of your blood
            report and a 7-day money-back guarantee.
          </p>
        </header>

        <div className="tx-plans">
          {PLANS.map((p) => (
            <PlanCard key={p.id} id={`plan-${p.id}`} plan={p} />
          ))}
        </div>
        <CareCard />

        <div className="tx-plans__foot">
          <p>
            Not sure which one?{" "}
            <PageLink className="tx-link" to="fitness-test">
              Take the 2-minute test
            </PageLink>{" "}
            and it recommends a plan. Comparing prices? See{" "}
            <PageLink className="tx-link" to="article" slug="online-fitness-coach-cost-india">
              what fitness coaches cost in India
            </PageLink>
            .
          </p>
          <p className="tx-plans__fine">
            Pro, Pro Care and Pro Max include a 7-day money-back guarantee from the date of purchase. Lite isn't refundable
            once activated. Blood tests aren't part of any plan: send us a report you have, or get tested at a lab you choose.
            Supplements are sold separately.
          </p>
        </div>
      </div>
    </section>
  );
}
