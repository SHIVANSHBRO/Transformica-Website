// The app on /challenge: a phone with the app's own screens on it, and a key
// for each. The phone works: tell Aasha a meal, tap a glass, lift the week's
// score, write to the coach.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FeatureList } from "../app/FeatureList.jsx";
import { Pic } from "../app/AppIcon.jsx";
import { PHONE_H, PHONE_W, Phone } from "../app/Phone.jsx";
import { FOOD_METHODS, RANKS, START, TARGETS, mealKcal, riskScores } from "../app/data.js";
import { AashaScreen, BodyScreen, CoachScreen, CycleScreen, FoodScreen, HabitsScreen, LibraryScreen, MoveScreen, ProgressScreen, ScoreScreen, TodayScreen } from "../app/screens.jsx";
import { DRAWING, prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";

const PARTS = [
  { id: "today", pic: "streak", label: "Your day", title: "Three rings for the day", text: "Log a meal, drink your water, get your steps in. Close all three and there's a prize to scratch; close one and your streak lives on.", hint: "Tap + Glass until the ring closes, then scratch the prize." },
  { id: "food", pic: "meal", label: "Meals", title: "Say what you ate", text: "Tell Aasha in English, Hindi or Hinglish, and she logs it. Or snap the plate, scan a packet, search, or repeat yesterday's. It's built for Indian food.", hint: "Tap Add on the phone." },
  { id: "coach", pic: "chat", label: "Your coach", title: "Your coach, one message away", text: "Write, send a voice note, share a photo, or film a set and hear what to fix. Your weekly check-in call is on top of this.", hint: "Tap Film a set." },
  { id: "aasha", pic: "discover", label: "Aasha", title: "Questions at 11 at night", text: "Aasha, the AI coach, answers from your own plan and logs, and passes anything important to your coach.", hint: "Tap her, or tap a question." },
  { id: "score", pic: "report", label: "Weekly score", title: "One number for the week", text: "Food, training, water and sleep make a score out of 100, and the app tells you what would lift it fastest today.", hint: "Tap Log, Start and Drink." },
  { id: "progress", pic: "weight", label: "Progress", title: "Watch the line go down", text: "Your weight as a trend, so one bad morning on the scale doesn't matter. Your lifts, photos and measurements sit beside it.", hint: "Tap 1M and 3M." },
  { id: "library", pic: "learn", label: "Library", title: "What to do, what to cook", text: "Over 400 exercises, each with a demo, Indian recipes with the protein worked out, ready-made programmes and short reads.", hint: null },
  { id: "move", pic: "steps", label: "Steps", title: "Steps, walks and runs", text: "Track a walk or a run live, with distance, pace and time, and watch your day climb the hill.", hint: null },
  { id: "habits", pic: "programme", label: "Check-in", title: "Tell your coach how it went", text: "A 30-second check-in every week, so your coach knows what to talk about before the call.", hint: "Answer it and watch your rank go up." },
  { id: "body", pic: "health", label: "Body check", title: "See what you may be short of", text: "Answer a few questions and see which vitamins and minerals are worth testing at your lab, and what to eat meanwhile.", hint: null },
  { id: "cycle", pic: "cycle", label: "Cycle", title: "Train with your cycle", text: "The cycle tracker suggests how hard to push in each phase of the month, and can adjust your plan to match.", hint: null },
];

/** On phones the parts are a row that scrolls sideways: the picked one moves to the middle, so the next shows. */
const keepInView = (key) => {
  const row = key?.parentElement;
  row?.scrollTo({ left: key.offsetLeft - (row.clientWidth - key.offsetWidth) / 2, behavior: prefersReducedMotion() ? "auto" : "smooth" });
};

export function AppTour() {
  const [at, setAt] = useState("today");
  const [kcal, setKcal] = useState(START.kcal);
  const [water, setWater] = useState(2.25);
  const [added, setAdded] = useState([]);
  const [run, setRun] = useState(0);
  const [method, setMethod] = useState("say");
  const [mine, setMine] = useState(false); // the visitor has picked a way to log
  const [asked, setAsked] = useState(null);
  const [picks, setPicks] = useState([null, null, null]);
  const [sent, setSent] = useState(false);
  const scores = useMemo(() => riskScores([true, null, true]), []);
  const cur = PARTS.find((p) => p.id === at);
  const keys = useRef({});

  const go = (id) => {
    tapHaptic(8);
    setAt(id);
    keepInView(keys.current[id]);
  };

  // the food screen goes through the ways to log by itself, until one is picked
  useEffect(() => {
    if (at !== "food") return undefined;
    setRun((r) => r + 1);
    if (mine) return undefined;
    const t = window.setInterval(() => {
      setMethod((m) => {
        const i = FOOD_METHODS.findIndex((x) => x.id === m);
        const order = [...FOOD_METHODS.slice(i + 1), ...FOOD_METHODS.slice(0, i + 1)];
        return (order.find((x) => !added.includes(x.id)) ?? FOOD_METHODS[i]).id;
      });
      setRun((r) => r + 1);
    }, 5600);
    return () => window.clearInterval(t);
  }, [at, mine, added]);

  const box = useRef(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / PHONE_W));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const screens = {
    today: (
      <TodayScreen
        meals={1 + added.length}
        water={water}
        steps={TARGETS.steps + 240}
        onGlass={() => { tapHaptic(8); setWater((w) => Math.min(TARGETS.water, Math.round((w + 0.25) * 100) / 100)); }}
        onSay={() => { setMethod("say"); go("food"); }}
        onScore={() => go("score")}
      />
    ),
    food: (
      <FoodScreen
        methodId={method}
        kcal={kcal}
        added={added}
        run={run}
        onPick={(id) => { tapHaptic(8); setMine(true); setMethod(id); setRun((r) => r + 1); }}
        onAdd={(m) => { tapHaptic(10); setAdded((a) => (a.includes(m.id) ? a : [...a, m.id])); setKcal((k) => k + mealKcal(m)); }}
      />
    ),
    coach: <CoachScreen />,
    aasha: <AashaScreen asked={asked} onAsk={(i) => { tapHaptic(6); setAsked(i); }} />,
    score: <ScoreScreen />,
    progress: <ProgressScreen />,
    library: <LibraryScreen />,
    move: <MoveScreen steps={7640} />,
    habits: <HabitsScreen picks={picks} onPick={(row, i) => setPicks((p) => p.map((v, j) => (j === row ? i : v)))} submitted={sent} onSubmit={() => setSent(true)} xp={RANKS.start + (sent ? RANKS.reward : 0)} />,
    body: <BodyScreen scores={scores} />,
    cycle: <CycleScreen />,
  };
  // a screen is made when it's first opened, so the page doesn't carry all eleven
  const seen = useRef(new Set());
  seen.current.add(at);

  return (
    <>
      <div className="cc-app">
        <div className="cc-app__keys" role="group" aria-label="Parts of the app">
          {PARTS.map((p) => (
            <button key={p.id} ref={(el) => { keys.current[p.id] = el; }} type="button" aria-pressed={p.id === at} onClick={() => go(p.id)}>
              <span aria-hidden="true">
                <Pic name={p.pic} size={24} />
              </span>
              {p.label}
            </button>
          ))}
        </div>
        <div className="cc-app__phone" ref={box} style={DRAWING ? { aspectRatio: `${PHONE_W} / ${PHONE_H}` } : { height: PHONE_H * scale }}>
          <Phone scale={scale} label={`The Transformica app: ${cur.title.toLowerCase()}`}>
            {PARTS.filter((p) => seen.current.has(p.id)).map((p) => (
              <div key={p.id} className="ap-screen" data-on={p.id === at} inert={p.id !== at} aria-hidden={p.id !== at || undefined}>
                {screens[p.id]}
              </div>
            ))}
          </Phone>
        </div>
        <div className="cc-app__say" aria-live="polite">
          <div key={at}>
            <h3 className="tx-h3">{cur.title}</h3>
            <p>{cur.text}</p>
            {cur.hint && <p className="cc-app__hint">Try it: {cur.hint.charAt(0).toLowerCase() + cur.hint.slice(1)}</p>}
          </div>
        </div>
      </div>
      <FeatureList className="cc-more" />
    </>
  );
}
