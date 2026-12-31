import { lazy, useMemo, useRef, useState } from "react";
import { ArrowRight, Dumbbell, MessageCircle, Ruler, Salad, TestTubeDiagonal } from "lucide-react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/pcos.webp";
import loopStill from "../assets/goals/pcos-loop.webp";
import thaliStill from "../assets/goals/pcos-thali.webp";
import dayStill from "../assets/goals/pcos-day.webp";
import moveStill from "../assets/goals/pcos-move.webp";
import moveRow from "../assets/goals/pcos-move-row.webp";
import moveHinge from "../assets/goals/pcos-move-hinge.webp";
import movePress from "../assets/goals/pcos-move-press.webp";
import liftStill from "../assets/goals/pcos-lift.webp";
import liftRow from "../assets/goals/pcos-lift-row.webp";
import liftHinge from "../assets/goals/pcos-lift-hinge.webp";
import liftPress from "../assets/goals/pcos-lift-press.webp";
import { tapHaptic } from "../lib/haptics.js";
import { PageLink } from "../lib/router.jsx";
import { useNearViewport } from "../lib/useNearViewport.js";
import { ASKS } from "./asks.js";
import { FigureHero, GoalClosing, MealTable, Nudge, Voice, WithCoach } from "./coach.jsx";
import { calmAt } from "./loop.js";
import { MoveStage } from "./MoveStage.jsx";
import { AskKey, Band, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Sources, Toggles, useGlide, useNote } from "./parts.jsx";
import { cite, pick } from "./sources.js";
import { PRO_CARE } from "../data/plans.js";
import { startShape } from "../three/people.js";

const BodyScene = lazy(() => {
  startShape("woman"); // she loads alongside the scene's code, not after it
  return import("../three/goals/BodyScene.jsx");
});
const LoopScene = lazy(() => import("../three/goals/LoopScene.jsx"));
const ThaliScene = lazy(() => import("../three/goals/CalmThaliScene.jsx"));
const SOURCES = pick("pcosGuide", "pmos", "insulinPcos", "pcosTrain", "pcosProtein", "metGlp", "glpCombo", "glpAfter", "regain", "stepOff", "pcosAfter", "trained", "ccjm", "order", "walkBreaks", "lift", "ifct");
const ASK = { message: ASKS.pcos };

/* ─── what bothers you ─────────────────────────────────────────────────── */
const SPOTS = [
  { id: "cravings", side: "l", at: 13, label: "Cravings", say: "cravings", title: "Cravings an hour after eating", why: "A meal that's mostly rice, roti or biscuits sends sugar up fast and insulin after it. When both drop again, hunger is back.", coach: "puts 20 to 30 g of protein in each meal, moves dal and sabzi to the front, and plans a 5 pm snack before the craving arrives." },
  { id: "belly", side: "l", at: 44, label: "Belly fat", say: "belly fat", title: "Fat that settles at the waist", why: "Insulin is the signal to store. With PCOS there's often more of it around, and the waist is where it shows first.", coach: "opens a small calorie gap, adds two strength days and tracks your waist with a tape, because the scale misses half the story." },
  { id: "energy", side: "l", at: 73, label: "Low energy", say: "low energy", title: "Tired by four in the afternoon", why: "Muscles that respond poorly to insulin take in less fuel. Broken sleep, low iron, B12 or vitamin D can add to it.", coach: "reads your blood report, fixes bedtime first and starts you on 20-minute sessions." },
  { id: "skin", side: "r", at: 21, label: "Skin and hair", say: "skin and hair", title: "Acne, chin hair, hair fall", why: "Extra testosterone acts on skin and hair roots. It eases slowly as insulin settles, over months.", coach: "works on the insulin side with food and training, and compares photos month by month, because skin changes slower than the scale." },
  { id: "periods", side: "r", at: 56, label: "Irregular periods", say: "irregular periods", title: "Periods that come late, or don't", why: "High insulin and testosterone can stop an egg from ripening, so the month has no clear end.", coach: "keeps meals and training steady through the whole cycle and logs each one with you. Nobody can promise a date, and we won't." },
];

