import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Camera, Check, Copy, Keyboard, MessageCircle, RotateCcw, ScanBarcode, Search, X } from "lucide-react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { FormScan } from "../app/FormScan.jsx";
import { CycleBand } from "../app/CycleBand.jsx";
import { Key } from "../components/Key.jsx";
import { Stage3D } from "../components/Stage3D.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { PLAY_STORE_URL, whatsappLink } from "../lib/contact.js";
import { PageLink } from "../lib/router.jsx";
import { tapHaptic } from "../lib/haptics.js";
import { useMedia } from "../lib/useMedia.js";
import playBadge from "../assets/brand/google-play-badge.png";
import playQr from "../assets/brand/play-qr.svg";
import "../styles/app-page.css";
import {
  AASHA_SCRIPT,
  FOOD_METHODS,
  PLAN_ROWS,
  RANKS,
  START,
  SYMPTOM_QUESTIONS,
  TARGETS,
  mealKcal,
  riskScores,
} from "../app/data.js";
import { AashaScreen, BodyScreen, CycleScreen, FoodScreen, HabitsScreen, MoveScreen, PlansScreen, StatusBar, TodayScreen } from "../app/screens.jsx";

const PHONE_W = 300;
const PHONE_H = 650;
const METHOD_ICONS = { snap: Camera, barcode: ScanBarcode, search: Search, type: Keyboard, yesterday: Copy };

/* ─── the phone ───────────────────────────────────────────────────────── */
/**
 * A phone you can hold: it leans toward the mouse, lifts when hovered and
 * sinks a little when pressed. `scale` fits it to the space it's given.
 */
function Phone({ scale = 1, children, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(pointer: fine)").matches) return undefined;
    let raf = 0;
    const onMove = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        const y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        el.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <div className="ap-phone-box" style={{ width: PHONE_W * scale, height: PHONE_H * scale }}>
      <div ref={ref} className="ap-phone" style={{ "--ps": scale }} role="group" aria-label={label}>
        <div className="ap-phone__body">
          <div className="ap-phone__screen">
            <StatusBar />
            {children}
          </div>
          <span className="ap-phone__island" aria-hidden="true" />
          <span className="ap-phone__key ap-phone__key--1" aria-hidden="true" />
          <span className="ap-phone__key ap-phone__key--2" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

/* ─── page ────────────────────────────────────────────────────────────── */
const SCREEN_FOR = { hero: "today", today: "today", food: "food", body: "body", cycle: "cycle", move: "move", aasha: "aasha", habits: "habits", plans: "plans" };
// The opening and the closing parts tell their story beside a pinned phone;
// the sections between them each have a place, and a phone, of their own.
const FIRST_SCREENS = ["today"];
const LAST_SCREENS = ["aasha", "habits"];

/** The hills at dusk behind the Move section. */
function Hills() {
  return (
    <svg className="ap-hills" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx="1010" cy="150" r="58" fill="#FFD87A" />
      <path d="M0 250 C150 170 280 190 420 236 C560 280 640 150 800 120 C940 94 1010 190 1130 206 C1260 222 1340 150 1440 168 V420 H0Z" fill="#3458D8" />
      <path d="M0 316 C170 250 300 300 470 290 C650 280 740 214 900 226 C1080 240 1180 306 1300 280 C1370 266 1410 250 1440 252 V420 H0Z" fill="#2643B4" />
      <path d="M0 372 C200 320 360 366 560 352 C760 338 900 300 1080 330 C1230 354 1340 340 1440 322 V420 H0Z" fill="#152B85" />
    </svg>
  );
}
const OBJECT_FOR = { today: "today", food: "food", body: "body", move: "move", habits: "habits" };

/** The pinned column (desktop): the phone, its 3D object, and Aasha when it's her turn. */
function StageColumn({ screens, active, state, asked, screen }) {
  const stage = useRef(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setScale(Math.max(0.6, Math.min(1.08, (height - 24) / PHONE_H, (width * 0.62) / PHONE_W)));
    });
    ro.observe(stage.current);
    return () => ro.disconnect();
  }, []);
  // keep the last screen of this part while another part of the page is active
  const [shown, setShown] = useState(screens[0]);
  if (screens.includes(active) && active !== shown) setShown(active);
  return (
    <div className="ap-stage-col">
      <div className="ap-stage" ref={stage}>
        <Stage3D active={OBJECT_FOR[shown] ?? null} state={state} offset={[-0.92, 0.25, 0]} scale={0.6} className="ap-stage__3d" />
        <div className="ap-stage__phone">
          <Phone scale={scale} label="The Transformica app">
            {screens.map((id) => (
              <div key={id} className="ap-screen" data-on={id === shown} inert={id !== shown} aria-hidden={id !== shown || undefined}>
                {screen(id)}
              </div>
            ))}
          </Phone>
        </div>
        {screens.includes("aasha") && (
          <div className="ap-stage__aasha" data-on={shown === "aasha"} aria-hidden="true">
            <AashaCharacter size={190} mode={asked == null ? "wave" : "talk"} label="" />
          </div>
        )}
      </div>
    </div>
  );
}

