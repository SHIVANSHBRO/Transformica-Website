// A picture of each exercise at its hardest point, for phones that can't run
// 3D or were asked to save data. Rendered from the live scene with "?capture".
const FILES = import.meta.glob("../assets/goals/moves/*.webp", { eager: true, query: "?url", import: "default" });

/** The same exercises, each with its picture ("glp-1-man-gymrow.webp"). One without a file shows the stage's own poster. */
export const withStills = (set, moves) => moves.map((m) => ({ ...m, still: FILES[`../assets/goals/moves/${set}-${m.move}.webp`] }));
