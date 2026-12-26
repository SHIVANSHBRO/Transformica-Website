import { useRef } from "react";
import { ArrowRight, Check, Pause, Play, ScanLine, TriangleAlert } from "lucide-react";
import { LIFTS, reviewOf } from "../app/formScan.js";
import { LiftStage } from "../app/LiftStage.jsx";
import { useLiftDemo } from "../app/useLiftDemo.js";
import { Key } from "../components/Key.jsx";
import "../styles/form-scan.css";

// The home page's look at AI form scan: one lifter, one set, and the app's
// verdict on every rep as it's counted. The App page has the full demo.

const SHOWN = ["squat", "press", "lunge", "pushup"].map((id) => LIFTS.find((l) => l.id === id));
const CUE_ICON = { info: ScanLine, good: Check, warn: TriangleAlert, safety: TriangleAlert };

export function FormScanHome() {
  const bar = useRef(null); // how far into the range the current rep is
  const demo = useLiftDemo({
    who: "woman",
    lifts: SHOWN,
    onFrame: (s) => bar.current?.style.setProperty("--d", s.d.toFixed(3)),
  });
  const s = demo.set.current;
  const { lift, mode, count, cue, plan } = s;
  const review = mode === "review";
  const CueIcon = CUE_ICON[cue.tone];
  const verdict = (fault) => (fault ? lift[fault].cue : lift.goal);
  const next = demo.asked >= count ? `Watch rep ${demo.asked + 1}.` : "";

  return (
    <section id="form-scan" className="fs fs--home" aria-labelledby="fh-title">
      <div className="tx-wrap fh">
        <div className="fh-copy">
          <p className="fs-name">
            AI form scan <span className="fs-beta">Beta</span>
          </p>
          <h2 id="fh-title" className="tx-h2">
            Every rep counted. Every half rep caught.
          </h2>
          <p className="tx-lede">
            Prop your phone up and train. The app follows 17 points on your body, shows a cue the moment your form slips,
            and writes you a short review afterwards.
          </p>
          <div className="fh-lifts" role="group" aria-label="Choose a lift">
            {SHOWN.map((l) => (
              <button key={l.id} type="button" className="fs-lift" aria-pressed={l.id === lift.id} onClick={() => demo.pick(l.id)}>
                {l.name}
              </button>
            ))}
          </div>
          <Key variant="light" size="lg" to="app" anchor="form-scan" className="fh-more">
            See how it works <ArrowRight size={18} aria-hidden="true" />
          </Key>
        </div>

        <LiftStage demo={demo} big={mode === "scan" ? "" : review ? reviewOf(s).score : count}>
          <button type="button" className="fs-lift fh-play" onClick={demo.toggle} aria-label={demo.playing ? "Pause the demo" : "Play the demo"}>
            {demo.playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          </button>
        </LiftStage>

        <div className="fh-log">
          <p className="fs-cue" data-tone={cue.tone}>
            <CueIcon size={17} strokeWidth={2.6} aria-hidden="true" />
            {review ? `Example score: ${reviewOf(s).score} out of 100` : cue.text}
          </p>
          <ol className="fh-reps" aria-label="Reps in this set">
            {plan.map((fault, i) => {
              const done = i < count;
              const now = mode === "set" && !done && i === s.rep;
              return (
                <li key={i} ref={now ? bar : undefined} data-done={done || undefined} data-fault={(done && fault) || undefined} data-now={now || undefined}>
                  <b>{i + 1}</b>
                  <span className="fh-reps__bar" style={done ? { "--d": fault === "short" ? 0.6 : 1 } : undefined}>
                    <i />
                  </span>
                  <span className="fh-reps__said">{done ? verdict(fault) : ""}</span>
                </li>
              );
            })}
          </ol>
          <div className="fh-cheat">
            <p>Make her cheat a rep:</p>
            <button type="button" className="fs-btn" onClick={() => demo.ask("short")}>
              {lift.short.button}
            </button>
            {lift.style && (
              <button type="button" className="fs-btn" onClick={() => demo.ask("style")}>
                {lift.style.button}
              </button>
            )}
            <span className="fs-told" role="status">
              {next}
            </span>
          </div>
          <p className="fh-private">Your video never leaves your phone.</p>
        </div>
      </div>
    </section>
  );
}
