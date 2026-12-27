// The PCOS loop, shared by its 3D model and the words beside it.
export const STATIONS = ["muscle", "insulin", "ovaries", "waist"];
// how much each choice calms each station
export const PUSH = {
  food: { insulin: 0.6, waist: 0.3 },
  strength: { muscle: 0.8, insulin: 0.2, waist: 0.2 },
  sleep: { muscle: 0.2, waist: 0.3, insulin: 0.1 },
  doctor: { insulin: 0.3, ovaries: 0.6 },
};

/** How calm one station is, 0 … 1, with these choices switched on. */
export const calmAt = (station, on) => Math.min(1, on.reduce((n, id) => n + (PUSH[id][station] ?? 0), 0));
