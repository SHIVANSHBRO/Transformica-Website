import { lazy, useMemo, useState } from "react";
import { CalendarHeart, Dumbbell, MessageCircle, Salad, Shirt } from "lucide-react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/wedding.webp";
import functionStill from "../assets/goals/wedding-functions.webp";
import dayStill from "../assets/goals/wedding-day.webp";
import { useMedia } from "../lib/useMedia.js";
import { ASKS } from "./asks.js";
import { GoalClosing, MealTable, Nudge, Voice, WithCoach } from "./coach.jsx";
import { MoveCards } from "./Moves.jsx";
import { Band, GoalHero, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Slide, Sources, useGlide, useNote } from "./parts.jsx";
import { pick } from "./sources.js";

const Scene = lazy(() => import("../three/goals/GarlandScene.jsx"));
const SOURCES = pick("ninGuide", "harvard", "slowFast", "gallstones", "protein", "lift", "ifct");
const ASK = { message: ASKS.wedding };

const DAY = 86400000;
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromIso = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};
const nice = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

const feet = (cm) => {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
};

const HOLD = 2; // no losing in the last two weeks
const active = (weeks) => Math.max(0, weeks - HOLD);

/* ─── what's realistic by then ─────────────────────────────────────────── */
// Nobody needs to go below the middle of the healthy range (BMI 18.5 to 23
// for Asians), so the lines stop there whatever the date.
const STOP_BMI = 21;

function Realistic({ weeks }) {
  const [kg, setKg] = useState(72);
  const [cm, setCm] = useState(160);
  const room = Math.max(0, kg - STOP_BMI * (cm / 100) ** 2);
  const n = active(weeks);
  const steady = 0.5; // India's national guidelines: half a kilo a week is safe
  const upper = Math.min(0.9, kg * 0.01); // two pounds a week, less for lighter people
  const low = Math.min(room, kg * 0.15, steady * n);
  const high = Math.min(room, kg * 0.2, Math.max(steady, upper) * n);
  const gl = useGlide(low);
  const gh = useGlide(high);
  const maxKg = Math.max(8, Math.ceil(high / 4) * 4);
  const wide = useMedia("(min-width: 700px)");
  const W = wide ? 600 : 360;
  const px = (w) => 46 + (w / Math.max(4, weeks)) * (W - 80);
  const end = W - 34;
  const py = (k) => 24 + (k / maxKg) * 190;
  const round = (x) => (x < 1 ? "under 1" : Math.round(x));
  const range = round(low) === round(high) ? `${round(low)}` : `${round(low)} to ${round(high)}`;
  return (
    <div className="gp-real">
      <div className="gp-two">
        <Slide label="Your weight now" min={45} max={130} value={kg} onChange={setKg} show={`${kg} kg`} />
        <Slide label="Your height" min={140} max={195} value={cm} onChange={setCm} show={`${cm} cm, ${feet(cm)}`} />
      </div>
      <svg viewBox={`0 0 ${W} 260`} role="img" aria-label={`Likely loss by the wedding: ${range} kg`}>
        {[0, 0.5, 1].map((k) => (
          <g key={k}>
            <path d={`M46 ${py(k * maxKg)}H${end}`} className="gp-grid" />
            <text x="38" y={py(k * maxKg) + 5} textAnchor="end">
              {k ? `-${Math.round(k * maxKg)}` : "Now"}
            </text>
          </g>
        ))}
        <path d={`M46 24L${px(n)} ${py(gh)}H${end}V${py(gl)}H${px(n)}Z`} className="gp-real__band" />
        <path d={`M46 24L${px(n)} ${py(gl)}H${end}`} className="gp-real__line" />
        <path d={`M46 24L${px(n)} ${py(gh)}H${end}`} className="gp-real__line gp-real__line--hi" />
        {weeks > HOLD && <rect x={px(n)} y="24" width={end - px(n)} height="190" className="gp-real__hold" />}
        <text x="46" y="244">
          Today
        </text>
        <text x={end} y="244" textAnchor="end">
          The day
        </text>
        {wide && weeks >= 6 && (
          <text x={Math.min(px(n) - 6, end - 78)} y="244" textAnchor="end">
            Final fitting
          </text>
        )}
      </svg>
      <p className="gp-say" aria-live="polite">
        {n < 1 ? (
          <>
            <b>Too close to lose fat safely.</b> Spend these days on sleep, water, protein and easy walks. You'll feel better for it.
          </>
        ) : room < 1 ? (
          <>
            <b>You're already at a healthy weight for your height.</b> Strength, posture and sleep will do more for you than a smaller
            number.
          </>
        ) : (
          <>
            <b className="tx-num">Around {range} kg by then,</b> if you start this week and hold steady for the last two.
            {high >= room && " That's also where we'd stop, because it's a healthy weight for your height."}
          </>
        )}
      </p>
      <p className="gp-small">
        The lower line is half a kilo a week, the pace India's national guidelines call safe. <Ref s="ninGuide" /> The upper line is up to
        two pounds, or 1% of your weight, a week, <Ref s="harvard" /> which suits people with more to lose. Both stop at a BMI of 21,
        inside the healthy range for Asians. <Ref s="ninGuide" /> The shaded strip is the last two weeks, for holding steady. Real weeks go
        up and down, and some people lose less.
      </p>
    </div>
  );
}

