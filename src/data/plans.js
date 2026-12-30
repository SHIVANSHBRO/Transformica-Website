// The three memberships, with the prices charged before crossed out.
// The 7-day money-back guarantee covers Pro and Pro Max only (see Terms §5).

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
      "Email support from nutrition experts",
    ],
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
    summary: "Your own coach, a plan led by your blood work, and a check-in every week.",
    highlights: ["Blood work analysis", "Diet and workout plan written for you", "Weekly 1-on-1 check-in with your coach", "Full access to the Transformica app"],
    included: [
      "Complete blood work analysis, to find deficiencies holding you back",
      "Diet and workout plan written around your body and routine",
      "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working",
      "Not happy with your plan? We change it, up to 2 times",
      "Full access to the Transformica app",
    ],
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
    guarantee: true,
  },
];

/** Sold on its own page (/glp-1), not beside the three memberships. */
export const GLP1_PROGRAMME = { id: "glp-1", name: "GLP-1 programme", duration: "3 months", months: 3, price: 11999 };

export const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;

/** Every plan is shown by the day first, so the three can be compared, and never without `inFull` beside it. */
export const perDay = (plan) => rupees(Math.round(plan.price / ((plan.months * 365) / 12)));
export const perMonth = (plan) => rupees(Math.round(plan.price / plan.months));
/** What's paid, and for how long. */
export const inFull = (plan) => `${rupees(plan.price)} for ${plan.duration}`;

export const planMessage = (plan) =>
  `Hi Transformica, I'd like to join ${plan.fullName} (${inFull(plan)}).`;
