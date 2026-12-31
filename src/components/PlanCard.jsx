import { useRef, useState } from "react";
import { Check, RotateCw, ShieldCheck, Watch } from "lucide-react";
import { Key } from "./Key.jsx";
import { PayDialog } from "./PayDialog.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { whatsappLink } from "../lib/contact.js";
import { tapHaptic } from "../lib/haptics.js";
import { canPay } from "../lib/pay.js";
import { inFull, perDay, planMessage, rupees } from "../data/plans.js";
import markOnInk from "../assets/brand/ti-mark-on-ink.png";
import markOnLight from "../assets/brand/ti-mark-on-light.png";

/**
 * A membership as a physical card: it tilts toward the mouse with a light
 * sheen, and flips over to list everything that's included. Both faces stay in
 * the page for search engines; the hidden one is inert for keyboards and
 * screen readers.
 *
 * `who`: a name and number already given in this visit.
 * `pay`: false leaves out online payment (for anyone under 18).
 */
export function PlanCard({ plan, id, who, pay = true }) {
  const [flipped, setFlipped] = useState(false);
  const [paying, setPaying] = useState(false);
  const tilt = useRef(null);
  const frontFlip = useRef(null);
  const backFlip = useRef(null);
  const onInk = plan.id !== "lite";
  const save = plan.was - plan.price;
  const total = plan.once ? `${inFull(plan)}, paid once` : inFull(plan);
  const titleId = `plan-${plan.id}-title`;

  const onPointerMove = (e) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = tilt.current;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${((0.5 - y) * 7).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((x - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    el.dataset.lit = "true";
  };
  const onPointerLeave = () => {
    const el = tilt.current;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.dataset.lit = "false";
  };

  const flip = (to) => {
    tapHaptic(6);
    setFlipped(to);
    // Move focus to the control on the face that's now showing.
    window.setTimeout(() => (to ? backFlip : frontFlip).current?.focus({ preventScroll: true }), 60);
  };

  const choose = (
    <Key
      variant={plan.id === "pro" ? "light" : "primary"}
      size="lg"
      block
      haptic
      {...(pay && canPay(plan) ? { onClick: () => setPaying(true) } : { href: whatsappLink(planMessage(plan)), external: true })}
    >
      Choose {plan.name}
    </Key>
  );

  return (
    <article id={id} className={`tx-plan tx-plan--${plan.id}`} data-flipped={flipped} aria-labelledby={titleId}>
      {plan.badge && <span className="tx-plan__badge">{plan.badge}</span>}
      <div className="tx-plan__tilt" ref={tilt} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
        <div className="tx-plan__flip">
          {/* ─── front ─── */}
          <div className="tx-plan__face tx-plan__front" inert={flipped} aria-hidden={flipped || undefined}>
            <div className="tx-plan__top">
              <h3 id={titleId} className="tx-plan__name">
                {plan.name}
              </h3>
              <img className="tx-plan__mark" src={onInk ? markOnInk : markOnLight} alt="" width="40" height="30" />
            </div>

            <div className="tx-plan__price">
              <span className="tx-plan__amount tx-num">
                {perDay(plan)}
                <span className="tx-plan__per">/day</span>
              </span>
              <span className="tx-plan__total tx-num">{total}</span>
              <span className="tx-plan__was">
                <s className="tx-num" aria-label={`was ${rupees(plan.was)}`}>
                  {rupees(plan.was)}
                </s>
                <span className="tx-plan__save tx-num">Save {rupees(save)}</span>
              </span>
            </div>

            <p className="tx-plan__summary">{plan.summary}</p>

            <ul className="tx-plan__list">
              {plan.highlights.map((h) => (
                <li key={h}>
                  <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                  {h}
                </li>
              ))}
            </ul>

            {plan.bonus && (
              <p className="tx-plan__bonus">
                <Watch size={18} aria-hidden="true" />
                {plan.bonus}
              </p>
            )}

            <div className="tx-plan__actions">
              {choose}
              <button ref={frontFlip} type="button" className="tx-plan__turn" onClick={() => flip(true)}>
                <RotateCw size={15} aria-hidden="true" />
                Everything included
              </button>
            </div>
          </div>

          {/* ─── back ─── */}
          <div className="tx-plan__face tx-plan__back" inert={!flipped} aria-hidden={!flipped || undefined}>
            <div className="tx-plan__top">
              <div>
                <p className="tx-plan__name" aria-hidden="true">
                  {plan.name}
                </p>
                <p className="tx-plan__duration">{total}</p>
              </div>
              <img className="tx-plan__mark" src={onInk ? markOnInk : markOnLight} alt="" width="40" height="30" />
            </div>
            <p className="tx-plan__back-title">What's included</p>
            <ul className="tx-plan__list tx-plan__list--full">
              {plan.included.map((h) => (
                <li key={h}>
                  <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                  {h}
                </li>
              ))}
            </ul>
            <p className="tx-plan__fine">
              {plan.guarantee ? (
                <>
                  <ShieldCheck size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
                  7-day money-back guarantee from the date of purchase
                </>
              ) : (
                "Not refundable once activated"
              )}
            </p>
            <div className="tx-plan__actions">
              {choose}
              <button ref={backFlip} type="button" className="tx-plan__turn" onClick={() => flip(false)}>
                <RotateCw size={15} aria-hidden="true" />
                Back to price
              </button>
            </div>
          </div>
        </div>
      </div>
      {paying && <PayDialog plan={plan} who={who} onClose={() => setPaying(false)} />}
    </article>
  );
}
