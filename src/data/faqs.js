// Two groups on the home page: questions about Transformica itself, then the
// general fitness questions the site already answered (kept word for word;
// they bring in search traffic). All of them go into the FAQPage JSON-LD.

import { canPay } from "../lib/pay.js";
import { PLANS, inFull, perDay } from "./plans.js";

const [LITE, PRO, MAX] = PLANS.map((p) => `${p.name} (${inFull(p)}, about ${perDay(p)} a day)`);

export const TRANSFORMICA_FAQS = [
  {
    q: "How does coaching work?",
    a: "Start with the free 2-minute test or a message on WhatsApp. Your coach asks about your food, routine, health and goal, then writes your meal and workout plan. You track your day in the Transformica app: meals, water and steps. On Pro and Pro Max you also check in with your coach every week.",
  },
  {
    q: "Does my plan change every week?",
    a: "No, and it shouldn't. A plan needs time to work, and one that changes every week rarely gets you far. On Pro and Pro Max you check in with your coach every week. If something in your food or workouts isn't working, you talk it through and your coach makes a small change.",
  },
  {
    q: "What if I'm not happy with my plan?",
    a: "Tell us what isn't working. We talk it through with you and change the plan. If the new one still isn't right, we change it again. Lite and Pro include up to 2 of these changes, and Pro Max up to 5. Small changes after a weekly check-in don't count towards them.",
  },
  {
    q: "Which plan should I choose?",
    a: `${LITE} is a low-cost way to try coach-made meal and workout plans. ${PRO} is where most people start: a plan led by your blood work and a weekly check-in with your coach. ${MAX} adds 24×7 WhatsApp support, more changes to your plan and a free smartwatch. It's one payment for the 3 months, not a subscription. If you're unsure, the 2-minute test recommends one.`,
  },
  {
    q: "Do I need a gym?",
    a: "No. Your coach builds workouts around what you have, whether that's a full gym, a pair of dumbbells or a living-room floor. Home-only plans are available on every membership.",
  },
  {
    q: "Can you help with PCOS, thyroid or losing weight after pregnancy?",
    a: "Yes. Our coaches regularly work with PCOS and PCOD, thyroid conditions and post-pregnancy weight loss. Plans are paced around your hormones, energy and recovery, and on Pro and Pro Max your blood work shapes them. We work alongside your doctor, never instead of them.",
  },
  ...(PLANS.every(canPay)
    ? [
        {
          q: "How do I pay?",
          a: "Choose a plan above and pay by UPI, card, netbanking or wallet on Razorpay's secure page. You pay once for the whole plan, and it doesn't renew by itself. Razorpay emails your receipt, and we never see your card details. Want to ask something first? Message a coach on WhatsApp.",
        },
      ]
    : []),
  {
    q: "Can I get a refund?",
    a: "Pro and Pro Max come with a 7-day money-back guarantee from the date of purchase. Ask within those 7 days and the refund goes back to your original payment method, usually within 7–14 business days. The GLP-1 programme isn't covered by it. Lite and supplement purchases can't be refunded once activated or delivered.",
  },
  {
    q: "Is my information private?",
    a: "Yes. Your name and photos are never used without your written consent. The fitness test doesn't store anything about health conditions: that only reaches us if you choose to send it in the WhatsApp message at the end.",
  },
];

