import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { FoodArt } from "../components/FoodArt.jsx";
import { Key } from "../components/Key.jsx";
import { FOODS } from "../data/foods.js";
import { EATS, PORTION } from "../data/portions.js";
import { ASKS } from "../goals/asks.js";
import { GoalClosing } from "../goals/coach.jsx";
import { AskKey, Band, GoalPage, Pick, Questions, Ref, Slide, Sources, Toggles, useNote } from "../goals/parts.jsx";
import { pick } from "../goals/sources.js";
import { MEALS, atRest, bmiOf, calories, exampleDay, leastFor, say, sum, target, total, weeks } from "../lib/protein.js";
import { PageLink } from "../lib/router.jsx";
import { useInView } from "../lib/useNearViewport.js";
import "../styles/calories.css";

const SOURCES = pick("mifflin", "mifflinCheck", "bmiIndia", "ninDiet", "protein", "walking", "ifct");
const ASK = { message: ASKS["calorie-calculator"] };
const GOALS = [
  { id: "lose", label: "Lose weight" },
  { id: "healthy", label: "Stay the same" },
  { id: "build", label: "Gain weight" },
];
const SEXES = [
  { id: "woman", label: "Woman" },
  { id: "man", label: "Man" },
  { id: "none", label: "Prefer not to say" },
];
const ACTIVITY = [
  { id: "sit", label: "Mostly sitting" },
  { id: "some", label: "1 to 3 workouts a week" },
  { id: "lots", label: "4 or more" },
];
const PACES = [
  { id: "250", label: "Gentle" },
  { id: "400", label: "Steady" },
  { id: "600", label: "Fast" },
];
const START = { weight: 70, height: 163, age: 30, sex: "woman", active: "some", goal: "lose", pace: "400", eats: "veg" };
const KEEP = "tx-calories";
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(KEEP)) ?? {};
    const num = (v, lo, hi, or) => (v >= lo && v <= hi ? Math.round(v) : or);
    const one = (list, v, or) => (list.some((o) => o.id === v) ? v : or);
    return {
      weight: num(s.weight, 35, 160, START.weight),
      height: num(s.height, 140, 200, START.height),
      age: num(s.age, 18, 85, START.age),
      sex: one(SEXES, s.sex, START.sex),
      active: one(ACTIVITY, s.active, START.active),
      goal: one(GOALS, s.goal, START.goal),
      pace: one(PACES, s.pace, START.pace),
      eats: one(EATS, s.eats, START.eats),
    };
  } catch {
    return START;
  }
}

const many = (n) => n.toLocaleString("en-IN");
const five = (n) => Math.round(n / 5) * 5;
const feet = (cm) => {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
};
const weightAt = (bmi, cm) => bmi * (cm / 100) ** 2;

/* ─── the dial: what you burn, and what's left to eat ───────────────────── */
const ROUND = Math.PI * 130; // the length of the half circle
function Dial({ burn, aim }) {
  const most = Math.max(2600, Math.ceil((Math.max(burn, aim) + 150) / 400) * 400);
  const arc = (from, to) => ({ strokeDasharray: `${(Math.max(0, to - from) / most) * ROUND} ${ROUND * 2}`, strokeDashoffset: -(from / most) * ROUND });
  const d = "M 20 150 A 130 130 0 0 1 280 150";
  return (
    <div className="kc-dial">
      <svg viewBox="0 0 300 166" aria-hidden="true">
        <path className="kc-dial__rail" d={d} />
        <path className="kc-dial__food" d={d} style={arc(0, Math.min(burn, aim))} />
        {aim < burn && <path className="kc-dial__cut" d={d} style={arc(aim, burn)} />}
        {aim > burn && <path className="kc-dial__more" d={d} style={arc(burn, aim)} />}
        <g className="kc-dial__hand" style={{ transform: `rotate(${(aim / most) * 180}deg)` }}>
          <circle cx="20" cy="150" r="17" />
          <circle cx="20" cy="150" r="7" />
        </g>
      </svg>
      <p aria-live="polite">
        <b className="tx-num">{many(aim)}</b>
        <span>calories a day</span>
      </p>
    </div>
  );
}

