import { lazy, useRef, useState } from "react";
import { Bean, Bone, Coffee, Dumbbell, MessageCircle, Pill, Play, Ruler, Salad, TestTubeDiagonal } from "lucide-react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/thyroid.webp";
import dayStill from "../assets/goals/thyroid-day.webp";
import jarStill from "../assets/goals/thyroid-jar.webp";
import morningStill from "../assets/goals/thyroid-morning.webp";
import morningTall from "../assets/goals/thyroid-morning-tall.webp";
import moveStill from "../assets/goals/thyroid-move.webp";
import signalStill from "../assets/goals/thyroid-signal.webp";
import signalTall from "../assets/goals/thyroid-signal-tall.webp";
import { tapHaptic } from "../lib/haptics.js";
import { ASKS } from "./asks.js";
import { FigureHero, GoalClosing, MealTable, Nudge, Voice, WithCoach } from "./coach.jsx";
import { MoveStage } from "./MoveStage.jsx";
import { withStills } from "./moveStills.js";
import { AskKey, Band, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Slide, Sources, useGlide, useNote } from "./parts.jsx";
import { cite, pick } from "./sources.js";
import { PRO_CARE } from "../data/plans.js";
import { startShape } from "../three/people.js";

const ThroatScene = lazy(() => {
  startShape("woman"); // she loads alongside the scene's code, not after it
  return import("../three/goals/ThroatScene.jsx");
});
const JarScene = lazy(() => import("../three/goals/JarScene.jsx"));
const SignalScene = lazy(() => import("../three/goals/SignalScene.jsx"));
const MorningScene = lazy(() => import("../three/goals/MorningScene.jsx"));
const SOURCES = pick("ataWeight", "thySymptoms", "thyNhs", "thyHair", "ataTests", "tshTest", "t4Test", "ataTablet", "label", "btf", "thyroidIndia", "thyroidMove", "ataPregnancy", "selenium", "protein", "lift", "ifct");
const ASK = { message: ASKS.thyroid };

/* ─── what bothers you ─────────────────────────────────────────────────── */
const SPOTS = [
  { id: "fog", side: "l", at: 12, label: "Foggy head", say: "a foggy head", title: "Foggy mornings, flat mood", why: <>Low hormone slows the brain along with everything else. Trouble concentrating and low mood are both on the list of symptoms. <Ref s="thyNhs" /></>, coach: "reads your report first, then sorts out sleep and meal times before asking anything harder of you." },
  { id: "cold", side: "l", at: 45, label: "Always cold", say: "always feeling cold", title: "Cold when nobody else is", why: <>Thyroid hormone sets how much heat your body makes. When it runs low the fan is off and you still want a shawl. <Ref s="thySymptoms" /></>, coach: "keeps your meals big enough, puts protein in each one and builds muscle with two strength days." },
  { id: "gut", side: "l", at: 78, label: "Slow digestion", say: "slow digestion", title: "Everything takes longer", why: <>A slow thyroid slows the gut as well, so constipation is common. <Ref s="thySymptoms" /></>, coach: "builds up fibre and water over two weeks, not overnight, and adds a ten-minute walk after meals." },
  { id: "hair", side: "r", at: 14, label: "Hair fall", say: "hair fall", title: "More hair in the comb", why: <>When hormone stays low for long, hair can thin all over. It usually grows back once levels settle, but it takes months. <Ref s="thyHair" /></>, coach: "checks your iron and protein too, because low iron is another reason hair falls." },
  { id: "tired", side: "r", at: 46, label: "Tired all day", say: "being tired all day", title: "Tired before the day starts", why: <>Tiredness is one of the early signs. <Ref s="thySymptoms" /> Some days are fine, and some feel like walking through water.</>, coach: "starts with ten-minute sessions and keeps the harder work for your better days." },
  { id: "weight", side: "r", at: 78, label: "Weight won't move", say: "weight that won't move", title: "The scale won't move", why: <>You burn a little less and hold on to salt and water, usually 2 to 5 kg in all. <Ref s="ataWeight" /></>, coach: "looks at your levels first, then opens a small calorie gap on top of a normal report." },
];

