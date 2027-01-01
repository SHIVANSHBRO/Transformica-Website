import { CalendarCheck, CircleSlash, HandCoins, Undo2 } from "lucide-react";
import { Complaints, LegalContact, LegalPage } from "../components/LegalPage.jsx";
import { LEAST_KG, WEEKS } from "../data/challenge.js";
import { CHALLENGE, GLP1_BACK, PLANS, PRO_CARE, rupees } from "../data/plans.js";
import { EMAIL, whatsappLink } from "../lib/contact.js";
import { PageLink } from "../lib/router.jsx";

const PRICE = rupees(CHALLENGE.price);
const guaranteed = [...PLANS, PRO_CARE].filter((p) => p.guarantee);
const ASK = "Hi Transformica, I'd like to ask for a refund. My name, plan and payment date are: ";

const SHORT = [
  { icon: HandCoins, title: "7 days on most plans", body: "Pro, Pro Care and Pro Max: ask within 7 days of paying and all of it comes back." },
  { icon: CalendarCheck, title: "The challenge has its own rule", body: `Keep to the plan for ${WEEKS} weeks, lose ${LEAST_KG} kg or more, and your ${PRICE} comes back.` },
  { icon: Undo2, title: "Back the way you paid", body: "Within 7 to 14 working days of the refund being approved." },
  { icon: CircleSlash, title: "Nothing renews by itself", body: "You pay once for a plan. There's no subscription to cancel." },
];

const SECTIONS = [
  {
    id: "plans",
    title: "Which plans can be refunded",
    body: (
      <>
        <h3>Pro, Pro Care and Pro Max</h3>
        <p>
          These have a 7-day money-back guarantee, counted from the day you pay. Ask within those 7 days and you get the full amount back. You
          don't have to give a reason. After 7 days they can't be refunded.
        </p>
        <h3>Lite</h3>
        <p>Lite can't be refunded once it's activated.</p>
        <h3>The GLP-1 programme</h3>
        <p>
          The 7-day guarantee doesn't cover this programme. If the specialist decides against a GLP-1 for you, we move you to Transformica Pro and
          refund the difference in price, {GLP1_BACK}.
        </p>
      </>
    ),
  },
  {
    id: "challenge",
    title: "The 13-week challenge",
    body: (
      <>
        <p>Your {PRICE} comes back in full if you do both of these:</p>
        <ul>
          <li>
            Keep to your plan in every one of the {WEEKS} weeks. That means logging your meals on at least 6 days, doing and logging the workouts your
            coach planned, and sending your weight and a photo.
          </li>
          <li>Lose at least {LEAST_KG} kg between your first and your final check-in.</li>
        </ul>
        <p>
          We check the records on 11 April 2027 and send the money 7 to 14 working days after that, so around the end of April. The 7-day money-back
          guarantee doesn't apply to the challenge. If you don't meet both conditions, the fee isn't refunded.
        </p>
        <p>
          The full rules are in our <PageLink to="terms" anchor="challenge">terms</PageLink>.
        </p>
      </>
    ),
  },
  {
    id: "supplements",
    title: "Supplements",
    body: (
      <>
        <p>You can cancel an order until it's sent. Message us and you get the full amount back.</p>
        <p>
          Once it's delivered, it can't be returned because you changed your mind. If it arrives damaged, past its date, or isn't what you ordered, send
          us a photo as soon as you can. We replace it or refund you.
        </p>
      </>
    ),
  },
  {
    id: "stopping",
    title: "Stopping a plan early",
    body: (
      <p>
        You can stop at any time by telling your coach. Plans are paid once and don't renew, so nothing more is charged. Outside the 7-day
        guarantee, stopping early doesn't bring a refund for the weeks that are left.
      </p>
    ),
  },
  {
    id: "asking",
    title: "How to ask for a refund",
    body: (
      <p>
        Message us on{" "}
        <a href={whatsappLink(ASK)} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>{" "}
        or write to <a href={`mailto:${EMAIL}?subject=Refund`}>{EMAIL}</a> with your name, your plan and the day you paid. If you have an order number or
        a Razorpay receipt, add that too.
      </p>
    ),
  },
  {
    id: "when",
    title: "When the money arrives",
    body: (
      <p>
        Refunds go back to the card, account or UPI ID you paid from, within 7 to 14 working days of being approved. We can't send them to a different
        account.
      </p>
    ),
  },
  {
    id: "wrong",
    title: "Failed and double payments",
    body: (
      <>
        <p>
          If a payment fails and money still leaves your account, your bank or Razorpay usually sends it back by itself. If it hasn't come back after 7
          working days, send us the payment details and we'll trace it.
        </p>
        <p>If you're charged twice for the same thing, tell us and we refund the extra payment in full.</p>
      </>
    ),
  },
  { id: "complaints", title: "If you disagree with us", body: <Complaints /> },
  { id: "contact", title: "Contact us", body: <LegalContact /> },
];

export default function Refunds() {
  return (
    <LegalPage
      title="Cancellation and refunds"
      intro="What can be refunded, how to ask, and how long the money takes."
      updated="1 January 2027"
      short={SHORT}
      sections={SECTIONS}
    />
  );
}
