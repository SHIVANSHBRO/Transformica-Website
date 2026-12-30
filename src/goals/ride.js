// The weights the roller coaster on /glp-1 rides: kilos below the start, by
// week, for a six-month course and the year after it.
// To the gate they were measured (source "halfway"): 13.1 kg lost before
// treatment, then 2.2 kg more by week 26 with the medicine alone and 5.2 kg
// with exercise too, read off the paper's weight chart. That trial went on to
// a year, so past the gate is our estimate: what came back in the year after it
// did stop (source "trained"), 9.6 and 7.1 kg.
export const RIDE = {
  med: { label: "Medicine alone", at: [[-8, 0], [0, 13.1], [26, 15.3], [78, 5.7]] },
  both: { label: "Medicine and exercise", at: [[-8, 0], [0, 13.1], [26, 18.3], [78, 11.2]] },
};
export const FROM = -8;
export const TO = 78;
export const STOP = 26;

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