const STEPS = [
  { icon: MessageCircle, when: "Day 1", title: "You send your last thyroid report", text: "Your TSH, your dose and when you take it. No recent report? We'll tell you which test to get." },
  { icon: TestTubeDiagonal, when: "Week 1", title: "Levels first", text: "We read it with the rest of your blood report. If your numbers are off, we wait with the calorie cut and start with meals, sleep and walking." },
  { icon: Salad, when: "Week 1", title: "A dietitian plans around your tablet", text: "Chai, breakfast, calcium and soya each get a time that lets the tablet work. Then protein goes into every meal." },
  { icon: Dumbbell, when: "Weeks 2 to 11", title: "Training follows your energy", text: "Two or three strength days, with a ten-minute version for the bad ones. Your coach checks in 1-on-1 every week and makes a small change when you need one." },
  { icon: Ruler, when: "Week 12", title: "We measure and check again", text: "Waist, strength, energy and a fresh report beside the old one. As you lose weight your dose may need another look, so we remind you to ask." },
];
const GET = ["Food and training planned around your thyroid and your tablet", "Analysis of your latest thyroid report. The test itself is done at your lab", "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working", "Not happy with your plan? We change it, up to 2 times", "The Transformica app, which explains your blood reports too"];

/* ─── how much of it is the thyroid? ───────────────────────────────────── */
// The top of the American Thyroid Association's 5 to 10 pounds, in kilos.
const MOST = 4.5;

function Jar() {
  const note = useNote();
  const [kg, setKg] = useState(12);
  const marks = useRef({});
  const tags = useRef({});
  const rest = Math.max(0, kg - MOST);
  const [a, b] = [useGlide(Math.min(kg, MOST), 420), useGlide(rest, 420)];
  for (const id of ["water", "rest"])
    marks.current[id] = (x, y, show) => {
      const el = tags.current[id];
      if (!el) return;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-100%, -50%)`;
      el.style.opacity = show;
    };
  return (
    <div className="gp-jar">
      <SceneBox
        scene={JarScene}
        state={{ kg, most: MOST, marks }}
        poster={jarStill}
        label={`A glass jar on a kitchen scale. Of ${kg} kg gained, the blue salt water at the bottom, up to ${Math.min(kg, MOST)} kg, may be the thyroid. The golden beads on top are the rest.`}
        overlay={
          <div className="gp-jar__tags" aria-hidden="true">
            <span ref={(el) => (tags.current.rest = el)} data-k="rest">
              Usually other causes
            </span>
            <span ref={(el) => (tags.current.water = el)} data-k="water">
              Could be the thyroid
            </span>
          </div>
        }
      />
      <div className="gp-jar__side">
        <Slide
          label="Weight I've put on"
          min={2}
          max={25}
          value={kg}
          onChange={(v) => {
            setKg(v);
            note("gained", `Weight I've put on: about ${v} kg`);
          }}
          show={`${kg} kg`}
        />
        <dl className="gp-split">
          <div data-k="water">
            <dt>Could be the thyroid</dt>
            <dd className="tx-num">
              up to {a.toFixed(1).replace(".0", "")} kg
              <small>mostly salt and water</small>
            </dd>
          </div>
          <div data-k="rest">
            <dt>Usually other causes</dt>
            <dd className="tx-num">
              {rest > 0 ? "about " : ""}
              {b.toFixed(1).replace(".0", "")} kg<small>food, less movement, poor sleep, years passing</small>
            </dd>
          </div>
        </dl>
        <p className="gp-say" aria-live="polite">
          {rest > 0 ? (
            <>
              <b>The gold part is the part a plan can change.</b> The blue part settles when your levels do.
            </>
          ) : (
            <>
              <b>That much could be your thyroid alone.</b> We'd look at your levels before changing what you eat.
            </>
          )}
        </p>
        <AskKey size="lg" extra="How much of it could I realistically lose with you, and how fast?">
          Ask what's realistic for me
        </AskKey>
      </div>
    </div>
  );
}

