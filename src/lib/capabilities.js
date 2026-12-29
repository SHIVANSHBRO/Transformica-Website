// Decides whether a device gets the real-time 3D scenes or the still images.
// Still images win whenever the visitor asked for less motion, is saving data,
// is on a very slow connection, or the device is clearly too weak for WebGL.

export function prefersReducedMotion() {
  return !DRAWING && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** True while the build draws a page into its file, before any visitor. */
export const DRAWING = typeof window === "undefined";

let cached = null;

export function canRun3D() {
  if (DRAWING) return true; // lay pages out as most visitors will see them
  if (cached !== null) return cached;
  cached = mayRun3D() && (forced() || hasWebGL());
  return cached;
}

const forced = () => new URLSearchParams(window.location.search).has("force3d");

/**
 * The same, without trying WebGL. Trying it holds up the first paint by about a
 * tenth of a second, so this is for scenes that fall back to a still by themselves.
 */
export function mayRun3D() {
  if (DRAWING) return true;
  if (new URLSearchParams(window.location.search).has("no3d")) return false;
  if (forced()) return true;
  if (prefersReducedMotion()) return false;

  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ""))) return false;
  if (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 2) return false;
  if (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2) return false;
  return true;
}

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return false;
  }
  return true;
}
