import { useEffect, useState } from "react";

/**
 * True once the element has come within `margin` of the viewport, and stays
 * true. Used to start downloading a section's 3D just before it's seen.
 * With ?capture (poster rendering) everything loads at once.
 */
export function useNearViewport(ref, margin = "900px") {
  const [near, setNear] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("capture"),
  );
  useEffect(() => {
    if (near) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}

/** True while the element is on screen (for pausing animations). */
export function useInView(ref, margin = "0px") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return inView;
}


/**
 * True while the element is within `margin` of the screen, and false again
 * once it's `away` or further. For 3D, so scenes far up or down a long page
 * give their memory back.
 */
export function useWhileNear(ref, margin = "700px", away = "2400px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return undefined;
    }
    const enter = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: margin });
    const leave = new IntersectionObserver(([e]) => !e.isIntersecting && setNear(false), { rootMargin: away });
    enter.observe(el);
    leave.observe(el);
    return () => {
      enter.disconnect();
      leave.disconnect();
    };
  }, [ref, margin, away]);
  return near;
}
