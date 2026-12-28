// The times in a recipe's steps, as keys that start a countdown, and the
// countdowns themselves.
import { useEffect, useState } from "react";
import { BellRing, Pause, Play, Timer, X } from "lucide-react";
import { leftOf, moreTime, pauseTimer, startTimer, stopTimer, useTimers } from "../lib/kitchenTimers.js";
import { timed } from "../lib/recipes.js";
import { PageLink } from "../lib/router.jsx";
import { useStayAwake } from "../lib/useStayAwake.js";

const clock = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const words = (ms) => `${Math.floor(Math.ceil(ms / 1000) / 60)} minutes ${Math.ceil(ms / 1000) % 60} seconds`;

/** A step's words, with every "8 to 10 minutes" in it ready to tap. */
export function StepText({ r, step, children }) {
  const timers = useTimers();
  const parts = timed(children);
  return parts.map((part, i) => {
    // a comma or full stop stays on the line of the key before it
    const mark = parts[i + 1]?.match?.(/^[,.;:)]+/)?.[0] ?? "";
    if (typeof part === "string") return i ? part.replace(/^[,.;:)]+/, "") : part;
    const id = `${r.slug}/${step}/${i}`;
    const on = timers.some((t) => t.id === id);
    return (
      <span key={i} className="rk-time__in">
        <button type="button" className="rk-time" data-on={on} aria-label={`${part.say}: ${on ? "start the timer again" : "start a timer"}`} onClick={() => startTimer({ id, dish: r.title, slug: r.slug, step, minutes: part.from })}>
          <Timer size={16} strokeWidth={2.5} aria-hidden="true" />
          {part.say}
        </button>
        {mark}
      </span>
    );
  });
}

export function TimerPills() {
  const timers = useTimers();
  const [now, setNow] = useState(() => Date.now());
  const going = timers.some((t) => t.left == null && !t.rang);
  useStayAwake(timers.length > 0);
  useEffect(() => {
    if (!going) return undefined;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [going, timers]);
  return (
    <ul className="rk-pills" aria-label="Timers">
      {timers.map((t) => {
        const left = leftOf(t, now);
        return (
          <li key={t.id} className="rk-pill" data-rang={t.rang} style={{ "--p": t.ms ? left / t.ms : 0 }}>
            {t.rang ? (
              <span className="rk-pill__ring">
                <BellRing size={20} aria-hidden="true" />
              </span>
            ) : (
              <button type="button" className="rk-pill__ring" aria-label={`Step ${t.step} timer, ${words(left)} left: ${t.left == null ? "pause" : "carry on"}`} onClick={() => pauseTimer(t.id)}>
                {t.left == null ? <Pause size={17} fill="currentColor" aria-hidden="true" /> : <Play size={17} fill="currentColor" aria-hidden="true" />}
              </button>
            )}
            <span className="rk-pill__say">
              <b className="tx-num" role={t.rang ? "alert" : undefined}>
                {t.rang ? `Step ${t.step} is done` : clock(left)}
              </b>
              <PageLink to="recipe" slug={t.slug}>
                {t.rang ? t.dish : `Step ${t.step}, ${t.dish}`}
              </PageLink>
            </span>
            <button type="button" className="rk-pill__more" aria-label="One more minute" onClick={() => moreTime(t.id)}>
              +1
            </button>
            <button type="button" className="rk-pill__x" aria-label="Stop this timer" onClick={() => stopTimer(t.id)}>
              <X size={19} aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
