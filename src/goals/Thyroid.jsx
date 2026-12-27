import { lazy, useState } from "react";
import { Bone, Coffee, Droplets, Dumbbell, MessageCircle, Pill, Ruler, Salad, TestTubeDiagonal, UtensilsCrossed } from "lucide-react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/thyroid.webp";
import dayStill from "../assets/goals/thyroid-day.webp";
import { useMedia } from "../lib/useMedia.js";
import { ASKS } from "./asks.js";
import { GoalClosing, MealTable, Nudge, WithCoach } from "./coach.jsx";
import { MoveCards } from "./Moves.jsx";
import { Band, GoalHero, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Slide, Sources, useGlide, useNote } from "./parts.jsx";
import { pick } from "./sources.js";

const Scene = lazy(() => import("../three/goals/ThyroidScene.jsx"));
const SOURCES = pick("ataWeight", "ataTablet", "label", "btf", "thyroidIndia", "thyroidMove", "selenium", "protein", "lift", "ifct");
const ASK = { message: ASKS.thyroid };

/* ─── how much of it is the thyroid? ───────────────────────────────────── */
// The American Thyroid Association's 5 to 10 pounds, in kilos.
const LOW = 2.3;
const HIGH = 4.5;

function Share() {
  const note = useNote();
  const [kg, setKg] = useState(12);
  const v = useGlide(kg, 300);
  const wide = useMedia("(min-width: 700px)");
  const W = wide ? 600 : 360;
  const px = (n) => (n / 25) * (W - 40);
  const top = Math.min(v, HIGH);
  const rest = Math.max(0, kg - HIGH);
  return (
    <div className="gp-share">
      <Slide
        label="Weight you've put on"
        min={2}
        max={25}
        value={kg}
        onChange={(v) => {
          setKg(v);
          note("gained", `Weight I've put on: about ${v} kg`);
        }}
        show={`${kg} kg`}
      />
      <svg viewBox={`0 0 ${W} 190`} role="img" aria-label={`Of ${kg} kg gained, up to about ${Math.min(kg, HIGH)} kg may be linked to the thyroid.`}>
        <rect x="20" y="58" width={W - 40} height="64" rx="18" className="gp-share__rail" />
        <rect x="20" y="58" width={px(v)} height="64" rx="18" className="gp-share__all" />
        <rect x="20" y="58" width={px(top)} height="64" rx="18" className="gp-share__thy" />
        {kg > LOW && <path d={`M${20 + px(LOW)} 62V118`} className="gp-share__mark" />}
        {[5, 10, 15, 20, 25].map((n) => (
          <text key={n} x={20 + px(n) - (n === 25 ? 8 : 0)} y="146" textAnchor="middle" className="gp-share__tick">
            {n}
          </text>
        ))}
        <path d={`M20 44V36H${20 + px(top)}V44`} className="gp-share__br" />
        <text x="20" y="24" className="gp-share__lab">
          May be thyroid: up to about {Math.min(kg, HIGH)} kg
        </text>
        <text x="20" y="180" className="gp-share__tick">
          kilograms
        </text>
      </svg>
      <p className="gp-say" aria-live="polite">
        {rest > 0 ? (
          <>
            <b className="tx-num">About {Math.round(rest)} kg of that usually has other causes:</b> food, less movement, poor sleep, years
            passing. That's the part a plan can change.
          </>
        ) : (
          <>
            <b>That much could be your thyroid alone.</b> We'd look at your levels before changing what you eat.
          </>
        )}
      </p>
    </div>
  );
}

/* ─── the thermostat ───────────────────────────────────────────────────── */
const WIDE = { box: "0 0 640 300", at: [92, 320, 548], y: 86, half: 58, gauge: 40, back: 232, cap: 262, pill: 216, dose: "M320 204V176Q320 150 400 120L490 92" };
const TALL = { box: "0 0 360 330", at: [47, 180, 313], y: 152, half: 43, gauge: 52, back: 288, cap: 318, pill: 246, dose: "M206 246Q262 246 290 202" };
const STATES = {
  well: { label: "Healthy", tsh: 0.45, t4: 0.62, dur: 5, say: "The brain checks the hormone level and asks for a little more or less, all day long." },
  low: { label: "Underactive", tsh: 0.95, t4: 0.2, dur: 13, say: "The gland can't keep up, so the brain shouts louder. That's why TSH goes up on your report while T4 goes down." },
  dose: { label: "On the right dose", tsh: 0.45, t4: 0.62, dur: 5, say: "The tablet supplies the T4 your gland can't make. The brain hears enough and stops shouting." },
};

