// AI form scan, for the App page's demo: how a body moves through each lift,
// which mistakes the app flags, and the review it writes afterwards.
//
// Everything named here is what the app really does (D:\TRansformica App,
// app/src/lib/pose/exercises.ts, formEngine.ts and the form-coach function):
//   - the six lifts, and the exact words of the live cues;
//   - a short rep still counts, and is flagged ("Go deeper");
//   - a style cue shows while the fault is happening; a safety cue has a ⚠;
//   - a rep is counted once you're 60% of the way back from your lowest point;
//   - one review per workout: a score out of 100, fixes, and one win.
// The app does not track the bar, score single reps or judge a rounded back,
// so the demo must not show any of those.

const DEG = Math.PI / 180;
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
const smoothstep = (a, b, v) => smooth(clamp((v - a) / (b - a)));

/* ─── vectors: [x forward, y up, z towards the camera] ── */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => mul(a, 1 / (len(a) || 1));

/** Angle at `o` between `a` and `b`, in degrees. */
export function angleAt(a, o, b) {
  return Math.acos(clamp(dot(unit(sub(a, o)), unit(sub(b, o))), -1, 1)) / DEG;
}

/** Bends a two-part limb from `a` towards `c`; the middle joint goes to `pole`. */
export function bend(a, c, l1, l2, pole) {
  const ac = sub(c, a);
  const d = clamp(len(ac), Math.abs(l1 - l2) + 0.001, l1 + l2 - 0.0015);
  const dir = unit(ac);
  const along = (l1 * l1 + d * d - l2 * l2) / (2 * d);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const side = unit(sub(pole, mul(dir, dot(pole, dir))));
  return { mid: add(add(a, mul(dir, along)), mul(side, out)), end: add(a, mul(dir, d)) };
}

/* ─── the body, in metres (about 1.7 m tall) ──────────────────────────── */
// Measured from the two people in assets/lifter, in metres.
const BUILDS = {
  man: { shank: 0.442, thigh: 0.427, torso: 0.499, upper: 0.257, fore: 0.262, ankle: 0.09, hipZ: 0.11, shoulderZ: 0.19 },
  woman: { shank: 0.401, thigh: 0.392, torso: 0.504, upper: 0.246, fore: 0.24, ankle: 0.084, hipZ: 0.1, shoulderZ: 0.164 },
};
export const BODY = { ...BUILDS.man };
export const SIDES = [1, -1]; // 1 = near the camera
/** The joints that follow are worked out for this person's build. */
export const beLike = (who) => Object.assign(BODY, BUILDS[who]);

export const up = (lean) => [Math.sin(lean * DEG), Math.cos(lean * DEG), 0];

/** Puts a head, shoulders and hips on a torso that leans `lean`° forward. */
export function trunk(hip, lean, neck = lean * 0.45) {
  const u = up(lean);
  const chest = add(hip, mul(u, BODY.torso));
  const head = add(add(chest, mul(u, 0.09)), mul(up(neck), 0.145));
  return {
    hip,
    chest,
    head,
    lean,
    neck,
    hips: SIDES.map((s) => add(hip, [0, 0, s * BODY.hipZ])),
    shoulders: SIDES.map((s) => add(add(chest, mul(u, -0.03)), [0, 0, s * BODY.shoulderZ])),
  };
}

/** Both arms, reaching for `hands` with the elbows pointing to `pole`. */
export function arms(t, hands, pole) {
  const both = SIDES.map((s, i) => bend(t.shoulders[i], hands(s), BODY.upper, BODY.fore, pole(s)));
  return { elbows: both.map((b) => b.mid), wrists: both.map((b) => b.end) };
}

export function standingLegs(shin, thigh, stance = 0.13) {
  const ankles = SIDES.map((s) => [0, BODY.ankle, s * stance]);
  const knee = [Math.sin(shin * DEG) * BODY.shank, BODY.ankle + Math.cos(shin * DEG) * BODY.shank];
  const hip = [knee[0] - Math.sin(thigh * DEG) * BODY.thigh, knee[1] + Math.cos(thigh * DEG) * BODY.thigh, 0];
  return { ankles, knees: SIDES.map((s) => [knee[0], knee[1], s * (stance + 0.012)]), hip, feet: [0, 0] };
}

