// The parts of a goal page that bring a visitor and a coach together: the
// figure you point at, how the coaching works, meals on a table, and the
// message each visitor builds up as they tap. What they pick stays in the page
// and goes only into the WhatsApp message they choose to send.
import { lazy, useEffect, useRef, useState } from "react";
import { Mic, Camera, Check, Copy, MessageCircle, Phone, ScanBarcode, Search, Star } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { PayDialog } from "../components/PayDialog.jsx";
import { PLANS, inFull, perDay, perMonth, rupees, wasLabel } from "../data/plans.js";
import { TESTIMONIALS } from "../data/testimonials.js";
import { PHONES } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { canPay } from "../lib/pay.js";
import { PageLink } from "../lib/router.jsx";
import { AskKey, Facts, SceneBox, useAsk, useNote } from "./parts.jsx";

const MealScene = lazy(() => import("../three/goals/MealScene.jsx"));

/* ─── point at what bothers you ────────────────────────────────────────── */
/** Labels beside the figure, each with a line that follows its place on the body. */
function Leads({ spots, spot, choose, pins }) {
  const box = useRef(null);
  const keys = useRef({});
  const lines = useRef({});
  useEffect(() => {
    const ends = {};
    const measure = () => {
      for (const s of spots) {
        const b = keys.current[s.id];
        if (b) ends[s.id] = [s.side === "l" ? b.offsetLeft + b.offsetWidth : b.offsetLeft, b.offsetTop]; // they are centred on their top edge
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box.current);
    document.fonts?.ready.then(measure);
    for (const s of spots)
      pins.current[s.id] = (x, y) => {
        const [line, dot] = lines.current[s.id]?.children ?? [];
        const e = ends[s.id];
        if (!line || !e) return;
        line.setAttribute("d", `M${e[0]} ${e[1]}H${e[0] + (s.side === "l" ? 12 : -12)}L${x.toFixed(1)} ${y.toFixed(1)}`);
        dot.setAttribute("cx", x.toFixed(1));
        dot.setAttribute("cy", y.toFixed(1));
        lines.current[s.id].dataset.live = "true";
      };
    return () => {
      ro.disconnect();
      pins.current = {};
    };
  }, [spots, pins]);
  return (
    <div className="gp-leads" ref={box} data-spot={spot}>
      <svg aria-hidden="true">
        {spots.map((s) => (
          <g key={s.id} ref={(el) => (lines.current[s.id] = el)} data-on={spot === s.id}>
            <path />
            <circle r="5" />
          </g>
        ))}
      </svg>
      <div role="group" aria-label="What bothers you most">
        {spots.map((s) => (
          <button key={s.id} ref={(el) => (keys.current[s.id] = el)} type="button" data-side={s.side} style={{ top: `${s.at}%` }} aria-pressed={spot === s.id} onClick={() => choose(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** `other`: a second key in place of the one to the fitness test. */
export function FigureHero({ title, lede, facts, scene, poster, label, spots, prompt, onSpot, other }) {
  const [spot, setSpot] = useState("all");
  const pins = useRef({});
  const note = useNote();
  const cur = spots.find((s) => s.id === spot);
  const choose = (id) => {
    tapHaptic(8);
    const next = id === spot ? "all" : id;
    setSpot(next);
    if (next !== "all") onSpot?.(next);
    note("spot", next === "all" ? "" : `What bothers me most: ${spots.find((s) => s.id === next).say}`);
  };
  return (
    <header className="gp-hero gp-hero--fig">
      <div className="tx-wrap gp-hero__in">
        <div className="gp-hero__copy">
          <h1 className="tx-h1">{title}</h1>
          <p className="gp-hero__lede">{lede}</p>
          <div className="gp-hero__acts" id="hero-ctas">
            <AskKey size="lg">Talk to a coach</AskKey>
            {other ?? (
              <Key size="lg" variant="ink" haptic to="fitness-test">
                Take the free test
              </Key>
            )}
          </div>
          <Facts items={facts} />
        </div>
        <div className="gp-hero__stage">
          <SceneBox scene={scene} state={{ spot, pins }} poster={poster} label={label} overlay={<Leads spots={spots} spot={spot} choose={choose} pins={pins} />} />
          <div className="gp-tell" aria-live="polite">
            {cur ? (
              <div key={spot}>
                <h2>{cur.title}</h2>
                <p>{cur.why}</p>
                <p>
                  <b>Your coach</b> {cur.coach}
                </p>
                <AskKey size="sm" variant="mint">
                  Ask about this
                </AskKey>
              </div>
            ) : (
              <p className="gp-tell__ask">{prompt}</p>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

/* ─── how the coaching goes ────────────────────────────────────────────── */
const PRO = PLANS.find((p) => p.id === "pro");
// the ways the app logs a meal, in the order people reach for them
const WAYS = [[Mic, "Say it"], [Camera, "Photo"], [ScanBarcode, "Barcode"], [Search, "Search"], [Copy, "Repeat"]];

/** The weeks with a coach on one side, what you get and what it costs on the other. `aside`: what the price leaves out. `other`: the words on the link to the plans. `by`: the price by the "day" or the "month". */
export function WithCoach({ steps, get, plan = PRO, by = "day", title = `What you get on ${plan.name}`, aside, other = "Compare all plans, from" }) {
  const [paying, setPaying] = useState(false);
  return (
    <div className="gp-with">
      <ol className="gp-path">
        {steps.map((s) => (
          <li key={s.title}>
            <span className="gp-path__icon" aria-hidden="true">
              <s.icon size={24} strokeWidth={1.9} />
            </span>
            <span className="gp-path__when">{s.when}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
      <aside className="gp-offer tx-on-ink">
        <h3 className="tx-h3">{title}</h3>
        <ul>
          {get.map((g) => (
            <li key={g}>
              <Check size={19} strokeWidth={2.6} aria-hidden="true" />
              {g}
            </li>
          ))}
        </ul>
        <div className="gp-ways">
          <p>Five ways to log a meal in the app</p>
          <ul>
            {WAYS.map(([Icon, label]) => (
              <li key={label}>
                <span aria-hidden="true">
                  <Icon size={21} strokeWidth={1.9} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
        <p className="gp-offer__price">
          <b className="tx-num">{(by === "day" ? perDay : perMonth)(plan)}</b> a {by}
          <span className="tx-num">
            {plan.offer && <s aria-label={wasLabel(plan)}>{rupees(plan.was)}</s>}
            {inFull(plan)}
          </span>
          {plan.offer && <em className="tx-num">Offer price. You save {rupees(plan.was - plan.price)}</em>}
        </p>
        <p className="gp-offer__back">{aside ?? "Not for you? Ask within 7 days and get your money back."}</p>
        {canPay(plan) ? (
          <div className="gp-offer__keys">
            <Key block haptic onClick={() => setPaying(true)}>
              Join {plan.id === "glp-1" ? "the programme" : plan.name}
            </Key>
            <AskKey block variant="light">
              Ask a coach first
            </AskKey>
            {paying && <PayDialog plan={plan} onClose={() => setPaying(false)} />}
          </div>
        ) : (
          <AskKey block>Ask a coach first</AskKey>
        )}
        <PageLink className="gp-offer__all" to="home" anchor="pricing">
          {other} {rupees(PLANS[0].price)}
        </PageLink>
      </aside>
    </div>
  );
}

/** A short line with a way to act on it, between sections. */
export function Nudge({ children, say, cta = "Ask a coach" }) {
  return (
    <div className="gp-nudge">
      <p>{children}</p>
      <AskKey extra={say}>{cta}</AskKey>
    </div>
  );
}

/* ─── meals on a table ─────────────────────────────────────────────────── */
/** items: [{ dish, title, tip, protein, when }], shown in 3D and as a list. */
export function MealTable({ items, label, poster, note }) {
  const name = items.map((i) => i.dish).join();
  const [at, setAt] = useState({ name, i: 0 });
  if (at.name !== name) setAt({ name, i: 0 });
  const pick = at.name === name ? at.i : 0;
  const chips = useRef([]);
  const marks = useRef([]);
  const choose = (i) => {
    tapHaptic(8);
    setAt({ name, i });
  };
  items.forEach((_, i) => {
    marks.current[i] = (x, y, show) => {
      const el = chips.current[i];
      if (!el) return;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      el.style.opacity = show;
    };
  });
  return (
    <div className="gp-meals">
      <SceneBox
        scene={MealScene}
        state={{ meals: items.map((i) => i.dish), pick, onPick: choose, marks }}
        poster={poster}
        label={label}
        className="gp-meals__table"
        overlay={
          <div className="gp-chips" aria-hidden="true">
            {items.map((m, i) => (
              <span key={m.dish} ref={(el) => (chips.current[i] = el)} data-on={i === pick} className="tx-num" style={{ opacity: 0 }}>
                {Math.round(m.protein)} g
              </span>
            ))}
          </div>
        }
      />
      <div>
        <ul className="gp-menu" key={name}>
          {items.map((m, i) => (
            <li key={m.dish}>
              <button type="button" aria-pressed={i === pick} onClick={() => choose(i)}>
                <span className="gp-menu__g tx-num">
                  {Math.round(m.protein)} g<small>protein</small>
                </span>
                <span>
                  {m.when && <span className="gp-menu__when">{m.when}</span>}
                  <b>{m.title}</b>
                  <span>{m.tip}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {note && <p className="gp-small">{note}</p>}
      </div>
    </div>
  );
}

/* ─── a member's words ─────────────────────────────────────────────────── */
/** `part` has to be lifted word for word from the member's own review, and `stats` have to be in it. */
export function Voice({ id, part, stats }) {
  const t = TESTIMONIALS.find((x) => x.id === id);
  if (!t.quote.includes(part)) throw new Error(`"${part}" isn't in ${id}'s review`);
  const words = (
    <figure className="gp-voice">
      <span className="gp-voice__stars" role="img" aria-label={`${t.stars} out of 5 stars`}>
        {["all", "on"].map((k) => (
          <span key={k} data-k={k} aria-hidden="true" style={k === "on" ? { width: `${(t.stars / 5) * 100}%` } : undefined}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} size={20} fill="currentColor" strokeWidth={0} />
            ))}
          </span>
        ))}
      </span>
      <blockquote>"{part}"</blockquote>
      <figcaption>
        <b>{t.name}</b>, {t.age}, Transformica member
      </figcaption>
    </figure>
  );
  if (!stats) return words;
  return (
    <div className="gp-story">
      {words}
      <dl>
        {stats.map(([n, what]) => (
          <div key={what}>
            <dt className="tx-num">{n}</dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ─── the last thing on every goal page ────────────────────────────────── */
export function GoalClosing({ title, body, next }) {
  const { href, message } = useAsk();
  const steps = next ?? ["You send the message.", "A coach asks about your day, food and health.", "You hear what they'd change first, then decide."];
  return (
    <section className="gp-end tx-on-ink" id="talk" aria-labelledby="talk-t">
      <div className="tx-wrap gp-end__in">
        <div>
          <h2 id="talk-t" className="tx-h2">
            {title}
          </h2>
          <p className="tx-lede">{body}</p>
          <ol className="gp-next">
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
        <div className="gp-chat">
          <p className="gp-chat__top">Your message</p>
          <p className="gp-chat__b">{message}</p>
          <Key size="lg" block haptic href={href} external>
            <MessageCircle size={21} aria-hidden="true" />
            Send it on WhatsApp
          </Key>
          <div className="gp-chat__more">
            <a href={`tel:${PHONES[0].replace(/\s/g, "")}`}>
              <Phone size={18} aria-hidden="true" />
              Call {PHONES[0]}
            </a>
            <PageLink to="fitness-test">Or take the free 2-minute test</PageLink>
          </div>
        </div>
      </div>
    </section>
  );
}