/* ─── the brain calls, the gland answers ───────────────────────────────── */
const STATES = {
  well: { key: "Healthy", label: "Healthy thyroid", tsh: 2.1, t4: 1.3, tags: { brain: "Brain checks", gland: "Thyroid answers", body: "Body runs steady" }, title: "A quiet conversation", say: "TSH is the brain asking for hormone, and T4 is the thyroid's answer. All day long it asks for a little more or a little less." },
  low: { key: "Slow", label: "Slow thyroid", tsh: 9.8, t4: 0.6, tags: { brain: "Brain calls louder", gland: "Thyroid can't keep up", body: "Body slows down" }, title: "The brain starts shouting", say: "The gland makes too little, so the brain calls louder. That's why TSH goes up on your report when your thyroid slows down, and T4 goes the other way." },
  dose: { key: "On the right dose", label: "On the right dose", tsh: 2.4, t4: 1.4, tags: { brain: "Brain stops calling", gland: "The tablet fills the gap", body: "Back in rhythm" }, title: "The tablet answers for it", say: "Your tablet is T4, the same hormone your gland can't make enough of. The brain hears enough, TSH comes back down, and fat loss works as it does for anyone else." },
};
const TESTS = [
  { id: "tsh", name: "TSH", who: "the brain's call", unit: "µU/mL", low: 0.4, high: 4.8, max: 12 },
  { id: "t4", name: "Free T4", who: "the thyroid's answer", unit: "ng/dL", low: 0.8, high: 1.9, max: 2.4 },
];

/** One line of a blood report: the number, whether it's in range, and where it sits. */
function Test({ t, v }) {
  const now = useGlide(v, 900);
  const how = v > t.high ? "High" : v < t.low ? "Low" : "In range";
  const pc = (n) => `${(n / t.max) * 100}%`;
  return (
    <div className="gp-test" data-how={how === "In range" ? "ok" : "off"}>
      <p>
        <b>{t.name}</b> <span>{t.who}</span>
      </p>
      <p className="gp-test__v tx-num">
        {now.toFixed(1)} <small>{t.unit}</small>
        <em>{how}</em>
      </p>
      <div className="gp-test__bar" aria-hidden="true">
        <i style={{ left: pc(t.low), width: pc(t.high - t.low) }} />
        <b style={{ left: pc(now) }} />
      </div>
      <p className="gp-test__r tx-num">
        Normal: {t.low} to {t.high}
      </p>
    </div>
  );
}

