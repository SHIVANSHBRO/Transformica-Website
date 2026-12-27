import { lazy, useState } from "react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/pcos.webp";
import { MoveCards } from "./Moves.jsx";
import {
  Band,
  DayPlate,
  DoctorFirst,
  Evidence,
  GoalClosing,
  GoalHero,
  GoalPage,
  Myths,
  Pick,
  Questions,
  Ref,
  SceneBox,
  Slide,
  Sources,
  Toggles,
  useGlide,
} from "./parts.jsx";
import { useMedia } from "../lib/useMedia.js";
import { pick } from "./sources.js";

const Scene = lazy(() => import("../three/goals/PcosScene.jsx"));
const SOURCES = pick("pcosGuide", "pmos", "pcosTrain", "pcosProtein", "indiab", "order", "walkBreaks", "lift", "protein", "ifct");
const ASK = { message: "Hi Transformica, I'd like to talk to a coach about losing fat with PCOS." };

/* ─── the loop, and where you can break it ─────────────────────────────── */
const LEVERS = [
  { id: "food", label: "Food", hits: [1], text: "Fewer refined carbs at a time, with protein beside them, means less insulin is needed after each meal." },
  { id: "strength", label: "Strength", hits: [0], text: "Working muscle takes in sugar from the blood, so your cells need less insulin to do the same job." },
  { id: "sleep", label: "Sleep", hits: [0, 3], text: "Short nights push hunger up. Sleep apnoea is also more common with PCOS at any weight, so loud snoring is worth a check." },
  { id: "doctor", label: "Your doctor", hits: [1, 2], text: "Metformin, the pill and other medicines act on insulin and hormones directly. A plan works alongside them." },
];
const NODES = [
  { t: ["Cells respond", "less to insulin"] },
  { t: ["Insulin", "runs high"] },
  { t: ["Ovaries make more", "testosterone"] },
  { t: ["Fat settles", "at the waist"] },
];
// a wide loop for computers, a tall one with full-size words for phones
const WIDE = { box: "0 0 590 350", x: 250, y: 172, rx: 165, ry: 118, mid: 166, sub: 188, branch: "M328 290H430", side: [500, 290] };
const TALL = { box: "0 0 360 372", x: 180, y: 150, rx: 96, ry: 112, mid: 105, sub: 212, branch: "M180 291V312", side: [178, 341] };

function Loop() {
  const [on, setOn] = useState(["food"]);
  const last = LEVERS.find((l) => l.id === on[on.length - 1]);
  const wide = useMedia("(min-width: 700px)");
  const L = wide ? WIDE : TALL;
  const spots = [[L.x, L.y - L.ry], [L.x + L.rx, L.y], [L.x, L.y + L.ry], [L.x - L.rx, L.y]];
  const calm = useGlide(on.length / LEVERS.length);
  const hit = new Set(LEVERS.filter((l) => on.includes(l.id)).flatMap((l) => l.hits));
  return (
    <div className="gp-loop">
      <svg viewBox={L.box} role="img" aria-label="A loop: cells respond less to insulin, insulin runs high, the ovaries make more testosterone, fat settles at the waist, and round again. Testosterone also stalls egg release, so periods drift.">
        <defs>
          <path id="gp-loop-path" d={`M${L.x} ${L.y - L.ry}A${L.rx} ${L.ry} 0 1 1 ${L.x - 0.1} ${L.y - L.ry}`} />
        </defs>
        <ellipse cx={L.x} cy={L.y} rx={L.rx} ry={L.ry} className="gp-loop__track" />
        <ellipse cx={L.x} cy={L.y} rx={L.rx} ry={L.ry} className="gp-loop__hot" style={{ strokeWidth: 15 - calm * 11, opacity: 1 - calm * 0.72 }} />
        {/* the branch to periods */}
        <path d={L.branch} className="gp-loop__branch" style={{ opacity: 1 - calm * 0.65 }} />
        <g transform={`translate(${L.side[0]} ${L.side[1]})`}>
          <rect x="-66" y="-29" width="136" height="58" rx="16" className="gp-loop__side" />
          <text textAnchor="middle" y="-3">
            Eggs stall, so
          </text>
          <text textAnchor="middle" y="16">
            periods drift
          </text>
        </g>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={`${i}-${on.length}-${wide}`} r={6 - calm * 2} className="gp-loop__dot">
            <animateMotion dur={`${7 + on.length * 5}s`} begin={`${-i * ((7 + on.length * 5) / 6)}s`} repeatCount="indefinite">
              <mpath href="#gp-loop-path" />
            </animateMotion>
          </circle>
        ))}
        {NODES.map((n, i) => (
          <g key={n.t[0]} transform={`translate(${spots[i][0]} ${spots[i][1]})`} className="gp-loop__node" data-hit={hit.has(i)}>
            <rect x="-78" y="-29" width="156" height="58" rx="16" />
            <text textAnchor="middle" y="-3">
              {n.t[0]}
            </text>
            <text textAnchor="middle" y="16">
              {n.t[1]}
            </text>
          </g>
        ))}
        <text x={L.x} y={L.mid} textAnchor="middle" className="gp-loop__mid">
          {["Running fast", "Slowing", "Slower", "Much slower", "Easing off"][on.length]}
        </text>
        <text x={L.x} y={L.sub} textAnchor="middle" className="gp-loop__sub">
          {on.length} of 4 working{wide && " for you"}
        </text>
      </svg>
      <div>
        <Toggles label="What slows the loop" options={LEVERS} on={on} onChange={setOn} />
        <p className="gp-say" aria-live="polite">
          {last ? last.text : "Turn one on to see where it breaks the loop."}
        </p>
      </div>
    </div>
  );
}

