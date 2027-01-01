import { lazy, useEffect, useMemo, useRef, useState } from "react";
import { CalendarHeart, Dumbbell, MessageCircle, Play, RotateCcw, Salad, Shirt, Square } from "lucide-react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/wedding.webp";
import aisleStill from "../assets/goals/wedding-aisle.webp";
import aisleTall from "../assets/goals/wedding-aisle-tall.webp";
import balanceStill from "../assets/goals/wedding-balance.webp";
import dayStill from "../assets/goals/wedding-day.webp";
import lehengaStill from "../assets/goals/wedding-lehenga.webp";
import sareeStill from "../assets/goals/wedding-saree.webp";
import sherwaniStill from "../assets/goals/wedding-sherwani.webp";
import suitStill from "../assets/goals/wedding-suit.webp";
import functionStill from "../assets/goals/wedding-functions.webp";
import manStill from "../assets/goals/wedding-move-man.webp";
import womanStill from "../assets/goals/wedding-move.webp";
import { mayRun3D } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { useInView } from "../lib/useNearViewport.js";
import { startPeople } from "../three/people.js";
import { ASKS } from "./asks.js";
import { GoalClosing, MealTable, Nudge, Voice, WithCoach } from "./coach.jsx";
import { MoveStage } from "./MoveStage.jsx";
import { withStills } from "./moveStills.js";
import { AskKey, Band, GoalHero, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Slide, Sources, useGlide, useNote } from "./parts.jsx";
import { cite, pick } from "./sources.js";

const MandapScene = lazy(() => {
  startPeople("woman", "man"); // the couple loads alongside the scene's code, not after it
  return import("../three/goals/MandapScene.jsx");
});
const AisleScene = lazy(() => import("../three/goals/AisleScene.jsx"));
const OutfitScene = lazy(() => import("../three/goals/OutfitScene.jsx"));
const BalanceScene = lazy(() => import("../three/goals/BalanceScene.jsx"));
const SOURCES = pick("ninGuide", "harvard", "slowFast", "gallstones", "protein", "lift", "ifct");
const ASK = { message: ASKS.wedding };

const DAY = 86400000;
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const plus = (d, days) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromIso = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};
const nice = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
const short = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const feet = (cm) => {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
};
const count = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

const HOLD = 2; // no losing in the last two weeks
const LAMPS = 40; // as many as fit on the steps

/* ─── the mandap, and the date ─────────────────────────────────────────── */
/** The message mentions the date once it's been set. */
function DateStage({ today, text, change, weeks, days }) {
  const note = useNote();
  const [again, setAgain] = useState(0);
  const [over, setOver] = useState(false);
  const box = useRef(null);
  const looking = useInView(box, "-30% 0px");
  return (
    <div ref={box}>
      <SceneBox
        scene={MandapScene}
        state={{ weeks: Math.min(LAMPS, weeks), again, go: looking, onOver: setOver }}
        poster={poster}
        label="A bride and groom in a mandap covered in marigolds, putting their garlands on each other. One oil lamp burns on the steps for every week until the wedding."
        overlay={
          <button type="button" className="gp-again" data-show={over} onClick={() => setAgain((n) => n + 1)}>
            <RotateCcw size={17} strokeWidth={2.4} aria-hidden="true" />
            <span>Watch again</span>
          </button>
        }
      >
        <div className="gp-dock gp-dock--date">
          <label className="gp-date">
            <span>The wedding is on</span>
            <input
              type="date"
              value={text}
              min={iso(today)}
              max={iso(plus(today, 730))}
              onChange={(e) => {
                const d = change(e.target.value);
                if (d) note("date", `The wedding is on ${nice(d)}`);
              }}
            />
          </label>
          <p className="gp-date__out" aria-live="polite">
            <b className="tx-num">{weeks || days}</b> {weeks ? (weeks === 1 ? "week" : "weeks") : days === 1 ? "day" : "days"} to go
          </p>
          <p className="gp-date__split" aria-live="polite">
            {weeks > HOLD
              ? `${weeks > LAMPS ? "Plenty of time" : "One lamp for each"}: ${weeks - HOLD} to get lean, then 2 to hold steady.`
              : days < 1
                ? "It's today. Drink water, eat something, and enjoy it."
                : "Close now, so we'd keep it gentle: sleep, protein and easy walks."}
          </p>
        </div>
      </SceneBox>
    </div>
  );
}

