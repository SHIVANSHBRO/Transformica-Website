import { lazy, useEffect, useRef, useState } from "react";
import { Baby, HeartHandshake, MessageCircle, Pause, Play, Ruler, Salad, TestTubeDiagonal } from "lucide-react";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/post-pregnancy.webp";
import coreStill from "../assets/goals/baby-core.webp";
import dayStill from "../assets/goals/baby-day.webp";
import moveStill from "../assets/goals/baby-move.webp";
import { Key } from "../components/Key.jsx";
import { tapHaptic } from "../lib/haptics.js";
import { useInView } from "../lib/useNearViewport.js";
import { ASKS } from "./asks.js";
import { FigureHero, GoalClosing, MealTable, Nudge, Voice, WithCoach } from "./coach.jsx";
import { MoveStage } from "./MoveStage.jsx";
import { withStills } from "./moveStills.js";
import { AskKey, Band, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Slide, Sources, Toggles, useGlide, useNote } from "./parts.jsx";
import { cite, pick } from "./sources.js";
import { startShape } from "../three/people.js";

const MotherScene = lazy(() => {
  startShape("woman"); // she loads alongside the scene's code, not after it
  return import("../three/goals/MotherScene.jsx");
});
const CoreScene = lazy(() => import("../three/goals/CoreScene.jsx"));
const SOURCES = pick("postpartum", "gap", "milk", "milkFood", "ninRda", "ifct");
const ASK = { message: ASKS["post-pregnancy"] };

/* ─── what bothers you ─────────────────────────────────────────────────── */
const SPOTS = [
  { id: "back", side: "l", at: 25, label: "Aching back", say: "back and shoulder pain", title: "A back that does all the holding", why: "Feeding, lifting and bending all day, with a middle that's still weak, leaves the back and shoulders to do the work.", coach: "adds rows, wall slides and bridges, about twelve minutes at nap time, and shows you how to lift the baby without the ache." },
  { id: "tummy", side: "l", at: 53, label: "Soft tummy", say: "my tummy", title: "A tummy that still looks pregnant", why: "The two halves of the muscle moved apart to make room. In one study, 6 in 10 women had that gap at six weeks, and 1 in 3 at a year.", coach: "shows you how to check yours, then builds up from breathing to full strength. No crunches first." },
  { id: "floor", side: "l", at: 80, label: "Leaking", say: "leaking when I sneeze or jump", title: "Leaks when you sneeze or jump", why: "The pelvic floor carried nine months of weight. Leaking is common after that, and daily training lowers the risk.", coach: "fits it into your day in two-minute pieces, and brings in a physiotherapist's advice if it isn't easing." },
  { id: "energy", side: "r", at: 17, label: "No time or sleep", say: "no time and no sleep", title: "Broken nights, no free hour", why: "Short sleep makes you hungrier the next day, and a one-hour workout is a fantasy right now.", coach: "plans 10 to 15-minute sessions you can stop halfway, and meals you can eat with one hand." },
  { id: "feeding", side: "r", at: 47, label: "Breastfeeding", say: "losing weight while breastfeeding", title: "Will losing weight touch the milk?", why: "Making milk takes about 600 extra calories a day at first. A crash diet takes them out of you.", coach: "keeps the pace at half a kilo a week or less, and adds the extra protein in food you already eat." },
];

