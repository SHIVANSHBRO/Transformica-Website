import { lazy, useMemo, useState } from "react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/busy.webp";
import { MoveCards } from "./Moves.jsx";
import {
  Band,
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
import { pick } from "./sources.js";

const Scene = lazy(() => import("../three/goals/WeekScene.jsx"));
const SOURCES = pick("weekend", "snacks", "sleep", "steps", "sitting", "protein", "lift", "ifct");
const ASK = { message: "Hi Transformica, I work long hours and I'd like a coach to plan fat loss around my week." };

/* ─── 168 hours ────────────────────────────────────────────────────────── */
// 24 letters a day, midnight first: s sleep, w work, c commute, f free, t train
const office = "ssssssf" + "fcwwwwwwwwwc" + "ffff" + "s";
const officeT = "ssssss" + "tfcwwwwwwwwwc" + "ffff" + "s";
const rest = "sssssss" + "ffffffffffffffff" + "s";
const restT = "sssssss" + "ft" + "ffffffffffffff" + "s";
const night = "wwwwc" + "sssssss" + "ffffff" + "cwwwww";
const nightT = "wwwwc" + "sssssss" + "tfffff" + "cwwwww";
const nightOff = "ssssssss" + "ffffffffffffffff";
const nightOffT = "ssssssss" + "fft" + "fffffffffffff";
const fly = "ssssscccc" + "wwwwwwwwww" + "cff" + "ss";
const hotelT = "ssssss" + "tf" + "wwwwwwwwwww" + "fff" + "ss";
const founder = "sssssss" + "fwwwwwwwwwwww" + "fww" + "s";
const founderT = "sssssss" + "twwwwwwwwwwww" + "fww" + "s";
const founderSat = "sssssss" + "ft" + "wwwwww" + "ffffffff" + "s";
export const PATTERNS = {
  office: { label: "Office hours", week: [office, officeT, office, officeT, office, restT, rest], say: "Two mornings before the commute, and one on Saturday." },
  night: { label: "Night shift", week: [night, nightT, night, nightT, night, nightOffT, nightOff], say: "Train after you wake up, before the shift starts." },
  travel: { label: "Always travelling", week: [fly, hotelT, hotelT, fly, office, restT, rest], say: "Hotel mornings on Tuesday and Wednesday, then your own gym or living room on Saturday." },
  founder: { label: "Founder hours", week: [founder, founderT, founder, founderT, founder, founderSat, rest], say: "An hour before the first call. It's the only slot nobody can book over." },
};
for (const p of Object.values(PATTERNS)) for (const d of p.week) if (d.length !== 24) throw new Error(`A day has ${d.length} hours`);
const NAMES = { w: "Work", s: "Sleep", f: "Yours", c: "Commute", t: "Training" };

function Hours({ week }) {
  const n = useMemo(() => {
    const all = week.join("");
    return Object.keys(NAMES).map((k) => [k, all.split(k).length - 1]);
  }, [week]);
  return (
    <ul className="gp-hours">
      {n.map(([k, v]) => (
        <li key={k} data-k={k}>
          <b className="tx-num">{v}</b> {NAMES[k]}
        </li>
      ))}
    </ul>
  );
}

/* ─── one desk day, a few swaps ────────────────────────────────────────── */
const SWAPS = [
  { id: "call", label: "Walk one phone call", note: "20 minutes, camera off", steps: 2000, min: 20 },
  { id: "lunch", label: "Walk after lunch", note: "10 minutes round the block", steps: 1000, min: 10 },
  { id: "stairs", label: "Stairs, three times", note: "Brisk, about a minute each", steps: 300, min: 3 },
  { id: "park", label: "Get off one stop early", note: "Or park at the far end", steps: 1200, min: 12 },
];

function DeskDay() {
  const [on, setOn] = useState([]);
  const add = SWAPS.filter((s) => on.includes(s.id));
  const steps = 2800 + add.reduce((n, s) => n + s.steps, 0);
  const v = useGlide(steps);
  const mins = add.reduce((n, s) => n + s.min, 0);
  const len = Math.PI * 120;
  return (
    <div className="gp-desk">
      <Toggles label="Swaps" options={SWAPS} on={on} onChange={setOn} />
      <div>
        <svg viewBox="0 0 320 210" role="img" aria-label={`${steps} steps out of 7,000`}>
          <path d="M40 170A120 120 0 0 1 280 170" className="gp-dial" />
          <path d="M40 170A120 120 0 0 1 280 170" className="gp-dial gp-dial--on" strokeDasharray={`${Math.min(1, v / 8000) * len} ${len}`} />
          <g transform={`rotate(${(7000 / 8000) * 180 - 180} 160 170)`}>
            <path d="M266 170H296" className="gp-dial__goal" />
          </g>
          <text x="160" y="146" textAnchor="middle" className="gp-dial__n">
            {(Math.round(v / 50) * 50).toLocaleString("en-IN")}
          </text>
          <text x="160" y="172" textAnchor="middle">
            steps
          </text>
          <text x="298" y="112" textAnchor="middle">
            7,000
          </text>
        </svg>
        <p className="gp-say" aria-live="polite">
          {steps >= 7000 ? <b>Past 7,000, with {mins} minutes of walking.</b> : <b className="tx-num">{(7000 - steps).toLocaleString("en-IN")} to go.</b>}{" "}
          Around 7,000 steps a day goes with clearly better health, so 10,000 isn't a must. <Ref s="steps" />
        </p>
        <p className="gp-small">We assumed a quiet desk day of about 2,800 steps and 100 steps a minute when walking.</p>
      </div>
    </div>
  );
}

/* ─── what to order ────────────────────────────────────────────────────── */
const p = (mix) => Math.round(nutrition(mix).protein);
const PLACES = {
  canteen: { label: "Office canteen", rows: [["Dal, sabzi, 2 rotis and curd", p([["toor-dal", 30], ["atta", 60], ["curd", 100]]), "Take the dal twice and the rice once."], ["Egg curry with 2 rotis", p([["egg", 100], ["atta", 60]]), "Leave most of the gravy."], ["Rajma chawal with salad", p([["rajma", 45], ["rice", 50]]), "Ask for more rajma and less rice."]] },
  app: { label: "Food delivery", rows: [["Tandoori chicken, half, with salad", p([["chicken-thigh", 220]]), "Add one roti. Skip the mayonnaise dip."], ["Paneer tikka with 1 roti", p([["paneer", 150], ["atta", 30]]), "Tikka without the butter masala."], ["Idli sambar, 4 pieces", p([["rice", 60], ["urad-dal", 20], ["toor-dal", 25]]), "Two bowls of sambar, chutney on the side."]] },
  dinner: { label: "Client dinner", rows: [["Grilled fish with vegetables", p([["rohu", 180]]), "Order first, so the table follows you."], ["Dal and tandoori roti", p([["masoor-dal", 40], ["atta", 45]]), "Fine at any Indian restaurant."], ["Starters: tikka instead of fried", p([["chicken-breast", 120]]), "Soup first. Alternate drinks with water."]] },
  airport: { label: "Airport", rows: [["2 boiled eggs and a banana", p([["egg", 100], ["banana", 100]]), "Most lounges have them."], ["Chicken or paneer roll, one", p([["paneer", 70], ["atta", 45]]), "Skip the fries and the cola."], ["Roasted chana, 50 g", p([["chana", 50]]), "Pack it from home. It never goes bad."]] },
  late: { label: "Late night", rows: [["Moong chilla, 2", p([["moong-dal", 60]]), "Ten minutes if the batter's in the fridge."], ["Curd, fruit and nuts", p([["curd", 200], ["almonds", 12]]), "When you want something sweet."], ["Egg bhurji on toast", p([["egg", 100], ["atta", 40]]), "Faster than waiting for delivery."]] },
};

function Order() {
  const [w, setW] = useState("canteen");
  return (
    <div className="gp-order">
      <Pick label="Where you're eating" options={Object.entries(PLACES).map(([id, x]) => ({ id, label: x.label }))} value={w} onChange={setW} />
      <ul key={w}>
        {PLACES[w].rows.map(([dish, protein, tip]) => (
          <li key={dish}>
            <span className="gp-order__p tx-num">
              {protein} g<small>protein</small>
            </span>
            <span>
              <b>{dish}</b>
              {tip}
            </span>
          </li>
        ))}
      </ul>
      <p className="gp-small">
        Protein is worked out from typical home portions with India's national food tables. <Ref s="ifct" /> Restaurant portions and oil vary
        a lot.
      </p>
    </div>
  );
}

/* ─── three ways to fit it in ──────────────────────────────────────────── */
const SHAPES = {
  three: { label: "3 short days", days: [0, 40, 0, 40, 0, 40, 0], say: "The easiest to keep. Full body each time, 40 minutes door to door." },
  two: { label: "2 longer days", days: [0, 0, 55, 0, 0, 65, 0], say: "One in the week, one at the weekend. Good for travel weeks." },
  weekend: { label: "Weekends only", days: [0, 0, 0, 0, 0, 80, 70], say: "People who fit it all into one or two days also carried less fat than people who did nothing." },
  daily: { label: "10 minutes a day", days: [10, 10, 10, 10, 10, 10, 10], say: "Lifts your fitness and keeps the habit. Fat loss will come mostly from food." },
};

function Shapes() {
  const [s, setS] = useState("three");
  const d = SHAPES[s];
  return (
    <div className="gp-week gp-week--slim">
      <Pick label="Shape of the week" options={Object.entries(SHAPES).map(([id, x]) => ({ id, label: x.label }))} value={s} onChange={setS} />
      <ol className="gp-week__bars">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((n, i) => (
          <li key={n}>
            <span className="gp-week__col">
              <span className="gp-week__bar" data-kind={d.days[i] ? "lift" : "rest"} style={{ height: d.days[i] ? `${(d.days[i] / 80) * 100}%` : "8px" }}>
                {d.days[i] >= 25 && <b className="tx-num">{d.days[i]}</b>}
              </span>
            </span>
            <span>{n}</span>
            <span className="tx-sr">{d.days[i] ? `${d.days[i]} minutes` : "Rest"}</span>
          </li>
        ))}
      </ol>
      <p className="gp-say" aria-live="polite">
        <b className="tx-num">{d.days.reduce((a, b) => a + b, 0)} minutes a week.</b> {d.say} {s === "weekend" && <Ref s="weekend" />}
        {s === "daily" && <Ref s="snacks" />}
      </p>
    </div>
  );
}

