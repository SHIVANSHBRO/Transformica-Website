import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { JoinChallenge, usePhase } from "./JoinChallenge.jsx";
import { Key } from "./Key.jsx";
import { atOffer, joinLabel } from "../data/challenge.js";
import { ASKS, usePageAsk } from "../goals/asks.js";
import { usePlacesLeft } from "../lib/checkout.js";
import { whatsappLink } from "../lib/contact.js";
import { useRouter } from "../lib/router.jsx";

const NO_BAR_PAGES = new Set(["fitness-test", "admin-supplements", "welcome"]);
// pages whose opening section has its own two main buttons (id="hero-ctas")
const HERO_PAGES = new Set(["home", "app", ...Object.keys(ASKS)]);
// the goal pages' own keys to a coach
const OWN_KEYS = ".gp-offer, .gp-nudge, .pc-take, .cc-own, #talk";

const PLAN_CARDS = ".tx-plans"; // Home: each card has its own key

/** True while one of the page's own keys to a coach is on screen: the pinned
 *  ones would repeat it, or cover it. */
function useOwnKeysVisible(page, keys = ASKS[page] && OWN_KEYS) {
  const { slug } = useRouter(); // another recipe is the same page with new keys
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    setSeen(false);
    if (!keys) return undefined;
    const on = new Set();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.isIntersecting ? on.add(e.target) : on.delete(e.target);
        setSeen(on.size > 0);
      },
      { rootMargin: "-90px 0px -90px 0px" },
    );
    let raf = 0;
    const find = () => {
      if (document.querySelector(keys === OWN_KEYS ? "#talk" : keys)) document.querySelectorAll(keys).forEach((el) => io.observe(el));
      else raf = requestAnimationFrame(find);
    };
    find();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [page, slug, keys]);
  return seen;
}

/** True while the page's own opening buttons are on screen, so the pinned
 *  shortcuts don't repeat them. */
function useHeroActionsVisible(page, enabled) {
  const { slug } = useRouter();
  const [visible, setVisible] = useState(HERO_PAGES.has(page));
  useEffect(() => {
    if (!enabled) return undefined;
    if (!HERO_PAGES.has(page)) {
      setVisible(false);
      return undefined;
    }
    setVisible(true);
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "0px 0px -8% 0px",
    });
    // pages load on demand, so the buttons may not be there yet
    let raf = 0;
    const find = () => {
      const target = document.getElementById("hero-ctas");
      if (target) io.observe(target);
      else raf = requestAnimationFrame(find);
    };
    find();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [page, slug, enabled]);
  return visible;
}

/** "Join for ₹2,999", with the places left under it once they're counted. */
function JoinPinned({ message }) {
  const phase = usePhase();
  const left = usePlacesLeft();
  return (
    <JoinChallenge block message={message}>
      {left > 0 && atOffer(phase) ? (
        <span className="tx-mbar__two">
          {joinLabel(phase)}
          <small className="tx-num">
            {left} {left === 1 ? "place" : "places"} left
          </small>
        </span>
      ) : undefined}
    </JoinChallenge>
  );
}

/** Phones: a bar pinned to the bottom with the two main actions. On a goal page
 *  the coach comes first. */
export function MobileActionBar({ page }) {
  const enabled = !NO_BAR_PAGES.has(page);
  const heroActionsVisible = useHeroActionsVisible(page, enabled);
  const ownKeys = useOwnKeysVisible(page);
  const ask = usePageAsk(page);
  if (!enabled) return null;
  const visible = !heroActionsVisible && !ownKeys;

  return (
    <>
      <aside className="tx-mbar tx-on-ink" aria-label="Quick actions" data-visible={visible} inert={!visible}>
        {page === "challenge" ? (
          <>
            <JoinPinned message={ask} />
            <Key variant="ink" iconOnly href={whatsappLink(ask)} external aria-label="Ask a coach on WhatsApp">
              <MessageCircle size={22} className="tx-wa-glyph" aria-hidden="true" />
            </Key>
          </>
        ) : ask ? (
          <>
            <Key block haptic href={whatsappLink(ask)} external>
              <MessageCircle size={20} aria-hidden="true" />
              Talk to a coach
            </Key>
            {/* /glp-1 talks about blood tests, which aren't free */}
            <Key variant="ink" to="fitness-test">{page === "glp-1" ? "Fitness test" : "Free test"}</Key>
          </>
        ) : (
          <>
            <Key block haptic to="fitness-test">Take the 2-minute test</Key>
            <Key variant="ink" iconOnly href={whatsappLink()} external aria-label="Talk to a coach on WhatsApp">
              <MessageCircle size={22} className="tx-wa-glyph" aria-hidden="true" />
            </Key>
          </>
        )}
      </aside>
      <div className="tx-mbar__spacer" aria-hidden="true" />
    </>
  );
}

/** True while the footer, which has its own WhatsApp key, is on screen. */
function useFooterVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = document.querySelector(".foot");
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "0px 0px -120px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return visible;
}

/** Computers: a small "Talk to a coach" key in the corner. */
export function WhatsAppFab({ page }) {
  // the test has its own WhatsApp hand-off, and the key would cover Aasha
  const enabled = !NO_BAR_PAGES.has(page);
  const heroActionsVisible = useHeroActionsVisible(page, enabled);
  const footerVisible = useFooterVisible();
  const ownKeys = useOwnKeysVisible(page, page === "home" ? PLAN_CARDS : undefined);
  const ask = usePageAsk(page);
  if (!enabled) return null;
  const hidden = heroActionsVisible || footerVisible || ownKeys;
  return (
    <aside aria-label="Contact">
    <Key
      className="tx-fab tx-on-ink"
      variant="ink"
      size="sm"
      href={whatsappLink(ask)}
      external
      data-visible={!hidden}
      inert={hidden}
    >
      <MessageCircle size={18} className="tx-wa-glyph" aria-hidden="true" />
      Talk to a coach
    </Key>
    </aside>
  );
}
