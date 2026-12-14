import { useId, useMemo } from "react";
import { aashaAspect, aashaSvg } from "../art/aashaArt.js";

/**
 * Aasha, Transformica's AI coach. The drawing lives in art/aashaArt.js and is
 * shared with the 3D hero, so she looks the same everywhere.
 *
 * Small sizes (chat heads) show her head and shoulders; larger ones show her
 * from the chest up, waving or with her arms down.
 *
 * mode: "wave" (waves now and then) | "talk" (mouth moves, for chat) | "idle"
 * Motion is CSS only (styles/tx.css) and switches off for "reduce motion".
 */
const PORTRAIT_BELOW = 80;

export function AashaCharacter({ size = 240, mode = "wave", className = "", label = "Aasha, Transformica's AI coach" }) {
  const id = `a${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const framing = size < PORTRAIT_BELOW ? "portrait" : "bust";
  const arm = mode === "wave" ? "wave" : "down";
  const art = useMemo(() => aashaSvg({ id, framing, arm }), [id, framing, arm]);
  return (
    <svg
      className={`tx-aasha tx-aasha--${mode} tx-aasha--${framing} ${className}`}
      width={size}
      height={Math.round(size * aashaAspect(framing))}
      viewBox={art.viewBox}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: art.markup }}
    />
  );
}
