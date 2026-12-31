import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { isOpen, joinLabel, joinMessage, phaseAt } from "../data/challenge.js";
import { CHALLENGE } from "../data/plans.js";
import { whatsappLink } from "../lib/contact.js";
import { canPay } from "../lib/pay.js";
import { Key } from "./Key.jsx";
import { PayDialog } from "./PayDialog.jsx";

/** Where the challenge stands right now; it moves on by itself while the page is open. */
export function usePhase() {
  const [phase, setPhase] = useState(() => phaseAt(Date.now()));
  useEffect(() => {
    const t = window.setInterval(() => setPhase(phaseAt(Date.now())), 20000);
    return () => window.clearInterval(t);
  }, []);
  return phase;
}

/** Joins the challenge: Razorpay when its page is set (lib/pay.js), WhatsApp until then. */
export function JoinChallenge({ message, children, ...rest }) {
  const phase = usePhase();
  const [paying, setPaying] = useState(false);
  if (isOpen(phase) && canPay(CHALLENGE))
    return (
      <>
        <Key haptic onClick={() => setPaying(true)} {...rest}>
          {children ?? joinLabel(phase)}
        </Key>
        {paying && <PayDialog plan={CHALLENGE} onClose={() => setPaying(false)} />}
      </>
    );
  return (
    <Key haptic href={whatsappLink(isOpen(phase) && message ? message : joinMessage(phase))} external {...rest}>
      <MessageCircle size={20} aria-hidden="true" />
      {isOpen(phase) ? (children ?? joinLabel(phase)) : joinLabel(phase)}
    </Key>
  );
}
