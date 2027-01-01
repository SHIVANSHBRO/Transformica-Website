import { lazy, useRef, useState } from "react";
import { ClipboardList, Dumbbell, Footprints, MessageCircle, TrendingUp } from "lucide-react";
import { PRO_CARE } from "../data/plans.js";
import { nutrition } from "../data/foods.js";
import poster from "../assets/goals/injury-rehab.webp";
import posterTall from "../assets/goals/injury-rehab-tall.webp";
import healStill from "../assets/goals/injury-heal.webp";
import kneeStill from "../assets/goals/injury-knee.webp";
import mealStill from "../assets/goals/injury-meals.webp";
import moveStill from "../assets/goals/injury-move.webp";
import moveManStill from "../assets/goals/injury-move-man.webp";
import { ASKS } from "./asks.js";
import { GoalClosing, MealTable, Nudge, Voice, WithCoach } from "./coach.jsx";
import { MoveStage } from "./MoveStage.jsx";
import { withStills } from "./moveStills.js";
import { AskKey, Band, GoalHero, GoalPage, Myths, Pick, Questions, Ref, SceneBox, Slide, Sources, Toggles, useGlide, useNote } from "./parts.jsx";
import { Atlas, Injuries, Pinch } from "./Shoulder.jsx";
import { cite, pick } from "./sources.js";

const BonesScene = lazy(() => import("../three/goals/BonesScene.jsx"));
const HealScene = lazy(() => import("../three/goals/HealScene.jsx"));
const KneeScene = lazy(() => import("../three/goals/KneeScene.jsx"));
const SOURCES = pick("loadHeals", "earlyStart", "peace", "painModel", "painOk", "tendon", "shoulder", "cuffGuide", "cuffLoad", "cuffMoves", "gapSize", "gapPain", "gapTired", "bladeMoves", "loadJump", "armsUp", "shaveAll", "cuffScan", "cuffTear", "frozen", "frozenCare", "slipsAgain", "acSprain", "rimSham", "rimScan", "walkBack", "backMove", "scan", "hipKnee", "kneeBack", "ankle", "disuse", "otherSide", "prevent", "healFood", "ifct");
const ASK = { message: ASKS["injury-rehab"] };
const PEOPLE = [{ id: "woman", label: "Woman" }, { id: "man", label: "Man" }];
const XRAY = { glow: "#FF9A2E", rim: "#7FB8FF" };

/* ─── the x-ray ────────────────────────────────────────────────────────── */
const FILM = { ...XRAY, top: "#5B8DEF", bottom: "#1C2B52", floor: "#16305A" };
const JOINTS = {
  shoulder: {
    label: "Shoulder",
    title: "Shoulders need weight, not just stretches",
    why: "In 28 studies of rotator cuff pain, only programmes with strength work or active exercise made people stronger.",
    source: "shoulder",
    coach: "starts below shoulder height, then takes you higher as it settles.",
    say: "a shoulder",
  },
  back: {
    label: "Lower back",
    title: "Walking keeps back pain away",
    why: "People who'd just got over back pain and started a walking plan went 208 days before it came back. Without one, 112.",
    source: "walkBack",
    coach: "builds up your walks first, then teaches you to bend from the hips.",
    say: "my lower back",
  },
  hip: {
    label: "Hip",
    title: "Strong hips look after the knees",
    why: "For pain at the front of the knee, training hips and knees together worked better than training knees alone.",
    source: "hipKnee",
    coach: "begins on the floor with bridges, then gets you steady on one leg.",
    say: "a hip",
  },
  knee: {
    label: "Knee",
    title: "Knees like strong thighs",
    why: "After ligament surgery, the closer the injured leg's thigh strength was to the other, the fewer people hurt the knee again.",
    source: "kneeBack",
    coach: "sets how deep you bend this week, and compares both legs as you go.",
    say: "a knee",
  },
  ankle: {
    label: "Ankle",
    title: "A sprained ankle needs balance work",
    why: "In 14 trials with 2,182 people, exercise cut the odds of another sprain by about 40%.",
    source: "ankle",
    coach: "adds heel raises and one-leg standing, and carries on after the swelling is gone.",
    say: "an ankle",
  },
};

function Xray() {
  const note = useNote();
  const [part, setPart] = useState("knee");
  const [who, setWho] = useState("woman");
  const cur = JOINTS[part];
  return (
      <SceneBox
        scene={BonesScene}
        state={{ part, who, colors: FILM }}
        poster={[poster, posterTall]}
        label={`A 3D ${who} moving behind an x-ray frame that shows the bones inside. The ${cur.label.toLowerCase()} glows.`}
        className="gp-xray"
        overlay={<Pick className="gp-swap" label="Whose body" options={PEOPLE} value={who} onChange={setWho} />}
      >
        <div className="gp-dock gp-dock--xray">
          <Pick
            label="Where it hurt"
            options={Object.entries(JOINTS).map(([id, j]) => ({ id, label: j.label }))}
            value={part}
            onChange={(v) => {
              setPart(v);
              note("joint", `My injury: ${JOINTS[v].say}`);
            }}
          />
          <div className="gp-tell" aria-live="polite">
            <div key={part}>
              <h2>{cur.title}</h2>
              <p>
                {cur.why} <Ref s={cur.source} />
              </p>
              <p>
                <b>Your coach</b> {cur.coach}
              </p>
              <AskKey size="sm">Ask about this</AskKey>
            </div>
          </div>
        </div>
      </SceneBox>
  );
}

