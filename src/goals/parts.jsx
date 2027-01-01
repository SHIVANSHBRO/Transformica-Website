// Pieces the goal pages share. Each page keeps its own opening, its own 3D
// object and its own diagrams; what repeats is the evidence, the questions and
// the sources, so they read the same way everywhere. coach.jsx has the parts
// that lead to a coach.
import { Component, Suspense, createContext, lazy, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, ChevronDown, MessageCircle } from "lucide-react";
import counts from "virtual:counts";
import { Key } from "../components/Key.jsx";
import { Guides } from "../components/Guides.jsx";
import { FaqList } from "../sections/Faq.jsx";
import { DRAWING, mayRun3D } from "../lib/capabilities.js";
import { whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { useMyTurn } from "../lib/oneAtATime.js";
import { useInView, useNearViewport, useWhileNear } from "../lib/useNearViewport.js";
import { tellKeys } from "./asks.js";
import "../styles/goals.css";

const GoalRecipes = lazy(() => import("./GoalRecipes.jsx"));
const RECIPES_FOR = { pcos: "pcos", thyroid: "thyroid", baby: "post-pregnancy", wedding: "wedding", busy: "busy", muscle: "high-protein", injury: "high-protein" };
const Page = createContext({ sources: [], ask: { message: "" }, notes: {} });

const write = (ask, lines) => [ask.message, ...(lines.length ? ["", ...lines] : [])].join("\n");

/** One goal page: its colours, its sources and what the WhatsApp message says. */
export function GoalPage({ theme, sources, ask, children }) {
  const [notes, setNotes] = useState({});
  const note = useCallback((id, line) => setNotes((was) => (was[id] === line ? was : { ...was, [id]: line })), []);
  const message = write(ask, Object.values(notes).filter(Boolean));
  useEffect(() => {
    tellKeys(message);
    return () => tellKeys(null);
  }, [message]);
  return (
    <Page.Provider value={{ sources, ask, theme, notes, note }}>
      <article className={`gp gp--${theme}`}>{children}</article>
    </Page.Provider>
  );
}

/** Adds a line to the visitor's message (or takes it out, when empty). */
export const useNote = () => useContext(Page).note;

/** The WhatsApp message so far: the page's own words, then what they picked. */
export function useAsk(extra) {
  const { ask, notes } = useContext(Page);
  const message = write(ask, [...Object.values(notes), extra].filter(Boolean));
  return { message, href: whatsappLink(message) };
}
export function AskKey({ extra, children, ...rest }) {
  const { href } = useAsk(extra);
  return (
    <Key haptic href={href} external {...rest}>
      <MessageCircle size={rest.size === "sm" ? 18 : 20} aria-hidden="true" />
      {children}
    </Key>
  );
}

/** A small numbered link to the source of a claim. */
export function Ref({ s }) {
  const { sources } = useContext(Page);
  const n = sources.findIndex((x) => x.id === s) + 1;
  if (!n) throw new Error(`No source called "${s}" on this page`);
  return (
    <a className="gp-ref" href={`#source-${n}`} aria-label={`Source ${n}`} onClick={openSources}>
      {n}
    </a>
  );
}

/** The list of sources is folded away, so a link into it opens it first. */
function openSources() {
  const box = document.getElementById("research");
  if (box) box.open = true;
}

/** If the 3D can't load or run, the still picture stays and the page carries on. */
export class SceneGuard extends Component {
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
 * devices that get no 3D. It loads near the screen, one scene at a time, and
 * pauses when off it.
 * `overlay` sits on top, in the same box as the picture. A scene that is laid
 * out differently on phones has two stills: [wide, tall].
 */
export function SceneBox({ scene: Scene, state, poster, still, label, className = "", overlay, children }) {
  const box = useRef(null);
  const near = useWhileNear(box, "800px", "1800px");
  const close = useNearViewport(box, "200px"); // pictures further down wait, so the opening gets the connection
  const inView = useInView(box, "100px");
  const [ok, setOk] = useState(() => mayRun3D());
  const [idle, setIdle] = useState(false);
  const [ready, setReady] = useState(false);
  const start = useCallback(() => setReady(true), []);
  const fail = useCallback(() => setOk(false), []);
  const on = useMyTurn(box, ok && idle && near, ready);
  if (ready && !on) setReady(false);
  const picture = ok ? poster : (still ?? poster);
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
      <div className="gp-scene__frame" data-live={ready} data-flat={!ok}>
        <div className="gp-scene__view" role="img" aria-label={label}>
          {picture && (close || DRAWING) && (
            <picture>
              {Array.isArray(picture) && <source media="(max-width: 899px)" srcSet={picture[1]} />}
              <img className="gp-scene__still" src={Array.isArray(picture) ? picture[0] : picture} alt="" loading={DRAWING ? "lazy" : undefined} decoding="async" data-hidden={ready} />
            </picture>
          )}
          {on && (
            <div className="gp-scene__live" data-ready={ready}>
              <SceneGuard onFail={fail}>
                <Suspense fallback={null}>
                  <Scene state={state} running={inView} onReady={start} onFallback={fail} />
                </Suspense>
              </SceneGuard>
            </div>
          )}
        </div>
        {overlay}
      </div>
      {children}
    </div>
  );
}

/** Short reasons to trust us, under the opening's buttons. */
export function Facts({ items }) {
  return (
    <ul className="gp-facts">
      {items.map((f) => (
        <li key={f}>
          <Check size={18} strokeWidth={2.6} aria-hidden="true" />
          {f}
        </li>
      ))}
    </ul>
  );
}

export function GoalHero({ title, lede, facts, note, stage }) {
  return (
    <header className="gp-hero">
      <div className="tx-wrap gp-hero__in">
        <div className="gp-hero__copy">
          <h1 className="tx-h1">{title}</h1>
          <p className="gp-hero__lede">{lede}</p>
          <div className="gp-hero__acts" id="hero-ctas">
            <AskKey size="lg">Talk to a coach</AskKey>
            <Key size="lg" variant="ink" haptic to="fitness-test">
              Take the free test
            </Key>
          </div>
          {facts && <Facts items={facts} />}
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

/** `guides`: whose guides to show, when it isn't the page's own theme. */
export function Questions({ items, guides }) {
  const { theme } = useContext(Page);
  const goal = RECIPES_FOR[theme];
  return (
    <>
      {counts.goals[goal] > 0 && !DRAWING && (
        <Suspense fallback={null}>
          <GoalRecipes goal={goal} />
        </Suspense>
      )}
      <Band id="questions" tone="field" title="Questions people ask us">
        <div className="gp-faq">
          <FaqList items={items} />
        </div>
      </Band>
      <Guides page={guides ?? theme} />
    </>
  );
}

/** The studies and guidelines behind the page, folded away for whoever wants them. */
export function Sources({ checked = "27 December 2026", evidence }) {
  const { sources } = useContext(Page);
  return (
    <section className="gp-src" aria-label="Research">
      <div className="tx-wrap">
        <details id="research">
          <summary>
            <span>
              <b>The research behind this page</b>
              {sources.length} studies, guidelines and food tables we read
            </span>
            <ChevronDown size={24} aria-hidden="true" />
          </summary>
          {evidence && <Evidence items={evidence} />}
          <ol className="gp-src__list">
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
            Last checked on {checked}. This page is general information for adults. Your plan is made for you by your coach, alongside any
            treatment your doctor has given you.
          </p>
        </details>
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
