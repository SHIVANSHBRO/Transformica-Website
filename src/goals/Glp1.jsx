import { lazy, useEffect, useRef, useState } from "react";
import { Check, ClipboardCheck, Dumbbell, HeartPulse, MessageCircle, Pause, Play, Salad, Stethoscope, TestTubeDiagonal, X } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { nutrition } from "../data/foods.js";
import { GLP1_PROGRAMME, PLANS, inFull, perMonth, rupees } from "../data/plans.js";
import poster from "../assets/goals/glp-1.webp";
import bloodStill from "../assets/goals/glp-1-blood.webp";
import rideStill from "../assets/goals/glp-1-ride.webp";
import rideTall from "../assets/goals/glp-1-ride-tall.webp";
import legsStill from "../assets/goals/glp-1-legs.webp";
import legsTall from "../assets/goals/glp-1-legs-tall.webp";
import dayStill from "../assets/goals/glp-1-day.webp";
import stomachStill from "../assets/goals/glp-1-stomach.webp";
import moveStill from "../assets/goals/glp-1-move.webp";
import moveManStill from "../assets/goals/glp-1-move-man.webp";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { useInView } from "../lib/useNearViewport.js";
import { ASKS } from "./asks.js";
import { FigureHero, GoalClosing, MealTable, Nudge, Voice, WithCoach } from "./coach.jsx";
import { MoveStage } from "./MoveStage.jsx";
import { withStills } from "./moveStills.js";
import { AskKey, Band, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Slide, Sources, Toggles, useNote } from "./parts.jsx";
import { FROM, RIDE, STOP, TO, lostAt } from "./ride.js";
import { pick } from "./sources.js";
import { startShape } from "../three/people.js";

const LeanScene = lazy(() => {
  startShape("man"); // he loads alongside the scene's code, not after it
  return import("../three/goals/LeanScene.jsx");
});
const BloodScene = lazy(() => import("../three/goals/BloodScene.jsx"));
const CoasterScene = lazy(() => import("../three/goals/CoasterScene.jsx"));
const LegsScene = lazy(() => import("../three/goals/LegsScene.jsx"));
const StomachScene = lazy(() => import("../three/goals/StomachScene.jsx"));

const SOURCES = pick("glpLabel", "whoGlp", "ataWeight", "regain", "halfway", "trained", "scans", "leanShare", "lift", "glpFood", "glpIndia", "glpGut", "glpGaps", "ifct");
const ASK = { message: ASKS["glp-1"] };
// what goes back to someone the specialist says no to, once they move to Pro
const BACK = rupees(GLP1_PROGRAMME.price - PLANS.find((p) => p.id === "pro").price);

/* ─── what worries you ─────────────────────────────────────────────────── */
const SPOTS = [
  { id: "hair", side: "l", at: 12, label: "Hair fall", say: "hair fall", title: "More hair on the comb", why: "Losing weight fast can push hair into shedding a few months later, and too little protein or iron makes it worse. It usually grows back.", coach: "checks iron, B12 and vitamin D in your reports, gets protein into every meal and keeps the loss from racing." },
  { id: "muscle", side: "l", at: 41, label: "Losing muscle", say: "losing muscle", title: "Lighter, but weaker", why: "The body burns muscle along with fat when you eat far less. In body scans, about a quarter of the weight lost wasn't fat.", coach: "puts two or three short strength sessions in your week, sets your protein, and follows your lifts as closely as the scale." },
  { id: "stomach", side: "l", at: 72, label: "Feeling sick", say: "feeling sick", title: "Food that sits like a stone", why: "Your stomach empties more slowly, most of all in the first weeks. A normal plate can now be too much.", coach: "cuts the plate down, adds a meal, and swaps out the fried and spicy dishes that sit longest." },
  { id: "appetite", side: "r", at: 18, label: "No appetite", say: "having no appetite", title: "You forget to eat", why: "Less hunger is what the medicine does. But a day on tea and two bites is also a day without protein, iron or B12.", coach: "plans four or five small meals you can finish, each with about 20 g of protein, and checks in when a day goes missing." },
  { id: "regain", side: "r", at: 58, label: "Regaining weight", say: "the weight coming back", title: "The kilos that return", why: "When people stop, the weight comes back on average by about 0.8 kg a month. Hunger returns before habits do.", coach: "starts the plan for after in week one: the muscle, the meals and the routine you'll lean on when hunger is back." },
];

const STEPS = [
  { icon: MessageCircle, when: "First", title: "You tell a coach about yourself", text: "Your weight, your health, what you've tried and any medicine you take. Then we send you the specialist's list of blood tests." },
  { icon: TestTubeDiagonal, when: "Then", title: "You get tested at your own lab", text: "Go to the pathology lab you already trust. You pay them directly and send us the report." },
  { icon: Stethoscope, when: "Then", title: "A specialist picked for your health decides", text: "They read your report, talk to you on a call and prescribe a GLP-1 only if you need one. If you don't, you move to our Pro plan and get the difference back." },
  { icon: Salad, when: "Week 1", title: "A dietitian plans for your appetite", text: "Small plates from your own kitchen, with protein first and fibre added slowly. If you can finish it, it's on the plan." },
  { icon: Dumbbell, when: "Weeks 2 to 11", title: "Strength goes up while the scale goes down", text: "Two or three sessions a week, at home or in a gym, and a 1-on-1 check-in on food, side effects, energy and lifts." },
  { icon: ClipboardCheck, when: "Week 12", title: "You have a plan for after", text: "What to eat when hunger returns, which sessions stay, and what we do if two kilos come back. Written before you need it." },
];
const GET = ["One consultation call with a specialist doctor", "Your coach speaks to the specialist for you between calls", "Complete analysis of your blood report", "Diet and workout plan written for you", "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working", "Not happy with your plan? We change it, up to 2 times", "The Transformica app, with an AI form scan for your strength days"];

/** Where a label may stand, so it stays inside its box on small phones. */
const within = (el, x) => {
  const half = el.offsetWidth / 2 + 6;
  return Math.min(Math.max(x, half), el.parentNode.clientWidth - half).toFixed(1);
};

