// The three memberships, with the prices charged before crossed out.
// The 7-day money-back guarantee covers Pro, Pro Care and Pro Max only (see
// Terms §5). No plan includes blood tests: members send a report from their own
// lab, and a coach (or, on the GLP-1 programme, a specialist) analyses it.

/** Messages a member can send Aasha each day, as the app counts them. */
export const AASHA_A_DAY = { lite: 10, pro: 100 };

export const PLANS = [
  {
    id: "lite",
    name: "Lite",
    fullName: "Transformica Lite",
    duration: "1 month",
    months: 1,
    price: 999,
    was: 1500,
    summary: "Coach-made plans for a month, to see how it fits your life.",
    highlights: ["Meal templates and calorie targets", "Home or gym workouts, step by step", "Not happy with your plan? We change it, up to 2 times", "Email support from nutrition experts"],
    included: [
      "Meal templates and calorie targets",
      "Home or gym workout plans, step by step",
      "No-gym home workouts if you prefer",
      "Not happy with your plan? We change it, up to 2 times",
      `Aasha, the AI coach in the app: ${AASHA_A_DAY.lite} messages a day`,
      "Email support from nutrition experts",
    ],
    start: "You get your meal templates, calorie target and workout plan.",
    guarantee: false,
  },
  {
    id: "pro",
    name: "Pro",
    fullName: "Transformica Pro",
    duration: "3 months",
    months: 3,
    price: 7997,
    was: 10000,
    badge: "Most popular",
    summary: "Your own coach, a plan written around you, and a check-in every week.",
    highlights: ["Diet and workout plan written for you", "Weekly 1-on-1 check-in with your coach", "Blood report analysis", "Full access to the Transformica app"],
    included: [
      "Diet and workout plan written around your body and routine",
      "Analysis of a blood report you send us, to spot deficiencies. The tests themselves aren't included",
      "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working",
      "Not happy with your plan? We change it, up to 2 times",
      `Full access to the Transformica app, with ${AASHA_A_DAY.pro} messages a day to Aasha, the AI coach`,
    ],
    start: "Send your latest blood report if you have one. Your coach writes your diet and workout plan.",
    guarantee: true,
  },
  {
    id: "pro-max",
    name: "Pro Max",
    fullName: "Transformica Pro Max",
    duration: "3 months",
    months: 3,
    price: 24999,
    was: 30000,
    once: true, // one payment for the 3 months, not a subscription
    summary: "The most support we offer, with experts you can message day or night.",
    bonus: "Free smartwatch included",
    highlights: ["Everything in Pro", "24×7 WhatsApp support from experts", "Not happy with your plan? We change it, up to 5 times"],
    included: [
      "Everything in Pro",
      "Free smartwatch for steps, heart rate and sleep, sent once your 7-day money-back period is over",
      "24×7 WhatsApp support from experts",
      "Not happy with your plan? We change it, up to 5 times instead of 2",
    ],
    start: "Send your latest blood report if you have one, and your coach writes your plan. Your smartwatch follows once the 7-day money-back period is over.",
    guarantee: true,
  },
];

/** Pro for people with a thyroid condition, PCOS or another medical condition.
 *  Sold on the pages about them, under the three cards and by the fitness test.
 *  `offer`: the crossed-out price is the regular one, not an earlier one. */
export const PRO_CARE = {
  id: "pro-care",
  name: "Pro Care",
  fullName: "Transformica Pro Care",
  duration: "3 months",
  months: 3,
  price: 9999,
  was: 15000,
  offer: true,
  summary: "Everything in Pro, planned around your thyroid, PCOS or other medical condition.",
  highlights: ["Everything in Pro", "Food and training planned around your condition and medicines", "Your blood report read before the plan is written"],
  included: [
    "Everything in Pro",
    "Food and training planned around your condition, and around when you take your medicines",
    "Your blood report analysed before the plan is written. The tests themselves aren't included",
    "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working",
    "Not happy with your plan? We change it, up to 2 times",
  ],
  start: "Send your latest blood report and tell your coach which medicines you take. The plan is written around both.",
  guarantee: true,
};

/** Sold on its own page (/glp-1), not beside the three memberships. */
export const GLP1_PROGRAMME = {
  id: "glp-1",
  name: "GLP-1 programme",
  fullName: "the GLP-1 programme",
  duration: "3 months",
  months: 3,
  price: 11999,
  was: 18000,
  offer: true,
  start: "Get your blood tests done at any lab you like, and pay the lab directly. A specialist analyses them and contacts you on a voice call.",
};

/** Pro at a lower price for the January challenge (/challenge, data/challenge.js). */
export const CHALLENGE = {
  id: "challenge",
  leastKg: 10, // to lose by the end, for the money back and for the prizes
  next: 7999, // the price once the places at this one have gone
  name: "13-week challenge",
  fullName: "the 13-week challenge",
  duration: "13 weeks",
  months: 3,
  price: 2999,
  was: PLANS.find((p) => p.id === "pro").price,
  offer: true,
  start: "Take your first check-in photo with that day's newspaper, between 3 and 9 January. Your coach writes your diet and workout plan.",
};

/** Everything that can be paid for on this website. */
export const ALL_PLANS = [...PLANS, PRO_CARE, GLP1_PROGRAMME, CHALLENGE];

export const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;

/** What comes back when the specialist says no and someone moves to Pro. */
export const GLP1_BACK = rupees(GLP1_PROGRAMME.price - PLANS.find((p) => p.id === "pro").price);

/** The refund rule in one line, for the moment before someone pays (Terms §5). */
export function refundNote(plan) {
  if (plan.guarantee) return "Not for you? Ask within 7 days of paying and get all your money back.";
  if (plan === CHALLENGE) return `Your ${rupees(plan.price)} comes back if you keep to the plan for all 13 weeks and lose ${plan.leastKg} kg or more. The 7-day money-back guarantee doesn't apply to the challenge.`;
  if (plan === GLP1_PROGRAMME) return `If the specialist says no, you move to Pro and get ${GLP1_BACK} back. The 7-day money-back guarantee doesn't cover this programme.`;
  return "Lite can't be refunded once it's activated.";
}

/** Every plan is shown by the day first, so the three can be compared, and never without `inFull` beside it. */
export const perDay = (plan) => rupees(Math.round(plan.price / ((plan.months * 365) / 12)));
export const perMonth = (plan) => rupees(Math.round(plan.price / plan.months));
/** What's paid, and for how long. */
export const inFull = (plan) => `${rupees(plan.price)} for ${plan.duration}`;

/** How the crossed-out price is read aloud. */
export const wasLabel = (plan) => `${plan.offer ? "regular price" : "was"} ${rupees(plan.was)}`;

export const planMessage = (plan) =>
  `Hi Transformica, I'd like to join ${plan.fullName} (${inFull(plan)}).`;