/* ─── a tendon, week by week ───────────────────────────────────────────── */
const HEAL = [
  [0, "The tear", "Blood and swelling fill the gap. It hurts, and that's the start of the repair."],
  [1, "Clean-up", "Cells clear the damage and call for building material. Gentle movement, within what your physio allows, can start about now."],
  [3, "New fibres", "Thin collagen fills the gap, laid down in every direction. It holds, but not much yet."],
  [6, "Lining up", "Pull by pull, the fibres turn to face the load."],
  [9, "Getting thicker", "The repair takes real work now. It keeps maturing for months after this."],
];

function Heal() {
  const [week, setWeek] = useState(9);
  const [load, setLoad] = useState(true);
  const [, name, text] = HEAL.filter(([w]) => week >= w).pop();
  const rested = !load && week >= 5;
  return (
    <div className="gp-inside">
      <SceneBox
        scene={HealScene}
        state={{ week, load, colors: { glow: "#FFB454", rim: "#7FB8FF" } }}
        poster={healStill}
        label={`A torn tendon in 3D at week ${week}. ${rested ? "Without load, its fibres lie in a tangle." : text}`}
        className="gp-inside__box"
      >
        <div className="gp-dock">
          <Slide label="Weeks since the injury" value={week} min={0} max={12} onChange={setWeek} show={week ? `Week ${week}` : "Day one"} />
        </div>
      </SceneBox>
      <div>
        <Pick className="gp-heal__pick" label="How you treat it" options={[{ id: "load", label: "A little more load each week" }, { id: "rest", label: "Rest only" }]} value={load ? "load" : "rest"} onChange={(v) => setLoad(v === "load")} />
        <div className="gp-inside__what" key={`${name}${rested}`} aria-live="polite">
          <h3 className="tx-h3">{rested ? "Healed, but in a tangle" : name}</h3>
          <p>{rested ? "The gap has closed. With no pull to follow, the fibres stay thin and criss-crossed, so the first hard day finds the weak spot." : text}</p>
        </div>
        <dl className="gp-early">
          <div>
            <dt className="tx-num">63</dt>
            <dd>days back to sport, starting exercises 2 days after a muscle strain</dd>
          </div>
          <div>
            <dt className="tx-num">83</dt>
            <dd>days back to sport, starting 9 days after</dd>
          </div>
        </dl>
        <p className="gp-inside__note">
          That's from a trial of 50 athletes with thigh and calf strains. <Ref s="earlyStart" /> Load is a signal: cells feel the pull and build
          along it. <Ref s="loadHeals" />
        </p>
        <p className="gp-small">Drawn from how tendons heal in general. Yours has its own pace, so your plan follows how it responds, not the calendar.</p>
      </div>
    </div>
  );
}

/* ─── inside the knee ──────────────────────────────────────────────────── */
const PARTS = {
  cushion: { label: "Cushions", name: "Meniscus", does: "Two rubbery crescents that spread your weight across the joint.", plan: "Shallow bends first. Depth comes back a few degrees at a time, and twisting comes last." },
  ligament: { label: "Ligament", name: "Cruciate ligament", does: "The strap in the middle that stops the shin sliding forward.", plan: "Strong thighs and hamstrings share its work. Jumping and turning wait until both legs test about equal." },
  kneecap: { label: "Kneecap", name: "Kneecap", does: "A pulley. It gives your thigh muscle more leverage, and takes the squeeze when you use the stairs.", plan: "Hips and thighs together, starting with bends that don't hurt. Stairs get easier in weeks, not days." },
  tendon: { label: "Tendon", name: "Patellar tendon", does: "The cable from kneecap to shin that takes every jump and landing.", plan: "Slow, heavy work every other day. Tendons like weight and need a day between." },
  thigh: { label: "Thigh muscle", name: "Front thigh muscle", does: "The motor that straightens the knee. It shrinks quickly after an injury.", plan: "The first thing we rebuild, because every part of the knee depends on it." },
};

function Knee() {
  const [part, setPart] = useState("cushion");
  const [bend, setBend] = useState(35);
  const tag = useRef(null);
  const mark = useRef((x, y, shown) => {
    if (!tag.current) return;
    tag.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    tag.current.style.opacity = shown;
  }).current;
  const cur = PARTS[part];
  return (
    <div className="gp-meals gp-knee">
      <SceneBox
        scene={KneeScene}
        state={{ bend: bend / 100, part, mark, colors: XRAY }}
        poster={kneeStill}
        label={`A 3D knee with bones, cartilage, ligaments and muscles, bent ${Math.round(bend * 1.2)} degrees. ${cur.name} is lit.`}
        overlay={
          <div className="gp-knee__tag" aria-hidden="true">
            <p ref={tag} style={{ opacity: 0 }}>
              <span>{cur.name}</span>
            </p>
          </div>
        }
      />
      <div>
        <Pick label="Part of the knee" options={Object.entries(PARTS).map(([id, x]) => ({ id, label: x.label }))} value={part} onChange={setPart} />
        <div className="gp-inside__what" key={part} aria-live="polite">
          <h3 className="tx-h3">{cur.name}</h3>
          <p>{cur.does}</p>
          <p>
            <b>Training it:</b> {cur.plan} {part === "kneecap" && <Ref s="hipKnee" />}
            {part === "tendon" && <Ref s="tendon" />}
            {part === "ligament" && <Ref s="kneeBack" />}
          </p>
        </div>
        <Slide label="Bend the knee" value={bend} min={0} max={100} onChange={setBend} show={`${Math.round(bend * 1.2)}°`} ends={["Straight", "Deep bend"]} />
      </div>
    </div>
  );
}

