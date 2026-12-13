// Still images of the hero scene in its settled pose, shown while the 3D loads
// and instead of it on devices that get no 3D (reduced motion, data saver,
// slow connection, weak GPU). Rendered from the live scene with "?capture";
// re-render them whenever the scene changes.
import wide from "../assets/hero/hero-wide.webp";
import compact from "../assets/hero/hero-compact.webp";

export const heroPoster = { wide, compact, width: 984, height: 1228 };