/* ─── the countdown ────────────────────────────────────────────────────── */
const PHASES = [
  { id: "base", name: "Set the base", color: "#8E4A9E", share: 0.25, food: "Regular meals, protein in each, sweets on two chosen days.", train: "Learn the moves. Two strength days, daily walks." },
  { id: "lean", name: "Lean down", color: "#D2446E", share: 0.75, food: "Smaller portions of rice, roti and oil. Protein stays high.", train: "Three strength days. 8,000 steps if you can." },
  { id: "hold", name: "Hold and rest", color: "#F29E38", share: 0, food: "Eat enough to keep your weight still. Clothes are fitted now.", train: "Lighter sessions. Nothing new that could leave you sore." },
  { id: "week", name: "Wedding week", color: "#FFC83D", share: 0, food: "Familiar food, water, early dinners when you can.", train: "Walks and stretches. Sleep comes first." },
];

function Countdown({ weeks, date }) {
  const parts = useMemo(() => {
    const week = Math.min(1, weeks);
    const hold = Math.min(1, Math.max(0, weeks - 1));
    const rest = Math.max(0, weeks - 2);
    const base = Math.min(4, Math.round(rest * 0.25));
    return [base, rest - base, hold, week].map((w, i) => ({ ...PHASES[i], w })).filter((p) => p.w > 0);
  }, [weeks]);
  const [open, setOpen] = useState("lean");
  const cur = parts.find((p) => p.id === open) ?? parts[0];
  let from = 0;
  const ranges = parts.map((p) => {
    const r = [from, from + p.w];
    from += p.w;
    return r;
  });
  const [a, b] = ranges[parts.indexOf(cur)];
  const start = new Date(date.getTime() - weeks * 7 * DAY);
  const day = (w) => new Date(start.getTime() + w * 7 * DAY).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return (
    <div className="gp-count">
      <div className="gp-count__bar" role="radiogroup" aria-label="Stage of the countdown">
        {parts.map((p) => (
          <button key={p.id} type="button" role="radio" aria-checked={p === cur} style={{ flexGrow: Math.max(p.w, weeks * 0.1), "--c": p.color }} onClick={() => setOpen(p.id)}>
            <b>{p.name}</b>
            <span className="tx-num">
              {p.w} {p.w === 1 ? "week" : "weeks"}
            </span>
          </button>
        ))}
      </div>
      <div className="gp-count__card" style={{ "--c": cur.color }} key={cur.id} aria-live="polite">
        <p className="gp-count__dates tx-num">
          {day(a)} to {day(b)}
        </p>
        <h3 className="tx-h3">{cur.name}</h3>
        <dl>
          <dt>Food</dt>
          <dd>{cur.food}</dd>
          <dt>Training</dt>
          <dd>{cur.train}</dd>
        </dl>
      </div>
    </div>
  );
}

