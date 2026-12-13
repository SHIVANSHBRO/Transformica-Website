import { useEffect, useRef, useState } from "react";
import { Menu, MessageCircle, X } from "lucide-react";
import { Key } from "./Key.jsx";
import { BrandMark } from "./BrandMark.jsx";
import { whatsappLink } from "../lib/contact.js";

// `anchor` links scroll to a section of the home page.
export const NAV_LINKS = [
  { id: "plans", label: "Plans", page: "home", anchor: "pricing" },
  { id: "results", label: "Results", page: "home", anchor: "results" },
  { id: "supplements", label: "Supplements", page: "supplements" },
  { id: "app", label: "App", page: "app" },
  { id: "about", label: "About", page: "about" },
];

export function goToLink(link, page, setPage) {
  if (!link.anchor) {
    setPage(link.page);
    return;
  }
  const scroll = () => document.getElementById(link.anchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (page !== link.page) {
    setPage(link.page);
    setTimeout(scroll, 160);
  } else {
    scroll();
  }
}

export function SiteNav({ page, setPage }) {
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
      opener?.focus();
    };
  }, [open]);

  const choose = (link) => {
    setOpen(false);
    goToLink(link, page, setPage);
  };
  const startTest = () => {
    setOpen(false);
    setPage("fitness-test");
  };
  const isCurrent = (link) => !link.anchor && page === link.page;

  return (
    <>
      <a className="tx-skip" href="#main">Skip to content</a>
      <header className="tx-nav tx-on-ink" data-scrolled={scrolled} data-over-hero={page === "home"}>
        <nav className="tx-nav__inner" aria-label="Main">
          <BrandMark onClick={() => setPage("home")} />

          <ul className="tx-nav__links">
            {NAV_LINKS.map((link) => (
              <li key={link.id}>
                <button
                  type="button"
                  className="tx-nav__link"
                  aria-current={isCurrent(link) ? "page" : undefined}
                  onClick={() => choose(link)}
                >
                  {link.label}
                </button>
              </li>
            ))}
          </ul>

          <Key className="tx-nav__cta" onClick={startTest} aria-current={page === "fitness-test" ? "page" : undefined}>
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

      <div className="tx-sheet-scrim" data-open={open} onClick={() => setOpen(false)} aria-hidden="true" />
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
          <button type="button" className="tx-sheet__close" aria-label="Close menu" onClick={() => setOpen(false)}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <ul className="tx-sheet__links">
          <li>
            <button type="button" className="tx-sheet__link" aria-current={page === "home" ? "page" : undefined}
              onClick={() => { setOpen(false); setPage("home"); }}>
              Home
            </button>
          </li>
          {NAV_LINKS.map((link) => (
            <li key={link.id}>
              <button type="button" className="tx-sheet__link" aria-current={isCurrent(link) ? "page" : undefined} onClick={() => choose(link)}>
                {link.label}
              </button>
            </li>
          ))}
        </ul>
        <div className="tx-sheet__actions">
          <Key size="lg" block haptic onClick={startTest}>Take the 2-minute test</Key>
          <Key size="lg" block variant="ink" href={whatsappLink()} external>
            <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
            Talk to a coach
          </Key>
        </div>
      </div>
    </>
  );
}