/* ─── BMI, on the Indian scale ──────────────────────────────────────────── */
const ZONES = [
  { to: 18.5, name: "Low", said: "under the healthy range" },
  { to: 23, name: "Healthy", said: "in the healthy range" },
  { to: 25, name: "High", said: "a little above the healthy range" },
  { to: 99, name: "Very high", said: "above the healthy range" },
];
const LOW = 15;
const TOP = 33;
function Bmi({ bmi, height }) {
  const at = (v) => `${((Math.min(TOP, Math.max(LOW, v)) - LOW) / (TOP - LOW)) * 100}%`;
  const z = ZONES.find((x) => bmi < x.to);
  return (
    <div className="kc-bmi">
      <p>
        <b className="tx-num">BMI {bmi.toFixed(1)}</b>, {z.said} for Indian adults. <Ref s="bmiIndia" />
      </p>
      <div className="kc-bmi__bar" aria-hidden="true">
        <i style={{ width: at(18.5) }} />
        <i style={{ width: `calc(${at(23)} - ${at(18.5)})` }} />
        <i style={{ width: `calc(${at(25)} - ${at(23)})` }} />
        <i />
        <span style={{ left: at(bmi) }} />
      </div>
      <p className="kc-bmi__ends tx-num" aria-hidden="true">
        <span style={{ left: at(18.5) }}>18.5</span>
        <span style={{ left: at(23) }}>23</span>
        <span style={{ left: at(25) }}>25</span>
      </p>
      <p>
        At {feet(height)}, healthy is{" "}
        <b className="tx-num">
          {Math.ceil(weightAt(18.5, height))} to {Math.floor(weightAt(22.95, height))} kg
        </b>
        .
      </p>
    </div>
  );
}

/* ─── finding the calories ──────────────────────────────────────────────── */
const SAMOSA = 0.3 * FOODS.atta.k + 0.5 * FOODS.potato.k + 0.12 * FOODS.oil.k;
const less = (w) => [
  { id: "oil", label: "Two teaspoons less oil", note: "across the whole day's cooking", k: 0.092 * FOODS.oil.k },
  { id: "chai", label: "Three chais without sugar", note: "instead of two teaspoons in each", k: 96 },
  { id: "samosa", label: "Roasted chana in place of a samosa", note: "a handful, and it has 6 g of protein", k: SAMOSA - PORTION["roasted-chana"].kcal },
  { id: "roti", label: "One roti less at dinner", note: "with an extra katori of sabzi", k: PORTION.roti.kcal - 25 },
  { id: "drink", label: "Nimbu soda, no sugar", note: "instead of a 300 ml cold drink", k: 120 },
  { id: "namkeen", label: "No bowl of namkeen with the news", note: "30 g of it", k: 160 },
  { id: "milk", label: "Toned milk, not full cream", note: "a quarter litre over the day", k: 2.5 * (FOODS["milk-buffalo"].k - FOODS["milk-toned"].k) },
  { id: "walk", label: "A 30-minute brisk walk", note: "on top of your usual day", k: 1.25 * w },
];
const more = () => [
  { id: "milk", label: "A glass of milk at night", k: PORTION.milk.kcal },
  { id: "nuts", label: "A handful of peanuts", note: "30 g, roasted", k: 0.3 * FOODS.peanuts.k },
  { id: "banana", label: "A banana with breakfast", k: 0.9 * FOODS.banana.k },
  { id: "paneer", label: "50 g of paneer in the sabzi", k: PORTION.paneer.kcal },
  { id: "roti", label: "One more roti at lunch", k: PORTION.roti.kcal },
  { id: "ghee", label: "A teaspoon of ghee on the dal", k: 0.05 * FOODS.ghee.k },
  { id: "curd", label: "A katori of curd with dinner", k: PORTION.curd.kcal },
  { id: "egg", label: "Two boiled eggs", k: 2 * PORTION.egg.kcal },
];
function Find({ gap, gain, weight }) {
  const [on, setOn] = useState(gain ? ["milk"] : ["oil", "chai"]);
  const list = (gain ? more() : less(weight)).map((x) => ({ ...x, k: five(x.k) }));
  const got = list.filter((x) => on.includes(x.id)).reduce((a, x) => a + x.k, 0);
  const left = gap - got;
  const note = useNote();
  const chosen = list.filter((x) => on.includes(x.id)).map((x) => x.label.toLowerCase()).join(", ");
  useEffect(() => note("swaps", chosen && `I could start with: ${chosen}`), [note, chosen]);
  return (
    <div className="kc-find">
      <div className="kc-find__sum" data-there={left <= 0}>
        <p aria-live="polite">
          <b className="tx-num">{many(got)}</b> of {many(gap)} calories
        </p>
        <div className="kc-find__bar" aria-hidden="true">
          <span style={{ width: `${Math.min(100, (got / gap) * 100)}%` }} />
        </div>
        <p>
          {left > 0
            ? `About ${many(five(left))} to go. Tick another one.`
            : gain
              ? "That's the extra food, and none of it is a second dinner."
              : "That's the whole gap, and there's still roti on the plate."}
        </p>
      </div>
      <Toggles
        label={gain ? "Things to add" : "Things to change"}
        options={list.map((x) => ({ id: x.id, label: x.label, note: `${x.note ? `${x.note[0].toUpperCase()}${x.note.slice(1)}. ` : ""}About ${x.k} calories` }))}
        on={on}
        onChange={setOn}
      />
    </div>
  );
}