/* ─── fast against slow ────────────────────────────────────────────────── */
const PACE = {
  slow: { label: "Slow: 0.7% a week", fat: 31, lean: 2.1, weeks: "8.5 weeks" },
  fast: { label: "Fast: 1% a week", fat: 21, lean: -0.2, weeks: "5.3 weeks" },
};

function FastSlow() {
  const [p, setP] = useState("slow");
  const d = PACE[p];
  const fat = useGlide(d.fat);
  const lean = useGlide(d.lean);
  return (
    <div className="gp-pace">
      <Pick label="Pace" options={Object.entries(PACE).map(([id, x]) => ({ id, label: x.label }))} value={p} onChange={setP} />
      <svg viewBox="0 0 420 300" role="img" aria-label={`Fat mass down ${d.fat} percent, muscle ${d.lean > 0 ? "up" : "down"} ${Math.abs(d.lean)} percent`}>
        <path d="M30 90H390" className="gp-axis" />
        <rect x="80" y="90" width="90" height={fat * 5.6} rx="14" className="gp-pace__fat" />
        <rect x="250" y={90 - Math.max(0, lean) * 26} width="90" height={Math.max(4, Math.abs(lean) * 26)} rx={Math.min(14, Math.abs(lean) * 10)} className="gp-pace__lean" />
        <text x="125" y="74" textAnchor="middle">
          Body fat
        </text>
        <text x="295" y={74 - Math.max(0, lean) * 26} textAnchor="middle">
          Muscle
        </text>
        <text x="125" y={90 + fat * 5.6 - 16} textAnchor="middle" className="gp-pace__v">
          -{Math.round(fat)}%
        </text>
        <text x="295" y="124" textAnchor="middle" className="gp-pace__v gp-pace__v--d">
          {lean > 0.05 ? "+" : ""}
          {lean.toFixed(1)}%
        </text>
      </svg>
      <div>
        <p className="gp-say">Same weight lost, about 5.5%. The slower group lost more of it as fat and gained muscle on the way.</p>
        <p>
          That's from 24 athletes who all lifted weights: the slow group took {PACE.slow.weeks}, the fast group {PACE.fast.weeks}.{" "}
          <Ref s="slowFast" />
        </p>
        <p>
          Going to extremes has a price too. In a study of 6,640 dieters, those eating 500 calories a day had three times the risk of
          gallstones needing hospital care compared with a 1,200 to 1,500 calorie diet, though the risk was low for both.{" "}
          <Ref s="gallstones" />
        </p>
      </div>
    </div>
  );
}

/* ─── five functions, five plates ──────────────────────────────────────── */
const g = (mix) => nutrition(mix).protein;
const EVENTS = [
  { dish: "chilla-curd", when: "Haldi, a morning at home", title: "Besan chilla before guests arrive", tip: "Then one good plate of chaat, and no grazing from the snack trays.", protein: g([["chana-dal", 60], ["curd", 100]]) },
  { dish: "roll", when: "Mehendi, hands full for hours", title: "A paneer roll your cousin feeds you", tip: "Have lunch first. After that, the kulfi is yours.", protein: g([["paneer", 80], ["atta", 45]]) },
  { dish: "paneer-tikka", when: "Sangeet, late and loud", title: "Tandoori starters, then dancing", tip: "Two drinks at most, with water between. Skip the midnight dinner.", protein: g([["paneer", 150], ["atta", 30]]) },
  { dish: "bhurji-roti", when: "The wedding, a very long day", title: "A proper breakfast, whatever the muhurat", tip: "Fasting to look slimmer can make you faint in heavy clothes.", protein: g([["egg", 150], ["atta", 30]]) },
  { dish: "chicken-tikka", when: "Reception, standing and smiling", title: "Tikka before you go on stage", tip: "Then the one dessert you really want.", protein: g([["chicken-breast", 120]]) },
];