/* ─── sleep ────────────────────────────────────────────────────────────── */
function SleepScale() {
  const [bed, setBed] = useState(0);
  const tip = useGlide(bed ? -9 : 5);
  return (
    <div className="gp-sleep">
      <svg viewBox="0 0 440 280" role="img" aria-label="A balance: more sleep on one side, fewer calories on the other">
        <path d="M220 90V236M160 244H280" className="gp-sleep__post" />
        <g transform={`rotate(${tip} 220 90)`}>
          <path d="M70 90H370" className="gp-sleep__beam" />
          <g transform={`translate(70 90) rotate(${-tip})`}>
            <path d="M0 0L-44 74H44Z" className="gp-sleep__string" />
            <path d="M-54 74H54Q48 98 0 98T-54 74Z" className="gp-sleep__pan" />
            <path d="M8 26A24 24 0 1 0 24 62A19 19 0 1 1 8 26Z" className="gp-sleep__moon" />
          </g>
          <g transform={`translate(370 90) rotate(${-tip})`}>
            <path d="M0 0L-44 74H44Z" className="gp-sleep__string" />
            <path d="M-54 74H54Q48 98 0 98T-54 74Z" className="gp-sleep__pan" />
            {(bed ? [0] : [0, 1, 2]).map((n) => (
              <ellipse key={n} cx="0" cy={66 - n * 9} rx="31" ry="7.5" className="gp-sleep__roti" />
            ))}
          </g>
        </g>
        <circle cx="220" cy="90" r="8" className="gp-sleep__pin" />
      </svg>
      <div>
        <Pick label="Bedtime" options={[{ id: 0, label: "Usual bedtime" }, { id: 1, label: "An hour or so earlier" }]} value={bed} onChange={setBed} />
        <p className="gp-say" aria-live="polite">
          {bed ? (
            <>
              <b className="tx-num">About 270 fewer calories a day,</b> without a diet. That's nearly three plain rotis.
            </>
          ) : (
            <>
              <b>Under 6.5 hours a night?</b> You may be eating more than you notice.
            </>
          )}
        </p>
        <p>
          In a trial of 80 short sleepers, one group was coached to go to bed earlier. They slept 1.2 hours more and ate about 270 calories a
          day less, with no food advice at all. <Ref s="sleep" />
        </p>
      </div>
    </div>
  );
}