/* ─── do you need one? ─────────────────────────────────────────────────── */
const BLOODS = [
  { id: "sugar", label: "Sugar", tests: "HbA1c and fasting glucose", text: "Shows whether diabetes or prediabetes is part of the picture. If you already take something for sugar, the doctor has to plan the two together.", s: "glpLabel" },
  { id: "kidneys", label: "Kidneys", tests: "Creatinine and eGFR", text: "Vomiting and drinking too little can strain the kidneys, so the doctor checks how yours are doing before anything starts.", s: "glpFood" },
  { id: "liver", label: "Liver", tests: "ALT and AST", text: "Extra weight often leaves fat in the liver, and you rarely feel it. The doctor reads these next to your weight and your sugar." },
  { id: "heart", label: "Cholesterol", tests: "Lipid profile", text: "High cholesterol adds to the risk to your heart, and that's part of the decision. So is what runs in your family." },
  { id: "thyroid", label: "Thyroid", tests: "TSH", text: "A slow thyroid can add a few kilos and leave you tired. It has its own treatment, so it's worth ruling out first.", s: "ataWeight" },
  { id: "vitamins", label: "Vitamins", tests: "Iron, B12 and vitamin D", text: "If you're going to eat less, any gap you already have gets wider. It's better to find it now.", s: "glpFood" },
];
const HISTORY = ["Medullary thyroid cancer, in you or your family", "Pancreatitis or gallstones", "A pregnancy now, or plans for one", "An eating disorder, now or in the past", "Every other medicine you take"];

