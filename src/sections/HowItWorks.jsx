import { Suspense, lazy, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { THALI, THALI_TOTAL } from "../data/thali.js";
import { canRun3D } from "../lib/capabilities.js";
import { tapHaptic } from "../lib/haptics.js";
import { useNearViewport } from "../lib/useNearViewport.js";
import { thaliPoster } from "./thaliPoster.js";

const ThaliScene = lazy(() => import("../three/ThaliScene.jsx"));

const STEPS = [
  {
    title: "Take the 2-minute test",
    body: "A few questions about your body, routine and goal. You see your fitness level and which plan suits you, and a coach writes to you on WhatsApp. It's free.",
  },
  {
    title: "Your coach writes your plan",
    body: "Meals from the food you already eat, and workouts for the time and space you have. On Pro and Pro Max, we analyse your blood report too.",
  },
  {
    title: "Track it, and check in every week",
    body: "Log meals, water and steps in the app. On Pro and Pro Max your coach reviews your week on WhatsApp. If something isn't working, you talk it through and make a small change.",
  },
];

/** The app's progress ring, drawn flat: used for step numbers and the meal readout. */
function Ring({ size, stroke, progress, children, className = "" }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className={`tx-ring ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth={stroke} />
        <circle
          className="tx-ring__arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--tx-mint)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="tx-ring__label">{children}</span>
    </span>
  );
}

function ThaliBlock() {
  const stage = useRef(null);
  const near = useNearViewport(stage);
  const [use3D, setUse3D] = useState(() => canRun3D());
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);

  const pick = (id) => {
    tapHaptic(6);
    setSelected((cur) => (cur === id ? null : id));
  };
  const dish = THALI.find((d) => d.id === selected);
  const shown = dish ?? { name: "Whole thali", portion: "Everything on the plate", ...THALI_TOTAL };

  return (
    <div className="tx-thali">
      <div className="tx-thali__intro">
        <h3 className="tx-h3 tx-thali__title">Built from the food you already eat.</h3>
        <p className="tx-thali__text">
          Dal, roti, sabzi, rice. Your plan works with a normal home thali, rebalanced for more protein and fewer carbs,
          instead of imported diet food. Tap a dish to see roughly what it adds.
        </p>
      </div>

      <div
        className="tx-thali__stage"
        ref={stage}
        role="img"
        aria-label="A steel thali with dal, palak paneer with extra paneer, hung curd raita, half a katori of rice, one roti and sprout salad"
      >
        {thaliPoster && (
          <img
            className="tx-thali__poster"
            src={thaliPoster.src}
            width={thaliPoster.width}
            height={thaliPoster.height}
            alt=""
            loading="lazy"
            decoding="async"
            data-hidden={ready}
          />
        )}
        {use3D && near && (
          <div className="tx-thali__canvas" data-ready={ready}>
            <Suspense fallback={null}>
              <ThaliScene
                selected={selected}
                onSelect={(id) => (id ? pick(id) : setSelected(null))}
                hovered={hovered}
                setHovered={setHovered}
                onReady={() => setReady(true)}
                onFallback={() => setUse3D(false)}
              />
            </Suspense>
          </div>
        )}
      </div>

      <div className="tx-thali__panel">
        <div className="tx-dishes" role="group" aria-label="Dishes in the thali">
          {THALI.map((d) => (
            <button
              key={d.id}
              type="button"
              className="tx-dish"
              aria-pressed={selected === d.id}
              data-hover={hovered === d.id || undefined}
              onClick={() => pick(d.id)}
              onPointerEnter={() => setHovered(d.id)}
              onPointerLeave={() => setHovered((h) => (h === d.id ? null : h))}
            >
              <span className="tx-dish__name">{d.name}</span>
              <span className="tx-dish__kcal tx-num">{d.kcal} kcal</span>
            </button>
          ))}
        </div>

        <div className="tx-readout" aria-live="polite">
          <Ring size={104} stroke={10} progress={dish ? dish.kcal / THALI_TOTAL.kcal : 1} className="tx-readout__ring">
            <span className="tx-readout__kcal tx-num">{shown.kcal}</span>
            <span className="tx-readout__unit">kcal</span>
          </Ring>
          <div className="tx-readout__text">
            <p className="tx-readout__name">{shown.name}</p>
            <p className="tx-readout__meta">
              {shown.portion} · about {shown.protein} g protein
              {dish && <> · {Math.round((dish.kcal / THALI_TOTAL.kcal) * 100)}% of the thali</>}
            </p>
          </div>
        </div>
        <p className="tx-thali__note">
          Typical home portions; your coach sets yours. In the app you can log a meal from a photo, a barcode, or by typing
          “dal chawal” the way you'd say it.
        </p>
      </div>

    </div>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="tx-sec tx-sec--white" aria-labelledby="how-title">
      <div className="tx-wrap">
        <header className="tx-head">
          <h2 id="how-title" className="tx-h2">
            From a 2-minute test to a plan that fits your week.
          </h2>
          <p className="tx-lede">Three steps, with a real person writing your plan instead of a template.</p>
        </header>

        <ol className="tx-steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="tx-step">
              <Ring size={52} stroke={5} progress={(i + 1) / STEPS.length} className="tx-step__ring">
                <span className="tx-step__num tx-num">{i + 1}</span>
              </Ring>
              <h3 className="tx-step__title">{s.title}</h3>
              <p className="tx-step__body">{s.body}</p>
              {i === 0 && (
                <Key variant="light" size="sm" haptic to="fitness-test" className="tx-step__cta">
                  Take the test <ArrowRight size={16} aria-hidden="true" />
                </Key>
              )}
            </li>
          ))}
        </ol>

        <ThaliBlock />
      </div>
    </section>
  );
}