/* ─── how much pain is all right ───────────────────────────────────────── */
const LIGHTS = {
  go: { name: "Carry on", text: "Mild discomfort while you train is fine. Same exercise, and if tomorrow is quiet too, a little more next time." },
  slow: { name: "Hold here", text: "It's allowed, as long as it's back to normal by the next morning. Keep the weight where it is until it feels easier." },
  back: { name: "Step back", text: "Too much for today. We drop the weight or shorten the movement, and build up again from there. One sore day isn't a setback." },
};
const polar = (deg, r) => [160 + Math.cos((deg * Math.PI) / 180) * r, 164 + Math.sin((deg * Math.PI) / 180) * r];
const arc = (a, b) => {
  const [x1, y1] = polar(a, 118);
  const [x2, y2] = polar(b, 118);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}A118 118 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
};
const ofPain = (n) => 180 + n * 18;

function Pain() {
  const [pain, setPain] = useState(3);
  const [calm, setCalm] = useState(["calm"]);
  const ok = calm.length > 0;
  const light = pain > 5 || !ok ? "back" : pain > 2 ? "slow" : "go";
  const turn = useGlide(ofPain(pain) - 270, 420);
  return (
    <div className="gp-desk gp-pain" data-light={light}>
      <div>
        <svg viewBox="0 0 320 196" aria-hidden="true">
          <path d={arc(181, 224)} data-z="go" />
          <path d={arc(228, 278)} data-z="slow" />
          <path d={arc(282, 359)} data-z="back" />
          {[0, 2, 5, 10].map((n) => {
            const [x, y] = polar(ofPain(n), 90);
            return (
              <text key={n} x={x} y={y + 5} textAnchor="middle">
                {n}
              </text>
            );
          })}
          <g transform={`rotate(${turn} 160 164)`}>
            <path d="M155 164L160 62L165 164Z" className="gp-pain__hand" />
          </g>
          <circle cx="160" cy="164" r="13" className="gp-pain__pin" />
        </svg>
        <p className="gp-pain__lamps" aria-hidden="true">
          {Object.entries(LIGHTS).map(([id, l]) => (
            <span key={id} data-z={id} data-on={id === light}>
              {l.name}
            </span>
          ))}
        </p>
      </div>
      <div>
        <Slide label="Pain while you train" value={pain} min={0} max={10} onChange={setPain} show={`${pain} out of 10`} ends={["None", "The worst"]} />
        <Toggles label="The next day" options={[{ id: "calm", label: "Back to normal by next morning", note: "No extra stiffness or swelling" }]} on={calm} onChange={setCalm} />
        <p className="gp-say" aria-live="polite">
          <b>{LIGHTS[light].name}.</b> {LIGHTS[light].text}
        </p>
        <p>
          In a trial of people with Achilles pain, those who kept running and jumping under this rule did as well as those who stopped. <Ref s="painModel" />{" "}
          Across seven trials, exercises that hurt a little did no harm, and helped slightly more at first. <Ref s="painOk" />
        </p>
      </div>
    </div>
  );
}

