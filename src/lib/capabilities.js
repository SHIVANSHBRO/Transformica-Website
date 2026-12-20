// Decides whether a device gets the real-time 3D scenes or the still images.
// Still images win whenever the visitor asked for less motion, is saving data,
// is on a very slow connection, or the device is clearly too weak for WebGL.

export function prefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

let cached = null;

export function canRun3D() {
  if (cached !== null) return cached;
  cached = detect();
  return cached;
}

function detect() {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (params.has("no3d")) return false;
  if (params.has("force3d")) return true;
  if (prefersReducedMotion()) return false;

  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ""))) return false;
  if (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 2) return false;
  if (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2) return false;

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
