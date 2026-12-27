import { lazy, useEffect, useRef, useState } from "react";
import { HeartHandshake, Pause, Play } from "lucide-react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/post-pregnancy.webp";
import { Key } from "../components/Key.jsx";
import { useInView } from "../lib/useNearViewport.js";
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
  Sources,
  useGlide,
} from "./parts.jsx";
import { pick } from "./sources.js";

const Scene = lazy(() => import("../three/goals/RingsScene.jsx"));
const SOURCES = pick("postpartum", "gap", "milk", "ninRda", "protein", "slowFast", "manas", "ifct");
const ASK = { message: "Hi Transformica, I'd like to talk to a coach about getting fit after pregnancy.", light: true };

/* ─── five rings, in order ─────────────────────────────────────────────── */
const RINGS = [
  { name: "Heal", when: "The first days and weeks", color: "#F2856D", do: ["Sleep when you can, eat warm, full meals", "Short, slow walks indoors", "Look after stitches or your C-section scar as you were shown"], go: "Bleeding is easing, and getting up doesn't hurt." },
  { name: "Breathe", when: "As soon as it's comfortable", color: "#F7B267", do: ["Belly breathing, five minutes a day", "Pelvic floor squeezes, every day", "Roll to your side to get out of bed"], go: "You can squeeze and let go without holding your breath." },
  { name: "Walk", when: "Usually within the first 6 weeks", color: "#F5D06F", do: ["10 minutes, then 15, then 20", "The pram or carrier counts", "Stop and rest if bleeding picks up"], go: "Twenty minutes feels easy and nothing leaks, aches or feels heavy." },
  { name: "Get strong", when: "Often from 6 to 12 weeks, after your check-up", color: "#6CC5A1", do: ["Two short strength sessions a week", "Bridges, sit-to-stands, rows", "Build towards 120 active minutes a week"], go: "You can lift the baby and the shopping without bracing your belly." },
  { name: "Lose fat", when: "When the first four feel settled", color: "#5B8DEF", do: ["A small calorie gap, never a crash diet", "Extra food if you're breastfeeding", "About half a kilo a week at most"], go: "There's no finish line here. Hold when you're happy." },
];

/* ─── breathing: the core as a canister ────────────────────────────────── */
function Breath() {
  const box = useRef(null);
  const inView = useInView(box);
  const [on, setOn] = useState(false);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!on || !inView) return undefined;
    let raf = 0;
    const t0 = performance.now() - t * 1000;
    const tick = (now) => {
      setT(((now - t0) / 1000) % 10);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, inView]); // eslint-disable-line react-hooks/exhaustive-deps
  const inhale = t < 4;
  // 0 = breathed out, 1 = full
  const k = inhale ? (1 - Math.cos((t / 4) * Math.PI)) / 2 : (1 + Math.cos(((t - 4) / 6) * Math.PI)) / 2;
  const dome = 92 + k * 26;
  const belly = k * 22;
  const floor = 262 + k * 13;
  return (
    <div className="gp-breath" ref={box}>
      <svg viewBox="0 0 360 330" role="img" aria-label="The core seen from the side. Breathing in, the diaphragm moves down and the belly and pelvic floor soften. Breathing out, the pelvic floor lifts and the belly draws in.">
        <path d="M112 40C86 90 84 220 112 292" className="gp-breath__back" />
        <path d={`M112 ${dome + 18}Q180 ${dome - 34} ${244 + belly * 0.4} ${dome + 18}Q${268 + belly * 1.6} 190 ${242 + belly * 0.3} ${floor - 8}Q178 ${floor + 24} 112 ${floor - 6}Z`} className="gp-breath__fill" />
        <path d={`M112 ${dome + 18}Q180 ${dome - 34} ${244 + belly * 0.4} ${dome + 18}`} className="gp-breath__dome" />
        <path d={`M${244 + belly * 0.4} ${dome + 18}Q${268 + belly * 1.6} 190 ${242 + belly * 0.3} ${floor - 8}`} className="gp-breath__abs" />
        <path d={`M112 ${floor - 6}Q178 ${floor + 24} ${242 + belly * 0.3} ${floor - 8}`} className="gp-breath__floor" />
        <text x="200" y={dome - 24} textAnchor="middle">
          Diaphragm {inhale ? "goes down" : "rises"}
        </text>
        <text x="296" y="172" textAnchor="start">
          Belly
        </text>
        <text x="296" y="191" textAnchor="start">
          {inhale ? "softens" : "draws in"}
        </text>
        <text x="178" y="318" textAnchor="middle">
          Pelvic floor {inhale ? "lets go" : "lifts"}
        </text>
      </svg>
      <div className="gp-breath__side">
        <p className="gp-breath__cue" aria-live="off">
          {on ? (inhale ? "Breathe in" : "Breathe out, and lift") : "Ready when you are"}
          <span className="tx-num">{on ? (inhale ? Math.ceil(4 - t) : Math.ceil(10 - t)) : ""}</span>
        </p>
        <span className="gp-breath__bar">
          <span style={{ width: `${(t / 10) * 100}%` }} />
        </span>
        <Key variant="light" onClick={() => setOn((v) => !v)}>
          {on ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          {on ? "Pause" : "Breathe with me"}
        </Key>
        <p>
          In for four, out for six. As you breathe out, gently lift as if you're stopping wind, then let go fully as you breathe in. Ten
          breaths is one set.
        </p>
        <p>
          Daily pelvic floor training is one of the strongest recommendations for this year. A pelvic floor physiotherapist can check
          you're doing it right. <Ref s="postpartum" />
        </p>
      </div>
    </div>
  );
}