function Signal() {
  const [mode, setMode] = useState("low");
  const marks = useRef({});
  const tags = useRef({});
  const st = STATES[mode];
  for (const id of ["brain", "gland", "body", "ask"])
    marks.current[id] = (x, y, show = 1) => {
      const el = tags.current[id];
      if (!el) return;
      const half = el.offsetWidth / 2 + 8; // kept inside the box on small phones
      const at = Math.min(Math.max(x, half), el.parentNode.clientWidth - half);
      el.style.transform = `translate(${at.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      el.style.opacity = show;
    };
  return (
    <div className="gp-signal">
      <Pick label="Your thyroid" options={Object.entries(STATES).map(([id, x]) => ({ id, label: x.key }))} value={mode} onChange={setMode} />
      <SceneBox
        scene={SignalScene}
        state={{ mode, marks }}
        poster={[signalStill, signalTall]}
        label={`A working model of the thyroid: the brain sends TSH down a glass pipe to the gland, and the gland sends T4 on to the body. Now: ${st.tags.brain.toLowerCase()}, ${st.tags.gland.toLowerCase()}, ${st.tags.body.toLowerCase()}.`}
        overlay={
          <div className="gp-tags gp-tags--signal" data-mode={mode} aria-hidden="true">
            {["brain", "gland", "body"].map((id) => (
              <span key={id} ref={(el) => (tags.current[id] = el)}>
                {st.tags[id]}
              </span>
            ))}
            <span ref={(el) => (tags.current.ask = el)} data-k="ask">
              Is there enough?
            </span>
          </div>
        }
      />
      <div className="gp-signal__under">
        <div aria-live="polite">
          <div key={mode} className="gp-signal__say">
            <h3 className="tx-h3">{st.title}</h3>
            <p>
              {st.say} {mode === "low" && <Ref s="ataTests" />}
              {mode === "dose" && <Ref s="ataWeight" />}
            </p>
          </div>
          <AskKey size="lg" extra="I have a thyroid report. Can a coach read it with me?">
            Have my report read
          </AskKey>
        </div>
        <div className="gp-report">
          <p className="gp-report__top">
            Example report <span>{st.label}</span>
          </p>
          {TESTS.map((t) => (
            <Test key={t.id} t={t} v={st[t.id]} />
          ))}
          <p className="gp-report__foot">
            Every lab prints its own range, and they differ a little. <Ref s="tshTest" /> <Ref s="t4Test" />
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── the tablet's morning ─────────────────────────────────────────────── */
const clock = (h) => {
  const m = Math.round(h * 60);
  const [hh, mm] = [Math.floor(m / 60), m % 60];
  return `${((hh + 11) % 12) + 1}${mm ? `.${String(mm).padStart(2, "0")}` : ""} ${hh >= 12 ? "pm" : "am"}`;
};
const PLACES = [
  { id: "pill", icon: Pill, wait: 0, name: "Tablet, with plain water", tip: "Empty stomach, same time every day." },
  { id: "chai", icon: Coffee, wait: 1, name: "Chai and breakfast", tip: "Half an hour is the least. An hour is safer." },
  { id: "mineral", icon: Bone, wait: 4, name: "Calcium, iron, antacids", tip: "They hold on to the tablet in your stomach, so they wait the longest." },
  { id: "soya", icon: Bean, wait: 4, name: "Soya chunks, tofu, soy milk", tip: "Good protein. Better at lunch or dinner." },
];

function Morning() {
  const note = useNote();
  const [at, setAt] = useState(6.5);
  const [look, setLook] = useState(null);
  const marks = useRef({});
  const tags = useRef({});
  for (const p of PLACES)
    marks.current[p.id] = (x, y, open) => {
      const el = tags.current[p.id];
      if (!el) return;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      el.dataset.open = open;
    };
  marks.current.clock = (h) => {
    if (tags.current.clock) tags.current.clock.textContent = clock(h);
  };
  return (
    <div className="gp-morn">
      <Slide
        label="I take my tablet at"
        min={5}
        max={9}
        step={0.25}
        value={at}
        onChange={(v) => {
          setAt(v);
          note("tablet", `I take my thyroid tablet at ${clock(v)}`);
        }}
        show={clock(at)}
      />
      <SceneBox
        scene={MorningScene}
        state={{ at, look, marks }}
        poster={[morningStill, morningTall]}
        label="A kitchen counter as the sun comes up. The tablet goes first with water. Chai and breakfast wait an hour under a glass cover, and calcium, iron and soya wait four."
        overlay={
          <>
            <div className="gp-morn__tags" aria-hidden="true">
              {PLACES.map((p) => (
                <span key={p.id} ref={(el) => (tags.current[p.id] = el)} className="tx-num">
                  {clock(at + p.wait)}
                </span>
              ))}
            </div>
            <p className="gp-morn__clock tx-num" aria-hidden="true" ref={(el) => (tags.current.clock = el)}>
              {clock(at)}
            </p>
            {look && (
              <button type="button" className="gp-morn__play" onClick={() => setLook(null)}>
                <Play size={16} fill="currentColor" aria-hidden="true" />
                Play the whole morning
              </button>
            )}
          </>
        }
      />
      <ul className="gp-morn__list">
        {PLACES.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              aria-pressed={look === p.id}
              onClick={() => {
                tapHaptic(8);
                setLook(look === p.id ? null : p.id);
              }}
            >
              <span className="gp-morn__icon" aria-hidden="true">
                <p.icon size={22} strokeWidth={1.9} />
              </span>
              <b className="tx-num">
                {p.wait ? "from " : ""}
                {clock(at + p.wait)}
              </b>
              <span className="gp-morn__name">{p.name}</span>
              <span>{p.tip}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="gp-small">
        The empty stomach, the half hour to an hour before breakfast and the four hours from calcium, iron and antacids come from the
        tablet's own leaflet. <Ref s="label" /> The British Thyroid Foundation gives the same four hours for soya. <Ref s="btf" /> Bedtime
        also works for some people. <Ref s="ataTablet" /> If you've been given a different time, we plan around that one.
      </p>
      <Nudge say="Can you plan my meals and supplements around my thyroid tablet?" cta="Plan around my tablet">
        Iron at eight, office at nine, soya in the tiffin? Tell us your real morning and we'll make it fit.
      </Nudge>
    </div>
  );
}

/* ─── training by energy ───────────────────────────────────────────────── */
const VIOLET = { glow: "#7C6BF2", work: "#FF7F45", top: "#C9C2FF", bottom: "#2A2558", floor: "#EDEAFD", edge: "#C9C3F2", seat: "#8E7CF6", wall: "#EFECFF", rim: "#8E7BFF" };
const ENERGY = {
  low: {
    label: "Drained",
    title: "The ten-minute day",
    why: "It counts. Something small on a bad day keeps the habit alive.",
    pace: 0.72,
    moves: [
      { move: "walk", name: "Slow walk", dose: "10 minutes after one meal", why: "Around the house is fine." },
      { move: "sitstand", name: "Sit to stand", dose: "1 set of 8", why: "A squat with a chair behind you, so there's nothing to fear." },
      { move: "wall", name: "Wall slide", dose: "1 set of 8", why: "Gentle on stiff shoulders. Then lights out half an hour early." },
    ],
  },
  ok: {
    label: "Getting by",
    title: "The half-hour day",
    why: "Same moves, lighter weights. Drop the weight before you drop the session.",
    pace: 0.9,
    moves: [
      { move: "walk", name: "Easy walk", dose: "15 minutes", why: "A pace where you can still talk on the phone." },
      { move: "sitstand", name: "Sit to stand", dose: "2 sets of 10", why: "Hold a bag against your chest when it gets easy." },
      { move: "row", name: "Bent-over row", dose: "2 sets of 10, light", why: "Upper back strength, for the hours at a desk or a stove." },
      { move: "bridge", name: "Glute bridge", dose: "2 sets of 12", why: "Wakes up the hips after a day of sitting." },
    ],
  },
  good: {
    label: "Good today",
    title: "The full session",
    why: "Good days are when you move forward, so use them. About 45 minutes with the warm-up.",
    pace: 1,
    moves: [
      { move: "squat", name: "Goblet squat", dose: "3 sets of 10", why: "The biggest muscles you have, trained first." },
      { move: "row", name: "Bent-over row", dose: "3 sets of 10", why: "A little heavier than last time." },
      { move: "press", name: "Overhead press", dose: "3 sets of 8", why: "Shoulders and core. Sit down if your lower back arches." },
      { move: "bridge", name: "Glute bridge", dose: "3 sets of 12", why: "Pause for two seconds at the top." },
    ],
  },
};
for (const d of Object.values(ENERGY)) d.shown = withStills("thyroid", d.moves);

function EnergyDay() {
  const note = useNote();
  const [e, setE] = useState("low");
  const d = ENERGY[e];
  return (
    <>
      <Pick
        label="Your energy today"
        className="gp-places"
        options={Object.entries(ENERGY).map(([id, x]) => ({ id, label: x.label }))}
        value={e}
        onChange={(v) => {
          setE(v);
          note("energy", `My energy these days: ${ENERGY[v].label.toLowerCase()}`);
        }}
      />
      <MoveStage items={d.shown} pace={d.pace} colors={VIOLET} poster={moveStill} label={`A 3D figure showing today's exercises: ${d.moves.map((m) => m.name.toLowerCase()).join(", ")}. The muscles that work light up.`}>
        <div className="gp-stage__head" aria-live="polite">
          <h3 className="tx-h3">{d.title}</h3>
          <p>{d.why}</p>
        </div>
      </MoveStage>
    </>
  );
}