/* ─── the six lifts ───────────────────────────────────────────────────── */
// solve(d, f): d is 0 at the start of a rep and 1 at full range; f is how much
// of the style mistake is showing (0–1).
export const LIFTS = [
  {
    id: "squat",
    name: "Squat",
    many: "squats",
    joint: "Knee",
    dir: -1,
    goal: "Full depth",
    frame: { w: 1.25, h: 1.86, y: 0.86 },
    mat: 1.15, // length of the mat, in metres
    short: { button: "Stop short", cue: "Go deeper", fix: "Take every squat as deep as your first one" },
    style: { button: "Drop the chest", cue: "Chest up", said: "your chest dropped", fix: "Keep your chest up as you drive out of the bottom" },
    dumbbells: "goblet",
    solve(d, f) {
      const legs = standingLegs(4 + 21 * d, 4 + 72 * d, 0.16);
      const t = trunk(legs.hip, 3 + 27 * d + 21 * f, 4 + 6 * d + 12 * f);
      const hold = add(t.chest, add(mul(up(t.lean), -0.09), mul(up(t.lean + 90), 0.215)));
      return {
        ...legs,
        ...t,
        ...arms(t, (s) => add(hold, [-0.03, -0.05, s * 0.075]), (s) => [0.35, -1, s * 0.5]),
        hold,
      };
    },
    angle: (p) => angleAt(p.hips[0], p.knees[0], p.ankles[0]),
    at: (p) => [p.hips[0], p.knees[0], p.ankles[0]],
  },
  {
    id: "pushup",
    name: "Push-up",
    many: "push-ups",
    joint: "Elbow",
    dir: -1,
    goal: "Full depth",
    frame: { w: 2.0, h: 1.15, y: 0.36 },
    mat: 2, // length of the mat, in metres
    short: { button: "Half rep", cue: "Lower all the way", fix: "Lower until your elbows reach a right angle, every rep" },
    style: { button: "Let the hips sag", cue: "Hips level", safety: true, said: "your hips sagged", fix: "Squeeze your glutes so your body stays in one line" },
    solve(d, f) {
      const ankle = [-0.86, 0.15, 0];
      const reach = (BODY.shank + BODY.thigh + BODY.torso) * (1 - 0.016 * f);
      const y = mix(0.085 + (BODY.upper + BODY.fore) * 0.985, 0.31, d);
      const chest = [ankle[0] + Math.sqrt(reach * reach - (y - ankle[1]) ** 2), y, 0];
      const { mid: hip } = bend(ankle, chest, BODY.shank + BODY.thigh, BODY.torso, [0, -1, 0]);
      const spine = sub(chest, hip);
      const lean = Math.atan2(spine[0], spine[1]) / DEG;
      const t = trunk(hip, lean, lean - 12);
      const knee = add(ankle, mul(sub(hip, ankle), BODY.shank / (BODY.shank + BODY.thigh)));
      return {
        ...t,
        ankles: SIDES.map((s) => [ankle[0], ankle[1], s * 0.09]),
        knees: SIDES.map((s) => [knee[0], knee[1], s * 0.095]),
        feet: [-77, -77],
        ...arms(t, (s) => [ankle[0] + (BODY.shank + BODY.thigh + BODY.torso) * 0.955, 0.055, s * 0.27], (s) => [-1, 0.25, s * 0.75]),
        flatHands: true,
      };
    },
    angle: (p) => angleAt(p.shoulders[0], p.elbows[0], p.wrists[0]),
    at: (p) => [p.shoulders[0], p.elbows[0], p.wrists[0]],
  },
  {
    id: "hinge",
    name: "Hinge",
    many: "hinges",
    joint: "Hip",
    tag: "left",
    dir: -1,
    goal: "Full hinge",
    frame: { w: 1.4, h: 1.86, y: 0.86 },
    mat: 1.15, // length of the mat, in metres
    short: { button: "Stop halfway", cue: "Finish the hinge", fix: "Push your hips back until the weights pass your knees" },
    dumbbells: "pair",
    solve(d) {
      const legs = standingLegs(3 + 6 * d, 3 + 35 * d);
      const t = trunk(legs.hip, 3 + 60 * d, 3 + 40 * d);
      const x = mix(0.15, 0.17, d);
      const s0 = t.shoulders[0];
      const drop = Math.sqrt(Math.max(0.05, ((BODY.upper + BODY.fore) * 0.987) ** 2 - (s0[0] - x) ** 2));
      return { ...legs, ...t, ...arms(t, (s) => [x, s0[1] - drop, s * 0.17], (s) => [-1, 0, s * 0.4]) };
    },
    angle: (p) => angleAt(p.shoulders[0], p.hips[0], p.knees[0]),
    at: (p) => [p.shoulders[0], p.hips[0], p.knees[0]],
  },
  {
    id: "curl",
    name: "Curl",
    many: "curls",
    joint: "Elbow",
    tag: "left", // the readout sits on the empty side of the joint
    dir: 1,
    goal: "Full curl",
    frame: { w: 1.1, h: 1.86, y: 0.86 },
    mat: 1.05, // length of the mat, in metres
    short: { button: "Half rep", cue: "Use the full range", fix: "Curl all the way up and lower all the way down" },
    style: { button: "Swing the weight", cue: "Don't swing", said: "you leaned back to swing the weight", fix: "Go a little lighter and keep your body still" },
    dumbbells: "pair",
    solve(d, f) {
      const legs = standingLegs(4 + 7 * f, 5 + 3 * f);
      const t = trunk(legs.hip, 2 - 25 * f, 2 - 8 * f);
      const flex = (14 + 122 * d) * DEG;
      const base = t.lean * 0.5 * DEG;
      const hand = (s, i) => {
        const e = add(t.shoulders[i], [Math.sin(0.03 - base) * BODY.upper, -Math.cos(0.03 - base) * BODY.upper, s * 0.03]);
        return { e, w: add(e, [Math.sin(flex) * BODY.fore, -Math.cos(flex) * BODY.fore, s * 0.01]) };
      };
      const both = SIDES.map(hand);
      return { ...legs, ...t, elbows: both.map((b) => b.e), wrists: both.map((b) => b.w) };
    },
    angle: (p) => angleAt(p.shoulders[0], p.elbows[0], p.wrists[0]),
    at: (p) => [p.shoulders[0], p.elbows[0], p.wrists[0]],
  },
  {
    id: "press",
    name: "Press",
    many: "presses",
    joint: "Elbow",
    tag: "left", // the readout sits on the empty side of the joint
    dir: 1,
    goal: "Lockout",
    frame: { w: 1.25, h: 2.18, y: 1.02 },
    mat: 1.05, // length of the mat, in metres
    short: { button: "Skip the lockout", cue: "Lock out fully", fix: "Finish each press with straight arms overhead" },
    style: { button: "Lean back", cue: "Ribs down", said: "you leaned back to press", fix: "Brace your stomach and keep your ribs down" },
    dumbbells: "pair",
    solve(d, f) {
      const legs = standingLegs(4 + 5 * f, 5 + 2 * f);
      const t = trunk(legs.hip, 2 - 21 * f, 2 - 4 * f);
      const s0 = t.shoulders[0];
      const lift = smooth(clamp(d));
      return {
        ...legs,
        ...t,
        ...arms(
          t,
          (s) => [s0[0] + mix(0.09, 0.02, lift), s0[1] + mix(0.06, (BODY.upper + BODY.fore) * 0.994, d), s * mix(0.27, 0.2, d)],
          (s) => [0.5, -0.8, s * 1],
        ),
      };
    },
    angle: (p) => angleAt(p.shoulders[0], p.elbows[0], p.wrists[0]),
    at: (p) => [p.shoulders[0], p.elbows[0], p.wrists[0]],
  },
  {
    id: "lunge",
    name: "Lunge",
    many: "lunges",
    joint: "Knee",
    dir: -1,
    goal: "Full depth",
    frame: { w: 1.45, h: 1.8, y: 0.82 },
    mat: 1.5, // length of the mat, in metres
    short: { button: "Stop short", cue: "Go deeper", fix: "Lower until your back knee is just off the floor" },
    style: { button: "Lean forward", cue: "Torso upright", said: "you tipped forward", fix: "Stay tall and drop straight down" },
    dumbbells: "pair",
    solve(d, f) {
      const leg = BODY.thigh + BODY.shank;
      const hip = [mix(-0.02, 0.0, d), mix(leg, leg * 0.6, d), 0];
      const t = trunk(hip, 2 + 4 * d + 30 * f, 3 + 14 * f);
      const ankles = [[leg * 0.43, BODY.ankle, 0.1], [-leg * 0.5, mix(0.15, 0.17, d), -0.1]];
      const knees = ankles.map((a, i) => bend(t.hips[i], a, BODY.thigh, BODY.shank, i ? [0.6, -0.8, 0] : [1, 0.15, 0]).mid);
      return {
        ...t,
        ankles,
        knees,
        feet: [0, -48],
        ...arms(t, (s) => [t.chest[0] + 0.03, t.chest[1] - 0.03 - (BODY.upper + BODY.fore) * 0.982, s * (BODY.shoulderZ + 0.065)], (s) => [-1, 0, s * 0.3]),
        alongX: true,
      };
    },
    angle: (p) => angleAt(p.hips[0], p.knees[0], p.ankles[0]),
    at: (p) => [p.hips[0], p.knees[0], p.ankles[0]],
  },
];

