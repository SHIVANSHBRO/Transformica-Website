import { useEffect, useRef, useState } from "react";
import { Menu, MessageCircle, X } from "lucide-react";
import { Key } from "./Key.jsx";
import { BrandMark } from "./BrandMark.jsx";
import { whatsappLink } from "../lib/contact.js";
import { PageLink } from "../lib/router.jsx";

// `anchor` links scroll to a section of the home page.
export const NAV_LINKS = [
  { id: "plans", label: "Plans", page: "home", anchor: "pricing" },
  { id: "results", label: "Results", page: "home", anchor: "results" },
  { id: "supplements", label: "Supplements", page: "supplements" },
  { id: "app", label: "App", page: "app" },
  { id: "about", label: "About", page: "about" },
];

export function SiteNav({ page }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const sheetRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Sheet: focus the first item, trap Tab inside, close on Escape, restore focus.
  useEffect(() => {
    if (!open) return undefined;
    const sheet = sheetRef.current;
    const focusables = () => [...sheet.querySelectorAll("a[href], button:not([disabled])")];
    focusables()[0]?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === "Tab") {
        const items = focusables();
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const opener = menuButtonRef.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      // back to the button that opened it, unless a link just moved on to a new page
      if (document.activeElement === document.body || sheet.contains(document.activeElement)) opener?.focus();
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <a className="tx-skip" href="#main">Skip to content</a>
      <header className="tx-nav tx-on-ink" data-scrolled={scrolled} data-over-hero={page === "home"}>
        <nav className="tx-nav__inner" aria-label="Main">
          <BrandMark />

          <ul className="tx-nav__links">
            {NAV_LINKS.map((link) => (
              <li key={link.id}>
                <PageLink className="tx-nav__link" to={link.page} anchor={link.anchor}>
                  {link.label}
                </PageLink>
              </li>
            ))}
          </ul>

          <Key className="tx-nav__cta" to="fitness-test">
            Take the test
          </Key>

          <button
            ref={menuButtonRef}
            type="button"
            className="tx-nav__menu"
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="tx-menu-sheet"
            onClick={() => setOpen(true)}
          >
            <Menu size={22} aria-hidden="true" />
          </button>
        </nav>
      </header>

      <div className="tx-sheet-scrim" data-open={open} onClick={close} aria-hidden="true" />
      <div
        ref={sheetRef}
        id="tx-menu-sheet"
        className="tx-sheet tx-on-ink"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        data-open={open}
        inert={!open}
      >
        <div className="tx-sheet__handle" aria-hidden="true" />
        <div className="tx-sheet__head">
          <p className="tx-sheet__title">Menu</p>
          <button type="button" className="tx-sheet__close" aria-label="Close menu" onClick={close}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <ul className="tx-sheet__links">
          <li>
            <PageLink className="tx-sheet__link" to="home" onClick={close}>
              Home
            </PageLink>
          </li>
          {NAV_LINKS.map((link) => (
            <li key={link.id}>
              <PageLink className="tx-sheet__link" to={link.page} anchor={link.anchor} onClick={close}>
                {link.label}
              </PageLink>
            </li>
          ))}
        </ul>
        <div className="tx-sheet__actions">
          <Key size="lg" block haptic to="fitness-test" onClick={close}>Take the 2-minute test</Key>
          <Key size="lg" block variant="ink" href={whatsappLink()} external>
            <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
            Talk to a coach
          </Key>
        </div>
      </div>
    </>
  );
}
