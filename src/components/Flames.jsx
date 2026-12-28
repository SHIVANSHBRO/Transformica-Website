// The gas burner round the timer: one flame for each minute, lit as far as the
// timer is turned. Drawn on a canvas, so sixty of them cost almost nothing.
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { useInView } from "../lib/useNearViewport.js";

const SIZE = 560; // the dial is 400 of these across
const RIM = 197;

export function Flames({ at }) {
  const cv = useRef(null);
  const to = useRef(at);
  const draw = useRef(null);
  const inView = useInView(cv, "40px");
  to.current = at;
  useEffect(() => {
    const c = cv.current;
    const g = c.getContext("2d");
    if (!g) return undefined;
    const k = Math.min(1.5, window.devicePixelRatio || 1) * (c.clientWidth > 520 ? 1.2 : 0.9);
    c.width = c.height = Math.round(SIZE * k);
    // one tongue of flame, painted once and then stamped sixty times
    const one = document.createElement("canvas");
    one.width = 48;
    one.height = 120;
    const o = one.getContext("2d");
    const tongue = (w, h, stops) => {
      const l = o.createLinearGradient(0, 120, 0, 120 - h);
      stops.forEach(([p, col]) => l.addColorStop(p, col));
      o.fillStyle = l;
      o.beginPath();
      o.moveTo(24 - w, 120);
      o.bezierCurveTo(24 - w * 1.25, 120 - h * 0.42, 24 - w * 0.3, 120 - h * 0.62, 24, 120 - h);
      o.bezierCurveTo(24 + w * 0.3, 120 - h * 0.62, 24 + w * 1.25, 120 - h * 0.42, 24 + w, 120);
      o.fill();
    };
    tongue(15, 118, [[0, "rgba(46,92,246,.85)"], [0.4, "rgba(70,120,255,.6)"], [0.72, "rgba(255,150,70,.55)"], [1, "rgba(255,196,90,0)"]]);
    tongue(8, 76, [[0, "rgba(190,214,255,.95)"], [0.5, "rgba(120,160,255,.6)"], [1, "rgba(120,160,255,0)"]]);
    const lit = Array.from({ length: 60 }, () => 0);
    const frame = (t) => {
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, SIZE, SIZE);
      g.globalCompositeOperation = "lighter";
      let busy = false;
      for (let i = 0; i < 60; i++) {
        const want = i + 0.6 <= to.current ? 1 : 0;
        lit[i] += (want - lit[i]) * (t ? 0.16 : 1);
        if (Math.abs(want - lit[i]) > 0.02) busy = true;
        if (lit[i] < 0.03) continue;
        const wave = t ? Math.sin(t * 0.011 + i * 1.9) * 0.13 + Math.sin(t * 0.0067 + i * 4.1) * 0.12 + Math.sin(t * 0.023 + i * 0.7) * 0.05 : Math.sin(i * 1.9) * 0.1;
        const h = 44 * lit[i] * (0.86 + wave);
        const a = ((i + 0.5) / 60) * Math.PI * 2;
        g.save();
        g.translate(SIZE / 2 + Math.sin(a) * RIM, SIZE / 2 - Math.cos(a) * RIM);
        g.rotate(a + (t ? Math.sin(t * 0.004 + i) * 0.09 : 0));
        g.globalAlpha = Math.min(1, lit[i] * 1.1);
        g.drawImage(one, -13, -h, 26, h);
        g.restore();
      }
      return busy;
    };
    draw.current = frame;
    frame(0);
    return () => (draw.current = null);
  }, []);
  // still flames for anyone who asked for less movement
  const still = prefersReducedMotion();
  useEffect(() => {
    if (still) draw.current?.(0);
  }, [still, at]);
  useEffect(() => {
    if (still || !inView) return undefined;
    let raf = 0;
    let last = 0;
    const go = (t) => {
      raf = requestAnimationFrame(go);
      if (t - last < 30) return; // thirty a second is plenty for fire
      last = t;
      draw.current?.(t);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [still, inView]);
  return <canvas ref={cv} className="rk-flames" aria-hidden="true" />;
}
