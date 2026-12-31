import { useEffect, useRef } from "react";
import { DRAWING, prefersReducedMotion } from "../lib/capabilities.js";
import "../styles/app-screens.css";

export const PHONE_W = 300;
export const PHONE_H = 650;
// in the page's own file, where no screen has been measured yet: the size a phone will get below
const UNMEASURED = { width: `min(${PHONE_W}px, (100vw - 48px) * .86)`, aspectRatio: `${PHONE_W} / ${PHONE_H}` };

/**
 * A phone you can hold: it leans toward the mouse, lifts when hovered and
 * sinks a little when pressed. `scale` fits it to the space it's given.
 */
export function Phone({ scale = 1, children, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(pointer: fine)").matches) return undefined;
    let raf = 0;
    const onMove = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        const y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        el.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <div className="ap-phone-box" style={DRAWING ? UNMEASURED : { width: PHONE_W * scale, height: PHONE_H * scale }}>
      <div ref={ref} className="ap-phone" style={{ "--ps": scale }} role="group" aria-label={label}>
        <div className="ap-phone__body">
          <div className="ap-phone__screen">
            {children}
          </div>
          <span className="ap-phone__island" aria-hidden="true" />
          <span className="ap-phone__key ap-phone__key--1" aria-hidden="true" />
          <span className="ap-phone__key ap-phone__key--2" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
