// The weights the roller coaster on /glp-1 rides: kilos below the start, by
// week, in the year-long trial and the year after it (source "after"). Worked
// out from its averages: 13.1 kg lost before treatment; then, from there to a
// year after stopping, 8.7 kg back with the medicine alone and 3.5 kg with
// exercise too, of which 9.6 and 7.1 kg came back in the last year.
export const RIDE = {
  med: { label: "Medicine alone", at: [[-8, 0], [0, 13.1], [52, 14.0], [104, 4.4]] },
  both: { label: "Medicine and exercise", at: [[-8, 0], [0, 13.1], [52, 16.7], [104, 9.6]] },
};
export const FROM = -8;
export const TO = 104;
export const STOP = 52;

/** A smooth line through the points that never overshoots them. */
function through(points) {
  const n = points.length;
  const step = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0]));
  const slope = points.map((_, i) => (i === 0 || i === n - 1 ? 0 : step[i - 1] * step[i] <= 0 ? 0 : (2 * step[i - 1] * step[i]) / (step[i - 1] + step[i])));
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > points[i + 1][0]) i++;
    const [[x0, y0], [x1, y1]] = [points[i], points[i + 1]];
    const h = x1 - x0;
    const t = Math.min(1, Math.max(0, (x - x0) / h));
    return y0 * (1 + 2 * t) * (1 - t) ** 2 + slope[i] * h * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + slope[i + 1] * h * t * t * (t - 1);
  };
}
const lines = Object.fromEntries(Object.entries(RIDE).map(([id, r]) => [id, through(r.at)]));
/** Kilos below the starting weight. */
export const lostAt = (id, week) => lines[id](week);
