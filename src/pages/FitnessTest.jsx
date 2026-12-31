import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, LockOpen, MessageCircle, RotateCcw, Share2 } from "lucide-react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { Key } from "../components/Key.jsx";
import { PlanCard } from "../components/PlanCard.jsx";
import { Stage3D } from "../components/Stage3D.jsx";
import { whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { useMedia } from "../lib/useMedia.js";
import { saveLead } from "../lib/leads.js";
import { PageLink } from "../lib/router.jsx";
import { ContactStep } from "../test/ContactStep.jsx";
import { readableNumber } from "../test/contact.js";
import { ChoiceKeys, FlipTiles, MultiChips, Ruler, SleepDial, StressBall } from "../test/controls.jsx";
import {
  BODY_RANGES,
  FINDINGS,
  GENDERS,
  PROFILE_AXES,
  RINGS,
  SLEEP_RANGE,
  STEPS,
  emptyAnswers,
  estimates,
  isAnswered,
  leadRow,
  recommend,
  score,
  stepsFor,
  whatsappMessage,
} from "../test/model.js";
import { shareResultCard } from "../test/shareCard.js";
import "../styles/test.css";

// steps that move on by themselves once answered
const AUTO = new Set(["flip", "choice", "support", "stress"]);
const fmt = (n) => Math.round(n).toLocaleString("en-IN");

/** AppScene's Today rings carry Eat (mint), Recover (blue) and Move (ember). */
const pct = (v) => `${Math.round(v * 100)}%`;
const ringScene = (r) => ({
  kcal: r.eat * 1800,
  water: r.recover * 3,
  steps: r.move * 10000,
  scores: [0.2, 0.2, 0.2],
  ranked: false,
  ringLayout: "row",
  ringText: { meal: ["Eat", pct(r.eat)], water: ["Recover", pct(r.recover), "moon"], move: ["Move", pct(r.move)] },
});

function MiniRings({ values }) {
  return (
    <span className="ft-mini" aria-hidden="true">
      {RINGS.map((ring) => {
        const r = 9;
        const c = 2 * Math.PI * r;
        return (
          <svg key={ring.id} width="24" height="24" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r={r} fill="none" stroke="#1D2442" strokeWidth="4" />
            <circle
              cx="12"
              cy="12"
              r={r}
              fill="none"
              stroke={ring.color}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - values[ring.id])}
              transform="rotate(-90 12 12)"
              style={{ transition: "stroke-dashoffset 600ms cubic-bezier(.22,1,.36,1)" }}
            />
          </svg>
        );
      })}
    </span>
  );
}