/* ─── one plate, four changes ──────────────────────────────────────────── */
const CHANGES = [
  { id: "rice", label: "Half the rice", note: "One small katori", cut: 0.3 },
  { id: "protein", label: "Add paneer or eggs", note: "A palm-sized portion", cut: 0.14 },
  { id: "order", label: "Sabzi and dal first", note: "Rice and roti last", cut: 0.16 },
  { id: "walk", label: "Walk for ten minutes after", note: "Around the house counts", cut: 0.12 },
];

function Plate() {
  const [on, setOn] = useState([]);
  const cut = CHANGES.filter((c) => on.includes(c.id)).reduce((n, c) => n + c.cut, 0);
  const h = useGlide(1 - cut);
  const rice = useGlide(on.includes("rice") ? 0.55 : 1);
  const paneer = useGlide(on.includes("protein") ? 1 : 0);
  const top = 178 - 142 * h;
  const curve = `M20 178C70 178 78 ${top} 128 ${top}S 208 ${150 + 20 * (1 - h)} 260 ${166 + 6 * (1 - h)}S 350 178 380 178`;
  const first = on.includes("order");
  return (
    <div className="gp-plate">
      <Toggles label="Changes to the plate" options={CHANGES} on={on} onChange={setOn} />
      <div className="gp-plate__pics">
        <svg viewBox="0 0 220 220" role="img" aria-label="A steel thali with rice, dal, sabzi, curd and paneer that changes with your choices">
          <circle cx="110" cy="110" r="104" className="gp-steel" />
          <circle cx="110" cy="110" r="92" className="gp-steel gp-steel--in" />
          <g transform={`translate(110 128) scale(${rice})`}>
            <path d="M-44 14C-44 -20 -22 -34 0 -34S 44 -20 44 14C30 26 -30 26 -44 14Z" fill="#fff" stroke="#E3E0D6" strokeWidth="2" />
            {[-28, -14, 0, 14, 26].map((x, i) => (
              <path key={x} d={`M${x} ${-4 + (i % 2) * 12}l7 -4`} stroke="#DAD5C6" strokeWidth="3" strokeLinecap="round" />
            ))}
          </g>
          {[
            [58, 66, "#E9A72E", "dal", 1],
            [110, 46, "#4E9A53", "sabzi", 1],
            [162, 66, "#FBFAF5", "curd", 0],
          ].map(([x, y, c, id, early]) => (
            <g key={id} transform={`translate(${x} ${y})`}>
              <circle r="25" className="gp-steel" />
              <circle r="20" fill={c} />
              {first && early === 1 && (
                <text className="gp-plate__n" textAnchor="middle" y="6">
                  1
                </text>
              )}
            </g>
          ))}
          <g style={{ opacity: paneer }} transform={`translate(164 124) scale(${0.6 + paneer * 0.4})`}>
            {[
              [-13, -11],
              [6, -14],
              [-4, 6],
              [15, 5],
            ].map(([x, y]) => (
              <rect key={`${x}${y}`} x={x - 8} y={y - 8} width="17" height="17" rx="4" fill="#FFF3D9" stroke="#E5C98F" strokeWidth="2" />
            ))}
          </g>
          {first && (
            <text className="gp-plate__n gp-plate__n--ink" textAnchor="middle" x="110" y="138">
              2
            </text>
          )}
        </svg>
        <figure>
          <svg viewBox="0 0 400 206" role="img" aria-label="Sketch of blood sugar after the meal. Each change makes the rise lower and flatter.">
            <path d="M20 178C70 178 78 36 128 36S 208 150 260 166S 350 178 380 178" className="gp-curve gp-curve--was" />
            <path d={`${curve}V178H20Z`} className="gp-curve__fill" />
            <path d={curve} className="gp-curve" />
            <path d="M20 178H380" className="gp-axis" />
            <text x="20" y="199">
              First bite
            </text>
            <text x="380" y="199" textAnchor="end">
              3 hours later
            </text>
          </svg>
          <figcaption>A sketch of the direction, not a reading. Your own rise depends on your body and the meal.</figcaption>
        </figure>
      </div>
      <p className="gp-plate__why">
        In a national survey, people eating the most carbohydrate had more diabetes and belly fat, and swapping rice for whole wheat or
        millet without eating less of it made no clear difference. <Ref s="indiab" /> In small trials, eating vegetables and protein
        first <Ref s="order" /> and short walks <Ref s="walkBreaks" /> both lowered the rise after a meal.
      </p>
    </div>
  );
}

