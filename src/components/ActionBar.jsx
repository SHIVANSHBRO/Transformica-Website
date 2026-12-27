import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Key } from "./Key.jsx";
import { whatsappLink } from "../lib/contact.js";

const NO_BAR_PAGES = new Set(["fitness-test", "admin-supplements"]);
// pages whose opening section has its own two main buttons (id="hero-ctas")
const HERO_PAGES = new Set(["home", "app", "pcos", "thyroid", "post-pregnancy", "wedding", "busy-professionals", "protein-calculator"]);

/** True while the page's own opening buttons are on screen, so the pinned
 *  shortcuts don't repeat them. */
function useHeroActionsVisible(page, enabled) {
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
  }, [page, enabled]);
  return visible;
}

/** Phones: a bar pinned to the bottom with the two main actions. */
export function MobileActionBar({ page }) {
  const enabled = !NO_BAR_PAGES.has(page);
  const heroActionsVisible = useHeroActionsVisible(page, enabled);
  if (!enabled) return null;
  const visible = !heroActionsVisible;

  return (
    <>
      <aside className="tx-mbar tx-on-ink" aria-label="Quick actions" data-visible={visible} inert={!visible}>
        <Key block haptic to="fitness-test">Take the 2-minute test</Key>
        <Key variant="ink" iconOnly href={whatsappLink()} external aria-label="Talk to a coach on WhatsApp">
          <MessageCircle size={22} className="tx-wa-glyph" aria-hidden="true" />
        </Key>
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
  if (!enabled) return null;
  const hidden = heroActionsVisible || footerVisible;
  return (
    <aside aria-label="Contact">
    <Key
      className="tx-fab tx-on-ink"
      variant="ink"
      size="sm"
      href={whatsappLink()}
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