export const FITNESS_FAQS = [
  {
    q: "How can I lose belly fat fast at home?",
    a: "Belly fat loss requires a combination of consistent calorie deficit, strength training, and lifestyle adjustments. There is no spot reduction — total body fat must decrease for belly fat to reduce. At Transformica, our coaches design home-based fat loss programs that combine effective routines, customised Indian meal plans, and habit changes around sleep and stress. Most members see visible belly fat reduction within 4–8 weeks when adherence stays above 80%.",
  },
  {
    q: "How many calories should I eat to lose weight?",
    a: "Your calorie target depends on your age, weight, height, activity level, and goals. As a general rule, a daily deficit of 300–500 calories from your maintenance level produces sustainable weight loss of 0.4–0.8 kg per week. Crash diets often backfire by triggering muscle loss and metabolic slowdown. Our coaches use AI-assisted calculations and ongoing weekly check-ins to find your exact sweet spot.",
  },
  {
    q: "What is the best workout plan for weight loss?",
    a: "The most effective weight-loss workout plan combines 3–4 strength training sessions with 2–3 cardio or active recovery sessions per week. Strength training preserves lean muscle while you lose fat, which keeps your metabolism elevated. Pure cardio plans often lead to muscle loss and rebound weight gain. Transformica builds plans personalised to your gym access, schedule, injuries, and experience level.",
  },
  {
    q: "How much protein do I need per day to build muscle?",
    a: "For muscle building, aim for 1.6–2.2 grams of protein per kilogram of body weight per day. A 70 kg adult should target 112–154 g of protein daily, spread across 3–5 meals. Indian vegetarians can hit this target through dal, paneer, tofu, milk, eggs (if eggetarian), and a quality whey or plant protein supplement. Our dieticians design protein-balanced meal plans that respect your dietary preferences.",
  },
  {
    q: "Is intermittent fasting effective for weight loss?",
    a: "Intermittent fasting (IF) can support weight loss because it naturally limits eating windows, often reducing total calorie intake. The 16:8 pattern (eat in 8 hours, fast for 16) is the most popular protocol. However, IF is not magical — long-term results still depend on the quality of food and total calories consumed. IF isn't suitable for everyone, especially those with PCOS, pregnancy, or eating disorders. Always consult a coach before starting.",
  },
  {
    q: "What is the best PCOS / PCOD diet plan?",
    a: "A PCOS-friendly diet focuses on low-glycemic carbs, adequate protein, healthy fats, and anti-inflammatory foods. Avoid refined sugar, white flour, and excessive dairy. Include foods like oats, millets, leafy greens, eggs, fish, nuts, seeds, and berries. Strength training plus brisk walking helps insulin sensitivity. Transformica has dedicated PCOS/PCOD coaches who customise Indian-friendly diets based on your hormonal profile and lifestyle.",
  },
  {
    q: "How long does it take to see results from working out?",
    a: "Most beginners notice strength gains and improved energy within 2–3 weeks. Visible body changes — fat loss and muscle definition — typically appear in 6–8 weeks with consistent training and proper nutrition. Significant transformations such as 8–12 kg fat loss or noticeable muscle build usually require 3–6 months. Consistency matters far more than intensity in the early weeks. Our 90-day plans are designed around this realistic timeline.",
  },
  {
    q: "Can I lose weight without going to the gym?",
    a: "Yes, absolutely. Bodyweight exercises, resistance bands, and household items can deliver excellent results when programmed correctly. Walking 8,000–10,000 steps daily, doing 3 home strength sessions per week, and following a calorie-controlled diet is enough to lose 0.4–0.7 kg per week. Transformica Lite includes complete no-gym home workout plans for members who prefer exercising at home.",
  },
  {
    q: "What should I eat before and after a workout?",
    a: "Before a workout (1–2 hours): a moderate carb plus small protein meal — for example, oats with banana, or roti with paneer bhurji. After a workout (within 60 minutes): protein with carbs to support recovery — such as a whey shake with banana, eggs with toast, or chicken with rice. Hydration matters as much as food. Our app's smart meal planner auto-suggests pre and post workout meals based on your training schedule.",
  },
  {
    q: "How can I lose weight after pregnancy?",
    a: "Postpartum weight loss should be gradual and patient — never crash diet, especially while breastfeeding. Wait for your doctor's clearance (usually 6–8 weeks post-delivery) before structured workouts. Start with walking, pelvic floor work, and gentle strength training. Calorie intake should be 300–500 below maintenance, with high protein for healing. Many of our members have lost 13+ kg postpartum following our specialised mother-friendly programs.",
  },
  {
    q: "What is the difference between fat loss and weight loss?",
    a: "Weight loss measures total body weight change — including fat, muscle, and water. Fat loss specifically targets body fat while preserving lean muscle. Quick weight loss often comes from water and muscle, which reduces metabolism and causes rebound. True transformation focuses on fat loss with muscle retention or growth — the look of a leaner, stronger body even if the scale moves slowly. This is what we call body recomposition.",
  },
  {
    q: "How many days per week should I work out?",
    a: "For most people, 3–5 strength sessions per week is the sweet spot. Beginners can start with 3 full-body workouts to build a foundation. Intermediate to advanced lifters can train 4–5 days using upper-lower or push-pull-legs splits. Active rest days (walking, yoga, mobility) accelerate recovery. Training 6–7 days without proper recovery often leads to plateaus and injury.",
  },
  {
    q: "Are supplements like whey protein and creatine safe?",
    a: "Yes, when sourced from reputable brands and used as directed. Whey protein is simply concentrated milk protein — safe for healthy adults. Creatine monohydrate is one of the most researched supplements in the world, with proven benefits for strength and recovery. Both have decades of safety data when consumed within recommended doses. Transformica only sells genuine, internationally certified supplements through our Supplement Lab.",
  },
  {
    q: "How can I stay consistent and motivated to work out?",
    a: "Motivation is unreliable — systems and accountability win. Schedule workouts like meetings, prepare meals in advance, track progress weekly with photos and measurements, and have a coach who checks in. Small wins (logging a workout, hitting protein targets) build momentum. Our weekly 1-on-1 check-ins are specifically designed to break consistency plateaus and rekindle motivation when life gets in the way.",
  },
  {
    q: "What is body recomposition (losing fat while gaining muscle)?",
    a: "Body recomposition is the simultaneous process of losing fat and gaining muscle, leading to a leaner, more defined physique without dramatic weight changes. It requires a small calorie deficit (or maintenance), high protein intake (1.8–2.2 g/kg), progressive strength training, and adequate sleep. It's most achievable for beginners, returning lifters, or those with higher body fat. Our coaches specialise in recomp programs that produce visible changes in 12–16 weeks.",
  },
];
