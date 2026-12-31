// Two groups on the home page: questions about Transformica itself, then general
// fitness questions. All of them go into the FAQPage JSON-LD. The fitness answers
// were rewritten on 31 December 2026 against the study or guideline in `from`
// ([name, address]), which is shown under each one. Keep it that way: no number
// without something to check it against.

import { canPay } from "../lib/pay.js";
import { PLANS, PRO_CARE, inFull, perDay } from "./plans.js";

const [LITE, PRO, MAX, CARE] = [...PLANS, PRO_CARE].map((p) => `${p.name} (${inFull(p)}, about ${perDay(p)} a day)`);

export const TRANSFORMICA_FAQS = [
  {
    q: "How does coaching work?",
    a: "Start with the free 2-minute test or a message on WhatsApp. Your coach asks about your food, routine, health and goal, then writes your meal and workout plan. You log your meals, water, steps and workouts in the Transformica app. On every plan except Lite you also check in with your coach every week.",
  },
  {
    q: "Does my plan change every week?",
    a: "No. Your weight can move by a kilo or more in a day with water and salt alone, so it takes a few weeks on the same plan to see if it's working. On every plan except Lite you check in with your coach every week. If something isn't working, you talk it through and your coach makes a small change.",
  },
  {
    q: "What if I'm not happy with my plan?",
    a: "Tell us what isn't working. We talk it through with you and change the plan. If the new one still isn't right, we change it again. Lite, Pro and Pro Care include up to 2 of these changes, and Pro Max up to 5. Small changes after a weekly check-in don't count towards them.",
  },
  {
    q: "Which plan should I choose?",
    a: `${LITE} is a low-cost way to try coach-made meal and workout plans. ${PRO} is where most people start: a plan written for you and a weekly check-in with your coach. ${CARE} is Pro planned around a thyroid condition, PCOS or another medical condition. ${MAX} adds 24×7 WhatsApp support, more changes to your plan and a free smartwatch. It's one payment for the 3 months, not a subscription. If you're unsure, the 2-minute test recommends one.`,
  },
  {
    q: "Are blood tests included?",
    a: "No. On Pro, Pro Care and Pro Max you send us a blood report and we analyse it. If you don't have a recent one, your coach tells you which tests are worth doing. You get them done at any lab you like and pay the lab.",
  },
  {
    q: "Do I need a gym?",
    a: "No. Your coach builds workouts around what you have, whether that's a full gym, a pair of dumbbells or a living-room floor. Home-only plans are available on every membership.",
  },
  {
    q: "Can you help with PCOS, thyroid or losing weight after pregnancy?",
    a: "Yes, our coaches work with all three. For PCOS, PCOD, a thyroid condition or diabetes, choose Pro Care: food and training are planned around your condition, your medicines and your blood report. For weight loss after pregnancy, Pro is usually enough. Your doctor stays in charge of your treatment.",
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
    a: "Pro, Pro Care and Pro Max come with a 7-day money-back guarantee from the date of purchase. Ask within those 7 days and the refund goes back to your original payment method, usually within 7 to 14 business days. The GLP-1 programme isn't covered by it. Lite and supplement purchases can't be refunded once activated or delivered.",
  },
  {
    q: "Is my information private?",
    a: "Yes. Your name and photos are never used without your written consent. The fitness test doesn't store anything about health conditions: that only reaches us if you choose to send it in the WhatsApp message at the end.",
  },
];