/* ─── moves for each joint ─────────────────────────────────────────────── */
const CLINIC = { glow: "#FF9A3D", work: "#FF7A2E", top: "#A9D2FF", bottom: "#1C3358", floor: "#DDEBFA", edge: "#AECDEC", seat: "#4C93E0", rim: "#D5E8FF", ball: "#5FA5EE", weights: "#2F5C94" };
const M = {
  rehabwall: { move: "rehabwall", name: "Wall slide" },
  armraise: { move: "armraise", name: "Arm raise" },
  rehabrow: { move: "rehabrow", name: "Light row" },
  pendulum: { move: "pendulum", name: "Pendulum swing" },
  stickraise: { move: "stickraise", name: "Stick raise, lying down" },
  extrot: { move: "extrot", name: "Banded external rotation" },
  introt: { move: "introt", name: "Banded internal rotation" },
  pullapart: { move: "pullapart", name: "Band pull-apart" },
  rehabpush: { move: "rehabpush", name: "Push-up on a bench" },
  rehabpress: { move: "rehabpress", name: "Light overhead press" },
  walk: { move: "walk", name: "Walk" },
  rehabbridge: { move: "rehabbridge", name: "Glute bridge" },
  bow: { move: "bow", name: "Hip hinge" },
  balance: { move: "balance", name: "Stand on one leg" },
  splitsquat: { move: "splitsquat", name: "Split squat" },
  easysquat: { move: "easysquat", name: "Sit back and stand" },
  heelraise: { move: "heelraise", name: "Heel raise" },
};
// a shoulder gets ten, in three stages
const STAGES = {
  calm: { label: "1. Calm it", moves: [
    { ...M.pendulum, dose: "1 to 2 minutes, twice a day", why: "Lean on a chair and let the sore arm hang. Your body sways, the arm draws small circles by itself." },
    { ...M.stickraise, dose: "2 sets of 10, slowly", why: "The good arm helps the sore one overhead. Stop where it turns from a stretch into pain." },
    { ...M.rehabwall, dose: "2 sets of 10, slowly", why: "The wall carries your arms. Go as high as feels all right." },
  ], more: "Move on to stage two when these leave you no sorer the next morning." },
  build: { label: "2. Build it", moves: [
    { ...M.extrot, dose: "3 sets of 12 to 15", why: "Elbows at your sides, turn both hands out, back in three seconds. The best known cuff exercise there is." },
    { ...M.introt, dose: "3 sets of 12 to 15", why: "Tie the band to something solid at elbow height. Pull your hand across to your belly, then let it back slowly." },
    { ...M.pullapart, dose: "3 sets of 12", why: "Arms straight, shoulders down, pull until the band is near your chest." },
    { ...M.rehabrow, dose: "3 sets of 10", why: "The back of the shoulder keeps the ball centred in its socket." },
  ], more: <>No band? Lie on your good side, elbow tucked in, and turn a light weight up towards the ceiling. Of seven exercises tested, that one worked the two muscles that turn the arm out the hardest. <Ref s="cuffMoves" /></> },
  load: { label: "3. Load it", moves: [
    { ...M.armraise, dose: "3 sets of 8 to 12", why: "Thumbs up, a little in front of your body. Add half a kilo when it's easy." },
    { ...M.rehabpush, dose: "3 sets of 8 to 12", why: "At the top, push a little further so your blades slide round your ribs." },
    { ...M.rehabpress, dose: "3 sets of 8", why: "Start with weights you could press 15 times. If this is quiet the next morning, you're nearly back." },
  ], more: "Stage three stays in your week for good. Two short sessions keep a shoulder strong." },
};
const FOR = {
  back: [
    { ...M.walk, dose: "10 minutes, building to 30", why: "Three to five days a week. The best tested way to keep back pain from returning." },
    { ...M.rehabbridge, dose: "3 sets of 12", why: "Hips do the lifting, so the back can relax." },
    { ...M.bow, dose: "3 sets of 10", why: "Bend at the hips with a long back. It's how you'll pick up everything." },
  ],
  hip: [
    { ...M.rehabbridge, dose: "3 sets of 12", why: "Squeeze at the top for two seconds." },
    { ...M.balance, dose: "30 seconds each leg, 3 times", why: "Keep your hips level. That's the muscle at the side working." },
    { ...M.splitsquat, dose: "3 sets of 8 each leg", why: "Hold a chair at first. Go only as low as is comfortable." },
  ],
  knee: [
    { ...M.easysquat, dose: "3 sets of 10", why: "Hips back, down for three seconds. Stop above the depth that hurts." },
    { ...M.splitsquat, dose: "3 sets of 8 each leg", why: "Shows you honestly which leg is weaker." },
    { ...M.heelraise, dose: "3 sets of 15", why: "Calves take load off the knee when you walk downstairs." },
  ],
  ankle: [
    { ...M.heelraise, dose: "3 sets of 15", why: "Both feet, then one. Up for one second, down for three." },
    { ...M.balance, dose: "30 seconds each leg, 3 times", why: "Too easy? Turn your head, or close your eyes near a wall." },
    { ...M.splitsquat, dose: "3 sets of 8 each leg", why: "Teaches the ankle to bend under your weight again." },
  ],
};

function Moves() {
  const [joint, setJoint] = useState("shoulder");
  const [stage, setStage] = useState("build");
  const [who, setWho] = useState("woman");
  const items = joint === "shoulder" ? STAGES[stage].moves : FOR[joint];
  return (
    <>
      <Pick className="gp-places" label="Which joint" options={Object.entries(JOINTS).map(([id, j]) => ({ id, label: j.label }))} value={joint} onChange={setJoint} />
      <MoveStage items={withStills(`injury-${who}`, items)} who={who} colors={CLINIC} set="rehab" keep poster={who === "man" ? moveManStill : moveStill} label={`A 3D ${who} showing exercises for the ${JOINTS[joint].label.toLowerCase()}: ${items.map((m) => m.name.toLowerCase()).join(", ")}. The muscles that work light up.`}>
        {joint === "shoulder" && <Pick className="gp-stage__step" label="How far along you are" options={Object.entries(STAGES).map(([id, x]) => ({ id, label: x.label }))} value={stage} onChange={setStage} />}
        <Pick className="gp-stage__who" label="Who shows the moves" options={PEOPLE} value={who} onChange={setWho} />
      </MoveStage>
      {joint === "shoulder" && <p className="gp-small gp-stage__more">{STAGES[stage].more}</p>}
    </>
  );
}

/* ─── what rest costs ──────────────────────────────────────────────────── */
const LOSS = { thigh: [6.5, 9.1], calf: [7.8, 11.2] }; // % smaller after 14 and 28 days (disuse)
const lost = ([a, b], day) => (day <= 14 ? (a * day) / 14 : a + ((b - a) * (day - 14)) / 14);

// Cuts across the leg, front at the top, seen from above: [x, y, rx, ry, turn] of each muscle.
// The ones measured in the study shrink towards the bone; the rest keep their size.
const CUTS = {
  thigh: {
    name: "Front of the thigh",
    r: 100,
    shrink: [[0, -66, 25, 17, 0], [48, -36, 24, 44, -36], [-46, -34, 23, 39, 40], [2, -31, 31, 19, 0]],
    keep: [[-66, 18, 15, 25, 14], [-40, 34, 25, 22, -24], [-24, 66, 20, 17, 14], [16, 66, 21, 20, -6], [50, 44, 20, 26, 40], [-70, -12, 9, 13, 8]],
    bones: [[4, 2, 17.5, 16.5, 0]],
    nerve: [8, 40],
  },
  calf: {
    name: "Calf",
    r: 76,
    shrink: [[-26, 34, 27, 26, 18], [26, 36, 28, 25, -16], [2, 8, 38, 13, 3]],
    keep: [[26, -40, 16, 22, 34], [48, -14, 12, 19, 8], [4, -16, 15, 10, 14]],
    bones: [[-14, -36, 21, 17, 32], [34, -8, 8.5, 7.5, 0]],
    nerve: [-14, -8],
  },
};

