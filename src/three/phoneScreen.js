// Paints the phone's screen: a rebuilt version of the app's "Today" home
// screen (dark theme), drawn on a 2D canvas and used as a texture.
// Layout is designed on a 900-unit-wide grid and scaled to the canvas size.
// The three ring tracks are left empty on purpose: the 3D rings lift out of
// those spots. Values are illustrative and say nothing about a real member.
import markUrl from "../assets/brand/ti-mark-on-light.png";

const COL = {
  field: "#080B1A",
  headTop: "#1B2759",
  headBottom: "#0E1330",
  surface: "#111629",
  line: "#232A45",
  text: "#F2F4FB",
  mist: "#98A0C3",
  blue: "#2E5CF6",
  blueLight: "#6E8FFF",
  mint: "#17C98F",
  onMint: "#06251A",
  onMintSoft: "#0B3E2C",
  ember: "#F0A84B",
  water: "#4D8DF8",
  track: "#181E39",
  chip: "#1B2240",
};

const DISPLAY = '"Sora Variable", Sora, system-ui, sans-serif';
const BODY = '"Manrope Variable", Manrope, system-ui, sans-serif';

export const SCREEN_GRID_W = 900;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function rrect(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) {
    g.roundRect(x, y, w, h, r);
  } else {
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
}

function text(g, str, x, y, { font, color, align = "left", spacing = "0px" }) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  if ("letterSpacing" in g) g.letterSpacing = spacing;
  g.fillText(str, x, y);
  if ("letterSpacing" in g) g.letterSpacing = "0px";
}

function card(g, x, y, w, h, r, fill = COL.surface, stroke = COL.line) {
  rrect(g, x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.lineWidth = 2;
    g.strokeStyle = stroke;
    g.stroke();
  }
}

function chevron(g, x, y) {
  g.beginPath();
  g.moveTo(x - 6, y - 12);
  g.lineTo(x + 6, y);
  g.lineTo(x - 6, y + 12);
  g.lineWidth = 4;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = COL.mist;
  g.stroke();
}

/**
 * @param {number} width  canvas width in px
 * @param {number} height canvas height in px (keep the screen's aspect ratio)
 * @returns {{canvas: HTMLCanvasElement, layout: object}} layout positions are
 *          normalised (0–1) so the 3D scene can place things on the screen.
 */