/* ─── a day that fits ───────────────────────────────────────────────────── */
function Day({ s, set, aim }) {
  const t = target({ ...s, now: "no", senior: s.age > 65 });
  const day = useMemo(() => exampleDay(s.eats, t.min, aim), [s.eats, t.min, aim]);
  const all = total(day);
  const left = Math.round((aim - all.kcal) / 50) * 50;
  return (
    <>
      <Pick label="What you eat" options={EATS} value={s.eats} onChange={(eats) => set({ eats })} />
      <ul className="kc-day">
        {MEALS.filter((m) => Object.keys(day[m.id]).length).map((m) => (
          <li key={m.id}>
            <span className="kc-day__art" aria-hidden="true">
              {Object.keys(day[m.id]).slice(0, 4).map((id) => (
                <FoodArt key={id} art={PORTION[id].art} size={62} />
              ))}
            </span>
            <h3>{m.label}</h3>
            <p>{Object.entries(day[m.id]).map(([id, n]) => say(PORTION[id], n)).join(", ")}</p>
            <b className="tx-num">{many(Math.round(sum(day[m.id]).kcal / 10) * 10)} calories</b>
          </li>
        ))}
      </ul>
      <p className="kc-day__sum">
        <b className="tx-num">
          {many(Math.round(all.kcal / 10) * 10)} calories and {Math.round(all.protein)} g of protein.
        </b>{" "}
        {left >= 50 && `That leaves about ${left} calories for sabzi, salad and a fruit.`} <Ref s="ifct" />
      </p>
    </>
  );
}

