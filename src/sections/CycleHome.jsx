import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { CYCLE, PHASES, phaseOf } from "../app/cycle.js";
import { SEASON_ICON } from "../app/CycleDial.jsx";
import { CycleWorkout } from "../app/CycleWorkout.jsx";
import { SeasonLandscape } from "../app/SeasonLandscape.jsx";
import { PageLink } from "../lib/router.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { useInView } from "../lib/useNearViewport.js";
import "../styles/cycle-home.css";

// The home page's cycle tracker section. Its one idea: the app recommends how
// hard to train from the phase she's in. The App page has the whole tracker.

const STEP_MS = 900;
const middle = (p) => Math.round((p.start + p.end) / 2);

export function CycleHome() {
  const box = useRef(null);
  const inView = useInView(box, "-10% 0px");
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [day, setDay] = useState(3);
  const phase = phaseOf(day);

  useEffect(() => {
    if (!playing || !inView) return undefined;
    const id = window.setInterval(() => setDay((d) => (d % CYCLE.length) + 1), STEP_MS);
    return () => window.clearInterval(id);
  }, [playing, inView]);

  const takeOver = (d) => {
    setPlaying(false);
    if (d === day) return;
    tapHaptic(4);
    setDay(d);
  };

  return (
    <section ref={box} id="cycle" className="ch" aria-labelledby="ch-title">
      {PHASES.map((p) => (
        <span key={p.key} className={`ch-tint ch-tint--${p.key}`} data-on={p.key === phase.key || undefined} aria-hidden="true" />
      ))}
      <div className="tx-wrap ch-in">
        <div className="ch-copy">
          <h2 id="ch-title" className="tx-h2">
            Workouts that follow your cycle.
          </h2>
          <p className="tx-lede">
            Log your period, and the app's cycle tracker recommends how hard to train in every phase: lighter weights and
            longer rests on your period, full intensity when your energy peaks.
          </p>
          <div className="ch-phases" role="group" aria-label="Choose a phase">
            {PHASES.map((p) => {
              const Icon = SEASON_ICON[p.key];
              return (
                <button key={p.key} type="button" className={`ch-phase ch-phase--${p.key}`} aria-pressed={p.key === phase.key} onClick={() => takeOver(middle(p))}>
                  <Icon size={20} aria-hidden="true" />
                  <span>
                    <b>{p.label}</b>
                    {p.season}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="ch-links">
            <PageLink className="ch-more" to="app" anchor="cycle">
              See the full cycle tracker <ArrowRight size={17} aria-hidden="true" />
            </PageLink>
            <button type="button" className="ch-play" onClick={() => setPlaying((v) => !v)}>
              {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              {playing ? "Pause" : "Play the month"}
            </button>
          </div>
          <p className="ch-fine">
            The app uses your own dates; this is an example 28-day cycle. Phases affect every woman differently, so treat it
            as a starting point and let how you feel decide. Predictions aren't contraception.
          </p>
        </div>
        <CycleWorkout day={day} className="ch-card" />
      </div>
      <SeasonLandscape day={day} onDay={takeOver} live={inView} />
    </section>
  );
}
