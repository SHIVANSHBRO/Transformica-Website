import { Suspense, lazy, useRef, useState } from "react";
import { canRun3D } from "../lib/capabilities.js";
import { useNearViewport } from "../lib/useNearViewport.js";

const OrbScene = lazy(() => import("../three/OrbScene.jsx"));

/**
 * Aasha's orb. A CSS version shows straight away (and is all that low-end
 * phones and reduced-motion visitors get); the real 3D orb fades in over it
 * once it's close to the screen.
 *
 * `size` is the orb's diameter; the element is bigger to leave room for the halo.
 */
export function AashaOrb({ size = 200, className = "" }) {
  const ref = useRef(null);
  const near = useNearViewport(ref);
  const [use3D] = useState(() => canRun3D());
  const [ready, setReady] = useState(false);

  return (
    <div ref={ref} className={`tx-orb ${className}`} style={{ "--orb": `${size}px` }} aria-hidden="true">
      <span className="tx-orb__css" data-hidden={ready} />
      {use3D && near && (
        <div className="tx-orb__canvas" data-ready={ready}>
          <Suspense fallback={null}>
            <OrbScene onReady={() => setReady(true)} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
