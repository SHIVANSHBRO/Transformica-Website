import { lazy, useMemo, useState } from "react";
import { CalendarClock, Dumbbell, MessageCircle, Salad, TestTubeDiagonal } from "lucide-react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/busy.webp";
import mealStill from "../assets/goals/busy-meals.webp";
import moveStill from "../assets/goals/busy-move.webp";
import moveManStill from "../assets/goals/busy-move-man.webp";
import { ASKS } from "./asks.js";
import { GoalClosing, MealTable, Nudge, Voice, WithCoach } from "./coach.jsx";
import { MoveStage } from "./MoveStage.jsx";
import { withStills } from "./moveStills.js";
import { Band, GoalHero, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Sources, Toggles, useGlide, useNote } from "./parts.jsx";
import { cite, pick } from "./sources.js";

const Scene = lazy(() => import("../three/goals/WeekScene.jsx"));
const SOURCES = pick("weekend", "snacks", "sleep", "steps", "sitting", "lift", "nightDay", "nightMeal", "ifct");
const ASK = { message: ASKS["busy-professionals"] };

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

function WeekStage() {
  const note = useNote();
  const [shift, setShift] = useState("office");
  const cur = PATTERNS[shift];
  return (
    <SceneBox scene={Scene} state={{ week: cur.week }} poster={poster} label={`A week as seven towers of 24 floors, lit by how the hours are spent. ${cur.say}`}>
      <div className="gp-dock gp-dock--rings">
        <Pick
          label="Your work pattern"
          options={Object.entries(PATTERNS).map(([id, x]) => ({ id, label: x.label }))}
          value={shift}
          onChange={(v) => {
            setShift(v);
            note("pattern", `My week: ${PATTERNS[v].label.toLowerCase()}`);
          }}
        />
        <Hours week={cur.week} />
      </div>
    </SceneBox>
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
const p = (mix) => nutrition(mix).protein;
const PLACES = {
  canteen: { label: "Office canteen", meals: [
    { dish: "thali", title: "Dal, sabzi, 2 rotis and curd", protein: p([["toor-dal", 30], ["atta", 60], ["curd", 100]]), tip: "Take the dal twice and the rice once." },
    { dish: "egg-curry", title: "Egg curry with 2 rotis", protein: p([["egg", 100], ["atta", 60]]), tip: "Leave most of the gravy." },
    { dish: "rajma", title: "Rajma chawal with salad", protein: p([["rajma", 45], ["rice", 50]]), tip: "Ask for more rajma and less rice." },
  ] },
  app: { label: "Food delivery", meals: [
    { dish: "tandoori-chicken", title: "Half tandoori chicken with salad", protein: p([["chicken-thigh", 220]]), tip: "Add one roti. Skip the mayonnaise dip." },
    { dish: "paneer-tikka", title: "Paneer tikka with 1 roti", protein: p([["paneer", 150], ["atta", 30]]), tip: "Tikka without the butter masala." },
    { dish: "idli", title: "Idli sambar, 4 pieces", protein: p([["rice", 60], ["urad-dal", 20], ["toor-dal", 25]]), tip: "Two bowls of sambar, chutney on the side." },
  ] },
  dinner: { label: "Client dinner", meals: [
    { dish: "grilled-fish", title: "Grilled fish with vegetables", protein: p([["rohu", 180]]), tip: "Order first, so the table follows you." },
    { dish: "dal-tandoori", title: "Dal and tandoori roti", protein: p([["masoor-dal", 40], ["atta", 45]]), tip: "Fine at any Indian restaurant." },
    { dish: "chicken-tikka", title: "Tikka instead of fried starters", protein: p([["chicken-breast", 120]]), tip: "Soup first. Alternate drinks with water." },
  ] },
  airport: { label: "Airport", meals: [
    { dish: "eggs-banana", title: "2 boiled eggs and a banana", protein: p([["egg", 100], ["banana", 100]]), tip: "Most lounges have them." },
    { dish: "roll", title: "One paneer or chicken roll", protein: p([["paneer", 70], ["atta", 45]]), tip: "Skip the fries and the cola." },
    { dish: "chana", title: "Roasted chana, 50 g", protein: p([["chana", 50]]), tip: "Pack it from home. It never goes bad." },
  ] },
  late: { label: "Late night", meals: [
    { dish: "chilla", title: "2 moong chillas", protein: p([["moong-dal", 60]]), tip: "Ten minutes if the batter's in the fridge." },
    { dish: "fruit-curd", title: "Curd, fruit and nuts", protein: p([["curd", 200], ["almonds", 12]]), tip: "When you want something sweet." },
    { dish: "bhurji-toast", title: "Egg bhurji on toast", protein: p([["egg", 100], ["atta", 40]]), tip: "Faster than waiting for delivery." },
  ] },
};

function Order() {
  const [w, setW] = useState("canteen");
  const { label, meals } = PLACES[w];
  return (
    <>
      <Pick className="gp-places" label="Where you're eating" options={Object.entries(PLACES).map(([id, x]) => ({ id, label: x.label }))} value={w} onChange={setW} />
      <MealTable
        items={meals}
        poster={mealStill}
        label={`${label}, on a wooden table that turns: ${meals.map((m) => m.title.toLowerCase()).join("; ")}.`}
        note={
          <>
            Protein is worked out from typical home portions with India's national food tables. <Ref s="ifct" /> Restaurant portions and oil
            vary a lot.
          </>
        }
      />
    </>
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
  const note = useNote();
  const [s, setS] = useState("three");
  const d = SHAPES[s];
  return (
    <div className="gp-week gp-week--slim">
      <Pick
        label="Shape of the week"
        options={Object.entries(SHAPES).map(([id, x]) => ({ id, label: x.label }))}
        value={s}
        onChange={(v) => {
          setS(v);
          note("shape", `Training I could keep up: ${SHAPES[v].label.toLowerCase()}`);
        }}
      />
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

/* ─── twenty minutes, no gym ───────────────────────────────────────────── */
const KIT = { glow: "#17C98F", work: "#FF7F45", top: "#CBD8FF", bottom: "#1B2350", floor: "#DDF3EB", edge: "#A9DFCB", seat: "#12A97A", rim: "#CDF3E6" };
const MOVES = [
  { move: "desk", name: "Desk push-up", dose: "8 to 15 each round", why: "Hands on a sturdy desk. A lower one is harder." },
  { move: "sitbag", name: "Sit to stand", dose: "12 each round", why: "Hold the bag at your chest. Slow on the way down." },
  { move: "bagrow", name: "Bag row", dose: "10 each side", why: "One hand on the desk. Undoes eight hours of leaning forward." },
  { move: "hotel", name: "Standing march", dose: "45 seconds", why: "Knees high, core tight, no jumping. Quiet for hotel rooms." },
];
const SHOWN = { man: withStills("busy-man", MOVES), woman: withStills("busy-woman", MOVES) };

function Session() {
  const [who, setWho] = useState("man");
  return (
    <MoveStage
      items={SHOWN[who]}
      who={who}
      colors={KIT}
      set="office"
      poster={who === "man" ? moveManStill : moveStill}
      label={`A 3D ${who} showing the session: ${MOVES.map((m) => m.name.toLowerCase()).join(", ")}. The muscles that work light up.`}
    >
      <Pick className="gp-stage__who" label="Who shows the moves" options={[{ id: "man", label: "Man" }, { id: "woman", label: "Woman" }]} value={who} onChange={setWho} />
    </MoveStage>
  );
}

const STEPS = [
  { icon: MessageCircle, when: "Day 1", title: "You send us a normal week", text: "Your hours, commute, travel and what the canteen serves. A voice note between meetings is enough." },
  { icon: TestTubeDiagonal, when: "Week 1", title: "We read your blood report", text: "Long hours hide low vitamin D, B12 and iron, or sugar creeping up. We look at your reports before writing anything, so the plan starts from what they show." },
  { icon: Salad, when: "Week 1", title: "A dietitian fixes two meals", text: "One breakfast and one weekday lunch, each with 20 to 30 g of protein. You repeat them, so there's nothing to decide at 9 am." },
  { icon: CalendarClock, when: "Weeks 2 to 11", title: "Your coach moves it with your calendar", text: "Flight on Thursday? The session moves to Friday. A 1-on-1 check-in every week, and a hold-steady version for launch weeks." },
  { icon: Dumbbell, when: "Week 12", title: "You've got a week that runs itself", text: "Two or three sessions that survived real life, and measurements that show what they did." },
];
const GET = ["Diet plan, with home and hotel workouts", "Analysis of a blood report you send us. The tests are done at your lab", "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working", "Not happy with your plan? We change it, up to 2 times", "The Transformica app, with a form check for hotel-room workouts"];

const FAQS = [
  { q: "Can I lose fat with only 2 workouts a week?", a: "Yes. Most of the weight loss comes from food. Two full-body strength sessions a week help you keep your muscle while you lose fat. Walk wherever it fits.", from: cite(["lift", "BMJ Open Sport & Exercise Medicine, 2025"]) },
  { q: "How much time does coaching take?", a: "A few minutes a day to log meals, and one check-in a week on Pro and Pro Max. Pro Max adds 24×7 WhatsApp support if your day doesn't follow office hours." },
  { q: "I work night shifts. When should I eat and train?", a: "Eat your main meals in the daytime and keep the night light. In lab trials, a full meal in the middle of the night raised blood sugar, and eating only in the daytime prevented it. So have a proper meal before you leave, take something small such as curd, fruit or two boiled eggs, and eat a light breakfast before you sleep. Train after you wake up, before the shift.", from: cite(["nightDay", "Science Advances, 2021"], ["nightMeal", "Diabetologia, 2025"]) },
  { q: "What if I travel every week?", a: "Your plan comes in two versions, home and hotel. The hotel one needs a room and a bag. On WhatsApp you can send a menu photo and ask what to order." },
  { q: "Are 10-minute workouts worth it?", a: "For fitness, blood sugar and blood pressure, yes. In 27 studies, short bursts through the day improved all three. They didn't change body weight, so you still need to change your food to lose fat.", from: cite(["snacks", "Frontiers in Cardiovascular Medicine, 2025"]) },
  { q: "I'm over 40 and my reports aren't great. Can I join?", a: "Yes. Send us your reports first. Your coach starts you gently and builds up, and plans around any treatment you're on for blood pressure, sugar, cholesterol or your heart. If you get chest pain, or climbing stairs leaves you breathless, see a doctor before you start training." },
];

const EVIDENCE = [
  { sure: 2, source: "weekend", claim: "Weekend exercise counts", detail: "Among 9,863 adults, people active on one or two days a week had less belly fat than inactive people, as regular exercisers did.", so: "if weekdays are impossible, we build two bigger days." },
  { sure: 2, source: "snacks", claim: "Short bursts build fitness, not weight loss", detail: "In 27 studies, brief bouts through the day improved fitness, blood pressure and blood sugar. Body weight didn't change.", so: "we use them for health and rely on food for fat loss." },
  { sure: 1, source: "sitting", claim: "Five minutes every half hour steadies sugar", detail: "In a small trial of 11 people, that was the only pattern of breaks that clearly lowered blood sugar. Shorter breaks still helped blood pressure.", so: "we aim for breaks you'll take, such as walking calls." },
  { sure: 3, source: "lift", claim: "Strength is the session to keep", detail: "Pooled trials show lifting protects muscle and increases fat loss during a diet.", so: "when time runs out, cardio goes first." },
];

export default function Busy() {
  return (
    <GoalPage theme="busy" sources={SOURCES} ask={ASK}>
      <GoalHero
        title="Lose weight in three hours out of 168."
        lede="That's all the training a busy professional needs for weight loss. The rest is what you order, how you sleep and how much you move between meetings. Your coach fits it round the job you already have."
        facts={["Plans for office, night shift and travel weeks", "Certified dietitians behind your coach", "7-day money-back on Pro and Pro Max"]}
        stage={<WeekStage />}
      />

      <Band id="order" tone="white" title="What to order when you didn't cook" lede="Fifteen good choices in five places. Protein first, then the rest.">
        <Order />
        <Nudge say="Here's a menu I'm looking at. What should I order?" cta="Send a menu photo">
          Staring at a menu right now? Send your coach a photo and order what they'd pick.
        </Nudge>
      </Band>

      <Band id="help" tone="tint" title="How we make it fit" lede="You've got enough to manage. Decide once with a coach, then stop deciding.">
        <WithCoach steps={STEPS} get={GET} />
      </Band>

      <Band id="rajesh" tone="white" title="From someone with your calendar">
        <Voice id="rajesh" part="I am a busy professional and travel a lot for work, I specifically wanted an easier to follow diet plan and home exercises. I am really satisfied with the results." />
      </Band>

      <Band id="shape" tone="tint" title="Pick the shape your week can hold" lede="Any of these works better than the perfect plan you follow for nine days.">
        <Shapes />
      </Band>

      <Band id="desk" tone="white" title="Find 4,000 steps in a desk day" lede="Turn on the ones you could do tomorrow.">
        <DeskDay />
      </Band>

      <Band id="moves" tone="field" title="Twenty minutes, no gym" lede="Four moves, three rounds, one minute of rest between rounds. A loaded laptop bag is a good weight.">
        <Session />
      </Band>

      <Band id="sleep" tone="ink" title="The cheapest calorie cut is bedtime">
        <SleepScale />
      </Band>

      <Band id="myths" tone="white" title="Beliefs that waste your time">
        <Myths
          items={[
            { said: "Less than an hour isn't worth it", call: "no", truth: "Twenty focused minutes twice a week protects muscle far better than a one-hour plan you skip." },
            { said: "I'll make up for it at the weekend", call: "partly", truth: "That works for exercise. It works badly for food: two big days can undo five careful ones.", source: "weekend" },
            { said: "I have to hit 10,000 steps", call: "no", truth: "About 7,000 already goes with clearly better health. More is fine if you enjoy it.", source: "steps" },
            { said: "Skipping breakfast saves time and calories", call: "partly", truth: "It suits some people. If it ends in biscuits at 11 and a huge lunch, it isn't saving either." },
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <Sources evidence={EVIDENCE} />
      <GoalClosing title="Send us a normal week." body="Tell a coach your hours, commute and travel. They'll show you where the three hours go." next={["You send the message, between two meetings.", "A coach asks about your week, food and health.", "You see where the hours fit, then decide."]} />
    </GoalPage>
  );
}
