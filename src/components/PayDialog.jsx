import { useEffect, useState } from "react";
import { LoaderCircle, Lock, MessageCircle, ShieldCheck } from "lucide-react";
import { perDay, planMessage, refundNote, rupees } from "../data/plans.js";
import { whatsappLink } from "../lib/contact.js";
import { payLink } from "../lib/pay.js";
import { hrefFor } from "../lib/router.jsx";
import { Dialog } from "./Dialog.jsx";
import { Key } from "./Key.jsx";
import "../styles/pay.css";

/** What it costs, what happens next and how to get the money back, then on to
 *  Razorpay. `who`: a name and number already given in this visit. */
export function PayDialog({ plan, who, onClose }) {
  const [going, setGoing] = useState(false);
  // back from Razorpay without paying: the browser may show this page as it was left
  useEffect(() => {
    const back = () => setGoing(false);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  return (
    <Dialog title="pay-t" onClose={onClose}>
      <h2 id="pay-t" tabIndex={-1} className="tx-pay__t">
        Join {plan.fullName.startsWith("the ") ? plan.fullName : plan.name}
      </h2>

      <div className="tx-slip">
        <dl>
          <div>
            <dt>
              {plan.id === "challenge" ? "Pro" : plan.name}, <span>{plan.duration}</span>
            </dt>
            <dd className="tx-num">{rupees(plan.was ?? plan.price)}</dd>
          </div>
          {plan.was && (
            <div className="tx-slip__save">
              <dt>{plan.id === "challenge" ? "Challenge price" : "You save"}</dt>
              <dd className="tx-num">−{rupees(plan.was - plan.price)}</dd>
            </div>
          )}
          <div className="tx-slip__total">
            <dt>You pay today</dt>
            <dd className="tx-num">{rupees(plan.price)}</dd>
          </div>
        </dl>
        <p>About {perDay(plan)} a day. You pay once, and it doesn't renew by itself.</p>
      </div>

      <ol className="tx-pay__next">
        <li>Pay by UPI, card, netbanking or wallet on Razorpay's secure page.</li>
        <li>Message your coach on WhatsApp. They ask about your food, routine and health.</li>
        <li>{plan.start}</li>
      </ol>

      <p className={`tx-pay__back${plan.guarantee ? " is-safe" : ""}`}>
        {plan.guarantee && <ShieldCheck size={22} aria-hidden="true" />}
        {refundNote(plan)}
      </p>

      <Key size="lg" block haptic href={payLink(plan, who)} aria-busy={going} onClick={() => setGoing(true)}>
        {going ? <LoaderCircle className="tx-spin" size={20} aria-hidden="true" /> : <Lock size={19} aria-hidden="true" />}
        {going ? "Opening Razorpay" : `Pay ${rupees(plan.price)}`}
      </Key>
      <Key block variant="ink" href={whatsappLink(planMessage(plan))} external>
        <MessageCircle size={19} className="tx-wa-glyph" aria-hidden="true" />
        Ask a coach first
      </Key>
      <p className="tx-pay__terms">
        By paying you agree to our{" "}
        <a className="tx-link" href={hrefFor("terms", "billing")} target="_blank" rel="noopener">
          terms
        </a>{" "}
        and confirm you're 18 or older.
      </p>
    </Dialog>
  );
}