export const liftById = (id) => LIFTS.find((l) => l.id === id) ?? LIFTS[0];

/** The 17 points the app's model tracks: five on the face, twelve on the body. */
export function trackedPoints(p) {
  const f = up(p.neck + 90);
  const u = up(p.neck);
  const face = (fwd, high, z) => add(add(p.head, add(mul(f, fwd), mul(u, high))), [0, 0, z]);
  return [
    face(0.105, 0.0, 0),
    face(0.092, 0.03, 0.034),
    face(0.092, 0.03, -0.034),
    face(0.0, 0.012, 0.078),
    face(0.0, 0.012, -0.078),
    ...p.shoulders,
    ...p.elbows,
    ...p.wrists,
    ...p.hips,
    ...p.knees,
    ...p.ankles,
  ];
}
// pairs of tracked points joined by a line (near side first)
export const BONES = [
  [5, 6], [11, 12],
  [5, 7], [7, 9], [6, 8], [8, 10],
  [5, 11], [6, 12],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [0, 1], [0, 2], [1, 3], [2, 4],
];
/** Points and lines on the far side of the body are drawn fainter. */
export const FAR = new Set([2, 4, 6, 8, 10, 12, 14, 16]);

/* ─── a set ───────────────────────────────────────────────────────────── */
export const REPS = 6;
const T = { go: 1.35, hold: 0.2, back: 1.15, rest: 0.45 }; // about 3 s a rep, as the app asks
export const REP_T = T.go + T.hold + T.back + T.rest;
const SCAN_T = 2.1;
const REVIEW_T = 11;
const SHORT_D = 0.6;
const COUNT_AT = T.go + T.hold + T.back * 0.6;
// what goes wrong if nobody touches anything: one short rep, one style fault
const SCRIPT = [null, null, "short", null, "style", null];