const STEPS = [
  { icon: MessageCircle, when: "Day 1", title: "You tell us how PCOS shows up", text: "Your cycle, cravings, sleep, medicines and what your family cooks. On WhatsApp or a call, no forms to post." },
  { icon: TestTubeDiagonal, when: "Week 1", title: "We read your blood report properly", text: "Blood sugar, cholesterol, thyroid, iron, B12 and vitamin D. You hear what each number means in plain words, and the plan starts from there." },
  { icon: Salad, when: "Week 1", title: "A dietitian writes your plan", text: "Built from your kitchen and your timings, with the protein worked out. Rice, roti and chai stay." },
  { icon: Dumbbell, when: "Weeks 2 to 11", title: "Your coach checks in every week", text: "One-on-one, about your waist, energy, strength and cycle. If something isn't working, you talk it through and your coach makes a small change." },
  { icon: Ruler, when: "Week 12", title: "We measure what moved", text: "Waist, strength, energy and your new reports beside the old ones. Then you choose: hold, or go again." },
];
const GET = ["Food and training planned around your PCOS and your cycle", "Analysis of a blood report you send us. The tests are done at your lab", "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working", "Not happy with your plan? We change it, up to 2 times", "The Transformica app, with a cycle tracker"];

/* ─── the loop, as a working model ─────────────────────────────────────── */
const LEVERS = [
  { id: "food", label: "Food", note: "Protein first, half the rice" },
  { id: "strength", label: "Strength", note: "Two short days a week" },
  { id: "sleep", label: "Sleep", note: "Seven hours, same bedtime" },
  { id: "doctor", label: "Your doctor", note: "Medicine, if you need it" },
];
const LEVER_SAYS = {
  food: "Fewer refined carbs at a time, with protein beside them, so each meal calls for less insulin.",
  strength: "Working muscle takes sugar out of the blood. Your cells start to listen to insulin again.",
  sleep: "Short nights push hunger up the next day. Sleep apnoea is also more common with PCOS, so tell us if you snore.",
  doctor: "Metformin, the pill and other medicines act on insulin and hormones directly. Your plan works alongside them.",
};
const STATION = {
  muscle: { hot: "Cells ignore insulin", calm: "Cells listen again", text: "Insulin is the key that lets sugar into your muscles. In insulin resistance the lock is stiff, so sugar waits outside in the blood." },
  insulin: { hot: "Insulin runs high", calm: "Insulin comes down", text: "The pancreas answers by making more keys. That works for a while, and it's why a sugar test can look normal for years." },
  ovaries: { hot: "More testosterone", calm: "An egg can ripen", text: "High insulin pushes the ovaries to make more testosterone. Follicles stall while they're small, and the period drifts." },
  waist: { hot: "Fat at the waist", calm: "The waist shrinks", text: "Insulin stores, and the waist fills first. That fat sends fatty acids back to the muscles, which stiffens the lock again." },
};