/* ─── train for what you'll wear ───────────────────────────────────────── */
const OUTFITS = {
  lehenga: {
    label: "Lehenga",
    why: "A heavy skirt hangs off your hips for hours, and a blouse shows your back and arms.",
    moves: [
      { move: "hinge", name: "Romanian deadlift", dose: "3 sets of 8 to 12", why: "Hips and lower back that can carry weight all evening." },
      { move: "row", name: "Bent-over row", dose: "3 sets of 10", why: "Back and posture, for every photo from behind." },
      { move: "press", name: "Overhead press", dose: "3 sets of 8 to 10", why: "Shoulders and arms." },
    ],
  },
  saree: {
    label: "Saree",
    why: "Six yards and a waistline. Good posture does more here than a crash diet.",
    moves: [
      { move: "row", name: "Bent-over row", dose: "3 sets of 10", why: "Pulls the shoulders back so the pallu sits well." },
      { move: "bridge", name: "Glute bridge", dose: "3 sets of 12", why: "Hips and core, with no strain on the back." },
      { move: "march", name: "Standing march", dose: "3 sets of 45 seconds", why: "Balance and core control, useful in heels." },
    ],
  },
  sherwani: {
    label: "Sherwani",
    why: "A straight, structured cut looks best with a strong upper back and a steady waist.",
    moves: [
      { move: "press", name: "Overhead press", dose: "4 sets of 6 to 10", why: "Fills out the shoulder line." },
      { move: "row", name: "Bent-over row", dose: "4 sets of 8 to 12", why: "Upper back, so the chest sits open." },
      { move: "squat", name: "Goblet squat", dose: "3 sets of 8 to 12", why: "Uses the most muscle, so it helps the most with fat loss." },
    ],
  },
  suit: {
    label: "Suit or gown",
    why: "Fitted through the body, so the shape comes from shoulders, back and legs.",
    moves: [
      { move: "incline", name: "Incline push-up", dose: "3 sets of 8 to 15", why: "Chest, arms and core together." },
      { move: "row", name: "Bent-over row", dose: "3 sets of 10", why: "Balances the pushing and helps your posture." },
      { move: "squat", name: "Goblet squat", dose: "3 sets of 8 to 12", why: "Legs that last the whole night." },
    ],
  },
};

const MEALS = [
  { dish: "bhurji-roti", when: "Breakfast", title: "3-egg bhurji and 1 roti", tip: "Paneer bhurji works the same way.", protein: g([["egg", 150], ["atta", 30]]) },
  { dish: "chicken-rice", when: "Lunch", title: "150 g chicken curry, a little rice, salad", tip: "Vegetarian: rajma with 120 g paneer.", protein: g([["chicken-breast", 150], ["rice", 35]]) },
  { dish: "fruit-curd", when: "Evening", title: "A bowl of hung curd with fruit", tip: "Between trials and errands.", protein: g([["hung-curd", 200]]) },
  { dish: "palak-thali", when: "Dinner", title: "Dal, palak, 60 g paneer and 1 roti", tip: "Early if you can, for better sleep.", protein: g([["toor-dal", 40], ["paneer", 60], ["spinach", 80], ["atta", 30]]) },
];

const STEPS = [
  { icon: MessageCircle, when: "Day 1", title: "You tell us the date and the outfits", text: "Functions, fittings, travel, and what your family will be feeding you between them." },
  { icon: Salad, when: "Week 1", title: "A dietitian sets your food", text: "We read your blood work first. Then regular meals with protein in each, and sweets on days you choose." },
  { icon: Dumbbell, when: "The weeks between", title: "You get lean at a steady pace", text: "Short strength sessions for the outfit you'll wear, and a 1-on-1 check-in every week that moves around shopping days." },
  { icon: Shirt, when: "Two weeks before", title: "We stop, so the clothes fit", text: "The loss ends at the final fitting. You hold steady while the tailor finishes." },
  { icon: CalendarHeart, when: "Wedding week", title: "You rest, we keep it simple", text: "Familiar food, water, walks and sleep. Your coach is a message away if a day goes sideways." },
];
const GET = ["Complete blood work analysis", "Diet and workout plan built back from the date", "Weekly 1-on-1 check-in with your coach", "Doctors consulted when your case needs one", "The Transformica app, to log meals by voice"];

