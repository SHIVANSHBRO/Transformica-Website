import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// The divider leans like the stroke of the logo's "i": this is how far its top
// end sits right of its middle, as a share of the frame's width. The frame is
// always 1:2, so the matching skew angle is atan(LEAN).
const LEAN = 0.14;
const SKEW = (Math.atan(LEAN) * 180) / Math.PI;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// Slider value 0–100 → divider position across the frame, including the
// overshoot needed to show one photo completely despite the lean.
const toPos = (v) => -LEAN + (1 + 2 * LEAN) * (v / 100);

/**
 * Before/after comparison of one composite photo (before on the left half,
 * after on the right half). Drag anywhere, tap, or use the arrow keys.
 *
 * The photos are painted as CSS backgrounds rather than <img> elements, with
 * the context menu, dragging and the iOS long-press sheet disabled, so there's
 * no "open image" or "save image" on them. (Screenshots can't be prevented.)
 */
export function BeforeAfter({ src, label }) {
  const [value, setValue] = useState(50);
  const frame = useRef(null);
  const drag = useRef(null);

  const setFromPointer = (e) => {
    const r = frame.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = clamp((e.clientY - r.top) / r.height, 0, 1);
    // Put the leaning divider exactly under the finger at its height.
    const pos = x - LEAN * (1 - 2 * y);
    setValue(clamp(((pos + LEAN) / (1 + 2 * LEAN)) * 100, 0, 100));
  };

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    drag.current = e.pointerId;
    frame.current.setPointerCapture?.(e.pointerId);
    setFromPointer(e);
  };
  const onPointerMove = (e) => {
    if (drag.current === e.pointerId) setFromPointer(e);
  };
  const endDrag = (e) => {
    if (drag.current === e.pointerId) drag.current = null;
  };

  const onKeyDown = (e) => {
    const step = e.shiftKey ? 20 : 5;
    let next = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = value - step;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = value + step;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 100;
    else if (e.key === "PageDown") next = value - 20;
    else if (e.key === "PageUp") next = value + 20;
    if (next === null) return;
    e.preventDefault();
    setValue(clamp(next, 0, 100));
  };

  const pos = toPos(value);
  const block = (e) => e.preventDefault();

  return (
    <div
      ref={frame}
      className="tx-ba"
      style={{ "--ba-pos": `${pos * 100}%`, "--ba-lean": `${LEAN * 100}%`, "--ba-skew": `${-SKEW}deg` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onContextMenu={block}
      onDragStart={block}
    >
      <div className="tx-ba__photo tx-ba__photo--after" style={{ backgroundImage: `url(${src})` }} role="img" aria-label={label} />
      <div className="tx-ba__photo tx-ba__photo--before" style={{ backgroundImage: `url(${src})` }} aria-hidden="true" />
      <div className="tx-ba__line" aria-hidden="true" />
      <div
        className="tx-ba__knob"
        role="slider"
        tabIndex={0}
        aria-label="Compare before and after"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        aria-valuetext={
          value <= 2 ? "Showing the after photo" : value >= 98 ? "Showing the before photo" : `${Math.round(value)}% before photo`
        }
        onKeyDown={onKeyDown}
      >
        <ChevronLeft size={16} strokeWidth={2.5} aria-hidden="true" />
        <ChevronRight size={16} strokeWidth={2.5} aria-hidden="true" />
      </div>
      <span className="tx-ba__mark" aria-hidden="true">
        transformica.in
      </span>
    </div>
  );
}
