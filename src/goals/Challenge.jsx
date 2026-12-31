import { lazy, useEffect, useMemo, useRef, useState } from "react";
import { CalendarCheck, Camera, Check, ClipboardCheck, Dumbbell, Flag, Pause, PhoneCall, Play, RefreshCw, RotateCcw, Salad, Smartphone, TestTubeDiagonal, Trophy, UserRound, X } from "lucide-react";
import { JoinChallenge, usePhase } from "../components/JoinChallenge.jsx";
import { DATES, KEEP, LEAST_KG, PLACES, PRIZES, PRIZE_TOTAL, WEEKS, isOpen, longDate } from "../data/challenge.js";
import { nutrition } from "../data/foods.js";
import { CHALLENGE, PRO_CARE, inFull, perDay, rupees } from "../data/plans.js";
import hero from "../assets/goals/challenge.webp";
import heroTall from "../assets/goals/challenge-tall.webp";
import photoStill from "../assets/goals/challenge-photo.webp";
import photoTall from "../assets/goals/challenge-photo-tall.webp";
import prizesStill from "../assets/goals/challenge-prizes.webp";
import prizesTall from "../assets/goals/challenge-prizes-tall.webp";
import trackStill from "../assets/goals/challenge-track.webp";
import trackTall from "../assets/goals/challenge-track-tall.webp";
import dayStill from "../assets/goals/pcos-day.webp";
import { DRAWING, prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { PageLink } from "../lib/router.jsx";
import { useInView } from "../lib/useNearViewport.js";
import { Results } from "../sections/Results.jsx";
import { startShape } from "../three/people.js";
import { AppTour } from "./AppTour.jsx";
import { ASKS } from "./asks.js";
import { GoalClosing, MealTable, Nudge } from "./coach.jsx";
import { MoveStage } from "./MoveStage.jsx";
import { withStills } from "./moveStills.js";
import { AskKey, Band, Facts, GoalPage, Pick, Questions, Ref, SceneBox, Slide, Sources, Toggles, useNote } from "./parts.jsx";
import { cite, pick } from "./sources.js";
import "../styles/challenge.css";

const CheckInScene = lazy(() => {
  startShape("woman"); // she loads alongside the scene's code, not after it
  return import("../three/goals/CheckInScene.jsx");
});
const TrackScene = lazy(() => import("../three/goals/TrackScene.jsx"));
const PodiumScene = lazy(() => import("../three/goals/PodiumScene.jsx"));

const SOURCES = pick("deposit", "incentives", "coachApp", "logging", "lift", "pace", "ifct");
const ASK = { message: ASKS.challenge };
const PRICE = rupees(CHALLENGE.price);
const WHO = [{ id: "woman", label: "Woman" }, { id: "man", label: "Man" }];

/* ─── the opening ──────────────────────────────────────────────────────── */
/** Days, hours and minutes until `to`. */
function Countdown({ to, label }) {
  const [now, setNow] = useState(DRAWING ? null : () => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(t);
  }, []);
  const left = now === null ? 0 : Math.max(0, to - now);
  const parts = [["days", Math.floor(left / 864e5)], ["hours", Math.floor(left / 36e5) % 24], ["min", Math.floor(left / 6e4) % 60]];
  return (
    <div className="cc-count" style={now === null ? { visibility: "hidden" } : undefined}>
      <span>{label}</span>
      <ul>
        {parts.map(([unit, n]) => (
          <li key={unit}>
            <b className="tx-num">{String(n).padStart(2, "0")}</b>
            {unit}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The price, on a runner's number. */
function Bib({ phase }) {
  const open = isOpen(phase);
  return (
    <div className="cc-bib">
      <i /><i /><i /><i />
      <p className="cc-bib__top">{open ? "Starts Sunday, 10 January" : phase === "full" ? "All 50 places are taken" : "This round has started"}</p>
      <div className="cc-bib__mid">
        <p className="cc-bib__price">
          <b className="tx-num">{PRICE}</b>
          <span>
            <s className="tx-num" aria-label={`Pro's regular price ${rupees(CHALLENGE.was)}`}>{rupees(CHALLENGE.was)}</s>
            3 months of Pro, about {perDay(CHALLENGE)} a day
          </span>
        </p>
        {open && <Countdown to={DATES.start} label="Joining closes in" />}
      </div>
      <div className="cc-bib__keys" id="hero-ctas">
        <JoinChallenge size="lg" block />
        <AskKey block variant="light" extra="I have a question first:">
          Ask a coach first
        </AskKey>
      </div>
      <p className="cc-bib__foot">{open ? `Only ${PLACES} places at this price` : "Message us and we'll tell you when the next one opens"}</p>
    </div>
  );
}

const STARTS = ["13-week challenge", "Starts 10 January 2027"];

function Opening() {
  const phase = usePhase();
  const [who, setWho] = useState("woman");
  const [photo, setPhoto] = useState(null);
  const [flash, setFlash] = useState(0);
  const shoot = useRef(null);
  const date = useMemo(() => longDate(phase === "before" ? DATES.photos : Date.now()), [phase]);
  const take = () => {
    const url = shoot.current?.();
    if (!url) return;
    tapHaptic(14);
    setFlash((n) => n + 1);
    window.setTimeout(() => setPhoto(url), 260);
  };
  return (
    <header className="gp-hero cc-hero">
      <div className="tx-wrap cc-hero__in">
        <h1 className="tx-h1">
          Lose {LEAST_KG} kg in 13 weeks <em>and get your {PRICE} back.</em>
        </h1>
        <div className="cc-hero__stage">
          <SceneBox
            scene={CheckInScene}
            state={{ who, date, old: false, kg: who === "woman" ? "78.4" : "92.6", arch: STARTS, shoot }}
            poster={[hero, heroTall]}
            label={`A ${who} on a weighing scale at the start line of a running track, holding up a newspaper dated ${date}.`}
            overlay={
              <>
                {flash > 0 && <i key={flash} className="cc-flash" aria-hidden="true" />}
                <div className="cc-shoot">
                  <Pick label="Who's in the photo" options={WHO} value={who} onChange={(v) => { setWho(v); setPhoto(null); }} />
                  <button type="button" className="cc-shutter" onClick={take}>
                    <span aria-hidden="true"><Camera size={24} strokeWidth={2.2} /></span>
                    Take the photo
                  </button>
                </div>
                {photo && (
                  <figure className="cc-print" key={photo.length}>
                    <img src={photo} alt={`The check-in photo: a ${who} holding a newspaper, with the date and the scale's number in view`} />
                    <figcaption>
                      <b>This one counts.</b> The date and the weight are both easy to read.
                    </figcaption>
                    <button type="button" aria-label="Put the photo away" onClick={() => setPhoto(null)}><X size={18} strokeWidth={2.6} /></button>
                  </figure>
                )}
              </>
            }
          />
        </div>
        <Bib phase={phase} />
        <div className="cc-hero__more">
          <p className="gp-hero__lede">
            Three months of Transformica Pro with a coach of your own. You get a diet and workout plan written for you, the app, and a call every
            week. Keep to it for all {WEEKS} weeks, lose {LEAST_KG} kg or more, and we give your {PRICE} back.
          </p>
          <Facts items={["Home or gym workouts, whichever you can do", "Food you already cook", "Prizes for the best transformations"]} />
        </div>
      </div>
    </header>
  );
}

/* ─── thirteen weeks, down the track ───────────────────────────────────── */
const FINISH = "11 April 2027";
const LOST = { food: "a week of meals", train: "the workouts", update: "an update" };
const NEEDS = [...KEEP, { id: "weight", title: "Lose " + LEAST_KG + " kg or more", text: "Between your first check-in and your last." }];
/** "Skip the workouts, or lose less than 10 kg, and" */
const fellShort = (missed) => {
  const skipped = missed.filter((m) => LOST[m.id]).map((m) => LOST[m.id]).join(" or ");
  const light = missed.some((m) => m.id === "weight");
  if (!skipped) return "Lose less than " + LEAST_KG + " kg and";
  return "Skip " + skipped + (light ? ", or lose less than " + LEAST_KG + " kg, and" : " and");
};

const isFlat = (el) => el?.querySelector(".gp-scene__frame")?.dataset.flat === "true";

function Road() {
  const box = useRef(null);
  const inView = useInView(box, "-30% 0px");
  const [week, setWeek] = useState(0);
  const [play, setPlay] = useState(false);
  const [on, setOn] = useState(NEEDS.map((k) => k.id));
  const begun = useRef(false);
  const gets = on.length === NEEDS.length;
  // sets off by itself the first time it's seen
  useEffect(() => {
    if (!inView || begun.current || prefersReducedMotion()) return undefined;
    const t = window.setTimeout(() => {
      begun.current = true;
      if (isFlat(box.current)) setWeek(4); // the week in the picture
      else setPlay(true);
    }, 900);
    return () => window.clearTimeout(t);
  }, [inView]);
  // without 3D there's nobody walking, so the weeks count themselves
  useEffect(() => {
    if (!play || !inView) return undefined;
    const t = window.setInterval(() => {
      if (!isFlat(box.current)) return;
      setWeek((n) => Math.min(WEEKS, n + 1));
    }, 700);
    return () => window.clearInterval(t);
  }, [play, inView]);
  useEffect(() => {
    if (week >= WEEKS) setPlay(false);
  }, [week]);
  const toggle = () => {
    tapHaptic(8);
    begun.current = true;
    if (!play && week >= WEEKS) setWeek(0);
    setPlay(!play);
  };
  const missed = NEEDS.filter((k) => !on.includes(k.id));
  const done = week >= WEEKS;
  return (
    <div className="cc-road" ref={box}>
      <SceneBox
        scene={TrackScene}
        state={{ week, play: play && inView, gets, onWeek: setWeek, finish: FINISH, who: "woman" }}
        poster={[trackStill, trackTall]}
        label={"A woman walks down a floodlit running track with a box for each of the 13 weeks. " + (done ? "She has reached the finish arch." : week + " weeks are done.")}
        className="cc-road__scene"
        overlay={
          <p className="cc-road__cap" data-show={done} data-end={gets} aria-hidden="true">
            {gets ? PRICE + " back" : "No refund this time"}
          </p>
        }
      >
        <div className="cc-road__bar">
          <button type="button" className="cc-play" onClick={toggle} aria-label={play ? "Stop walking" : done ? "Walk it again" : "Walk the 13 weeks"}>
            {play ? <Pause size={22} fill="currentColor" strokeWidth={0} /> : done ? <RotateCcw size={22} strokeWidth={2.6} /> : <Play size={22} fill="currentColor" strokeWidth={0} />}
          </button>
          <Slide
            label="Weeks done"
            value={week}
            min={0}
            max={WEEKS}
            show={week + " of " + WEEKS}
            onChange={(n) => {
              begun.current = true;
              setPlay(false);
              setWeek(n);
            }}
          />
        </div>
      </SceneBox>
      <div className="cc-road__side">
        <Toggles label="What brings your money back" options={NEEDS.map((k) => ({ id: k.id, label: k.title, note: k.text }))} on={on} onChange={setOn} />
        <p className="cc-verdict" data-gets={gets} aria-live="polite">
          {gets ? (
            <>
              <b>All {WEEKS} weeks done and {LEAST_KG} kg down: your {PRICE} comes back.</b> We check your logs, photos and weight on 11 April.
            </>
          ) : (
            <>
              <b>{fellShort(missed)} the {PRICE} stays with us.</b> You still keep your plan, your coach and the
              app for the full 3 months.
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/* ─── what it buys ─────────────────────────────────────────────────────── */
const GETS = [
  [UserRound, "A coach of your own", "One person who knows your food, your week and your health, for all 3 months."],
  [Salad, "A diet plan written for you", "Built on what your kitchen already makes, vegetarian or not."],
  [Dumbbell, "A workout plan that fits", "At home or in a gym, starting from where you are now."],
  [PhoneCall, "A call every week", "Your coach goes through your week with you and fixes what isn't working."],
  [TestTubeDiagonal, "Blood report analysis", "Send a report from your lab and we plan around it. The tests aren't included."],
  [Camera, "A photo check every week", "Send one photo a week. Your coach can see what the scale can't."],
  [RefreshCw, "A new plan if you don't like yours", "Tell us what's wrong and we change it, up to 2 times."],
  [Smartphone, "The whole app", "Everything on Pro is open to you for the 3 months."],
];

/** What Pro usually costs, what you pay, and what it costs you if the money comes back. */
function Costs() {
  const steps = [
    { id: "was", label: "Pro for 3 months, usual price", n: CHALLENGE.was },
    { id: "pay", label: "What you pay to join", n: CHALLENGE.price },
    { id: "end", label: "If you finish and lose " + LEAST_KG + " kg", n: 0 },
  ];
  return (
    <div className="cc-costs">
      <ol>
        {steps.map((s) => (
          <li key={s.id} data-k={s.id}>
            <span className="cc-costs__bar" style={{ "--h": Math.max(0.035, s.n / CHALLENGE.was) }}>
              <b className="tx-num">{rupees(s.n)}</b>
            </span>
            <span>{s.label}</span>
          </li>
        ))}
      </ol>
      <JoinChallenge block size="lg" />
    </div>
  );
}

/* ─── training and food ────────────────────────────────────────────────── */
const KIT = { glow: "#F6B73C", work: "#FF7A45", top: "#F6C445", bottom: "#1B2550", floor: "#DCE9FF", edge: "#AFC8F2", seat: "#E2452F", rim: "#C9DBFA", wall: "#EAF3FF", bag: "#FFFFFF", ball: "#FFFFFF" };
const HOME = [
  { move: "homesquat", name: "Goblet squat", dose: "3 sets of 8 to 12", why: "Hug a full school bag. Sit back, then stand tall." },
  { move: "homerow", name: "Bent-over row", dose: "3 sets of 10 each side", why: "One hand on a chair, the bag in the other." },
  { move: "homehinge", name: "Romanian deadlift", dose: "3 sets of 8 to 12", why: "A filled bottle in each hand. Back flat, bottles close to your legs." },
  { move: "homepress", name: "Overhead press", dose: "3 sets of 8 to 10", why: "The same two bottles, pressed straight up." },
];
const GYM = [
  { move: "gymsquat", name: "Goblet squat", dose: "3 sets of 8 to 12", why: "Hold one dumbbell upright at your chest." },
  { move: "gymrow", name: "One-arm row", dose: "3 sets of 10 each side", why: "Pull the dumbbell to your hip, not your shoulder." },
  { move: "gymhinge", name: "Romanian deadlift", dose: "3 sets of 8 to 12", why: "Push your hips back until your hamstrings stop you." },
  { move: "gympress", name: "Overhead press", dose: "3 sets of 8 to 10", why: "Press both up without leaning back." },
];
const PLACE = { home: { label: "At home", items: HOME, set: "home", say: "at home with a school bag and two bottles" }, gym: { label: "In a gym", items: GYM, set: "gym", say: "in a small gym with dumbbells" } };
const SHOWN = Object.fromEntries(WHO.flatMap(({ id }) => Object.keys(PLACE).map((p) => [id + p, withStills("challenge-" + id, PLACE[p].items)])));

function Training() {
  const note = useNote();
  const [who, setWho] = useState("woman");
  const [place, setPlace] = useState("home");
  const items = SHOWN[who + place];
  return (
    <MoveStage
      items={items}
      who={who}
      colors={KIT}
      set={PLACE[place].set}
      keep
      poster={items[0].still}
      label={"A 3D " + who + " training " + PLACE[place].say + ": " + items.map((m) => m.name.toLowerCase()).join(", ") + ". The muscles that work light up."}
    >
      <div className="cc-picks">
        <Pick
          label="Where you train"
          options={Object.entries(PLACE).map(([id, p]) => ({ id, label: p.label }))}
          value={place}
          onChange={(v) => {
            setPlace(v);
            note("place", v === "home" ? "I'd train at home" : "I'd train in a gym");
          }}
        />
        <Pick label="Who shows the moves" options={WHO} value={who} onChange={setWho} />
      </div>
    </MoveStage>
  );
}

const g = (mix) => nutrition(mix).protein;
const DAYS = {
  veg: { label: "Vegetarian", meals: [
    { dish: "chilla-curd", when: "Breakfast", title: "2 besan chillas with hung curd", tip: "Protein first thing keeps you off the biscuits.", protein: g([["chana-dal", 60], ["hung-curd", 100]]) },
    { dish: "rajma-roti", when: "Lunch", title: "Rajma, 1 roti, salad and 80 g paneer", tip: "Your usual lunch, with the balance shifted.", protein: g([["rajma", 50], ["atta", 30], ["paneer", 80]]) },
    { dish: "chana-chaas", when: "Five o'clock", title: "Roasted chana and a glass of chaas", tip: "In before the craving.", protein: g([["chana", 35], ["curd", 100]]) },
    { dish: "soya-roti", when: "Dinner", title: "Soya bhurji, 1 roti, dal and salad", tip: "Fifteen minutes at the stove.", protein: g([["soya", 35], ["atta", 30], ["moong-dal", 30]]) },
  ] },
  egg: { label: "Eggs and chicken", meals: [
    { dish: "bhurji-roti", when: "Breakfast", title: "3-egg bhurji and 1 roti", tip: "Onion, tomato, green chilli, one teaspoon of oil.", protein: g([["egg", 150], ["atta", 30]]) },
    { dish: "chicken-rice", when: "Lunch", title: "150 g chicken curry, a little rice, salad", tip: "Leave most of the gravy.", protein: g([["chicken-breast", 150], ["rice", 40]]) },
    { dish: "fruit-curd", when: "Five o'clock", title: "A bowl of hung curd with fruit", tip: "For when you want something sweet.", protein: g([["hung-curd", 200]]) },
    { dish: "grilled-fish", when: "Dinner", title: "Grilled fish with vegetables", tip: "Or dal and an omelette on a tired day.", protein: g([["rohu", 180]]) },
  ] },
};

function Food() {
  const note = useNote();
  const [diet, setDiet] = useState("veg");
  const { label, meals } = DAYS[diet];
  return (
    <>
      <Pick
        className="gp-places"
        label="What you eat"
        options={Object.entries(DAYS).map(([id, d]) => ({ id, label: d.label }))}
        value={diet}
        onChange={(v) => {
          setDiet(v);
          note("diet", v === "veg" ? "I'm vegetarian" : "I eat eggs and meat");
        }}
      />
      <MealTable
        items={meals}
        poster={dayStill}
        label={"A " + label.toLowerCase() + " day on a wooden table that turns: " + meals.map((m) => m.title.toLowerCase()).join("; ") + "."}
        note={
          <>
            <b className="tx-num">About {Math.round(meals.reduce((n, m) => n + m.protein, 0))} g of protein in the day.</b> Worked out with India's national
            food tables. <Ref s="ifct" /> It's an example. Your coach sets your own amounts.
          </>
        }
      />
    </>
  );
}

/* ─── the check-in photo ───────────────────────────────────────────────── */
const CHECKS = [
  { id: "paper", label: "That day's newspaper", note: "The front page, with the date easy to read", no: "The date is from last month. Hold up the newspaper from the day you take the photo." },
  { id: "scale", label: "Your weight in view", note: "In this photo or in a second one", no: "We can't see your weight. Send a photo of the scale with you on it." },
  { id: "real", label: "Straight from the camera", note: "No AI, no filters, no body-editing apps", no: "This one's been edited. An AI-made or AI-touched photo costs you any prize." },
];

function PhotoRules() {
  const [on, setOn] = useState(CHECKS.map((c) => c.id));
  const [who, setWho] = useState("man");
  const phase = usePhase();
  const date = useMemo(() => longDate(phase === "before" ? DATES.photos : Date.now()), [phase]);
  const wrong = CHECKS.filter((c) => !on.includes(c.id));
  const old = !on.includes("paper");
  return (
    <div className="cc-check">
      <SceneBox
        scene={CheckInScene}
        state={{ who, date: old ? "Monday, 23 November 2026" : date, old, kg: who === "woman" ? "78.4" : "92.6", scale: on.includes("scale"), edited: !on.includes("real"), arch: STARTS }}
        poster={[photoStill, photoTall]}
        label={"A " + who + " at the start line holding a newspaper. " + (wrong.length ? wrong.map((w) => w.no).join(" ") : "This check-in photo counts.")}
        className="cc-check__scene"
        overlay={
          <p className="cc-stamp" key={wrong.length ? "no" : "yes"} data-ok={!wrong.length} aria-hidden="true">
            {wrong.length ? "Doesn't count" : "Counts"}
          </p>
        }
      />
      <div>
        <Toggles label="What's in the photo" options={CHECKS} on={on} onChange={setOn} />
        <div className="cc-check__say" data-ok={!wrong.length} aria-live="polite">
          {wrong.length ? wrong.map((w) => <p key={w.id}>{w.no}</p>) : <p>This one counts. Your coach can see the day, your weight and you.</p>}
        </div>
        <Pick label="Who's in the photo" options={WHO} value={who} onChange={setWho} />
      </div>
    </div>
  );
}

/* ─── the prizes ───────────────────────────────────────────────────────── */
const WORTH = Object.fromEntries(PRIZES.map((p) => [p.place, rupees(p.worth)]));
const SIDES = [{ id: "woman", label: "Women" }, { id: "man", label: "Men" }];

function Prizes() {
  const [who, setWho] = useState("woman");
  const [at, setAt] = useState(1);
  const choose = (n) => {
    tapHaptic(10);
    setAt(n);
  };
  return (
    <div className="cc-prizes">
      <SceneBox
        scene={PodiumScene}
        state={{ who, pick: at, onPick: choose, prices: WORTH }}
        poster={[prizesStill, prizesTall]}
        label={"A winners' podium with a " + who + " on the top step and a stack of supplements on each: " + PRIZES.map((p) => p.name.toLowerCase() + " prize, worth " + WORTH[p.place]).join("; ") + "."}
        className="cc-prizes__scene"
      />
      <div>
        <Pick label="Which winners" options={SIDES} value={who} onChange={setWho} />
        <ol className="cc-ranks">
          {PRIZES.map((p) => (
            <li key={p.place}>
              <button type="button" aria-pressed={at === p.place} onClick={() => choose(p.place)}>
                <span aria-hidden="true">{p.place}</span>
                <span>
                  {p.name} prize, {who === "woman" ? "women" : "men"}
                  <span>
                    <b className="tx-num">{WORTH[p.place]}</b> supplement stack
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <h3 className="tx-h3">To be in the running</h3>
        <ul className="cc-ticks">
          <li><Check size={20} strokeWidth={2.8} aria-hidden="true" />Lose {LEAST_KG} kg or more between your first and last check-in</li>
          <li><Check size={20} strokeWidth={2.8} aria-hidden="true" />Send every check-in photo by the rules above</li>
          <li><Check size={20} strokeWidth={2.8} aria-hidden="true" />Pass the check for AI-made and edited photos</li>
        </ul>
      </div>
    </div>
  );
}

/* ─── the dates ────────────────────────────────────────────────────────── */
const WHEN = [
  { icon: Flag, when: "Now", title: "Join", text: "Pay " + PRICE + ", then tell your coach about your food, your week and your health on WhatsApp." },
  { icon: Camera, when: "3 to 9 January", title: "First check-in photo", text: "You, that day's newspaper and your weight. Your coach writes your plan the same week." },
  { icon: CalendarCheck, when: "Sunday, 10 January", title: "Week 1 begins", text: "Everyone starts on the same day." },
  { icon: PhoneCall, when: "Every week", title: "Update, photo, call", text: "Send your weight and a photo. Your coach calls, and changes whatever isn't working." },
  { icon: ClipboardCheck, when: "Sunday, 11 April", title: "We check the results", text: "Final photos, weights and logs. If you kept to the plan and lost " + LEAST_KG + " kg or more, your " + PRICE + " is on its way back." },
  { icon: Trophy, when: "Thursday, 15 April", title: "Winners announced", text: "Three women and three men." },
];

function Dates() {
  const phase = usePhase();
  return (
    <div className="gp-with">
      <ol className="gp-path">
        {WHEN.map((s) => (
          <li key={s.title}>
            <span className="gp-path__icon" aria-hidden="true"><s.icon size={24} strokeWidth={1.9} /></span>
            <span className="gp-path__when">{s.when}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
      <aside className="cc-own cc-dates__bib">
        <Bib phase={phase} />
      </aside>
    </div>
  );
}

/* ─── the rules ────────────────────────────────────────────────────────── */
const RULES = [
  { t: "Joining", list: [PRICE + " covers Transformica Pro for 3 months. There are " + PLACES + " places at this price.", "You need to be 18 or older, with " + LEAST_KG + " kg or more to lose. The app needs an Android phone.", "Send your first check-in photo between 3 and 9 January. The challenge starts on 10 January."] },
  { t: "Every week", list: KEEP.map((k) => k.title + ". " + k.text) },
  { t: "Getting your " + PRICE + " back", list: ["Do the three weekly things for all " + WEEKS + " weeks.", "Lose " + LEAST_KG + " kg or more between your first and last check-in.", "We check your records on 11 April. The money goes back the way you paid, 7 to 14 working days after that.", "The 7-day money-back guarantee on our other plans doesn't cover the challenge."] },
  { t: "Prizes", list: ["The best three transformations among women, and the best three among men, win supplement stacks worth " + PRIZES.map((p) => rupees(p.worth)).join(" / ") + ". Winners are announced on 15 April.", "You need to lose " + LEAST_KG + " kg or more to win one.", "Final photos go through a check on our server for AI. If a photo was made or changed with AI, you can't claim a prize. Keep the original file from your phone in case we ask for it."] },
];

const FAQS = [
  { q: "Do I really get the full " + PRICE + " back?", a: "Yes, all of it, if you do two things. Keep to your plan for all 13 weeks: log your meals at least 6 days a week, do the workouts your coach planned, and send your weekly weight and photo. And lose " + LEAST_KG + " kg or more between your first and last check-in. We check both on 11 April." },
  { q: "What if I lose 8 or 9 kg?", a: "Then the " + PRICE + " doesn't come back, and you can't win a prize. You've still had everything in Pro for 3 months at the challenge price." },
  { q: "What if I fall ill or have to travel?", a: "Tell your coach that week. They change the plan to what you can do, and you follow the new one. You also have one day a week when you don't need to log." },
  { q: "Do I need a gym?", a: "No. Tell us what you have. Your coach can plan the 13 weeks with a school bag, two water bottles and a chair." },
  { q: "Are blood tests included?", a: "No. None of our plans include the tests. If you send a recent report from your own lab, your coach analyses it and plans around what it shows." },
  { q: "I have thyroid, PCOS, diabetes or another condition. Can I join?", a: "Message a coach before you pay. The challenge runs on Pro, which isn't planned around a medical condition. " + PRO_CARE.name + " is, and costs " + inFull(PRO_CARE) + "." },
  { q: "I'm pregnant or breastfeeding. Can I join?", a: "Not while you're pregnant, because this challenge is about losing weight. If you're breastfeeding, talk to a coach first. You need more food than usual, and the plan has to allow for that." },
  { q: "Is it safe to lose " + LEAST_KG + " kg in 13 weeks?", a: "For someone with that much to lose, yes. It works out at about 0.8 kg a week, and the NHS advises 0.5 to 1 kg. Our members lose about 8 kg in 12 weeks on average, so 10 kg is a stretch and not everyone will get there. If you don't have 10 kg to lose, this isn't the right plan for you. Pro is the same coaching without the target.", from: cite(["pace", "NHS, UK"]) },
  { q: "Why a newspaper?", a: "It proves which day the photo was taken. The date on a phone can be changed. Tomorrow's front page can't be printed today." },
  { q: "Who sees my photos?", a: "Your coach, and whoever checks the results. We show a photo on our website only if you agree in writing." },
  { q: "Does it work on an iPhone?", a: "The app is on Android for now, and your meals and workouts are logged there. If you use an iPhone, message us before you pay." },
  { q: "Is there a 7-day money-back guarantee?", a: "Not on the challenge. The way to get your money back here is to keep to your plan and lose " + LEAST_KG + " kg or more. Pro, Pro Care and Pro Max have the 7-day guarantee at their usual prices." },
];

const EVIDENCE = [
  { sure: 1, source: "deposit", claim: "Money you could lose keeps you going", detail: "57 people tried to lose weight for 16 weeks. Those who put down their own money lost 6.4 kg on average. Those who only came for monthly weigh-ins lost 1.8 kg.", so: "your " + PRICE + " is on the line, and it comes back if you keep to the plan and lose " + LEAST_KG + " kg." },
  { sure: 2, source: "incentives", claim: "The money helps while it lasts", detail: "In 29 studies, rewards added a little extra weight loss, and the effect faded once they stopped.", so: "your coach uses the 13 weeks to build meals and workouts you can keep." },
  { sure: 2, source: "coachApp", claim: "A coach and an app work better together", detail: "In 14 studies with 2,478 people, having both led to about 2 kg more weight loss than the comparison groups.", so: "you log in the app, and your coach reads it before every call." },
  { sure: 1, source: "logging", claim: "People who log often lose more", detail: "Among 142 people, those who lost at least 5% of their weight logged more times a day than those who didn't.", so: "logging counts towards your money back." },
  { sure: 3, source: "lift", claim: "Lifting protects muscle", detail: "Pooled trials show strength training keeps muscle and adds to fat loss during a diet.", so: "everyone gets strength work, at home or in a gym." },
];

export default function Challenge() {
  return (
    <GoalPage theme="challenge" sources={SOURCES} ask={ASK}>
      <Opening />

      <Band id="back" tone="ink" title={"Three things a week, " + LEAST_KG + " kg by the finish."} lede={"Do both and your " + PRICE + " comes back. Walk the 13 weeks, switch one off and see what happens at the finish."}>
        <Road />
        <p className="cc-proof">
          Putting your own money on it helps. In a 16-week trial, people who did lost <b className="tx-num">6.4 kg</b> on average. People who only had
          monthly weigh-ins lost <b className="tx-num">1.8 kg</b>. <Ref s="deposit" />
        </p>
      </Band>

      <Band id="get" tone="white" title={"Everything in Pro, for " + PRICE} lede="It's the same plan and the same coaches our Pro members have.">
        <div className="cc-get">
          <ul>
            {GETS.map(([Icon, title, text]) => (
              <li key={title}>
                <Icon size={25} strokeWidth={1.9} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
          <div className="cc-own"><Costs /></div>
        </div>
      </Band>

      <Band id="app" tone="sky" title="The app you'll do it in" lede="These are the app's own screens, and they work. Pick a part and try it.">
        <AppTour />
      </Band>

      <Band id="train" tone="white" title="No gym? You get home workouts." lede="Your coach plans around the place and the kit you have. Here's a session both ways.">
        <Training />
      </Band>

      <Band id="food" tone="tint" title="Food your kitchen already makes" lede="No imported anything. Your coach starts from what you eat now and changes the amounts.">
        <Food />
        <Nudge say="Here's what I usually eat in a day:" cta="Ask about your food">
          Not sure your food fits? Send a coach a normal day and ask.
        </Nudge>
      </Band>

      <Band id="photo" tone="white" title={<>How to take a <span className="cc-nb">check-in</span> photo that counts</>} lede="Real transformations deserve proof. Switch each one off to see what gets a photo turned down.">
        <PhotoRules />
      </Band>

      <Band id="prizes" tone="ink" title={"Six prizes, worth " + rupees(PRIZE_TOTAL) + " in all"} lede="The three best transformations among women and the three best among men. Tap a step to see its prize.">
        <Prizes />
      </Band>

      <Results />

      <Band id="dates" tone="tint" title="The dates that matter">
        <Dates />
      </Band>

      <Band id="rules" tone="white" title="The rules, in full">
        <div className="cc-rules">
          {RULES.map((r) => (
            <section key={r.t}>
              <h3 className="tx-h3">{r.t}</h3>
              <ul>{r.list.map((x) => <li key={x}>{x}</li>)}</ul>
            </section>
          ))}
        </div>
        <p className="gp-small">
          These are also in our <PageLink to="terms" anchor="challenge">terms</PageLink>.
        </p>
      </Band>

      <Questions items={FAQS} />
      <Sources checked="31 December 2026" evidence={EVIDENCE} />
      <GoalClosing
        title="See you at the start line."
        body="Send this message and a coach takes it from there. Ask anything first, there's no pressure to pay."
        next={["You send the message.", "A coach answers your questions and helps you join.", "You take your first check-in photo between 3 and 9 January."]}
      />
    </GoalPage>
  );
}
