import { lazy, useCallback, useEffect, useRef, useState } from "react";
import { ClipboardList, Dumbbell, MessageCircle, Ruler, Salad, SkipForward, Undo2 } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/building-muscle.webp";
import posterTall from "../assets/goals/building-muscle-tall.webp";
import barStill from "../assets/goals/muscle-bar.webp";
import fibreStill from "../assets/goals/muscle-fibre.webp";
import mealStill from "../assets/goals/muscle-meals.webp";
import moveStill from "../assets/goals/muscle-move.webp";
import moveManStill from "../assets/goals/muscle-move-man.webp";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { PageLink } from "../lib/router.jsx";
import { ASKS } from "./asks.js";
import { GoalClosing, MealTable, Nudge, Voice, WithCoach } from "./coach.jsx";
import { MoveStage } from "./MoveStage.jsx";
import { withStills } from "./moveStills.js";
import { Band, GoalHero, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Slide, Sources, Toggles, useGlide, useNote } from "./parts.jsx";
import { cite, pick } from "./sources.js";

const GrowScene = lazy(() => import("../three/goals/GrowScene.jsx"));
const FibreScene = lazy(() => import("../three/goals/FibreScene.jsx"));
const BarScene = lazy(() => import("../three/goals/BarScene.jsx"));
const SOURCES = pick("grow585", "acsm", "volume", "failure", "rest", "loads", "womenGrow", "eatGrow", "build", "surplus", "vegan", "awake", "cardioLift", "breakLift", "memory", "creatine", "ifct");
const ASK = { message: ASKS["building-muscle"] };
const PEOPLE = [{ id: "man", label: "Man" }, { id: "woman", label: "Woman" }];
const EMBER = { glow: "#FF6A3D", rim: "#9FC4FF" };

/* ─── twelve weeks on one body ─────────────────────────────────────────── */
const GAIN = 18.9; // % the biceps grew on average in 12 weeks (grow585)
const DARK = { ...EMBER, top: "#3C4260", bottom: "#1B1F33", edge: "#4A4F66" };
const LIFTS = {
  curl: { label: "Curl", what: "biceps, on average" },
  press: { label: "Press", what: "Chest, shoulders, triceps" },
  squat: { label: "Squat", what: "Thighs and hips" },
};
const STAGES = [
  [0, "Day one. We write down what you can lift today."],
  [1, "Your weights climb first. Most of that is your body learning the lift."],
  [5, "The tape measure starts to move."],
  [9, "Sleeves feel tighter. Other people start to notice."],
  [12, "Twelve weeks in. We measure again and plan the next twelve."],
];

function GrowStage() {
  const note = useNote();
  const [week, setWeek] = useState(12);
  const [move, setMove] = useState("curl");
  const [who, setWho] = useState("man");
  const pct = Math.round((GAIN * week) / 12);
  const say = STAGES.filter(([w]) => week >= w).pop()[1];
  return (
    <SceneBox
      scene={GrowScene}
      state={{ move, week, who, colors: DARK }}
      poster={[poster, posterTall]}
      label={`A 3D ${who} lifting, half of the body opened up to show muscle over bone. At week ${week} of 12 the muscle is ${week ? "visibly fuller than on day one" : "as it was on day one"}.`}
      className="gp-grow"
      overlay={
        <>
          <p className="gp-grow__tag" aria-live="polite">
            <b className="tx-num">{move === "curl" ? `+${pct}%` : `Week ${week}`}</b>
            <span>{LIFTS[move].what}</span>
          </p>
          <Pick className="gp-swap" label="Whose body" options={PEOPLE} value={who} onChange={setWho} />
        </>
      }
    >
      <div className="gp-dock">
        <Slide label="Weeks of lifting" value={week} min={0} max={12} onChange={setWeek} show={week ? `Week ${week}` : "Day one"} />
        <p className="gp-grow__say">{say}</p>
        <Pick
          label="Exercise"
          options={Object.entries(LIFTS).map(([id, l]) => ({ id, label: l.label }))}
          value={move}
          onChange={(v) => {
            setMove(v);
            note("lift", `I'd like to grow: ${{ curl: "arms", press: "chest and shoulders", squat: "legs" }[v]}`);
          }}
        />
      </div>
    </SceneBox>
  );
}

/* ─── add a little, again and again ────────────────────────────────────── */
const SESSIONS = 24; // two a week for twelve weeks
const LOW = 8;
const HIGH = 12;
const JUMP = 2.5; // kg, the smallest pair of plates in most gyms
const BENCH = { ...EMBER, work: "#FF6A3D", top: "#4B5480", bottom: "#1B1F33", floor: "#23242E", frame: "#3A3E50", pad: "#14151C" };
/** Session by session: one more rep each time, and at twelve a little more weight and back to eight. */
const ladder = (start) => Array.from({ length: SESSIONS }, (_, i) => ({ kg: start + Math.floor(i / 5) * JUMP, reps: LOW + (i % 5) }));
const kilos = (n) => `${n} kg`;

