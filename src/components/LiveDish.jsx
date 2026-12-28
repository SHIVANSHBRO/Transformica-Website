// A dish big enough to look at: its still picture at once, then the real 3D one
// to spin by hand, once the visitor has settled on it.
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Rotate3d } from "lucide-react";
import { SceneGuard } from "../goals/parts.jsx";
import { mayRun3D } from "../lib/capabilities.js";
import { useMyTurn } from "../lib/oneAtATime.js";
import { useInView, useWhileNear } from "../lib/useNearViewport.js";
import { DishPicture } from "./RecipeCard.jsx";

const DishScene = lazy(() => import("../three/recipes/DishScene.jsx"));

export function LiveDish({ r }) {
  const box = useRef(null);
  const near = useWhileNear(box, "400px", "1400px");
  const inView = useInView(box, "60px");
  const [ok, setOk] = useState(() => mayRun3D());
  const [idle, setIdle] = useState(false);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState("");
  const [want, setWant] = useState(null); // the dish the 3D is asked for: only one that stays a moment
  const on = useMyTurn(box, ok && idle && near && !!want, ready);
  const fail = useCallback(() => setOk(false), []);
  const start = useCallback(() => setReady(true), []);
  if (!on && (ready || shown)) {
    setReady(false);
    setShown("");
  }
  useEffect(() => {
    if (!("requestIdleCallback" in window)) {
      const t = window.setTimeout(() => setIdle(true), 500);
      return () => window.clearTimeout(t);
    }
    const id = window.requestIdleCallback(() => setIdle(true), { timeout: 1200 });
    return () => window.cancelIdleCallback(id);
  }, []);
  const name = r.photo ? "" : r.art;
  useEffect(() => {
    if (!name) return undefined;
    const t = window.setTimeout(() => setWant({ name, made: r.made }), 420);
    return () => window.clearTimeout(t);
  }, [name, r.made]);
  const state = useMemo(() => want && { ...want, onShown: setShown }, [want]);
  const live = ready && !!name && shown === name;
  return (
    <div className="rk-live" ref={box} data-live={live} role="img" aria-label={`${r.title}, ${r.photo ? "photo" : "3D picture"}`}>
      <div className="rk-live__still" key={r.slug}>
        <DishPicture r={r} big eager />
      </div>
      {on && !r.photo && (
        <div className="rk-live__scene">
          <SceneGuard onFail={fail}>
            <Suspense fallback={null}>
              <DishScene state={state} running={inView} onReady={start} onFallback={fail} />
            </Suspense>
          </SceneGuard>
        </div>
      )}
      <span className="rk-live__hint" aria-hidden="true">
        <Rotate3d size={17} />
        Drag to spin
      </span>
    </div>
  );
}