export default function AppPage() {
  const wide = useMedia("(min-width: 1000px)");

  // what the phone shows: a small, believable day
  const [kcal, setKcal] = useState(START.kcal);
  const [water, setWater] = useState(START.water);
  const [methodId, setMethodId] = useState("snap");
  const [run, setRun] = useState(0);
  const [added, setAdded] = useState([]);
  const [answers, setAnswers] = useState([null, null, null]);
  const [asked, setAsked] = useState(null);
  const [picks, setPicks] = useState([null, null, null]);
  const [submitted, setSubmitted] = useState(false);
  const [moveP, setMoveP] = useState(0);
  const [stepBonus, setStepBonus] = useState(0);
  const steps = Math.min(TARGETS.steps, Math.round(START.stepsFrom + stepBonus + moveP * (TARGETS.steps - START.stepsFrom)));
  const scores = useMemo(() => riskScores(answers), [answers]);
  const xp = RANKS.start + (submitted ? RANKS.reward : 0);
  // tapping a 3D ring adds to the day: a meal, a glass of water, 1,000 steps
  const ringTap = useCallback((id) => {
    tapHaptic(10);
    if (id === "meal") setKcal((k) => Math.min(TARGETS.kcal, k + 350));
    else if (id === "water") setWater((w) => Math.min(TARGETS.water, Math.round((w + 0.25) * 100) / 100));
    else setStepBonus((b) => b + 1000);
  }, []);
  const sceneState = useMemo(
    () => ({ kcal, water, steps, scores, ranked: xp >= RANKS.next, onRing: ringTap, ringLayout: "column", methodId, foodRun: run }),
    [kcal, water, steps, scores, xp, ringTap, methodId, run],
  );
  const inlineState = useMemo(() => ({ ...sceneState, ringLayout: "row" }), [sceneState]);

  const addGlass = () => {
    tapHaptic(8);
    setWater((w) => Math.min(TARGETS.water, Math.round((w + 0.25) * 100) / 100));
  };
  const pickMethod = (id) => {
    tapHaptic(6);
    setMethodId(id);
    setRun((r) => r + 1);
  };
  const addMeal = (method) => {
    tapHaptic(10);
    setAdded((a) => (a.includes(method.id) ? a : [...a, method.id]));
    setKcal((k) => k + mealKcal(method));
  };
  const answer = (i, yes) => {
    tapHaptic(6);
    setAnswers((a) => a.map((v, j) => (j === i ? yes : v)));
  };
  const ask = (i) => {
    tapHaptic(6);
    setAsked(i);
  };
  const pick = (row, i) => {
    tapHaptic(6);
    setPicks((p) => p.map((v, j) => (j === row ? i : v)));
  };
  const submit = () => {
    tapHaptic(12);
    setSubmitted(true);
  };

  const screen = (id, interactive = true) => {
    switch (id) {
      case "food":
        return <FoodScreen methodId={methodId} kcal={kcal} added={added} onAdd={addMeal} run={run} />;
      case "body":
        return <BodyScreen scores={scores} />;
      case "cycle":
        return <CycleScreen />;
      case "move":
        return <MoveScreen steps={steps} />;
      case "aasha":
        return <AashaScreen asked={asked} onAsk={ask} />;
      case "habits":
        return <HabitsScreen picks={picks} onPick={pick} submitted={submitted} onSubmit={submit} xp={xp} />;
      case "plans":
        return <PlansScreen />;
      default:
        return <TodayScreen kcal={kcal} water={water} steps={steps} onGlass={addGlass} interactive={interactive} />;
    }
  };

  // which section is in the middle of the screen
  const [active, setActive] = useState("hero");
  const blocks = useRef({});
  const register = useCallback((id) => (el) => {
    blocks.current[id] = el;
  }, []);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.dataset.chapter)),
      { rootMargin: "-48% 0px -48% 0px" },
    );
    Object.values(blocks.current).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [wide]);

  // the steps road follows the scroll through the Move section
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = blocks.current.move;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      setMoveP(Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height + vh * 0.2))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const inlineScale = useMemo(() => (typeof window === "undefined" ? 0.9 : Math.min(1, ((window.innerWidth - 48) * 0.86) / PHONE_W)), []);

  const activeScreen = SCREEN_FOR[active] ?? null;
  // Every screen stays mounted (hidden ones too), so replay the meal method
  // (the photo being taken) each time its section comes on screen.
  useEffect(() => {
    if (activeScreen === "food") setRun((r) => r + 1);
  }, [activeScreen]);

  /** On phones every section carries its own phone (and 3D object). A plain
   *  function, not a component, so the phones keep their state between taps. */
  const inline = (id, object) =>
    wide ? null : (
      <div className="ap-inline">
        {object && <Stage3D active={object} state={inlineState} offset={[0, 0, 0]} scale={object === "today" ? 1.2 : 1.45} className="ap-inline__3d" />}
        <Phone scale={inlineScale} label={`The Transformica app: ${id} screen`}>
          {screen(id)}
        </Phone>
      </div>
    );

  const method = FOOD_METHODS.find((m) => m.id === methodId);

  return (
    <div className="ap tx-on-ink">
      <div className="ap-story">
        <div className="ap-col">
          {/* ─── opening ─── */}
          <section className="ap-block ap-hero" data-chapter="hero" ref={register("hero")} aria-labelledby="ap-title">
            <h1 id="ap-title" className="tx-h1">
              Your coach's plan, in{"\u00a0"}your pocket.
            </h1>
            <p className="tx-lede ap-hero__lede">
              Log a meal in seconds, have your reps counted and your form checked, see what your body may be missing and
              ask Aasha anything. All of it built around the plan your coach writes for you.
            </p>
            <div className="ap-hero__actions" id="hero-ctas">
              <Key size="lg" haptic to="fitness-test">
                Take the 2-minute test
              </Key>
              <Key size="lg" variant="ink" href={whatsappLink()} external>
                <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
                Talk to a coach
              </Key>
            </div>
            <div className="ap-get">
              <a className="ap-get__badge" href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">
                <img src={playBadge} alt="Get it on Google Play" width="646" height="250" />
              </a>
              <div className="ap-get__qr">
                <img src={playQr} alt="QR code for the Transformica app on Google Play" width="84" height="84" />
                <span>Scan with your phone's camera to install</span>
              </div>
            </div>
            <p className="ap-hero__note">
              Your first plan starts with a 7-day free trial (one per person, through Google Play).{" "}
              <a href={whatsappLink("Hi Transformica, please tell me when the iPhone app is ready.")} target="_blank" rel="noopener noreferrer">
                iPhone app coming soon: get a message when it's ready
              </a>
              .
            </p>
            {inline("today", "today")}
          </section>

          {/* ─── today ─── */}
          <section className="ap-block" data-chapter="today" ref={register("today")} aria-labelledby="ap-today">
            <h2 id="ap-today" className="tx-h2">
              Three rings. Close one, keep your streak.
            </h2>
            <p className="tx-lede">
              Meals, water and movement sit together on one screen, against the targets your coach set. Close any one of
              them each day to keep your streak going.
            </p>
            <ul className="ap-list">
              <li>Your workout and diet plan, one tap away</li>
              <li>Water reminders at the times you choose, in your own words</li>
              <li>A streak that forgives one missed day a week</li>
            </ul>
            <p className="ap-try">
              <span className="ap-try__dot" aria-hidden="true" />
              <span>Try it: tap a ring to add a meal, a glass of water or 1,000 steps.</span>
            </p>
          </section>
        </div>
        {wide && <StageColumn screens={FIRST_SCREENS} active={activeScreen} state={sceneState} asked={asked} screen={screen} />}
      </div>

      {/* ─── AI form scan ─── */}
      <FormScan register={register("form")} />

      {/* ─── food ─── */}
      <section className="ap-band ap-band--food ap-light" data-chapter="food" ref={register("food")} aria-labelledby="ap-food">
        <div className="ap-band__in">
          <div className="ap-band__copy">
            <h2 id="ap-food" className="tx-h2">
              Log a meal five ways, in seconds.
            </h2>
            <p className="tx-lede">Built for Indian food. Pick a way to log, then tap Add on the phone.</p>
            <div className="ap-methods" role="group" aria-label="Ways to log a meal">
              {FOOD_METHODS.map((m) => {
                const Icon = METHOD_ICONS[m.id];
                return (
                  <button key={m.id} type="button" className="ap-method" aria-pressed={methodId === m.id} onClick={() => pickMethod(m.id)}>
                    <Icon size={18} aria-hidden="true" />
                    {m.label}
                    {added.includes(m.id) && <Check size={15} strokeWidth={3} className="ap-method__done" aria-label="added" />}
                  </button>
                );
              })}
            </div>
            <p className="ap-method-body" aria-live="polite">
              {method.body}
            </p>
            <p className="ap-aside">Plus a recipe library, with calories and protein for every recipe.</p>
          </div>
          {wide ? <StageColumn screens={["food"]} active="food" state={sceneState} asked={asked} screen={screen} /> : inline("food", "food")}
        </div>
      </section>

      {/* ─── body ─── */}
      <section className="ap-band ap-band--body" data-chapter="body" ref={register("body")} aria-labelledby="ap-body">
        <div className="ap-band__in">
          <div className="ap-band__copy">
            <h2 id="ap-body" className="tx-h2">
              Find out what your body may be missing.
            </h2>
            <p className="tx-lede">
              The deficiency detector asks quick yes or no questions and cross-checks 11 nutrients against your answers,
              your diet and your profile.
            </p>
            <div className="ap-quiz">
              {SYMPTOM_QUESTIONS.map((s, i) => (
                <div key={s.q} className="ap-quiz__row">
                  <span>{s.q}</span>
                  <span className="ap-quiz__keys">
                    <button type="button" className="ap-yn" aria-pressed={answers[i] === true} onClick={() => answer(i, true)}>
                      <Check size={15} strokeWidth={3} aria-hidden="true" /> Yes
                    </button>
                    <button type="button" className="ap-yn" aria-pressed={answers[i] === false} onClick={() => answer(i, false)}>
                      <X size={15} strokeWidth={3} aria-hidden="true" /> No
                    </button>
                  </span>
                </div>
              ))}
              {answers.some((a) => a != null) && (
                <button type="button" className="ap-reset" onClick={() => setAnswers([null, null, null])}>
                  <RotateCcw size={14} aria-hidden="true" /> Start again
                </button>
              )}
            </div>
            <p className="ap-caution">An example of how it works. It's screening, not a diagnosis: talk to your doctor about any result.</p>
            <ul className="ap-list">
              <li>Micronutrient check of what you ate today</li>
              <li>Blood report reading: snap your lab report and see it explained</li>
              <li>AI body-fat estimate from a photo</li>
            </ul>
          </div>
          {wide ? <StageColumn screens={["body"]} active="body" state={sceneState} asked={asked} screen={screen} /> : inline("body", "body")}
        </div>
      </section>

      {/* ─── cycle ─── */}
      <section id="cycle" data-chapter="cycle" ref={register("cycle")} aria-labelledby="ap-cycle">
        <CycleBand phone={wide && <Phone scale={0.9} label="The app's Cycle screen">{screen("cycle")}</Phone>}>
          <h2 id="ap-cycle" className="tx-h2">
            Train with your cycle.
          </h2>
          <p className="tx-lede">
            Log your period and the cycle tracker maps the four phases onto your own dates. Then it recommends how hard to
            train each day, and tunes the weights and rests in your workout plan to match.
          </p>
        </CycleBand>
        <div className="cb-more">
          <ul className="ap-list">
            <li>
              <b>Lighter when you need it.</b> 15% lighter weights and 20 seconds more rest on your period, 10% lighter and 15
              seconds more in the luteal phase.
            </li>
            <li>
              <b>Full intensity when energy peaks.</b> The follicular phase and ovulation keep your full weights. You switch
              the tuning on, and you can undo it any time.
            </li>
            <li>
              <b>Your dates, not a textbook's.</b> Phases come from your own cycle and period length, with a 7-day forecast.
            </li>
            <li>
              <b>Care for every phase.</b> Tips on training, recovery and Indian foods, and a period kit with cramp-relief
              stretches.
            </li>
          </ul>
          <p className="ap-aside">
            An example 28-day cycle. Research finds strength changes only a little across the cycle, and differently for every
            woman, so the phase is a starting point and how you feel on the day decides. Predictions aren't contraception.
          </p>
        </div>
      </section>

      {/* ─── move ─── */}
      <section className="ap-band ap-band--move" data-chapter="move" ref={register("move")} aria-labelledby="ap-move">
        <div className="ap-band__pin">
          <Hills />
          <div className="ap-band__in">
            <div className="ap-band__copy">
              <h2 id="ap-move" className="tx-h2">
                Every step, on the road to 10,000.
              </h2>
              <p className="tx-lede">
                Your steps become a walk up the hill, with milestones at 2k, 5k and 7.5k. Keep scrolling and
                watch the day's steps climb.
              </p>
              <ul className="ap-list">
                <li>Track a walk or run live: steps, distance, pace and time</li>
                <li>Workouts with a looping demo for every exercise, women's and men's</li>
              </ul>
            </div>
            {wide ? <StageColumn screens={["move"]} active="move" state={sceneState} asked={asked} screen={screen} /> : inline("move", "move")}
          </div>
        </div>
      </section>

      <div className="ap-story">
        <div className="ap-col">
          {/* ─── aasha ─── */}
          <section className="ap-block" data-chapter="aasha" ref={register("aasha")} aria-labelledby="ap-aasha">
            {!wide && <AashaCharacter size={170} mode="wave" className="ap-aasha-inline" />}
            <h2 id="ap-aasha" className="tx-h2">
              Aasha, your coach between check-ins.
            </h2>
            <p className="tx-lede">
              Ask anything, any time. Aasha answers from your own logs and your plan, and passes anything important to your
              coach.
            </p>
            <p className="ap-try">
              <span className="ap-try__dot" aria-hidden="true" />
              <span>Try asking:</span>
            </p>
            <div className="ap-asks">
              {AASHA_SCRIPT.map((s, i) => (
                <button key={s.q} type="button" className="ap-ask" aria-pressed={asked === i} onClick={() => ask(i)}>
                  {s.q}
                </button>
              ))}
            </div>
            <p className="ap-aside">Example answers. Aasha comes with Pro and Pro Max, and isn't medical advice.</p>
            {inline("aasha")}
          </section>

          {/* ─── habits ─── */}
          <section className="ap-block" data-chapter="habits" ref={register("habits")} aria-labelledby="ap-habits">
            <h2 id="ap-habits" className="tx-h2">
              Stay with it, week after week.
            </h2>
            <p className="tx-lede">
              Short reads and quizzes that move you up the ranks, weekly challenges with other members, and a 30-second
              check-in that tells your coach how the week went.
            </p>
            <ul className="ap-list">
              <li>Learn: 70 short reads and 14 quizzes on training, food and recovery</li>
              <li>Weekly challenges and streaks, with a free freeze each week</li>
              <li>Live classes you can join from the app</li>
            </ul>
            <p className="ap-try">
              <span className="ap-try__dot" aria-hidden="true" />
              <span>Try it: answer the check-in on the phone and watch your rank go up.</span>
            </p>
            {inline("habits", "habits")}
          </section>

        </div>
        {wide && <StageColumn screens={LAST_SCREENS} active={activeScreen} state={sceneState} asked={asked} screen={screen} />}
      </div>

      {/* ─── plans ─── */}
      <section className="ap-band ap-band--plans ap-light" data-chapter="plans" ref={register("plans")} aria-labelledby="ap-plans">
        <div className="ap-band__in">
          <h2 id="ap-plans" className="tx-h2">
            What each plan unlocks.
          </h2>
          <div className="ap-table" role="table" aria-label="What each plan includes in the app">
            <div className="ap-table__row ap-table__head" role="row">
              <span role="columnheader">In the app</span>
              <span role="columnheader">
                Lite<em>₹999 a month</em>
              </span>
              <span role="columnheader">
                Pro<em>₹7,997 for 3 months</em>
              </span>
              <span role="columnheader">
                Pro Max<em>₹8,333 a month</em>
              </span>
            </div>
            {PLAN_ROWS.map((row) => (
              <div key={row.label} className="ap-table__row" role="row">
                <span role="rowheader">{row.label}</span>
                {[row.lite, row.pro, row.max].map((v, i) => (
                  <span key={i} role="cell" className={v === false ? "is-no" : ""}>
                    {v === true ? <Check size={17} strokeWidth={3} aria-label="Included" /> : v === false ? <span aria-label="Not included">–</span> : v}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <p className="ap-aside">
            Your first plan starts with a 7-day free trial, one per person. Pro and Pro Max also come with a 7-day
            money-back guarantee.{" "}
            <PageLink className="tx-link ap-link" to="home" anchor="pricing">
              See the plans in full
            </PageLink>
          </p>
          <div className="ap-hero__actions">
            <Key size="lg" haptic to="fitness-test">
              Take the 2-minute test
            </Key>
            <Key size="lg" variant="light" href={whatsappLink()} external>
              <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
              Talk to a coach
            </Key>
          </div>
        </div>
      </section>

      {/* ─── get the app ─── */}
      <section className="ap-final" aria-labelledby="ap-final-title">
        <AashaCharacter size={150} mode="wave" />
        <h2 id="ap-final-title" className="tx-h2">
          Get the app.
        </h2>
        <p className="tx-lede">On Android now. Your first plan starts with a 7-day free trial.</p>
        <div className="ap-get ap-get--center">
          <a className="ap-get__badge" href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">
            <img src={playBadge} alt="Get it on Google Play" width="646" height="250" />
          </a>
          <div className="ap-get__qr">
            <img src={playQr} alt="QR code for the Transformica app on Google Play" width="84" height="84" />
            <span>Scan with your phone's camera to install</span>
          </div>
        </div>
        <p className="ap-hero__note">
          <a href={whatsappLink("Hi Transformica, please tell me when the iPhone app is ready.")} target="_blank" rel="noopener noreferrer">
            iPhone app coming soon: get a message when it's ready
          </a>
        </p>
      </section>
    </div>
  );
}
