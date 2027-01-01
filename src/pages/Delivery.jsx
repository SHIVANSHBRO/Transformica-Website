import { MessageCircle, Package, Smartphone, Watch } from "lucide-react";
import { LegalContact, LegalPage } from "../components/LegalPage.jsx";
import { PageLink } from "../lib/router.jsx";

const SHORT = [
  { icon: MessageCircle, title: "Plans arrive on your phone", body: "Coaching, diet plans and workout plans are sent online. There's no delivery charge." },
  { icon: Smartphone, title: "The app comes with your plan", body: "Your coach tells you how to get it after you join." },
  { icon: Watch, title: "Pro Max includes a smartwatch", body: "It's sent once your 7-day money-back period is over." },
  { icon: Package, title: "Supplements come by courier", body: "We confirm the price, the delivery charge and the date with you before you pay." },
];

const SECTIONS = [
  {
    id: "plans",
    title: "Coaching, diet and workout plans",
    body: (
      <>
        <p>
          Everything in a coaching plan is delivered online, on WhatsApp and in the Transformica app. Nothing is posted to you and there's no
          delivery charge.
        </p>
        <ul>
          <li>After you pay, a coach messages you on WhatsApp, usually within a day.</li>
          <li>They ask about your food, routine and health, and then write your plan.</li>
          <li>Your coaching runs for the length of the plan you chose, which is shown before you pay.</li>
        </ul>
      </>
    ),
  },
  {
    id: "challenge",
    title: "The 13-week challenge",
    body: (
      <p>
        Your coach messages you on WhatsApp after you join. You send your first check-in photo between 3 and 9 January 2027, and your coach writes your
        diet and workout plan that week. Everyone starts on Sunday, 10 January 2027.
      </p>
    ),
  },
  {
    id: "app",
    title: "The app",
    body: (
      <p>
        The app is on Android, and the iPhone app arrives by 15 January 2027. Your coach sends you what you need to open it. On an iPhone, you log your
        meals and workouts with your coach on WhatsApp until then.
      </p>
    ),
  },
  {
    id: "watch",
    title: "The Pro Max smartwatch",
    body: (
      <p>
        We send the free smartwatch to your address once your 7-day money-back period is over. Your coach asks for the address and tells you
        when it's on its way.
      </p>
    ),
  },
  {
    id: "supplements",
    title: "Supplements",
    body: (
      <>
        <p>
          You order supplements with us on WhatsApp. Before you pay, we confirm the price, the delivery charge and the date to expect it. If we can't
          deliver to your address, we tell you then.
        </p>
        <p>
          If it's late, damaged or not what you ordered, message us and we'll put it right. <PageLink to="refunds" anchor="supplements">What we refund</PageLink>{" "}
          has the details.
        </p>
      </>
    ),
  },
  { id: "contact", title: "Contact us", body: <LegalContact /> },
];

export default function Delivery() {
  return (
    <LegalPage
      title="Delivery"
      intro="How your plan, the app and anything you order from us reaches you."
      updated="1 January 2027"
      short={SHORT}
      sections={SECTIONS}
    />
  );
}