/* ─── a day of meals ───────────────────────────────────────────────────── */
const g = (mix) => nutrition(mix).protein;
const MEALS = [
  { dish: "chilla-curd", when: "Breakfast, 7.30 am", title: "Moong chilla with paneer, and curd", tip: "An hour after your tablet.", protein: g([["moong-dal", 60], ["paneer", 30], ["curd", 100]]) },
  { dish: "palak-thali", when: "Lunch", title: "2 rotis, palak, dal and 75 g paneer", tip: "Plenty of fibre, which helps when digestion is slow.", protein: g([["atta", 60], ["toor-dal", 30], ["spinach", 60], ["paneer", 75]]) },
  { dish: "eggs-chana", when: "Evening", title: "2 boiled eggs, or roasted chana", tip: "Something with protein before the evening slump.", protein: g([["egg", 100]]) },
  { dish: "khichdi", when: "Dinner", title: "Moong khichdi, curd and sabzi", tip: "More dal than rice. Warm, light and easy to digest.", protein: g([["rice", 40], ["moong-dal", 45], ["curd", 150]]) },
];

const FAQS = [
  { q: "Can I lose weight with hypothyroidism?", a: "Yes. The American Thyroid Association says that once your thyroid levels are back to normal, your ability to lose or gain weight is the same as anyone else's. So we start with your report, and then plan food and training on top of it.", from: cite(["ataWeight", "American Thyroid Association"]) },
  { q: "How much weight gain is because of thyroid?", a: "Usually 2 to 5 kg (5 to 10 pounds), and most of that is salt and water. If you've gained more than that, there's usually another cause as well, such as food, sleep or moving less.", from: cite(["ataWeight", "American Thyroid Association"]) },
  { q: "How is this different from a thyroid diet chart?", a: "A chart is written once, for everyone. Your coach reads your report, plans your meals around the time you take your tablet and talks to you every week. If something isn't working, your coach changes it." },
  { q: "I'm tired and gaining weight, but I've never been tested. What now?", a: "Get a TSH test at any lab. It's the first test for a slow thyroid, and free T4 is usually added. Send us the report and we'll explain what it says. If your TSH is high, see a doctor about treatment. We plan your food and training to go with it.", from: cite(["ataTests", "American Thyroid Association"]) },
  { q: "When should I take my thyroid tablet?", a: "On an empty stomach with water, half an hour to an hour before breakfast, at the same time every day. Take calcium, iron and antacids at least four hours apart from it, because they stop the tablet from being absorbed. If your doctor gave you another time, keep to that and we'll plan your meals around it.", from: cite(["label", "Levothyroxine label"], ["ataTablet", "American Thyroid Association"]) },
  { q: "I'm pregnant, or trying to be. Can I join?", a: "Yes. If you're pregnant, we plan food and gentle exercise for a healthy pregnancy, not weight loss. Most women who take a thyroid tablet need a higher dose while they're pregnant. So get your TSH tested as soon as you know, and then about every four weeks for the first half of the pregnancy. Your doctor sets the dose. If you're still trying, you can lose weight with us now, and we stop the calorie cut as soon as your test is positive.", from: cite(["ataPregnancy", "American Thyroid Association"]) },
  { q: "Can exercise cure my thyroid?", a: "No. In ten studies of people with a slow thyroid, exercise hardly changed thyroid levels. It did improve their fitness, mood and quality of life. So the tablet looks after the hormone, and training looks after your muscle and energy.", from: cite(["thyroidMove", "Review of 10 studies, 2023"]) },
  { q: "I have hyperthyroidism. Can you still help?", a: "Yes, with a different plan. An overactive thyroid makes you burn more, so many people lose weight, and it comes back once treatment works. We plan your food for both stages, and keep exercise light until your levels are normal. Send us your report to start.", from: cite(["ataWeight", "American Thyroid Association"]) },
  { q: "Which signs shouldn't wait?", a: "A racing heart with shaking hands, a new lump in your neck or trouble swallowing should be checked this week. If you feel very sleepy, confused or unusually cold, go to a hospital the same day." },
];