/* ─── the training week ────────────────────────────────────────────────── */
const KINDS = { walk: "Brisk walk", hard: "Hard cardio", lift: "Strength" };
const WEEKS = {
  start: { label: "Weeks 1 to 3", plan: [["walk", 20], ["lift", 20], ["walk", 20], ["walk", 20], ["lift", 20], ["walk", 30], null], say: "Start here if you're not exercising now. It's meant to feel easy to repeat." },
  steady: { label: "Brisk pace", plan: [["walk", 45], ["lift", 40], ["walk", 45], ["walk", 40], ["lift", 40], ["walk", 60], ["walk", 60]], say: "250 minutes of brisk walking, cycling or dancing, plus two strength days. You can talk, but not sing." },
  hard: { label: "Hard pace", plan: [["hard", 30], ["lift", 40], ["hard", 40], null, ["lift", 40], ["hard", 50], ["hard", 30]], say: "150 minutes at a pace where you can only say a few words, plus two strength days. Same credit in less time." },
};
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function TrainWeek() {
  const [w, setW] = useState("start");
  const { plan, say } = WEEKS[w];
  const cardio = plan.filter((d) => d && d[0] !== "lift").reduce((n, d) => n + d[1], 0);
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
        <b className="tx-num">{cardio} minutes of cardio.</b> {say}
      </p>
    </div>
  );
}

const g = (mix) => nutrition(mix).protein;
const MEALS = [
  { when: "Breakfast", what: "2 besan chillas with hung curd", why: "Protein first thing keeps the morning steady", protein: g([["chana-dal", 60], ["hung-curd", 100]]) },
  { when: "Lunch", what: "Rajma, 1 roti, salad and 80 g paneer", why: "Salad and rajma first, roti last", protein: g([["rajma", 50], ["atta", 30], ["paneer", 80]]) },
  { when: "Evening", what: "Roasted chana and a glass of chaas", why: "Beats biscuits with chai for staying full", protein: g([["chana", 35], ["curd", 100]]) },
  { when: "Dinner", what: "Soya and vegetable bhurji, 1 roti, dal", why: "Eat by 8.30 if your evenings allow it", protein: g([["soya", 35], ["atta", 30], ["moong-dal", 30]]) },
];