/** One cut through the leg, its measured muscles at `size` of what they were (drawn three times as strongly). */
function Cut({ cut, at, lost: gone }) {
  const s = 1 - (1 - Math.sqrt(1 - gone / 100)) * 3;
  const { r } = cut;
  const shape = ([x, y, rx, ry, turn], k) => ({ cx: x, cy: y, rx: rx * k, ry: ry * k, transform: `rotate(${turn} ${x} ${y})` });
  const rim = (k) => ({ rx: r * k, ry: r * (0.5 + k * 0.5) });
  const k = 1 - (1 - s) * 0.6;
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <ellipse {...rim(1)} className="gp-shrink__was" />
      <ellipse {...rim(k)} className="gp-shrink__skin" />
      <ellipse {...{ rx: rim(k).rx - 4, ry: rim(k).ry - 4 }} className="gp-shrink__fat" />
      <ellipse {...{ rx: rim(k).rx - 13, ry: rim(k).ry - 13 }} className="gp-shrink__bed" />
      {cut.keep.map((m, i) => (
        <ellipse key={i} {...shape(m, 0.96)} className="gp-shrink__rest" />
      ))}
      {cut.shrink.map((m, i) => (
        <g key={i}>
          <ellipse {...shape(m, 1)} className="gp-shrink__gap" />
          <ellipse {...shape(m, s)} className="gp-shrink__now" />
          <ellipse {...shape(m, s)} fill="url(#gp-fibres)" />
        </g>
      ))}
      {cut.bones.map((b, i) => (
        <g key={i}>
          <ellipse {...shape(b, 1)} className="gp-shrink__bone" />
          <ellipse {...shape(b, 0.52)} className="gp-shrink__marrow" />
        </g>
      ))}
      <circle cx={cut.nerve[0]} cy={cut.nerve[1]} r="4" className="gp-shrink__vein" />
      <circle cx={cut.nerve[0] + 8} cy={cut.nerve[1] + 3} r="3" className="gp-shrink__artery" />
      <text y={r + 30} textAnchor="middle">
        {cut.name}
      </text>
      <text y={r + 60} textAnchor="middle" className="gp-shrink__n">
        −{gone.toFixed(1)}%
      </text>
    </g>
  );
}

function Shrink() {
  const [day, setDay] = useState(14);
  const v = useGlide(day);
  return (
    <div className="gp-desk gp-shrink">
      <svg viewBox="0 0 400 286" role="img" aria-label={`Cuts through the thigh and the calf after ${day} days without use. The front of the thigh is ${lost(LOSS.thigh, day).toFixed(1)}% smaller, the calf ${lost(LOSS.calf, day).toFixed(1)}% smaller.`}>
        <defs>
          <pattern id="gp-fibres" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
            <circle cx="1.8" cy="1.8" r="1.15" fill="#F2A294" opacity=".75" />
            <circle cx="5.3" cy="5.3" r=".9" fill="#8E2219" opacity=".5" />
          </pattern>
        </defs>
        <Cut cut={CUTS.thigh} at={[112, 112]} lost={lost(LOSS.thigh, v)} />
        <Cut cut={CUTS.calf} at={[312, 136]} lost={lost(LOSS.calf, v)} />
      </svg>
      <div>
        <Slide label="Days off your feet" value={day} min={0} max={28} onChange={setDay} show={day === 1 ? "1 day" : `${day} days`} />
        <p className="gp-say">
          <b>Most of the loss comes early.</b> In healthy people with one leg kept still, two weeks cost the thigh 6.5% of its size and the calf 7.8%. <Ref s="disuse" />
        </p>
        <p>
          <b>Leg in a brace? Train the other one.</b> Working the free side helps the resting side keep some of its strength, because the nerves
          for both are linked. That's from eight small studies, mostly on arms. <Ref s="otherSide" />
        </p>
        <p className="gp-small">You're looking down through the leg, with the front at the top. We draw the shrinking three times larger than it is, and days in between are estimated.</p>
      </div>
    </div>
  );
}

/* ─── ready to play? ───────────────────────────────────────────────────── */
const GROUPS = {
  passed: { label: "Met every mark first", n: 5.6, text: "One in 18 hurt the knee again within two years." },
  failed: { label: "Went back anyway", n: 38.2, text: "More than one in three hurt it again." },
};
const MARKS = ["Thigh strength within 10% of the other leg", "Four different one-leg hops, each within 10%", "Daily life without the knee holding you back", "You trust it"];

