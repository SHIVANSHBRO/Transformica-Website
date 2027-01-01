// The shoulder on /injury-rehab: every part with its name on it, what goes
// wrong with them, and why it pinches when the arm goes up.
import { lazy, useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { tapHaptic } from "../lib/haptics.js";
import { AskKey, Pick, Ref, SceneBox, Slide, Toggles, useNote } from "./parts.jsx";

const ShoulderScene = lazy(() => import("../three/goals/ShoulderScene.jsx"));
// pictures from the scenes: shown until the 3D is ready, and in its place where it can't run
const FILES = import.meta.glob("../assets/goals/shoulder/*.webp", { eager: true, query: "?url", import: "default" });
const still = (name) => FILES[`../assets/goals/shoulder/${name}.webp`];
const LIGHT = { glow: "#FF9A2E", rim: "#7FB8FF" };

/* ─── every part, with its name on it ──────────────────────────────────── */
const PARTS = {
  collar: { label: "Collarbone", aka: "Clavicle", does: "The strut that holds your arm out to the side. It's the only bone tying your arm to the rest of your skeleton.", hurt: "Falls. Landing on the shoulder or an outstretched hand can break it, most often in the middle." },
  joint: { label: "AC joint", aka: "Where the collarbone meets the acromion", does: "A small joint on top of the shoulder that gives a little each time your arm goes up.", hurt: "Landing on the point of the shoulder, off a bike or in a tackle. Years of very heavy pressing can make it sore too." },
  roof: { label: "Acromion", aka: "The roof of the shoulder", does: "A shelf of bone from your shoulder blade. Press the top of your shoulder and you're touching it.", hurt: "It rarely breaks. What suffers is what lives underneath: the bursa and the tendon below it." },
  hook: { label: "Coracoid", aka: "Coracoid process", does: "A hook of bone that ligaments and the shorter biceps tendon hang from, like a peg on a wall.", hurt: "Hardly ever hurt by itself. It's tender to press in most people, so a sore spot here means little on its own." },
  blade: { label: "Shoulder blade", aka: "Scapula", does: "The base everything stands on. It tips up as your arm lifts, and carries the roof out of the way.", hurt: "The bone seldom is. But athletes whose blade moved poorly had 43% more shoulder pain later on.", source: "bladeMoves" },
  ball: { label: "Ball", aka: "Head of the humerus", does: "The top of your arm bone. It's far bigger than the socket it sits in, which is why your arm can reach almost anywhere.", hurt: "It can slip out of its socket in a fall or a tackle. In older people a fall can crack the neck just below it." },
  socket: { label: "Socket", aka: "Glenoid", does: "A shallow dish on the shoulder blade. Think of a golf ball on a tee: free to move, easy to knock off.", hurt: "A dislocation can chip its front edge. With age the smooth lining can wear thin, and that's arthritis." },
  rim: { label: "Labrum", aka: "The rim of the socket", does: "A rubbery ring that deepens the dish, and the place where the long biceps tendon starts.", hurt: "Hard throwing, a dislocation, or a fall on a straight arm. Scans also show tears in over half of people aged 45 to 60 who have no pain.", source: "rimScan" },
  sleeve: { label: "Capsule", aka: "Joint capsule", does: "A loose sleeve that seals the joint. It hangs in folds, so there's slack left when your arm goes overhead.", hurt: "In a frozen shoulder it thickens and shrinks until the arm can't get past halfway." },
  bursa: { label: "Bursa", aka: "Subacromial bursa", does: "A slippery cushion between the roof and the tendon, so the two can glide.", hurt: "It swells when the tendon beneath it is overworked. It's rich in nerves, so it can hurt a lot, above all at night." },
  supra: { label: "Supraspinatus", aka: "Rotator cuff, top", does: "Starts your arm moving and keeps the ball down in its socket as you lift. Its tendon runs right under the roof.", hurt: "The part that gets hurt most. Painting a ceiling, smashing, pressing overhead: too much, too soon. Most cuff tears begin here." },
  infra: { label: "Infraspinatus", aka: "Rotator cuff, back", does: "Turns your arm outwards, and acts as the brake when you throw or bowl.", hurt: "Bowling, serving and throwing, when it has to slow the arm down thousands of times." },
  minor: { label: "Teres minor", aka: "Rotator cuff, lower back", does: "The small one. It helps turn the arm out, mostly when your arm is already up.", hurt: "Torn less often than the other three. It tires along with the bigger muscle above it." },
  sub: { label: "Subscapularis", aka: "Rotator cuff, front", does: "The largest of the four. It sits against your ribs, turns the arm in, and stops the ball sliding forwards.", hurt: "An arm wrenched out or backwards, or a bench press you couldn't control." },
  biceps: { label: "Biceps tendon", aka: "Long head of the biceps", does: "Runs up a groove in the arm bone, over the ball, and holds on to the rim of the socket.", hurt: "Lots of curls, pull-ups, carrying or throwing. It's often sore together with the cuff." },
  deltoid: { label: "Deltoid", aka: "The round shoulder muscle", does: "Gives the shoulder its shape and does the heavy lifting, once the cuff has the ball centred.", hurt: "Rarely injured, but it's where you feel cuff pain. An ache down the outside of the arm usually starts in the tendon underneath." },
};
// each view's names, in two groups: left and right of the model (SIDES), or above and below it on a phone (STACKS)
const named = (views) => Object.fromEntries(Object.entries(views).map(([id, s]) => [id, s.map((l) => l.split(" ").map((x) => [x, PARTS[x].label]))]));
const SIDES = named({
  front: ["joint roof bursa deltoid biceps", "collar supra hook sub"],
  back: ["supra infra minor blade", "collar roof deltoid"],
  inside: ["roof ball biceps", "socket rim sleeve"],
});
const STACKS = named({
  front: ["roof joint collar bursa supra hook", "deltoid biceps sub"],
  back: ["supra collar roof", "infra minor blade deltoid"],
  inside: ["ball roof socket", "biceps sleeve rim"],
});
const NAMED = Object.fromEntries(Object.entries(SIDES).map(([id, s]) => [id, s.flat().map(([x]) => x)]));
const VIEWS = [{ id: "front", label: "Front" }, { id: "back", label: "Back" }, { id: "inside", label: "Inside the joint" }];
const FIRST = { front: "supra", back: "infra", inside: "rim" };

/** Names round a scene, each with a line to its part: `place` goes to the scene and moves the lines. `sides`: two lists of [id, name]. With `onPick` the names are keys. */
function useNames(sides, picked, onPick) {
  const box = useRef(null);
  const parts = useRef({});
  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const o = el.getBoundingClientRect();
    for (const key of el.querySelectorAll("[data-name]")) {
      const r = key.getBoundingClientRect();
      const [side, tall] = [key.dataset.side, getComputedStyle(el).getPropertyValue("--tall").trim() === "1"];
      const at = tall ? [r.left + r.width / 2, side === "a" ? r.bottom : r.top] : [side === "a" ? r.right : r.left, r.top + r.height / 2];
      const line = el.querySelector(`[data-line="${key.dataset.name}"]`);
      parts.current[key.dataset.name] = { x: at[0] - o.left, y: at[1] - o.top, line, dot: line?.nextElementSibling };
    }
  }, []);
  useEffect(() => {
    measure();
    const eye = new ResizeObserver(measure);
    eye.observe(box.current);
    document.fonts?.ready.then(measure);
    return () => eye.disconnect();
  }, [measure]);
  const place = useCallback((id, x, y) => {
    const p = parts.current[id];
    if (!p?.line) return;
    p.line.setAttribute("d", `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`);
    p.dot.setAttribute("cx", x.toFixed(1));
    p.dot.setAttribute("cy", y.toFixed(1));
  }, []);
  useEffect(measure, [sides, measure]);
  const names = (
    <div className="gp-names" ref={box} aria-hidden={onPick ? undefined : true}>
      <svg aria-hidden="true">
        {sides.flat().map(([id]) => (
          <g key={id} data-on={id === picked}>
            <path data-line={id} />
            <circle r="5" cx="-20" cy="-20" />
          </g>
        ))}
      </svg>
      {sides.map((list, i) => (
        <ul key={i} data-side={"ab"[i]}>
          {list.map(([id, name]) => (
            <li key={id}>
              {onPick ? (
                <button
                  type="button"
                  data-name={id}
                  data-side={"ab"[i]}
                  aria-pressed={id === picked}
                  onClick={() => {
                    tapHaptic(8);
                    onPick(id);
                  }}
                >
                  {name}
                </button>
              ) : (
                <span data-name={id} data-side={"ab"[i]}>
                  {name}
                </span>
              )}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
  return [names, place];
}

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(max-width: 699px)");
    const tell = () => setNarrow(q.matches);
    tell();
    q.addEventListener("change", tell);
    return () => q.removeEventListener("change", tell);
  }, []);
  return narrow;
}

export function Atlas() {
  const [view, setView] = useState("front");
  const [part, setPart] = useState("supra");
  const [lift, setLift] = useState(12);
  const narrow = useNarrow();
  const [names, place] = useNames((narrow ? STACKS : SIDES)[view], part, setPart);
  const cur = PARTS[part];
  return (
    <div className="gp-atlas">
      <SceneBox
        scene={ShoulderScene}
        state={{ view, lift, part, names: NAMED[view], mark: place, clear: "atlas", colors: LIGHT }}
        poster={[still("front"), still("tall")]}
        still={still(view)}
        label={`A 3D right shoulder with bones, muscles and tendons, seen from the ${view === "back" ? "back" : "front"}, the arm raised ${Math.round(lift)} degrees. ${cur.label} is lit.`}
        overlay={names}
      />
      <div className="gp-atlas__keys">
        <Pick
          label="Look at it from"
          options={VIEWS}
          value={view}
          onChange={(v) => {
            setView(v);
            if (!NAMED[v].includes(part)) setPart(FIRST[v]);
          }}
        />
        <Slide label="Lift the arm" value={lift} min={0} max={150} onChange={setLift} show={`${Math.round(lift)}°`} ends={["By your side", "Overhead"]} />
      </div>
      <div className="gp-atlas__card" key={part} aria-live="polite">
        <h3 className="tx-h3">{cur.label}</h3>
        <p className="gp-atlas__aka">{cur.aka}</p>
        <p>{cur.does}</p>
        <h4>How it gets hurt</h4>
        <p>
          {cur.hurt} {cur.source && <Ref s={cur.source} />}
        </p>
        <AskKey size="sm" extra={`The part that hurts: ${cur.label.toLowerCase()}`}>
          Mine hurts here
        </AskKey>
      </div>
    </div>
  );
}

/* ─── what goes wrong ──────────────────────────────────────────────────── */
const ISSUES = {
  pinch: {
    label: "Impingement", where: "Supraspinatus tendon and bursa",
    what: "The tendon or the cushion above it is irritated, so lifting your arm past shoulder height hurts.",
    why: "A jump in overhead work: a new gym plan, a cricket season, two days of painting.",
    feels: "Pain on the outside of the arm, worst between about 60 and 120 degrees, and when you lie on it.",
    plan: "Keep moving below the sore range, then make the cuff and the blade muscles stronger. Exercise is the first treatment in the 2025 guideline.", source: "cuffGuide",
  },
  tear: {
    label: "Cuff tear", where: "Supraspinatus tendon",
    what: "The tendon frays, or comes away from the bone at one edge.",
    why: "Mostly years of use, sometimes one heavy fall. Almost everyone over 40 has some wear in the cuff.",
    feels: "Weak when you lift or turn the arm out. Aches at night.",
    plan: "Strength work first. In 452 people whose tendon had worn through, about three in four hadn't needed an operation two years later.", source: "cuffTear",
  },
  frozen: {
    label: "Frozen shoulder", where: "Capsule",
    what: "The sleeve round the joint thickens and shrinks. The arm stops part way, even if someone else lifts it.",
    why: "Often there's no clear cause. It's most common between 40 and 65, and diabetes makes the odds nearly four times higher.", whySource: "frozen",
    feels: "A deep ache and bad nights, then stiffness. You can't reach your back pocket.",
    plan: "Gentle range every day, little and often, and strength as it loosens. It takes months. In a large trial, physio did about as well as either operation.", source: "frozenCare",
  },
  slip: {
    label: "Dislocation", where: "Ball, socket and labrum",
    what: "The ball slides out over the front edge of the socket and can tear the rim as it goes.",
    why: "A tackle, a fall, or an arm forced up and back. Some people are born with looser joints.",
    feels: "The first time, you'll know. Later, a feeling that it might slip again when your arm is out and up.",
    plan: "Cuff and blade strength, then slow work in the position it's afraid of. About one in five slip again, and far more among young men.", source: "slipsAgain",
  },
  joint: {
    label: "AC joint sprain", where: "Ligaments on top",
    what: "The straps between collarbone and shoulder blade stretch or tear, and the collarbone's end stands up like a step.",
    why: "Landing on the point of the shoulder. Bikes, football and kabaddi. Most are young men playing sport.", whySource: "acSprain",
    feels: "Sore right on top, and worse when you reach across your chest.",
    plan: "Mild ones settle without surgery. Rows and carries come first. Dips and heavy bench press come back last.",
  },
  biceps: {
    label: "Biceps tendon", where: "Long head of the biceps",
    what: "The tendon gets sore where it runs through its groove and bends over the ball.",
    why: "Lots of curls, pull-ups, carrying or throwing. It rarely comes alone: the cuff is often sore too.",
    feels: "Pain at the front of the shoulder, when you lift with a straight arm or turn a stiff doorknob.",
    plan: "Lighter pulling for a few weeks, then slow curls that go up in small steps, along with cuff work.",
  },
  rim: {
    label: "Labrum tear", where: "Top of the socket's rim",
    what: "The top of the rim peels away where the biceps tendon holds on.",
    why: "Hard throwing, a fall on a straight arm, or a sudden heavy pull.",
    feels: "A deep click or catch. Throws feel weak.",
    plan: "Strength for the cuff and blade before anything else. In a trial of 118 people, repairing it did no better than a pretend operation.", source: "rimSham",
  },
};

export function Injuries() {
  const note = useNote();
  const [issue, setIssue] = useState("tear");
  const tag = useRef(null);
  const mark = useRef((_, x, y) => {
    if (tag.current) Object.assign(tag.current.style, { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, opacity: 1 });
  }).current;
  const cur = ISSUES[issue];
  return (
    <div className="gp-wrong">
      <Pick
        className="gp-places"
        label="Shoulder problem"
        options={Object.entries(ISSUES).map(([id, x]) => ({ id, label: x.label }))}
        value={issue}
        onChange={(v) => {
          setIssue(v);
          note("shoulder", `My shoulder: ${ISSUES[v].label.toLowerCase()}`);
        }}
      />
      <div className="gp-meals gp-knee">
        <SceneBox
          scene={ShoulderScene}
          state={{ view: "front", lift: 20, issue, names: ["spot"], mark, colors: LIGHT }}
          poster={still("hurt-tear")}
          still={still(`hurt-${issue}`)}
          label={`A 3D shoulder showing ${cur.label.toLowerCase()}. ${cur.what}`}
          overlay={
            <div className="gp-knee__tag" aria-hidden="true">
              <p ref={tag} style={{ opacity: 0 }}>
                <span>{cur.where}</span>
              </p>
            </div>
          }
        />
        <dl className="gp-wrong__card" key={issue} aria-live="polite">
          <div>
            <dt>What happens</dt>
            <dd>{cur.what}</dd>
          </div>
          <div>
            <dt>Why</dt>
            <dd>
              {cur.why} {cur.whySource && <Ref s={cur.whySource} />}
              {issue === "tear" && <Ref s="cuffScan" />}
            </dd>
          </div>
          <div>
            <dt>What it feels like</dt>
            <dd>{cur.feels}</dd>
          </div>
          <div data-plan>
            <dt>How we train it</dt>
            <dd>
              {cur.plan} {cur.source && <Ref s={cur.source} />}
            </dd>
          </div>
        </dl>
      </div>
      <p className="gp-small gp-wrong__more">Two others can feel the same: arthritis, where the smooth lining of the ball and socket wears thin, and a nerve in the neck that sends pain down the arm. If turning your head changes the pain, tell your coach.</p>
    </div>
  );
}

/* ─── why it pinches ───────────────────────────────────────────────────── */
const CAUSES = [
  { id: "swollen", label: "Too much, too soon", note: "The tendon swells" },
  { id: "tired", label: "A tired cuff", note: "The ball rides up" },
  { id: "stuck", label: "A stiff shoulder blade", note: "The roof stays low" },
];
const SAY = {
  none: ["Everyone's gap narrows here", "It's tightest as your arm passes shoulder height. In healthy men it closed to about 2.6 mm. A calm tendon slides through and you feel nothing.", "gapSize"],
  swollen: ["The tendon takes up more room", "Load it faster than it can adapt and it thickens and gets sore. Young handball players who raised their weekly load by more than 60% were hurt nearly twice as often.", "loadJump"],
  tired: ["The ball rides up", "The cuff's job is to hold the ball down while the big deltoid pulls it up. X-rays taken after tiring work show the ball sitting higher.", "gapTired"],
  stuck: ["The roof doesn't move out of the way", "Your blade should tip up as your arm lifts. When the muscles that turn it are weak or stiff, the roof stays low and the tendon meets it sooner.", "bladeMoves"],
  many: ["Now they add up", "This is how it usually goes: no single cause, just a few small ones in the same month."],
};
const FACTS = [
  { n: "15 studies", text: "The gap was no smaller in people with this pain than in people without it. The tendon inside took up more of it.", source: "gapPain" },
  { n: "No better", text: "Shaving the bone to make room did no better than a pretend operation.", source: "shaveAll" },
  { n: "Twice the risk", text: "Work with raised arms or heavy shoulder load goes with about double the risk.", source: "armsUp" },
];

const UNDER = [[["roof", "Acromion"], ["bursa", "Bursa"]], [["tendon", "Tendon"], ["ball", "Ball"]]];

export function Pinch() {
  const [names, place] = useNames(UNDER, "tendon");
  const [lift, setLift] = useState(40);
  const [on, setOn] = useState([]);
  const [room, setRoom] = useState(1);
  const say = SAY[on.length > 1 ? "many" : (on[0] ?? "none")];
  const why = { swollen: on.includes("swollen"), tired: on.includes("tired"), stuck: on.includes("stuck") };
  const word = room > 0.62 ? "Plenty" : room > 0.42 ? "Snug" : room > 0.09 ? "Tight" : "Pinching";
  return (
    <div className="gp-inside gp-pinch">
      <SceneBox
        scene={ShoulderScene}
        state={{ view: "gap", lift, why, room: setRoom, names: ["roof", "bursa", "tendon", "ball"], mark: place, colors: LIGHT }}
        poster={still("pinch")}
        still={still(on.length ? "pinch-tight" : "pinch")}
        label={`A close view under the roof of a 3D shoulder with the arm at ${Math.round(lift)} degrees. Room for the tendon: ${word.toLowerCase()}.`}
        className="gp-inside__box"
        overlay={names}
      >
        <div className="gp-dock">
          <Slide label="Lift the arm" value={lift} min={0} max={150} onChange={setLift} show={`${Math.round(lift)}°`} />
          <div className="gp-room" data-word={word}>
            <span>Room for the tendon</span>
            <i>
              <b style={{ transform: `scaleX(${Math.max(0.02, room)})` }} />
            </i>
            <em>{word}</em>
          </div>
        </div>
      </SceneBox>
      <div>
        <Toggles label="What takes the room away" options={CAUSES} on={on} onChange={setOn} />
        <button type="button" className="gp-pinch__calm" onClick={() => setOn([])} disabled={!on.length}>
          <RotateCcw size={17} aria-hidden="true" /> Calm it down
        </button>
        <div className="gp-inside__what" key={say[0]} aria-live="polite">
          <h3 className="tx-h3">{say[0]}</h3>
          <p>
            {say[1]} {say[2] && <Ref s={say[2]} />}
          </p>
        </div>
      </div>
      <ul className="gp-pinch__facts">
        {FACTS.map((f) => (
          <li key={f.n}>
            <b>{f.n}</b>
            <p>
              {f.text} <Ref s={f.source} />
            </p>
          </li>
        ))}
      </ul>
      <p className="gp-pinch__so">
        <b>So what helps?</b> Not more room. A tendon that's calm, and a cuff strong enough to hold the ball where it belongs. That's what the exercises below do. They're drawn from the same muscles you just saw.
      </p>
    </div>
  );
}