export const FITNESS_FAQS = [
  {
    q: "How can I lose belly fat fast at home?",
    a: "You can't choose where the fat comes off. Researchers have compared a trained part of the body with an untrained one, and the trained part didn't lose more fat. Belly fat goes as total fat goes: eat a little less than you burn, get enough protein, walk every day and do two or three strength sessions a week. All of that works at home. Aim for half a kilo to one kilo a week.",
    from: [["Human Movement, 2021", "https://doi.org/10.5114/hm.2022.110373"], ["NHS", "https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/tips-to-help-you-lose-weight/"]],
  },
  {
    q: "How many calories should I eat to lose weight?",
    a: "Work out what you burn in a day and eat 300 to 500 calories less. That comes to roughly 0.3 to 0.5 kg a week, and it slows a little as you get lighter. People with more to lose can often go faster. If you want to keep your muscle, a review of strength-training studies advises against a gap above 500 calories a day. Your coach sets your number from your age, height, weight and activity, then checks it against what the scale does.",
    from: [["Scandinavian Journal of Medicine & Science in Sports, 2022", "https://doi.org/10.1111/sms.14075"]],
  },
  {
    q: "What is the best workout plan for weight loss?",
    a: "The one you'll still be doing in three months. Food creates most of the weight loss, and strength training makes more of it fat and less of it muscle. The World Health Organization advises 150 to 300 minutes of moderate activity a week, such as brisk walking, plus strength work on two or more days. Your coach fits that to your gym access, your schedule and any injuries.",
    from: [["WHO guidelines, 2020", "https://doi.org/10.1136/bjsports-2020-102955"], ["BMJ Open Sport & Exercise Medicine, 2025", "https://doi.org/10.1136/bmjsem-2024-002363"]],
  },
  {
    q: "How much protein do I need per day to build muscle?",
    a: "About 1.6 g for each kilo you weigh. When 49 studies were pooled, eating more than that didn't build more muscle on average. For a 70 kg adult it's about 112 g a day, shared over three or four meals. Vegetarians can get there with dal, paneer, curd, soya, tofu and milk, plus whey if meals fall short. Our protein calculator works out your number and adds up your day in rotis and katoris.",
    from: [["British Journal of Sports Medicine, 2018", "https://doi.org/10.1136/bjsports-2017-097608"]],
  },
  {
    q: "Is intermittent fasting effective for weight loss?",
    a: "It works about as well as an ordinary diet, not better. A 2026 Cochrane review found little or no difference in weight lost between fasting and standard diet advice. It suits some people because they eat less without counting. If skipping breakfast makes you overeat at night, it isn't for you. Don't fast if you're pregnant or breastfeeding or have had an eating disorder. If you take medicine for diabetes, ask your doctor first, because your sugar can drop too low.",
    from: [["Cochrane, 2026", "https://doi.org/10.1002/14651858.CD015610.pub2"]],
  },
  {
    q: "What is the best PCOS / PCOD diet plan?",
    a: "There isn't one. The 2023 international PCOS guideline found no diet better than another for weight, hormones or periods. What matters is a balanced diet you can keep up, a small calorie gap if you want to lose weight, and regular exercise. You don't have to give up rice, milk or gluten. Our coaches start from what your family already cooks, put protein in every meal and change portions before they change foods.",
    from: [["International PCOS guideline, 2023", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10505534/"]],
  },
  {
    q: "How long does it take to see results from working out?",
    a: "Strength comes first. Most beginners lift more within a few weeks, because the body learns the movement before the muscle grows. Muscle you can see usually takes two to three months. Fat loss follows the scale: at half a kilo a week, that's about 6 kg in 12 weeks. Our members lose 8 kg on average in about 12 weeks. Some lose more and some less.",
  },
  {
    q: "Can I lose weight without going to the gym?",
    a: "Yes. Weight loss comes mostly from food, and you can build muscle at home. When 28 studies compared light and heavy weights, muscles grew the same as long as each set was taken to the point where another repetition wasn't possible. Squats, push-ups, rows with a loaded bag and resistance bands all count. Add a daily walk. Any Transformica plan can be written for home only.",
    from: [["Medicine & Science in Sports & Exercise, 2021", "https://doi.org/10.1249/MSS.0000000000002585"]],
  },
  {
    q: "What should I eat before and after a workout?",
    a: "Before: something with carbs that sits well, an hour or two earlier, such as a banana, poha or a roti with paneer. After: your next normal meal, with protein in it. You don't have to rush it. When 23 studies of protein timing and muscle growth were pooled, the total protein eaten over the day mattered and the timing didn't. Drink water before, during and after.",
    from: [["Journal of the International Society of Sports Nutrition, 2013", "https://doi.org/10.1186/1550-2783-10-53"]],
  },
  {
    q: "How can I lose weight after pregnancy?",
    a: "Slowly, once you've healed. Walking and pelvic floor work can start as soon as you feel able. Harder exercise usually waits 6 to 12 weeks, and longer after a C-section. If you breastfeed, you need about 330 to 400 more calories a day than before the pregnancy, so skip strict diets. In a small trial, mothers who lost about half a kilo a week from a month after birth had babies who grew normally.",
    from: [["CDC", "https://www.cdc.gov/breastfeeding-special-circumstances/hcp/diet-micronutrients/maternal-diet.html"], ["New England Journal of Medicine, 2000", "https://doi.org/10.1056/NEJM200002173420701"]],
  },
  {
    q: "What is the difference between fat loss and weight loss?",
    a: "Weight loss is everything the scale shows: fat, muscle, water and the food in your gut. Fat loss is only the fat. The first kilo or two of any diet is mostly water, which is why it goes quickly and comes back quickly. To lose mainly fat, keep the calorie gap moderate, eat enough protein and train for strength. In pooled trials, dieters who lifted lost as much weight as those who didn't, but more of it was fat.",
    from: [["BMJ Open Sport & Exercise Medicine, 2025", "https://doi.org/10.1136/bmjsem-2024-002363"]],
  },
  {
    q: "How many days per week should I work out?",
    a: "Two or three strength sessions are enough for most people. Four or five is fine if you enjoy it. What counts is how much work each muscle does over the week: across 25 studies, splitting the same amount over more days made no real difference to muscle growth. Give a muscle a day off before you train it hard again, and walk on the days in between.",
    from: [["Journal of Sports Sciences, 2019", "https://doi.org/10.1080/02640414.2018.1555906"]],
  },
  {
    q: "Are supplements like whey protein and creatine safe?",
    a: "For healthy adults, yes. Whey is milk protein in a scoop. Creatine monohydrate is one of the most studied supplements there is, and 3 to 5 g a day is well tolerated. Don't take creatine if you have kidney disease, and pick a plant protein if milk upsets your stomach. Buy sealed packs with the maker's details and an FSSAI licence number on the label. You don't need either one to lose weight.",
    from: [["Journal of the International Society of Sports Nutrition, 2021", "https://doi.org/10.1186/s12970-021-00412-w"]],
  },
  {
    q: "How can I stay consistent and motivated to work out?",
    a: "Fix the days and times, make the first session short, and write things down. A review of 22 studies found that people who kept track of their food, exercise or weight lost more. Decide tomorrow's meals the night before. And tell someone who'll notice when you stop. On Pro and Pro Max that's your coach, who talks to you every week.",
    from: [["Journal of the American Dietetic Association, 2011", "https://doi.org/10.1016/j.jada.2010.10.008"]],
  },
  {
    q: "What is body recomposition (losing fat while gaining muscle)?",
    a: "It means losing fat and gaining muscle in the same months, so your shape changes more than your weight does. It works best if you're new to lifting, coming back after a break or carrying a lot of fat. Lift two to four times a week, eat about 1.6 g of protein per kilo and keep the calorie gap small. In pooled studies, a gap of about 500 calories a day was enough to stop muscle from growing.",
    from: [["Scandinavian Journal of Medicine & Science in Sports, 2022", "https://doi.org/10.1111/sms.14075"], ["British Journal of Sports Medicine, 2018", "https://doi.org/10.1136/bjsports-2017-097608"]],
  },
];