export default function FitnessTest() {
  const wide = useMedia("(min-width: 1000px)");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(emptyAnswers);
  const [result, setResult] = useState(null);
  const [saved, setSaved] = useState(null); // null while sending, then true or false
  const [tried, setTried] = useState(0); // times "See my result" was pressed with something missing
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const stepRef = useRef(step);
  stepRef.current = step;
  const timer = useRef(0);
  const heading = useRef(null);
  const steps = stepsFor(answers);
  const cur = steps[step];

  const finish = useCallback(() => {
    const a = answersRef.current;
    const r = { score: score(a), rec: recommend(a), estimates: estimates(a) };
    setResult(r);
    window.scrollTo({ top: 0 });
    // never the health conditions, and nothing at all for under-18s (see supabase/05_leads.sql)
    setSaved(null);
    if (a.body.age >= 18) saveLead(leadRow(a, r)).then(setSaved); // the result shows either way
  }, []);

  const advance = useCallback(() => {
    window.clearTimeout(timer.current);
    const s = stepRef.current;
    const list = stepsFor(answersRef.current);
    if (!isAnswered(list[s], answersRef.current)) {
      if (list[s].kind === "contact") setTried((n) => n + 1);
      return;
    }
    if (s >= list.length - 1) finish();
    else setStep(s + 1);
  }, [finish]);

  const back = useCallback(() => {
    window.clearTimeout(timer.current);
    setStep((s) => Math.max(0, s - 1));
  }, []);

  const set = (id, v) => setAnswers((a) => ({ ...a, [id]: v }));
  const pick = (id, v) => {
    set(id, v);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(advance, 420);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // move focus to each new question so keyboards and screen readers follow
  useEffect(() => {
    if (!result) heading.current?.focus({ preventScroll: true });
  }, [step, result]);

  // keyboard: 1–9 pick, Enter continues, Esc goes back
  useEffect(() => {
    if (result) return undefined;
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const s = stepsFor(answersRef.current)[stepRef.current];
      if (e.key === "Escape" && !e.target.closest?.("select")) {
        e.preventDefault();
        back();
        return;
      }
      if (e.key === "Enter" && !e.target.closest?.("a, button, select")) {
        e.preventDefault();
        advance();
        return;
      }
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1) return;
      const i = n - 1;
      if (AUTO.has(s.kind) && i < s.options.length) {
        tapHaptic(8);
        pick(s.id, i);
      } else if (s.kind === "multi" && i < s.options.length) {
        const o = s.options[i];
        setAnswers((a) => ({ ...a, health: a.health.includes(o) ? a.health.filter((x) => x !== o) : [...a.health, o] }));
      } else if (s.kind === "body" && i < GENDERS.length) {
        setAnswers((a) => ({ ...a, body: { ...a.body, gender: i } }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result, advance, back]); // eslint-disable-line react-hooks/exhaustive-deps

  // rings fill as each area's questions are answered
  const progress = useMemo(() => {
    const out = {};
    for (const ring of RINGS) {
      const mine = STEPS.map((s, i) => ({ s, i })).filter(({ s }) => s.ring === ring.id);
      const done = mine.filter(({ s, i }) => i < step || (i === step && isAnswered(s, answers) && s.kind !== "multi" && s.kind !== "sleep" && s.kind !== "body"));
      out[ring.id] = done.length / mine.length;
    }
    return out;
  }, [step, answers]);

  const retake = () => {
    setAnswers((a) => ({ ...emptyAnswers(), contact: a.contact }));
    setTried(0);
    setStep(0);
    setResult(null);
    window.scrollTo({ top: 0 });
  };

  if (result) return <Result answers={answers} result={result} saved={saved} wide={wide} onRetake={retake} />;

  const needsContinue = !AUTO.has(cur.kind);
  const control = (() => {
    switch (cur.kind) {
      case "flip":
        return <FlipTiles options={cur.options} value={answers.goal} onPick={(i) => pick("goal", i)} label={cur.q} />;
      case "body":
        return (
          <div className="ft-body">
            <div className="ft-gender" role="radiogroup" aria-label="I am">
              {GENDERS.map((g, i) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={answers.body.gender === i}
                  className="tx-choice ft-gender__opt"
                  onPointerDown={() => tapHaptic(8)}
                  onClick={() => set("body", { ...answers.body, gender: i })}
                >
                  <span className="tx-choice__kbd" aria-hidden="true">
                    {i + 1}
                  </span>
                  {g}
                </button>
              ))}
            </div>
            {["age", "height", "weight"].map((k) => (
              <Ruler
                key={k}
                label={{ age: "Age", height: "Height", weight: "Weight" }[k]}
                value={answers.body[k]}
                onChange={(v) => setAnswers((a) => ({ ...a, body: { ...a.body, [k]: v } }))}
                {...BODY_RANGES[k]}
              />
            ))}
          </div>
        );
      case "sleep":
        return <SleepDial value={answers.sleep} onChange={(v) => set("sleep", v)} {...SLEEP_RANGE} />;
      case "stress":
        return <StressBall options={cur.options} value={answers.stress} onPick={(i) => pick("stress", i)} />;
      case "multi":
        return <MultiChips options={cur.options} value={answers.health} onChange={(v) => set("health", v)} />;
      case "contact":
        return (
          <>
            <FirstLook answers={answers} />
            <ContactStep value={answers.contact} onChange={(v) => set("contact", v)} tried={tried} />
          </>
        );
      case "support":
        return <ChoiceKeys options={cur.options} value={answers.support} onPick={(i) => pick("support", i)} label={cur.q} twoLine />;
      default:
        return <ChoiceKeys options={cur.options} value={answers[cur.id]} onPick={(i) => pick(cur.id, i)} label={cur.q} />;
    }
  })();

  return (
    <div className="ft tx-on-ink">
      <div className="ft-wrap">
        <div className="ft-main">
          <header className="ft-top">
            <button type="button" className="ft-back" onClick={back} disabled={step === 0}>
              <ArrowLeft size={18} aria-hidden="true" /> Back
            </button>
            <p className="ft-count" aria-live="polite">
              <MiniRings values={progress} />
              <span className="tx-num">
                {step + 1} of {steps.length}
              </span>
            </p>
          </header>
          <p className="ft-kicker">2-minute fitness check</p>

          {!wide && (
            <div className="ft-guide">
              <AashaCharacter size={54} mode="idle" label="" />
              <p className="ft-bubble">{cur.aasha}</p>
            </div>
          )}

          <section className="ft-step" key={cur.id} data-first={step === 0 || undefined}>
            <h1 ref={heading} tabIndex={-1} className="ft-q">
              {cur.q}
              {cur.optional && <span className="ft-optional">Optional</span>}
            </h1>
            {control}
            <div className="ft-foot">
              {needsContinue && (
                <Key size="lg" haptic onClick={advance} disabled={cur.kind !== "contact" && !isAnswered(cur, answers)}>
                  {cur.kind === "contact" ? "See my full result" : step === steps.length - 1 ? "See my result" : cur.kind === "multi" && answers.health.length === 0 ? "Skip" : "Continue"}
                  <ArrowRight size={18} aria-hidden="true" />
                </Key>
              )}
              {wide && <p className="ft-keys">{needsContinue ? "Press Enter to continue · Esc to go back" : `Press 1–${cur.options.length} to answer · Esc to go back`}</p>}
            </div>
            {step === 0 && <p className="ft-small">You'll see your fitness level and daily calories. For the full result we ask for your name and WhatsApp number, so a coach can write to you about it.</p>}
          </section>
        </div>

        {wide && (
          <aside className="ft-stage" aria-hidden="true">
            <Stage3D active="today" state={ringScene(progress)} scale={1} className="ft-stage__3d" />
            <div className="ft-stage__aasha">
              <p className="ft-bubble ft-bubble--big">{cur.aasha}</p>
              <AashaCharacter size={130} mode="talk" label="" />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

/** Part of the result, before anything is asked for: the level and the calories. */
function FirstLook({ answers }) {
  const { level } = score(answers);
  const { kcal, aim } = estimates(answers);
  return (
    <section className="ft-first" aria-label="Your result so far">
      <dl>
        <div>
          <dt>Your level</dt>
          <dd>{level}</dd>
        </div>
        <div>
          <dt>Daily calories {aim}</dt>
          <dd className="tx-num">About {fmt(kcal)}</dd>
        </div>
      </dl>
      <p>
        <LockOpen size={18} aria-hidden="true" />
        Next: your weak spot and what to do about it, your BMI, and the plan that fits you.
      </p>
    </section>
  );
}

/** What happens next, straight after the result. */
function Next({ answers, result, saved }) {
  const adult = answers.body.age >= 18;
  const first = answers.contact.name.trim().split(/\s+/)[0];
  return (
    <section className="ft-next" aria-live="polite">
      <p>
        {!adult ? (
          <>
            <b>Show this to a parent.</b> Our coaching is for people aged 18 and over, so they can message us for you. We haven't saved your
            answers.
          </>
        ) : saved === false ? (
          <>
            <b>One more tap, {first}.</b> We couldn't reach our system just now, so please send your result to a coach on WhatsApp yourself.
          </>
        ) : (
          <>
            <b>Thanks, {first}.</b> A coach will message you on <span className="ft-nowrap tx-num">{readableNumber(answers.contact)}</span>. Want to start now? Message them first.
          </>
        )}
      </p>
      {adult && (
        <Key haptic href={whatsappLink(whatsappMessage(answers, result))} external>
          <MessageCircle size={19} aria-hidden="true" />
          Send my result on WhatsApp
        </Key>
      )}
    </section>
  );
}

function Result({ answers, result, saved, wide, onRetake }) {
  const { score: s, estimates: e, rec } = result;
  const finding = FINDINGS[s.weakest ?? "none"];
  const adult = answers.body.age >= 18; // calorie targets and adult BMI bands aren't for under-18s
  const [shareState, setShareState] = useState(null);
  const share = async () => {
    tapHaptic(10);
    setShareState("working");
    try {
      setShareState(await shareResultCard(result));
    } catch {
      setShareState("failed");
    }
  };
  const rings = (
    <div className="ft-legend">
      {RINGS.map((r) => (
        <span key={r.id}>
          <i style={{ background: r.color }} />
          {r.label}
          <b className="tx-num">{Math.round(s.rings[r.id] * 100)}%</b>
        </span>
      ))}
    </div>
  );
  const profile = (
    <ul className="ft-profile">
      {PROFILE_AXES.map((label, i) => (
        <li key={label}>
          <span>{label}</span>
          <span className="ft-profile__bar">
            <span style={{ width: `${Math.max(4, s.profile[i] * 100)}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="ft tx-on-ink ft--result">
      <div className="ft-wrap">
        <div className="ft-main">
          <div className="ft-guide ft-guide--result">
            <AashaCharacter size={wide ? 96 : 76} mode="wave" label="Aasha" />
            <p className="ft-bubble">Here's what I found. Your coach will take it from here.</p>
          </div>
          <h1 className="tx-h1 ft-level">
            You're {s.level === "Beginner" ? "a " : ""}
            <span>{s.level}</span>.
          </h1>
          <p className="ft-finding">{finding.title}</p>
          <p className="tx-lede ft-tip">{finding.tip}</p>
          <Next answers={answers} result={result} saved={saved} />
          {rings}
          {!wide && <Stage3D active="today" state={ringScene(s.rings)} scale={1.1} className="ft-inline3d" />}

          {adult && <div className="ft-est">
            <div className="ft-est__card">
              <span>Daily calories</span>
              <b className="tx-num">About {fmt(e.kcal)} kcal</b>
              <span>a day {e.aim}</span>
            </div>
            <div className="ft-est__card">
              <span>BMI</span>
              <b className="tx-num">{e.bmi}</b>
              <span>{e.band} for Indian adults (18.5–22.9)</span>
            </div>
          </div>}
          {adult && <p className="ft-small">Rough estimates from your answers, not medical advice. Your coach sets your real targets.</p>}

          <h2 className="tx-h3 ft-sub">Your profile</h2>
          {!wide && <Stage3D active="body" state={{ ...ringScene(s.rings), scores: s.profile }} scale={1.2} className="ft-inline3d" />}
          {profile}

          <h2 className="tx-h2 ft-plan-title">
            Your plan: <span>{rec.plan.name}</span>
          </h2>
          <p className="tx-lede ft-why">{rec.why}</p>
          <div className="ft-plan">
            <PlanCard plan={rec.plan} who={answers.contact} pay={adult} />
          </div>

          <div className="ft-actions">
            <Key size="lg" haptic href={whatsappLink(whatsappMessage(answers, result))} external>
              <MessageCircle size={20} aria-hidden="true" />
              Send my answers to a coach
            </Key>
            <Key size="lg" variant="ink" onClick={share} aria-busy={shareState === "working"}>
              <Share2 size={19} aria-hidden="true" />
              {shareState === "downloaded" ? "Saved to your downloads" : "Share my result"}
            </Key>
          </div>
          <div className="ft-after">
            <button type="button" className="tx-link ft-link" onClick={onRetake}>
              <RotateCcw size={15} aria-hidden="true" /> Take it again
            </button>
            <PageLink className="tx-link ft-link" to="home" anchor="pricing">
              Compare all plans
            </PageLink>
          </div>
          <p className="ft-small">
            {adult
              ? "We save your name, number and answers so a coach can write to you. Health conditions are never saved: they only reach a coach if you send them."
              : "Nothing from this check has been saved."}
          </p>
        </div>

        {wide && (
          <aside className="ft-stage ft-stage--result" aria-hidden="true">
            <Stage3D active="today" state={ringScene(s.rings)} scale={1.2} className="ft-stage__half" />
            <Stage3D active="body" state={{ ...ringScene(s.rings), scores: s.profile }} scale={1.4} className="ft-stage__half" />
          </aside>
        )}
      </div>
    </div>
  );
}