function Ladder() {
  const note = useNote();
  const [start, setStart] = useState(40);
  const [at, setAt] = useState(0);
  const [play, setPlay] = useState(false);
  const [who, setWho] = useState("man");
  const rep = useRef(null);
  const count = useCallback((n) => {
    if (rep.current) rep.current.textContent = n;
  }, []);
  const steps = ladder(start);
  const now = steps[at];
  const next = steps[at + 1];
  const last = steps[SESSIONS - 1];
  useEffect(() => {
    if (!play) return undefined;
    if (at >= SESSIONS - 1) {
      setPlay(false);
      return undefined;
    }
    const t = window.setTimeout(() => setAt(at + 1), 320);
    return () => window.clearTimeout(t);
  }, [play, at]);
  const top = last.kg;
  const say = !next
    ? `Twelve weeks later you lift ${kilos(last.kg - start)} more than on day one, for more reps.`
    : next.kg > now.kg
      ? `Twelve reps done with good form. Next time: ${kilos(next.kg)}, back to eight.`
      : `Next time, the same weight and one more rep.`;
  return (
    <div className="gp-meals gp-bar">
      <SceneBox
        scene={BarScene}
        state={{ kg: now.kg, reps: now.reps, count, who, colors: BENCH }}
        poster={barStill}
        label={`A 3D ${who} on a bench, pressing a bar of ${now.kg} kilos for ${now.reps} reps. The working muscles light up.`}
        overlay={
          <>
            <p className="gp-bar__rep" aria-hidden="true">
              <b className="tx-num" ref={rep}>
                0
              </b>
              <span className="tx-num">of {now.reps} reps</span>
            </p>
            <Pick className="gp-swap gp-swap--day" label="Who lifts" options={PEOPLE} value={who} onChange={setWho} />
          </>
        }
      />
      <div>
        <Pick
          label="Your first working weight"
          options={[{ id: 20, label: "Empty bar" }, { id: 40, label: "40 kg" }, { id: 60, label: "60 kg" }]}
          value={start}
          onChange={(v) => {
            setStart(v);
            setAt(0);
            setPlay(false);
            note("bench", `I can press about ${v === 20 ? "an empty bar" : kilos(v)} for eight`);
          }}
        />
        <p className="gp-bar__now" aria-live="polite">
          <b className="tx-num">{kilos(now.kg)}</b>
          <span className="tx-num">
            3 sets of {now.reps}
            <small>
              Session {at + 1} of {SESSIONS}
            </small>
          </span>
        </p>
        <ol className="gp-bar__chart" aria-label="Weight on the bar, session by session">
          {steps.map((s, i) => (
            <li key={i} data-on={i <= at} data-up={i > 0 && s.kg > steps[i - 1].kg}>
              <button type="button" aria-label={`Session ${i + 1}: ${s.kg} kg, 3 sets of ${s.reps}`} aria-current={i === at} onClick={() => { setPlay(false); setAt(i); }}>
                <i style={{ height: `${26 + ((s.kg - start) / (top - start)) * 50 + (s.reps - LOW) * 5}%` }} />
              </button>
            </li>
          ))}
        </ol>
        <p className="gp-say">{say}</p>
        <div className="gp-bar__keys">
          {next ? (
            <>
              <Key haptic onClick={() => { setPlay(false); setAt(at + 1); }}>
                <Dumbbell size={20} aria-hidden="true" />
                Do the next session
              </Key>
              <Key variant="light" haptic onClick={() => (prefersReducedMotion() ? setAt(SESSIONS - 1) : setPlay(true))}>
                <SkipForward size={19} aria-hidden="true" />
                Play 12 weeks
              </Key>
            </>
          ) : (
            <Key variant="light" haptic onClick={() => setAt(0)}>
              <Undo2 size={19} aria-hidden="true" />
              Back to day one
            </Key>
          )}
        </div>
        <p className="gp-small">
          A typical beginner's ladder, drawn as if every session goes to plan. Some won't. That's when your coach changes the reps, the weight or
          the exercise.
        </p>
      </div>
    </div>
  );
}

