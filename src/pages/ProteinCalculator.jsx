import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, MessageCircle, Minus, Plus, RotateCcw, Search } from "lucide-react";
import { FoodArt } from "../components/FoodArt.jsx";
import { Key } from "../components/Key.jsx";
import { FOODS } from "../data/foods.js";
import { EATS, GROUPS, PORTION, PORTIONS, fits } from "../data/portions.js";
import { Band, DoctorFirst, GoalPage, Pick, Questions, Ref, Slide, Sources, Toggles } from "../goals/parts.jsx";
import { pick } from "../goals/sources.js";
import { whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { MEALS, bmiOf, emptyDay, exampleDay, ideas, sum, target, total } from "../lib/protein.js";
import { useInView, useNearViewport } from "../lib/useNearViewport.js";
import "../styles/calculator.css";

const SOURCES = pick("ninRda", "protein", "build", "older", "kidney", "ifct");
const ASK = { message: "Hi Transformica, I used the protein calculator and I'd like a coach to plan my meals." };

const GOALS = [
  { id: "lose", label: "Lose fat" },
  { id: "build", label: "Build muscle" },
  { id: "healthy", label: "Stay healthy" },
];
const NOW = [
  { id: "no", label: "No" },
  { id: "preg-1", label: "Pregnant, months 1 to 3" },
  { id: "preg-2", label: "Pregnant, months 4 to 6" },
  { id: "preg-3", label: "Pregnant, months 7 to 9" },
  { id: "feed-1", label: "Breastfeeding, baby under 6 months" },
  { id: "feed-2", label: "Breastfeeding, baby 6 to 12 months" },
];

/* ─── what the visitor set, kept on this device ─────────────────────────── */
const KEEP = "tx-protein";
const START = { weight: 65, height: 165, goal: "lose", now: "no", senior: false, kidney: false, eats: "veg", day: emptyDay() };
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(KEEP));
    if (!s) return START;
    const day = emptyDay();
    for (const m of MEALS)
      for (const [id, n] of Object.entries(s.day?.[m.id] ?? {})) if (PORTION[id] && n > 0) day[m.id][id] = Math.min(9, Math.round(n));
    const num = (v, lo, hi, or) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or);
    const one = (list, v, or) => (list.some((x) => x.id === v) ? v : or);
    return {
      weight: num(s.weight, 35, 150, 65),
      height: num(s.height, 140, 200, 165),
      goal: one(GOALS, s.goal, "lose"),
      now: one(NOW, s.now, "no"),
      senior: !!s.senior,
      kidney: !!s.kidney,
      eats: one(EATS, s.eats, "veg"),
      day,
    };
  } catch {
    return START;
  }
}