/* ─── where are you now? ───────────────────────────────────────────────── */
const STAGES = [
  { name: "Heal", color: "#F2856D", do: ["Sleep when you can, and eat warm, full meals.", "Short, slow walks indoors.", "Look after stitches or your scar the way you were shown."], go: "bleeding is easing and getting up doesn't hurt" },
  { name: "Breathe", color: "#F7B267", do: ["Belly breathing, five minutes a day.", "Pelvic floor squeezes, every day.", "Roll to your side to get out of bed."], go: "you can squeeze and let go without holding your breath" },
  { name: "Walk", color: "#E9C24E", do: ["Ten minutes today. Add five each week. The pram counts.", "Heel slides and bridges on alternate days.", "Rest if bleeding picks up."], go: "twenty minutes feels easy and nothing leaks or feels heavy" },
  { name: "Get strong", color: "#4DB891", do: ["Two short strength sessions a week.", "Bridges, sit-to-stands and rows, about twelve minutes.", "Build towards 120 active minutes a week."], go: "you can lift the baby and the shopping without bracing" },
  { name: "Lose fat", color: "#6C9BF5", do: ["A small calorie gap, never a crash diet.", "Three strength sessions, and a walk most days.", "About half a kilo a week at most."], go: "you're happy with where you are" },
];
const since = (w) => (w < 13 ? `${w} week${w === 1 ? "" : "s"}` : w < 104 ? `${Math.round(w / 4.345)} months` : "2 years or more");
/** Which stage fits, from the weeks since the birth. A C-section waits longer, and leaking or a gap comes first. */
export function stageFor({ weeks, birth, signs }) {
  const starts = birth === "c" ? [0, 4, 7, 12, 20] : [0, 2, 5, 8, 16];
  const byTime = starts.filter((s) => weeks >= s).length - 1;
  return { stage: signs && byTime > 2 ? 2 : byTime, held: signs && byTime > 2 };
}