/* ─── the tummy gap ────────────────────────────────────────────────────── */
const GAP = [
  { at: "6 weeks", pct: 60 },
  { at: "6 months", pct: 45.4 },
  { at: "12 months", pct: 32.6 },
];

function Gap() {
  const [i, setI] = useState(0);
  const v = useGlide(GAP[i].pct);
  const wide = 7 + (v - 30) * 0.42;
  return (
    <div className="gp-gap">
      <svg viewBox="0 0 240 280" role="img" aria-label="Tummy muscles from the front, with a gap down the middle that narrows over the year">
        <path d="M52 20C30 90 40 200 62 262H178C200 200 210 90 188 20" className="gp-gap__skin" />
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(${120 + s * wide} 0)`}>
            {[34, 84, 134, 184].map((y) => (
              <rect key={y} x={s > 0 ? 3 : -41} y={y} width="38" height="43" rx="13" className="gp-gap__muscle" />
            ))}
          </g>
        ))}
        <circle cx="120" cy="156" r="5" className="gp-gap__navel" />
      </svg>
      <div>
        <Pick label="Time since birth" options={GAP.map((g, n) => ({ id: n, label: g.at }))} value={i} onChange={setI} />
        <ul className="gp-people" aria-hidden="true">
          {Array.from({ length: 20 }, (_, n) => (
            <li key={n} data-on={n < Math.round(v / 5)} />
          ))}
        </ul>
        <p className="gp-say" aria-live="polite">
          <b className="tx-num">About {Math.round(GAP[i].pct)} in 100 women</b> still have a gap at {GAP[i].at}. <Ref s="gap" />
        </p>
        <h3 className="tx-h3">Check yours in a minute</h3>
        <ol className="gp-steps">
          <li>Lie on your back with your knees bent.</li>
          <li>Put two fingers across your belly button, pointing down.</li>
          <li>Lift just your head. Feel for the two edges of muscle.</li>
          <li>Two finger-widths or more is worth showing a physiotherapist.</li>
        </ol>
        <p className="gp-small">Women with a gap didn't have more back or pelvic pain at one year than women without. It's common, and it usually narrows with time.</p>
      </div>
    </div>
  );
}

/* ─── eating for two again ─────────────────────────────────────────────── */
const FEED = {
  early: { label: "Breastfeeding, 0 to 6 months", kcal: 600, protein: 16.9, add: [["1 katori moong dal", [["moong-dal", 30]]], ["1 glass of milk", [["milk-cow", 200]]], ["Handful of roasted chana", [["chana", 20]]]] },
  late: { label: "Breastfeeding, 7 to 12 months", kcal: 520, protein: 13.2, add: [["1 katori moong dal", [["moong-dal", 30]]], ["1 glass of milk", [["milk-cow", 200]]]] },
  none: { label: "Not breastfeeding", kcal: 0, protein: 0, add: [] },
};

function Feeding() {
  const [f, setF] = useState("early");
  const d = FEED[f];
  const kcal = useGlide(d.kcal);
  const base = 1660;
  return (
    <div className="gp-feed">
      <Pick label="Feeding" options={Object.entries(FEED).map(([id, x]) => ({ id, label: x.label }))} value={f} onChange={setF} />
      <div className="gp-feed__grid">
        <div className="gp-feed__stack" role="img" aria-label={`Around ${base} calories a day, plus ${d.kcal} for breastfeeding`}>
          <span className="gp-feed__milk" style={{ height: `${(kcal / 2300) * 100}%` }}>
            {d.kcal > 0 && <b className="tx-num">+{Math.round(kcal)} kcal</b>}
          </span>
          <span className="gp-feed__base" style={{ height: `${(base / 2300) * 100}%` }}>
            <b className="tx-num">{base.toLocaleString("en-IN")} kcal</b>
            <span>for you</span>
          </span>
        </div>
        <div aria-live="polite">
          {d.kcal > 0 ? (
            <>
              <p className="gp-say">
                Making milk takes about <b className="tx-num">{d.kcal} extra calories</b> and <b className="tx-num">{Math.round(d.protein)} g more protein</b> a
                day. <Ref s="ninRda" />
              </p>
              <p>These cover the protein:</p>
              <ul className="gp-feed__add">
                {d.add.map(([name, mix]) => (
                  <li key={name}>
                    {name}
                    <b className="tx-num">{nutrition(mix).protein.toFixed(1)} g</b>
                  </li>
                ))}
              </ul>
              <p>
                You can still lose fat slowly. In a trial of 40 women, about half a kilo a week from one month after birth didn't affect
                their babies' growth. <Ref s="milk" />
              </p>
            </>
          ) : (
            <p className="gp-say">Your needs are close to what they were before. A small gap of about 300 to 400 calories a day is plenty while you're short of sleep.</p>
          )}
        </div>
      </div>
    </div>
  );
}

const g = (mix) => nutrition(mix).protein;
const MEALS = [
  { when: "Early feed", what: "Milk and 6 soaked almonds", why: "Something by the bed for the 5 am feed", protein: g([["milk-cow", 200], ["almonds", 7]]) },
  { when: "Breakfast", what: "Poha with peanuts, a boiled egg and curd", why: "One hand free. Paneer works in place of the egg", protein: g([["poha", 50], ["peanuts", 20], ["egg", 50], ["curd", 100]]) },
  { when: "Lunch", what: "2 rotis, dal, methi sabzi, 60 g paneer", why: "Dal and paneer do most of the work", protein: g([["atta", 60], ["masoor-dal", 40], ["methi", 60], ["paneer", 60]]) },
  { when: "Evening", what: "Sprouts chaat, a glass of milk, one small gond laddoo", why: "Laddoos are fine. One is a snack, four are a meal", protein: g([["moong", 30], ["milk-cow", 200]]) },
  { when: "Dinner", what: "Khichdi with ghee, curd and sabzi", why: "Warm and quick. Ask someone else to make it", protein: g([["rice", 45], ["moong-dal", 40], ["curd", 100]]) },
];

const FAQS = [
  { q: "When can I start exercising after delivery?", a: "Gentle walking and pelvic floor work can start early, as soon as you feel able. Harder exercise waits until stitches or your scar have healed and bleeding doesn't increase when you move. Many women reach that point between 6 and 12 weeks. Ask at your check-up." },
  { q: "Is it different after a C-section?", a: "The order is the same but the early rings take longer. A C-section is surgery, so avoid heavy lifting until your doctor clears you, and stop if the scar pulls or hurts." },
  { q: "Will losing weight reduce my milk?", a: "Slow loss with enough food hasn't been shown to. In a small trial, women who lost about half a kilo a week from four weeks after birth had babies who grew normally. Crash diets are a different matter, so avoid them." },
  { q: "Will exercise affect my breast milk?", a: "The 2025 Canadian guideline found no sign that exercise lowers the amount or quality of milk. Feeding or pumping before a session is simply more comfortable." },
  { q: "Do tummy belts flatten the belly?", a: "A belt can feel supportive early on, especially after a C-section. It doesn't burn fat or close the gap between the muscles. Breathing, pelvic floor work and strength do more." },
  { q: "My baby is two. Is it too late?", a: "No. Start with the breathing and strength rings anyway, because most women skipped them. Then move on to fat loss." },
];

export default function PostPregnancy() {
  const [stage, setStage] = useState(3);
  const now = RINGS[stage - 1];
  return (
    <GoalPage theme="baby" sources={SOURCES} ask={ASK}>
      <GoalHero
        title="Your body after a baby, one ring at a time."
        lede="You grew a person. Getting strong again has an order: heal, breathe, walk, build strength, then lose fat. Each step sits on the one before, and none of them has to be rushed."
        note="For normal and C-section births, whether your baby is six weeks or two years old."
        stage={
          <SceneBox
            scene={Scene}
            state={{ stage, onRing: (i) => setStage(i + 1) }}
            poster={poster}
            label="A baby's stacking toy with five rings, one for each stage. Rings you haven't reached yet float above the peg."
          >
            <div className="gp-dock gp-dock--rings">
              <Pick label="Stage" options={RINGS.map((r, i) => ({ id: i + 1, label: r.name }))} value={stage} onChange={setStage} />
            </div>
          </SceneBox>
        }
      />

      <Band id="rings" tone="white" title="Five rings, in this order" lede="Move on when the sign appears, whatever the calendar says. If a ring wobbles, go back one.">
        <ol className="gp-rings">
          {RINGS.map((r, i) => (
            <li key={r.name} style={{ "--c": r.color }} data-now={r === now}>
              <span className="gp-rings__o" aria-hidden="true" />
              <div>
                <h3 className="tx-h3">{r.name}</h3>
                <p className="gp-rings__when">{r.when}</p>
                <ul>
                  {r.do.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                <p className="gp-rings__go">
                  <b>{i < 4 ? "Ready for the next ring:" : "How long:"}</b> {r.go}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <p className="gp-small">
          Based on the 2025 Canadian guideline: gentle movement early, harder exercise once wounds have healed and bleeding doesn't increase
          with it, building to 120 minutes a week over four or more days. <Ref s="postpartum" />
        </p>
      </Band>

      <Band id="breathe" tone="tint" title="Start with your breath" lede="Your core works like a soft can: a lid, a floor and walls. Pregnancy stretched all of them. Breathing gets them working together again.">
        <Breath />
      </Band>

      <Band id="gap" tone="field" title="About that gap in the middle" lede="The tummy muscles part to make room for the baby. Most women have some gap at six weeks.">
        <Gap />
      </Band>

      <Band id="food" tone="white" title="Eat for the milk, and for you" lede="Breastfeeding is real work. Cutting food hard in these months costs you energy first.">
        <Feeding />
      </Band>

      <Band id="day" tone="tint" title="One day on your plate" lede="An example for a breastfeeding mother of about 62 kg. Most of it can be eaten with one hand.">
        <DayPlate meals={MEALS} note="a day, where a breastfeeding mother of this weight needs at least 68 g. Drink water whenever you feed." />
      </Band>

      <Band id="moves" tone="field" title="Nap-time strength" lede="For the fourth ring. About twelve minutes, on the bedroom floor, and fine to do in pieces.">
        <MoveCards
          items={[
            { move: "heelslide", name: "Heel slide", dose: "2 sets of 8 each side", why: "Slide the heel out as you breathe out. The lower belly stays flat." },
            { move: "bridge", name: "Glute bridge", dose: "2 sets of 12", why: "Breathe out as you lift. Good for hips tired from feeding." },
            { move: "sitstand", name: "Sit to stand", dose: "2 sets of 10", why: "Add the baby in a carrier once it's easy and you feel steady." },
            { move: "wall", name: "Wall slide", dose: "2 sets of 10", why: "Opens the chest and shoulders after hours of holding and feeding." },
          ]}
        />
      </Band>

      <Band id="proof" tone="white" title="What the research says">
        <Evidence
          items={[
            { sure: 2, source: "postpartum", claim: "Moving lowers the risk of depression", detail: "The 2025 guideline links exercise after birth with 45% lower odds of depression and 37% lower odds of leaking urine.", so: "mood and pelvic floor come before the scale." },
            { sure: 1, source: "milk", claim: "Slow loss didn't affect babies' growth", detail: "Forty overweight, breastfeeding women were followed for ten weeks. Those who lost about half a kilo a week had babies who grew just as well.", so: "half a kilo a week is our ceiling while you feed." },
            { sure: 2, source: "gap", claim: "The gap closes by itself for many", detail: "It was there in 60% of women at six weeks and 33% at a year.", so: "we check it, choose moves around it and don't panic about it." },
          ]}
        />
      </Band>

      <Band id="myths" tone="tint" title="Things people will tell you">
        <Myths
          items={[
            { said: "Rest for forty days and don't move", call: "partly", truth: "Rest matters. So does gentle walking and pelvic floor work, which can start early if you feel up to it. Harder exercise waits for healing.", source: "postpartum" },
            { said: "Eat lots of ghee and laddoos for milk", call: "partly", truth: "You do need more food, about 600 calories a day in the first six months. Three tablespoons of ghee use up about 400 of them and bring no protein, so dal, milk and curd deserve more of the space.", source: "ninRda" },
            { said: "Do crunches to get your stomach back", call: "no", truth: "Not first. If your belly bulges into a ridge when you sit up, crunches are too much for now. Breathing, heel slides and bridges come before them." },
            { said: "Leaking when you sneeze is normal now", call: "no", truth: "It's common, and it can be helped. Daily pelvic floor training lowers the risk, and a physiotherapist can help if it continues.", source: "postpartum" },
          ]}
        />
      </Band>

      <Band id="doctor" tone="white" title="Stop, and get help">
        <DoctorFirst
          title="Call your doctor the same day if"
          items={[
            "Bleeding gets heavier, or starts again after it had stopped.",
            "You have chest pain, trouble breathing, or you faint.",
            "One calf is painful, swollen or hot.",
            "You have a fever, or a wound that's red, open or oozing.",
            "You have a severe headache, blurred vision or high blood pressure.",
          ]}
        >
          <p>Heaviness down below, leaking or pain during exercise isn't an emergency. Pause and ask for a pelvic floor physiotherapist.</p>
        </DoctorFirst>
        <aside className="gp-manas">
          <HeartHandshake size={30} strokeWidth={1.6} aria-hidden="true" />
          <div>
            <h3 className="tx-h3">Feeling low, numb or frightened?</h3>
            <p>
              It happens to many mothers and it gets better with help. Call Tele MANAS free on <a href="tel:14416">14416</a>, day or night,
              in many Indian languages. <Ref s="manas" /> If you might hurt yourself or the baby, go to the nearest hospital or call{" "}
              <a href="tel:112">112</a>.
            </p>
          </div>
        </aside>
      </Band>

      <Questions items={FAQS} />
      <GoalClosing title="Tell us how old the baby is." body="A coach will ask about the birth, feeding, sleep and how you're feeling, then tell you which ring to start on." />
      <Sources />
    </GoalPage>
  );
}