/** How far into the range a rep is, `t` seconds after it starts. */
export function depthAt(t, fault, i = 0) {
  const peak = fault === "short" ? SHORT_D : 1 - 0.012 * (i % 3);
  if (t < T.go) return peak * smooth(t / T.go);
  if (t < T.go + T.hold) return peak;
  if (t < T.go + T.hold + T.back) return peak * (1 - smooth((t - T.go - T.hold) / T.back));
  return 0;
}

/** Plays sets: scan → six reps → review. `step` moves it on by dt seconds. */
export class FormSet {
  constructor(id, who = "man") {
    this.who = who;
    this.start(id);
  }

  /** Where every joint is right now, for this person's build. */
  pose() {
    beLike(this.who);
    return this.lift.solve(this.d, this.f);
  }

  start(id) {
    this.lift = liftById(id);
    this.mode = "scan";
    this.t = 0;
    this.rep = 0;
    this.d = 0;
    this.f = 0;
    this.plan = SCRIPT.map((x) => (x === "style" && !this.lift.style ? null : x));
    this.count = 0;
    this.touched = false;
    this.cue = this.cueNow();
    this.cueKey = this.cue.key;
    this.version = (this.version ?? 0) + 1;
  }

  /** One frozen moment of rep 3, for visitors who prefer no motion. */
  still(kind = null) {
    this.mode = "set";
    this.rep = 2;
    this.plan = SCRIPT.map((_, i) => (i === 2 ? kind : null));
    this.touched = true;
    this.t = kind === "short" ? COUNT_AT : T.go + T.hold / 2;
    this.step(0);
    this.version++;
  }