export async function paintPhoneScreen(width, height) {
  if (document.fonts?.load) {
    await Promise.all(
      [`700 40px ${DISPLAY}`, `600 40px ${DISPLAY}`, `600 30px ${BODY}`, `700 30px ${BODY}`, `800 30px ${BODY}`].map((f) =>
        document.fonts.load(f).catch(() => null),
      ),
    );
  }
  const mark = await loadImage(markUrl).catch(() => null);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  const s = width / SCREEN_GRID_W;
  const H = height / s; // grid height
  g.scale(s, s);

  // Background + header band
  g.fillStyle = COL.field;
  g.fillRect(0, 0, SCREEN_GRID_W, H);
  const head = g.createLinearGradient(0, 0, 0, 470);
  head.addColorStop(0, COL.headTop);
  head.addColorStop(1, COL.headBottom);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(900, 0);
  g.lineTo(900, 380);
  g.quadraticCurveTo(450, 470, 0, 380);
  g.closePath();
  g.fillStyle = head;
  g.fill();

  // Status bar + punch-hole camera
  text(g, "7:42", 60, 66, { font: `700 32px ${BODY}`, color: COL.text });
  g.beginPath();
  g.arc(450, 54, 15, 0, Math.PI * 2);
  g.fillStyle = "#000";
  g.fill();
  for (let i = 0; i < 4; i++) {
    rrect(g, 704 + i * 14, 62 - (i + 1) * 7, 9, (i + 1) * 7, 2);
    g.fillStyle = COL.text;
    g.fill();
  }
  rrect(g, 776, 40, 56, 28, 8);
  g.lineWidth = 3;
  g.strokeStyle = COL.text;
  g.stroke();
  rrect(g, 781, 45, 38, 18, 4);
  g.fillStyle = COL.text;
  g.fill();

  // Header: logo plate, greeting, chat + profile
  const plate = { x: 52, y: 120, size: 104 };
  rrect(g, plate.x, plate.y, plate.size, plate.size, 30);
  g.fillStyle = "#FFFFFF";
  g.fill();
  let dot = { x: plate.x + 80, y: plate.y + 30 };
  if (mark) {
    const box = 70;
    const mw = box;
    const mh = (box * mark.height) / mark.width;
    const mx = plate.x + (plate.size - mw) / 2;
    const my = plate.y + (plate.size - mh) / 2;
    g.drawImage(mark, mx, my, mw, mh);
    dot = { x: mx + 0.923 * mw, y: my + 0.107 * mh };
  }
  text(g, "Good morning", 186, 160, { font: `600 27px ${BODY}`, color: COL.mist });
  text(g, "Today", 186, 214, { font: `700 46px ${DISPLAY}`, color: COL.text, spacing: "-1px" });

  g.beginPath();
  g.arc(704, 172, 44, 0, Math.PI * 2);
  g.fillStyle = "#151B36";
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = COL.line;
  g.stroke();
  rrect(g, 684, 155, 40, 30, 12);
  g.lineWidth = 4;
  g.strokeStyle = COL.blueLight;
  g.stroke();
  g.beginPath();
  g.moveTo(694, 185);
  g.lineTo(690, 197);
  g.lineTo(704, 185);
  g.stroke();

  const avatar = g.createLinearGradient(760, 130, 850, 215);
  avatar.addColorStop(0, COL.mint);
  avatar.addColorStop(1, COL.blue);
  g.beginPath();
  g.arc(806, 172, 44, 0, Math.PI * 2);
  g.fillStyle = avatar;
  g.fill();
  g.fillStyle = "rgba(255,255,255,.92)";
  g.beginPath();
  g.arc(806, 160, 13, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(806, 194, 24, 14, 0, Math.PI, 0);
  g.fill();

  // Today's 3 card
  card(g, 36, 262, 828, 530, 48);
  text(g, "TODAY'S 3", 80, 330, { font: `800 23px ${BODY}`, color: COL.mist, spacing: "3px" });
  text(g, "Close all three for your streak", 80, 378, { font: `600 31px ${DISPLAY}`, color: COL.text, spacing: "-0.5px" });

  rrect(g, 684, 298, 144, 50, 25);
  g.fillStyle = COL.chip;
  g.fill();
  g.beginPath(); // flame
  g.moveTo(714, 309);
  g.bezierCurveTo(728, 322, 732, 330, 726, 340);
  g.bezierCurveTo(720, 348, 704, 346, 702, 336);
  g.bezierCurveTo(700, 326, 710, 322, 714, 309);
  g.fillStyle = COL.ember;
  g.fill();
  text(g, "12 days", 740, 333, { font: `800 24px ${BODY}`, color: COL.text });

  const ringY = 538;
  const ringXs = [196, 450, 704];
  const ringR = 96;
  ringXs.forEach((x) => {
    g.beginPath();
    g.arc(x, ringY, ringR, 0, Math.PI * 2);
    g.lineWidth = 22;
    g.strokeStyle = COL.track;
    g.stroke();
  });
  // ring icons
  g.beginPath(); // plate
  g.arc(196, ringY, 30, 0, Math.PI * 2);
  g.fillStyle = "#DCE1EE";
  g.fill();
  g.beginPath();
  g.arc(196, ringY, 19, 0, Math.PI * 2);
  g.fillStyle = "#F5F6FB";
  g.fill();
  rrect(g, 152, ringY - 26, 6, 52, 3);
  g.fillStyle = "#DCE1EE";
  g.fill();
  rrect(g, 234, ringY - 26, 6, 52, 3);
  g.fill();
  g.beginPath(); // drop
  g.moveTo(450, ringY - 34);
  g.bezierCurveTo(470, ringY - 8, 476, ringY + 2, 474, ringY + 10);
  g.arc(450, ringY + 10, 24, 0, Math.PI, false);
  g.bezierCurveTo(424, ringY + 2, 430, ringY - 8, 450, ringY - 34);
  g.fillStyle = COL.water;
  g.fill();
  g.fillStyle = COL.ember; // footprints
  g.beginPath();
  g.ellipse(690, ringY + 6, 11, 18, -0.25, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(718, ringY - 10, 11, 18, 0.25, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(686, ringY - 21, 6, 0, Math.PI * 2);
  g.arc(722, ringY - 37, 6, 0, Math.PI * 2);
  g.fill();

  const labels = [
    ["Meal", "1,420 / 1,800 kcal"],
    ["Water", "2.1 / 3 L"],
    ["Move", "7,240 steps"],
  ];
  labels.forEach(([label, value], i) => {
    text(g, label, ringXs[i], 692, { font: `600 30px ${DISPLAY}`, color: COL.text, align: "center" });
    text(g, value, ringXs[i], 732, { font: `600 23px ${BODY}`, color: COL.mist, align: "center" });
  });

  // Diet plan
  card(g, 36, 818, 828, 168, 40);
  rrect(g, 66, 850, 104, 104, 28);
  g.fillStyle = "#0F2A22";
  g.fill();
  g.beginPath(); // bowl
  g.arc(118, 900, 30, 0, Math.PI, false);
  g.closePath();
  g.fillStyle = "#E6EBF5";
  g.fill();
  g.fillStyle = COL.mint;
  [[104, 892, 11], [120, 886, 12], [136, 893, 10]].forEach(([x, y, r]) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  });
  text(g, "YOUR DIET PLAN", 198, 878, { font: `800 20px ${BODY}`, color: COL.mist, spacing: "2.5px" });
  text(g, "1,800 kcal vegetarian fat loss", 198, 922, { font: `600 30px ${DISPLAY}`, color: COL.text, spacing: "-0.5px" });
  text(g, "105 g protein · 6 meals", 198, 960, { font: `600 23px ${BODY}`, color: COL.mist });
  chevron(g, 826, 902);

  // Workout plan
  card(g, 36, 1008, 828, 168, 40);
  rrect(g, 66, 1040, 104, 104, 28);
  g.fillStyle = "#2B2312";
  g.fill();
  g.fillStyle = COL.ember; // dumbbell
  rrect(g, 88, 1076, 14, 32, 4); g.fill();
  rrect(g, 102, 1070, 12, 44, 4); g.fill();
  rrect(g, 114, 1088, 26, 8, 3); g.fill();
  rrect(g, 140, 1070, 12, 44, 4); g.fill();
  rrect(g, 152, 1076, 14, 32, 4); g.fill();
  text(g, "YOUR WORKOUT PLAN", 198, 1068, { font: `800 20px ${BODY}`, color: COL.mist, spacing: "2.5px" });
  text(g, "Upper body at home", 198, 1112, { font: `600 30px ${DISPLAY}`, color: COL.text, spacing: "-0.5px" });
  text(g, "6 exercises · 35 min", 198, 1150, { font: `600 23px ${BODY}`, color: COL.mist });
  chevron(g, 826, 1092);

  // Snap a meal (the app's mint action card)
  rrect(g, 36, 1198, 828, 168, 40);
  g.fillStyle = COL.mint;
  g.fill();
  rrect(g, 66, 1230, 104, 104, 28);
  g.fillStyle = "rgba(255,255,255,.24)";
  g.fill();
  rrect(g, 92, 1262, 52, 40, 10); // camera
  g.lineWidth = 4.5;
  g.strokeStyle = "#FFFFFF";
  g.stroke();
  g.beginPath();
  g.arc(118, 1283, 11, 0, Math.PI * 2);
  g.stroke();
  rrect(g, 108, 1254, 20, 9, 3);
  g.fillStyle = "#FFFFFF";
  g.fill();
  text(g, "Snap a meal", 198, 1270, { font: `700 33px ${DISPLAY}`, color: COL.onMint, spacing: "-0.5px" });
  rrect(g, 404, 1242, 52, 34, 17);
  g.fillStyle = "rgba(6,37,26,.16)";
  g.fill();
  text(g, "AI", 430, 1267, { font: `800 20px ${BODY}`, color: COL.onMint, align: "center" });
  text(g, "Photograph your plate, calories filled in", 198, 1312, { font: `600 23px ${BODY}`, color: COL.onMintSoft });

  // Breakfast log, with an Indian dish from the coach's plan
  card(g, 36, 1388, 828, 246, 40);
  rrect(g, 66, 1418, 92, 92, 26);
  g.fillStyle = "#2B2312";
  g.fill();
  g.beginPath(); // chilla
  g.ellipse(112, 1464, 30, 24, 0, 0, Math.PI * 2);
  g.fillStyle = "#E3A94F";
  g.fill();
  g.fillStyle = "#B8772A";
  [[100, 1456], [122, 1470], [114, 1452]].forEach(([x, y]) => {
    g.beginPath();
    g.arc(x, y, 4, 0, Math.PI * 2);
    g.fill();
  });
  text(g, "Breakfast", 186, 1458, { font: `600 31px ${DISPLAY}`, color: COL.text, spacing: "-0.5px" });
  text(g, "408 kcal · 1 item", 186, 1494, { font: `600 23px ${BODY}`, color: COL.mist });
  g.beginPath();
  g.arc(806, 1464, 32, 0, Math.PI * 2);
  g.fillStyle = "#1A2766";
  g.fill();
  g.lineWidth = 4.5;
  g.strokeStyle = COL.blueLight;
  g.beginPath();
  g.moveTo(806, 1450);
  g.lineTo(806, 1478);
  g.moveTo(792, 1464);
  g.lineTo(820, 1464);
  g.stroke();
  g.fillStyle = COL.line;
  g.fillRect(66, 1532, 768, 2);
  text(g, "Paneer besan chilla", 72, 1588, { font: `700 26px ${BODY}`, color: COL.text });
  rrect(g, 328, 1563, 72, 34, 10);
  g.fillStyle = "#0F2A22";
  g.fill();
  text(g, "PLAN", 364, 1587, { font: `800 18px ${BODY}`, color: COL.mint, align: "center", spacing: "1.5px" });
  text(g, "408 kcal", 828, 1588, { font: `700 26px ${BODY}`, color: COL.text, align: "right" });

  // Floating tab bar
  rrect(g, 84, 1744, 732, 128, 64);
  g.fillStyle = "#141A30";
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = "#2A3150";
  g.stroke();
  rrect(g, 104, 1764, 200, 88, 44);
  g.fillStyle = COL.blue;
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = "#FFFFFF";
  g.lineJoin = "round";
  g.beginPath(); // house
  g.moveTo(140, 1812);
  g.lineTo(156, 1796);
  g.lineTo(172, 1812);
  g.lineTo(172, 1830);
  g.lineTo(140, 1830);
  g.closePath();
  g.stroke();
  text(g, "Home", 190, 1820, { font: `700 27px ${BODY}`, color: "#FFFFFF" });
  g.strokeStyle = COL.mist;
  g.beginPath();
  g.arc(398, 1808, 10, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(398, 1808, 22, -0.9, 0.9);
  g.stroke();
  g.beginPath();
  g.arc(398, 1808, 22, Math.PI - 0.9, Math.PI + 0.9);
  g.stroke();
  g.beginPath();
  g.arc(512, 1808, 46, 0, Math.PI * 2);
  g.fillStyle = "#FFFFFF";
  g.fill();
  g.strokeStyle = "#0E1330";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(512, 1790);
  g.lineTo(512, 1826);
  g.moveTo(494, 1808);
  g.lineTo(530, 1808);
  g.stroke();
  g.strokeStyle = COL.mist;
  g.lineWidth = 4;
  [[612, 1820, 14], [626, 1820, 26], [640, 1820, 20]].forEach(([x, y, h]) => {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y - h);
    g.stroke();
  });
  g.beginPath();
  g.arc(738, 1798, 11, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(738, 1834, 20, Math.PI * 1.15, Math.PI * 1.85);
  g.stroke();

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
