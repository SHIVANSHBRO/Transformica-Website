// The challenge's rules and questions. When a rule changes, change it here and
// in pages/Terms.jsx.
import { cite } from "../goals/sources.js";
import { CHECKOUT } from "../lib/switches.js";
import { canPay } from "../lib/pay.js";
import { KEEP, LEAST_KG as KG, PLACES, PRIZES, WEEKS } from "./challenge.js";
import { CHALLENGE, PRO_CARE, rupees } from "./plans.js";

const PRICE = rupees(CHALLENGE.price);
const NEXT = rupees(CHALLENGE.next);
const CARE = rupees(PRO_CARE.price);
const STACKS = PRIZES.map((p) => rupees(p.worth)).join(" / ");
const online = CHECKOUT || canPay(CHALLENGE);
const SAFE = cite(["pace", "NHS, UK"]);

export const RULES = [
  {
    t: "Joining",
    list: [
      `${PRICE} covers Transformica Pro for 3 months. There are ${PLACES} places at this price. After ${PLACES} places, the price is ${NEXT}.`,
      "Joining closes on Saturday, 9 January at 11:59 pm.",
      `You need to be 18 or older, with ${KG} kg or more to lose. Not sure that's you? Ask a coach before you pay.`,
      "Send your first check-in photo between 3 and 9 January. The challenge starts on 10 January.",
      "On an iPhone, log your meals and workouts with your coach on WhatsApp until the iPhone app arrives, by 15 January.",
    ],
  },
  { t: "Every week", list: KEEP.map((k) => `${k.title}. ${k.text}`) },
  {
    t: "Weighing yourself",
    list: [
      "Weigh in the morning, before food, in light clothes and on the same scale each time.",
      "Your last check-in is the same: in the morning, before food, by 11 April.",
    ],
  },
  {
    t: `Getting your ${PRICE} back`,
    list: [
      `Do the three weekly things for all ${WEEKS} weeks. A week counts when you've logged at least 6 of its 7 days.`,
      `Lose ${KG} kg or more between your first and last check-in.`,
      "We check your records on 11 April. The money goes back the way you paid, 7 to 14 working days after that, so around the end of April.",
      "The 7-day money-back guarantee on our other plans doesn't apply to the challenge.",
    ],
  },
  {
    t: "Staying safe",
    list: [
      "Don't starve yourself or stop drinking water to reach the number. It isn't worth it, and it shows in your logs.",
      "If you lose more than about 1.5 kg in a week, your coach checks that you're eating enough and changes the plan if you aren't.",
      "If carrying on isn't safe for you, we can pause your challenge. You keep your coach for the rest of your 3 months.",
    ],
  },
  {
    t: "Prizes",
    list: [
      `The best three transformations among women, and the best three among men, win supplement stacks worth ${STACKS} at MRP. Winners are announced on 15 April.`,
      "We rank people by the share of their starting weight they lost. Going from 80 kg to 68 kg is 15%. If two people are level, their photos decide.",
      "Transformica's coaches are the judges. They go by your check-in weights, photos and logs.",
      `You need to lose ${KG} kg or more to win one.`,
      "Final photos go through a check on our server for AI. If a photo was made or changed with AI, you can't claim a prize. Keep the original file from your phone in case we ask for it.",
    ],
  },
];

export const FAQS = [
  { q: `Do I really get the full ${PRICE} back?`, a: `Yes, all of it, if you do two things. Keep to your plan for all ${WEEKS} weeks: log your meals at least 6 days a week, do the workouts your coach planned, and send your weekly weight and photo. And lose ${KG} kg or more between your first and last check-in. We check both on 11 April.` },
  { q: "How do I know you'll actually send the money?", a: `The rules are written on this page and in our terms, and they're the same for everyone. We check the records on 11 April. Then the ${PRICE} goes back ${online ? "through Razorpay " : ""}to the account or card you paid from, 7 to 14 working days later, so around the end of April. It's money in your account, not credit towards another plan.` },
  { q: "Is my weight checked fairly?", a: "You weigh in the same way at the start and at the end: in the morning, before food, in light clothes, with that day's newspaper in the photo. Your coach also sees your weight and a photo every week in between." },
  { q: "What if I lose 8 or 9 kg?", a: `Then the ${PRICE} doesn't come back, and you can't win a prize. You've still had everything in Pro for 3 months at the challenge price.` },
  { q: "What if I fall ill or have to travel?", a: "Tell your coach that week. They change the plan to what you can do, and you follow the new one. You also have one day a week when you don't need to log." },
  { q: "Do I need a gym?", a: `No. Tell us what you have. Your coach can plan the ${WEEKS} weeks with a school bag, two water bottles and a chair.` },
  { q: "Are blood tests included?", a: "No. None of our plans include the tests. If you send a recent report from your own lab, your coach analyses it and plans around what it shows." },
  { q: "I have thyroid, PCOS, diabetes or another condition. Can I join?", a: `Yes. Tell your coach about your condition and medicines before your first check-in, so your plan allows for them. If you want food and training built around the condition itself, that's ${PRO_CARE.name}, which costs ${CARE} for 3 months.` },
  { q: "I'm pregnant or breastfeeding. Can I join?", a: "Not while you're pregnant, because this challenge is about losing weight. If you're breastfeeding, talk to a coach first. You need more food than usual, and the plan has to allow for that." },
  { q: `Is it safe to lose ${KG} kg in ${WEEKS} weeks?`, a: `For someone with that much to lose, yes. It works out at about 0.8 kg a week, and the NHS advises 0.5 to 1 kg. Our members lose about 8 kg in 12 weeks on average, so ${KG} kg is a stretch and not everyone will get there. If you start losing much faster than that, your coach slows you down. If you don't have ${KG} kg to lose, this isn't the right plan for you. Pro is the same coaching without the target.`, from: SAFE },
  { q: "Why a newspaper?", a: "It proves which day the photo was taken. The date on a phone can be changed. Tomorrow's front page can't be printed today." },
  { q: "Who sees my photos?", a: "Your coach, and whoever checks the results. We show a photo on our website only if you agree in writing." },
  { q: "Does it work on an iPhone?", a: "Yes. The iPhone app arrives by 15 January. Until then, log your meals and workouts with your coach on WhatsApp." },
  { q: "What if I can't pay online?", a: "You can pay by UPI, card or net banking. If none of them works for you, message us on WhatsApp. A coach sends you a payment link, and someone in your family can pay it for you." },
  { q: "Is there a 7-day money-back guarantee?", a: `Not on the challenge. The way to get your money back here is to keep to your plan and lose ${KG} kg or more. Pro, Pro Care and Pro Max have the 7-day guarantee at their usual prices.` },
];
