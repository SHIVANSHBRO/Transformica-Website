import { useEffect, useRef, useState } from "react";
import { CalendarClock, CheckCheck, HeartPulse, MessageCircle, Plane } from "lucide-react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { Key } from "../components/Key.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { whatsappLink } from "../lib/contact.js";
import { useInView } from "../lib/useNearViewport.js";

const POINTS = [
  {
    icon: CalendarClock,
    title: "A weekly check-in on WhatsApp",
    body: "On Pro and Pro Max your coach reviews your week. If something isn't working, you talk it through and they make a small change. Pro Max adds 24×7 support from our experts.",
  },
  {
    icon: Plane,
    title: "Plans that bend when life does",
    body: "Travel, a wedding week, an injury, festival season: your coach rearranges the week instead of leaving you to guess.",
  },
  {
    icon: HeartPulse,
    title: "Women's health, handled properly",
    body: "PCOS and PCOD, thyroid, and getting fit after pregnancy, paced around your energy and recovery.",
  },
];

// An illustration of how a week with travel goes. Clearly labelled as an
// example on the page: these are not real members' messages.
const CHAT = [
  { from: "me", text: "Travelling to Pune Monday to Wednesday for work. Only hotel breakfast 😅", time: "9:12" },
  {
    from: "coach",
    text: "No problem. Go for eggs or poha with a bowl of curd, and skip the juice. I've swapped Wednesday's workout for a 25-minute room session. It's in your app.",
    time: "9:20",
  },
  { from: "me", text: "Done. Down 0.6 kg this week!", time: "Sun" },
  { from: "coach", text: "Right on pace. Same plan next week, plus one extra walk on Saturday.", time: "Sun" },
];

/** The chat card leans in 3D and follows the mouse a little. */
function useTilt(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(pointer: fine)").matches) return undefined;
    let frame = 0;
    const onMove = (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        const y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        el.style.setProperty("--tilt-x", `${(-y * 6).toFixed(2)}deg`);
        el.style.setProperty("--tilt-y", `${(x * 8).toFixed(2)}deg`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [ref]);
}

function AashaNote() {
  const ref = useRef(null);
  const inView = useInView(ref, "-15% 0px");
  const [typed, setTyped] = useState(() => prefersReducedMotion());
  useEffect(() => {
    if (!inView || typed) return undefined;
    const id = window.setTimeout(() => setTyped(true), 1400);
    return () => window.clearTimeout(id);
  }, [inView, typed]);

  return (
    <div ref={ref} className="tx-aasha-note" data-typed={typed}>
      <p className="tx-aasha-note__who">Aasha · with Pro and Pro Max</p>
      <div className="tx-aasha-note__body">
        <span className="tx-typing" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <p className="tx-aasha-note__text">
          Your steps dropped on the 3 days you slept under 6 hours. Want me to flag it to your coach?
        </p>
        <div className="tx-aasha-note__actions" aria-hidden="true">
          <span className="tx-chip tx-chip--mint">Flag to coach</span>
          <span className="tx-chip">Not now</span>
        </div>
      </div>
    </div>
  );
}

export function CoachAasha() {
  const tilt = useRef(null);
  useTilt(tilt);

  return (
    <section id="coach" className="tx-sec tx-sec--ink tx-on-ink" aria-labelledby="coach-title">
      <div className="tx-wrap tx-coach">
        <div className="tx-coach__copy">
          <h2 id="coach-title" className="tx-h2">
            A real coach, with Aasha in between.
          </h2>
          <p className="tx-lede">
            Your coach knows your plan, your food and your week. Between check-ins, Aasha, the AI coach in the app, answers
            from your own logs and passes anything important back to a person.
          </p>
          <ul className="tx-points">
            {POINTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="tx-point">
                <span className="tx-point__icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span>
                  <span className="tx-point__title">{title}</span>
                  <span className="tx-point__body">{body}</span>
                </span>
              </li>
            ))}
          </ul>
          <Key size="lg" href={whatsappLink()} external className="tx-coach__cta">
            <MessageCircle size={20} aria-hidden="true" />
            Talk to a coach
          </Key>
        </div>

        <div className="tx-coach__stage">
          <figure className="tx-chat" ref={tilt}>
            <div className="tx-chat__card">
              <header className="tx-chat__head">
                <span className="tx-chat__avatar" aria-hidden="true">
                  <MessageCircle size={18} />
                </span>
                <span>
                  <span className="tx-chat__name">Your coach</span>
                  <span className="tx-chat__status">on WhatsApp</span>
                </span>
                <span className="tx-chat__tag">Example</span>
              </header>
              <ol className="tx-chat__log">
                {CHAT.map((m, i) => (
                  <li key={i} className={`tx-msg tx-msg--${m.from}`}>
                    <span className="tx-visually-hidden">{m.from === "me" ? "Member:" : "Coach:"} </span>
                    {m.text}
                    <span className="tx-msg__time" aria-hidden="true">
                      {m.time}
                      {m.from === "me" && <CheckCheck size={14} />}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <figcaption className="tx-visually-hidden">An example WhatsApp chat between a member and their coach.</figcaption>
          </figure>

          <div className="tx-coach__aasha">
            <AashaCharacter size={150} mode="wave" className="tx-coach__figure" />
            <AashaNote />
          </div>
        </div>
      </div>
    </section>
  );
}