function WhereNow() {
  const note = useNote();
  const [me, setMe] = useState({ weeks: 12, birth: "n", signs: false });
  const { stage, held } = stageFor(me);
  const s = STAGES[stage];
  const set = (part) => {
    const next = { ...me, ...part };
    setMe(next);
    note("birth", `Baby is ${since(next.weeks)} old. ${next.birth === "c" ? "C-section" : "Normal birth"}.${next.signs ? " I leak, feel heavy, or have a gap." : ""}`);
  };
  return (
    <div className="gp-where" style={{ "--c": s.color }}>
      <div className="gp-where__ask">
        <Slide label="How old is the baby?" min={1} max={104} value={me.weeks} onChange={(weeks) => set({ weeks })} show={since(me.weeks)} ends={["1 week", "2 years"]} />
        <Pick label="The birth" options={[{ id: "n", label: "Normal birth" }, { id: "c", label: "C-section" }]} value={me.birth} onChange={(birth) => set({ birth })} />
        <Toggles label="Also" options={[{ id: "signs", label: "I leak, feel heavy, or have a gap", note: "A gap is two fingers or more at the belly button" }]} on={me.signs ? ["signs"] : []} onChange={(on) => set({ signs: on.length > 0 })} />
      </div>
      <div className="gp-where__out" aria-live="polite">
        <ol className="gp-where__bar" aria-label={`Stage ${stage + 1} of 5: ${s.name}`}>
          {STAGES.map((x, i) => (
            <li key={x.name} data-on={i === stage} data-done={i < stage} style={{ "--k": x.color }}>
              <span>{x.name}</span>
            </li>
          ))}
        </ol>
        <div key={s.name} className="gp-where__card">
          <h3>This week: {s.name.toLowerCase()}</h3>
          <ul>
            {s.do.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <p>
            {held ? "Because of what you ticked, we'd spend a few weeks here before heavier work. " : ""}
            <b>Move on when</b> {s.go}.
          </p>
          <AskKey size="lg" block>
            {stage < 2 ? "Ask a coach what comes after this" : "Get this planned for me"}
          </AskKey>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  { icon: MessageCircle, when: "Day 1", title: "You tell us about the birth", text: "How it went, how feeding is going, how you sleep and how you feel. Voice notes are fine, at any hour." },
  { icon: TestTubeDiagonal, when: "Week 1", title: "We read your reports", text: "Haemoglobin, thyroid, B12 and vitamin D are often low after a baby. We explain each number in plain words and build your food around them." },
  { icon: Salad, when: "Week 1", title: "A dietitian plans the food", text: "Enough for you and for the milk, from what your family already cooks. Laddoos included, in the right number." },
  { icon: Baby, when: "Weeks 2 to 11", title: "Sessions that fit into a nap", text: "Ten to fifteen minutes, at home. Your coach checks in 1-on-1 every week and moves things around when the baby's routine changes." },
  { icon: Ruler, when: "Week 12", title: "We look at what came back", text: "Strength, waist, energy, the leaks and the gap. Then you decide what's next." },
];
const GET = ["Diet and home workout plan written for you", "Analysis of a blood report you send us. The tests are done at your lab", "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working", "Not happy with your plan? We change it, up to 2 times", "The Transformica app, with measurements and photos side by side"];

/* ─── the core that breathes ───────────────────────────────────────────── */
const PARTS = {
  lid: ["Diaphragm", "The lid. It drops as you breathe in and floats back up as you breathe out."],
  walls: ["Deep belly", "A corset that wraps right round to the spine. It softens on the way in and draws in on the way out."],
  gap: ["The gap", "Where the two halves of the front muscle meet. The band between them stretched for the baby, and tightens again slowly."],
  floor: ["Pelvic floor", "The floor. Let it go as you breathe in. Lift it gently as you breathe out, as if you're stopping wind."],
};
const GAP = [
  { id: 0, label: "6 weeks", pct: 60, open: 1 },
  { id: 1, label: "6 months", pct: 45.4, open: 0.62 },
  { id: 2, label: "12 months", pct: 32.6, open: 0.32 },
];

function CoreModel() {
  const box = useRef(null);
  const inView = useInView(box);
  const [on, setOn] = useState(false);
  const [beat, setBeat] = useState({ way: "in", left: 4 });
  const [part, setPart] = useState(null);
  const [gap, setGap] = useState(0);
  const breath = useRef(null);
  const bar = useRef(null);
  const marks = useRef({});
  const tags = useRef({});
  for (const id of Object.keys(PARTS))
    marks.current[id] = (x, y) => {
      const el = tags.current[id];
      if (!el) return;
      // beside the muscle, or over it where the box ends
      const at = id === "walls" ? Math.min(x + 12, el.parentNode.clientWidth - el.offsetWidth - 8) : x - el.offsetWidth / 2;
      el.style.transform = `translate(${at.toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`;
    };
  // in for four, out for six; the model follows, second by second
  useEffect(() => {
    if (!on || !inView) {
      breath.current = null;
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const t = ((now - t0) / 1000) % 10;
      breath.current = t < 4 ? (1 - Math.cos((t / 4) * Math.PI)) / 2 : (1 + Math.cos(((t - 4) / 6) * Math.PI)) / 2;
      if (bar.current) bar.current.style.transform = `scaleX(${t < 4 ? t / 4 : 1 - (t - 4) / 6})`;
      const way = t < 4 ? "in" : "out";
      const left = Math.ceil(t < 4 ? 4 - t : 10 - t);
      setBeat((b) => (b.way === way && b.left === left ? b : { way, left }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, inView]);
  const pct = useGlide(GAP[gap].pct);
  return (
    <div className="gp-core" ref={box}>
      <SceneBox
        scene={CoreScene}
        state={{ breath, gap: GAP[gap].open, part, marks }}
        poster={coreStill}
        className="gp-core__box"
        label="The core as a working model: ribs and diaphragm on top, the deep belly muscles round the sides, the front muscles with a gap between them, and the pelvic floor below."
        overlay={
          <div className="gp-tags gp-tags--core" data-look={part ?? ""}>
            {Object.entries(PARTS).map(([id, [name]]) => (
              <button
                key={id}
                ref={(el) => (tags.current[id] = el)}
                type="button"
                aria-pressed={part === id}
                onClick={() => {
                  tapHaptic(8);
                  setPart(part === id ? null : id);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        }
      />
      <div className="gp-core__side">
        <div className="gp-breathe" data-on={on} data-way={beat.way}>
          <p className="gp-breathe__cue">
            {on ? (beat.way === "in" ? "Breathe in" : "Breathe out, and lift") : "Try ten breaths"}
            {on && <span className="tx-num">{beat.left}</span>}
          </p>
          <span className="gp-breathe__bar" aria-hidden="true">
            <span ref={bar} />
          </span>
          <Key
            onClick={() => {
              setPart(null);
              setOn((v) => !v);
            }}
          >
            {on ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            {on ? "Pause" : "Breathe with me"}
          </Key>
          <p>In for four, out for six. This is the first exercise of every plan we write after a birth, and you can do it with the baby on you.</p>
        </div>
        <p className="gp-core__part" aria-live="polite">
          {part ? (
            <>
              <b>{PARTS[part][0]}.</b> {PARTS[part][1]}
            </>
          ) : (
            <>
              <b>Lid, walls, floor.</b> Pregnancy stretched all three. Tap a label to see what each one does.
            </>
          )}
        </p>
        <div className="gp-core__gap">
          <p>
            <b>How the gap closes</b>
          </p>
          <Pick label="Time since birth" options={GAP} value={gap} onChange={setGap} />
          <p aria-live="polite">
            <b className="tx-num gp-core__n">{Math.round(pct)} in 100</b> women still have it at {GAP[gap].label}. <Ref s="gap" />
          </p>
        </div>
        <details className="gp-check">
          <summary>Check yours in a minute</summary>
          <ol>
            <li>Lie on your back with your knees bent.</li>
            <li>Put two fingers across your belly button, pointing down.</li>
            <li>Lift just your head and feel for the two edges of muscle.</li>
            <li>Two finger-widths or more? Tell your coach. We'll choose your moves around it.</li>
          </ol>
        </details>
      </div>
    </div>
  );
}

/* ─── food ─────────────────────────────────────────────────────────────── */
const g = (mix) => nutrition(mix).protein;
const FEED = {
  early: { label: "Breastfeeding, 0 to 6 months", kcal: 600, protein: 16.9 },
  late: { label: "Breastfeeding, 7 to 12 months", kcal: 520, protein: 13.2 },
  none: { label: "Not breastfeeding", kcal: 0, protein: 0 },
};
const MEALS = [
  { dish: "milk-almonds", when: "The 5 am feed", title: "Milk and 6 soaked almonds", tip: "Keep them by the bed.", protein: g([["milk-cow", 200], ["almonds", 7]]) },
  { dish: "poha", when: "Breakfast", title: "Poha with peanuts, an egg and curd", tip: "One hand free. Paneer works in place of the egg.", protein: g([["poha", 50], ["peanuts", 20], ["egg", 50], ["curd", 100]]) },
  { dish: "mother-thali", when: "Lunch", title: "2 rotis, dal, methi, curd, 60 g paneer", tip: "Dal and paneer do most of the work.", protein: g([["atta", 60], ["masoor-dal", 40], ["methi", 60], ["paneer", 60], ["curd", 80]]) },
  { dish: "sprouts", when: "Evening", title: "Sprouts chaat, milk, one gond laddoo", tip: "One laddoo is a snack. Four are a meal.", protein: g([["moong", 30], ["milk-cow", 200]]) },
  { dish: "khichdi", when: "Dinner", title: "Khichdi with ghee, curd and sabzi", tip: "Warm and quick. Ask someone else to make it.", protein: g([["rice", 45], ["moong-dal", 40], ["curd", 100]]) },
];

function Food() {
  const note = useNote();
  const [f, setF] = useState("early");
  const d = FEED[f];
  const items = d.kcal ? MEALS : MEALS.slice(1);
  const [kcal, protein] = [useGlide(d.kcal), useGlide(d.protein)];
  const sum = Math.round(items.reduce((n, m) => n + m.protein, 0));
  return (
    <>
      <div className="gp-feed">
        <Pick
          label="Feeding"
          options={Object.entries(FEED).map(([id, x]) => ({ id, label: x.label }))}
          value={f}
          onChange={(v) => {
            setF(v);
            note("feeding", FEED[v].label);
          }}
        />
        <dl className="gp-read">
          <div>
            <dt>Extra food a day</dt>
            <dd className="tx-num">{d.kcal ? `+${Math.round(kcal / 10) * 10} kcal` : "None"}</dd>
          </div>
          <div>
            <dt>Extra protein</dt>
            <dd className="tx-num">{d.kcal ? `+${Math.round(protein)} g` : "None"}</dd>
          </div>
        </dl>
      </div>
      <MealTable
        items={items}
        poster={dayStill}
        label="A day of meals on a wooden table that turns: milk and almonds, poha with egg, a thali with paneer, sprouts chaat with a laddoo, and khichdi."
        note={
          <>
            <b className="tx-num">About {sum} g of protein in the day,</b> worked out from India's national food tables. <Ref s="ifct" />{" "}
            {d.kcal ? (
              <>
                A breastfeeding mother of 62 kg needs at least {Math.round(62 * 0.83 + d.protein)} g. <Ref s="ninRda" /> In a trial of 40 women,
                losing about half a kilo a week from one month after birth didn't affect their babies' growth. <Ref s="milk" />
              </>
            ) : (
              <>Your needs are close to what they were before. A gap of 300 to 400 calories a day is plenty while you're short of sleep.</>
            )}
          </>
        }
      />
    </>
  );
}

const FAQS = [
  { q: "When can I start exercising after delivery?", a: "Walking and pelvic floor work can start as soon as you feel able. Harder exercise waits until your stitches or scar have healed and bleeding doesn't increase when you move. For many women that's between 6 and 12 weeks.", from: cite(["postpartum", "Canadian guideline, 2025"]) },
  { q: "Is it different after a C-section?", a: "The order is the same but the early stages take longer. A C-section is surgery, so heavy lifting waits until you've been cleared at your check-up, and you stop if the scar pulls or hurts. Your coach plans for it from day one." },
  { q: "Will losing weight reduce my milk?", a: "Not if you lose it slowly and eat enough. In a small trial, women who lost about half a kilo a week from four weeks after birth had babies who grew normally. While you breastfeed you need about 330 to 400 more calories a day than before the pregnancy, so we don't write strict diets.", from: cite(["milk", "New England Journal of Medicine, 2000"], ["milkFood", "CDC"]) },
  { q: "I only get ten minutes. Is that worth it?", a: "Yes. Short sessions add up: ten minutes a day is over an hour a week. The sessions are written so you can stop when the baby wakes and finish later." },
  { q: "Do tummy belts flatten the belly?", a: "A belt can feel supportive early on, especially after a C-section. It doesn't burn fat, and it hasn't been shown to close the gap between the muscles. The gap closes by itself for many women: it was there in 60% at six weeks and 33% at a year.", from: cite(["gap", "British Journal of Sports Medicine, 2016"]) },
  { q: "My baby is two. Is it too late?", a: "No. Muscle responds to training and fat responds to food, however old your child is. We check your deep belly muscles and pelvic floor first and start there if they need it. Then we move on to strength and fat loss." },
  { q: "Which signs after a birth shouldn't wait?", a: "Heavier bleeding, chest pain or breathlessness, a painful or swollen calf, a fever, a wound that's red or oozing, a severe headache or blurred vision. Call your hospital the same day for any of these." },
];
const EVIDENCE = [
  { sure: 2, source: "postpartum", claim: "Moving lowers the risk of depression", detail: "The 2025 guideline links exercise after birth with 45% lower odds of depression and 37% lower odds of leaking urine.", so: "mood and pelvic floor come before the scale." },
  { sure: 1, source: "milk", claim: "Slow loss didn't affect babies' growth", detail: "Forty overweight, breastfeeding women were followed for ten weeks. Those who lost about half a kilo a week had babies who grew just as well.", so: "half a kilo a week is our ceiling while you feed." },
  { sure: 2, source: "gap", claim: "The gap closes by itself for many", detail: "It was there in 60% of women at six weeks and 33% at a year.", so: "we check it, choose moves around it and don't panic about it." },
];

const CORAL = { glow: "#F2856D", work: "#FF6A3D", top: "#FFD6C2", bottom: "#4A2136", floor: "#FBE7DC", edge: "#EFC4B0", mat: "#E59A83", seat: "#E8765C", wall: "#FFF6EF", rim: "#FFDCC9" };
const NAP = withStills("baby", [
  { move: "heelslide", name: "Heel slide", dose: "2 sets of 8 each side", why: "Slide the heel out as you breathe out. The lower belly stays flat." },
  { move: "napbridge", name: "Glute bridge", dose: "2 sets of 12", why: "Breathe out as you lift. Good for hips tired from feeding." },
  { move: "napsit", name: "Sit to stand", dose: "2 sets of 10", why: "Add the baby in a carrier once it's easy and you feel steady." },
  { move: "napwall", name: "Wall slide", dose: "2 sets of 10", why: "Opens the chest and shoulders after hours of holding and feeding." },
]);

export default function PostPregnancy() {
  return (
    <GoalPage theme="baby" sources={SOURCES} ask={ASK}>
      <FigureHero
        title="You made a person. Let's get you strong after pregnancy."
        lede="A coach who plans around feeds, broken sleep and healing. Your deep muscles first, then strength, then fat loss, at home and in short sessions."
        facts={["Normal and C-section births, six weeks to two years on", "Certified dietitians behind your coach", "7-day money-back on Pro and Pro Max"]}
        scene={MotherScene}
        poster={poster}
        label="A mother in frosted glass holding her sleeping baby on her shoulder, with the muscles of her core lit inside."
        spots={SPOTS}
        prompt="Tap what's bothering you. See what's behind it, and what a coach does about it."
      />

      <Band id="where" tone="white" title="Where are you now?" lede="There's an order to this, and it depends on you more than on the calendar. Move the slider and see your week.">
        <WhereNow />
      </Band>

      <Band id="kanika" tone="tint" title="With a baby and a job, three workouts a week">
        <Voice id="kanika" part="I tried several times but found it really difficult to lose weight and manage my work as well, along with the baby. Transformica really helped me to achieve my goal. I had lost 7 kg in the first 2 months, and I had started to see results." stats={[["7 kg", "lost in the first two months"], ["3", "workouts a week, no more"]]} />
      </Band>

      <Band id="help" tone="white" title="How we help you, week by week" lede="Nobody hands you a chart and disappears. One coach stays with you, and makes room when the baby changes your days.">
        <WithCoach steps={STEPS} get={GET} />
      </Band>

      <Band id="core" tone="ink" title="It starts deeper than your abs" lede="Your core is a soft can that breathes: a lid, walls and a floor. Get them working together again and the tummy, the back and the leaks all get easier.">
        <CoreModel />
        <Nudge say="Can a coach check my core and tell me where to start?">Not sure you're doing it right? Show a coach.</Nudge>
      </Band>

      <Band id="food" tone="tint" title="Eat for the milk, and for you" lede="Breastfeeding is real work. Cutting food hard in these months costs you energy first.">
        <Food />
      </Band>

      <Band id="moves" tone="white" title="Nap-time strength" lede="About twelve minutes, on the bedroom floor, and fine to do in pieces. Start once walking feels easy.">
        <MoveStage
          items={NAP}
          set="nap"
          breathing
          pace={0.8}
          colors={CORAL}
          poster={moveStill}
          label="A 3D mother exercising beside a wooden cradle where her baby sleeps: heel slide, glute bridge, sit to stand and wall slide. The muscles that work light up."
        />
        <Nudge say="I had a baby recently. Which of these exercises should I start with?">Had a C-section, or still sore? Tell a coach, and they'll pick your first move.</Nudge>
      </Band>

      <Band id="myths" tone="field" title="Things people will tell you">
        <Myths
          items={[
            { said: "Rest for forty days and don't move", call: "partly", truth: "Rest matters. So does gentle walking and pelvic floor work, which can start early if you feel up to it. Harder exercise waits for healing.", source: "postpartum" },
            { said: "Eat lots of ghee and laddoos for milk", call: "partly", truth: "You do need more food, about 600 calories a day in the first six months. Three tablespoons of ghee use up about 400 of them and bring no protein, so dal, milk and curd deserve more of the space.", source: "ninRda" },
            { said: "Do crunches to get your stomach back", call: "no", truth: "Not first. If your belly bulges into a ridge when you sit up, crunches are too much for now. Breathing, heel slides and bridges come before them." },
            { said: "Leaking when you sneeze is normal now", call: "no", truth: "It's common, and it can be helped. Daily pelvic floor training lowers the risk, and a physiotherapist can help if it continues.", source: "postpartum" },
          ]}
        />
        <aside className="gp-low">
          <HeartHandshake size={30} strokeWidth={1.6} aria-hidden="true" />
          <div>
            <h3 className="tx-h3">Feeling low, numb or frightened?</h3>
            <p>
              It happens to many mothers and it gets better with help. Talk to your Transformica coach. They'll help you in the best possible way.
              If you might hurt yourself or the baby, call <a href="tel:112">112</a>.
            </p>
            <AskKey extra="I'd like to talk about how I've been feeling.">Talk to a coach</AskKey>
          </div>
        </aside>
      </Band>

      <Questions items={FAQS} />
      <Sources evidence={EVIDENCE} />
      <GoalClosing title="Tell us how old the baby is." body="That's enough to begin. A coach writes back, asks about the birth, feeding and sleep, and tells you where they'd start." next={["You send the message, between feeds is fine.", "A coach asks about you first, then the baby.", "You hear your first week, then decide."]} />
    </GoalPage>
  );
}
