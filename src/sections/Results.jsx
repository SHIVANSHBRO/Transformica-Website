import { useState } from "react";
import { BeforeAfter } from "../components/BeforeAfter.jsx";
import { RESULTS, STATS, resultDetail, resultHeadline, resultLabel } from "../data/results.js";
import { tapHaptic } from "../lib/haptics.js";

const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

export function Results() {
  const [activeId, setActiveId] = useState(RESULTS[0].id);
  const active = RESULTS.find((r) => r.id === activeId) ?? RESULTS[0];
  const detail = resultDetail(active);

  return (
    <section id="results" className="tx-sec tx-sec--field" aria-labelledby="results-title">
      <div className="tx-wrap">
        <div className="tx-results">
          <header className="tx-results__head">
            <h2 id="results-title" className="tx-h2">
              Real members. Real kilos.
            </h2>
            <p className="tx-lede">
              {COUNT[RESULTS.length] ?? RESULTS.length} members who agreed to share their photos. Drag across a photo, or use
              the arrow keys, to compare before and after.
            </p>
          </header>

          <figure className="tx-results__stage">
            <div className="tx-ba-legend" aria-hidden="true">
              <span>Before</span>
              <span>After</span>
            </div>
            <BeforeAfter src={active.src} label={resultLabel(active)} />
            <figcaption className="tx-results__caption">
              <span className="tx-results__kg tx-num">{resultHeadline(active)}</span>
              {detail && <span className="tx-results__detail">{detail}</span>}
            </figcaption>
          </figure>

          <div className="tx-results__cases">
            <p className="tx-results__pick" id="results-pick">
              Choose a member
            </p>
            <div className="tx-cases" role="group" aria-labelledby="results-pick">
              {RESULTS.map((r, i) => {
                const d = resultDetail(r);
                return (
                  <button
                    key={r.id}
                    type="button"
                    className="tx-case"
                    aria-pressed={r.id === activeId}
                    onPointerDown={tapHaptic.bind(null, 6)}
                    onClick={() => setActiveId(r.id)}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <span className="tx-case__thumb" style={{ backgroundImage: `url(${r.src})` }} aria-hidden="true" />
                    <span className="tx-case__text">
                      <span className="tx-case__head tx-num">{resultHeadline(r)}</span>
                      <span className="tx-case__detail">{d ?? `Member ${i + 1}`}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="tx-results__consent">Photos shared with each member's permission. Results vary from person to person.</p>
          </div>

          <dl className="tx-stats">
            {STATS.map((s) => (
              <div key={s.label} className="tx-stat">
                <dt className="tx-stat__label">{s.label}</dt>
                <dd className="tx-stat__value tx-num">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
