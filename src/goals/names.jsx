import { useCallback, useEffect, useRef } from "react";
import { tapHaptic } from "../lib/haptics.js";

/** Names round a scene, each with a line to its part: `place` goes to the scene and moves the lines. `sides`: two lists of [id, name]. With `onPick` the names are keys. */
export function useNames(sides, picked, onPick) {
  const box = useRef(null);
  const parts = useRef({});
  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const o = el.getBoundingClientRect();
    for (const key of el.querySelectorAll("[data-name]")) {
      const r = key.getBoundingClientRect();
      const [side, tall] = [key.dataset.side, getComputedStyle(el).getPropertyValue("--tall").trim() === "1"];
      const at = tall ? [r.left + r.width / 2, side === "a" ? r.bottom : r.top] : [side === "a" ? r.right : r.left, r.top + r.height / 2];
      const line = el.querySelector(`[data-line="${key.dataset.name}"]`);
      parts.current[key.dataset.name] = { x: at[0] - o.left, y: at[1] - o.top, line, dot: line?.nextElementSibling };
    }
  }, []);
  useEffect(() => {
    measure();
    const eye = new ResizeObserver(measure);
    eye.observe(box.current);
    document.fonts?.ready.then(measure);
    return () => eye.disconnect();
  }, [measure]);
  const place = useCallback((id, x, y) => {
    const p = parts.current[id];
    if (!p?.line) return;
    p.line.setAttribute("d", `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`);
    p.dot.setAttribute("cx", x.toFixed(1));
    p.dot.setAttribute("cy", y.toFixed(1));
  }, []);
  useEffect(measure, [sides, measure]);
  const names = (
    <div className="gp-names" ref={box} aria-hidden={onPick ? undefined : true}>
      <svg aria-hidden="true">
        {sides.flat().map(([id]) => (
          <g key={id} data-on={id === picked}>
            <path data-line={id} />
            <circle r="5" cx="-20" cy="-20" />
          </g>
        ))}
      </svg>
      {sides.map((list, i) => (
        <ul key={i} data-side={"ab"[i]}>
          {list.map(([id, name]) => (
            <li key={id}>
              {onPick ? (
                <button
                  type="button"
                  data-name={id}
                  data-side={"ab"[i]}
                  aria-pressed={id === picked}
                  onClick={() => {
                    tapHaptic(8);
                    onPick(id);
                  }}
                >
                  {name}
                </button>
              ) : (
                <span data-name={id} data-side={"ab"[i]}>
                  {name}
                </span>
              )}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
  return [names, place];
}
