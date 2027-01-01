import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck, LoaderCircle, MessageCircle } from "lucide-react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { Key } from "../components/Key.jsx";
import { ALL_PLANS, CHALLENGE, rupees } from "../data/plans.js";
import { orderState } from "../lib/checkout.js";
import { PHONES, whatsappLink } from "../lib/contact.js";
import { query } from "../lib/router.jsx";
import { CHECKOUT } from "../lib/switches.js";
import "../styles/dialog.css";
import "../styles/pay.css";

const PRICE = rupees(CHALLENGE.price);
const CHECKS = 30; // about two minutes of asking, every 4 seconds

/** Asks the server about the order until it has been paid. UPI can take a minute. */
function useOrder(number) {
  const [state, setState] = useState(number ? "checking" : null);
  useEffect(() => {
    if (!number) return undefined;
    let t = 0;
    let tries = 0;
    let alive = true;
    const ask = async () => {
      const now = await orderState(number);
      if (!alive) return;
      if (now === "paid" || now === "unknown") return setState(now);
      if (++tries >= CHECKS) return setState("late");
      t = window.setTimeout(ask, tries < 4 ? 1500 : 4000);
    };
    ask();
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [number]);
  return state;
}

/** What the payment is doing, in words. */
function Bill({ state, number }) {
  const [Icon, title, text] = {
    checking: [LoaderCircle, "Checking your payment", "With UPI this can take a minute. You don't need to pay again."],
    paid: [CircleCheck, `${PRICE} received`, `Your order number is ${number}. Razorpay sends your receipt by email.`],
    late: [CircleAlert, "We haven't seen your payment yet", `If money left your account, it either reaches us soon or goes back to you. Don't pay again. Message us with your order number, ${number}, and we'll check.`],
  }[state];
  return (
    <div className="tx-hey__bill" data-state={state} role="status">
      <Icon size={34} strokeWidth={2} className={state === "checking" ? "tx-spin" : undefined} aria-hidden="true" />
      <b>{title}</b>
      <span className="tx-num">{text}</span>
    </div>
  );
}

const CHALLENGE_NEXT = [
  "Message your coach. They ask about your food, routine, health, height and weight.",
  "Your coach sends you the app. On an iPhone, you log with your coach on WhatsApp until the iPhone app arrives, by 15 January.",
  "Between 3 and 9 January, send your first check-in photo: you, that day's newspaper and your weight, in the morning before food.",
  "Week 1 begins on Sunday, 10 January.",
];

/** Where people land after paying: /welcome?plan=pro, or for the challenge
 *  /welcome?plan=challenge&order=TX-… Only the second can be checked, so only it
 *  ever says that a payment arrived. */
export default function Welcome() {
  const [{ plan, number }] = useState(() => {
    const at = query();
    const id = at.match(/[?&]plan=([a-z0-9-]+)/)?.[1];
    return { plan: ALL_PLANS.find((p) => p.id === id), number: (CHECKOUT && at.match(/[?&]order=(TX-[0-9A-F]{6})(?:&|$)/)?.[1]) || null };
  });
  const order = useOrder(number);
  const known = order && order !== "unknown";
  const name = plan?.fullName ?? "Transformica";
  const say =
    order === "late"
      ? `Hi Transformica, I tried to pay for the 13-week challenge but the website hasn't seen it yet. My order number is ${number}. Can you check?`
      : known
        ? `Hi Transformica, I've paid for the 13-week challenge. My order number is ${number}.`
        : `Hi Transformica, I've just paid for ${plan?.fullName ?? "my plan"} on your website. Let's get started.`;
  const next = plan === CHALLENGE ? CHALLENGE_NEXT : ["Your coach asks about your food, routine and health.", plan?.start ?? "You get a meal and workout plan written for you.", "Not happy with your plan? Tell your coach, and they'll change it with you."];
  return (
    <section className="tx-hey tx-on-ink" aria-labelledby="hey-t">
      <div className="tx-hey__in">
        <AashaCharacter size={260} mode="wave" />
        <div className="tx-hey__words">
          <h1 id="hey-t" className="tx-h1">
            {order === "checking" || order === "late" ? "Nearly there." : order === "paid" ? "You're in the challenge." : `Welcome to ${name}.`}
          </h1>
          <p className="tx-lede">
            {known ? "Send your coach a message with your order number and we'll get started." : "Say hello to your coach and we'll get started. Razorpay sends your receipt by email."}
          </p>
          {known && <Bill state={order} number={number} />}
          <Key size="lg" haptic href={whatsappLink(say)} external>
            <MessageCircle size={21} aria-hidden="true" />
            Message my coach
          </Key>
          <p className="tx-hey__call">
            Or call{" "}
            <a className="tx-link tx-num" href={`tel:${PHONES[0].replace(/\s/g, "")}`}>
              {PHONES[0]}
            </a>
          </p>
          <ol className="tx-hey__next">
            {next.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <p className="tx-hey__oops">
            Did the payment stop halfway, or did money leave your account without a receipt?{" "}
            <a className="tx-link" href={whatsappLink(`Hi Transformica, something went wrong while I was paying on your website.${number ? ` My order number is ${number}.` : ""} Can you check?`)} target="_blank" rel="noopener noreferrer">
              Tell us and we'll check
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
