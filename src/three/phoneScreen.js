// Paints the phone's screen: the app's Home, the same one the App page draws
// in HTML (app/screens.jsx), on a 2D canvas used as a texture. Laid out on a
// 900-unit-wide grid and scaled to the canvas size. The three ring tracks are
// left empty on purpose: the 3D rings lift out of those spots. The numbers are
// an example and say nothing about a real member.
import markUrl from "../assets/brand/ti-mark-on-light.png";
import { PICS } from "../app/AppIcon.jsx";
import { aashaSvg } from "../art/aashaArt.js";

const COL = {
  bg: "#F4F6FB",
  card: "#FFFFFF",
  hair: "#E8EBF4",
  track: "#E9EDF7",
  ink: "#0E1330",
  slate: "#545C82",
  blue: "#2E5CF6",
  blueT: "#EFF3FE",
  greenT: "#E9FBF3",
  orangeT: "#FFF6E9",
  orangeD: "#96610E",
  teal: "#0B7196",
  tealT: "#E8F7FD",
  red: "#D0233C",
};
// what fills each quarter of the weekly score: logging, protein, training, water and sleep
const SCORE_ARCS = [["#B69CFF", 0.95], ["#3FD9A0", 0.3], ["#6E9BFF", 0.3], ["#6E9BFF", 0]];

const DISPLAY = '"Sora Variable", Sora, system-ui, sans-serif';
const BODY = '"Manrope Variable", Manrope, system-ui, sans-serif';

export const SCREEN_GRID_W = 900;

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function aashaFace() {
  const { viewBox, markup } = aashaSvg({ id: "heroface", framing: "portrait", arm: "down" });
  const [, , w, h] = viewBox.split(" ").map(Number);
  return loadImage(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="${Math.round((240 * h) / w)}" viewBox="${viewBox}">${markup}</svg>`)}`,
  );
}

function box(g, x, y, w, h, r, fill, stroke) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.lineWidth = 2.5;
    g.strokeStyle = stroke;
    g.stroke();
  }
}

function disc(g, x, y, r, fill) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}

/** A white card with the app's soft shadow under it. */
function card(g, x, y, w, h, r) {
  g.save();
  g.shadowColor = "rgba(16, 23, 51, .1)";
  g.shadowBlur = 40;
  g.shadowOffsetY = 16;
  box(g, x, y, w, h, r, COL.card);
  g.restore();
}

function text(g, str, x, y, { font, color, align = "left", spacing = 0 }) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  if ("letterSpacing" in g) g.letterSpacing = `${spacing}px`;
  g.fillText(str, x, y);
  if ("letterSpacing" in g) g.letterSpacing = "0px";
}

/** One of the app's line icons: `d` is drawn in a 24-unit box, centred on (x, y). */
function line(g, d, x, y, size, color, width = 2) {
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 24, size / 24);
  g.lineWidth = width;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = color;
  g.stroke(new Path2D(d));
  g.restore();
}
const LINE = {
  home: "M4 11.5 12 4.5l8 7V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z",
  book: "M12 6.5C10.3 5.3 7.9 4.7 4 4.7v13.6c3.9 0 6.3.6 8 1.8 1.7-1.2 4.1-1.8 8-1.8V4.7c-3.9 0-6.3.6-8 1.8Zm0 0v13.6",
  plus: "M12 5v14M5 12h14",
  chart: "M5 20v-7M12 20V4M19 20v-10",
  person: "M15.6 8a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 0 1 7.2 0ZM4.8 20c.9-3.6 3.7-5.4 7.2-5.4s6.3 1.8 7.2 5.4",
  mic: "M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3ZM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",
  chev: "M9 6l6 6-6 6",
};

/**
 * @param {number} width  canvas width in px
 * @param {number} height canvas height in px (keep the screen's aspect ratio)
 * @returns {{canvas: HTMLCanvasElement, layout: object}} layout positions are
 *          normalised (0–1) so the 3D scene can place things on the screen.
 */