const FAQS = [
  { q: "Can I lose fat with only 2 workouts a week?", a: "Yes. Food creates most of the calorie gap, and two full-body strength sessions are enough to protect your muscle while you lose. Add walking wherever it fits." },
  { q: "I work night shifts. When should I eat and train?", a: "Treat your wake-up as morning. Eat a proper meal then, train before the shift, take a protein-rich meal to work, and keep the last meal before bed light. A coach will plan it around your roster." },
  { q: "Are 10-minute workouts worth it?", a: "For fitness, blood sugar and blood pressure, yes. In pooled studies, short bursts through the day didn't change body weight by themselves, so pair them with changes to food." },
  { q: "What if I travel every week?", a: "Your plan comes in two versions, home and hotel. The hotel one needs a room and a bag. On WhatsApp you can send a menu photo and ask what to order." },
  { q: "How much time does coaching take?", a: "A few minutes a day to log meals, and one check-in a week on Pro and Pro Max. Pro Max adds 24×7 WhatsApp support if your day doesn't follow office hours." },
];

export default function Busy() {
  const [shift, setShift] = useState("office");
  const cur = PATTERNS[shift];
  return (
    <GoalPage theme="busy" sources={SOURCES} ask={ASK}>
      <GoalHero
        title="Three hours out of 168."
        lede="That's all the training a good fat loss plan needs. The rest is what you order, how you sleep and how much you move between meetings. Your coach fits it round the job you already have."
        note="Each tower is a day and each floor is an hour. The mint floors are your training."
        stage={
          <SceneBox scene={Scene} state={{ week: cur.week }} poster={poster} label={`A week as seven towers of 24 floors, lit by how the hours are spent. ${cur.say}`}>
            <div className="gp-dock gp-dock--rings">
              <Pick label="Your work pattern" options={Object.entries(PATTERNS).map(([id, x]) => ({ id, label: x.label }))} value={shift} onChange={setShift} />
              <Hours week={cur.week} />
            </div>
          </SceneBox>
        }
      />

      <Band id="shape" tone="white" title="Pick the shape your week can hold" lede="Any of these works better than the perfect plan you follow for nine days.">
        <Shapes />
      </Band>

      <Band id="desk" tone="tint" title="Find 4,000 steps in a desk day" lede="Turn on the ones you could do tomorrow.">
        <DeskDay />
      </Band>

      <Band id="order" tone="field" title="What to order when you didn't cook" lede="Three good choices in five places. Protein first, then the rest.">
        <Order />
      </Band>

      <Band id="approach" tone="white" title="How to approach fat loss with no spare time" lede="Decide once, then stop deciding. That's what makes it last through a bad quarter.">
        <ol className="gp-stages">
          <li>
            <span>Week 1</span>
            <h3>Fix two meals</h3>
            <p>Pick one breakfast and one weekday lunch, both with 20 to 30 g of protein. Repeat them.</p>
          </li>
          <li>
            <span>Weeks 2 to 4</span>
            <h3>Book the sessions</h3>
            <p>Two or three slots in your calendar, treated like client calls. If one is lost, it moves. It isn't cancelled.</p>
          </li>
          <li>
            <span>Weeks 5 to 12</span>
            <h3>Trim the edges</h3>
            <p>Dinner portions, alcohol, chai sugar and the 11 pm snack. These usually make the whole gap.</p>
          </li>
          <li>
            <span>Travel and launch weeks</span>
            <h3>Switch to holding</h3>
            <p>Protein, steps and sleep only. Holding your weight in a hard week is a win.</p>
          </li>
        </ol>
      </Band>

      <Band id="moves" tone="tint" title="Twenty minutes, no gym" lede="Four moves, three rounds, one minute of rest between rounds. A loaded laptop bag is a good weight.">
        <MoveCards
          items={[
            { move: "incline", name: "Desk push-up", dose: "8 to 15 each round", why: "Hands on a sturdy desk. Lower is harder." },
            { move: "sitstand", name: "Sit to stand", dose: "12 each round", why: "Hold the bag at your chest. Slow on the way down." },
            { move: "row", name: "Bag row", dose: "10 each side", why: "Undoes eight hours of leaning forward." },
            { move: "march", name: "Standing march", dose: "45 seconds", why: "Knees high, core tight, no jumping. Quiet for hotel rooms." },
          ]}
        />
      </Band>

      <Band id="sleep" tone="ink" title="The cheapest calorie cut is bedtime">
        <SleepScale />
      </Band>

      <Band id="proof" tone="white" title="What the research says">
        <Evidence
          items={[
            { sure: 2, source: "weekend", claim: "Weekend exercise counts", detail: "Among 9,863 adults, people active on one or two days a week had less belly fat than inactive people, as regular exercisers did.", so: "if weekdays are impossible, we build two bigger days." },
            { sure: 2, source: "snacks", claim: "Short bursts build fitness, not weight loss", detail: "In 27 studies, brief bouts through the day improved fitness, blood pressure and blood sugar. Body weight didn't change.", so: "we use them for health and rely on food for fat loss." },
            { sure: 1, source: "sitting", claim: "Five minutes every half hour steadies sugar", detail: "In a small trial of 11 people, that was the only pattern of breaks that clearly lowered blood sugar. Shorter breaks still helped blood pressure.", so: "we aim for breaks you'll take, such as walking calls." },
            { sure: 3, source: "lift", claim: "Strength is the session to keep", detail: "Pooled trials show lifting protects muscle and increases fat loss during a diet.", so: "when time runs out, cardio goes first." },
          ]}
        />
      </Band>

      <Band id="myths" tone="field" title="Beliefs that waste your time">
        <Myths
          items={[
            { said: "Less than an hour isn't worth it", call: "no", truth: "Twenty focused minutes twice a week protects muscle far better than a one-hour plan you skip." },
            { said: "I'll make up for it at the weekend", call: "partly", truth: "That works for exercise. It works badly for food: two big days can undo five careful ones.", source: "weekend" },
            { said: "I have to hit 10,000 steps", call: "no", truth: "About 7,000 already goes with clearly better health. More is fine if you enjoy it.", source: "steps" },
            { said: "Skipping breakfast saves time and calories", call: "partly", truth: "It suits some people. If it ends in biscuits at 11 and a huge lunch, it isn't saving either." },
          ]}
        />
      </Band>

      <Band id="doctor" tone="white" title="When to see a doctor first">
        <DoctorFirst
          items={[
            "You're over 40 and haven't exercised in years, or heart disease runs in your family.",
            "You get chest pain, breathlessness or dizziness when you climb stairs.",
            "Your last health check showed high blood pressure, sugar or cholesterol.",
            "You snore loudly and feel sleepy while driving.",
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <GoalClosing title="Send us a normal week." body="Tell a coach your hours, commute and travel. They'll show you where the three hours go." />
      <Sources />
    </GoalPage>
  );
}
