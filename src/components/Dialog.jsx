import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import "../styles/dialog.css";

/** A sheet over the page, named by the heading with the id `title`. It closes
 *  with its own button, the Escape key or a tap outside, and hands the focus back.
 *  It sits outside the page, so the styles of what opened it can't reach in. */
export function Dialog({ title, onClose, children }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    const opener = document.activeElement;
    el.showModal();
    document.getElementById(title)?.focus();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      el.close();
      opener?.focus?.({ preventScroll: true });
    };
  }, [title]);
  return createPortal(
    <dialog
      ref={box}
      className="tx-dlg tx-on-ink"
      aria-labelledby={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === box.current && onClose()}
    >
      <div className="tx-dlg__in">
        <button type="button" className="tx-dlg__x" aria-label="Close" onClick={onClose}>
          <X size={22} aria-hidden="true" />
        </button>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