/* ─── the weeks, one arch at a time ────────────────────────────────────── */
// Nobody needs to go below the middle of the healthy range (BMI 18.5 to 23
// for Asians), so the numbers stop there whatever the date.
const STOP_BMI = 21;
const LIGHT_BMI = 18.5;
const PARTS = {
  base: { name: "Set the base", color: "#B684DE", food: "Regular meals with protein in each. Sweets on two days you choose.", train: "Learn the moves. Two strength days and a daily walk." },
  lean: { name: "Lean down", color: "#EE6A8F", food: "Smaller portions of rice, roti and oil. Protein stays high.", train: "Three strength days. 8,000 steps if you can." },
  hold: { name: "Hold steady", color: "#F6A443", food: "Enough to keep your weight still while the clothes are fitted.", train: "Lighter sessions. Nothing new that could leave you sore." },
  week: { name: "Wedding week", color: "#FFD04F", food: "Familiar food, water, early dinners when you can.", train: "Walks and stretches. Sleep comes first." },
};
function split(weeks) {
  const week = Math.min(1, weeks);
  const hold = Math.min(1, Math.max(0, weeks - 1));
  const rest = Math.max(0, weeks - HOLD);
  const base = Math.min(4, Math.round(rest * 0.25));
  return Object.entries({ base, lean: rest - base, hold, week }).flatMap(([id, w]) => (w ? [{ id, w }] : []));
}
/** How much is likely to be gone after so many weeks: [least, most]. */
function gone(kg, cm, weeks) {
  const room = Math.max(0, kg - STOP_BMI * (cm / 100) ** 2);
  const steady = 0.5; // India's national guidelines: half a kilo a week is safe
  const upper = Math.min(0.9, kg * 0.01); // two pounds a week, less for lighter people
  return [Math.min(room, kg * 0.15, steady * weeks), Math.min(room, kg * 0.2, Math.max(steady, upper) * weeks), room];
}
const range = (kg) => {
  const [x, y] = kg.slice(0, 2).map((v) => Number(v.toFixed(kg[1] < 3 ? 1 : 0)));
  return x === y ? `${y} kg` : `${x} to ${y} kg`;
};

