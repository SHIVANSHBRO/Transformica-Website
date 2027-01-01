import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Menu, MessageCircle, X } from "lucide-react";
import counts from "virtual:counts";
import { Key } from "./Key.jsx";
import { BrandMark } from "./BrandMark.jsx";
import { whatsappLink } from "../lib/contact.js";
import { GOAL_PAGES } from "../data/goalPages.js";
import { PageLink } from "../lib/router.jsx";

// Recipes and articles join the menu once there's something in them.
const LEARN = [
  { page: "protein-calculator", label: "Protein calculator", note: "Your daily target, in rotis and katoris" },
  { page: "calorie-calculator", label: "Calorie calculator", note: "What to eat in a day, and your BMI" },
  counts.recipes > 0 && { page: "recipes", label: "Recipes", note: "Turn the timer, get a dish that fits" },
  counts.articles > 0 && { page: "articles", label: "Diet charts and guides", note: "With the protein and calories worked out" },
].filter(Boolean);

// `anchor` links scroll to a section of the home page; `items` open a small menu.
export const NAV_LINKS = [
  { id: "goals", label: "Goals", items: GOAL_PAGES },
  { id: "plans", label: "Plans", page: "home", anchor: "pricing" },
  { id: "results", label: "Results", page: "home", anchor: "results" },
  { id: "app", label: "App", page: "app" },
  { id: "supplements", label: "Supplements", page: "supplements" },
  { id: "learn", label: "Learn", items: LEARN },
  { id: "about", label: "About", page: "about" },
];

// pages whose opening runs its own colours up behind a clear bar
const CLEAR_OVER = new Set(["post-pregnancy", "home", "pcos", "thyroid", "wedding", "busy-professionals", "glp-1", "building-muscle", "injury-rehab", "challenge", "protein-calculator", "recipes", "recipe", "recipe-list"]);

/** A header item that opens a short list: click or tap, or rest a mouse on it. */
function NavMenu({ label, items, page }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);
  const timer = useRef(0);
  const id = useId();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => setOpen(false), [page]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => !box.current.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const hover = (next, wait) => (e) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), wait);
  };
  return (
    <li
      ref={box}
      className="tx-menu"
      onPointerEnter={hover(true, 60)}
      onPointerLeave={hover(false, 180)}
      onBlur={(e) => !box.current.contains(e.relatedTarget) && e.relatedTarget && setOpen(false)}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        button.current.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        className="tx-nav__link tx-menu__btn"
        aria-expanded={open}
        aria-controls={id}
        data-here={items.some((i) => i.page === page)}
        onClick={(e) => {
          window.clearTimeout(timer.current);
          // a mouse has already opened it by resting there
          setOpen(e.nativeEvent.pointerType === "mouse" ? true : !open);
        }}
      >
        {label}
        <ChevronDown size={17} strokeWidth={2.2} aria-hidden="true" />
      </button>
      <ul id={id} className="tx-menu__list" data-open={open} inert={!open}>
        {items.map((i) => (
          <li key={i.page}>
            <PageLink className="tx-menu__item" to={i.page} onClick={() => setOpen(false)}>
              <b>{i.label}</b>
              <span>{i.note}</span>
            </PageLink>
          </li>
        ))}
      </ul>
    </li>
  );
}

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
      <header className="tx-nav tx-on-ink" data-scrolled={scrolled} data-over-hero={CLEAR_OVER.has(page)}>
        <nav className="tx-nav__inner" aria-label="Main">
          <BrandMark />

          <ul className="tx-nav__links">
            {NAV_LINKS.map((link) =>
              link.items ? (
                <NavMenu key={link.id} label={link.label} items={link.items} page={page} />
              ) : (
                <li key={link.id}>
                  <PageLink className="tx-nav__link" to={link.page} anchor={link.anchor}>
                    {link.label}
                  </PageLink>
                </li>
              ),
            )}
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
          {NAV_LINKS.filter((l) => !l.items).map((link) => (
            <li key={link.id}>
              <PageLink className="tx-sheet__link" to={link.page} anchor={link.anchor} onClick={close}>
                {link.label}
              </PageLink>
            </li>
          ))}
        </ul>
        {NAV_LINKS.filter((l) => l.items).map((group) => (
          <div className="tx-sheet__group" key={group.id}>
            <p id={`sheet-${group.id}`}>{group.label}</p>
            <ul aria-labelledby={`sheet-${group.id}`}>
              {group.items.map((i) => (
                <li key={i.page}>
                  <PageLink className="tx-sheet__chip" to={i.page} onClick={close}>
                    {i.label}
                  </PageLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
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