const FAQS = [
  { q: "Can I lose weight with PCOS?", a: "Yes. It can take more patience, because insulin and hunger may work against you, but the same basics still work: a modest calorie gap, enough protein, strength training and regular movement. The international guideline says healthy habits help with PCOS even before the scale moves." },
  { q: "What is the best diet for PCOS?", a: "There isn't one. The international guideline looked at the evidence and found no diet better than another for weight, hormones or periods. The best one is balanced and close enough to how you already eat that you can keep going. Your coach builds yours around your kitchen." },
  { q: "Do I have to give up rice, roti, milk or gluten?", a: "No. Portion size and what you eat with it matter more. If a food clearly upsets you, talk to your doctor or coach, but cutting whole food groups isn't needed for PCOS itself." },
  { q: "Is PCOS the same as PCOD or PMOS?", a: "PCOD is an older name many Indian doctors still use. In May 2026 an international group renamed PCOS to PMOS, polyendocrine metabolic ovarian syndrome, because the condition isn't really about cysts. You'll hear all three for a while." },
  { q: "How long until my periods become regular?", a: "It differs a lot between women, and a coach can't promise it. Track your cycle for at least three months, and see a gynaecologist if you go longer than 90 days without a period." },
  { q: "Can I train while taking metformin or the pill?", a: "Usually yes. Tell your coach what you take, and ask your doctor before changing any dose." },
];