const EVIDENCE = [
  { sure: 3, source: "ataWeight", claim: "Treated thyroid, normal fat loss", detail: "The American Thyroid Association says that with levels back to normal, you can gain or lose weight like people without a thyroid problem.", so: "we ask for your latest report first and plan around it." },
  { sure: 2, source: "thyroidMove", claim: "Exercise is safe and worth it", detail: "Ten studies found better physical and mental health with cardio and strength training. Thyroid levels themselves hardly changed.", so: "training is there for energy, muscle and mood. The tablet looks after the hormone." },
  { sure: 3, source: "lift", claim: "Strength keeps the loss to fat", detail: "Dieters who lifted lost the same weight as those who didn't, but kept more muscle and lost more fat.", so: "two strength days stay in, even in busy weeks." },
  { sure: 2, source: "selenium", claim: "Selenium isn't a fat-loss supplement", detail: "A review of 35 studies found it can lower thyroid antibodies. Weight loss isn't what it was shown to do.", so: "we suggest it only when your report gives a reason." },
];

export default function Thyroid() {
  return (
    <GoalPage theme="thyroid" sources={SOURCES} ask={ASK}>
      <FigureHero
        title="Thyroid weight gain doesn't get the last word."
        lede={
          <>
            It adds a few kilos, drains your energy and makes everything feel like more effort. Once your levels are steady, your body can lose
            fat as well as anyone's. <Ref s="ataWeight" /> We plan the food, the training and the timing around your tablet.
          </>
        }
        facts={["We read your report before we plan", "Certified dietitians behind your coach", "7-day money-back guarantee"]}
        scene={ThroatScene}
        poster={poster}
        label="A woman in blue glass with the thyroid gland lit at her throat, and butterfly wings of light opening behind her. With every beat, hormone travels out to the brain, heart, gut and hair."
        spots={SPOTS}
        prompt="Tap what bothers you most. Follow the hormone there, and see what a coach does about it."
      />

      <Band
        id="share"
        tone="tint"
        title="How much of it is really your thyroid?"
        lede={
          <>
            Less than most people are told. For most patients it's about 2 to 5 kg, and most of that is salt and water. <Ref s="ataWeight" /> Set
            your number and watch the jar fill.
          </>
        }
      >
        <Jar />
      </Band>

      <Band id="help" tone="white" title="How we help you, week by week" lede="The order matters more here than on any other plan. Your levels come first, then food and training.">
        <WithCoach steps={STEPS} get={GET} plan={PRO_CARE} />
      </Band>

      <Band id="signal" tone="ink" title="Why TSH goes up when your thyroid slows down" lede="Your brain and your thyroid talk all day. Change the state, and see what it does to the model and to your blood report.">
        <Signal />
        <Nudge say="I haven't had a thyroid test recently. Which one should I get?" cta="Ask which test to get">
          <>
            About 1 in 10 adults in eight Indian cities had a slow thyroid, and nearly a third of them hadn't known. <Ref s="thyroidIndia" />
          </>
        </Nudge>
      </Band>

      <Band id="tablet" tone="tint" title="Plan the morning around your tablet" lede="A tablet taken with chai may not be fully absorbed. Set your time and see when everything else can come off its cover.">
        <Morning />
      </Band>

      <Band id="energy" tone="white" title="Train by today's energy" lede="Tiredness comes and goes with a slow thyroid. Pick how you feel, and the session changes to match.">
        <EnergyDay />
      </Band>

      <Band id="day" tone="tint" title="A day that works with your tablet" lede="An example for about 65 kg, with a tablet at 6.30 am. Iodised salt, normal cabbage, no special flour.">
        <MealTable
          items={MEALS}
          poster={dayStill}
          label="Four meals on a wooden table that turns: moong chilla with curd, a palak and dal thali with paneer, boiled eggs with roasted chana, and khichdi."
          note={
            <>
              <b className="tx-num">About {Math.round(MEALS.reduce((n, m) => n + m.protein, 0))} g of protein in the day,</b> worked out from
              India's national food tables. <Ref s="ifct" /> Enough of it protects your muscle while the fat goes. <Ref s="protein" />
            </>
          }
        />
      </Band>

      <Band id="members" tone="white" title="We start with your blood report" lede="Rajesh's showed low vitamin D3 and B12, not thyroid. The way we begin is the same.">
        <div className="gp-voices">
          <Voice id="rajesh" part="During the onboarding process itself, I was asked for a complete blood work analysis, which revealed the fact that I was deficient in vitamin D3 and B12 levels." />
          <Voice id="rajesh" part="I was able to consistently track all my blood markers after uploading my test reports in Transformica." />
        </div>
      </Band>

      <Band id="myths" tone="tint" title="Food rules you can stop following">
        <Myths
          items={[
            { said: "No cabbage or cauliflower with thyroid", call: "no", truth: "You'd have to eat an unusually large amount before it became a concern. Normal home cooking is fine.", source: "btf" },
            { said: "Soya is banned", call: "partly", truth: "Soya gets in the way of the tablet, so keep it at least four hours apart. If that's hard to manage, choose paneer, dal, eggs or curd instead.", source: "btf" },
            { said: "A higher dose will help me slim down", call: "no", truth: "Extra hormone can cost you muscle and bone and disturb your heart rhythm, and the weight usually comes back when it stops.", source: "ataWeight" },
            { said: "My report is normal, so I can stop the tablet", call: "no", truth: "It's normal because of the tablet. Stop it, and the numbers usually drift back to where they were.", source: "ataTablet" },
            { said: "Hair and skin supplements don't affect my report", call: "no", truth: "Biotin, found in many of them, can throw off thyroid tests. Stop it 2 to 3 days before the blood test.", source: "ataTablet" },
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <Sources evidence={EVIDENCE} />
      <GoalClosing
        title="Send your last report. Start from there."
        body="A coach reads your levels, plans meals around your tablet and trains you at the pace your energy allows."
        next={["You send the message, with your report if you have one.", "A coach asks about your tablet, food and energy.", "You hear what they'd change first, then decide."]}
      />
    </GoalPage>
  );
}