function Decide() {
  const [pick, setPick] = useState(0);
  const [seen, setSeen] = useState([0]);
  const b = BLOODS[pick];
  const choose = (i) => {
    setPick(i);
    setSeen((was) => (was.includes(i) ? was : [...was, i]));
  };
  return (
    <>
      <div className="gp-blood">
        <SceneBox
          scene={BloodScene}
          state={{
            pick,
            seen,
            onPick: (i) => {
              tapHaptic(8);
              choose(i);
            },
          }}
          poster={bloodStill}
          label={`Six blood tubes in a rack, with a doctor's report behind them and a stethoscope in front. The ${b.label.toLowerCase()} tube is lifted out.`}
        />
        <div className="gp-blood__side">
          <Pick className="gp-blood__pick" label="Blood tests" options={BLOODS} value={b.id} onChange={(id) => choose(BLOODS.findIndex((x) => x.id === id))} />
          <div className="gp-blood__say" aria-live="polite">
            <div key={b.id}>
              <h3 className="tx-h3">{b.tests}</h3>
              <p>
                {b.text} {b.s && <Ref s={b.s} />}
              </p>
            </div>
          </div>
          <p className="gp-small">These are the usual ones. The doctor may ask for others, and if you've been tested recently, send that report first.</p>
        </div>
      </div>
      <div className="gp-match">
        <span aria-hidden="true">
          <HeartPulse size={28} strokeWidth={2.2} />
        </span>
        <div>
          <h3 className="tx-h3">Then a specialist is picked for you</h3>
          <p>
            We work with several specialists, and your reports and history decide which one you get. If your heart needs attention,
            for example, we bring in a cardiologist.
          </p>
        </div>
      </div>
      <div className="gp-asked">
        <div>
          <h3 className="tx-h3">On the call, they ask about your history</h3>
          <p>
            Any of these can change the plan, and some rule a GLP-1 out. <Ref s="glpLabel" /> <Ref s="glpFood" />
          </p>
        </div>
        <ul>
          {HISTORY.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
      <div className="gp-verdict">
        <article data-k="yes">
          <span aria-hidden="true">
            <Check size={26} strokeWidth={2.8} />
          </span>
          <h3>If you need one</h3>
          <p>The doctor prescribes it, and tells you how to take it, what it can do to your body and when to call. Your dietitian and coach plan the food and training around it.</p>
        </article>
        <article data-k="no">
          <span aria-hidden="true">
            <X size={26} strokeWidth={2.8} />
          </span>
          <h3>If you don't</h3>
          <p>You won't be given one. You move to our Pro plan and we refund the difference, {BACK}. Your dietitian and coach build the plan from the same blood report.</p>
        </article>
      </div>
      <Nudge say="Which blood tests should I get done first?" cta="Ask which tests I need">
        Start with the specialist's list of tests. Get them done wherever you like.
      </Nudge>
    </>
  );
}

/* ─── six months, and the year after, on a roller coaster ──────────────── */
const LAP = 15000; // ms for the whole ride
const LEGS = [
  { until: 0, name: "Eight weeks of dieting", text: "Everyone eats very little for eight weeks and loses about 13 kg." },
  { until: STOP, name: "Six months on the medicine", text: "Both groups take a daily GLP-1. One of them also trains: two sessions a week with an instructor, and more on their own." },
  { until: TO, name: "A year without it", text: "The medicine stops, and so do the classes. From here the track is our estimate, from the kilos that came back in the trial." },
];

function Ride() {
  const box = useRef(null);
  const state = useRef({ week: FROM, marks: {} });
  const tags = useRef({});
  const [week, setWeek] = useState(FROM);
  const [on, setOn] = useState(false);
  const seen = useRef(false);
  const inView = useInView(box, "-30% 0px");
  for (const id of ["med", "both", "gate", "start"])
    state.current.marks[id] = (x, up, inView) => {
      const el = tags.current[id];
      if (!el) return;
      // the lower train's label hangs under its track, the others stand over their place
      const under = id === "both";
      const tall = el.offsetHeight + 8;
      const y = under ? Math.min(up + 6, el.offsetParent.offsetHeight - tall) : Math.max(up, tall);
      el.style.transform = `translate(${within(el, x)}px, ${y.toFixed(1)}px) translate(-50%, ${under ? 0 : -100}%)`;
      el.style.opacity = inView ? 1 : 0;
    };
  // it runs by itself the first time it's seen
  useEffect(() => {
    if (!inView || seen.current) return;
    seen.current = true;
    if (prefersReducedMotion()) {
      state.current.week = TO;
      setWeek(TO);
    } else setOn(true);
  }, [inView]);
  useEffect(() => {
    if (!on || !inView) return undefined;
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      const s = state.current;
      s.week = Math.min(TO, s.week + ((now - last) / LAP) * (TO - FROM));
      last = now;
      setWeek(Math.round(s.week));
      if (s.week >= TO) setOn(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, inView]);
  const go = (w) => {
    state.current.week = w;
    setWeek(w);
  };
  const leg = LEGS.find((l) => week < l.until) ?? LEGS[2];
  const done = week >= TO;
  const when = week < 0 ? `Diet, week ${week - FROM + 1}` : week < STOP ? `Month ${Math.floor(week / 4.35) + 1} on the medicine` : week === STOP ? "The day it stops" : `Month ${Math.min(12, Math.floor((week - STOP) / 4.35) + 1)} after stopping`;
  const kg = (id) => Math.round(lostAt(id, week));
  return (
    <div className="gp-ride" ref={box}>
      <SceneBox
        scene={CoasterScene}
        state={state}
        poster={[rideStill, rideTall]}
        label="A roller coaster at night with two tracks. Their height is the average weight of two groups. Both drop together, then past a gate at six months, where the medicine stops, the coral track climbs much higher than the teal one."
        overlay={
          <div className="gp-tags gp-tags--ride" aria-hidden="true">
            <span ref={(el) => (tags.current.start = el)} data-k="line">
              Starting weight
            </span>
            <span ref={(el) => (tags.current.gate = el)} data-k="gate">
              Medicine stops, month 6
            </span>
            {Object.keys(RIDE).map((id) => (
              <span key={id} ref={(el) => (tags.current[id] = el)} data-k={id} className="tx-num">
                {kg(id) ? `${kg(id)} kg down` : "Start"}
              </span>
            ))}
          </div>
        }
      />
      <div className="gp-ride__run">
        <button
          type="button"
          className="gp-ride__play"
          onClick={() => {
            tapHaptic(8);
            if (done) go(FROM);
            setOn(!on);
          }}
        >
          {on ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
          {on ? "Pause" : done ? "Ride again" : "Start the ride"}
        </button>
        <Slide
          label="Drag the trains"
          value={week}
          min={FROM}
          max={TO}
          show={when}
          onChange={(w) => {
            setOn(false);
            go(w);
          }}
        />
      </div>
      <div className="gp-ride__under">
        <div className="gp-ride__say" aria-live={on ? "off" : "polite"}>
          <h3 className="tx-h3">{done ? "A year after stopping" : leg.name}</h3>
          <p>
            {done ? (
              <>
                If the kilos come back the way they did in the trial, the medicine alone leaves people about 6 kg below where they began.
                With exercise as well, it's about 11 kg. <Ref s="trained" />
              </>
            ) : (
              leg.text
            )}
          </p>
        </div>
        <dl className="gp-ride__two">
          {Object.entries(RIDE).map(([id, r]) => (
            <div key={id} data-k={id}>
              <dt>{r.label}</dt>
              <dd className="tx-num">
                {kg(id)} kg<small>below the start</small>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <ul className="gp-ride__facts">
        <li>
          <b className="tx-num">0.8 kg a month</b>
          The average return after stopping one of the newer medicines. <Ref s="regain" />
        </li>
        <li>
          <b className="tx-num">10 of 15 kg</b>
          About how much comes back in the first year. <Ref s="regain" />
        </li>
        <li>
          <b className="tx-num">1.5 years</b>
          When the average person would be back at their old weight, if it went on like that. <Ref s="regain" />
        </li>
      </ul>
      <p className="gp-small">
        Up to the gate, the ride follows one trial of an older, daily GLP-1. <Ref s="halfway" /> The weights were measured at the start,
        after the diet and at six months; the curve between them is ours. In the trial everyone carried on for a year, so past the gate
        we've added what came back in the year after they did stop: 9.6 kg with the medicine alone and 7.1 kg with exercise too.{" "}
        <Ref s="trained" /> Your own course may be shorter or longer, and that's for your specialist to decide. Across all the studies,
        support alone wasn't shown to slow the return, <Ref s="regain" /> so we won't tell you it does. In this trial, the people who had
        trained were still the more active ones a year later, and the authors think that may be why.
      </p>
    </div>
  );
}

/* ─── the same kilos, cut open ─────────────────────────────────────────── */
const half = (n) => Math.round(n * 2) / 2;

function Thighs() {
  const [kg, setKg] = useState(12);
  const marks = useRef({});
  const tags = useRef({});
  for (const id of ["diet", "strong"])
    marks.current[id] = (x, y) => {
      const el = tags.current[id];
      if (el) el.style.transform = `translate(${within(el, x)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    };
  return (
    <div className="gp-weigh gp-weigh--legs">
      <SceneBox
        scene={LegsScene}
        state={{ kg, marks }}
        poster={[legsStill, legsTall]}
        label={`Two men in glass from the hips down, each on a scale showing ${kg} kg lost. On the left the leg muscles have shrunk along with the layer of fat. On the right most of the muscle is still there.`}
        overlay={
          <div className="gp-tags gp-tags--weigh" aria-hidden="true">
            <span ref={(el) => (tags.current.diet = el)}>
              <b>Only eating less</b>
            </span>
            <span ref={(el) => (tags.current.strong = el)}>
              <b>Protein and strength</b>
            </span>
          </div>
        }
      />
      <div className="gp-weigh__side">
        <Slide label="Weight lost" value={kg} min={0} max={15} show={`${kg} kg`} onChange={setKg} ends={["0 kg", "15 kg"]} />
        <dl className="gp-split gp-split--legs">
          <div data-k="diet">
            <dt>Only eating less</dt>
            <dd className="tx-num">
              {half(kg * 0.75)} kg fat
              <small className="tx-num">and {half(kg * 0.25)} kg of lean tissue, much of it muscle</small>
            </dd>
          </div>
          <div data-k="strong">
            <dt>Protein and strength</dt>
            <dd>
              More of it fat
              <small className="tx-num">{kg ? `The same ${kg} kg on the scale, less of it muscle` : "The same scale, less muscle gone"}</small>
            </dd>
          </div>
        </dl>
        <p className="gp-say">
          <b>The scale can't tell these two apart.</b> Your stairs, your grip and your knees can.
        </p>
        <p className="gp-small">
          The left side uses the body scans from one large trial, where three quarters of the weight lost was fat. <Ref s="scans" /> Other
          trials found anything from 15% to 60% lean. <Ref s="leanShare" /> The right side is pooled from studies of dieting with and without
          strength training. <Ref s="lift" /> The legs are a drawing, with the change made larger so you can see it.
        </p>
      </div>
    </div>
  );
}

/* ─── a small appetite, planned ────────────────────────────────────────── */
const g = (mix) => nutrition(mix).protein;
const EATS = {
  veg: { label: "Vegetarian", meals: [
    { dish: "fruit-curd", when: "8 am", title: "Hung curd with fruit, almonds and a little whey", tip: "Cold and mild, so it goes down on a bad morning.", protein: g([["hung-curd", 150], ["whey", 15], ["almonds", 10]]) },
    { dish: "soya-tofu", when: "11 am", title: "A small bowl of soya and tofu", tip: "Few things in a vegetarian kitchen pack more protein into a bite.", protein: g([["soya", 25], ["tofu", 80]]) },
    { dish: "khichdi", when: "2 pm", title: "Moong khichdi with paneer and curd", tip: "Soft, light, and more dal than rice.", protein: g([["moong-dal", 35], ["rice", 25], ["paneer", 40], ["curd", 80]]) },
    { dish: "milk-almonds", when: "5 pm", title: "Milk with a little whey, and a few almonds", tip: "Sip it slowly. It counts as a meal.", protein: g([["milk-toned", 200], ["whey", 15], ["almonds", 8]]) },
    { dish: "paneer-tikka", when: "8 pm", title: "Paneer tikka and half a roti", tip: "Eat the paneer first. Leave the roti if you're full.", protein: g([["paneer", 100], ["atta", 15]]) },
  ] },
  nonveg: { label: "Eggs, chicken and fish", meals: [
    { dish: "eggs-banana", when: "8 am", title: "2 boiled eggs and half a banana", tip: "Boiled sits lighter than fried.", protein: g([["egg", 100], ["banana", 50]]) },
    { dish: "fruit-curd", when: "11 am", title: "Hung curd with fruit and a little whey", tip: "Cold and mild, so it goes down on a bad morning.", protein: g([["hung-curd", 120], ["whey", 12]]) },
    { dish: "chicken-tikka", when: "2 pm", title: "Chicken tikka, a palm-sized helping", tip: "Grilled, with the chutney on the side.", protein: g([["chicken-breast", 110]]) },
    { dish: "milk-almonds", when: "5 pm", title: "Milk with a little whey, and a few almonds", tip: "Sip it slowly. It counts as a meal.", protein: g([["milk-toned", 200], ["whey", 15], ["almonds", 8]]) },
    { dish: "grilled-fish", when: "8 pm", title: "Grilled fish with a few vegetables", tip: "Fish first. Finish a good two hours before bed.", protein: g([["rohu", 120]]) },
  ] },
};

function SmallPlates() {
  const note = useNote();
  const [kg, setKg] = useState(78);
  const [eats, setEats] = useState("veg");
  const goal = Math.min(120, Math.max(80, Math.round((kg * 1.2) / 5) * 5));
  const { meals } = EATS[eats];
  const day = Math.round(meals.reduce((n, m) => n + m.protein, 0));
  return (
    <>
      <div className="gp-need">
        <Slide
          label="Your weight now"
          value={kg}
          min={50}
          max={140}
          show={`${kg} kg`}
          onChange={(v) => {
            setKg(v);
            note("kg", `My weight: ${v} kg`);
          }}
        />
        <p className="gp-need__out" aria-live="polite">
          <b className="tx-num">{goal} g</b>
          <span>
            of protein a day, or five meals with <b className="tx-num">{Math.round(goal / 5)} g</b> in each
          </span>
        </p>
      </div>
      <Pick
        className="gp-places"
        label="What you eat"
        options={Object.entries(EATS).map(([id, x]) => ({ id, label: x.label }))}
        value={eats}
        onChange={(v) => {
          setEats(v);
          note("eats", `What I eat: ${v === "veg" ? "vegetarian" : "eggs, chicken and fish"}`);
        }}
      />
      <MealTable
        items={meals}
        poster={dayStill}
        label={`Five small meals on a wooden table that turns: ${meals.map((m) => m.title.toLowerCase()).join("; ")}.`}
        note={
          <>
            <b className="tx-num">About {day} g of protein in the day,</b> in portions made for a small appetite. We use 1.2 g for each kilo you
            weigh, kept between 80 and 120 g, as the joint advisory suggests. <Ref s="glpFood" /> Indian specialists advise about the same.{" "}
            <Ref s="glpIndia" /> Food values are from India's national tables, <Ref s="ifct" /> except whey, soya, tofu and hung curd, which are
            typical figures.
          </>
        }
      />
    </>
  );
}

/* ─── when food feels wrong ────────────────────────────────────────────── */
const TROUBLES = {
  sick: { label: "Feeling sick", why: "Food leaves your stomach more slowly now. When a full plate lands on the last one, you feel sick. It's usually worst in the first weeks and after a new dose.", fixes: [
    { id: "small", label: "Halve the plate, add a meal", note: "Five small ones beat two big ones", text: "The same food in smaller loads. The stomach never has to hold more than it can move." },
    { id: "slow", label: "Eat slowly, stop at full", note: "Put the spoon down between bites", text: "Fullness arrives late. Give it twenty minutes and you'll stop before it turns into feeling sick." },
    { id: "fried", label: "Park the fried and spicy food", note: "For now, not for good", text: "Fat takes the longest to leave the stomach. Pakoras can come back once things settle." },
  ] },
  full: { label: "Full after three bites", why: "You sit down hungry and you're done in a minute. Those few bites have to do the work of a whole meal.", fixes: [
    { id: "first", label: "Protein first, roti last", note: "Paneer, egg, dal or fish before the rest", text: "If you only manage a few bites, they should be the ones that keep your muscle." },
    { id: "five", label: "Five small meals", note: "Every three to four hours", text: "Nobody finishes 90 g of protein in two sittings on this appetite. Five sittings make it easy." },
    { id: "drink", label: "Drink one of them", note: "Chaas, milk with whey, thin dal", text: "Liquids leave the stomach sooner than solids, so a glass goes down when a plate won't." },
  ] },
  acid: { label: "Acidity and burps", why: "A stomach that stays full has more time to push back up, most of all when you lie down on it.", fixes: [
    { id: "up", label: "Stay upright after dinner", note: "No lying down straight after a meal", text: "Gravity does half the work. Walk around the house, then sit, then sleep." },
    { id: "fizz", label: "Swap the cola and coffee", note: "Water, chaas or jeera water", text: "Bubbles stretch a stomach that's already full, and coffee can set off the burn." },
    { id: "early", label: "Smaller, earlier dinner", note: "Make lunch the bigger meal", text: "The less there is to digest at bedtime, the quieter the night." },
  ] },
  stuck: { label: "Constipated", why: "You're eating less, drinking less and the gut has slowed. All three leave it dry and stuck.", fixes: [
    { id: "water", label: "Two litres through the day", note: "A bottle you can see on the desk", text: "Thirst drops along with hunger, so drink by the bottle and not by the feeling." },
    { id: "fibre", label: "Add fibre slowly", note: "Fruit, sabzi, a spoon of isabgol", text: "Too much at once makes gas. We add a little each week, always with water." },
    { id: "walk", label: "Walk after meals", note: "Ten minutes counts", text: "A moving body moves the gut. It's also the easiest exercise to keep." },
  ] },
  none: { label: "Nothing appeals", why: "Some days even your favourite dish looks wrong. The body still needs protein and iron on those days.", fixes: [
    { id: "clock", label: "Eat by the clock", note: "8, 11, 2, 5 and 8", text: "If you wait to feel hungry, the day's gone. A small plate at a set time needs no appetite." },
    { id: "cold", label: "Go cold and mild", note: "Curd, fruit, a boiled egg", text: "Hot food smells stronger. Cold food is easier to face when smells put you off." },
    { id: "easy", label: "Keep five easy foods", note: "Already bought, nothing to cook", text: "Your dietitian builds the list with you. On a bad day you pick one and you're done." },
  ] },
};
const CALM = ["Rough", "Easing", "Better", "Settled"];

function Settle() {
  const note = useNote();
  const [mode, setMode] = useState("sick");
  const [on, setOn] = useState([]);
  const marks = useRef({});
  const tags = useRef({});
  const T = TROUBLES[mode];
  const last = T.fixes.find((f) => f.id === on[on.length - 1]);
  for (const id of ["stomach", "way", "pipe", "bowel"])
    marks.current[id] = (x, y) => {
      const el = tags.current[id];
      if (!el) return;
      const at = Math.min(x, el.parentNode.clientWidth - el.offsetWidth - 8);
      el.style.transform = `translate(${Math.max(8, at).toFixed(1)}px, ${y.toFixed(1)}px) translate(0, -50%)`;
    };
  return (
    <div className="gp-settle">
      <Pick
        className="gp-settle__pick"
        label="What's wrong"
        options={Object.entries(TROUBLES).map(([id, x]) => ({ id, label: x.label }))}
        value={mode}
        onChange={(v) => {
          setMode(v);
          setOn([]);
          note("trouble", `What I'm dealing with: ${TROUBLES[v].label.toLowerCase()}`);
        }}
      />
      <SceneBox
        scene={StomachScene}
        state={{ mode, calm: on.length / 3, marks }}
        poster={stomachStill}
        className="gp-settle__box"
        label="A see-through stomach with a meal turning inside it, and the bowel below. As you switch on each change, it empties and settles."
        overlay={
          <div className="gp-tags gp-tags--gut" aria-hidden="true">
            <span ref={(el) => (tags.current[mode === "stuck" ? "bowel" : mode === "acid" ? "pipe" : "stomach"] = el)} key={mode} data-calm={on.length === 3}>
              {CALM[on.length]}
            </span>
          </div>
        }
      />
      <div className="gp-settle__side">
        <p className="gp-settle__say" aria-live="polite">
          {last ? (
            <span key={last.id}>
              <b>{last.label}.</b> {last.text}
            </span>
          ) : (
            <span key={mode}>
              <b>{T.label}.</b> {T.why}
            </span>
          )}
        </p>
        <Toggles key={mode} label="What helps" options={T.fixes} on={on} onChange={setOn} />
        <p className="gp-small">
          Based on an expert consensus on stomach trouble with these medicines. <Ref s="glpGut" /> The Indian dishes are our additions.
        </p>
      </div>
    </div>
  );
}

/* ─── strength ─────────────────────────────────────────────────────────── */
const PETROL = { glow: "#38C6DA", work: "#FF7F45", top: "#C4EBF2", bottom: "#123A52", floor: "#DDF1F5", edge: "#A6D7E0", seat: "#1597AE", rim: "#CFF3F8", ball: "#8C9AF0" };
const STRENGTH = [
  { move: "gymsquat", name: "Goblet squat", dose: "3 sets of 8 to 12", why: "One dumbbell at your chest. Your thighs are the most muscle you can protect at once." },
  { move: "gymrow", name: "Supported row", dose: "3 sets of 10 each side", why: "A hand on a bench or a bed. Pull to your hip, not your shoulder." },
  { move: "gymhinge", name: "Romanian deadlift", dose: "3 sets of 8 to 12", why: "Hips back, weights close to your legs. Trains everything you can't see in the mirror." },
  { move: "gymcarry", name: "Farmer's carry", dose: "4 walks of 30 seconds", why: "Walk tall with a weight in each hand. Your grip and back get you up stairs with the shopping." },
];
const SHOWN = { man: withStills("glp-1-man", STRENGTH), woman: withStills("glp-1-woman", STRENGTH) };

function Session() {
  const [who, setWho] = useState("man");
  return (
    <MoveStage
      items={SHOWN[who]}
      who={who}
      colors={PETROL}
      set="gym"
      poster={who === "man" ? moveManStill : moveStill}
      label={`A 3D ${who} training in a small home gym: ${STRENGTH.map((m) => m.name.toLowerCase()).join(", ")}. The muscles that work light up.`}
    >
      <Pick className="gp-stage__who" label="Who shows the moves" options={[{ id: "man", label: "Man" }, { id: "woman", label: "Woman" }]} value={who} onChange={setWho} />
    </MoveStage>
  );
}

/** Stand up and sit down for 30 seconds: a number to keep and beat. */
const TEST = 30;
function ChairTest() {
  const note = useNote();
  const [left, setLeft] = useState(null); // null before, seconds during, 0 after
  const [n, setN] = useState(null);
  const running = left > 0;
  useEffect(() => {
    if (!running) return undefined;
    const end = performance.now() + TEST * 1000;
    const t = window.setInterval(() => {
      const s = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        window.clearInterval(t);
        tapHaptic([60, 60, 120]);
      }
    }, 200);
    return () => window.clearInterval(t);
  }, [running]);
  const count = (v) => {
    setN(v);
    note("chair", `Chair stands in 30 seconds: ${v}`);
  };
  return (
    <div className="gp-chair">
      <div className="gp-chair__dial" data-on={running}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="88" pathLength="1" />
          <circle cx="100" cy="100" r="88" pathLength="1" data-k="on" style={{ strokeDashoffset: running ? 1 - left / TEST : left === 0 ? 1 : 0 }} />
        </svg>
        <p role="timer" className="tx-num">
          {left === 0 && n !== null ? n : left ?? TEST}
          <small>{left === 0 && n !== null ? "stands" : "seconds"}</small>
        </p>
      </div>
      <div>
        <h3 className="tx-h3">Your strength in 30 seconds</h3>
        <p>
          Sit on a firm chair with your arms crossed on your chest. Stand up fully, sit back down, and count. Write the number down and do it
          again in four weeks. If it drops while the scale does, you're losing muscle, and the plan changes.
        </p>
        {left === 0 ? (
          <>
            <Slide label="How many full stands?" value={n ?? 12} min={0} max={35} show={n === null ? "Drag to your number" : `${n}`} onChange={count} />
            <div className="gp-chair__keys">
              {n !== null && <AskKey>Send my number to a coach</AskKey>}
              <button type="button" className="gp-pick__key" onClick={() => { setN(null); note("chair", ""); setLeft(TEST); }}>
                Try again
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="gp-pick__key gp-chair__go" onClick={() => { tapHaptic(8); setLeft(running ? null : TEST); }}>
            {running ? "Stop" : "Start 30 seconds"}
          </button>
        )}
        <p className="tx-sr" aria-live="assertive">
          {left === TEST ? "Go" : left === 0 && n === null ? "Time's up. How many did you do?" : ""}
        </p>
      </div>
    </div>
  );
}

/* ─── where are you with it? ───────────────────────────────────────────── */
const STAGES = [
  { id: "thinking", label: "Not sure I need it", say: "not sure I need one", title: "Before anyone prescribes anything", steps: [["Get your blood tests done", "At the lab you already use. A coach can send you the specialist's list."], ["Write down your health history", "Past illnesses, what runs in the family, and every medicine you take. The doctor will ask."], ["Start with protein and a walk", "Both help whichever way it goes, and neither needs a prescription."]], coach: "gets your report in front of the right specialist, and starts on your food while you wait for the answer." },
  { id: "before", label: "About to start", say: "about to start", title: "Before the first dose", steps: [["Get a baseline", "Weight, waist, one photo and the chair test above. In three months you'll want something to compare with."], ["Fill the gaps in your report", "If iron, B12 or vitamin D came back low, start on that now, while eating is still easy."], ["Do one strength session", "Learn the four moves while you still have a full appetite and full energy."]], coach: "builds your first two weeks of small meals before your appetite drops, so the fridge is ready." },
  { id: "early", label: "First three months", say: "in the first three months", title: "While your body gets used to it", steps: [["Fix breakfast", "Twenty grams of protein before 9 am. The rest of the day can wobble."], ["Drink before you're thirsty", "Keep a one-litre bottle on your desk and empty it twice."], ["Two sessions a week", "Twenty minutes each. On a bad day, do one set and call it done."]], coach: "checks in every week on what stayed down, moves meals around your rough days and keeps your protein from slipping." },
  { id: "steady", label: "It's going well", say: "settled on it and doing well", title: "The months that decide what you keep", steps: [["Add weight to the bar", "A little more every week or two. This is when muscle is easiest to lose without noticing."], ["Repeat the chair test", "Same chair, same time of day, every four weeks."], ["Practise eating by plan", "Hunger is quiet now. It's the best time to learn portions you'll need later."]], coach: "raises your training, reads your next blood report beside the first and starts writing the plan for after." },
  { id: "leaving", label: "Coming off it", say: "coming off it with my doctor", title: "Before hunger is back", steps: [["Keep the same meal times", "Hunger will come back louder than you remember. A plate that's already planned beats it."], ["Go up to three sessions", "Exercise is what helped people hold on to more of their loss in the year after."], ["Pick your number", "Decide now what you'll do if two kilos come back, and at what weight you'll do it."]], coach: "talks to you every week through the switch, and puts calories back slowly while the doctor handles the dose." },
  { id: "after", label: "Already stopped", say: "off it already", title: "If some of it has come back", steps: [["Weigh once a week", "Same morning, same scale. A trend is easier to act on than a shock."], ["Put protein back first", "Before you cut anything, get to your number. It's the most filling thing on the plate."], ["Restart with four moves", "Three sessions this week. Muscle you had before returns faster than it was built."]], coach: "starts from today's weight without a lecture, and plans for the hunger you have now." },
];

function Stage() {
  const note = useNote();
  const [id, setId] = useState("thinking");
  const s = STAGES.find((x) => x.id === id);
  return (
    <div className="gp-start">
      <div className="gp-start__ask">
        <p>Pick the closest</p>
        <Pick
          className="gp-road"
          label="Where you are with it"
          options={STAGES}
          value={id}
          onChange={(v) => {
            setId(v);
            note("stage", `Where I am with it: ${STAGES.find((x) => x.id === v).say}`);
          }}
        />
      </div>
      <div className="gp-start__out" aria-live="polite">
        <h3 className="tx-h3 gp-road__t">{s.title}</h3>
        <ol key={id}>
          {s.steps.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <p className="gp-road__coach">
          <b>Your coach</b> {s.coach}
        </p>
        <AskKey size="lg" block>
          Plan this with a coach
        </AskKey>
      </div>
    </div>
  );
}

/* ─── what to ask anyone who offers this ───────────────────────────────── */
const INTERVIEW = [
  ["Will the doctor say no if I don't need it?", `Yes. That's why the blood tests come first. If it's a no, you move to our Pro plan and we refund the difference, ${BACK}.`],
  ["Which doctor will I get?", "A specialist who suits your health. We work with several, so if your heart needs attention, for example, we bring in a cardiologist."],
  ["Who do I talk to, and how often?", "The same coach, 1-on-1, every week. A person who knows your name and your last blood report."],
  ["Who's watching my muscle?", "Your coach. Your lifts, your waist and the chair test get as much attention as your weight."],
  ["What happens the day I stop?", "You already have the plan. We write it with you while the medicine is working, and we're there for the months after."],
  ["What does it cost?", `The programme is ${inFull(GLP1_PROGRAMME)}, which is about ${perMonth(GLP1_PROGRAMME)} a month, with the specialist's call and the analysis of your blood report included. The blood tests and any more calls with the specialist cost extra. Before you pay us, ask a coach how any prescribed medicine is covered.`],
];
const ROLES = [
  ["Your doctor", "Reads your reports, decides if you need a GLP-1, sets the dose and says when to stop. Looks after side effects that need treating."],
  ["Your dietitian", "Gets enough protein, fibre and iron into a small appetite, with food your family already cooks."],
  ["Your coach", "Trains you, talks to you every week, notices when you skip meals, and owns the plan for after."],
];

function Interview() {
  return (
    <>
      <ul className="gp-ask6">
        {INTERVIEW.map(([q, a]) => (
          <li key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </li>
        ))}
      </ul>
      <div className="gp-roles">
        <h3 className="tx-h3">Who does what</h3>
        <dl>
          {ROLES.map(([who, what]) => (
            <div key={who}>
              <dt>{who}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}

const FAQS = [
  { q: "Who decides if I need a GLP-1?", a: "A specialist doctor we work with, after reading your blood tests and talking to you on a call. For weight, these prescription medicines are meant for people with obesity, and some who are overweight with a condition linked to it. They aren't for pregnancy. The doctor looks at your whole picture, and the answer can be no." },
  { q: "Which doctor will I talk to?", a: "It depends on your health. We work with several specialists and pick one after we know your history and your reports, so there isn't one fixed name to put here. If you have a heart condition, for example, we bring in a cardiologist. You talk to them yourself, on a call." },
  { q: "Where do I get my blood tests done?", a: "At any pathology lab you like. We send you the specialist's list, you pay the lab directly, and you send us the report. If you've been tested recently, send that one first." },
  { q: "What if the specialist says I don't need one?", a: `You move to our Pro plan and we refund the difference, ${BACK}. The 7-day money-back guarantee covers Pro and Pro Max only, so it doesn't apply to this programme.` },
  { q: "Can I talk to the specialist again?", a: "Yes. One call is included, and any more are charged separately. In between, your coach takes your questions and progress to the specialist, and brings back any changes the specialist decides on." },
  { q: "What are the side effects?", a: "Nausea, vomiting, diarrhoea, constipation and stomach pain are the common ones, mostly in the first weeks and after the dose goes up. Pancreatitis, gallbladder trouble and kidney problems are less common and more serious. Ask the doctor about your own risk before you start, and tell them about anything new once you have." },
  { q: "My own doctor has already put me on one. Can I join?", a: "Yes, for the coaching: food, strength training, side effects you can fix on the plate, and a plan for after. Your own doctor stays in charge of the medicine." },
  { q: "Will the weight come back when I stop?", a: "For most people, some of it does. The average in pooled studies is about 0.8 kg a month after the newer medicines. In one trial, people who had also exercised through the year of treatment ended a year later 9.6 kg below their start, against 4.4 kg with the medicine alone. We can't promise you'll keep it all off, but we can make sure you don't stop without a plan." },
  { q: "How much protein do I need?", a: "Most advice lands between 80 and 120 g a day, or about 1.2 g for each kilo you weigh. On a small appetite that means four or five small meals with 20 g or so in each. If you've been told to limit protein for your kidneys, follow that number, and tell us." },
  { q: "I'm vegetarian. Can I get enough on so little food?", a: "Yes, but it needs planning. Hung curd, paneer, soya, tofu, dal and whey carry the most protein for the least volume. The five meals on this page show how it adds up." },
  { q: "Do I need a gym?", a: "No. A pair of dumbbells or two filled bottles, a chair and 20 minutes are enough to begin. If you have a gym, your coach writes the plan for it." },
  { q: "I have diabetes, PCOS or a thyroid problem. Can I join?", a: "Yes. Tell the doctor about it and about everything you take. If you're on other medicines for sugar, they may need changing once you eat less. Your coach works with whatever the doctor settles on." },
  { q: "When do I call a doctor and not my coach?", a: "Vomiting that won't stop, or strong belly pain that doesn't ease: call a doctor the same day, the one who prescribed it or the nearest. Everyday nausea, acidity and constipation are where small changes to food usually help." },
];

const EVIDENCE = [
  { sure: 1, source: "whoGlp", claim: "The medicine is meant to come with a plan", detail: "WHO's 2025 guideline says GLP-1s may be used for adults living with obesity, but not in pregnancy, alongside structured help with food and exercise. It calls the evidence for adding that help low-certainty.", so: "the doctor, dietitian and coach work on one plan." },
  { sure: 3, source: "regain", claim: "Weight tends to return after stopping", detail: "Across 37 studies and 9,341 people, weight came back after the medicine ended, faster than after diet and exercise programmes. The newer medicines averaged 0.8 kg a month.", so: "we start on the months after while you're still losing." },
  { sure: 2, source: "trained", claim: "Exercise during treatment paid off later", detail: "A year after everything stopped, the group that had also trained was 9.6 kg below its start, and the medicine-only group 4.4 kg. It's one trial with 109 people measured at the end.", so: "strength and movement are in from week two, and stay after." },
  { sure: 2, source: "glpFood", claim: "Protein alone isn't likely to be enough", detail: "Four US societies advise 80 to 120 g of protein a day together with strength training at least three times a week, plus regular walking or cardio.", so: "we begin with two sessions and build to three." },
  { sure: 3, source: "lift", claim: "Strength training protects muscle", detail: "Adding it to a diet didn't change total weight lost, but more of it was fat and less was muscle. These studies looked at dieting, not at GLP-1s.", so: "we follow your lifts and your waist as well as the scale." },
  { sure: 1, source: "glpGaps", claim: "Gaps in nutrition show up within a year", detail: "In the records of 461,382 US adults with type 2 diabetes, 22% were found short of a nutrient within 12 months of starting. Records can't show the medicine caused it.", so: "we read your blood work first, and again later." },
];

export default function Glp1() {
  return (
    <GoalPage theme="glp" sources={SOURCES} ask={ASK}>
      <FigureHero
        title="A GLP-1 programme that starts with a doctor."
        lede="Get your blood tests done at any lab you like. A specialist picked for your health reads them, talks to you and prescribes a GLP-1 only if you need one. A dietitian and a coach plan your food, your strength training and the months after."
        facts={["A call with a specialist doctor included", "Blood tests at a lab you choose", "A 1-on-1 check-in with your coach every week"]}
        other={
          <Key size="lg" variant="ink" haptic href="#doctor">
            See how it works
          </Key>
        }
        scene={LeanScene}
        poster={poster}
        label="A man in frosted glass with his muscles, brain, stomach and bowel showing inside."
        spots={SPOTS}
        prompt="Already on one, or worried about it? Tap what bothers you."
      />

      <Band id="doctor" tone="tint" title="First, find out if you need one" lede="Not everyone does. Tap a tube to see what the doctor is looking for in your blood tests.">
        <Decide />
      </Band>

      <Band id="help" tone="white" title="One team, from the first test to the months after" lede="The medicine turns hunger down. It doesn't cook, train or plan for the day you stop, so the doctor doesn't work alone.">
        <WithCoach steps={STEPS} get={GET} plan={GLP1_PROGRAMME} by="month" title="What's in the programme" other="Only want coaching? Plans start at" aside={`Blood tests and any more calls with the specialist are extra. If the specialist says no, you move to Pro and get ${BACK} back. The 7-day money-back guarantee doesn't cover this programme.`} />
      </Band>

      <Band id="ride" tone="ink" title="What happens when it stops" lede="Two groups, six months on the medicine. The height of the track is their average weight. Watch what the second hill does.">
        <Ride />
        <Nudge say="I'd like a plan for after I stop.">The plan for after is easier to build early.</Nudge>
      </Band>

      <Band id="legs" tone="tint" title="Same kilos, two different legs" lede="Lose weight fast and some of it is muscle. Drag the slider and look inside.">
        <Thighs />
      </Band>

      <Band id="plate" tone="white" title="A small appetite, planned" lede="You may only want half a plate. So every bite has a job, and there are five small meals where there used to be three.">
        <SmallPlates />
      </Band>

      <Band id="stomach" tone="ink" title="When food feels wrong" lede="Pick what's bothering you, then switch on what helps and watch it settle.">
        <Settle />
        <Nudge say="Food feels wrong at the moment. What would you change first?">Bad week with food? Tell a coach what stayed down today.</Nudge>
      </Band>

      <Band id="strength" tone="field" title="Tell your body the muscle is needed" lede="Four moves, 20 minutes, two or three times a week. Muscle that gets used is muscle that stays.">
        <Session />
        <ChairTest />
      </Band>

      <Band id="stage" tone="tint" title="Where are you with it?" lede="Three things to do this week, wherever you are. Free, whether you join us or not.">
        <Stage />
      </Band>

      <Band id="ask" tone="white" title="Six questions to ask any GLP-1 programme" lede="Including ours. Here's how we answer them.">
        <Interview />
      </Band>

      <Band id="members" tone="field" title="What coaching feels like">
        <div className="gp-voices">
          <Voice id="rajesh" part="With proper guidance and supplementation, I was able to get my blood parameters in control, and I was able to consistently track all my blood markers after uploading my test reports in Transformica." />
          <Voice id="kanika" part="The most important thing is that I work out only 3 times per week, and the rest of the time, the coach recommended that I include non-exercise activity thermogenesis in my daily routine." />
        </div>
      </Band>

      <Band id="myths" tone="white" title="Things you've probably been told">
        <Myths
          items={[
            { said: "Anyone who wants to lose a few kilos can take one", call: "no", truth: "For weight, it's a prescription medicine for people with obesity, and some who are overweight with a condition linked to it. That's why ours starts with blood tests and a doctor.", source: "glpLabel" },
            { said: "It only burns fat", call: "no", truth: "In body scans about a quarter of the weight lost was lean tissue. Food and strength training are how you push that share down.", source: "scans" },
            { said: "Once I reach my goal I can just stop", call: "partly", truth: "You can stop, with the doctor. But the weight tends to come back, so stopping needs a plan as much as starting did.", source: "regain" },
            { said: "Not hungry? Then skip the meal", call: "no", truth: "That's how protein, iron and B12 go missing. Eat small and by the clock until your appetite is back.", source: "glpFood" },
            { said: "A protein shake is enough to keep my muscle", call: "no", truth: "Protein gives your body the bricks. Strength training is the reason to use them, and the advisory says protein alone probably isn't enough.", source: "glpFood" },
            { said: "Taking it is cheating", call: "no", truth: "It turns down hunger, which some people fight far harder than others. You still have to eat well, train and build a life that holds. That's plenty of work." },
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <Sources evidence={EVIDENCE} checked="28 December 2026" />
      <GoalClosing
        title="Find out if you need one."
        body="Tell a coach where you are with it. This message is ready to send, and you can change any word of it."
        next={["You send the message.", "You get the specialist's list of blood tests, to do at any lab you like.", "The specialist reads the report, talks to you on a call and tells you if you need a GLP-1."]}
      />
    </GoalPage>
  );
}
