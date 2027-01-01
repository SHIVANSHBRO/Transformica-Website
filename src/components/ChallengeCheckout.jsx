import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LoaderCircle, Lock, MessageCircle } from "lucide-react";
import { CHALLENGE, perDay, rupees } from "../data/plans.js";
import { joinMessage } from "../data/challenge.js";
import { confirmPayment, insideAnotherApp, loadRazorpay, openRazorpay, startOrder } from "../lib/checkout.js";
import { whatsappLink } from "../lib/contact.js";
import { hrefFor, useRouter } from "../lib/router.jsx";
import { track } from "../lib/track.js";
import { ContactStep } from "../test/ContactStep.jsx";
import { contactOk, emptyContact, fullNumber } from "../test/contact.js";
import { Dialog } from "./Dialog.jsx";
import { Key } from "./Key.jsx";
import "../styles/test.css";
import "../styles/pay.css";

const PRICE = rupees(CHALLENGE.price);
const NOTE = "Your coach uses this to message you about the challenge. Razorpay asks for your number too, for the payment.";
const LINK = `Hi Transformica, I'm trying to pay ${PRICE} for the 13-week challenge and it isn't working. Can you send me a payment link?`;
let last = emptyContact; // typed once per visit is enough

/** Why there's no order: what to say, and what to send a coach. */
const STOP = {
  joined: { title: "You've already joined", text: "This number has a place in the challenge. If that wasn't you, or you want to check, message a coach.", say: "Hi Transformica, the website says my number has already joined the 13-week challenge. Can you check?", key: "Message a coach" },
  full: { title: `The ${PRICE} places are gone`, text: `The price is now ${rupees(CHALLENGE.next)}. Message a coach if you'd like to join.`, say: joinMessage("full"), key: "Ask a coach" },
  closed: { title: "Joining has closed", text: "Week 1 has begun. Message us and we'll tell you when the next round opens.", say: joinMessage("closed"), key: "Ask about the next round" },
  busy: { title: "A lot of people are joining", text: "Try again in a few minutes, or a coach can send you a payment link now.", say: LINK, key: "Get a payment link" },
};

/** Who's joining, what they're agreeing to, then Razorpay over the page. */
export default function ChallengeCheckout({ onClose }) {
  const { setPage } = useRouter();
  const [who, setWho] = useState(last);
  const [tried, setTried] = useState(0);
  const [step, setStep] = useState("who"); // who, making, sum, paying, or one of STOP
  const [trouble, setTrouble] = useState("");
  const order = useRef(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    loadRazorpay().catch(() => {}); // early, so Pay opens at once
    return () => (alive.current = false);
  }, []);

  const details = { name: who.name.trim(), phone: fullNumber(who) };
  const next = async (e) => {
    e.preventDefault();
    if (!contactOk(who)) return setTried((n) => n + 1);
    last = who;
    setTrouble("");
    setStep("making");
    try {
      const [made] = await Promise.all([startOrder(details), loadRazorpay()]);
      if (!alive.current) return undefined;
      if (made.state !== "ready" && !STOP[made.state]) throw new Error(made.state);
      order.current = made;
      return setStep(made.state === "ready" ? "sum" : made.state);
    } catch {
      if (!alive.current) return undefined;
      setTrouble("The payment couldn't be opened. Check your connection and try again, or get a payment link on WhatsApp.");
      return setStep("who");
    }
  };

  // straight from the tap, with nothing to wait for: some browsers block it otherwise
  const pay = () => {
    flushSync(() => setStep("paying")); // this sheet would sit on top of Razorpay's
    setTrouble("");
    track("InitiateCheckout", { value: CHALLENGE.price });
    openRazorpay(order.current, details, {
      onPaid: (answer) => {
        const { number } = order.current;
        confirmPayment(answer).then((out) => out.state === "paid" && track("Purchase", { value: CHALLENGE.price, id: number }));
        onClose();
        setPage("welcome", { search: `?plan=challenge&order=${number}` });
      },
      onFailed: () => setTrouble("The payment didn't go through. If money left your account, your bank sends it back. Try again or pay another way."),
      onClosed: () => {
        setTrouble((t) => t || "You haven't paid yet. Your place isn't held until you do.");
        setStep("sum");
      },
    });
  };

  if (step === "paying") return null;
  const stop = STOP[step];
  return (
    <Dialog title="cpay-t" onClose={onClose}>
      {stop ? (
        <>
          <h2 id="cpay-t" tabIndex={-1} className="tx-pay__t">{stop.title}</h2>
          <p className="tx-pay__say">{stop.text}</p>
          <Key size="lg" block haptic href={whatsappLink(stop.say)} external>
            <MessageCircle size={20} aria-hidden="true" />
            {stop.key}
          </Key>
        </>
      ) : step === "sum" ? (
        <>
          <h2 id="cpay-t" tabIndex={-1} className="tx-pay__t">Read this, then pay</h2>
          <ul className="tx-pay__sum">
            <li>
              <b>You get</b> 3 months of Transformica Pro, with a coach of your own.
            </li>
            <li>
              <b>Your {PRICE} comes back</b> if you keep to the plan for all 13 weeks and lose {CHALLENGE.leastKg} kg or more.
            </li>
            <li>
              <b>The 7-day money-back guarantee doesn't apply</b> to the challenge.
            </li>
          </ul>
          {trouble && <p className="tx-pay__trouble" role="alert">{trouble}</p>}
          <Key size="lg" block haptic onClick={pay}>
            <Lock size={19} aria-hidden="true" />
            Pay {PRICE}
          </Key>
          <p className="tx-pay__ways">
            By UPI, card or net banking, through Razorpay.
            {insideAnotherApp() && " If your UPI app doesn't open from here, open this page in Chrome."}
          </p>
          <Key block variant="ink" href={whatsappLink(LINK)} external>
            <MessageCircle size={19} className="tx-wa-glyph" aria-hidden="true" />
            Having trouble? Get a payment link
          </Key>
          <p className="tx-pay__terms">
            By paying you agree to our{" "}
            <a className="tx-link" href={hrefFor("terms", "challenge")} target="_blank" rel="noopener">terms</a> and{" "}
            <a className="tx-link" href={hrefFor("refunds", "challenge")} target="_blank" rel="noopener">refund rules</a>, and confirm you're 18 or older.
          </p>
        </>
      ) : (
        <form onSubmit={next} noValidate>
          <h2 id="cpay-t" tabIndex={-1} className="tx-pay__t">Join the 13-week challenge</h2>
          <p className="tx-pay__price">
            <b className="tx-num">{PRICE}</b> <s className="tx-num">{rupees(CHALLENGE.was)}</s>
            <span>Paid once, about {perDay(CHALLENGE)} a day</span>
          </p>
          <ContactStep value={who} onChange={setWho} tried={tried} note={NOTE} />
          {trouble && (
            <p className="tx-pay__trouble" role="alert">
              {trouble}{" "}
              <a className="tx-link" href={whatsappLink(LINK)} target="_blank" rel="noopener noreferrer">Get a payment link</a>
            </p>
          )}
          <button type="submit" className="tx-key tx-key--lg tx-key--block" aria-busy={step === "making"} disabled={step === "making"}>
            {step === "making" && <LoaderCircle className="tx-spin" size={20} aria-hidden="true" />}
            {step === "making" ? "One moment" : "Go to payment"}
          </button>
          <Key block variant="ink" href={whatsappLink(joinMessage("before"))} external>
            <MessageCircle size={19} className="tx-wa-glyph" aria-hidden="true" />
            Ask a coach on WhatsApp
          </Key>
        </form>
      )}
    </Dialog>
  );
}
