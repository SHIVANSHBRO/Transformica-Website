// Exercises as moving figures: each one glides between two poses, drawn from
// the same handful of joints. They pause off screen and stand still for anyone
// who asked for less motion.
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { useInView } from "../lib/useNearViewport.js";

// joints: head, neck, hip, knee, foot, elbow, hand (and a second leg if it differs)
const STAND = { head: [96, 26], neck: [96, 43], hip: [96, 82], knee: [98, 106], foot: [95, 130], elbow: [104, 62], hand: [108, 82] };
const MOVES = {
  bridge: {
    a: { head: [28, 119], neck: [42, 121], hip: [96, 122], knee: [132, 90], foot: [141, 129], elbow: [66, 127], hand: [90, 128] },
    b: { head: [28, 119], neck: [42, 121], hip: [94, 92], knee: [134, 86], foot: [141, 129], elbow: [66, 127], hand: [90, 128] },
  },
  heelslide: {
    a: { head: [24, 119], neck: [38, 122], hip: [92, 124], knee: [124, 92], foot: [134, 129], elbow: [58, 110], hand: [82, 112] },
    b: { head: [24, 119], neck: [38, 122], hip: [92, 124], knee: [134, 116], foot: [178, 128], elbow: [58, 110], hand: [82, 112] },
  },
  sitstand: {
    prop: "chair",
    a: { ...STAND, elbow: [114, 58], hand: [130, 62] },
    b: { head: [98, 50], neck: [92, 66], hip: [70, 101], knee: [108, 101], foot: [98, 130], elbow: [112, 78], hand: [130, 76] },
  },
  squat: {
    prop: "bell",
    a: { ...STAND, elbow: [113, 66], hand: [108, 54] },
    b: { head: [103, 50], neck: [98, 66], hip: [72, 104], knee: [112, 100], foot: [97, 130], elbow: [115, 88], hand: [112, 76] },
  },
  row: {
    prop: "bell",
    a: { head: [138, 58], neck: [124, 66], hip: [78, 80], knee: [96, 106], foot: [88, 130], elbow: [124, 90], hand: [122, 112] },
    b: { head: [138, 58], neck: [124, 66], hip: [78, 80], knee: [96, 106], foot: [88, 130], elbow: [92, 58], hand: [102, 84] },
  },
  press: {
    prop: "bell",
    a: { ...STAND, elbow: [112, 66], hand: [111, 44] },
    b: { ...STAND, elbow: [106, 26], hand: [101, 8] },
  },
  hinge: {
    prop: "bell",
    a: { ...STAND, elbow: [103, 64], hand: [105, 86] },
    b: { head: [140, 62], neck: [126, 70], hip: [76, 82], knee: [94, 107], foot: [90, 130], elbow: [122, 90], hand: [116, 110] },
  },
  incline: {
    prop: "desk",
    a: { head: [118, 42], neck: [108, 55], hip: [72, 94], knee: [54, 112], foot: [34, 129], elbow: [128, 66], hand: [146, 80] },
    b: { head: [134, 58], neck: [122, 68], hip: [80, 99], knee: [58, 114], foot: [34, 129], elbow: [118, 88], hand: [146, 80] },
  },
  march: {
    a: { ...STAND, elbow: [84, 62], hand: [96, 76], knee2: [120, 88], foot2: [112, 112] },
    b: { ...STAND, elbow: [112, 62], hand: [116, 50], knee2: [97, 106], foot2: [101, 130] },
  },
  wall: {
    prop: "wall",
    a: { head: [84, 32], neck: [80, 48], hip: [78, 86], knee: [80, 108], foot: [84, 130], elbow: [104, 60], hand: [104, 40] },
    b: { head: [84, 32], neck: [80, 48], hip: [78, 86], knee: [80, 108], foot: [84, 130], elbow: [98, 32], hand: [92, 10] },
  },
};

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const line = (...pts) => `M${pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}`;

export function MoveFigure({ move }) {
  const box = useRef(null);
  const inView = useInView(box);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!inView || prefersReducedMotion()) return undefined;
    let raf = 0;
    const start = performance.now();
    const tick = (now) => {
      // down for a beat, up for a beat, with a short hold at each end
      const s = Math.sin(((now - start) / 1000) * 1.75 - Math.PI / 2);
      setT(0.5 + 0.5 * Math.tanh(s * 2.4) * 1.016);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView]);
  const m = MOVES[move];
  const j = Object.fromEntries(Object.keys(m.a).map((k) => [k, mix(m.a[k], m.b[k] ?? m.a[k], t)]));
  return (
    <svg ref={box} className="gp-fig" viewBox="0 0 200 150" aria-hidden="true">
      <path d="M12 134H188" className="gp-fig__floor" />
      {m.prop === "chair" && <path d="M48 134V110H84V134M48 110V74" className="gp-fig__prop" />}
      {m.prop === "desk" && <path d="M138 84H186M180 84V134M146 84V134" className="gp-fig__prop" />}
      {m.prop === "wall" && <path d="M70 6V134" className="gp-fig__prop" />}
      {/* where the move ends, faintly */}
      <g className="gp-fig__ghost">
        <path d={line(m.b.neck, m.b.hip, m.b.knee, m.b.foot)} />
        <path d={line(m.b.neck, m.b.elbow, m.b.hand)} />
      </g>
      {j.knee2 && <path className="gp-fig__limb gp-fig__limb--far" d={line(j.hip, j.knee2, j.foot2)} />}
      <path className="gp-fig__limb" d={line(j.hip, j.knee, j.foot)} />
      <path className="gp-fig__body" d={line(j.neck, j.hip)} />
      <circle className="gp-fig__head" cx={j.head[0]} cy={j.head[1]} r="10.5" />
      <path className="gp-fig__arm" d={line(j.neck, j.elbow, j.hand)} />
      {m.prop === "bell" && (
        <g transform={`translate(${j.hand[0].toFixed(1)} ${j.hand[1].toFixed(1)})`} className="gp-fig__bell">
          <circle r="7.5" />
          <circle r="2.6" />
        </g>
      )}
    </svg>
  );
}

export function MoveCards({ items }) {
  return (
    <ul className="gp-moves">
      {items.map((m) => (
        <li key={m.name}>
          <MoveFigure move={m.move} />
          <h3>{m.name}</h3>
          <p className="gp-moves__dose tx-num">{m.dose}</p>
          <p>{m.why}</p>
        </li>
      ))}
    </ul>
  );
}
