import { useEffect, useState } from "react";

/** Loads one recipe or article by its address. undefined while loading, null
 *  when there's no such thing. A failed download is thrown, so the page says so
 *  (PageGuard in App.jsx). */
export function useItem(load, slug) {
  const [state, setState] = useState({ slug: null });
  useEffect(() => {
    let live = true;
    const get = Object.hasOwn(load, slug) ? load[slug] : null;
    if (!get) setState({ slug, item: null });
    else
      get().then(
        (m) => live && setState({ slug, item: m.default }),
        (error) => live && setState({ slug, error }),
      );
    return () => {
      live = false;
    };
  }, [load, slug]);
  if (state.slug !== slug) return undefined;
  if (state.error) throw state.error;
  return state.item;
}