/* ─── healthy weight for each height ────────────────────────────────────── */
const HEIGHTS = Array.from({ length: 17 }, (_, i) => 58 + i).map((inch) => ({ inch, cm: Math.round(inch * 2.54) }));
function Heights({ height }) {
  const mine = Math.round(height / 2.54);
  return (
    <div className="kc-tall">
      {[HEIGHTS.slice(0, 9), HEIGHTS.slice(9)].map((half) => (
        <table key={half[0].inch}>
          <thead>
            <tr>
              <th scope="col">Height</th>
              <th scope="col">Healthy weight</th>
              <th scope="col">High from</th>
            </tr>
          </thead>
          <tbody className="tx-num">
            {half.map((h) => (
              <tr key={h.inch} data-mine={h.inch === mine}>
                <th scope="row">
                  {Math.floor(h.inch / 12)} ft {h.inch % 12} in <small>{h.cm} cm</small>
                </th>
                <td>
                  {Math.ceil(weightAt(18.5, h.cm))} to {Math.floor(weightAt(22.95, h.cm))} kg
                </td>
                <td>{Math.ceil(weightAt(23, h.cm))} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}

const FAQS = [
  { q: "How many calories should I eat to lose weight?", a: "About 300 to 500 fewer than you burn. For most Indian women that works out at 1,300 to 1,600 a day, and for most men 1,700 to 2,100. Your own number is at the top of this page. It changes as you get lighter, so come back every five kilos." },
  { q: "What is a calorie deficit?", a: "Eating less than your body uses, so it takes the rest from fat. A kilo of body fat holds about 7,700 calories. A gap of 400 a day adds up to a kilo in roughly three weeks." },
  { q: "What's the difference between BMR and TDEE?", a: "BMR is what you burn lying still all day. TDEE is the total once you add standing, walking and training. The big number on this page starts from your TDEE, then takes off or adds a little for your goal." },
  { q: "What BMI is healthy for Indians?", a: "18.5 to 22.9. From 23 it counts as overweight and from 25 as obese, which is lower than the 25 and 30 used in Europe and the US. Indians tend to carry more fat around the waist at the same weight, and diabetes starts earlier. BMI can't tell muscle from fat, so if you lift, trust your waist measurement more." },
  { q: "How accurate is this?", a: "It's a good first guess. The formula lands within 10% of a lab measurement for most people, which still means you could be 150 calories out either way. Eat to the number for two weeks, weigh yourself every morning and compare the weekly averages. If nothing moved, take off another 100." },
  { q: "Can I just eat 1,200 calories?", a: "Some small, older or very inactive women need about that. For most people it's too little food to get enough protein, iron and calcium, and it's hard to keep up. We stop the calculator at 1,200 for women and 1,500 for men." },
  { q: "Should I eat back the calories I burn exercising?", a: "No need. Your workouts are already counted in the activity question. Watches and treadmills often show too much, so eating back what they say can cancel the gap." },
  { q: "I'm pregnant or breastfeeding. Can I use this?", a: "Use our protein calculator, which has settings for both. Pregnancy isn't a time to cut calories, and making milk takes 500 to 600 extra a day." },
];

export default function CalorieCalculator() {
  const [s, setS] = useState(restore);
  const set = (part) => setS((was) => ({ ...was, ...part }));
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(KEEP, JSON.stringify(s));
      } catch {
        // storage is switched off: it just won't be remembered
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [s]);

  const bmi = bmiOf(s.weight, s.height);
  const thin = s.goal === "lose" && bmi < 18.5;
  // nobody under the healthy range is helped by eating less
  const { burn, aim } = calories({ ...s, now: "no", cut: Number(s.pace) });
  const rest = Math.round(atRest(s) / 50) * 50;
  const gap = Math.abs(burn - aim);
  const then = Math.round(weeks(s, aim).at(-1));
  const move = Math.abs(s.weight - then);
  const floored = s.goal === "lose" && !thin && aim === leastFor(s.sex) && gap < Number(s.pace) - 25;
  const gain = aim > burn;
  const answer = useRef(null);
  const seen = useInView(answer, "0px 0px -140px 0px");

  return (
    <GoalPage theme="calories" sources={SOURCES} ask={ASK}>
      <Tell s={s} aim={aim} />
      <div id="hero-ctas">
        <header className="kc-hero">
          <div className="tx-wrap kc-hero__in">
            <div>
              <h1 className="tx-h1">Calorie calculator for weight loss, in rotis and katoris.</h1>
              <p className="kc-hero__lede">See how many calories a day will get you there, whether your weight suits your height, and what it looks like as food.</p>
              <div className="kc-you">
                <Pick label="What you want" options={GOALS} value={s.goal} onChange={(goal) => set({ goal })} />
                <Slide label="Weight" value={s.weight} min={35} max={160} onChange={(weight) => set({ weight })} show={`${s.weight} kg`} />
                <Slide label="Height" value={s.height} min={140} max={200} onChange={(height) => set({ height })} show={`${s.height} cm, ${feet(s.height)}`} />
                <Slide label="Age" value={s.age} min={18} max={85} onChange={(age) => set({ age })} show={`${s.age} years`} />
                <div>
                  <p>You are</p>
                  <Pick label="You are" options={SEXES} value={s.sex} onChange={(sex) => set({ sex })} />
                </div>
                <div>
                  <p>How active are you?</p>
                  <Pick label="How active you are" options={ACTIVITY} value={s.active} onChange={(active) => set({ active })} />
                </div>
              </div>
              {/* phones: the result stays in sight while the sliders move */}
              <a className="kc-live tx-num" href="#answer" data-off={seen} inert={seen}>
                <b>{many(aim)}</b> calories a day
                <ArrowDown size={19} aria-hidden="true" />
              </a>
            </div>
            <div className="kc-answer" id="answer" ref={answer}>
              <Dial burn={burn} aim={aim} />
              {gap > 0 && (
                <ul className="kc-key tx-num">
                  <li>
                    <b>{many(Math.min(burn, aim))}</b> {gain ? "you burn" : "from food"}
                  </li>
                  <li data-k={gain ? "more" : "cut"}>
                    <b>{many(gap)}</b> {gain ? "extra to grow" : "from your body's fat"}
                  </li>
                </ul>
              )}
              {s.goal === "lose" && !thin && (
                <div className="kc-pace">
                  <p>How fast?</p>
                  <Pick label="How fast" options={PACES} value={s.pace} onChange={(pace) => set({ pace })} />
                </div>
              )}
              <p className="kc-then">
                {thin ? (
                  <>
                    <b>Your weight is already low for your height.</b> We wouldn't plan weight loss for you, so this number holds it steady. Try "Gain weight", and message us if you've been
                    losing without trying.
                  </>
                ) : s.goal === "lose" && gap < 100 ? (
                  <>
                    You burn about <b className="tx-num">{many(burn)}</b> a day, <Ref s="mifflin" /> and that leaves no safe room to eat less. <b>Move more instead.</b> A 30-minute brisk walk adds
                    about {five(1.25 * s.weight)}, and two strength sessions a week build muscle that burns a little all day. A coach can plan both.
                  </>
                ) : gap === 0 ? (
                  <>
                    You burn about <b className="tx-num">{many(burn)}</b> a day, so eating this much keeps you where you are. <Ref s="mifflin" />
                    {s.goal === "build" && " With weight to spare, train and eat plenty of protein. You don't need extra food to build muscle."}
                  </>
                ) : (
                  <>
                    You burn about <b className="tx-num">{many(burn)}</b> a day. <Ref s="mifflin" /> Keep this up and in 12 weeks you'd be near{" "}
                    <b className="tx-num">{then} kg</b>, {move < 1 ? "a little" : `${move} kg`} {gain ? "up" : "down"}.
                    {floored && ` We stop at ${many(aim)}, because less than that is hard to fit enough protein and iron into.`}
                  </>
                )}
              </p>
              <Bmi bmi={bmi} height={s.height} />
              <Key to="calorie-calculator" anchor={gap && !(s.goal === "lose" && gap < 100) ? "find" : "day"} block>
                {gain ? "Find the extra food" : gap >= 100 ? `Find those ${many(gap)} calories` : "See it as food"}
                <ArrowDown size={19} aria-hidden="true" />
              </Key>
            </div>
          </div>
        </header>
      </div>

      {gap > 0 && !(s.goal === "lose" && gap < 100) && (
        <Band
          id="find"
          tone="white"
          title={gain ? `Where ${many(gap)} extra calories come from` : `Find ${many(gap)} calories in an ordinary day`}
          lede={gain ? "Small things, several times a day, are easier than bigger plates." : "Most of a calorie deficit hides in oil, sugar and the 5 pm snack. Tick what you could live with every day."}
        >
          <Find key={gain} gap={gap} gain={gain} weight={s.weight} />
          <p className="gp-small">
            Worked out from India's food tables and usual portions. <Ref s="ifct" />
            {!gain && (
              <>
                {" "}
                The walk is what it adds over sitting, at your weight. <Ref s="walking" />
              </>
            )}
          </p>
        </Band>
      )}

      <Band id="day" tone="tint" title={`What ${many(aim)} calories looks like`} lede="An ordinary day that fits your number, with enough protein to protect your muscle.">
        <Day s={s} set={set} aim={aim} />
        <div className="kc-next">
          <AskKey extra={`My target: about ${many(aim)} calories a day`}>Have a coach plan my week</AskKey>
          <PageLink to="article" slug="indian-diet-plan-for-weight-loss">
            Or copy our free 7-day diet plan <ArrowRight size={18} aria-hidden="true" />
          </PageLink>
          <PageLink to="protein-calculator">
            Count your protein too <ArrowRight size={18} aria-hidden="true" />
          </PageLink>
        </div>
      </Band>

      <Band id="heights" tone="white" title="Ideal weight for your height, in kg" lede="For Indian men and women, from a BMI of 18.5 to 22.9. Your row is marked.">
        <Heights height={s.height} />
        <p className="gp-small">
          From the Indian consensus on BMI. <Ref s="bmiIndia" /> Anywhere inside the range is fine, and muscular people can be healthy above it.
        </p>
      </Band>

      <Band id="how" tone="tint" title="How the number is worked out">
        <ol className="kc-how">
          <li>
            <h3>At rest: {many(rest)}</h3>
            <p>
              Ten times your weight, plus 6.25 times your height, minus five times your age, and a fixed amount for your sex. <Ref s="mifflin" /> In tests this formula came closest more often than
              the others. <Ref s="mifflinCheck" />
            </p>
          </li>
          <li>
            <h3>With your day: {many(burn)}</h3>
            <p>That times 1.2 if you mostly sit, 1.375 with one to three workouts a week, or 1.55 with four or more. People tend to pick one too high, so if you're between two, take the lower.</p>
          </li>
          <li>
            <h3>For your goal: {many(aim)}</h3>
            <p>
              250, 400 or 600 less to lose weight, 250 more to gain. India's nutrition institute says a weight-loss diet should never go under 1,000. <Ref s="ninDiet" /> Keep protein up, or part of
              what you lose is muscle. <Ref s="protein" />
            </p>
          </li>
        </ol>
      </Band>

      <Questions items={FAQS} guides="calories" />
      <Sources checked="1 January 2027" />
      <GoalClosing title="The number is the easy part." body="Your coach turns it into meals your family already cooks, checks in every week, and changes it when your weight stops moving." />
    </GoalPage>
  );
}

/** Puts the visitor's target into the message at the end of the page. */
function Tell({ s, aim }) {
  const note = useNote();
  const goal = GOALS.find((g) => g.id === s.goal).label.toLowerCase();
  useEffect(() => note("target", `I want to ${goal}. My number is about ${many(aim)} calories a day.`), [note, goal, aim]);
  return null;
}