const FAQS = [
  { q: "How much weight can I lose in 3 months before my wedding?", a: "At half a kilo a week, twelve weeks with the last two spent holding steady gives about 5 kg. People with more to lose often lose more. Many brides and grooms find their clothes change more than the number does, because strength training keeps the muscle." },
  { q: "My wedding is in a month. Is it too late?", a: "It's late for a big change and fine for a good one. Four weeks of regular meals, less sugar and alcohol, more sleep and three strength sessions a week usually shows in your energy, posture and how clothes sit." },
  { q: "When should the final fitting be?", a: "About two weeks before, once you've stopped trying to lose. Tell your tailor or designer that you're still losing at the first fitting." },
  { q: "Can my partner and I do this together?", a: "Yes, and it helps when the kitchen follows one plan. Portions, training and pace are still set for each of you." },
  { q: "I take medicine for diabetes, blood pressure or thyroid. Can I join?", a: "Yes. Tell us on day one. Doses can need changing as you lose weight, so we plan alongside your doctor or consult one from our panel." },
  { q: "Should I try a detox or juice cleanse in the last week?", a: "No. You'd lose water and some muscle, risk an upset stomach, and turn up tired. Keep to food you know." },
  { q: "What if dieting starts to take over?", a: "Tell your coach that week. If you feel faint, your periods stop or food is on your mind all day, we raise your meals and slow down. If you're skipping meals in secret, bingeing or making yourself sick, Tele MANAS is free on 14416, day or night." },
];

const EVIDENCE = [
  { sure: 2, source: "slowFast", claim: "Slower loss kept more muscle", detail: "Athletes who lost 0.7% of their weight a week gained muscle and lost more fat than those who rushed.", so: "we'd rather start you at 20 weeks than push you at 8." },
  { sure: 3, source: "protein", claim: "Protein protects your shape", detail: "Pooling 47 trials, more protein meant less muscle lost while dieting. Above 1.3 g per kilo looked best, and under 1 g was risky.", so: "protein is planned first, then everything else on the plate." },
  { sure: 3, source: "lift", claim: "Lifting changes what you lose", detail: "Adding strength training to a diet meant more fat lost and less muscle lost, at the same total weight.", so: "three short strength sessions a week, even in shopping season." },
];

/** The garland, and the date it counts down to. The message mentions the date once it's been set. */
function DateStage({ today, text, change, weeks, days }) {
  const note = useNote();
  return (
    <SceneBox scene={Scene} state={{ weeks: Math.min(40, Math.max(3, weeks)) }} poster={poster} label="A marigold garland with one flower for each week until the wedding">
      <div className="gp-dock gp-dock--date">
        <label className="gp-date">
          <span>The wedding is on</span>
          <input
            type="date"
            value={text}
            min={iso(today)}
            max={iso(new Date(today.getTime() + 730 * DAY))}
            onChange={(e) => {
              const d = change(e.target.value);
              if (d) note("date", `The wedding is on ${nice(d)}`);
            }}
          />
        </label>
        <p className="gp-date__out" aria-live="polite">
          <b className="tx-num">{weeks || days}</b> {weeks ? (weeks === 1 ? "week" : "weeks") : days === 1 ? "day" : "days"} to go
        </p>
      </div>
    </SceneBox>
  );
}

