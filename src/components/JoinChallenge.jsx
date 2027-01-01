import { Suspense, lazy, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { atOffer, isOpen, joinLabel, joinMessage, phaseAt } from "../data/challenge.js";
import { CHALLENGE } from "../data/plans.js";
import { usePlacesLeft } from "../lib/checkout.js";
import { whatsappLink } from "../lib/contact.js";
import { canPay } from "../lib/pay.js";
import { CHECKOUT } from "../lib/switches.js";
import { Key } from "./Key.jsx";
import { PayDialog } from "./PayDialog.jsx";

const load = () => import("./ChallengeCheckout.jsx");
const ChallengeCheckout = lazy(load);

/** Where the challenge stands right now; it moves on by itself while the page is open. */
export function usePhase() {
  const left = usePlacesLeft();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 20000);
    return () => window.clearInterval(t);
  }, []);
  return phaseAt(now, left);
}

/** Can they pay right here, or does a coach take it from WhatsApp? */
export const paysOnline = CHECKOUT || canPay(CHALLENGE);

/** Joins the challenge: on this page (lib/checkout.js), on Razorpay's own page
 *  (lib/pay.js), or on WhatsApp, whichever is set up. */
export function JoinChallenge({ message, children, ...rest }) {
  const phase = usePhase();
  const [paying, setPaying] = useState(false);
  useEffect(() => {
    if (CHECKOUT) load().catch(() => {}); // so the sheet opens at the first tap
  }, []);
  if ((atOffer(phase) || paying) && paysOnline)
    return (
      <>
        <Key haptic onClick={() => setPaying(true)} {...rest}>
          {children ?? joinLabel(phase)}
        </Key>
        {paying &&
          (CHECKOUT ? (
            <Suspense fallback={null}>
              <ChallengeCheckout onClose={() => setPaying(false)} />
            </Suspense>
          ) : (
            <PayDialog plan={CHALLENGE} onClose={() => setPaying(false)} />
          ))}
      </>
    );
  return (
    <Key haptic href={whatsappLink(atOffer(phase) && message ? message : joinMessage(phase))} external {...rest}>
      <MessageCircle size={20} aria-hidden="true" />
      {isOpen(phase) ? (children ?? joinLabel(phase)) : joinLabel(phase)}
    </Key>
  );
}
