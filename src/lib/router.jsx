// Moves between pages without reloading, while keeping the address bar, the
// Back button, refresh and "open in a new tab" working as people expect.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import counts from "virtual:counts";
import { warm } from "./pageLoaders.js";
import { COLLECTIONS, PAGES, SITE, pathFor, routeFor } from "./routes.js";

const RouterContext = createContext({ page: "home", slug: null, setPage: () => {} });
export const useRouter = () => useContext(RouterContext);

export const hrefFor = (id, anchor, slug, search = "") => pathFor(id, slug) + search + (anchor ? `#${anchor}` : "");

const SPOTS = "tx-scroll"; // where each visited page was scrolled to
const readSpots = () => {
  try {
    return JSON.parse(sessionStorage.getItem(SPOTS)) ?? {};
  } catch {
    return {};
  }
};
const newKey = () => Math.random().toString(36).slice(2, 9);

/** What follows the "?" in the address (nothing when the build draws the page). */
export const query = () => (typeof window === "undefined" ? "" : window.location.search);

/** What the browser tab, search engines and link previews say. A recipe or an
 *  article calls this itself once its own title has loaded. */
export function setMeta({ title, description, path, hidden }) {
  document.title = title;
  const set = (selector, attr, value) => document.head.querySelector(selector)?.setAttribute(attr, value);
  set('meta[name="description"]', "content", description);
  set('meta[property="og:title"]', "content", title);
  set('meta[property="og:description"]', "content", description);
  set('meta[property="og:url"]', "content", SITE + path);
  set('meta[name="twitter:title"]', "content", title);
  set('meta[name="twitter:description"]', "content", description);
  set('link[rel="canonical"]', "href", SITE + path);
  set('meta[name="robots"]', "content", hidden ? "noindex" : "index, follow");
}

/** Scrolls once the page is there and tall enough (pages load on demand), and
 *  keeps that place while the last parts of the page come in above it. */
function scrollWhenReady(find, behavior = "auto") {
  let alive = true;
  let landed = false;
  const until = performance.now() + 2500;
  const attempt = () => {
    if (!alive) return;
    const y = find();
    const room = document.documentElement.scrollHeight - window.innerHeight;
    if (y != null && (room >= y - 2 || performance.now() > until)) {
      window.scrollTo({ top: Math.max(0, y), behavior });
      landed = true;
    } else if (performance.now() < until) requestAnimationFrame(attempt);
  };
  const late = new ResizeObserver(() => {
    if (landed && behavior === "auto" && Math.abs(find() - window.scrollY) > 2) attempt();
  });
  late.observe(document.getElementById("main"));
  const stop = () => {
    alive = false;
    late.disconnect();
  };
  attempt();
  window.setTimeout(stop, 4000);
  // never fight the visitor for the scroll
  for (const e of ["wheel", "touchstart", "pointerdown", "keydown"]) window.addEventListener(e, stop, { once: true, passive: true });
  return stop;
}
const anchorTop = (id) => () => {
  const el = document.getElementById(id);
  if (!el) return null;
  return el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
};

export function RouterProvider({ children, at }) {
  const [route, setRoute] = useState(() => {
    if (at) return routeFor(at);
    // addresses the old site used
    if (window.location.hash === "#admin") window.history.replaceState(null, "", PAGES["admin-supplements"].path);
    return routeFor(window.location.pathname);
  });
  const { page, slug } = route;
  const next = useRef({ type: "load" });
  const moved = useRef(false);

  useEffect(() => {
    const ours = () => (window.history.scrollRestoration = "manual");
    ours();
    if (!window.history.state?.key) window.history.replaceState({ key: newKey() }, "");
    const remember = () => {
      const key = window.history.state?.key;
      if (key) sessionStorage.setItem(SPOTS, JSON.stringify({ ...readSpots(), [key]: Math.round(window.scrollY) }));
    };
    let t = 0;
    // reloading or coming back from another site: the page's file is there before
    // this code is, so the browser puts it at the right place by itself
    const onHide = () => {
      remember();
      window.history.scrollRestoration = "auto";
    };
    const onScroll = () => {
      window.clearTimeout(t);
      t = window.setTimeout(remember, 120);
    };
    const onPop = () => {
      window.clearTimeout(t);
      next.current = { type: "pop" };
      const to = routeFor(window.location.pathname);
      setRoute((from) => {
        if (from.page !== to.page || from.slug !== to.slug) return to;
        land(next.current);
        return from;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onHide);
    window.addEventListener("pageshow", ours);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("pageshow", ours);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  const setPage = useCallback((id, { anchor, slug: item = null, search = "" } = {}) => {
    const here = window.location.pathname + (search ? window.location.search : "") + window.location.hash;
    const there = hrefFor(id, anchor, item, search);
    const now = routeFor(window.location.pathname);
    const same = now.page === id && now.slug === item;
    if (here !== there) {
      const key = window.history.state?.key;
      if (key) sessionStorage.setItem(SPOTS, JSON.stringify({ ...readSpots(), [key]: Math.round(window.scrollY) }));
      window.history.pushState({ key: newKey() }, "", there);
    }
    next.current = { type: "push", anchor, smooth: same };
    if (same) land(next.current);
    else {
      moved.current = true;
      setRoute({ page: id, slug: item });
    }
  }, []);

  useLayoutEffect(() => {
    // Recipes and Articles stay out of search results until they have something in them
    setMeta(COLLECTIONS[page] ? { ...COLLECTIONS[page], path: pathFor(page, slug) } : { ...PAGES[page], hidden: PAGES[page].hidden || counts[page] === 0 });
    const stop = land(next.current);
    // a new page: screen readers and the Tab key start from its top
    if (moved.current) document.getElementById("main")?.focus({ preventScroll: true });
    return stop;
  }, [page, slug]);

  const value = useMemo(() => ({ page, slug, setPage }), [page, slug, setPage]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

function land({ type, anchor, smooth }) {
  if (type === "push") {
    if (anchor) return scrollWhenReady(anchorTop(anchor), smooth ? "smooth" : "auto");
    window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
    return undefined;
  }
  const spot = readSpots()[window.history.state?.key];
  if (spot != null) return scrollWhenReady(() => spot);
  const hash = window.location.hash.slice(1);
  if (hash) return scrollWhenReady(anchorTop(decodeURIComponent(hash)));
  if (type === "pop") window.scrollTo(0, 0);
  return undefined;
}

/** A real link to another page of the site. Pointing at it, touching it or
 *  tabbing to it already starts loading that page. */
export function PageLink({ to, anchor, slug = null, search = "", onClick, onPointerEnter, onPointerDown, onFocus, children, ...rest }) {
  const here = useRouter();
  const soon = (also) => (e) => {
    also?.(e);
    warm(to, slug);
  };
  return (
    <a
      href={hrefFor(to, anchor, slug, search)}
      aria-current={!anchor && here.page === to && here.slug === slug ? "page" : undefined}
      onClick={(e) => {
        onClick?.(e);
        // let the browser handle new tabs, new windows and downloads
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        here.setPage(to, { anchor, slug, search });
      }}
      onPointerEnter={soon(onPointerEnter)}
      onPointerDown={soon(onPointerDown)}
      onFocus={soon(onFocus)}
      {...rest}
    >
      {children}
    </a>
  );
}