function Weeks({ weeks, date }) {
  const total = Math.max(1, weeks);
  const [kg, setKg] = useState(72);
  const [cm, setCm] = useState(160);
  const [spot, setSpot] = useState(0);
  const [play, setPlay] = useState(false);
  const at = Math.min(spot, total);
  const parts = useMemo(() => split(total), [total]);
  const start = plus(date, -total * 7);
  const active = Math.max(0, weeks - HOLD);
  const all = gone(kg, cm, active);
  const room = all[2];
  const none = active < 1 || room < 1;
  const light = kg / (cm / 100) ** 2 < LIGHT_BMI;
  const by = weeks > 47 ? nice(date) : short(date);
  // the walk plays itself, faster when the wedding is far away
  useEffect(() => {
    if (!play) return undefined;
    const step = Math.max(1, Math.round(total / 16));
    const t = window.setInterval(() => setSpot((n) => Math.min(total, n + step)), 640);
    return () => window.clearInterval(t);
  }, [play, total]);
  if (play && at >= total) setPlay(false);

  let n = 0;
  const spans = parts.map((p) => {
    const from = n + 1;
    n += p.w;
    return { ...p, ...PARTS[p.id], from, to: n };
  });
  const cur = spans.find((p) => at >= p.from && at <= p.to) ?? spans[0];
  const track = `linear-gradient(90deg, ${spans.map((p) => `${p.color} ${((p.from - 1) / total) * 100}% ${(p.to / total) * 100}%`).join(", ")})`;
  const so = gone(kg, cm, Math.min(at, active));
  const go = (to) => {
    setPlay(false);
    setSpot(to);
  };
  return (
    <div className="gp-walk">
      <div className="gp-two">
        <Slide label="Your weight now" min={45} max={130} value={kg} onChange={setKg} show={`${kg} kg`} />
        <Slide label="Your height" min={140} max={195} value={cm} onChange={setCm} show={`${cm} cm, ${feet(cm)}`} />
      </div>
      <div className="gp-walk__stage">
        <SceneBox
          scene={AisleScene}
          state={{ weeks: total, at, parts, start: start.getTime() }}
          poster={[aisleStill, aisleTall]}
          label={`A carpet leading through ${total} flower ${total === 1 ? "arch" : "arches"}, one for each week, to a lit mandap at the end.`}
          overlay={
            <button
              type="button"
              className="gp-again gp-again--walk"
              onClick={() => {
                tapHaptic(8);
                if (!play && at >= total) setSpot(0);
                setPlay(!play);
              }}
            >
              {play ? <Square size={14} fill="currentColor" aria-hidden="true" /> : <Play size={16} fill="currentColor" aria-hidden="true" />}
              {play ? "Stop here" : at >= total ? "Walk it again" : "Walk to the day"}
            </button>
          }
        />
        <div className="gp-walk__card" style={{ "--c": at ? cur.color : "#fff" }} aria-live={play ? "off" : "polite"}>
          {at === 0 ? (
            <div key="now">
              <p className="gp-walk__when">Today</p>
              <h3 className="tx-h3">You tell us the date</h3>
              <p>And the outfits, your health and what you eat now. Your coach counts back from there, so you don't have to.</p>
              <p className="gp-walk__hint">Slide through the weeks to see what each one asks of you.</p>
            </div>
          ) : at === total ? (
            <div key="day">
              <p className="gp-walk__when tx-num">{nice(date)}</p>
              <h3 className="tx-h3">The day</h3>
              <p>Your clothes fit, you've slept, and there's energy left for the baraat. Eat the mithai.</p>
              <AskKey size="sm" extra="Can you plan back from my date?">
                Plan my weeks
              </AskKey>
            </div>
          ) : (
            <div key={cur.id}>
              <p className="gp-walk__when tx-num">
                Week {at}, {short(plus(start, (at - 1) * 7))} to {short(plus(start, at * 7 - 1))}
              </p>
              <h3 className="tx-h3">{cur.name}</h3>
              {!none && (
                <p className="gp-walk__kg tx-num">
                  <b>{range(so)}</b> {cur.id === "base" || cur.id === "lean" ? "down so far" : "down, and steady"}
                </p>
              )}
              <dl>
                <dt aria-label="Food">
                  <Salad size={20} aria-hidden="true" />
                </dt>
                <dd>{cur.food}</dd>
                <dt aria-label="Training">
                  <Dumbbell size={20} aria-hidden="true" />
                </dt>
                <dd>{cur.train}</dd>
              </dl>
            </div>
          )}
        </div>
      </div>
      <div className="gp-walk__rail" style={{ "--track": track, "--a": at ? cur.color : "#fff" }}>
        <Slide label="Walk through the weeks" min={0} max={total} value={at} onChange={go} show={at === 0 ? "Today" : at === total ? "The day" : `Week ${at} of ${total}`} />
        <ul>
          {spans.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={at > 0 && p.id === cur.id}
                style={{ "--c": p.color }}
                onClick={() => {
                  tapHaptic(8);
                  go(p.from);
                }}
              >
                <b>{p.name}</b> <span className="tx-num">{count(p.w, "week")}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="gp-walk__sum">
        <div aria-live="polite">
          {active < 1 ? (
            <>
              <p className="gp-walk__big">A calm, strong start</p>
              <p>It's too close to lose fat safely. Spend these days on sleep, water, protein and easy walks, and you'll feel it on the day.</p>
            </>
          ) : light ? (
            <>
              <p className="gp-walk__big">No weight to lose here</p>
              <p>That's light for your height. We'd use these weeks to eat enough and build some strength, so you glow and last the whole night.</p>
            </>
          ) : room < 1 ? (
            <>
              <p className="gp-walk__big">You're there already</p>
              <p>That's a healthy weight for your height. Strength, posture and sleep will do more for you now than a smaller number.</p>
            </>
          ) : (
            <>
              <p className="gp-walk__big tx-num">
                {range(all)} <span>lighter by {by}</span>
              </p>
              <p>
                If you start this week and hold steady for the last two.
                {all[1] >= room && " That's also where we'd stop, because it's a healthy weight for your height."}
              </p>
            </>
          )}
        </div>
        <AskKey size="lg" extra="Can you plan back from my date?">
          Plan back from my date
        </AskKey>
      </div>
      <p className="gp-small">
        The smaller number is half a kilo a week, the pace India's national guidelines call safe. <Ref s="ninGuide" /> The larger one is up to
        two pounds, or 1% of your weight, a week, <Ref s="harvard" /> which suits people with more to lose. Both stop at a BMI of 21, inside
        the healthy range for Asians. <Ref s="ninGuide" /> Real weeks go up and down, and some people lose less.
      </p>
    </div>
  );
}

/* ─── the fitting room ─────────────────────────────────────────────────── */
// training clothes in the colours of the outfit they're for
const silk = (top, bottom) => ({ top, bottom, glow: "#F29E38", work: "#FF9A26", floor: "#FFF1DC", edge: "#EFCD9A", seat: "#D2446E", wall: "#FFF4E2", rim: "#FF9D5C" });
const OUTFITS = {
  lehenga: {
    label: "Lehenga",
    say: "a lehenga",
    who: "woman",
    still: lehengaStill,
    colors: silk("#F4AFC0", "#8C1531"),
    why: "The skirt alone can weigh several kilos, and it hangs from your hips all evening.",
    parts: [
      { zone: "hips", name: "Hips", why: "They carry the skirt for hours." },
      { zone: "back", name: "Back", why: "On show in every photo from behind." },
      { zone: "shoulders", name: "Shoulders", why: "Where the blouse and dupatta sit." },
    ],
    moves: [
      { move: "hinge", name: "Romanian deadlift", dose: "3 sets of 8 to 12", why: "Hips and lower back that can carry weight all evening." },
      { move: "row", name: "Bent-over row", dose: "3 sets of 10", why: "Back and posture, for the photos you don't see being taken." },
      { move: "press", name: "Overhead press", dose: "3 sets of 8 to 10", why: "Shoulders and arms, for the bangles and the blouse." },
    ],
  },
  saree: {
    label: "Saree",
    say: "a saree",
    who: "woman",
    still: sareeStill,
    colors: silk("#EDB6D2", "#0F6152"),
    why: "Six yards and a waistline. Good posture does more here than a crash diet ever will.",
    parts: [
      { zone: "waist", name: "Waist", why: "The pleats tuck in here and stay all day." },
      { zone: "back", name: "Upper back", why: "Holds the pallu, so it falls straight." },
      { zone: "hips", name: "Hips", why: "They steady you in heels on a carpet." },
    ],
    moves: [
      { move: "row", name: "Bent-over row", dose: "3 sets of 10", why: "Pulls the shoulders back so the pallu sits well." },
      { move: "march", name: "Standing march", dose: "3 sets of 45 seconds", why: "Balance and core control, useful in heels." },
      { move: "bridge", name: "Glute bridge", dose: "3 sets of 12", why: "Hips and core, with no strain on the back." },
    ],
  },
  sherwani: {
    label: "Sherwani",
    say: "a sherwani",
    who: "man",
    still: sherwaniStill,
    colors: silk("#FBEBD0", "#7E1A34"),
    why: "A straight, structured cut looks best with a strong upper back and a steady waist.",
    parts: [
      { zone: "shoulders", name: "Shoulders", why: "The whole coat hangs from this line." },
      { zone: "back", name: "Upper back", why: "Keeps the chest open and the buttons flat." },
      { zone: "waist", name: "Waist", why: "Where a sherwani pulls first when it's tight." },
    ],
    moves: [
      { move: "press", name: "Overhead press", dose: "4 sets of 6 to 10", why: "Fills out the shoulder line." },
      { move: "row", name: "Bent-over row", dose: "4 sets of 8 to 12", why: "Upper back, so the chest sits open." },
      { move: "squat", name: "Goblet squat", dose: "3 sets of 8 to 12", why: "Works the most muscle at once, so it helps the most with fat loss." },
    ],
  },
  suit: {
    label: "Suit",
    say: "a suit",
    who: "man",
    still: suitStill,
    colors: silk("#E4EBF9", "#1B2A5E"),
    why: "Cut close to the body, so the shape has to come from your shoulders, chest and legs.",
    parts: [
      { zone: "shoulders", name: "Shoulders", why: "The one place a tailor can't fix for you." },
      { zone: "arms", name: "Chest and arms", why: "They fill the jacket when it's buttoned." },
      { zone: "hips", name: "Hips and legs", why: "They keep you standing through the whole reception." },
    ],
    moves: [
      { move: "incline", name: "Incline push-up", dose: "3 sets of 8 to 15", why: "Chest, arms and core together." },
      { move: "row", name: "Bent-over row", dose: "3 sets of 10", why: "Balances the pushing and helps your posture." },
      { move: "squat", name: "Goblet squat", dose: "3 sets of 8 to 12", why: "Legs that last the whole night." },
    ],
  },
};
for (const [id, o] of Object.entries(OUTFITS)) o.shown = withStills(`wedding-${id}`, o.moves);
const LINGER = 4400; // ms the tape stays on each part

function FittingRoom() {
  const note = useNote();
  const box = useRef(null);
  const inView = useInView(box, "-20% 0px");
  const [moving] = useState(() => mayRun3D());
  const [wear, setWear] = useState("lehenga");
  const [part, setPart] = useState({ i: 0, held: false });
  const tag = useRef(null);
  const marks = useRef({});
  marks.current.tape = (x, y, show) => {
    if (!tag.current) return;
    tag.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(0, -50%)`;
    tag.current.style.opacity = show;
  };
  const o = OUTFITS[wear];
  const cur = o.parts[part.i];
  // the tape moves on by itself until someone picks a part
  useEffect(() => {
    if (!inView || part.held || !moving) return undefined;
    const t = window.setTimeout(() => setPart((p) => ({ ...p, i: (p.i + 1) % 3 })), part.i === 0 ? LINGER + 1600 : LINGER);
    return () => window.clearTimeout(t);
  }, [inView, part, wear, moving]);
  return (
    <>
      <div className="gp-fit" ref={box}>
        <SceneBox
          scene={OutfitScene}
          state={{ wear, zone: cur.zone, marks }}
          poster={o.still}
          label={`A fitting room with three gold mirrors and velvet curtains. Someone in ${o.say} turns on a round step while a tape measure shows the parts it asks the most of: ${o.parts.map((p) => p.name.toLowerCase()).join(", ")}.`}
          overlay={
            <p className="gp-fit__tag" ref={tag} aria-hidden="true">
              {cur.name}
            </p>
          }
        />
        <div className="gp-fit__side">
          <Pick
            label="Outfit"
            options={Object.entries(OUTFITS).map(([id, x]) => ({ id, label: x.label }))}
            value={wear}
            onChange={(id) => {
              setWear(id);
              setPart({ i: 0, held: false });
              note("outfit", `I'll be wearing ${OUTFITS[id].say}`);
            }}
          />
          <p className="gp-say" aria-live="polite">
            {o.why}
          </p>
          <ul className="gp-fit__parts" key={wear}>
            {o.parts.map((p, i) => (
              <li key={p.zone}>
                <button
                  type="button"
                  aria-pressed={i === part.i}
                  onClick={() => {
                    tapHaptic(8);
                    setPart({ i, held: true });
                  }}
                >
                  <b>{p.name}</b>
                  <span>{p.why}</span>
                </button>
              </li>
            ))}
          </ul>
          <AskKey size="lg" extra={`I'll be wearing ${o.say}. How should I train for it?`}>
            Plan for my outfit
          </AskKey>
        </div>
      </div>
      <MoveStage items={o.shown} who={o.who} colors={o.colors} poster={o.who === "man" ? manStill : womanStill} label={`A 3D figure doing the three exercises for ${o.say}: ${o.moves.map((m) => m.name.toLowerCase()).join(", ")}. The muscles that work light up.`}>
        <div className="gp-stage__head">
          <h3 className="tx-h3">Three moves for {o.say}</h3>
          <p>Two or three short sessions a week, at home or in a gym. Your coach adds weight as you get stronger.</p>
        </div>
      </MoveStage>
    </>
  );
}

