import { useEffect, useRef } from "react";

export const canStayAwake = () => typeof navigator !== "undefined" && "wakeLock" in navigator;

/** Keeps the phone from going dark while `on`, for as long as the page is open. */
export function useStayAwake(on, onRefused) {
  const lock = useRef(null);
  useEffect(() => {
    if (!on || !canStayAwake()) return undefined;
    let live = true;
    const ask = async () => {
      try {
        const l = await navigator.wakeLock.request("screen");
        if (live) lock.current = l;
        else l.release();
      } catch {
        if (live) onRefused?.(); // low battery, for example
      }
    };
    const back = () => document.visibilityState === "visible" && ask();
    ask();
    document.addEventListener("visibilitychange", back);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", back);
      lock.current?.release().catch(() => {});
      lock.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
}
