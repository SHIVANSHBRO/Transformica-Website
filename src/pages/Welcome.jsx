import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { Key } from "../components/Key.jsx";
import { GLP1_PROGRAMME, PLANS } from "../data/plans.js";
import { whatsappLink } from "../lib/contact.js";
import { query } from "../lib/router.jsx";
import "../styles/pay.css";

/** Where Razorpay sends people after they've paid: /welcome?plan=pro. The page
 *  can't check the payment, so it never says that one arrived. */
export default function Welcome() {
  const [plan] = useState(() => {
    const id = query().match(/[?&]plan=(lite|pro-max|pro|glp-1)/)?.[1];
    return [...PLANS, GLP1_PROGRAMME].find((p) => p.id === id);
  });
  const name = plan?.fullName ?? "Transformica";
  return (
    <section className="tx-hey tx-on-ink" aria-labelledby="hey-t">
      <div className="tx-hey__in">
        <AashaCharacter size={260} mode="wave" />
        <div className="tx-hey__words">
          <h1 id="hey-t" className="tx-h1">
            Welcome to {name}.
          </h1>
          <p className="tx-lede">Say hello to your coach and we'll get started. Razorpay sends your receipt by email.</p>
          <Key size="lg" haptic href={whatsappLink(`Hi Transformica, I've just paid for ${plan?.fullName ?? "my plan"} on your website. Let's get started.`)} external>
            <MessageCircle size={21} aria-hidden="true" />
            Message my coach
          </Key>
          <ol className="tx-hey__next">
            <li>Your coach asks about your food, routine and health.</li>
            <li>{plan?.start ?? "You get a meal and workout plan written for you."}</li>
            <li>Not happy with your plan? Tell your coach, and they'll change it with you.</li>
          </ol>
          <p className="tx-hey__oops">
            Did the payment stop halfway, or did money leave your account without a receipt?{" "}
            <a className="tx-link" href={whatsappLink("Hi Transformica, something went wrong while I was paying on your website. Can you check?")} target="_blank" rel="noopener noreferrer">
              Tell us and we'll check
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