export default function Pcos() {
  const [insulin, setInsulin] = useState(85);
  return (
    <GoalPage theme="pcos" sources={SOURCES} ask={ASK}>
      <GoalHero
        title="Fat loss with PCOS, one steady meal at a time."
        lede="PCOS can make you hungrier, more tired and quicker to store fat around the waist. A plan with enough protein, calmer carbs and strength training works with that. Your coach builds it around your food, your cycle and your reports."
        note="PCOS, PCOD and the new name, PMOS, all mean the same condition. It affects about one in eight women."
        stage={
          <SceneBox
            scene={Scene}
            state={{ insulin: insulin / 100 }}
            poster={poster}
            label="An ovary shown as a glass orb with pearl-like follicles. When insulin is high they all stay small; when it settles, one grows and is released."
          >
            <div className="gp-dock">
              <Slide
                label="Insulin"
                min={0}
                max={100}
                value={insulin}
                onChange={setInsulin}
                show={insulin > 66 ? "High: every follicle stalls" : insulin > 33 ? "Coming down" : "Settled: one grows and is released"}
              />
            </div>
          </SceneBox>
        }
      />

      <Band
        id="loop"
        tone="white"
        title="Why it feels harder, and where to push back"
        lede={
          <>
            For many women with PCOS, insulin sits at the centre. <Ref s="pcosGuide" /> Each step feeds the next. You don't have to fix
            all of it: slowing any part slows the whole loop.
          </>
        }
      >
        <Loop />
      </Band>

      <Band id="plate" tone="tint" title="Same thali, calmer sugar" lede="Four changes to an ordinary lunch. Turn them on and watch the curve after the meal.">
        <Plate />
      </Band>

      <Band id="approach" tone="field" title="How to approach fat loss with PCOS" lede="Three stages over about twelve weeks. Move on when a stage feels ordinary, even if that takes longer.">
        <ol className="gp-stages">
          <li>
            <span>Weeks 1 to 3</span>
            <h3>Steady the day</h3>
            <p>Three meals at regular times, protein in each, and sweet drinks out. No calorie counting yet.</p>
          </li>
          <li>
            <span>Weeks 4 to 8</span>
            <h3>Add strength, open a small gap</h3>
            <p>Two strength days and a daily walk. Portions come down a little, mostly rice, roti, oil and sugar. Protein stays up.</p>
          </li>
          <li>
            <span>Weeks 9 to 12</span>
            <h3>Build up the minutes</h3>
            <p>
              Work towards 250 brisk minutes or 150 hard ones a week, the guideline's level for modest weight loss. <Ref s="pcosGuide" />
            </p>
          </li>
          <li>
            <span>After that</span>
            <h3>Hold it, then decide</h3>
            <p>Two to four weeks at your new weight before another round. Keeping it off is part of the plan.</p>
          </li>
        </ol>
        <TrainWeek />
      </Band>

      <Band id="moves" tone="white" title="Four moves to start with" lede="Twice a week, on days that aren't next to each other. A water bottle or a school bag works if you have no dumbbells.">
        <MoveCards
          items={[
            { move: "squat", name: "Goblet squat", dose: "3 sets of 8 to 12", why: "The biggest muscles in your body, so the biggest effect on blood sugar." },
            { move: "row", name: "Bent-over row", dose: "3 sets of 10 each side", why: "Back strength and posture, good after a day at a desk." },
            { move: "hinge", name: "Romanian deadlift", dose: "3 sets of 8 to 12", why: "Hips and hamstrings. Keep the back flat and the weight close." },
            { move: "press", name: "Overhead press", dose: "3 sets of 8 to 10", why: "Shoulders and core together. Sit down if your lower back arches." },
          ]}
        />
      </Band>

      <Band id="day" tone="tint" title="One day on your plate" lede="An example for a vegetarian who weighs about 65 kg. Yours changes with your weight, appetite and what's in the kitchen.">
        <DayPlate meals={MEALS} note="across four sittings. Values come from India's national food tables, except soya and hung curd, which are typical figures." />
      </Band>

      <Band id="proof" tone="field" title="What the research says">
        <Evidence
          items={[
            { sure: 2, source: "pcosGuide", claim: "No single diet wins", detail: "The 2023 international guideline found no evidence that any one diet is better for weight, hormones or periods.", so: "we start from what you already cook and change portions before foods." },
            { sure: 2, source: "pcosTrain", claim: "Harder exercise helps insulin more", detail: "Across 19 studies, vigorous training brought the largest drops in insulin resistance and about 4% off the waist.", so: "intensity goes up slowly once walking and strength days are a habit." },
            { sure: 2, source: "pcosProtein", claim: "More protein lowers fasting insulin", detail: "In 8 trials, higher-protein diets lowered insulin more than balanced diets with the same calories. Weight loss was about equal.", so: "protein goes in every meal, and calories still count." },
            { sure: 3, source: "lift", claim: "Strength training protects muscle", detail: "Adding resistance training to a diet didn't change total weight lost, but more of it was fat and less was muscle.", so: "we follow your waist and your lifts as well as the scale." },
          ]}
        />
      </Band>

      <Band id="myths" tone="white" title="Things you've probably been told">
        <Myths
          items={[
            { said: "Lose the weight first, then the rest will follow", call: "no", truth: "The guideline is clear that healthy habits help with PCOS even without weight loss. Better energy, strength and sleep count from week one.", source: "pcosGuide" },
            { said: "Take inositol, it fixes PCOS", call: "partly", truth: "It has few side effects and may help some blood markers, but the guideline found limited benefit for ovulation, hair growth or weight. Tell your doctor if you take it.", source: "pcosGuide" },
            { said: "Get your insulin tested every few months", call: "no", truth: "Insulin blood tests aren't accurate enough to guide treatment, so the guideline advises against them in routine care. Ask your doctor about a glucose test instead.", source: "pcosGuide" },
            { said: "Thin women don't get PCOS", call: "no", truth: "Women of any size can have it. The plan then focuses on strength, sleep and regular meals, with no calorie cut." },
            { said: "Only cardio burns PCOS weight", call: "no", truth: "The guideline asks for muscle-strengthening work on two days a week as well as cardio.", source: "pcosGuide" },
          ]}
        />
      </Band>

      <Band id="doctor" tone="tint" title="Know when it's a doctor's job">
        <DoctorFirst
          items={[
            "You've gone more than 90 days without a period, or your bleeding is very heavy.",
            "You're trying to get pregnant, or you might be pregnant.",
            "You snore loudly and wake up tired, or feel sleepy through the day.",
            "Your mood has been low or anxious for two weeks or more.",
            "Facial hair or hair loss has come on quickly.",
          ]}
        >
          <p>Your coach can work alongside your gynaecologist or endocrinologist, and will ask to see recent reports on Pro and Pro Max.</p>
        </DoctorFirst>
      </Band>

      <Questions items={FAQS} />
      <GoalClosing title="Bring your reports. We'll bring the plan." body="Tell a coach how PCOS shows up for you: cycles, cravings, energy, sleep. You'll hear what they'd change first." />
      <Sources />
    </GoalPage>
  );
}