const feet = (cm) => {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} ft ${inches % 12}`;
};
const range = (t) => (t.max ? `${t.min} to ${t.max} g` : `${t.min} g`);
const unitFor = (p, n) => (n === 1 ? p.unit : p.unit.replace(/^1 (\w+)/, (_, w) => `${n} ${{ katori: "katoris", glass: "glasses", bowl: "bowls", plate: "plates", slice: "slices", piece: "pieces", handful: "handfuls", scoop: "scoops" }[w] ?? w}`));
/** "2 rotis", "1 katori dal": a food and how many, the way people say it. */
const say = (p, n) => {
  const name = p.name.toLowerCase();
  const m = p.unit.match(/^1 (katori|glass|bowl|plate|slice|handful|scoop)/);
  const grams = p.unit.match(/^(\d+) g/);
  if (grams) return `${n * grams[1]} g ${name}`;
  if (m) return `${n} ${m[1]}${n > 1 ? (m[1] === "glass" ? "es" : "s") : ""} ${name}`;
  if (p.unit.startsWith("1 ")) return n > 1 && /^(roti|egg|idli|dosa)/.test(name) ? `${n} ${name.replace(/^(roti|egg|idli|dosa)/, "$1s")}` : `${n} ${name}`;
  return `${n} ${name}`;
};

/* ─── your target ───────────────────────────────────────────────────────── */
function You({ s, set }) {
  const [more, setMore] = useState(s.now !== "no" || s.senior || s.kidney);
  const expecting = s.now !== "no";
  return (
    <div className="pc-you">
      {!expecting && (
        <div className="pc-field">
          <p className="pc-label">What do you want?</p>
          <Pick label="Your goal" options={GOALS} value={s.goal} onChange={(goal) => set({ goal })} />
        </div>
      )}
      <Slide label={s.now.startsWith("preg") ? "Weight before pregnancy" : "Weight"} value={s.weight} min={35} max={150} onChange={(weight) => set({ weight })} show={`${s.weight} kg`} />
      <Slide label="Height" value={s.height} min={140} max={200} onChange={(height) => set({ height })} show={`${s.height} cm, ${feet(s.height)}`} />
      <button type="button" className="pc-more" aria-expanded={more} aria-controls="pc-more" onClick={() => setMore(!more)}>
        Pregnant, breastfeeding, over 65 or kidney trouble?
        <ArrowDown size={17} aria-hidden="true" />
      </button>
      <div id="pc-more" className="pc-extra" hidden={!more}>
        <label className="pc-select">
          <span>Pregnant or breastfeeding</span>
          <select value={s.now} onChange={(e) => set({ now: e.target.value })}>
            {NOW.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </label>
        <Toggles
          label="Also true for me"
          options={[
            { id: "senior", label: "I'm over 65" },
            { id: "kidney", label: "I have kidney disease" },
          ]}
          on={["senior", "kidney"].filter((k) => s[k])}
          onChange={(on) => set({ senior: on.includes("senior"), kidney: on.includes("kidney") })}
        />
      </div>
    </div>
  );
}

function Answer({ s, t, onUse }) {
  const day = useMemo(() => exampleDay(s.eats, t.min), [s.eats, t.min]);
  const got = Math.round(total(day).protein);
  const bmi = bmiOf(s.weight, s.height);
  if (s.kidney)
    return (
      <div className="pc-answer">
        <p className="pc-answer__top">Your number comes from your doctor</p>
        <p className="pc-answer__n pc-answer__n--words">Ask first.</p>
        <p>
          With kidney disease, too much protein can do harm, and so can too little. A kidney doctor or renal dietitian sets the amount for
          you. You can still use the tray below to count what you eat and show it to them.
        </p>
      </div>
    );
  return (
    <div className="pc-answer">
      <p className="pc-answer__top">{t.max ? "Your protein for a day" : "Your protein for a day, at least"}</p>
      <p className="pc-answer__n tx-num" aria-live="polite">
        {t.max ? (
          <>
            {t.min}
            <span> to </span>
            {t.max}
          </>
        ) : (
          t.min
        )}
        <small> g</small>
      </p>
      <p>
        {s.now.startsWith("preg") ? (
          <>
            0.83 g for each kilo{s.now === "preg-1" ? "." : ", plus what your baby's growth needs."} <Ref s="ninRda" /> Pregnancy isn't the
            time to lose fat, so we don't set a target for that.
          </>
        ) : s.now.startsWith("feed") ? (
          <>
            0.83 g for each kilo, plus {s.now === "feed-1" ? "16.9" : "13.2"} g for making milk. <Ref s="ninRda" /> It's a floor. A little more
            is fine.
          </>
        ) : (
          <>
            {t.rate[0].toFixed(t.rate[0] === 0.83 ? 2 : 1)} to {t.rate[1].toFixed(1)} g for each kilo.{" "}
            {s.goal === "lose" ? (
              <>
                Eating less costs you muscle, and this much protein protects it. <Ref s="protein" />
              </>
            ) : s.goal === "build" ? (
              <>
                Add strength training, or it does little. Gains level off near the lower number. <Ref s="build" />
              </>
            ) : s.senior ? (
              <>
                Bodies use protein less well after 65, so the floor is higher. <Ref s="older" />
              </>
            ) : (
              <>
                The lower number is India's daily allowance. Aim nearer the top if most of your food is roti and rice. <Ref s="ninRda" />
              </>
            )}
          </>
        )}
      </p>
      {t.counted < s.weight - 2 && (
        <p className="pc-answer__small">
          We counted {Math.round(t.counted)} of your {s.weight} kg, because fat needs less protein than muscle does.
        </p>
      )}
      {s.goal === "lose" && s.now === "no" && bmi < 18.5 && (
        <p className="pc-answer__small">
          <b>Your weight is already low for your height.</b> We wouldn't plan fat loss for you. Try "Build muscle", and see a doctor if you've
          been losing weight without trying.
        </p>
      )}
      <div className="pc-eg">
        <div className="pc-eg__top">
          <p>
            <b>A day that gets you there</b>
          </p>
          <span className="tx-num">{got} g</span>
        </div>
        <ul>
          {MEALS.filter((m) => Object.keys(day[m.id]).length).map((m) => (
            <li key={m.id}>
              <span className="pc-eg__art" aria-hidden="true">
                {Object.keys(day[m.id]).slice(0, 4).map((id) => (
                  <FoodArt key={id} art={PORTION[id].art} size={34} />
                ))}
              </span>
              <span>
                <b>{m.label}</b> {Object.entries(day[m.id]).map(([id, n]) => say(PORTION[id], n)).join(", ")}
              </span>
            </li>
          ))}
        </ul>
        <Key haptic onClick={() => onUse(day)}>
          Put this on my tray
          <ArrowDown size={18} aria-hidden="true" />
        </Key>
      </div>
    </div>
  );
}

/* ─── the tray ──────────────────────────────────────────────────────────── */
function Gauge({ got, t }) {
  const end = t ? (t.max ?? t.min * 1.25) * 1.15 : Math.max(80, got * 1.1);
  const at = (g) => `${Math.min(100, (g / end) * 100)}%`;
  return (
    <span className="pc-gauge" aria-hidden="true">
      {t && <span className="pc-gauge__zone" style={{ left: at(t.min), right: `calc(100% - ${at(t.max ?? end)})` }} />}
      <span className="pc-gauge__fill" style={{ width: at(got) }} data-there={!!t && got >= t.min} />
    </span>
  );
}

function Tray({ s, t, day, meal, setMeal, clear }) {
  const all = total(day);
  const got = Math.round(all.protein);
  return (
    <div className="pc-tray">
      <div className="pc-tray__well pc-tray__sum">
        <p>
          <b className="tx-num">{got} g</b> {t ? (t.max ? `of ${range(t)}` : `of at least ${range(t)}`) : "protein so far"}
        </p>
        <span className="tx-num">{all.kcal ? `about ${(Math.round(all.kcal / 10) * 10).toLocaleString("en-IN")} kcal` : ""}</span>
        <Gauge got={got} t={t} />
      </div>
      <div className="pc-tray__meals" role="radiogroup" aria-label="Which meal you're adding to">
        {MEALS.map((m) => {
          const items = Object.entries(day[m.id]);
          const g = Math.round(sum(day[m.id]).protein);
          return (
            <button key={m.id} type="button" role="radio" aria-checked={meal === m.id} className="pc-tray__well pc-meal" onClick={() => setMeal(m.id)}>
              <span className="pc-meal__top">
                <b>{m.label}</b>
                {items.length > 0 && <span className="tx-num">{g} g</span>}
              </span>
              <span className="pc-meal__food">
                {items.length ? (
                  items.map(([id, n]) => (
                    <span key={id} className="pc-meal__item">
                      <FoodArt art={PORTION[id].art} size={46} />
                      {n > 1 && <i className="tx-num">{n}</i>}
                      <span className="tx-sr">{say(PORTION[id], n)}</span>
                    </span>
                  ))
                ) : (
                  <span className="pc-meal__none">{meal === m.id ? "Add food from the list" : "Empty"}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {got > 0 && (
        <button type="button" className="pc-clear" onClick={clear}>
          <RotateCcw size={16} aria-hidden="true" /> Clear the tray
        </button>
      )}
    </div>
  );
}

function Gap({ s, t, day, add, meal }) {
  if (!t) return null;
  const got = total(day).protein;
  const gap = t.min - got;
  if (got < 1) return null;
  if (gap <= 0.5) {
    const over = t.max && got > t.max * 1.1;
    return (
      <div className="pc-gap" data-there="true">
        <p>
          <b>{over ? "That's more than you need." : "You're there."}</b>{" "}
          {over
            ? "It isn't harmful for healthy adults, but the extra won't build more muscle. Trade some for vegetables and fruit."
            : "Spread it over three or four meals, and keep vegetables on every plate."}
        </p>
      </div>
    );
  }
  const list = ideas(s.eats, gap, day);
  return (
    <div className="pc-gap">
      <p>
        <b className="tx-num">{Math.round(gap)} g to go.</b> Any of these helps. Tap one to add it to {MEALS.find((m) => m.id === meal).label.toLowerCase()}.
      </p>
      <div>
        {list.map((p) => (
          <button key={p.id} type="button" className="pc-idea" onClick={() => add(p.id, p.n)}>
            <FoodArt art={p.art} size={40} />
            <span>
              <b>{p.n > 1 ? `${p.n} × ${p.name}` : p.name}</b>
              <span className="tx-num">
                {p.unit.split(",")[0]}
                {p.n > 1 ? " each" : ""}, +{Math.round(p.got)} g
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── the food list ─────────────────────────────────────────────────────── */
function FoodList({ s, set, day, meal, add }) {
  const [group, setGroup] = useState("dal");
  const [q, setQ] = useState("");
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const can = PORTIONS.filter((p) => fits(p, s.eats));
  const groups = GROUPS.filter((g) => can.some((p) => p.group === g.id));
  const shown = groups.some((g) => g.id === group) ? group : groups[0].id;
  const list = words.length ? can.filter((p) => words.every((w) => `${p.name} ${p.also ?? ""} ${p.unit}`.toLowerCase().includes(w))) : can.filter((p) => p.group === shown);
  const label = MEALS.find((m) => m.id === meal).label.toLowerCase();
  return (
    <div className="pc-list">
      <div className="pc-field">
        <p className="pc-label">What do you eat?</p>
        <Pick label="What you eat" options={EATS} value={s.eats} onChange={(eats) => set({ eats })} />
      </div>
      <label className="pc-search">
        <Search size={19} aria-hidden="true" />
        <span className="tx-sr">Search foods</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, for example rajma" autoComplete="off" />
      </label>
      {!words.length && (
        <div className="pc-tabs" role="radiogroup" aria-label="Kind of food">
          {groups.map((g) => (
            <button key={g.id} type="button" role="radio" aria-checked={shown === g.id} onClick={() => setGroup(g.id)}>
              {g.label}
            </button>
          ))}
        </div>
      )}
      <ul className="pc-foods" aria-label={`Add to ${label}`}>
        {list.map((p) => {
          const n = day[meal][p.id] ?? 0;
          return (
            <li key={p.id} data-on={n > 0}>
              <FoodArt art={p.art} size={48} />
              <span className="pc-foods__name">
                <b>{p.name}</b>
                <span>{p.unit}</span>
              </span>
              <span className="pc-foods__g tx-num">{p.protein < 9.95 ? p.protein.toFixed(1) : Math.round(p.protein)} g</span>
              <span className="pc-step">
                <button type="button" aria-label={`One less ${p.name}`} disabled={!n} onClick={() => add(p.id, -1)}>
                  <Minus size={18} aria-hidden="true" />
                </button>
                <span className="tx-num" aria-live="polite">
                  {n}
                  <span className="tx-sr"> in {label}</span>
                </span>
                <button type="button" aria-label={`Add ${p.name} to ${label}`} disabled={n >= 9} onClick={() => add(p.id, 1)}>
                  <Plus size={18} aria-hidden="true" />
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {!list.length && (
        <p className="pc-none">
          We don't have "{q.trim()}" yet.{" "}
          <button type="button" className="tx-link" onClick={() => setQ("")}>
            See the whole list
          </button>
        </p>
      )}
    </div>
  );
}

/* ─── protein for the calories ──────────────────────────────────────────── */
const PER100 = [
  ["prawns", "Prawns", "nonveg"],
  ["rohu", "Fish, rohu", "nonveg"],
  ["soya", "Soya chunks", "veg"],
  ["chicken-breast", "Chicken breast", "nonveg"],
  ["tofu", "Tofu", "veg"],
  ["egg", "Eggs", "egg"],
  ["moong-dal", "Moong dal", "veg"],
  ["chana", "Chana", "veg"],
  ["paneer", "Paneer", "veg"],
  ["hung-curd", "Hung curd", "veg"],
  ["peanuts", "Peanuts", "veg"],
  ["milk-cow", "Cow's milk", "veg"],
  ["atta", "Roti", "veg"],
  ["almonds", "Almonds", "veg"],
  ["rice", "Rice", "veg"],
]
  .map(([id, name, kind]) => ({ name, kind, v: (FOODS[id].p / FOODS[id].k) * 100 }))
  .sort((a, b) => b.v - a.v);

function PerCalorie() {
  const box = useRef(null);
  const seen = useNearViewport(box, "0px 0px -12% 0px");
  return (
    <div className="pc-per" ref={box} data-seen={seen}>
      <ol>
        {PER100.map((f) => (
          <li key={f.name} data-kind={f.kind}>
            <span>{f.name}</span>
            <span className="pc-per__bar">
              <span style={{ width: `${(f.v / PER100[0].v) * 100}%` }} />
            </span>
            <b className="tx-num">{f.v.toFixed(f.v < 10 ? 1 : 0)} g</b>
          </li>
        ))}
      </ol>
      <p className="pc-per__key">
        <span data-kind="veg">Vegetarian</span>
        <span data-kind="egg">Egg</span>
        <span data-kind="nonveg">Non-veg</span>
      </p>
      <p className="gp-small">
        Grams of protein for every 100 kcal, before cooking oil. <Ref s="ifct" /> Soya chunks, tofu and hung curd use typical pack values.
      </p>
    </div>
  );
}

/* ─── 3 : 1 : 2.5 ───────────────────────────────────────────────────────── */
function Mix() {
  return (
    <div className="pc-mix">
      <ol>
        <li>
          <span className="pc-mix__art" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <FoodArt key={i} art={["roti"]} size={92} />
            ))}
          </span>
          <b className="tx-num">3 parts</b>
          <span>Grain. About 3 rotis, or 90 g of atta or rice.</span>
        </li>
        <li>
          <span className="pc-mix__art" aria-hidden="true">
            <FoodArt art={["bowl", "#E8B93C"]} size={92} />
          </span>
          <b className="tx-num">1 part</b>
          <span>Dal or beans. One katori, or 30 g dry.</span>
        </li>
        <li>
          <span className="pc-mix__art" aria-hidden="true">
            <FoodArt art={["bowl", "#FFFFFF"]} size={92} />
          </span>
          <b className="tx-num">2.5 parts</b>
          <span>Milk or curd. A small katori, about 75 g.</span>
        </li>
      </ol>
      <p className="gp-small">
        That's the mix India's nutrition institute recommends for good protein quality. <Ref s="ninRda" /> Grains are short of one building
        block (lysine) and dal is short of others (methionine and cysteine). Together they cover each other. They don't have to be in the same
        meal, only in the same day.
      </p>
    </div>
  );
}

const FAQS = [
  { q: "Do I weigh food raw or cooked?", a: "Raw, if you weigh it. 30 g of dry dal becomes about a katori once it soaks up water, and the protein stays the same. That's why packet and cooked numbers look so different. This calculator does the conversion for you." },
  { q: "Can I get enough protein as a vegetarian?", a: "Yes. Dal with every main meal, plus curd, paneer, soya, tofu or roasted chana, gets most people to their target. Set the calculator to your diet and look at the example day." },
  { q: "Is a lot of protein bad for the kidneys?", a: "Not in healthy adults. When 28 trials with 1,358 people were pooled, higher protein didn't harm kidney function. It's different if you already have kidney disease, so ask your doctor before you change anything." },
  { q: "Do I need whey?", a: "No. It's milk protein in a scoop, handy when you're short on time or appetite. If your meals already reach the target, it adds nothing." },
  { q: "How much protein can I use in one meal?", a: "There's no hard limit where the rest is wasted. Sharing it over three or four meals is simply easier to eat and keeps you full for longer. About 20 to 35 g at each main meal works for most people." },
  { q: "Why don't your numbers match my app?", a: "Portions and recipes differ. We list what we count as one roti or one katori further up this page, and take protein from India's national food tables. If your katori is bigger, count one and a half as two." },
];

export default function ProteinCalculator() {
  const [s, setS] = useState(restore);
  const [meal, setMeal] = useState("breakfast");
  const set = (part) => setS((was) => ({ ...was, ...part }));
  const t = s.kidney ? null : target(s);
  const day = s.day;
  const got = Math.round(total(day).protein);
  const tray = useRef(null);
  const list = useRef(null);
  const listOn = useInView(list, "-40% 0px -20% 0px");

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(KEEP, JSON.stringify(s));
      } catch {
        // storage is switched off: it just won't be remembered
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [s]);

  const add = (id, n) => {
    tapHaptic(8);
    setS((was) => {
      const now = { ...was.day[meal] };
      const next = Math.min(9, Math.max(0, (now[id] ?? 0) + n));
      if (next) now[id] = next;
      else delete now[id];
      return { ...was, day: { ...was.day, [meal]: now } };
    });
  };
  const use = (d) => {
    set({ day: d });
    tray.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };
  const message = [
    "Hi Transformica! I used the protein calculator.",
    "",
    t ? `My target: ${t.max ? range(t) : `at least ${range(t)}`} a day` : "I'd like help with my protein target.",
    `What I eat now: about ${got} g`,
    ...MEALS.filter((m) => Object.keys(day[m.id]).length).map((m) => `${m.label}: ${Object.entries(day[m.id]).map(([id, n]) => say(PORTION[id], n)).join(", ")}`),
    "",
    "Can a coach help me plan my meals?",
  ].join("\n");

  return (
    <GoalPage theme="protein" sources={SOURCES} ask={ASK}>
      <div id="hero-ctas">
        <header className="gp-hero pc-hero">
          <div className="tx-wrap pc-hero__in">
            <div className="pc-hero__copy">
              <h1 className="tx-h1">Your protein, in rotis and katoris.</h1>
              <p className="gp-hero__lede">Set your weight and goal to see how much you need in a day. Then add up what you eat, in portions you know.</p>
              <You s={s} set={set} />
            </div>
            <Answer s={s} t={t ?? { min: 60, max: null }} onUse={use} />
          </div>
        </header>

        <section className="gp-band gp-band--tint pc-day" id="tray" ref={tray} aria-labelledby="tray-t">
          <div className="tx-wrap">
            <div className="gp-head">
              <h2 id="tray-t" className="tx-h2">
                Add up your day
              </h2>
              <p className="tx-lede">Pick a meal on the tray, then add what you'd normally eat. Be honest with the count, nobody else sees it.</p>
            </div>
            <div className="pc-work">
              <div className="pc-work__tray">
                <Tray s={s} t={t} day={day} meal={meal} setMeal={setMeal} clear={() => set({ day: emptyDay() })} />
                <Gap s={s} t={t} day={day} add={add} meal={meal} />
                {got > 0 && (
                  <Key className="pc-send" variant="light" href={whatsappLink(message)} external>
                    <MessageCircle size={19} className="tx-wa-glyph" aria-hidden="true" />
                    Send my day to a coach
                  </Key>
                )}
              </div>
              <div ref={list}>
                <FoodList s={s} set={set} day={day} meal={meal} add={add} />
              </div>
            </div>
            <p className="gp-small">Your weight and your tray stay on this device. We don't see them unless you send them.</p>
          </div>
        </section>
      </div>

      {/* phones: the total stays in sight while the list scrolls */}
      <div className="pc-mini" data-on={listOn} inert={!listOn}>
        <p>
          <b className="tx-num">{got} g</b> {t && `of ${range(t)}`}
        </p>
        <Gauge got={got} t={t} />
        <div role="radiogroup" aria-label="Meal you're adding to">
          {MEALS.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={meal === m.id} onClick={() => setMeal(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <Band id="per-calorie" tone="white" title="Which foods give the most for the calories?" lede="Dal brings carbs along with its protein, and paneer brings fat. Both are good food. If you're losing fat, build the meal from the top of this list.">
        <PerCalorie />
      </Band>

      <Band id="mix" tone="field" title="Why dal with roti beats either one alone">
        <Mix />
      </Band>

      <Band id="counts" tone="white" title="How we work it out">
        <div className="pc-how">
          <div>
            <h3 className="tx-h3">Your target</h3>
            <table className="pc-table">
              <thead>
                <tr>
                  <th scope="col">Goal</th>
                  <th scope="col">Grams for each kilo</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    Stay healthy <Ref s="ninRda" />
                  </td>
                  <td>0.83 to 1.0</td>
                </tr>
                <tr>
                  <td>
                    Over 65 <Ref s="older" />
                  </td>
                  <td>1.0 to 1.2</td>
                </tr>
                <tr>
                  <td>
                    Lose fat <Ref s="protein" />
                  </td>
                  <td>1.2 to 1.6</td>
                </tr>
                <tr>
                  <td>
                    Build muscle <Ref s="build" />
                  </td>
                  <td>1.6 to 2.0</td>
                </tr>
              </tbody>
            </table>
            <p className="gp-small">
              Above a BMI of 23 we count only half of the extra weight. That's our working rule, so heavier people don't get a target nobody can
              eat. A coach or dietitian may set yours differently.
            </p>
          </div>
          <div>
            <h3 className="tx-h3">Your portions</h3>
            <p className="pc-how__p">
              Each portion is built from its raw ingredients and India's national food tables. <Ref s="ifct" /> One roti is 30 g of atta. One
              katori of dal is 30 g of dry dal. Open the list to compare with your own kitchen.
            </p>
            <details className="pc-all">
              <summary>What we count as one of each</summary>
              <ul>
                {PORTIONS.map((p) => (
                  <li key={p.id}>
                    <b>
                      {p.name}, {unitFor(p, 1)}
                    </b>
                    <span>{p.mix.map(([id, g]) => `${g} g ${FOODS[id].name.toLowerCase()}`).join(", ")}</span>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </div>
      </Band>

      <Band id="doctor" tone="tint" title="Who shouldn't use this on their own">
        <DoctorFirst
          title="Talk to a doctor or dietitian first if"
          items={[
            "You have kidney disease, or a report has shown high creatinine or protein in the urine.",
            "You have serious liver disease, or gout that keeps coming back.",
            "You're pregnant with twins, or your doctor has given you a special diet.",
            "You're under 18. Growing bodies need their own numbers.",
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <section className="gp-end tx-on-ink">
        <div className="tx-wrap">
          <h2 className="tx-h2">Hitting the number is the hard part.</h2>
          <p className="tx-lede">A coach turns it into breakfasts, tiffins and dinners you'd actually cook, and adjusts them every week.</p>
          <div className="gp-end__acts">
            <Key size="lg" haptic to="fitness-test">
              Take the free test
            </Key>
            <Key size="lg" variant="ink" href={whatsappLink(ASK.message)} external>
              <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
              Ask a coach
            </Key>
          </div>
        </div>
      </section>
      <Sources />
    </GoalPage>
  );
}