function Ready() {
  const [on, setOn] = useState("passed");
  const g = GROUPS[on];
  const hurt = Math.round(g.n);
  return (
    <div className="gp-desk gp-ready">
      <div>
        <ul className="gp-ready__dots" role="img" aria-label={`Out of 100 people like this, about ${hurt} injured the knee again.`}>
          {Array.from({ length: 100 }, (_, i) => (
            <li key={i} data-on={(i * 37 + 11) % 100 < hurt} style={{ transitionDelay: `${(i % 10) * 18 + Math.floor(i / 10) * 12}ms` }} />
          ))}
        </ul>
        <p className="gp-ready__n" aria-live="polite">
          <b className="tx-num">{g.n}%</b> {g.text}
        </p>
      </div>
      <div>
        <Pick label="How they went back to sport" options={Object.entries(GROUPS).map(([id, x]) => ({ id, label: x.label }))} value={on} onChange={setOn} />
        <ul className="gp-ready__marks">
          {MARKS.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        <p>
          These are the marks a study of 106 people used after knee ligament surgery. Few of them passed every test, so read the gap as a strong hint
          rather than an exact figure. Waiting helped clearly: up to nine months, each extra month cut re-injuries by about half. <Ref s="kneeBack" />
        </p>
        <p>
          <b>Your coach</b> has you test both sides, whichever joint it was, and you go back when they match.
        </p>
      </div>
    </div>
  );
}

/* ─── keeping it away ──────────────────────────────────────────────────── */
function Keep() {
  return (
    <div className="gp-keep">
      <figure>
        <figcaption>
          <h3 className="tx-h3">Back pain stays away nearly twice as long</h3>
          <p>Days until it came back, for the middle person in each group. 701 people. <Ref s="walkBack" /></p>
        </figcaption>
        <ol className="gp-keep__bars">
          <li style={{ "--n": 1 }} data-on>
            <span>Walking plan and coaching</span>
            <i>
              <b className="tx-num">208 days</b>
            </i>
          </li>
          <li style={{ "--n": 112 / 208 }}>
            <span>Carried on as usual</span>
            <i>
              <b className="tx-num">112 days</b>
            </i>
          </li>
        </ol>
      </figure>
      <figure>
        <figcaption>
          <h3 className="tx-h3">A third of the sports injuries</h3>
          <p>For every 100 injuries without strength training, 34 with it. 7,738 people. <Ref s="prevent" /></p>
        </figcaption>
        <div className="gp-keep__pips" role="img" aria-label="34 of 100 injuries remain with strength training">
          {Array.from({ length: 100 }, (_, i) => (
            <i key={i} data-on={i < 34} />
          ))}
        </div>
      </figure>
    </div>
  );
}

/* ─── food while it heals ──────────────────────────────────────────────── */
const p = (mix) => nutrition(mix).protein;
const PLATES = {
  veg: { label: "Vegetarian", meals: [
    { dish: "palak-thali", when: "Lunch", title: "Palak dal, 2 rotis and curd", protein: p([["moong-dal", 55], ["spinach", 100], ["atta", 60], ["curd", 100]]), tip: "Squeeze lemon on the palak. It helps you take in the iron." },
    { dish: "milk-almonds", when: "Evening", title: "Two glasses of milk and almonds", protein: p([["milk-toned", 500], ["almonds", 20]]), tip: "Protein and calcium with no cooking on one leg." },
    { dish: "soya-roti", when: "Dinner", title: "Soya curry with 2 rotis", protein: p([["soya", 50], ["atta", 60]]), tip: "The most protein per rupee in your kitchen." },
  ] },
  egg: { label: "With eggs", meals: [
    { dish: "bhurji-roti", when: "Breakfast", title: "3-egg bhurji with a roti", protein: p([["egg", 150], ["atta", 30]]), tip: "Quick when you can't stand for long." },
    { dish: "chana-chaas", when: "Afternoon", title: "Chana and a glass of chaas", protein: p([["chana", 50], ["curd", 150]]), tip: "Keeps you full on days you hardly move." },
    { dish: "egg-curry", when: "Dinner", title: "2-egg curry with 2 rotis", protein: p([["egg", 100], ["atta", 60]]), tip: "A normal dinner. That's the idea." },
  ] },
  non: { label: "Non-veg", meals: [
    { dish: "chicken-rice", when: "Lunch", title: "Chicken curry with rice", protein: p([["chicken-breast", 130], ["rice", 60]]), tip: "Cook a big pot. Ask someone to carry it." },
    { dish: "eggs-banana", when: "Evening", title: "2 boiled eggs and a banana", protein: p([["egg", 100], ["banana", 100]]), tip: "Before your exercises, or after. Either works." },
    { dish: "grilled-fish", when: "Dinner", title: "Grilled fish with vegetables", protein: p([["rohu", 160]]), tip: "Light, and still a third of your protein for the day." },
  ] },
};

function Plate() {
  const [kind, setKind] = useState("veg");
  const { label, meals } = PLATES[kind];
  return (
    <>
      <Pick className="gp-places" label="How you eat" options={Object.entries(PLATES).map(([id, x]) => ({ id, label: x.label }))} value={kind} onChange={setKind} />
      <MealTable
        items={meals}
        poster={mealStill}
        label={`${label} meals for healing, on a wooden table that turns: ${meals.map((m) => m.title.toLowerCase()).join("; ")}.`}
        note={
          <>
            Protein is worked out from raw weights with India's national food tables. <Ref s="ifct" /> It's what each meal gives you, not your whole day.
          </>
        }
      />
    </>
  );
}

/* ─── words ────────────────────────────────────────────────────────────── */
const STEPS = [
  { icon: MessageCircle, when: "Day 1", title: "You tell us what happened", text: "What you hurt, when, and what you can't do yet. Send your scan or your physio's notes if you have them." },
  { icon: ClipboardList, when: "Week 1", title: "We find your starting line", text: "Your coach talks you through a few simple tests: how far it moves, how strong each side is, what brings the pain on." },
  { icon: Footprints, when: "Weeks 1 to 4", title: "Calm it down, keep the rest strong", text: "Easy moves for the sore part, proper training for everything else. You're never on full rest unless your surgeon says so." },
  { icon: TrendingUp, when: "Weeks 5 to 10", title: "Add load, one step at a time", text: "Your next-morning report decides the next session. Your coach checks in every week and talks through any change." },
  { icon: Dumbbell, when: "Weeks 11 and 12", title: "Test both sides, then go back", text: "Left against right. When they're close, you return to the gym, the run or the pitch, with a short routine that keeps it away." },
];
const GET = ["Training planned around your injury, and what your surgeon or physio has told you", "Food that protects your muscle while you move less", "Weekly 1-on-1 check-in with your coach, and small changes when something isn't working", "Not happy with your plan? We change it, up to 2 times", "The Transformica app, with a looping demo of every exercise"];

const FAQS = [
  { q: "I'm still seeing a physio. Can I join?", a: "Yes, and it works well. Your physio looks after the injury, and your coach handles the rest of your training, your food and the strength work your physio agrees to. Share their notes with us so both of you pull the same way." },
  { q: "How do I know I'm ready to start?", a: "If you can use the joint a little without a big flare-up the next day, there's nearly always something you can train. If you've had surgery, tell us what your surgeon has allowed so far and we start inside those limits." },
  { q: "Should I wait until the pain is gone?", a: "Usually not. Mild pain during exercise is fine if it settles by the next morning. In trials of long-lasting muscle and joint pain, exercises that hurt a little did no harm, and early on they helped slightly more.", from: cite(["painOk", "British Journal of Sports Medicine, 2017"], ["painModel", "The American Journal of Sports Medicine, 2007"]) },
  { q: "What is shoulder impingement?", a: "It's the usual name for pain from the tendon and the cushion under the roof of your shoulder. It hurts most as your arm passes shoulder height. Exercise is the first treatment in the 2025 guideline, and an operation to shave the bone did no better than a pretend one.", from: cite(["cuffGuide", "Journal of Orthopaedic & Sports Physical Therapy, 2025"], ["shaveAll", "Cochrane, 2019"]) },
  { q: "My shoulder scan shows a tear. Should I stop training?", a: "No. When 602 people aged 41 to 76 had both shoulders scanned, 96% of the shoulders that didn't hurt showed changes in the cuff too. So we plan from what your shoulder can do, not from the picture alone. The exception is a fall that leaves you suddenly unable to lift your arm: tell us that day, because it shouldn't wait.", from: cite(["cuffScan", "JAMA Internal Medicine, 2026"]) },
  { q: "How long does a sore shoulder take?", a: "Plan on about 12 weeks. In a study of 452 people whose cuff tendon had worn through, pain and function had improved by week 6 and by week 12. A frozen shoulder is slower, so think in months.", from: cite(["cuffTear", "Journal of Shoulder and Elbow Surgery, 2013"]) },
  { q: "What if something feels badly wrong?", a: "Message your coach straight away and we handle it with you. A joint that gives way or locks, new numbness, a hot swollen calf, shoulder pain with a tight chest, or back pain with trouble passing urine needs a hospital the same day, and training waits until it's sorted." },
  { q: "Ice, rest, painkillers: does that still hold?", a: "For the first day or two, protect it and use ice if it helps with pain. After that, movement does more than rest. Current sports medicine advice is to load it early and gently, and to be careful with anti-inflammatory tablets in the first days, because swelling is part of the repair.", from: cite(["peace", "British Journal of Sports Medicine, 2020"], ["earlyStart", "New England Journal of Medicine, 2017"]) },
  { q: "Will I put on fat while I can't train?", a: "Not if food changes a little. You burn less, so portions of rice, roti and oil come down slightly while protein goes up. We don't put you on a strict diet, because healing needs energy too.", from: cite(["healFood", "Sports Medicine, 2015"]) },
  { q: "My back has hurt for years. Is exercise still worth it?", a: "Yes. A Cochrane review of exercise for long-lasting back pain found it eases pain more than no treatment or usual care. No single type is best for everyone, so we pick one you'll keep doing.", from: cite(["backMove", "Cochrane, 2021"]) },
  { q: "Which plan covers an injury?", a: `${PRO_CARE.name}. It's Pro with your training and food planned around your condition. If your injury is old and you only need us to work around it, Pro is enough. Tell a coach what happened and they'll say which.` },
];

const EVIDENCE = [
  { sure: 3, source: "prevent", claim: "Strength training prevents injuries", detail: "Six trials with 7,738 people aged 12 to 40. Sports injuries fell to about a third, and more strength work went with fewer injuries.", so: "strength stays in your week after the injury has healed." },
  { sure: 2, source: "walkBack", claim: "Walking keeps back pain away for longer", detail: "701 people who had just recovered. With a walking plan and education, the middle person went 208 days before it returned, against 112.", so: "walks that build towards 30 minutes, most days." },
  { sure: 2, source: "tendon", claim: "Tendons want weight and days off", detail: "Across 110 studies of tendon pain, programmes with added weight, done less often than daily, tended to help most.", so: "slow, heavy sets every other day." },
  { sure: 3, source: "shaveAll", claim: "Sore shoulders need exercise before an operation", detail: "Cochrane pooled the trials of surgery that shaves the bone above the tendon. It eased pain no more than a pretend operation.", so: "we build the cuff first." },
  { sure: 3, source: "cuffLoad", claim: "A few exercises you keep doing are enough", detail: "708 people with cuff pain. A programme of up to six sessions did no better over a year than one good session with exercises to do at home, and an injection didn't help in the long run.", so: "three or four shoulder moves at a time, not fifteen." },
  { sure: 2, source: "ankle", claim: "Ankles need training after a sprain", detail: "14 trials with 2,182 people. Exercise lowered the odds of spraining it again by about 40%.", so: "balance work continues after it stops hurting." },
  { sure: 2, source: "hipKnee", claim: "Train the hip to help the knee", detail: "In 14 trials with 673 people, hip and knee strengthening together eased front-of-knee pain more than knee strengthening alone.", so: "every knee plan has a hip exercise in it." },
  { sure: 1, source: "kneeBack", claim: "Pass the tests before you play", detail: "106 people after knee ligament surgery. 5.6% of those who passed every test hurt the knee again, against 38.2% of those who didn't. Few people passed, so the exact gap is uncertain.", so: "you go back when both sides match, not on a date." },
];

export default function Injury() {
  return (
    <GoalPage theme="injury" sources={SOURCES} ask={ASK}>
      <GoalHero
        title="Back to full strength, step by step."
        lede="Pain fading is halfway. The other half is getting the muscle and the trust back, and that part is easy to give up on alone. Your coach takes you through it, alongside your physio."
        facts={["Planned around your injury, scan or surgery", "A 1-on-1 check-in with your coach every week", "7-day money-back guarantee"]}
        stage={<Xray />}
      />

      <Band id="pain" tone="tint" title="How much pain is all right?" lede="The question everyone has on day one. Set the dial to what you feel.">
        <Pain />
      </Band>

      <Band id="help" tone="white" title="How your coach brings you back" lede="A sheet of exercises can't see how you woke up this morning. A coach asks.">
        <WithCoach steps={STEPS} get={GET} plan={PRO_CARE} />
      </Band>

      <Band id="heal" tone="ink" title="A tendon repairs itself. Load shows it how." lede="Move through the weeks, then switch to rest only and watch the difference.">
        <Heal />
      </Band>

      <Band id="shoulder" tone="tint" title="Inside your shoulder" lede="Four small muscles hold a ball in a dish barely big enough for it. Tap a name to see the part, what it does and how it gets hurt.">
        <Atlas />
      </Band>

      <Band id="shoulder-problems" tone="white" title="What goes wrong in a shoulder" lede="Pick a problem and watch it happen. Pain in the same spot can come from different parts, and each one trains differently.">
        <Injuries />
      </Band>

      <Band id="pinch" tone="ink" title="Why a shoulder pinches" lede="Doctors call it impingement. Your tendon runs through a narrow gap under a shelf of bone, and lifting your arm makes the gap smaller.">
        <Pinch />
      </Band>

      <Band id="moves" tone="field" title="Exercises for your joint" lede="Pick yours. Shoulders get ten, from the first sore week to pressing overhead again. Your own list depends on what your tests show.">
        <Moves />
        <Nudge say="Here's a video of the exercise that hurts. What should I change?" cta="Send a video">
          One of these hurts? Film it and send it to a coach.
        </Nudge>
      </Band>

      <Band id="knee" tone="tint" title="Look inside a knee" lede="The biggest joint in your body. Tap a part, then bend it.">
        <Knee />
      </Band>

      <Band id="rest" tone="white" title="What two weeks off costs you" lede="Rest is part of healing. Too much of it takes muscle you'll have to earn back.">
        <Shrink />
      </Band>

      <Band id="member" tone="tint" title="What it's like to work with us">
        <Voice id="rajesh" part="The coaches are really professional, especially Coach Shivansh who helped me lose weight and get my energy levels back." />
      </Band>

      <Band id="food" tone="white" title="Eat to heal, not to shrink" lede={<>Muscle fades faster when you eat too little. Reviewers suggest 2 g of protein or more per kilo while a limb is resting. <Ref s="healFood" /></>}>
        <Plate />
      </Band>

      <Band id="ready" tone="tint" title="When can you play again?" lede="Not on a date. When the injured side can do what the other side does.">
        <Ready />
      </Band>

      <Band id="keep" tone="white" title="Then keep it away">
        <Keep />
      </Band>

      <Band id="myths" tone="tint" title="Advice that keeps people injured">
        <Myths
          items={[
            { said: "If it hurts, stop everything", call: "no", truth: "Mild pain that settles by morning is allowed. Stopping everything costs you muscle within two weeks.", source: "painModel" },
            { said: "Squats are bad for your knees", call: "no", truth: "Strong thighs protect knees. Start at the depth that feels fine and go lower over the weeks." },
            { said: "My scan shows wear and tear, so I shouldn't lift", call: "partly", truth: "Send it to us, but don't let it scare you. Among people with no back pain at all, scans show worn discs in 37% at age 20 and 96% at age 80. We plan from how you move as well.", source: "scan" },
            { said: "Bad shoulder? Never press overhead again", call: "no", truth: "Overhead is the last stage of getting better, not something to give up for life. You get there in steps, starting light, once the lower moves leave you no sorer the next morning." },
            { said: "Stretching prevents injuries", call: "no", truth: "It keeps you supple, which is worth having. The training that cut injuries in trials was strength.", source: "prevent" },
            { said: "Once it's healed, I can stop the exercises", call: "no", truth: "Two short sessions a week hold on to what you built. That's a good trade for not going through this twice." },
          ]}
        />
      </Band>

      <Questions items={FAQS} />
      <Sources evidence={EVIDENCE} checked="1 January 2027" />
      <GoalClosing title="Tell us what you hurt." body="A coach will ask how it happened, what you can do today and what you want to get back to." next={["You send the message. Add your scan or physio's notes if you have them.", "A coach asks what hurts, what helps and what you miss doing.", "You hear what the first two weeks would look like, then decide."]} />
    </GoalPage>
  );
}