/* ─── inside the muscle ────────────────────────────────────────────────── */
const LEVELS = [
  { id: 0, label: "Muscle", title: "Your biceps is a rope of ropes.", text: "Hundreds of thousands of fibres, tied into bundles and fed by their own blood vessels. When you lift, they all pull the same way." },
  { id: 1, label: "Bundle", title: "Each bundle holds a crowd of fibres.", text: "Light weights wake up some of them. The heavy ones, or the last hard reps of a light set, call in the rest." },
  { id: 2, label: "Fibre", title: "One fibre is one long cell.", text: "Thinner than a hair, and several centimetres long. You don't grow many new ones. You make the ones you have thicker." },
  { id: 3, label: "Threads", title: "This is where growth happens.", text: "Threads of protein slide past each other to pull. After hard sets the cell builds more of them, out of the protein you eat." },
];
const NEEDS = [
  { id: "lift", label: "Lift", note: "Hard sets, two or three days a week" },
  { id: "eat", label: "Eat", note: "1.6 g of protein per kilo of body weight" },
  { id: "sleep", label: "Sleep", note: "Seven hours or more" },
];
function verdict(on) {
  const [lift, eat, sleep] = ["lift", "eat", "sleep"].map((k) => on.includes(k));
  if (lift && eat && sleep) return [<><b>That's the whole recipe.</b> In 74 trials, people who trained and ate at least 1.6 g of protein per kilo gained the most lean mass. </>, "eatGrow"];
  if (lift && eat) return [<><b>Good, but short on sleep.</b> After one night without sleep, muscle built protein 18% slower the next day. </>, "awake"];
  if (lift && sleep) return [<><b>The signal is there. The bricks aren't.</b> Without enough protein, a hard session builds less than it could. </>, "eatGrow"];
  if (lift) return [<><b>A signal with nothing to build from.</b> Add protein and sleep, and the same session does more. </>, null];
  if (eat || sleep) return [<><b>Nothing has asked it to grow.</b> Protein and sleep build very little by themselves. Lifting gives the order. </>, null];
  return [<><b>Nothing happens yet.</b> Switch on lifting, then food, then sleep, and watch the fibre fill out. </>, null];
}

function Inside() {
  const [level, setLevel] = useState(2);
  const [on, setOn] = useState(["lift", "eat"]);
  const cur = LEVELS[level];
  const [words, ref] = verdict(on);
  return (
    <div className="gp-inside">
      <SceneBox
        scene={FibreScene}
        state={{ level, lift: on.includes("lift"), eat: on.includes("eat"), sleep: on.includes("sleep"), colors: EMBER }}
        poster={fibreStill}
        label={`A cut muscle in 3D that opens like a telescope, from the whole muscle to its threads. Showing: ${cur.label.toLowerCase()}.`}
        className="gp-inside__box"
      >
        <div className="gp-dock">
          <Pick label="How close to look" options={LEVELS} value={level} onChange={setLevel} />
        </div>
      </SceneBox>
      <div>
        <div className="gp-inside__what" key={level}>
          <h3 className="tx-h3">{cur.title}</h3>
          <p>{cur.text}</p>
        </div>
        <Toggles label="What the muscle gets" options={NEEDS} on={on} onChange={setOn} />
        <p className="gp-say gp-inside__say" aria-live="polite">
          {words}
          {ref && <Ref s={ref} />}
        </p>
      </div>
    </div>
  );
}

/* ─── the same sets, shared out ────────────────────────────────────────── */
const GROUPS = [
  { id: "push", label: "Chest, shoulders, triceps" },
  { id: "pull", label: "Back and biceps" },
  { id: "legs", label: "Thighs" },
  { id: "hips", label: "Hips and hamstrings" },
];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// sets for [push, pull, legs, hips] on each day; every week adds up to 12 of each
const SPLITS = {
  2: { 0: [6, 6, 6, 6], 3: [6, 6, 6, 6] },
  3: { 0: [4, 4, 4, 4], 2: [4, 4, 4, 4], 4: [4, 4, 4, 4] },
  4: { 0: [6, 6, 0, 0], 1: [0, 0, 6, 6], 3: [6, 6, 0, 0], 4: [0, 0, 6, 6] },
  5: { 0: [6, 0, 4, 0], 1: [0, 6, 0, 4], 2: [6, 0, 0, 4], 4: [0, 6, 4, 0], 5: [0, 0, 4, 4] },
};
const PER_WEEK = 12;
for (const [k, s] of Object.entries(SPLITS)) for (const g of [0, 1, 2, 3]) if (Object.values(s).reduce((n, d) => n + d[g], 0) !== PER_WEEK) throw new Error(`${k} days: group ${g} isn't ${PER_WEEK} sets`);
/** Where each of the 48 sets sits: its day, and how far up. */
function shareOut(split) {
  const out = GROUPS.map(() => []);
  for (const [day, sets] of Object.entries(split)) {
    let up = 0;
    sets.forEach((n, g) => {
      for (let i = 0; i < n; i++) out[g].push({ day: Number(day), up: up++ });
    });
  }
  return out.flatMap((list, g) => list.map((p, i) => ({ ...p, g, key: `${g}-${i}` })));
}
const minutes = (sets) => Math.round((sets * 2.5 + 10) / 5) * 5; // a set, 90 seconds of rest, and ten minutes to warm up

function Split() {
  const note = useNote();
  const [days, setDays] = useState(3);
  const split = SPLITS[days];
  const blocks = shareOut(split);
  const longest = Math.max(...Object.values(split).map((d) => d.reduce((a, b) => a + b, 0)));
  return (
    <div className="gp-share">
      <Pick
        label="Days you can train"
        options={[2, 3, 4, 5].map((n) => ({ id: n, label: `${n} days` }))}
        value={days}
        onChange={(v) => {
          setDays(v);
          note("days", `I can train ${v} days a week`);
        }}
      />
      <ul className="gp-share__key">
        {GROUPS.map((g, i) => (
          <li key={g.id} data-g={i}>
            {g.label}
          </li>
        ))}
      </ul>
      <div className="gp-share__week" role="img" aria-label={`${days} sessions a week of about ${minutes(longest)} minutes. Each muscle group gets ${PER_WEEK} sets in the week.`}>
        {blocks.map((b, i) => (
          <i key={b.key} data-g={b.g} style={{ "--day": b.day, "--up": b.up, transitionDelay: `${(i % 12) * 14}ms` }} />
        ))}
        {DAYS.map((d, i) => {
          const sets = split[i]?.reduce((a, b) => a + b, 0) ?? 0;
          return (
            <span key={d} data-on={sets > 0} style={{ "--day": i }}>
              {d}
              <small className="tx-num">{sets ? `${minutes(sets)} min` : "Rest"}</small>
            </span>
          );
        })}
      </div>
      <p className="gp-say" aria-live="polite">
        <b>
          {days} sessions of about {minutes(longest)} minutes.
        </b>{" "}
        Every muscle still gets {PER_WEEK} hard sets. Guidelines say at least 10 a week, <Ref s="acsm" /> and spreading them over more days
        made almost no difference to size. <Ref s="volume" /> So choose the week you'll keep.
      </p>
    </div>
  );
}

/* ─── reps left in the tank ────────────────────────────────────────────── */
const FULL = 12; // the reps this weight allows
function Tank() {
  const [left, setLeft] = useState(2);
  const done = FULL - left;
  const say =
    left === 0
      ? ["To the very last rep.", "It works, and it's tiring. Keep it for the last set of a small exercise, such as curls."]
      : left <= 3
        ? ["This is where most sets should end.", "Hard enough to grow, with enough left for the next set and good form."]
        : ["Good practice, light work.", "You get better at the lift. For size, most sets need to finish closer to the limit."];
  return (
    <div className="gp-tank">
      <h3 className="tx-h3">How hard is hard enough?</h3>
      <Slide label="Reps you could still do" value={left} min={0} max={6} onChange={setLeft} show={left ? `${left} left` : "None left"} />
      <ol className="gp-tank__reps" role="img" aria-label={`A set of ${done} reps, with ${left} left in the tank. Each rep is slower than the one before.`}>
        {Array.from({ length: FULL }, (_, i) => (
          <li key={i} data-on={i < done} data-hard={i >= FULL - 4}>
            <i style={{ height: `${22 + 78 * (i / (FULL - 1)) ** 2.4}%` }} />
            <span className="tx-num">{i + 1}</span>
          </li>
        ))}
      </ol>
      <p className="gp-tank__axis">Taller bars are slower reps</p>
      <p className="gp-say" aria-live="polite">
        <b>{say[0]}</b> {say[1]} <Ref s="failure" />
      </p>
    </div>
  );
}

/* ─── the session ──────────────────────────────────────────────────────── */
const GYM = { glow: "#FF6A3D", work: "#FF6A3D", top: "#8E9BD6", bottom: "#1F2440", floor: "#F6E3D8", edge: "#E9C6B2", seat: "#3A4066", rim: "#FFE3D3", iron: "#23263A", frame: "#3A3E50", ball: "#F2A33A" };
const MOVES = [
  { move: "gymbench", name: "Dumbbell bench press", dose: "3 sets of 8 to 12", why: "Lower for two seconds. Elbows a little below your shoulders." },
  { move: "gymrow", name: "One-arm row", dose: "3 sets of 10 each side", why: "Pull the elbow to your hip. Your back does the work, the arm follows." },
  { move: "gymsquat", name: "Goblet squat", dose: "3 sets of 8 to 12", why: "Hold the weight close. Sit between your heels." },
  { move: "gymhinge", name: "Romanian deadlift", dose: "3 sets of 8 to 12", why: "Push your hips back until the back of your thighs pulls tight." },
  { move: "gympress", name: "Shoulder press", dose: "2 sets of 8 to 12", why: "Ribs down, and finish with your arms by your ears." },
  { move: "gymcurl", name: "Dumbbell curl", dose: "2 sets of 10 to 15", why: "Elbows stay by your side. No swinging." },
];
const SHOWN = { man: withStills("muscle-man", MOVES), woman: withStills("muscle-woman", MOVES) };

function Session() {
  const [who, setWho] = useState("man");
  return (
    <MoveStage items={SHOWN[who]} who={who} colors={GYM} set="gym" poster={who === "man" ? moveManStill : moveStill} label={`A 3D ${who} showing the session: ${MOVES.map((m) => m.name.toLowerCase()).join(", ")}. The muscles that work light up.`}>
      <Pick className="gp-stage__who" label="Who shows the moves" options={PEOPLE} value={who} onChange={setWho} />
    </MoveStage>
  );
}

/* ─── a day that feeds it ──────────────────────────────────────────────── */
const p = (mix) => nutrition(mix).protein;
const PLATES = {
  veg: { label: "Vegetarian", meals: [
    { dish: "chilla-curd", when: "Breakfast", title: "2 moong chillas with curd", protein: p([["moong-dal", 70], ["curd", 150]]), tip: "Soak the dal at night, grind it in the morning." },
    { dish: "rajma-roti", when: "Lunch", title: "Rajma, 2 rotis and curd", protein: p([["rajma", 70], ["atta", 60], ["curd", 100]]), tip: "Two katoris of rajma. That's the point of the meal." },
    { dish: "fruit-curd", when: "After training", title: "Hung curd, fruit and almonds", protein: p([["hung-curd", 200], ["almonds", 15]]), tip: "Strained curd has over twice the protein of plain." },
    { dish: "soya-roti", when: "Dinner", title: "Soya curry with 2 rotis", protein: p([["soya", 50], ["atta", 60]]), tip: "Squeeze the chunks well, so they take the masala." },
  ] },
  egg: { label: "With eggs", meals: [
    { dish: "bhurji-toast", when: "Breakfast", title: "3-egg bhurji on toast", protein: p([["egg", 150], ["bread", 60]]), tip: "Whole eggs. The yolk is part of the food." },
    { dish: "thali", when: "Lunch", title: "Dal, sabzi, 2 rotis and curd", protein: p([["toor-dal", 50], ["atta", 60], ["curd", 150]]), tip: "Thick dal, a full bowl." },
    { dish: "milk-almonds", when: "After training", title: "Two glasses of milk and almonds", protein: p([["milk-toned", 500], ["almonds", 20]]), tip: "Easy calories if you struggle to eat enough." },
    { dish: "egg-curry", when: "Dinner", title: "3-egg curry with 2 rotis", protein: p([["egg", 150], ["atta", 60]]), tip: "Swap it for paneer when you're bored of eggs." },
  ] },
  non: { label: "Non-veg", meals: [
    { dish: "eggs-chana", when: "Breakfast", title: "2 eggs and a bowl of chana", protein: p([["egg", 100], ["chana", 40]]), tip: "Boil both the night before." },
    { dish: "chicken-rice", when: "Lunch", title: "Chicken curry with rice", protein: p([["chicken-breast", 150], ["rice", 70]]), tip: "Rice is fine. It fuels the evening session." },
    { dish: "sprouts", when: "After training", title: "Sprouts chaat", protein: p([["moong", 50]]), tip: "Onion, tomato, lemon, chaat masala." },
    { dish: "grilled-fish", when: "Dinner", title: "Grilled fish with vegetables", protein: p([["rohu", 180]]), tip: "Rohu, surmai or pomfret all work." },
  ] },
};
const EXTRAS = [["a glass of milk", 8], ["50 g of roasted chana", 10], ["a scoop of whey", 23]];

function Plate() {
  const note = useNote();
  const [kind, setKind] = useState("veg");
  const [kg, setKg] = useState(65);
  const need = Math.round(kg * 1.6);
  const line = useGlide(need);
  const { label, meals } = PLATES[kind];
  const have = Math.round(meals.reduce((n, m) => n + m.protein, 0));
  const gap = need - have;
  const extra = EXTRAS.find(([, g]) => g >= gap);
  const span = 180;
  return (
    <>
      <div className="gp-day">
        <div className="gp-two">
          <Pick
            label="How you eat"
            options={Object.entries(PLATES).map(([id, x]) => ({ id, label: x.label }))}
            value={kind}
            onChange={(v) => {
              setKind(v);
              note("eat", `How I eat: ${PLATES[v].label.toLowerCase()}`);
            }}
          />
          <Slide label="Your weight" value={kg} min={45} max={110} onChange={setKg} show={kilos(kg)} />
        </div>
        <div className="gp-day__bar" role="img" aria-label={`This day has ${have} grams of protein. At ${kg} kilos you need about ${need}.`}>
          {meals.map((m) => (
            <i key={m.when} style={{ width: `${(m.protein / span) * 100}%` }}>
              <span className="tx-num">{Math.round(m.protein)}</span>
            </i>
          ))}
          <b style={{ left: `${(line / span) * 100}%` }}>
            <span className="tx-num">{Math.round(line)} g</span>
          </b>
        </div>
        <p className="gp-say" aria-live="polite">
          <b className="tx-num">This day has {have} g. You need about {need} g.</b>{" "}
          {gap <= 0 ? "You're there, with nothing from a tub." : extra ? `Add ${extra[0]} and you're there.` : `Bigger portions, plus ${EXTRAS[2][0]}, get you there.`} <Ref s="build" />
        </p>
      </div>
      <MealTable
        items={meals}
        poster={mealStill}
        label={`A ${label.toLowerCase()} day on a wooden table that turns: ${meals.map((m) => m.title.toLowerCase()).join("; ")}.`}
        note={
          <>
            Protein is worked out from raw weights with India's national food tables. <Ref s="ifct" /> You can{" "}
            <PageLink to="protein-calculator">work out your own number</PageLink> in a minute.
          </>
        }
      />
    </>
  );
}

/* ─── a break in the middle ────────────────────────────────────────────── */
// The pattern the study found, not its exact values: weeks 0 to 30, size 0 to 1.
const [W, H] = [640, 300];
const sx = (w) => 30 + (w / 30) * (W - 60);
const sy = (v) => H - 46 - v * (H - 110);
const LINES = {
  steady: `M${sx(0)} ${sy(0)}C${sx(6)} ${sy(0.36)} ${sx(12)} ${sy(0.74)} ${sx(20)} ${sy(1)}`,
  pause: `M${sx(0)} ${sy(0)}C${sx(3)} ${sy(0.22)} ${sx(6)} ${sy(0.5)} ${sx(10)} ${sy(0.68)}C${sx(13)} ${sy(0.62)} ${sx(16)} ${sy(0.42)} ${sx(20)} ${sy(0.38)}C${sx(22)} ${sy(0.6)} ${sx(25)} ${sy(0.9)} ${sx(30)} ${sy(1)}`,
};

function Pause() {
  const [on, setOn] = useState("pause");
  return (
    <div className="gp-desk gp-pause">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Two lines of muscle size that end at the same height. One rises for 20 weeks without a stop. The other rises for 10 weeks, dips during 10 weeks off, and climbs back in the last 10.">
        <rect x={sx(10)} y={sy(1) - 26} width={sx(20) - sx(10)} height={sy(0) - sy(1) + 26} rx="10" className="gp-pause__off" data-on={on === "pause"} />
        <path d={`M${sx(0)} ${sy(1)}H${sx(30)}`} className="gp-pause__same" />
        <path d={`M${sx(0)} ${sy(0)}H${sx(30)}`} className="gp-pause__base" />
        {["steady", "pause"].map((k) => (
          <g key={`${k}-${on === k}`} data-on={on === k} className="gp-pause__line">
            <path d={LINES[k]} pathLength="1" />
            <circle cx={sx(k === "steady" ? 20 : 30)} cy={sy(1)} r="8" />
          </g>
        ))}
        <text x={sx(0)} y={sy(1) - 12}>Same size at the end</text>
        {on === "pause" && <text x={sx(15)} y={sy(0) - 14} textAnchor="middle">Ten weeks off</text>}
        {[0, 10, 20, 30].map((w) => (
          <text key={w} x={sx(w)} y={H - 16} textAnchor={w === 0 ? "start" : w === 30 ? "end" : "middle"}>
            {w ? `Week ${w}` : "Start"}
          </text>
        ))}
      </svg>
      <div>
        <Pick label="Which training" options={[{ id: "steady", label: "20 weeks, no break" }, { id: "pause", label: "10 on, 10 off, 10 on" }]} value={on} onChange={setOn} />
        <p className="gp-say" aria-live="polite">
          {on === "pause" ? (
            <>
              <b>Lost ground came back in weeks.</b> Some size went during the break. Once they trained again, it returned far faster than it had taken to
              build.
            </>
          ) : (
            <>
              <b>Steady work, twenty weeks.</b> It got there sooner, and it didn't end up further.
            </>
          )}{" "}
          <Ref s="breakLift" />
        </p>
        <p>
          Muscle seems to remember, too: some of the proteins built the first time are still raised more than two months later. <Ref s="memory" /> So a wedding,
          an exam or a fever isn't the end of it. Tell your coach and they'll plan the way back.
        </p>
        <p className="gp-small">The lines show the pattern in the study, not its exact numbers.</p>
      </div>
    </div>
  );
}

/* ─── words ────────────────────────────────────────────────────────────── */
const STEPS = [
  { icon: MessageCircle, when: "Day 1", title: "You tell us where you're starting", text: "What you lift, or that you've never lifted. Your gym, or the dumbbells under the bed. What your kitchen cooks." },
  { icon: Ruler, when: "Week 1", title: "We take measurements", text: "Weight, waist, arms, thighs and first working weights. The mirror is a poor judge week to week. These aren't." },
  { icon: ClipboardList, when: "Week 1", title: "You get both plans together", text: "Exercises, sets and starting weights from your coach. Meals with your protein number from a dietitian." },
  { icon: Dumbbell, when: "Weeks 2 to 11", title: "Your coach reads every log", text: "A 1-on-1 check-in each week. When a lift stalls, they find out why: sleep, food, form or simply too much." },
  { icon: Salad, when: "Week 12", title: "Measure again, then choose", text: "Keep building, or hold the muscle and lose some fat. You'll have numbers to decide with." },
];
const GET = ["Workout plan for your gym or your home, with starting weights", "Diet plan with your protein number, from food you already eat", "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working", "Not happy with your plan? We change it, up to 2 times", "The Transformica app, with a form check on your lifts"];

const FAQS = [
  { q: "How long before I can see a difference?", a: "Expect to feel stronger within the first few weeks and to see a change in two to three months. In a study of 585 people who trained one arm for 12 weeks, the biceps grew 19% on average. The range was wide, from no growth at all to 59%, so we go by your own measurements.", from: cite(["grow585", "Medicine & Science in Sports & Exercise, 2005"]) },
  { q: "Will lifting make a woman look bulky?", a: "Not by accident. Across 29 studies, women gained muscle at about the same rate as men for their size, but men start with more and add more kilos in total. Most women who lift end up firmer and stronger, and you decide when it's enough.", from: cite(["womenGrow", "PeerJ, 2025"]) },
  { q: "Can I build muscle as a vegetarian?", a: "Yes. In a 12-week trial, young men eating only plants gained as much muscle and strength as men who ate meat, when both had 1.6 g of protein per kilo a day. Dal, rajma, soya, paneer, curd and milk get most people there. Your plan shows how.", from: cite(["vegan", "Sports Medicine, 2021"]) },
  { q: "Should I take creatine?", a: "It's optional, and it's the best tested supplement for this. In 12 studies of adults under 50, creatine with lifting added about 1.1 kg more lean mass than lifting alone, and part of that is water. The usual dose is 3 to 5 g a day. Skip it if you have a kidney condition.", from: cite(["creatine", "Journal of Strength and Conditioning Research, 2024"]) },
  { q: "Does cardio kill muscle gains?", a: "No. Pooling 43 studies, people who did cardio as well as weights grew just as much muscle. Keep hard runs away from leg day if you can, because tired legs lift less.", from: cite(["cardioLift", "Sports Medicine, 2022"]) },
  { q: "Can I do this at home?", a: "Yes. Light and heavy weights build similar size when the set ends close to your limit. A pair of dumbbells, a band and a sturdy chair cover the first few months. We'll tell you when it's worth buying more.", from: cite(["loads", "Medicine & Science in Sports & Exercise, 2021"]) },
  { q: "Can I lose fat and build muscle together?", a: "If you're new to lifting, coming back after a gap or carrying extra weight, yes, slowly. With high protein and a small calorie cut, many beginners do both for some months. After that it's quicker to do one at a time, and your coach will tell you which first." },
  { q: "I'm over 40. Is it too late?", a: "No. Muscle responds to lifting at every age. We start lighter, add weight in smaller steps and plan more recovery between sessions. If something already hurts, tell us and we'll build round it.", from: cite(["acsm", "American College of Sports Medicine, 2026"]) },
];

const EVIDENCE = [
  { sure: 3, source: "acsm", claim: "Ten or more hard sets a week for each muscle", detail: "The 2026 guideline draws on 137 reviews and more than 30,000 people. Training to failure, special equipment and complicated cycles made no steady difference.", so: "about 12 sets a week per muscle, with plain exercises." },
  { sure: 3, source: "volume", claim: "More sets build more, with less from each extra one", detail: "In 67 studies and 2,058 people, growth kept rising with weekly sets, but by smaller and smaller amounts. How many days you spread them over hardly mattered for size.", so: "we fill the days you have before we add sets." },
  { sure: 2, source: "failure", claim: "Finish close to your limit", detail: "Sets that ended nearer to failure built more muscle. For strength it made little difference.", so: "most sets end with one to three reps left." },
  { sure: 2, source: "rest", claim: "Rest longer than a minute", detail: "Rests over 60 seconds did slightly better for size, with no clear gain past 90.", so: "90 seconds between sets, longer for squats and deadlifts." },
  { sure: 3, source: "eatGrow", claim: "Protein plus lifting beats either alone", detail: "In 74 trials of healthy adults, extra protein added lean mass mostly in people who trained and reached about 1.6 g per kilo.", so: "your number in grams, turned into meals." },
  { sure: 1, source: "surplus", claim: "A big surplus mostly adds fat", detail: "Seventeen trained lifters ate at maintenance or 5% or 15% above it for eight weeks. Faster weight gain showed up mainly under the skin.", so: "a small surplus, and none if you have fat to lose." },
];

export default function Muscle() {
  return (
    <GoalPage theme="muscle" sources={SOURCES} ask={ASK}>
      <GoalHero
        title="Build muscle, week by week."
        lede="Drag through twelve weeks of lifting and watch it grow. Behind each week is a coach who sets your weights, counts your sets and gets enough protein out of your own kitchen."
        facts={["For the gym or for home, from your first day", "Vegetarian, egg and non-veg plans", "7-day money-back on Pro and Pro Max"]}
        note={
          <>
            In a study of 585 people, one arm trained for 12 weeks grew 19% on average, from nothing at all to 59%. <Ref s="grow585" /> We spread
            that evenly over the weeks and draw it larger than life, so you can see it.
          </>
        }
        stage={<GrowStage />}
      />

      <Band id="ladder" tone="tint" title="Add a little, again and again" lede="Muscle grows when the work keeps getting slightly harder. One more rep, then a little more weight.">
        <Ladder />
      </Band>

      <Band id="help" tone="white" title="Who keeps the ladder going" lede="It's easy to lift the same dumbbells for a year without noticing. Your coach notices.">
        <WithCoach steps={STEPS} get={GET} />
      </Band>

      <Band id="inside" tone="ink" title="Now look inside" lede="Four steps closer, from the whole muscle to the threads that do the pulling.">
        <Inside />
      </Band>

      <Band id="sets" tone="tint" title="How many days, how many sets" lede="Each block is one hard set. Change your days and see where they go.">
        <div className="gp-plan">
          <Split />
          <Tank />
        </div>
      </Band>

      <Band id="moves" tone="field" title="Six lifts that cover everything" lede="One full-body session, about 50 minutes. Start with a weight you could lift 15 times, and stop at 12.">
        <Session />
      </Band>

      <Band id="food" tone="white" title="Feed it from your own kitchen" lede="Set your weight and see how far an ordinary day of Indian food gets you.">
        <Plate />
        <Nudge say="Here's what I ate today. Is it enough protein to build muscle?" cta="Send your day">
          Not sure about your own plate? Send a coach what you ate today.
        </Nudge>
      </Band>

      <Band id="kanika" tone="tint" title="From a member who trains three times a week">
        <Voice id="kanika" part="The most important thing is that I work out only 3 times per week, and the rest of the time, the coach recommended that I include non-exercise activity thermogenesis in my daily routine." />
      </Band>

      <Band id="pause" tone="white" title="Miss ten weeks. It comes back." lede="Researchers had one group train for 20 weeks straight. Another stopped for ten weeks in the middle.">
        <Pause />
      </Band>

      <Band id="myths" tone="tint" title="Gym talk, checked">
        <Myths
          items={[
            { said: "Light weights only tone, heavy weights build", call: "no", truth: "Both build similar size when the set ends close to your limit. Heavy weights are better for strength.", source: "loads" },
            { said: "You must eat a lot more to grow", call: "partly", truth: "A little more helps. Beyond that, the extra mostly turned into fat in a trial of trained lifters.", source: "surplus" },
            { said: "Every set should go to failure", call: "no", truth: "Close is enough. Leaving a rep or two gives you better sets afterwards.", source: "acsm" },
            { said: "Shock the muscle with new exercises every week", call: "no", truth: "You can't add weight to a lift you've just swapped. Keep the main ones for at least two months." },
            { said: "No protein within 30 minutes, no gains", call: "no", truth: "What you eat over the whole day matters most. Dinner an hour or two later is fine." },
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <Sources evidence={EVIDENCE} checked="1 January 2027" />
      <GoalClosing title="Tell us what you can lift today." body="Or that you've never touched a dumbbell. Both are good starting points." next={["You send the message, with your weight and your days.", "A coach asks about your gym, your food and any old injuries.", "You hear what your first four weeks would look like, then decide."]} />
    </GoalPage>
  );
}
