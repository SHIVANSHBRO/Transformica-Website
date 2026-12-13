import { Suspense, lazy, useRef, useState } from "react";
import { canRun3D } from "../lib/capabilities.js";
import { useInView, useNearViewport } from "../lib/useNearViewport.js";

const AppScene = lazy(() => import("../three/AppScene.jsx"));

/**
 * A box that shows one of AppScene's 3D objects. It loads when it comes near
 * the screen, pauses when off it, and fades in once the first frames are
 * drawn. On devices that get no 3D it stays empty.
 *   active: "today" | "food" | "body" | "move" | "habits"
 */
export function Stage3D({ active, state, offset = [0, 0, 0], scale = 1, className = "" }) {
  const box = useRef(null);
  const near = useNearViewport(box, "500px");
  const inView = useInView(box, "150px");
  const [ok] = useState(() => canRun3D());
  const [ready, setReady] = useState(false);
  // no 3D on this device: take no space at all
  if (!ok) return null;
  return (
    <div ref={box} className={`ap-3d ${className}`} data-ready={ready} data-interactive={!!state?.onRing || undefined} aria-hidden="true">
      {near && (
        <Suspense fallback={null}>
          <AppScene active={active} state={state} offset={offset} scale={scale} running={inView} onReady={() => setReady(true)} />
        </Suspense>
      )}
    </div>
  );
}