  /** The visitor asks for a mistake: it happens on the next rep. */
  ask(kind) {
    if (this.mode === "review") this.start(this.lift.id);
    if (!this.touched) {
      // from now on the only mistakes are the ones they ask for
      const from = this.mode === "set" ? this.rep + 1 : 0;
      this.plan = this.plan.map((x, i) => (i >= from ? null : x));
      this.touched = true;
    }
    const early = this.mode === "set" && this.t < T.go * 0.35;
    let at = this.mode === "set" ? this.rep + (early ? 0 : 1) : 0;
    while (at < REPS && this.plan[at]) at++;
    if (at >= REPS) return -1;
    this.plan[at] = kind;
    this.version++;
    return at;
  }

  get fault() {
    return this.mode === "set" ? this.plan[this.rep] : null;
  }

  step(dt) {
    this.t += dt;
    if (this.mode === "scan") {
      if (this.t >= SCAN_T) this.to("set");
    } else if (this.mode === "set") {
      if (this.t >= REP_T) {
        this.t -= REP_T;
        this.rep++;
        if (this.rep >= REPS) {
          this.rep = REPS - 1;
          this.to("review");
        }
      }
    } else if (this.t >= REVIEW_T) {
      return "done";
    }
    this.d = this.mode === "set" ? depthAt(this.t, this.fault, this.rep) : 0;
    this.f = this.fault === "style" ? smoothstep(0.25, 0.75, this.d) : 0;
    const count = this.mode === "set" ? this.rep + (this.t >= COUNT_AT ? 1 : 0) : this.mode === "review" ? REPS : 0;
    if (count !== this.count) {
      this.count = count;
      this.version++;
    }
    const cue = this.cueNow();
    if (cue.key !== this.cueKey) {
      this.cueKey = cue.key;
      this.cue = cue;
      this.version++;
    }
    return null;
  }

  to(mode) {
    this.mode = mode;
    this.t = 0;
    this.version++;
  }

  cueNow() {
    if (this.mode === "scan") return { key: "scan", tone: "info", text: "Finding you in the frame" };
    if (this.mode === "review") return { key: "done", tone: "good", text: "Set complete" };
    if (this.f > 0.35) {
      const s = this.lift.style;
      return { key: `style${this.rep}`, tone: s.safety ? "safety" : "warn", text: s.cue };
    }
    // a short rep is flagged as it's counted, and the flag stays up for a moment
    const last = this.t >= COUNT_AT ? this.rep : this.t < 0.9 ? this.rep - 1 : -1;
    if (last >= 0 && this.plan[last] === "short") {
      return { key: `short${last}`, tone: "warn", text: `Rep ${last + 1} · ${this.lift.short.cue}` };
    }
    return { key: "good", tone: "good", text: "Looking good" };
  }

  /** 0 → 1 while the scan line passes over the body. */
  get scan() {
    return this.mode === "scan" ? clamp(this.t / SCAN_T) : -1;
  }
}

const list = (ns) => (ns.length > 1 ? `${ns.slice(0, -1).join(", ")} and ${ns[ns.length - 1]}` : String(ns[0]));

/** The review, written from what happened in the set (an example of the app's). */
export function reviewOf(set) {
  const { lift, plan } = set;
  const short = plan.flatMap((x, i) => (x === "short" ? [i + 1] : []));
  const style = plan.flatMap((x, i) => (x === "style" ? [i + 1] : []));
  const full = REPS - short.length;
  const reps = (ns) => `rep${ns.length > 1 ? "s" : ""} ${list(ns)}`;
  const found = [];
  if (short.length) found.push(`${reps(short)} came up short`);
  if (style.length) found.push(`${lift.style.said} on ${reps(style)}`);
  const sentence = found.join(", and ");
  return {
    score: Math.max(58, 97 - short.length * 6 - style.length * (lift.style?.safety ? 7 : 5)),
    summary: found.length
      ? `${full} of your ${REPS} ${lift.many} hit full range. ${sentence[0].toUpperCase()}${sentence.slice(1)}.`
      : `All ${REPS} ${lift.many} hit full range, with no form breaks.`,
    fixes: [
      ...(style.length && lift.style.safety ? [lift.style.fix] : []),
      ...(short.length ? [lift.short.fix] : []),
      ...(style.length && !lift.style.safety ? [lift.style.fix] : []),
    ],
    win: found.length ? "Your tempo stayed steady at about 3 seconds a rep." : "Clean from first rep to last. You're ready for a little more weight.",
  };
}