export async function paintPhoneScreen(width, height) {
  const fonts = [`700 40px ${DISPLAY}`, `600 30px ${BODY}`, `700 30px ${BODY}`, `800 30px ${BODY}`];
  const [mark, face, streak, meal, water, steps, workout, diet] = await Promise.all([
    loadImage(markUrl),
    aashaFace(),
    ...["streak", "meal", "water", "steps", "workout", "diet"].map((name) => loadImage(PICS[name])),
    ...fonts.map((f) => document.fonts?.load(f).catch(() => null)),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  const s = width / SCREEN_GRID_W;
  const H = height / s; // grid height
  g.scale(s, s);
  const pic = (img, x, y, size) => img && g.drawImage(img, x - size / 2, y - size / 2, size, size);
  const person = (x, y, r) => {
    const fill = g.createLinearGradient(x - r, y - r, x + r, y + r);
    fill.addColorStop(0, "#2450E0");
    fill.addColorStop(1, "#0A7A56");
    disc(g, x, y, r, fill);
    line(g, LINE.person, x, y, r, "#FFFFFF", 2);
  };

  g.fillStyle = COL.bg;
  g.fillRect(0, 0, SCREEN_GRID_W, H);

  // status bar and the camera hole
  text(g, "4:12", 76, 72, { font: `700 34px ${BODY}`, color: COL.ink });
  disc(g, 450, 56, 17, "#05070F");
  for (let i = 0; i < 4; i++) box(g, 704 + i * 13, 70 - (i + 1) * 7, 8, (i + 1) * 7, 2, COL.ink);
  box(g, 768, 43, 56, 28, 8, null, COL.ink);
  box(g, 773, 48, 30, 18, 4, COL.ink);

  // logo, greeting, you
  const plate = { x: 40, y: 116, size: 106 };
  card(g, plate.x, plate.y, plate.size, plate.size, 32);
  let dot = { x: plate.x + 80, y: plate.y + 30 };
  if (mark) {
    const mw = 74;
    const mh = (mw * mark.height) / mark.width;
    const mx = plate.x + (plate.size - mw) / 2;
    const my = plate.y + (plate.size - mh) / 2;
    g.drawImage(mark, mx, my, mw, mh);
    dot = { x: mx + 0.923 * mw, y: my + 0.107 * mh };
  }
  text(g, "Good afternoon", 178, 156, { font: `600 32px ${BODY}`, color: COL.slate });
  text(g, "Today", 178, 206, { font: `700 48px ${DISPLAY}`, color: COL.ink, spacing: -0.8 });
  person(808, 169, 52);

  // today's three
  card(g, 36, 250, 828, 652, 68);
  text(g, "TODAY'S 3", 78, 322, { font: `800 29px ${BODY}`, color: COL.slate, spacing: 1.8 });
  box(g, 640, 280, 186, 62, 31, COL.orangeT);
  pic(streak, 676, 311, 40);
  text(g, "12 days", 704, 322, { font: `800 32px ${BODY}`, color: COL.orangeD });
  text(g, "1 of 3 done, 2 more", 78, 386, { font: `700 41px ${DISPLAY}`, color: COL.ink, spacing: -0.5 });
  text(g, "for today's prize", 78, 438, { font: `700 41px ${DISPLAY}`, color: COL.ink, spacing: -0.5 });

  const ringY = 580;
  const ringXs = [196, 450, 704];
  const ringR = 89;
  ringXs.forEach((x) => {
    g.beginPath();
    g.arc(x, ringY, ringR, 0, Math.PI * 2);
    g.lineWidth = 20;
    g.strokeStyle = COL.track;
    g.stroke();
  });
  pic(meal, 196, ringY, 90);
  pic(water, 450, ringY, 90);
  pic(steps, 704, ringY, 90);
  [["Meal", "2 logged"], ["Water", "2.1 / 3 L"], ["Move", "7,240 steps"]].forEach(([name, value], i) => {
    text(g, name, ringXs[i], 740, { font: `800 38px ${BODY}`, color: COL.ink, align: "center" });
    text(g, value, ringXs[i], 784, { font: `600 32px ${BODY}`, color: COL.slate, align: "center" });
  });
  box(g, 362, 806, 176, 66, 33, COL.tealT);
  text(g, "+ Glass", 450, 850, { font: `800 34px ${BODY}`, color: COL.teal, align: "center" });

  // what did you eat?
  box(g, 36, 932, 828, 162, 54, COL.blue);
  disc(g, 120, 1013, 57, "#C9DAFF");
  if (face) {
    g.save();
    g.beginPath();
    g.arc(120, 1013, 53, 0, Math.PI * 2);
    g.clip();
    const fh = (108 * face.height) / face.width;
    g.drawImage(face, 66, 1013 - fh / 2, 108, fh);
    g.restore();
  }
  text(g, "What did you eat?", 206, 1004, { font: `700 43px ${DISPLAY}`, color: "#FFFFFF", spacing: -0.5 });
  text(g, "Say it, and Aasha logs it", 206, 1052, { font: `600 33px ${BODY}`, color: "#FFFFFF" });
  disc(g, 780, 1013, 57, "#FFFFFF");
  line(g, LINE.mic, 780, 1013, 56, COL.blue, 2.1);

  // your coach, today's workout, the diet plan
  card(g, 36, 1124, 828, 474, 60);
  const rule = (y) => {
    g.fillStyle = COL.hair;
    g.fillRect(72, y, 756, 3);
  };
  const row = (y, name, under) => {
    text(g, name, 200, y - 8, { font: `800 38px ${BODY}`, color: COL.ink });
    text(g, under, 200, y + 36, { font: `600 32px ${BODY}`, color: COL.slate });
  };
  const tile = (img, y, tint) => {
    box(g, 72, y - 52, 104, 104, 32, tint);
    pic(img, 124, y, 78);
  };
  person(124, 1206, 52);
  row(1206, "Your coach", "Protein was great this week…");
  box(g, 706, 1170, 122, 54, 27, COL.red);
  text(g, "1 new", 767, 1208, { font: `800 30px ${BODY}`, color: "#FFFFFF", align: "center" });
  rule(1280);
  tile(workout, 1361, COL.blueT);
  row(1361, "Lower body, day 1", "6 exercises · Week 3");
  box(g, 672, 1314, 156, 94, 34, COL.blue);
  text(g, "Start", 750, 1373, { font: `800 35px ${BODY}`, color: "#FFFFFF", align: "center" });
  rule(1439);
  tile(diet, 1517, COL.greenT);
  row(1517, "Your diet plan", "1,800 kcal · 6 meals");
  line(g, LINE.chev, 806, 1517, 46, COL.slate, 2);

  // the weekly score
  card(g, 36, 1628, 828, 176, 60);
  SCORE_ARCS.forEach(([color, share], i) => {
    const from = -Math.PI / 2 + (i - 1) * (Math.PI / 2) + 0.24;
    [[1, COL.track], [share, color]].forEach(([k, stroke]) => {
      if (!k) return;
      g.beginPath();
      g.arc(128, 1716, 52, from, from + (Math.PI / 2 - 0.48) * k);
      g.lineWidth = 11;
      g.lineCap = "round";
      g.strokeStyle = stroke;
      g.stroke();
    });
  });
  const ball = g.createRadialGradient(114, 1698, 4, 128, 1716, 44);
  ball.addColorStop(0, "#6F8DFF");
  ball.addColorStop(0.55, "#4A55D8");
  ball.addColorStop(1, "#4B2FA6");
  disc(g, 128, 1716, 41, ball);
  text(g, "35", 128, 1729, { font: `700 36px ${DISPLAY}`, color: "#FFFFFF", align: "center" });
  text(g, "Weekly score", 206, 1708, { font: `800 38px ${BODY}`, color: COL.ink });
  text(g, "See what lifts it fastest", 206, 1752, { font: `600 32px ${BODY}`, color: COL.slate });
  line(g, LINE.chev, 806, 1716, 46, COL.slate, 2);

  // the tabs along the bottom
  const tabs = H - 172;
  g.fillStyle = COL.card;
  g.fillRect(0, tabs, SCREEN_GRID_W, H - tabs);
  g.fillStyle = COL.hair;
  g.fillRect(0, tabs, SCREEN_GRID_W, 3);
  [["Home", "home"], ["Library", "book"], ["Log", "plus"], ["Progress", "chart"], ["Profile", "person"]].forEach(([name, icon], i) => {
    const x = 102 + i * 174;
    if (i === 0) box(g, x - 58, tabs + 18, 116, 70, 35, COL.blueT);
    if (i === 2) box(g, x - 54, tabs + 18, 108, 70, 35, COL.blue);
    line(g, LINE[icon], x, tabs + 53, 52, i === 0 ? COL.blue : i === 2 ? "#FFFFFF" : COL.slate, i === 0 ? 2.2 : 1.9);
    text(g, name, x, tabs + 124, { font: `${i === 0 ? 800 : 700} 30px ${BODY}`, color: i === 0 ? COL.blue : COL.slate, align: "center" });
  });

  return {
    canvas,
    layout: {
      gridHeight: H,
      rings: ringXs.map((x) => ({ u: x / SCREEN_GRID_W, v: ringY / H })),
      ringRadius: ringR / SCREEN_GRID_W, // as a fraction of screen width
      dot: { u: dot.x / SCREEN_GRID_W, v: dot.y / H },
    },
  };
}