function Gauge({ x, y, label, v }) {
  const g = useGlide(v);
  const r = 34;
  const len = Math.PI * r;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-r} 0A${r} ${r} 0 0 1 ${r} 0`} className="gp-gauge" />
      <path d={`M${-r} 0A${r} ${r} 0 0 1 ${r} 0`} className="gp-gauge gp-gauge--ok" strokeDasharray={`${len * 0.34} ${len}`} strokeDashoffset={-len * 0.34} />
      <path d={`M0 0L${(-Math.cos(g * Math.PI) * 26).toFixed(1)} ${(-Math.sin(g * Math.PI) * 26).toFixed(1)}`} className="gp-gauge__hand" />
      <circle r="5" className="gp-gauge__pin" />
      <text y="24" textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

function Thermostat() {
  const [s, setS] = useState("low");
  const st = STATES[s];
  const L = useMedia("(min-width: 700px)") ? WIDE : TALL;
  const [brain, gland, body] = L.at;
  const out = `M${brain + L.half} ${L.y}H${gland - L.half}`;
  const on = `M${gland + L.half} ${L.y}H${body - L.half}`;
  const flow = (path, cls, n, dur) =>
    Array.from({ length: n }, (_, i) => (
      <circle key={`${s}${i}${L.y}`} r="5" className={cls}>
        <animateMotion dur={`${dur}s`} begin={`${(-i * dur) / n}s`} repeatCount="indefinite" path={path} />
      </circle>
    ));
  return (
    <div className="gp-thermo">
      <Pick label="Thyroid state" options={Object.entries(STATES).map(([id, x]) => ({ id, label: x.label }))} value={s} onChange={setS} />
      <svg viewBox={L.box} role="img" aria-label="The brain sends TSH to the thyroid, the thyroid sends T4 to the body, and the body's level reports back to the brain">
        <path d={out} className="gp-wire" />
        <path d={on} className="gp-wire" />
        <path d={`M${body} ${L.y + 48}V${L.back}H${brain}V${L.y + 48}`} className="gp-wire gp-wire--back" />
        {flow(out, "gp-dot gp-dot--tsh", s === "low" ? 7 : 3, s === "low" ? 2 : 4)}
        {flow(on, "gp-dot gp-dot--t4", s === "low" ? 1 : 4, st.dur)}
        {s === "dose" && flow(L.dose, "gp-dot gp-dot--pill", 3, 4)}
        {[
          { x: brain, t: "Brain", d: "M-14 6c-12 -2 -14 -18 -2 -21 1 -11 16 -13 21 -5 9 -5 20 3 17 13 8 5 5 18 -5 18 -3 7 -15 7 -18 0 -4 4 -11 2 -13 -5Z" },
          { x: gland, t: "Thyroid", d: "M0 -4C4 -20 22 -26 27 -14 31 -3 22 12 10 12 4 12 2 6 0 4 -2 6 -4 12 -10 12 -22 12 -31 -3 -27 -14 -22 -26 -4 -20 0 -4Z" },
          { x: body, t: "Body", d: "M0 -26a7 7 0 1 1 .1 0M-13 14V-3q0 -7 7 -7H6q7 0 7 7V14M-6 26V6M6 26V6" },
        ].map((n) => (
          <g key={n.t} transform={`translate(${n.x} ${L.y})`} className="gp-thermo__node" data-weak={n.t === "Thyroid" && s !== "well"}>
            <rect x={-L.half} y="-48" width={L.half * 2} height="96" rx="24" />
            <path d={n.d} transform={n.t === "Body" ? "translate(0 -8) scale(.86)" : "translate(0 -6)"} />
            <text y="36" textAnchor="middle">
              {n.t}
            </text>
          </g>
        ))}
        {s === "dose" && (
          <g transform={`translate(${gland} ${L.pill})`} className="gp-thermo__pill">
            <rect x="-26" y="-12" width="52" height="24" rx="12" />
            <path d="M0 -12V12" />
          </g>
        )}
        <Gauge x={(brain + gland) / 2} y={L.gauge} label="TSH" v={st.tsh} />
        <Gauge x={(gland + body) / 2} y={L.gauge} label="T4" v={st.t4} />
        <text x={gland} y={L.cap} textAnchor="middle" className="gp-thermo__cap">
          "Is there enough?"
        </text>
      </svg>
      <p className="gp-say" aria-live="polite">
        {st.say}
      </p>
    </div>
  );
}

/* ─── the tablet's morning ─────────────────────────────────────────────── */
const clock = (h) => {
  const m = Math.round((h % 1) * 60);
  return `${((Math.floor(h) + 11) % 12) + 1}${m ? `.${String(m).padStart(2, "0")}` : ""} ${h >= 12 ? "pm" : "am"}`;
};

function Morning() {
  const [at, setAt] = useState(6.5);
  const from = 5;
  const to = 14;
  const x = (h) => `${((h - from) / (to - from)) * 100}%`;
  const rows = [
    { icon: Pill, label: "Thyroid tablet, with water", a: at, w: 0.25, kind: "pill", say: clock(at) },
    { icon: Droplets, label: "Plain water only", a: at + 0.25, w: 0.75, kind: "wait", say: "wait" },
    { icon: Coffee, label: "Chai, coffee and breakfast", a: at + 1, w: to - at - 1, kind: "ok", say: `from ${clock(at + 1)}` },
    { icon: Bone, label: "Calcium, iron, antacids", a: at + 4, w: to - at - 4, kind: "ok", say: `from ${clock(at + 4)}` },
    { icon: UtensilsCrossed, label: "Soya chunks, tofu, soy milk", a: at + 4, w: to - at - 4, kind: "ok", say: `from ${clock(at + 4)}` },
  ];
  return (
    <div className="gp-morning">
      <Slide label="I take my tablet at" min={5} max={9} step={0.25} value={at} onChange={setAt} show={clock(at)} />
      <ul>
        {rows.map((r) => (
          <li key={r.label}>
            <span className="gp-morning__l">
              <r.icon size={20} strokeWidth={1.8} aria-hidden="true" />
              {r.label}
            </span>
            <span className="gp-morning__t">
              <span data-kind={r.kind} style={{ left: x(r.a), width: `${(r.w / (to - from)) * 100}%` }} />
            </span>
            <b className="tx-num">{r.say}</b>
          </li>
        ))}
      </ul>
      <p className="gp-small">
        Tablets are absorbed best on an empty stomach, half an hour to an hour before breakfast, and at least four hours from calcium, iron
        and antacids. <Ref s="label" /> The British Thyroid Foundation gives the same four hours for soya. <Ref s="btf" /> Bedtime also
        works for some people. <Ref s="ataTablet" /> Follow your own doctor's timing if it differs.
      </p>
    </div>
  );
}

/* ─── training by energy ───────────────────────────────────────────────── */
const ENERGY = {
  low: { label: "Running on empty", title: "Ten-minute day", do: ["A slow walk after one meal", "One round of sit-to-stand and wall slides", "Lights out half an hour earlier"], why: "It counts. Doing something small on a bad day keeps the habit alive." },
  ok: { label: "Getting by", title: "Half-hour day", do: ["20 minutes of easy walking", "Two rounds of today's strength moves", "Lighter weights, same moves"], why: "Drop the weight before you drop the session." },
  good: { label: "Good today", title: "Full session", do: ["Warm up for 5 minutes", "Three rounds of strength, a little heavier than last time", "Finish with 10 brisk minutes"], why: "Good days are when you move forward, so use them." },
};

function EnergyDay() {
  const note = useNote();
  const [e, setE] = useState("low");
  const d = ENERGY[e];
  return (
    <div className="gp-energy" data-e={e}>
      <Pick
        label="Your energy today"
        options={Object.entries(ENERGY).map(([id, x]) => ({ id, label: x.label }))}
        value={e}
        onChange={(v) => {
          setE(v);
          note("energy", `My energy these days: ${ENERGY[v].label.toLowerCase()}`);
        }}
      />
      <div className="gp-energy__card" key={e} aria-live="polite">
        <svg viewBox="0 0 64 120" aria-hidden="true">
          <rect x="22" y="4" width="20" height="10" rx="4" />
          <rect x="6" y="14" width="52" height="102" rx="14" className="gp-energy__case" />
          <rect x="13" y={{ low: 86, ok: 54, good: 22 }[e]} width="38" height={{ low: 22, ok: 54, good: 86 }[e]} rx="8" className="gp-energy__fill" />
        </svg>
        <div>
          <h3 className="tx-h3">{d.title}</h3>
          <ul>
            {d.do.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p>{d.why}</p>
        </div>
      </div>
    </div>
  );
}

const g = (mix) => nutrition(mix).protein;
const MEALS = [
  { dish: "chilla-curd", when: "Breakfast", title: "Moong chilla with paneer, and curd", tip: "An hour after your tablet.", protein: g([["moong-dal", 60], ["paneer", 30], ["curd", 100]]) },
  { dish: "palak-thali", when: "Lunch", title: "2 rotis, palak, dal and 75 g paneer", tip: "Plenty of fibre, which helps when digestion is slow.", protein: g([["atta", 60], ["toor-dal", 30], ["spinach", 60], ["paneer", 75]]) },
  { dish: "eggs-chana", when: "Evening", title: "2 boiled eggs, or roasted chana", tip: "Something with protein before the evening slump.", protein: g([["egg", 100]]) },
  { dish: "khichdi", when: "Dinner", title: "Moong khichdi, curd and sabzi", tip: "More dal than rice. Warm, light and easy to digest.", protein: g([["rice", 40], ["moong-dal", 45], ["curd", 150]]) },
];

const STEPS = [
  { icon: MessageCircle, when: "Day 1", title: "You send your last thyroid report", text: "Your TSH, your dose and when you take it. No recent report? We'll tell you which test to get." },
  { icon: TestTubeDiagonal, when: "Week 1", title: "Levels first", text: "We read it with the rest of your blood work. If the numbers are off, we consult a doctor from our panel before cutting any calories." },
  { icon: Salad, when: "Week 1", title: "A dietitian plans around your tablet", text: "Chai, breakfast, calcium and soya each get a time that keeps the tablet working. Then protein goes into every meal." },
  { icon: Dumbbell, when: "Weeks 2 to 11", title: "Training follows your energy", text: "Two or three strength days with a ten-minute version for bad ones. Your coach checks in 1-on-1 every week and adjusts." },
  { icon: Ruler, when: "Week 12", title: "We measure and check again", text: "Waist, strength, energy and a fresh report. As you lose weight your dose may need another look, so we remind you to ask." },
];
const GET = ["Complete blood work analysis", "Diet and workout plan written for you", "Weekly 1-on-1 check-in with your coach", "Doctors consulted when your case needs one", "The Transformica app, to log meals by voice"];

const FAQS = [
  { q: "Can I lose weight with hypothyroidism?", a: "Yes. The American Thyroid Association says that once your thyroid levels are back to normal, your ability to lose or gain weight is the same as anyone else's. So we start with your report, and then build food and training on top of it." },
  { q: "How much weight gain is because of thyroid?", a: "For most people about 5 to 10 pounds, which is roughly 2 to 5 kg, and most of that is salt and water. More than that usually has other causes as well." },
  { q: "I'm tired and gaining weight, but I've never been tested. What now?", a: "Message us before you change your food. We'll tell you which blood test to ask for, help you read the result, and consult a doctor if it shows a problem." },
  { q: "When should I take my thyroid tablet?", a: "Usually on an empty stomach with water, half an hour to an hour before breakfast, at the same time every day. Keep calcium, iron and antacids at least four hours away. If your doctor has given you a different time, follow that and we'll plan around it." },
  { q: "I'm pregnant, or trying to be. Can I join?", a: "Tell us on day one. Thyroid needs change quickly in pregnancy, so we work alongside your gynaecologist and there's no calorie cut." },
  { q: "Can exercise cure my thyroid?", a: "No. Studies show exercise doesn't change thyroid levels much. It does improve fitness, mood and quality of life, and it protects your muscle while you lose fat." },
  { q: "I have hyperthyroidism. Can you still help?", a: "Yes, with a different plan. This page is about a slow thyroid. With an overactive one, treatment comes first, and hard training waits until your levels have settled. Send us your report and we'll take it from there." },
  { q: "Which signs shouldn't wait?", a: "A racing heart with shaking hands, a new lump in your neck or trouble swallowing should be checked this week. If you feel very sleepy, confused or unusually cold, go to a hospital the same day." },
];

const EVIDENCE = [
  { sure: 3, source: "ataWeight", claim: "Treated thyroid, normal fat loss", detail: "The American Thyroid Association says that with levels back to normal, you can gain or lose weight like people without a thyroid problem.", so: "we ask for your latest report first and plan around it." },
  { sure: 2, source: "thyroidMove", claim: "Exercise is safe and worth it", detail: "Ten studies found better physical and mental health with cardio and strength training. Thyroid levels themselves hardly changed.", so: "training is there for energy, muscle and mood. The tablet looks after the hormone." },
  { sure: 3, source: "lift", claim: "Strength keeps the loss to fat", detail: "Dieters who lifted lost the same weight as those who didn't, but kept more muscle and lost more fat.", so: "two strength days stay in, even in busy weeks." },
  { sure: 2, source: "selenium", claim: "Selenium isn't a fat-loss supplement", detail: "A review of 35 studies found it can lower thyroid antibodies. Weight loss isn't what it was shown to do.", so: "we suggest it only when your report gives a reason." },
];

export default function Thyroid() {
  const [level, setLevel] = useState(20);
  return (
    <GoalPage theme="thyroid" sources={SOURCES} ask={ASK}>
      <GoalHero
        title="A slow thyroid doesn't get the last word."
        lede={
          <>
            An underactive thyroid adds a few kilos, drains your energy and makes everything feel like more effort. Once your levels are
            steady, your body can lose fat as well as anyone's. <Ref s="ataWeight" />
          </>
        }
        facts={["We read your report before we plan", "Dietitians and doctors behind your coach", "7-day money-back on Pro and Pro Max"]}
        stage={
          <SceneBox
            scene={Scene}
            state={{ level: level / 100 }}
            poster={poster}
            label="The thyroid gland shown as a butterfly on the windpipe. Its wings beat slowly when hormone is low and strongly when it's right."
          >
            <div className="gp-dock">
              <Slide
                label="Thyroid hormone"
                min={0}
                max={100}
                value={level}
                onChange={setLevel}
                show={level < 34 ? "Low: everything slows" : level < 67 ? "Picking up" : "Steady: back in rhythm"}
              />
            </div>
          </SceneBox>
        }
      />

      <Band
        id="share"
        tone="white"
        title="How much of it is really your thyroid?"
        lede={
          <>
            Less than most people are told. For most patients it's about 2 to 5 kg, and most of that is salt and water.{" "}
            <Ref s="ataWeight" />
          </>
        }
      >
        <Share />
        <Nudge say="I haven't had a thyroid test recently. Which one should I get?" cta="Ask which test to get">
          <>
            About 1 in 10 adults in eight Indian cities had a slow thyroid, and nearly a third of them hadn't known. <Ref s="thyroidIndia" />
          </>
        </Nudge>
      </Band>

      <Band id="help" tone="tint" title="How we help you, week by week" lede="The order matters more here than on any other plan. Your levels come first, then food and training.">
        <WithCoach steps={STEPS} get={GET} />
      </Band>

      <Band id="thermostat" tone="white" title="How the system talks to itself" lede="It works like the thermostat on an AC. See what changes on your blood report, and why.">
        <Thermostat />
      </Band>

      <Band id="tablet" tone="field" title="Plan the morning around your tablet" lede="A tablet taken with chai may not be fully absorbed. Set your time and see where everything else fits.">
        <Morning />
      </Band>

      <Band id="energy" tone="tint" title="Train by today's energy" lede="Tiredness comes and goes with thyroid trouble. Pick how you feel, and the session changes to match.">
        <EnergyDay />
        <MoveCards
          items={[
            { move: "sitstand", name: "Sit to stand", dose: "2 to 3 sets of 10", why: "A squat with a chair behind you. Hold a bag when it gets easy." },
            { move: "bridge", name: "Glute bridge", dose: "2 to 3 sets of 12", why: "Wakes up the hips after a day of sitting." },
            { move: "row", name: "Bent-over row", dose: "2 to 3 sets of 10", why: "Upper back strength, which helps with aches and posture." },
            { move: "wall", name: "Wall slide", dose: "2 sets of 10", why: "Gentle on stiff shoulders. Good for low-energy days." },
          ]}
        />
      </Band>

      <Band id="day" tone="white" title="A day that works with your tablet" lede="An example for about 65 kg, with a tablet at 6.30 am. Iodised salt, normal cabbage, no special flour.">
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

      <Band id="myths" tone="tint" title="Food rules you can stop following">
        <Myths
          items={[
            { said: "No cabbage or cauliflower with thyroid", call: "no", truth: "You'd have to eat an unusually large amount before it became a concern. Normal home cooking is fine.", source: "btf" },
            { said: "Soya is banned", call: "partly", truth: "Soya gets in the way of the tablet, so keep it at least four hours apart. If that's hard to manage, choose paneer, dal, eggs or curd instead.", source: "btf" },
            { said: "A higher dose will help me slim down", call: "no", truth: "Extra hormone can cost you muscle and bone and disturb your heart rhythm, and the weight usually comes back when it stops.", source: "ataWeight" },
            { said: "My report is normal, so I can stop the tablet", call: "no", truth: "It's normal because of the tablet. Don't stop without talking to your doctor.", source: "ataTablet" },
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
