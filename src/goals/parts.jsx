// Pieces the five goal pages share. Each page keeps its own opening, its own 3D
// object and its own diagrams; what repeats is the evidence, the doctor's
// panel, the questions and the sources, so they read the same way everywhere.
import { Component, Suspense, createContext, lazy, useContext, useEffect, useRef, useState } from "react";
import { ArrowUpRight, MessageCircle, Stethoscope } from "lucide-react";
import counts from "virtual:counts";
import { Key } from "../components/Key.jsx";
import { FaqList } from "../sections/Faq.jsx";
import { canRun3D } from "../lib/capabilities.js";
import { whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { PageLink } from "../lib/router.jsx";
import { useInView, useWhileNear } from "../lib/useNearViewport.js";
import "../styles/goals.css";

const GoalRecipes = lazy(() => import("./GoalRecipes.jsx"));
const RECIPES_FOR = { pcos: "pcos", thyroid: "thyroid", baby: "post-pregnancy", wedding: "wedding", busy: "busy" };
const Page = createContext({ sources: [], ask: "" });

/** One goal page: its colours, its sources and what the WhatsApp message says. */
export function GoalPage({ theme, sources, ask, children }) {
  return (
    <Page.Provider value={{ sources, ask, theme }}>
      <article className={`gp gp--${theme}`}>{children}</article>
    </Page.Provider>
  );
}

/** A small numbered link to the source of a claim. */
export function Ref({ s }) {
  const { sources } = useContext(Page);
  const n = sources.findIndex((x) => x.id === s) + 1;
  if (!n) throw new Error(`No source called "${s}" on this page`);
  return (
    <a className="gp-ref" href={`#source-${n}`} aria-label={`Source ${n}`}>
      {n}
    </a>
  );
}

/** If the 3D can't load or run, the still picture stays and the page carries on. */
class SceneGuard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * A box for a page's 3D object. The still picture shows first, and stays on
 * devices that get no 3D. It loads near the screen and pauses when off it.
 */
export function SceneBox({ scene: Scene, state, poster, label, className = "", children }) {
  const box = useRef(null);
  const near = useWhileNear(box, "400px", "1800px");
  const inView = useInView(box, "100px");
  const [ok, setOk] = useState(() => canRun3D());
  const [idle, setIdle] = useState(false);
  const [ready, setReady] = useState(false);
  if (ready && (!near || !ok)) setReady(false);
  // the words come first: 3D starts once the page has settled
  useEffect(() => {
    if (!("requestIdleCallback" in window)) {
      const t = window.setTimeout(() => setIdle(true), 500);
      return () => window.clearTimeout(t);
    }
    const id = window.requestIdleCallback(() => setIdle(true), { timeout: 1200 });
    return () => window.cancelIdleCallback(id);
  }, []);
  return (
    <div className={`gp-scene ${className}`} ref={box}>
      <div className="gp-scene__view" role="img" aria-label={label}>
        {poster && <img className="gp-scene__still" src={poster} alt="" decoding="async" data-hidden={ready} />}
        {ok && idle && near && (
          <div className="gp-scene__live" data-ready={ready}>
            <SceneGuard onFail={() => setOk(false)}>
              <Suspense fallback={null}>
                <Scene state={state} running={inView} onReady={() => setReady(true)} onFallback={() => setOk(false)} />
              </Suspense>
            </SceneGuard>
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

export function GoalHero({ title, lede, note, stage }) {
  const { ask } = useContext(Page);
  return (
    <header className="gp-hero">
      <div className="tx-wrap gp-hero__in">
        <div className="gp-hero__copy">
          <h1 className="tx-h1">{title}</h1>
          <p className="gp-hero__lede">{lede}</p>
          <div className="gp-hero__acts" id="hero-ctas">
            <Key size="lg" haptic to="fitness-test">
              Take the free test
            </Key>
            <Key size="lg" variant={ask.light ? "light" : "ink"} href={whatsappLink(ask.message)} external>
              <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
              Ask a coach
            </Key>
          </div>
          {note && <p className="gp-hero__note">{note}</p>}
        </div>
        <div className="gp-hero__stage">{stage}</div>
      </div>
    </header>
  );
}

export function Band({ id, tone = "field", title, lede, wide = false, children }) {
  return (
    <section id={id} className={`gp-band gp-band--${tone}${tone === "ink" ? " tx-on-ink" : ""}`} aria-labelledby={`${id}-t`}>
      <div className="tx-wrap">
        <div className={`gp-head${wide ? " gp-head--wide" : ""}`}>
          <h2 id={`${id}-t`} className="tx-h2">
            {title}
          </h2>
          {lede && <p className="tx-lede">{lede}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

/** One choice out of a few, as keys that press in. */
export function Pick({ label, options, value, onChange, className = "" }) {
  return (
    <div className={`gp-pick ${className}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className="gp-pick__key"
          onClick={() => {
            tapHaptic(8);
            onChange(o.id);
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Things that can each be on or off. */
export function Toggles({ label, options, on, onChange }) {
  return (
    <div className="gp-toggles" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={on.includes(o.id)}
          className="gp-toggle"
          onClick={() => {
            tapHaptic(8);
            onChange(on.includes(o.id) ? on.filter((x) => x !== o.id) : [...on, o.id]);
          }}
        >
          <span className="gp-toggle__sw" aria-hidden="true" />
          <span>
            <b>{o.label}</b>
            {o.note && <small>{o.note}</small>}
          </span>
        </button>
      ))}
    </div>
  );
}

export function Slide({ label, value, min, max, step = 1, onChange, show, ends }) {
  return (
    <label className="gp-slide">
      <span className="gp-slide__top">
        <span>{label}</span>
        <output className="tx-num">{show ?? value}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={typeof show === "string" ? show : undefined}
        style={{ "--at": `${((value - min) / (max - min)) * 100}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {ends && (
        <span className="gp-slide__ends" aria-hidden="true">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </span>
      )}
    </label>
  );
}

const SURE = { 3: "Well supported", 2: "Reasonably supported", 1: "Early or small studies" };

/** What the studies found, how sure they make us, and what we do with it. */
export function Evidence({ items }) {
  return (
    <ul className="gp-proof">
      {items.map((e) => (
        <li key={e.claim}>
          <p className="gp-proof__sure">
            <span aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <i key={n} data-on={n <= e.sure} />
              ))}
            </span>
            {SURE[e.sure]}
          </p>
          <h3>
            {e.claim} <Ref s={e.source} />
          </h3>
          <p>{e.detail}</p>
          <p className="gp-proof__do">
            <b>In your plan:</b> {e.so}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Popular advice, turned over one at a time. */
export function Myths({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <ul className="gp-myths">
      {items.map((m, i) => (
        <li key={m.said} data-open={open === i}>
          <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            <span className="gp-myths__said">"{m.said}"</span>
            <span className="gp-myths__call" data-call={m.call}>
              {{ no: "Not true", partly: "Partly", yes: "True" }[m.call]}
            </span>
          </button>
          <div className="gp-myths__a" hidden={open !== i}>
            <p>
              {m.truth} {m.source && <Ref s={m.source} />}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A day of eating, with the protein each meal brings. */
export function DayPlate({ meals, note }) {
  const total = Math.round(meals.reduce((n, m) => n + m.protein, 0));
  return (
    <div className="gp-day">
      <ol>
        {meals.map((m) => (
          <li key={m.when}>
            <span className="gp-day__when">{m.when}</span>
            <span className="gp-day__what">
              <b>{m.what}</b>
              <span>{m.why}</span>
            </span>
            <span className="gp-day__g tx-num" style={{ "--g": Math.min(1, m.protein / 40) }}>
              {Math.round(m.protein)} g
            </span>
          </li>
        ))}
      </ol>
      <p className="gp-day__sum">
        <b className="tx-num">About {total} g protein</b> {note}{" "}
        <PageLink className="tx-link" to="protein-calculator">
          Work out yours
        </PageLink>
      </p>
    </div>
  );
}

/** When to put the plan aside and see a doctor. */
export function DoctorFirst({ title = "See a doctor first if", items, children }) {
  return (
    <aside className="gp-doc">
      <Stethoscope size={30} strokeWidth={1.6} aria-hidden="true" />
      <div>
        <h3 className="tx-h3">{title}</h3>
        <ul>
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        {children}
      </div>
    </aside>
  );
}

export function Questions({ items }) {
  const goal = RECIPES_FOR[useContext(Page).theme];
  return (
    <>
      {counts.goals[goal] > 0 && (
        <Suspense fallback={null}>
          <GoalRecipes goal={goal} />
        </Suspense>
      )}
      <Band id="questions" tone="field" title="Questions people ask us">
        <div className="gp-faq">
          <FaqList items={items} />
        </div>
      </Band>
    </>
  );
}

export function Sources({ checked = "27 December 2026" }) {
  const { sources } = useContext(Page);
  return (
    <section className="gp-src" aria-labelledby="sources-t">
      <div className="tx-wrap">
        <h2 id="sources-t" className="tx-h3">
          Where this comes from
        </h2>
        <ol>
          {sources.map((s, i) => (
            <li key={s.id} id={`source-${i + 1}`}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.title}
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
              <span>{s.from}</span>
            </li>
          ))}
        </ol>
        <p>
          Sources last checked on {checked}. This page is general information for adults and doesn't replace advice from your own
          doctor. Coaching supports medical treatment and never replaces it.
        </p>
      </div>
    </section>
  );
}

export function GoalClosing({ title, body }) {
  const { ask } = useContext(Page);
  return (
    <section className="gp-end tx-on-ink">
      <div className="tx-wrap">
        <h2 className="tx-h2">{title}</h2>
        <p className="tx-lede">{body}</p>
        <div className="gp-end__acts">
          <Key size="lg" haptic href={whatsappLink(ask.message)} external>
            <MessageCircle size={20} aria-hidden="true" />
            Message a coach
          </Key>
          <Key size="lg" variant="ink" to="home" anchor="pricing">
            See plans and prices
          </Key>
        </div>
      </div>
    </section>
  );
}

/** Smoothly follows a number, for diagrams that move when a choice changes. */
export function useGlide(target, ms = 520) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = target;
      setV(target);
      return undefined;
    }
    const a = from.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      const x = a + (target - a) * (1 - (1 - t) ** 3);
      from.current = x;
      setV(x);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}