export default function Wedding() {
  const today = useMemo(() => midnight(new Date()), []);
  const [date, setDate] = useState(() => new Date(today.getTime() + 20 * 7 * DAY));
  const [text, setText] = useState(() => iso(date));
  const days = Math.round((date - today) / DAY);
  const weeks = Math.min(52, Math.max(0, Math.floor(days / 7)));
  const change = (s) => {
    setText(s);
    const d = fromIso(s);
    if (!d || d < today || d - today >= 731 * DAY) return null;
    setDate(d);
    return d;
  };
  return (
    <GoalPage theme="wedding" sources={SOURCES} ask={ASK}>
      <GoalHero
        title="Feel like yourself on the day, only stronger."
        lede="Between shopping, fittings and family, your health plan needs to run by itself. Tell us the date. A coach works backwards from it, so you're lean by the final fitting and rested for the functions."
        facts={["For brides, grooms and the parents in every photo", "Dietitians and doctors behind your coach", "7-day money-back on Pro and Pro Max"]}
        stage={<DateStage today={today} text={text} change={change} weeks={weeks} days={days} />}
      />

      <Band id="realistic" tone="white" title="What's realistic by then" lede="An honest range, so you can order the right size.">
        <Realistic weeks={weeks} />
      </Band>

      <Band id="countdown" tone="tint" title="Your weeks, counted back from the day" lede="Change the date at the top and this moves with it. Tap a stage to see what it asks of you.">
        <Countdown weeks={Math.max(3, weeks)} date={weeks < 3 ? new Date(today.getTime() + 21 * DAY) : date} />
      </Band>

      <Band id="satakshi" tone="white" title="She had a date too">
        <Voice id="satakshi" part="I lost 8 kgs before my wedding without any strict diets." stats={[["8 kg", "gone before the wedding"]]} />
      </Band>

      <Band id="help" tone="field" title="How we plan it with you" lede="Start early, go steadily and stop on time. Your coach keeps count so you don't have to.">
        <WithCoach steps={STEPS} get={GET} />
      </Band>

      <Band id="functions" tone="tint" title="How to eat at five functions" lede="Food is part of the fun. A little protein before each one makes the rest easy.">
        <MealTable
          items={EVENTS}
          poster={functionStill}
          label="Five plates on a wooden table that turns: besan chilla, a paneer roll, paneer tikka, egg bhurji with roti, and chicken tikka."
        />
      </Band>

      <OutfitBand />

      <Band id="pace" tone="field" title="Steady beats a crash" lede="The scale is only one of the things to watch. What you lose matters more than how fast.">
        <FastSlow />
      </Band>

      <Band id="day" tone="white" title="A day while you lean down" lede="An example for someone of about 70 kg.">
        <MealTable
          items={MEALS}
          poster={dayStill}
          label="Four meals on a wooden table that turns: egg bhurji with roti, chicken curry with rice, curd with fruit, and a palak and dal thali."
          note={
            <>
              <b className="tx-num">About {Math.round(MEALS.reduce((n, m) => n + m.protein, 0))} g of protein in the day,</b> with room for one
              small treat. Worked out from India's national food tables. <Ref s="ifct" />
            </>
          }
        />
        <Nudge say="Can you plan my meals for the weeks before the wedding?">Cooking for a house full of guests? We'll plan your plate around theirs.</Nudge>
      </Band>

      <Band id="myths" tone="tint" title="Advice you'll hear in the last month">
        <Myths
          items={[
            { said: "Skip water before the photos to look leaner", call: "no", truth: "You'd be tired, headachy and more likely to faint in heavy clothes. Drink normally." },
            { said: "Stop eating rice and roti completely", call: "no", truth: "Smaller portions do the job. Cutting them out makes the functions much harder and rarely lasts." },
            { said: "Lifting weights will make me bulky for my blouse", call: "no", truth: "Building a lot of muscle takes years of heavy training and extra food. A few months gives you posture and shape." },
            { said: "Go under 1,000 calories for a quick drop", call: "no", truth: "India's guidelines say a weight-loss diet shouldn't fall below 1,000 calories a day.", source: "ninGuide" },
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <Sources evidence={EVIDENCE} />
      <GoalClosing
        title="Tell us the date."
        body="A coach comes back with a week-by-week plan that leaves room for fittings, travel and all five functions."
        next={["You send the message, with the date.", "A coach asks about the outfits, food and health.", "You see the weeks laid out, then decide."]}
      />
    </GoalPage>
  );
}

function OutfitBand() {
  const [o, setO] = useState("lehenga");
  return (
    <Band id="outfit" tone="white" title="Train for what you'll wear" lede="You'll be in it for eight hours or more. Pick the outfit to see the three moves that help most.">
      <Pick label="Outfit" options={Object.entries(OUTFITS).map(([id, x]) => ({ id, label: x.label }))} value={o} onChange={setO} />
      <p className="gp-say gp-say--gap" aria-live="polite">
        {OUTFITS[o].why}
      </p>
      <MoveCards items={OUTFITS[o].moves} key={o} />
    </Band>
  );
}