/* ─── steady against rushed ────────────────────────────────────────────── */
const PACE = [
  { what: "Body fat", steady: -31, rush: -21, dp: 0 },
  { what: "Muscle", steady: 2.1, rush: -0.2, dp: 1 },
];
const signed = (v, dp) => `${v > 0 ? "+" : v < 0 ? "-" : ""}${Math.abs(v).toFixed(dp)}%`;

function Scales() {
  const [open, setOpen] = useState(false);
  const marks = useRef({});
  const tags = useRef({});
  for (const id of ["steady", "rush"])
    marks.current[id] = (x, y) => {
      const el = tags.current[id];
      if (!el) return;
      const half = el.offsetWidth / 2 + 10;
      const at = Math.min(Math.max(x, half), el.parentNode.clientWidth - half);
      el.style.transform = `translate(${at.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0)`;
    };
  const k = useGlide(open ? 1 : 0, 1100);
  return (
    <div className="gp-weigh">
      <SceneBox
        scene={BalanceScene}
        state={{ open, marks }}
        poster={balanceStill}
        label={
          open
            ? "A brass balance, level. On the steady side, 31 golden beads of fat and a muscle that has grown a little. On the rushed side, 21 beads and a muscle that hasn't."
            : "A brass balance, level, with the same weight on both sides: 5.5% of body weight lost."
        }
        overlay={
          <div className="gp-tags gp-tags--weigh" aria-hidden="true">
            <span ref={(el) => (tags.current.steady = el)}>
              <b>Steady</b> 8.5 weeks
            </span>
            <span ref={(el) => (tags.current.rush = el)}>
              <b>Rushed</b> 5.3 weeks
            </span>
          </div>
        }
      />
      <div className="gp-weigh__side">
        <Pick
          label="What to compare"
          options={[
            { id: "out", label: "On the scale" },
            { id: "in", label: "Look inside" },
          ]}
          value={open ? "in" : "out"}
          onChange={(v) => setOpen(v === "in")}
        />
        <p className="gp-say" aria-live="polite">
          {open ? (
            <>
              <b>They're not the same at all.</b> The steady group lost about half as much fat again, and came out with a little more muscle.
            </>
          ) : (
            <>
              <b>Both lost about 5.5% of their weight.</b> One group took it slowly, the other hurried. On the scale you can't tell them apart.
            </>
          )}
        </p>
        <table className="gp-weigh__table" data-open={open}>
          <thead>
            <tr>
              <td />
              <th scope="col">Steady</th>
              <th scope="col">Rushed</th>
            </tr>
          </thead>
          <tbody className="tx-num">
            <tr>
              <th scope="row">Weight lost</th>
              <td>5.5%</td>
              <td>5.5%</td>
            </tr>
            {PACE.map((r) => (
              <tr key={r.what} data-in="true">
                <th scope="row">{r.what}</th>
                {["steady", "rush"].map((id) => (
                  <td key={id} data-k={id}>
                    {open ? signed(r[id] * k, r.dp) : <span aria-label="Hidden until you look inside">?</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="gp-small">
          From 24 athletes who all lifted weights and lost 0.7% or 1% of their weight a week. <Ref s="slowFast" /> The muscle is drawn bigger
          than it changed, so you can see it. Crash diets can cost you more: on 500 calories a day, people had three times the risk of
          gallstones needing hospital care as on 1,200 to 1,500, though it was low for both. <Ref s="gallstones" />
        </p>
      </div>
    </div>
  );
}

/* ─── five functions, five plates ──────────────────────────────────────── */
const g = (mix) => nutrition(mix).protein;
const EVENTS = [
  { dish: "chilla-curd", when: "Haldi, a morning at home", title: "Besan chilla before guests arrive", tip: "Then one good plate of chaat, and no grazing from the snack trays.", protein: g([["chana-dal", 60], ["curd", 100]]) },
  { dish: "roll", when: "Mehendi, hands full for hours", title: "A paneer roll your cousin feeds you", tip: "Have lunch first. After that, the kulfi is yours.", protein: g([["paneer", 80], ["atta", 45]]) },
  { dish: "paneer-tikka", when: "Sangeet, late and loud", title: "Tandoori starters, then dancing", tip: "Two drinks at most, with water between. Skip the midnight dinner.", protein: g([["paneer", 150], ["atta", 30]]) },
  { dish: "bhurji-roti", when: "The wedding, a very long day", title: "A proper breakfast, whatever the muhurat", tip: "Fasting to look slimmer can make you faint in heavy clothes.", protein: g([["egg", 150], ["atta", 30]]) },
  { dish: "chicken-tikka", when: "Reception, standing and smiling", title: "Tikka before you go on stage", tip: "Then the one dessert you really want.", protein: g([["chicken-breast", 120]]) },
];

const MEALS = [
  { dish: "bhurji-roti", when: "Breakfast", title: "3-egg bhurji and 1 roti", tip: "Paneer bhurji works the same way.", protein: g([["egg", 150], ["atta", 30]]) },
  { dish: "chicken-rice", when: "Lunch", title: "150 g chicken curry, a little rice, salad", tip: "Vegetarian: rajma with 120 g paneer.", protein: g([["chicken-breast", 150], ["rice", 35]]) },
  { dish: "fruit-curd", when: "Evening", title: "A bowl of hung curd with fruit", tip: "Between trials and errands.", protein: g([["hung-curd", 200]]) },
  { dish: "palak-thali", when: "Dinner", title: "Dal, palak, 60 g paneer and 1 roti", tip: "Early if you can, for better sleep.", protein: g([["toor-dal", 40], ["paneer", 60], ["spinach", 80], ["atta", 30]]) },
];

const STEPS = [
  { icon: MessageCircle, when: "Day 1", title: "You tell us the date and the outfits", text: "Functions, fittings, travel, and what your family will be feeding you between them." },
  { icon: Salad, when: "Week 1", title: "A dietitian sets your food", text: "We read your blood report first. Then regular meals with protein in each, and sweets on days you choose." },
  { icon: Dumbbell, when: "The weeks between", title: "You get lean at a steady pace", text: "Short strength sessions for the outfit you'll wear, and a 1-on-1 check-in every week that moves around shopping days." },
  { icon: Shirt, when: "Two weeks before", title: "We stop, so the clothes fit", text: "The loss ends at the final fitting. You hold steady while the tailor finishes." },
  { icon: CalendarHeart, when: "Wedding week", title: "You rest, we keep it simple", text: "Familiar food, water, walks and sleep. Your coach is a message away if a day goes sideways." },
];
const GET = ["Diet and workout plan built back from the date", "Analysis of a blood report you send us. The tests are done at your lab", "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working", "Not happy with your plan? We change it, up to 2 times", "The Transformica app, with progress photos side by side"];

const FAQS = [
  { q: "How much weight can I lose in 3 months before my wedding?", a: "About 5 kg at a steady pace: half a kilo a week for ten weeks, then two weeks of holding still so the clothes fit. People with more to lose often lose more. Our members lose 8 kg on average in about 12 weeks." },
  { q: "My wedding is in a month. Is it too late?", a: "It's late for a big change. Four weeks at a steady pace is about 2 kg. Regular meals, less salt, sugar and alcohol, and enough sleep also mean less bloating and more energy on the day, and three strength sessions a week help your posture." },
  { q: "When should the final fitting be?", a: "About two weeks before, once you've stopped trying to lose. Tell your tailor or designer that you're still losing at the first fitting." },
  { q: "Can my partner and I do this together?", a: "Yes. You can cook the same meals. Portions and training are set for each of you." },
  { q: "I take medicine for diabetes, blood pressure or thyroid. Can I join?", a: "Yes. Tell your coach which medicines you take. Blood pressure and diabetes medicines may need a lower dose as you lose weight, because your readings come down, and a thyroid dose may need another look. Your coach reminds you when to have it checked." },
  { q: "Should I try a detox or juice cleanse in the last week?", a: "No. A few days of juice takes off water, not fat, and it comes back when you eat again. You'd also be hungry and tired in your wedding week. Eat food you know." },
  { q: "What if dieting starts to take over?", a: "Talk to your Transformica coach that same week. If you feel faint, your periods stop or food is on your mind all day, they'll add food, slow the plan down and help you in every way they can." },
];

const EVIDENCE = [
  { sure: 2, source: "slowFast", claim: "Slower loss kept more muscle", detail: "Athletes who lost 0.7% of their weight a week gained muscle and lost more fat than those who rushed.", so: "we'd rather start you at 20 weeks than push you at 8." },
  { sure: 3, source: "protein", claim: "Protein protects your shape", detail: "Pooling 47 trials, more protein meant less muscle lost while dieting. Above 1.3 g per kilo looked best, and under 1 g was risky.", so: "protein is planned first, then everything else on the plate." },
  { sure: 3, source: "lift", claim: "Lifting changes what you lose", detail: "Adding strength training to a diet meant more fat lost and less muscle lost, at the same total weight.", so: "three short strength sessions a week, even in shopping season." },
];

export default function Wedding() {
  const today = useMemo(() => midnight(new Date()), []);
  const [date, setDate] = useState(() => plus(today, 20 * 7));
  const [text, setText] = useState(() => iso(date));
  const days = Math.round((date - today) / DAY);
  const weeks = Math.min(52, Math.max(0, Math.floor(days / 7)));
  const change = (s) => {
    setText(s);
    const d = fromIso(s);
    if (!d || d < today || d > plus(today, 730)) return null;
    setDate(d);
    return d;
  };
  return (
    <GoalPage theme="wedding" sources={SOURCES} ask={ASK}>
      <GoalHero
        title="Lose weight for your wedding, without a crash diet."
        lede="Tell us the date. Your coach counts back from it and plans your food and training around shopping, fittings and five functions. Your clothes fit, and you still have the energy to dance."
        facts={["For brides, grooms and the parents in every photo", "Certified dietitians behind your coach", "7-day money-back on Pro and Pro Max"]}
        stage={<DateStage today={today} text={text} change={change} weeks={weeks} days={days} />}
      />

      <Band id="weeks" tone="ink" title="Where could you be by the wedding?" lede="Set your weight and height, then walk to the day. Every arch is one week.">
        <Weeks weeks={weeks} date={date} />
      </Band>

      <Band id="satakshi" tone="white" title="She had a date too">
        <Voice id="satakshi" part="I lost 8 kgs before my wedding without any strict diets." stats={[["8 kg", "gone before the wedding"]]} />
      </Band>

      <Band id="help" tone="field" title="How we plan it with you" lede="Start early, go steadily and stop on time. Your coach keeps count so you don't have to.">
        <WithCoach steps={STEPS} get={GET} />
      </Band>

      <Band id="outfit" tone="tint" title="Train for what you'll wear" lede="You'll be in it for eight hours or more. Step into the fitting room, pick an outfit, and see which parts of you it asks the most of.">
        <FittingRoom />
      </Band>

      <Band id="functions" tone="white" title="How to eat at five functions" lede="Food is part of the fun. A little protein before each one makes the rest easy.">
        <MealTable
          items={EVENTS}
          poster={functionStill}
          label="Five plates on a wooden table that turns: besan chilla, a paneer roll, paneer tikka, egg bhurji with roti, and chicken tikka."
        />
      </Band>

      <Band id="pace" tone="field" title="Steady beats a crash" lede="The scale only tells you how much you lost. What you lost is what shows in the photos.">
        <Scales />
        <Nudge say="Given my date, how fast should I go?" cta="Ask what's steady for me">
          Someone offering 10 kg in a month? Ask us what it would cost you, and what your date really allows.
        </Nudge>
      </Band>

      <Band id="day" tone="white" title="A day while you lean down" lede="An example for someone of about 70 kg.">
        <MealTable
          items={MEALS}
          poster={dayStill}
          label="Four meals on a wooden table that turns: egg bhurji with roti, chicken curry with rice, curd with fruit, and a palak and dal thali."
          note={
            <>
              <b className="tx-num">About {Math.round(MEALS.reduce((n, m) => n + m.protein, 0))} g of protein in the day,</b> with room for one
              small treat. Worked out from India's national food tables. <Ref s="ifct" />
            </>
          }
        />
        <Nudge say="Can you plan my meals for the weeks before the wedding?">Cooking for a house full of guests? We'll plan your plate around theirs.</Nudge>
      </Band>

      <Band id="myths" tone="tint" title="Advice you'll hear in the last month">
        <Myths
          items={[
            { said: "Skip water before the photos to look leaner", call: "no", truth: "You'd be tired, headachy and more likely to faint in heavy clothes. Drink normally." },
            { said: "Stop eating rice and roti completely", call: "no", truth: "Smaller portions do the job. Cutting them out makes the functions much harder and rarely lasts." },
            { said: "Lifting weights will make me bulky for my blouse", call: "no", truth: "Building a lot of muscle takes years of heavy training and extra food. A few months gives you posture and shape." },
            { said: "Go under 1,000 calories for a quick drop", call: "no", truth: "India's guidelines say a weight-loss diet shouldn't fall below 1,000 calories a day.", source: "ninGuide" },
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <Sources evidence={EVIDENCE} />
      <GoalClosing
        title="Tell us the date."
        body="A coach comes back with a week-by-week plan that leaves room for fittings, travel and all five functions."
        next={["You send the message, with the date.", "A coach asks about the outfits, food and health.", "You see the weeks laid out, then decide."]}
      />
    </GoalPage>
  );
}
