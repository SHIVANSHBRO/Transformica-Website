// "Your body closes the tear" on /injury-rehab: a torn tendon healing week by
// week, with and without exercise, and a race between people who began their
// exercises early and people who waited.
import { lazy, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import healStill from "../assets/goals/injury-heal.webp";
import newStill from "../assets/goals/injury-heal-new.webp";
import doneStill from "../assets/goals/injury-heal-done.webp";
import tangleStill from "../assets/goals/injury-heal-tangle.webp";
import { useInView } from "../lib/useNearViewport.js";
import { useNames } from "./names.jsx";
import { Pick, Ref, SceneBox, Slide } from "./parts.jsx";

const HealScene = lazy(() => import("../three/goals/HealScene.jsx"));
const COLORS = { glow: "#FFB454", rim: "#7FB8FF" };

/* ─── a tendon, week by week ───────────────────────────────────────────── */
const HEAL = [
  [0, "The tear", "Blood and swelling fill the gap. It hurts, and that's the start of the repair."],
  [1, "Clean-up", "Cells clear away the damage. Gentle movement, within what your physio allows, can start about now."],
  [3, "New fibres", "Thin new fibres fill the gap, pointing every way. They hold, but not much yet."],
  [6, "Lining up", "Pull by pull, the fibres turn to face the same way, like the strands of a rope."],
  [9, "Getting thicker", "The fibres are thick and lined up, so they can take real work. They go on getting stronger for months."],
];
const WAYS = [
  { id: "load", label: "Exercise, a little at a time" },
  { id: "rest", label: "Rest only" },
];

/** The names over the drawing: what never changes above it, what's in the gap this week below it. */
function namesFor(week) {
  const gap = week < 3 ? "The tear" : "New fibres";
  const cells = week < 1 ? "Blood" : week < 3 ? "Clean-up cells" : "Repair cells";
  return [[["muscle", "Muscle"], ["tendon", "Tendon"], ["bone", "Bone"]], [["gap", gap], ["cells", cells]]];
}

function Healing() {
  const [week, setWeek] = useState(0);
  const [load, setLoad] = useState(true);
  const stage = week < 1 ? 0 : week < 3 ? 1 : 3;
  const [names, place] = useNames(useMemo(() => namesFor(stage), [stage]), "gap");
  const [, name, text] = HEAL.filter(([w]) => week >= w).pop();
  const rested = !load && week >= 5;
  // the two only look different once it has closed, so a choice made early runs on to the end
  const choose = (v) => {
    setLoad(v === "load");
    if (week < 6) setWeek(12);
  };
  return (
    <div className="gp-inside gp-heal">
      <SceneBox
        scene={HealScene}
        state={{ week, load, mark: place, colors: COLORS }}
        poster={healStill}
        still={week < 3 ? healStill : week < 6 ? newStill : load ? doneStill : tangleStill}
        label={`A torn tendon in 3D at week ${week}, between a muscle and a bone. ${rested ? "Without exercise, its fibres lie in a tangle." : text}`}
        className="gp-inside__box"
        overlay={names}
      >
        <div className="gp-dock">
          <Slide label="Weeks since the injury" value={week} min={0} max={12} onChange={setWeek} show={week ? `Week ${week}` : "Day one"} />
        </div>
      </SceneBox>
      <div>
        <Pick className="gp-heal__pick" label="How you treat it" options={WAYS} value={load ? "load" : "rest"} onChange={choose} />
        <div className="gp-inside__what" key={`${name}${rested}`} aria-live="polite">
          <h3 className="tx-h3">{rested ? "Healed, but in a tangle" : name}</h3>
          <p>{rested ? "The gap has closed. But nothing pulled on the new fibres, so they stayed thin and criss-crossed, and the first hard day finds the weak spot." : text}</p>
        </div>
        <p className="gp-inside__note">
          <b>Why exercise helps:</b> cells feel each gentle pull, and build new fibres along it. <Ref s="loadHeals" />
        </p>
        <p className="gp-small">This is how tendons usually heal. Yours has its own pace, so your plan follows how it responds, not the calendar.</p>
      </div>
    </div>
  );
}

/* ─── starting early against waiting ───────────────────────────────────── */
const LONG = 91; // days the chart covers: 13 weeks
const PACE = 48; // ms a day takes in the race
const GROUPS = [
  { id: "early", who: "Started exercises after 2 days", rest: 2, back: 62.5, flag: "Back in 9 weeks" },
  { id: "late", who: "Rested for 9 days first", rest: 9, back: 83, flag: "Back in 12 weeks" },
];
const STRIDE = 460;
const part = (days) => `${((days / LONG) * 100).toFixed(2)}%`;

/** A small figure that runs while its bar grows, and throws its arms up at the end. */
function Runner() {
  return (
    <svg className="gp-race__runner" viewBox="0 0 40 44" aria-hidden="true">
      <circle cx="21" cy="7" r="5" />
      <path d="M20 14.5 18.5 27" />
      <path data-limb="arm" d="M20 15.5 28 9.5 30 2.5" />
      <path data-limb="arm" data-far="" d="M20 15.5 12 10.5 9.5 3.5" />
      <path data-limb="leg" d="M18.5 27 23 34 22.5 42" />
      <path data-limb="leg" data-far="" d="M18.5 27 15 34.5 12.5 42" />
    </svg>
  );
}

function Race() {
  const box = useRef(null);
  const seen = useInView(box, "-28% 0px");
  const [run, setRun] = useState(null); // null: drawn finished (no script yet), 0: on the line, 1 and up: off it goes
  useEffect(() => {
    if ("IntersectionObserver" in window) setRun(0);
  }, []);
  useEffect(() => {
    if (seen) setRun((n) => n || 1);
  }, [seen]);
  return (
    <div className="gp-race">
      <div className="gp-race__head">
        <h3 className="tx-h3">Athletes who started early were back 3 weeks sooner</h3>
        <p>
          In one study, 50 athletes had pulled a thigh or calf muscle. One group began gentle exercises after 2 days. The other rested for 9 days, then did the same exercises. <Ref s="earlyStart" />
        </p>
      </div>
      <div ref={box}>
        <div
          className="gp-race__chart"
          key={run ?? 0}
          data-run={run === null ? undefined : run ? "go" : "wait"}
          role="img"
          aria-label="Time from the injury to being back at sport: about 9 weeks for the group that started exercises after 2 days, about 12 weeks for the group that rested for 9 days first."
        >
          <div className="gp-race__lanes">
            {[0, 3, 6, 9, 12].map((w) => (
              <i key={w} className="gp-race__line" style={{ left: part(w * 7) }} />
            ))}
            {GROUPS.map((g) => (
              <div
                key={g.id}
                className="gp-race__lane"
                data-who={g.id}
                style={{ "--for": `${Math.round(g.back * PACE)}ms`, "--idle": `${g.rest * PACE}ms`, "--steps": Math.round(((g.back - g.rest) * PACE) / STRIDE), "--stride": `${STRIDE}ms` }}
              >
                <p>{g.who}</p>
                <div className="gp-race__bar" style={{ width: part(g.back) }}>
                  <div className="gp-race__fill">
                    <i style={{ width: `${((g.rest / g.back) * 100).toFixed(2)}%` }} />
                  </div>
                  <b>{g.flag}</b>
                  <div className="gp-race__go">
                    <Runner />
                  </div>
                </div>
                {g.id === "early" && (
                  <em style={{ left: part(g.back), width: part(GROUPS[1].back - g.back) }}>
                    <span>3 weeks sooner</span>
                  </em>
                )}
              </div>
            ))}
          </div>
          <div className="gp-race__weeks">
            {["Injury", "Week 3", "6", "9", "12"].map((w, i) => (
              <span key={w} style={{ left: part(i * 21) }}>
                {w}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="gp-race__foot">
        <p className="gp-race__key">
          <i data-what="rest" /> Resting
          <i data-what="early" /> <i data-what="late" /> Exercising
        </p>
        <button type="button" className="gp-race__again" onClick={() => setRun((n) => (n ?? 0) + 1)}>
          <RotateCcw size={16} aria-hidden="true" /> Play again
        </button>
      </div>
    </div>
  );
}

export function Heal() {
  return (
    <>
      <Healing />
      <Race />
    </>
  );
}
