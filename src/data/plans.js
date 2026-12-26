// The three memberships, with the prices charged before crossed out.
// The 7-day money-back guarantee covers Pro and Pro Max only (see Terms §5).

export const PLANS = [
  {
    id: "lite",
    name: "Lite",
    fullName: "Transformica Lite",
    duration: "1 month",
    price: 999,
    was: 1500,
    summary: "Coach-made plans for a month, to see how it fits your life.",
    highlights: ["Meal templates and calorie targets", "Home or gym workouts, step by step", "Up to 2 changes to your plan", "Email support from nutrition experts"],
    included: [
      "Meal templates and calorie targets",
      "Home or gym workout plans, step by step",
      "No-gym home workouts if you prefer",
      "Up to 2 changes to your plan",
      "Email support from nutrition experts",
    ],
    guarantee: false,
  },
  {
    id: "pro",
    name: "Pro",
    fullName: "Transformica Pro",
    duration: "3 months",
    price: 7997,
    was: 10000,
    badge: "Most popular",
    summary: "Your own coach, a plan led by your blood work, and a check-in every week.",
    highlights: ["Blood work analysis", "Diet and workout plan written for you", "Weekly 1-on-1 check-in with your coach", "Full access to the Transformica app"],
    included: [
      "Complete blood work analysis, to find deficiencies holding you back",
      "Diet and workout plan written around your body and routine",
      "Weekly 1-on-1 check-in with your coach",
      "Up to 2 changes to your plan",
      "Full access to the Transformica app",
    ],
    guarantee: true,
  },
  {
    id: "pro-max",
    name: "Pro Max",
    fullName: "Transformica Pro Max",
    duration: "1 month",
    billing: "per month, billed monthly",
    price: 8333,
    was: 10000,
    summary: "The most support we offer. Take it for 3 months and the smartwatch is free.",
    bonus: "Free smartwatch with 3 months of Pro Max",
    highlights: ["Everything in Pro", "24×7 WhatsApp support from experts", "Up to 5 changes to your plan"],
    included: [
      "Everything in Pro",
      "Free smartwatch with 3 months of Pro Max: steps, heart rate and sleep",
      "24×7 WhatsApp support from experts",
      "Up to 5 changes to your plan, instead of 2",
    ],
    guarantee: true,
  },
];

export const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;

export const planMessage = (plan) =>
  `Hi Transformica, I'd like to join ${plan.fullName} (${rupees(plan.price)} ${plan.billing ?? `for ${plan.duration}`}).`;