function Loop() {
  const [on, setOn] = useState([]);
  const [look, setLook] = useState(null);
  const marks = useRef({});
  const tags = useRef({});
  const state = useRef({ on, look, marks });
  state.current.on = on;
  state.current.look = look;
  for (const id of [...Object.keys(STATION), "middle"])
    marks.current[id] = (x, y) => {
      const el = tags.current[id];
      if (!el) return;
      const half = el.offsetWidth / 2 + 8; // kept inside the box on small phones
      const at = Math.min(Math.max(x, half), el.parentNode.clientWidth - half);
      el.style.transform = `translate(${at.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    };
  const last = on[on.length - 1];
  return (
    <div className="gp-model">
      <SceneBox
        scene={LoopScene}
        state={state}
        poster={loopStill}
        className="gp-model__box"
        label="A working model of the PCOS loop: muscles that ignore insulin, a pancreas making more of it, ovaries making more testosterone, and fat at the waist, joined by glass pipes in a ring."
        overlay={
          <div className="gp-tags" data-look={look ?? ""}>
            {Object.entries(STATION).map(([id, s]) => (
              <button
                key={id}
                ref={(el) => (tags.current[id] = el)}
                type="button"
                aria-pressed={look === id}
                data-calm={calmAt(id, on) >= 0.5}
                onClick={() => {
                  tapHaptic(8);
                  setLook(look === id ? null : id);
                }}
              >
                {calmAt(id, on) >= 0.5 ? s.calm : s.hot}
              </button>
            ))}
            <p ref={(el) => (tags.current.middle = el)} aria-hidden="true">
              <b>{["Running fast", "Slowing", "Slower", "Much slower", "Easing off"][on.length]}</b>
              <span className="tx-num">{on.length} of 4</span>
            </p>
          </div>
        }
      />
      <div className="gp-model__say" aria-live="polite">
        {look ? (
          <p key={look}>
            <b>{STATION[look].hot}.</b> {STATION[look].text}
          </p>
        ) : last ? (
          <p key={last}>
            <b>{LEVERS.find((l) => l.id === last).label}.</b> {LEVER_SAYS[last]}
          </p>
        ) : (
          <p>
            <b>Each part feeds the next.</b> Switch on what you could change, and watch the loop slow down. Tap a label to look closer.
          </p>
        )}
      </div>
      <Toggles
        label="What slows the loop"
        options={LEVERS}
        on={on}
        onChange={(next) => {
          setLook(null);
          setOn(next);
        }}
      />
    </div>
  );
}

/* ─── the thali ────────────────────────────────────────────────────────── */
const CHANGES = [
  { id: "carbs", label: "Half the rice, one roti", note: "Nothing is banned", cut: 0.3 },
  { id: "protein", label: "Add 80 g paneer", note: "Or two eggs, or tofu", cut: 0.14 },
  { id: "order", label: "Salad and sabzi first", note: "Then dal and curd, then rice and roti", cut: 0.16 },
  { id: "walk", label: "Walk for ten minutes after", note: "Around the house counts", cut: 0.12 },
];
const DISH = {
  dal: ["Dal", "Protein and fibre together, which slows the sugar from the roti beside it."],
  sabzi: ["Palak, with paneer when you add it", "Fibre first, then 14 g or so of protein. This is what keeps you full at five o'clock."],
  curd: ["Curd", "More protein and almost no effort. Hung curd doubles it."],
  rice: ["Rice", "It stays on the plate. Half a katori, eaten last, does far less to your sugar than a big heap eaten first."],
  roti: ["Roti", "One with rice, or two without. Swapping wheat for millet matters less than how many you eat."],
  salad: ["Salad and sprouts", "Eat this before anything else. Vegetables first softened the rise after a meal in small trials."],
};
const usual = [["rice", 60], ["atta", 60], ["toor-dal", 30], ["spinach", 80], ["curd", 100], ["moong", 10], ["oil", 10]];
function plateNow(on) {
  const mix = usual.map(([id, g]) => (on.includes("carbs") && (id === "rice" || id === "atta") ? [id, g / 2] : [id, g]));
  return nutrition(on.includes("protein") ? [...mix, ["paneer", 80]] : mix);
}

function Thali() {
  const [on, setOn] = useState([]);
  const [dish, setDish] = useState(null);
  const marks = useRef({});
  const tags = useRef({});
  const level = 1 - CHANGES.filter((c) => on.includes(c.id)).reduce((n, c) => n + c.cut, 0);
  const now = plateNow(on);
  const [protein, kcal] = [useGlide(now.protein), useGlide(now.kcal)];
  for (const id of ["start", "end", "top"])
    marks.current[id] = (x, y) => {
      const el = tags.current[id];
      if (el) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    };
  const tap = (id) => {
    tapHaptic(8);
    setDish((was) => (was === id ? null : id));
  };
  return (
    <div className="gp-thali">
      <SceneBox
        scene={ThaliScene}
        state={{ on, level, dish, pick: tap, marks }}
        poster={thaliStill}
        className="gp-thali__box"
        label="A steel thali with rice, rotis, dal, palak, curd and salad. Behind it, a glass hill shows blood sugar after the meal. Each change makes the hill lower and flatter."
        overlay={
          <div className="gp-hill" aria-hidden="true">
            <span ref={(el) => (tags.current.top = el)} data-at="top">
              {level > 0.95 ? "Usual lunch" : level > 0.5 ? "Lower" : "Low and steady"}
            </span>
            <span ref={(el) => (tags.current.start = el)}>First bite</span>
            <span ref={(el) => (tags.current.end = el)} data-at="end">
              3 hours later
            </span>
          </div>
        }
      >
        <ul className="gp-dishes" aria-label="What's on the plate">
          {Object.entries(DISH).map(([id, [name]]) => (
            <li key={id}>
              <button type="button" aria-pressed={dish === id} onClick={() => tap(id)}>
                {name.split(/,| and /)[0]}
              </button>
            </li>
          ))}
        </ul>
      </SceneBox>
      <div className="gp-thali__side">
        <Toggles label="Changes to the plate" options={CHANGES} on={on} onChange={setOn} />
        <dl className="gp-read">
          <div>
            <dt>Protein</dt>
            <dd className="tx-num">{Math.round(protein)} g</dd>
          </div>
          <div>
            <dt>Calories</dt>
            <dd className="tx-num">{Math.round(kcal / 10) * 10}</dd>
          </div>
        </dl>
        <p className="gp-say" aria-live="polite">
          {dish ? (
            <>
              <b>{DISH[dish][0]}.</b> {DISH[dish][1]}
            </>
          ) : on.length === 4 ? (
            <>
              <b>Same kitchen, same dishes.</b> More protein, and a much smaller rise.
            </>
          ) : (
            "Turn on the changes, or tap a dish to see what it does for you."
          )}
        </p>
        <p className="gp-small">
          The hill is a sketch of the direction, not a reading. Eating vegetables and protein first <Ref s="order" /> and short walks{" "}
          <Ref s="walkBreaks" /> both lowered the rise in small trials. Your own depends on your body and the meal.
        </p>
      </div>
    </div>
  );
}

const g = (mix) => nutrition(mix).protein;
const DAY = [
  { dish: "chilla-curd", when: "Breakfast", title: "2 besan chillas with hung curd", tip: "Protein first thing keeps the morning steady.", protein: g([["chana-dal", 60], ["hung-curd", 100]]) },
  { dish: "rajma-roti", when: "Lunch", title: "Rajma, 1 roti, salad and 80 g paneer", tip: "Salad and rajma first, roti last.", protein: g([["rajma", 50], ["atta", 30], ["paneer", 80]]) },
  { dish: "chana-chaas", when: "Five o'clock", title: "Roasted chana and a glass of chaas", tip: "In before the craving. Beats biscuits with chai.", protein: g([["chana", 35], ["curd", 100]]) },
  { dish: "soya-roti", when: "Dinner", title: "Soya bhurji, 1 roti, dal and salad", tip: "By 8.30 if your evenings allow it.", protein: g([["soya", 35], ["atta", 30], ["moong-dal", 30]]) },
];

/* ─── the training week ────────────────────────────────────────────────── */
const KINDS = { walk: "Brisk walk", hard: "Hard cardio", lift: "Strength" };
const WEEKS = {
  start: { label: "Weeks 1 to 3", plan: [["walk", 20], ["lift", 20], ["walk", 20], ["walk", 20], ["lift", 20], ["walk", 30], null], say: "Start here if you're not exercising now. It's meant to feel easy to repeat." },
  steady: { label: "Brisk pace", plan: [["walk", 45], ["lift", 40], ["walk", 45], ["walk", 40], ["lift", 40], ["walk", 60], ["walk", 60]], say: "The guideline's level for weight loss: 250 brisk minutes, plus two strength days. You can talk, but not sing." },
  hard: { label: "Hard pace", plan: [["hard", 30], ["lift", 40], ["hard", 40], null, ["lift", 40], ["hard", 50], ["hard", 30]], say: "150 minutes at a pace where you can only say a few words. Same credit in less time." },
};
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function TrainWeek() {
  const [w, setW] = useState("start");
  const { plan, say } = WEEKS[w];
  return (
    <div className="gp-week">
      <Pick label="Which week" options={Object.entries(WEEKS).map(([id, x]) => ({ id, label: x.label }))} value={w} onChange={setW} />
      <ol className="gp-week__bars">
        {DAYS.map((d, i) => (
          <li key={d}>
            <span className="gp-week__col">
              <span className="gp-week__bar" data-kind={plan[i]?.[0] ?? "rest"} style={{ height: plan[i] ? `${(plan[i][1] / 60) * 100}%` : "8px" }}>
                {plan[i] && <b className="tx-num">{plan[i][1]}</b>}
              </span>
            </span>
            <span>{d}</span>
            <span className="tx-sr">{plan[i] ? `${KINDS[plan[i][0]]}, ${plan[i][1]} minutes` : "Rest"}</span>
          </li>
        ))}
      </ol>
      <div className="gp-week__key">
        {Object.entries(KINDS).map(([k, label]) => (
          <span key={k} data-kind={k}>
            {label}
          </span>
        ))}
      </div>
      <p className="gp-say" aria-live="polite">
        {say} <Ref s="pcosGuide" />
      </p>
    </div>
  );
}

/* ─── strength, with dumbbells or with what's at home ──────────────────── */
const ROSE = { glow: "#F0709B", work: "#FF7F45", top: "#FFC9DA", bottom: "#41204F", floor: "#FBE3EB", edge: "#EDB9CB", seat: "#E4578A", rim: "#FFD3E1", bag: "#E4578A", ball: "#A98BE0", iron: "#2C1A3C", frame: "#54306B" };
const LIFTS = [
  { move: "gymsquat", still: liftStill, name: "Goblet squat", dose: "3 sets of 8 to 12", why: "Hold one dumbbell upright at your chest. The biggest muscles in your body, so the biggest effect on blood sugar." },
  { move: "gymrow", still: liftRow, name: "One-arm row", dose: "3 sets of 10 each side", why: "One hand on a bench. Pull the weight to your hip, not your shoulder." },
  { move: "gymhinge", still: liftHinge, name: "Romanian deadlift", dose: "3 sets of 8 to 12", why: "A dumbbell in each hand. Push your hips back, weights close to your legs." },
  { move: "gympress", still: liftPress, name: "Overhead press", dose: "3 sets of 8 to 10", why: "Press both up without leaning back. Sit down if your lower back arches." },
];
const HOME = [
  { move: "homesquat", still: moveStill, name: "Goblet squat", dose: "3 sets of 8 to 12", why: "Hug a full school bag. The biggest muscles in your body, so the biggest effect on blood sugar." },
  { move: "homerow", still: moveRow, name: "Bent-over row", dose: "3 sets of 10 each side", why: "One hand on a chair, the bag in the other. Good after a day at a desk." },
  { move: "homehinge", still: moveHinge, name: "Romanian deadlift", dose: "3 sets of 8 to 12", why: "A filled bottle in each hand. Back flat, bottles close to your legs." },
  { move: "homepress", still: movePress, name: "Overhead press", dose: "3 sets of 8 to 10", why: "The same two bottles. Sit down if your lower back arches." },
];
const WITH = {
  weights: { items: LIFTS, set: "gym", label: "A 3D woman training with dumbbells in a small gym: goblet squat, one-arm row, Romanian deadlift and overhead press. The muscles that work light up." },
  home: { items: HOME, set: "home", label: "A 3D woman training at home with a school bag and two water bottles: goblet squat, bent-over row, Romanian deadlift and overhead press. The muscles that work light up." },
};

function Strength() {
  const [kit, setKit] = useState("weights");
  const { items, set, label } = WITH[kit];
  return (
    <MoveStage items={items} set={set} colors={ROSE} poster={items[0].still} label={label} keep>
      <Pick className="gp-stage__who" label="What you train with" options={[{ id: "weights", label: "With dumbbells" }, { id: "home", label: "With a school bag" }]} value={kit} onChange={setKit} />
    </MoveStage>
  );
}

/* ─── three steps to start with ────────────────────────────────────────── */
const EATS = [
  { id: "veg", label: "Vegetarian" },
  { id: "egg", label: "I eat eggs" },
  { id: "nonveg", label: "Chicken and fish too" },
];
const NOW = [
  { id: "none", label: "Nothing yet" },
  { id: "walk", label: "I walk" },
  { id: "train", label: "I train already" },
];
const FIRST = {
  veg: ["Change breakfast", `Two besan chillas with a katori of hung curd, ${Math.round(DAY[0].protein)} g of protein before you leave home.`],
  egg: ["Change breakfast", `Three-egg bhurji with one roti, ${Math.round(g([["egg", 150], ["atta", 30]]))} g of protein in ten minutes.`],
  nonveg: ["Change lunch", `Chicken curry with 120 g of chicken, half a katori of rice and a salad first, ${Math.round(g([["chicken-breast", 120], ["rice", 30]]))} g of protein.`],
};
const MOVE = {
  none: ["Walk after two meals", "Ten minutes after lunch and after dinner. Nothing else for a week."],
  walk: ["Add two strength days", "Keep the walk. On Tuesday and Friday, do the four moves on this page for 20 minutes."],
  train: ["Make one day harder", "Keep two full-body strength days, and turn one cardio day into short, hard intervals."],
};
const THIRD = {
  cravings: ["Eat before the craving", "Roasted chana and chaas at five o'clock, every day, hungry or not."],
  belly: ["Measure your waist", "At the navel, this Sunday morning. Then every second Sunday, same time."],
  energy: ["Find your last blood report", "Look for iron, B12, vitamin D and TSH. Send us a photo and we'll tell you what we'd check."],
  skin: ["Take one photo today", "Same light, same spot. Skin changes slowly, so the next one is in twelve weeks."],
  periods: ["Write down one date", "The first day of your last period. Log each one from now and bring the list to your coach."],
};

function FirstSteps({ spot, setSpot }) {
  const note = useNote();
  const [eats, setEats] = useState("veg");
  const [now, setNow] = useState("none");
  const steps = [FIRST[eats], MOVE[now], THIRD[spot]];
  const tell = (id, line, set) => (v) => {
    set(v);
    note(id, line(v));
  };
  return (
    <div className="gp-start">
      <div className="gp-start__ask">
        <p>What bothers you most?</p>
        <Pick label="What bothers you most" options={SPOTS.map((s) => ({ id: s.id, label: s.label }))} value={spot} onChange={tell("spot", (v) => `What bothers me most: ${SPOTS.find((s) => s.id === v).say}`, setSpot)} />
        <p>What do you eat?</p>
        <Pick label="What do you eat" options={EATS} value={eats} onChange={tell("eats", (v) => `What I eat: ${{ veg: "vegetarian", egg: "vegetarian plus eggs", nonveg: "chicken and fish too" }[v]}`, setEats)} />
        <p>Exercise now?</p>
        <Pick label="Exercise now" options={NOW} value={now} onChange={tell("now", (v) => `Exercise now: ${{ none: "nothing yet", walk: "I walk", train: "I train already" }[v]}`, setNow)} />
      </div>
      <div className="gp-start__out" aria-live="polite">
        <ol key={`${spot}${eats}${now}`}>
          {steps.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <AskKey size="lg" block extra="I tried the first three steps on your page. What comes next?">
          Ask a coach what comes next
        </AskKey>
      </div>
    </div>
  );
}

/* ─── after a GLP-1 ────────────────────────────────────────────────────── */
/** The one follow-up in women with PCOS: their average weight before, after 16 weeks, and two years after stopping. */
function AfterLine() {
  const box = useRef(null);
  const seen = useNearViewport(box, "-60px");
  return (
    <figure>
      <svg ref={box} viewBox="0 0 460 270" role="img" aria-label="Average weight of 25 women with PCOS: 101 kg at the start, 92 kg after 16 weeks of semaglutide, and 95 kg two years after stopping it." data-in={seen}>
        <path d="M34 62H440" className="gp-after__base" />
        <path d="M46 62C78 62 92 190 126 190" pathLength="1" className="gp-after__line" data-k="on" />
        <path d="M126 190C220 190 300 150 414 147" pathLength="1" className="gp-after__line" data-k="after" />
        <circle cx="46" cy="62" r="8" className="gp-after__dot" />
        <circle cx="126" cy="190" r="8" className="gp-after__dot" />
        <circle cx="414" cy="147" r="8" className="gp-after__dot" data-k="after" />
        <text x="40" y="40" className="gp-after__n">101 kg</text>
        <text x="126" y="229" textAnchor="middle" className="gp-after__n">92 kg</text>
        <text x="126" y="252" textAnchor="middle">after 16 weeks</text>
        <text x="440" y="188" textAnchor="end" className="gp-after__n">95 kg</text>
        <text x="440" y="211" textAnchor="end">two years after stopping</text>
        <text x="440" y="50" textAnchor="end">where they started</text>
      </svg>
      <figcaption>
        <b>In women with PCOS, one small study.</b> 25 women stopped semaglutide but stayed on metformin, with advice on food and exercise. Two
        years on they had put back about a third, and 21 of them still weighed less than at the start. With no comparison group, it can't say
        what made the difference. <Ref s="pcosAfter" />
      </figcaption>
    </figure>
  );
}

function AfterStopping() {
  return (
    <div className="gp-after" id="after">
      <div>
        <h3 className="tx-h3">What happens to the weight when you stop</h3>
        <p>
          For most people a good part of it returns, because hunger returns. That isn't a lack of willpower, and it's worth knowing before the
          first dose.
        </p>
        <ul>
          <li>
            <b className="tx-num">0.8 kg</b>
            <span>
              a month comes back on average after one of the newer medicines, about 10 of the 15 kg lost within a year. <Ref s="regain" />
            </span>
          </li>
          <li>
            <b className="tx-num">2 in 3</b>
            <span>
              of the kilos lost on semaglutide were back a year after 327 people stopped it, along with the diet and exercise support.{" "}
              <Ref s="stepOff" />
            </span>
          </li>
          <li>
            <b className="tx-num">1.5 years</b>
            <span>
              is when the average person would reach their old weight, if it carried on at that pace. <Ref s="regain" />
            </span>
          </li>
          <li>
            <b className="tx-num">5 kg</b>
            <span>
              less regained overall by people who had also trained during a year on an older GLP-1, measured a year after both stopped.{" "}
              <Ref s="trained" />
            </span>
          </li>
        </ul>
        <PageLink to="glp-1" className="gp-after__more">
          On one, or thinking about it? See how we do it
          <ArrowRight size={19} aria-hidden="true" />
        </PageLink>
      </div>
      <AfterLine />
    </div>
  );
}

/* ─── medicines, in 2026 ───────────────────────────────────────────────── */
function Medicines() {
  return (
    <>
      <div className="gp-meds">
        <article>
          <p className="gp-meds__who">Your doctor decides</p>
          <h3 className="tx-h3">Metformin</h3>
          <p>
            Still in the international guideline for insulin and blood sugar, mainly with a BMI of 25 or more. It works about as well as an
            active routine does. <Ref s="pcosGuide" />
          </p>
          <p>
            What changed: reviews in 2026 no longer see it as a weight-loss medicine. <Ref s="ccjm" /> Taken for years it can lower B12, so
            that's one we check.
          </p>
        </article>
        <article>
          <p className="gp-meds__who">Your doctor decides</p>
          <h3 className="tx-h3">GLP-1 medicines, such as semaglutide</h3>
          <p>
            The newer option when weight is high, used along with food and exercise. In 2026's pooled trials women lost about 3 kg more and 2 cm
            more off the waist than the comparison groups. <Ref s="metGlp" /> With metformin added, insulin improved more. <Ref s="glpCombo" />
          </p>
          <p>
            Nausea was about twice as common, much of the weight tends to return after stopping <Ref s="glpAfter" />, and pregnancy has to be
            avoided while taking them. <Ref s="pcosGuide" />
          </p>
        </article>
        <article data-us="true">
          <p className="gp-meds__who">We do this part</p>
          <h3 className="tx-h3">Food, strength and sleep</h3>
          <p>
            First for every woman with PCOS, with or without medicine. <Ref s="pcosGuide" /> It's also what protects your muscle on a GLP-1, and
            what helps the weight stay off after it.
          </p>
          <p>Tell your coach what you take. Your protein, training and meal times get planned around it.</p>
          <AskKey extra="I take, or I'm thinking about, medicine for PCOS. Can you plan around it?">Plan around my medicine</AskKey>
        </article>
      </div>
      <AfterStopping />
      <p className="gp-small">Neither medicine is a shortcut, and neither is a failure. Most of the trials so far are small, and doctors are still learning who gains most.</p>
    </>
  );
}

const FAQS = [
  { q: "Can I lose weight with PCOS?", a: "Yes. The basics are the same as for anyone: eat a little less than you burn, get enough protein, lift weights and move every day. Higher insulin can make you hungrier, so we plan meals that keep you full. Regular exercise and better food help with PCOS even if your weight stays the same.", from: cite(["pcosGuide", "International PCOS guideline, 2023"]) },
  { q: "How is this different from a diet chart?", a: "A chart is written once. Your coach reads your blood report before writing the plan, sees what you eat and how you sleep, and talks to you every week. If something isn't working, your coach changes it." },
  { q: "What is the best diet for PCOS?", a: "There isn't one. The international guideline looked at the evidence and found no diet better than another for weight, hormones or periods. So pick a balanced one that's close to how you already eat, because you'll keep it up for longer.", from: cite(["pcosGuide", "International PCOS guideline, 2023"]) },
  { q: "Do I have to give up rice, roti, milk or gluten?", a: "No. The guideline doesn't ask women with PCOS to cut out any food. How much you eat and what you eat with it matter more, such as half the rice with more dal and sabzi. If milk or wheat upsets your stomach, tell your coach and we'll plan without it.", from: cite(["pcosGuide", "International PCOS guideline, 2023"]) },
  { q: "Is PCOD the same as PCOS or PMOS?", a: "PCOD is an older name many Indian doctors still use for the same condition. In May 2026 an international group renamed PCOS to PMOS, polyendocrine metabolic ovarian syndrome, because it isn't really about cysts. You'll hear all three for a while.", from: cite(["pmos", "The Lancet, 2026"]) },
  { q: "How long until my periods become regular?", a: "It differs a lot between women, and a coach can't promise it. You log your cycle in the app and your coach follows it with you. If you go more than 90 days without a period, see a gynaecologist, because the lining of the womb needs to shed. We'll help you put your notes and reports together for the visit.", from: cite(["pcosGuide", "International PCOS guideline, 2023"]) },
  { q: "I'm trying to get pregnant. Can I join?", a: "Yes. We plan a small calorie gap, not a crash diet, and stop it as soon as your test is positive. If you take a GLP-1 or medicine for hair growth such as spironolactone, talk to your doctor before you start trying, because these have to be stopped before a pregnancy.", from: cite(["pcosGuide", "International PCOS guideline, 2023"]) },
];

const EVIDENCE = [
  { sure: 2, source: "pcosGuide", claim: "No single diet wins", detail: "The 2023 international guideline found no evidence that any one diet is better for weight, hormones or periods.", so: "we start from what you already cook and change portions before foods." },
  { sure: 2, source: "pcosTrain", claim: "Harder exercise helps insulin more", detail: "Across 19 studies, vigorous training brought the largest drops in insulin resistance and about 4% off the waist.", so: "intensity goes up slowly once walking and strength days are a habit." },
  { sure: 2, source: "pcosProtein", claim: "More protein lowers fasting insulin", detail: "In 8 trials, higher-protein diets lowered insulin more than balanced diets with the same calories. Weight loss was about equal.", so: "protein goes in every meal, and calories still count." },
  { sure: 3, source: "lift", claim: "Strength training protects muscle", detail: "Adding resistance training to a diet didn't change total weight lost, but more of it was fat and less was muscle.", so: "we follow your waist and your lifts as well as the scale." },
];

export default function Pcos() {
  const [spot, setSpot] = useState("cravings");
  const steps = useMemo(() => <FirstSteps spot={spot} setSpot={setSpot} />, [spot]);
  return (
    <GoalPage theme="pcos" sources={SOURCES} ask={ASK}>
      <FigureHero
        title="Lose fat with PCOS, and a coach who gets it."
        lede="PCOS and PCOD can leave you hungrier, more tired and quicker to store fat at the waist. Our dietitians and coaches plan around that, with your food, your reports and your cycle in front of them."
        facts={["Certified dietitians on the team", "A 1-on-1 check-in with your coach every week", "7-day money-back guarantee"]}
        scene={BodyScene}
        poster={poster}
        label="A woman in frosted glass, with the parts of the body PCOS touches lit inside: brain, pancreas, ovaries and muscles."
        spots={SPOTS}
        prompt="Tap what bothers you most. See what's behind it, and what a coach does about it."
        onSpot={setSpot}
      />

      <Band id="help" tone="white" title="How we help you, week by week" lede="You don't get a PDF and good luck. You get a person who knows your reports and talks to you every week.">
        <WithCoach steps={STEPS} get={GET} plan={PRO_CARE} />
      </Band>

      <Band
        id="loop"
        tone="ink"
        title="Why it feels harder, and where to push back"
        lede={
          <>
            It isn't willpower. For many women with PCOS, four things keep feeding each other. <Ref s="insulinPcos" /> Slow any one of them and
            the whole loop slows.
          </>
        }
      >
        <Loop />
        <Nudge say="I'd like help with food, strength and sleep together.">Three of these four are our job. You don't have to pull them alone.</Nudge>
      </Band>

      <Band id="plate" tone="tint" title="Same thali, calmer sugar" lede="Four changes to an ordinary lunch. Turn them on and watch the hill behind the plate.">
        <Thali />
      </Band>

      <Band id="day" tone="white" title="A day you'd actually eat" lede="Vegetarian, for about 65 kg. Your dietitian swaps in whatever your kitchen makes.">
        <MealTable
          items={DAY}
          poster={dayStill}
          label="Four meals on a wooden table that turns: besan chilla with hung curd, a rajma thali, roasted chana with chaas, and soya bhurji with dal."
          note={
            <>
              <b className="tx-num">About {Math.round(DAY.reduce((n, m) => n + m.protein, 0))} g of protein in the day.</b> Worked out from India's
              national food tables, <Ref s="ifct" /> except soya and hung curd, which are typical figures.
            </>
          }
        />
      </Band>

      <Band id="train" tone="field" title="Two strength days and a walk" lede="Muscle is where most of your blood sugar goes. These four moves train the biggest ones, with dumbbells or with what's already at home.">
        <Strength />
        <Nudge say="I have PCOS and I'd like a strength plan made for me.">Want these set to your weight, your knees and your week? A coach will write it for you.</Nudge>
        <TrainWeek />
      </Band>

      <Band id="start" tone="tint" title="Your first three steps" lede="Three taps, and you have something to do today. Free, whether you join us or not.">
        {steps}
      </Band>

      <Band id="medicines" tone="white" title="Metformin, GLP-1s, and where a coach fits" lede="The advice has moved in the last two years. Here's where it stands, in plain words.">
        <Medicines />
      </Band>

      <Band id="members" tone="field" title="What coaching feels like">
        <div className="gp-voices">
          <Voice id="rajesh" part="During the onboarding process itself, I was asked for a complete blood work analysis, which revealed the fact that I was deficient in vitamin D3 and B12 levels." />
          <Voice id="kanika" part="Without making drastic changes in my diet and without spending hours and hours in the gym, I was able to lose 7 kg." />
        </div>
      </Band>

      <Band id="myths" tone="white" title="Things you've probably been told">
        <Myths
          items={[
            { said: "Lose the weight first, then the rest will follow", call: "no", truth: "Healthy habits help with PCOS even without weight loss. Better energy, strength and sleep count from week one.", source: "pcosGuide" },
            { said: "Take inositol, it fixes PCOS", call: "partly", truth: "It has few side effects and may help some blood markers, but the guideline found limited benefit for ovulation, hair growth or weight.", source: "pcosGuide" },
            { said: "Get your insulin tested every few months", call: "no", truth: "Insulin blood tests aren't accurate enough to guide treatment, so the guideline advises against them in routine care. A glucose test tells you more.", source: "pcosGuide" },
            { said: "Thin women don't get PCOS", call: "no", truth: "Women of any size can have it. The plan then focuses on strength, sleep and regular meals, with no calorie cut." },
            { said: "Only cardio burns PCOS weight", call: "no", truth: "The guideline asks for muscle-strengthening work on two days a week as well as cardio.", source: "pcosGuide" },
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <Sources evidence={EVIDENCE} checked="28 December 2026" />
      <GoalClosing title="Bring your reports. We'll bring the plan." body="Tell a coach how PCOS shows up for you. This message is ready to send, and you can change any word of it." />
    </GoalPage>
  );
}
