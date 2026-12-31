// The meal plan people download from the protein calculator: an A4 PDF made in
// their own browser, so the plan never leaves it. This file and jsPDF load only
// when someone asks for one.
import { jsPDF } from "jspdf";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import markOnInk from "../assets/brand/ti-mark-on-ink.png";
import markOnLight from "../assets/brand/ti-mark-on-light.png";
import soraUrl from "../assets/fonts/sora-600.ttf?url";
import manropeUrl from "../assets/fonts/manrope-500.ttf?url";
import manropeBoldUrl from "../assets/fonts/manrope-700.ttf?url";
import { FoodArt } from "../components/FoodArt.jsx";
import { FOODS } from "../data/foods.js";
import { PORTION } from "../data/portions.js";
import { PHONES, whatsappLink } from "./contact.js";
import { MEALS, SHARE, ideas, say, shopping, sum, swaps, total } from "./protein.js";

const [W, H] = [595.28, 841.89]; // A4, in points
const M = 42;
const INK = "#0E1330";
const SLATE = "#4B5479";
const BLUE = "#2E5CF6";
const MINT = "#17C98F";
const FIELD = "#F3F5FB";
const LINE = "#DDE2EF";
const SITE = "https://transformica.in";

/* ─── things to draw with ──────────────────────────────────────────────── */
async function fontData(url) {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
const load = (src) =>
  new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = no;
    img.src = src;
  });
function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

/** The site's own food drawings, as pictures. */
async function foodPictures(ids) {
  const box = document.createElement("div");
  const root = createRoot(box);
  const out = {};
  for (const id of ids) {
    flushSync(() => root.render(<FoodArt art={PORTION[id].art} size={144} />));
    const svg = new XMLSerializer().serializeToString(box.firstChild);
    const img = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
    const [c, g] = canvas(144, 144);
    g.drawImage(img, 0, 0, 144, 144);
    out[id] = c.toDataURL("image/png");
  }
  root.unmount();
  return out;
}

/** The mark and the name, over and over across the page, faint enough to read through. */
function watermark(mark) {
  const k = 1.6;
  const [c, g] = canvas(Math.round(W * k), Math.round(H * k));
  g.scale(k, k);
  g.globalAlpha = 0.055;
  g.fillStyle = INK;
  g.font = "600 21px 'Sora Variable', Sora, sans-serif";
  g.textBaseline = "middle";
  g.translate(W / 2, H / 2);
  g.rotate(-0.5);
  for (let row = -5; row <= 5; row++)
    for (let col = -3; col <= 3; col++) {
      const x = col * 236 + (row % 2 ? 118 : 0);
      const y = row * 104;
      g.drawImage(mark, x - 92, y - 14, 37, 28);
      g.fillText("Transformica", x - 48, y + 1);
    }
  return c.toDataURL("image/png");
}

/** Names in scripts our PDF fonts don't have (हिन्दी, தமிழ்…) are drawn by the browser. */
const latin = (s) => /^[\u0020-\u007E\u00A0-\u00FF\u2018-\u201D]*$/.test(s);
function drawnText(text, size, color) {
  const k = 4;
  const font = `600 ${size * k}px 'Sora Variable', 'Noto Sans Devanagari', sans-serif`;
  const [c, g] = canvas(8, 8);
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 8;
  c.width = w;
  c.height = Math.ceil(size * k * 1.7);
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = "middle";
  g.fillText(text, 2, c.height / 2);
  return { data: c.toDataURL("image/png"), w: w / k, h: c.height / k };
}

/* ─── words ────────────────────────────────────────────────────────────── */
const kilos = (g) => (g >= 995 ? `${(Math.round(g / 50) / 20).toFixed(2).replace(/\.?0+$/, "")} kg` : `${Math.max(10, Math.round(g / 10) * 10)} g`);
function amount(id, g) {
  if (id === "egg") return String(Math.ceil(g / 50));
  if (/^(milk|soy-milk)/.test(id)) return `${(Math.ceil(g / 103) / 10).toFixed(1).replace(/\.0$/, "")} litres`;
  if (id === "oil" || id === "ghee") return `${Math.round(g / 5) * 5} g`;
  return kilos(g);
}
const plain = (id) => (FOODS[id]?.name ?? "Roasted chana").replace(/, (boiled|skinless|firm|unsweetened)$/, "").replace(" or besan", "").replace("Yellow moong", "Moong");
/** What goes into a portion: "30 g dry toor dal". Where the name already says it, only the weight. */
function inside(f, n) {
  const said = say(f, n);
  const mix = f.mix.filter(([id]) => id !== "oil" && id !== "ghee");
  const [id, g] = mix[0];
  if (mix.length === 1 && (said.includes(plain(id).toLowerCase()) || f.id === "roasted-chana") && !/dal|rice/.test(id))
    return /^\d+ g/.test(said) || id === "egg" ? `About ${Math.round((f.kcal * n) / 10) * 10} kcal` : /soya|rajma/.test(id) ? `${g * n} g dry` : /milk/.test(id) ? `${Math.round((g * n) / 10.3) * 10} ml` : `${g * n} g`;
  return mix.map(([q, w]) => `${w * n} g ${/dal|rajma|chana|moong|rice/.test(q) ? "dry " : ""}${plain(q).toLowerCase()}`).join(", ");
}
const TIPS = {
  lose: ["Fix breakfast first. It's the meal where most people miss their protein.", "Fill half the plate with sabzi or salad. We haven't counted it, so eat plenty.", "Walk for ten minutes after lunch and after dinner.", "Two short strength sessions a week keep the loss to fat.", "Weigh dry dal, rice and atta for one week. After that your eye knows."],
  build: ["Train each muscle twice a week. Without that, extra protein does little.", "Add a little weight or one more repetition every week.", "Eat within a couple of hours of training, whichever meal that is.", "Sleep seven hours or more. Muscle is built then.", "If your weight hasn't moved in two weeks, add one roti and a glass of milk a day."],
  healthy: ["Have dal, curd, eggs or paneer at every main meal.", "Fill half the plate with sabzi or salad. We haven't counted it, so eat plenty.", "Mix grain, dal and milk over the day. Together their protein is complete.", "Walk most days, and do two short strength sessions a week.", "Weigh dry dal, rice and atta for one week. After that your eye knows."],
  mother: ["Eat every three to four hours, even if it's small.", "Keep milk, curd, fruit or roasted chana within arm's reach.", "This isn't the time for a big calorie cut. Your body is doing extra work.", "Drink a glass of water with every meal and every feed.", "Send your coach your latest reports, so iron and vitamin D are looked at too."],
  kidney: ["Send us your latest kidney report before you change how much protein you eat.", "Our dietitians set your number from it and from what your kidney doctor has told you.", "Use this page to show them what an ordinary day looks like for you."],
};

/* ─── the plan ─────────────────────────────────────────────────────────── */
/** p: { name, day, eats, min, aim, target, kcal, about, tips, message } */
export async function makePlan(p) {
  const ids = [...new Set(MEALS.flatMap((m) => Object.keys(p.day[m.id])))];
  const got = total(p.day);
  const short = p.min ? p.min - got.protein : 0;
  const more = short > 3 ? ideas(p.eats, Math.min(short, 26), p.day) : [];
  const change = p.tips === "kidney" ? [] : swaps(p.eats, p.day);
  const [sora, manrope, bold, onInk, onLight, art] = await Promise.all([fontData(soraUrl), fontData(manropeUrl), fontData(manropeBoldUrl), load(markOnInk), load(markOnLight), foodPictures([...new Set([...ids, ...more.map((q) => q.id), ...change.flatMap((c) => [c.food.id, ...c.instead.map((q) => q.id)])])]), document.fonts?.load("600 21px 'Sora Variable'")]);
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  for (const [file, data, name, style] of [["sora.ttf", sora, "Sora", "normal"], ["manrope.ttf", manrope, "Manrope", "normal"], ["manrope-b.ttf", bold, "Manrope", "bold"]]) {
    doc.addFileToVFS(file, data);
    doc.addFont(file, name, style);
  }
  doc.setProperties({ title: "Meal plan by Transformica", author: "Transformica", creator: "transformica.in" });
  const text = (s, x, y, { font = "Manrope", style = "normal", size = 10, color = INK, align, width } = {}) => {
    doc.setFont(font, style).setFontSize(size).setTextColor(color);
    const lines = width ? doc.splitTextToSize(s, width) : [s];
    doc.text(lines, x, y, { align, lineHeightFactor: 1.42 });
    return lines.length * size * 1.42;
  };
  const wide = (s, font, style, size) => doc.setFont(font, style).setFontSize(size).getTextWidth(s);
  const box = (x, y, w, h, fill, r = 12) => {
    doc.setFillColor(fill);
    doc.roundedRect(x, y, w, h, r, r, "F");
  };
  const picture = (id, x, y, s) => doc.addImage(art[id], "PNG", x, y, s, s, `art-${id}`, "FAST");
  const logo = (x, y, h, ink) => {
    const w = h * (274 / 205);
    doc.addImage(ink ? onInk : onLight, "PNG", x, y, w, h, ink ? "on-ink" : "on-light", "FAST");
    text("Transformica", x + w + h * 0.36, y + h * 0.76, { font: "Sora", size: h * 0.72, color: ink ? "#FFFFFF" : INK });
  };

  let y = 0;
  const top = (first) => {
    const h = first ? 78 : 54;
    doc.setFillColor(INK);
    doc.rect(0, 0, W, h, "F");
    doc.setFillColor(MINT);
    doc.rect(0, h, W, 3, "F");
    logo(M, first ? 25 : 17, first ? 28 : 20, true);
    text(new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }), W - M, first ? 44 : 31, { size: 10, color: "#C3C9DE", align: "right" });
    y = h + 3;
  };
  const room = (need) => {
    if (y + need <= H - 62) return;
    doc.addPage();
    top(false);
    y += 28;
  };
  const heading = (s, sub) => {
    text(s, M, y + 16, { font: "Sora", size: 16 });
    y += 24;
    if (sub) y += text(sub, M, y + 8, { size: 10, color: SLATE, width: W - M * 2 }) + 2;
    y += 8;
  };

  /* page one: the day */
  top(true);
  y += 34;
  const title = /s$/i.test(p.name) ? `${p.name}' meal plan` : `${p.name}'s meal plan`;
  if (latin(title)) text(title, M, y + 12, { font: "Sora", size: Math.min(26, (26 * (W - M * 2)) / wide(title, "Sora", "normal", 26)) });
  else {
    const t = drawnText(`${p.name}, your meal plan`, 24, INK);
    const k = Math.min(1, (W - M * 2) / t.w);
    doc.addImage(t.data, "PNG", M, y + 4 - (t.h * k) / 2, t.w * k, t.h * k);
  }
  y += 28;
  y += text(p.about, M, y + 4, { size: 11, color: SLATE, width: W - M * 2 }) + 6;

  const tiles = [
    ["Protein a day", p.target],
    ...(p.kcal ? [["Calories a day", p.kcal]] : []),
    ["In this plan", `${Math.round(got.protein)} g, ${(Math.round(got.kcal / 10) * 10).toLocaleString("en-IN")} kcal`],
  ];
  const tw = (W - M * 2 - 10 * (tiles.length - 1)) / tiles.length;
  tiles.forEach(([k, v], i) => {
    const x = M + i * (tw + 10);
    box(x, y, tw, 56, i === tiles.length - 1 ? "#E3F7EF" : FIELD);
    text(k, x + 14, y + 20, { size: 9.5, color: SLATE });
    const size = Math.min(16, (16 * (tw - 26)) / wide(v, "Sora", "normal", 16));
    text(v, x + 14, y + 41, { font: "Sora", size });
  });
  y += 70;

  // the day keeps to one page if it can: rows close up before it spills over
  const meals = MEALS.filter((m) => Object.keys(p.day[m.id]).length);
  const tall = (m, row) => Math.max(60, Object.keys(p.day[m.id]).length * row + 14);
  const after = (p.min ? 58 : 0) + (more.length ? 74 : 0) + 22;
  let row = 32;
  while (row > 25 && meals.reduce((n, m) => n + tall(m, row) + 8, y + after) > H - 60) row--;
  if (meals.reduce((n, m) => n + tall(m, row) + 8, y + after) > H - 60) row = 29;
  for (const m of meals) {
    const s = sum(p.day[m.id]);
    const h = tall(m, row);
    room(h);
    doc.setDrawColor(LINE).setLineWidth(1);
    doc.roundedRect(M, y, W - M * 2, h, 13, 13, "S");
    text(m.label, M + 16, y + 23, { font: "Sora", size: 13 });
    text(`${Math.round(s.protein)} g protein`, M + 16, y + 38, { style: "bold", size: 10.5, color: BLUE });
    text(`${(Math.round(s.kcal / 10) * 10).toLocaleString("en-IN")} kcal`, M + 16, y + 51, { size: 9.5, color: SLATE });
    Object.entries(p.day[m.id]).forEach(([id, n], i, all) => {
      const at = y + (h - all.length * row) / 2 + i * row + row / 2;
      const f = PORTION[id];
      const pic = Math.min(26, row - 1);
      picture(id, M + 147 - pic / 2, at - pic / 2, pic);
      text(say(f, n), M + 170, at - 1, { style: "bold", size: 11 });
      text(inside(f, n), M + 170, at + 10, { size: 8.5, color: SLATE });
      text(`${Math.round(f.protein * n)} g`, W - M - 16, at + 4, { font: "Sora", size: 11.5, align: "right" });
    });
    y += h + 8;
  }
  const left = p.aim ? Math.round((p.aim - got.kcal) / 50) * 50 : 0;
  const note =
    left <= -150
      ? `That's about ${(-left).toLocaleString("en-IN")} kcal over your day. Trim rotis, rice and oil first, and keep the protein.`
      : !more.length && left >= 100 && left <= 450
        ? `This leaves about ${left} kcal for sabzi, salad and fruit, which aren't counted here.`
        : "";
  if (note) {
    room(20);
    text(note, M, y + 10, { size: 10, color: SLATE });
    y += 20;
  }
  if (more.length) {
    // the tray they filled doesn't reach the target yet
    room(74);
    text(`${Math.round(short)} g of protein still to find`, M, y + 13, { font: "Sora", size: 12 });
    text(short > 26 ? "Add these, one or two at each meal." : "Any one of these does most of it.", W - M, y + 13, { size: 9.5, color: SLATE, align: "right" });
    y += 22;
    const mw = (W - M * 2 - 20) / 3;
    more.forEach((q, i) => {
      const x = M + i * (mw + 10);
      box(x, y, mw, 40, "#FFF4DC", 11);
      picture(q.id, x + 9, y + 8, 24);
      const s = say(q, q.n);
      text(s, x + 40, y + 18, { style: "bold", size: Math.min(10, (10 * (mw - 48)) / wide(s, "Manrope", "bold", 10)) });
      text(`${Math.round(q.got)} g protein`, x + 40, y + 30, { size: 8.5, color: SLATE });
    });
    y += 50;
  }
  if (p.min) {
    // how the day's protein is shared, meal by meal
    room(56);
    y += 4;
    text("How it's shared over the day", M, y + 10, { style: "bold", size: 10.5 });
    text("The line on each bar is what we'd aim for.", W - M, y + 10, { size: 9, color: SLATE, align: "right" });
    y += 19;
    const bw = (W - M * 2 - 30) / 4;
    MEALS.forEach((m, i) => {
      const x = M + i * (bw + 10);
      const want = p.min * SHARE[m.id];
      const has = sum(p.day[m.id]).protein;
      const end = Math.max(want * 1.5, has);
      box(x, y, bw, 9, "#E3E7F2", 4.5);
      if (has > 0) box(x, y, Math.max(9, (has / end) * bw), 9, has >= want * 0.9 ? MINT : BLUE, 4.5);
      doc.setFillColor(INK);
      doc.rect(x + (want / end) * bw - 0.8, y - 3, 1.6, 15, "F");
      text(`${m.label}, ${Math.round(has)} g`, x, y + 24, { size: 9, color: SLATE });
    });
    y += 33;
  }

  /* page two: living with it */
  if (doc.getNumberOfPages() === 1) {
    doc.addPage();
    top(false);
    y += 28;
  } else y += 24;
  if (change.length) {
    room(110);
    heading("Swap without losing protein", "Bored of something, or out of it? Each of these brings about the same protein.");
    for (const { food, instead } of change) {
      room(44);
      box(M, y, W - M * 2, 38, FIELD, 11);
      picture(food.id, M + 10, y + 7, 24);
      text(say(food, 1), M + 42, y + 18, { style: "bold", size: 10.5 });
      text(`${Math.round(food.protein)} g protein`, M + 42, y + 30, { size: 8.5, color: SLATE });
      instead.forEach((q, i) => {
        const x = M + 190 + i * 162;
        picture(q.id, x, y + 7, 24);
        text(say(q, q.n), x + 31, y + 18, { style: "bold", size: Math.min(10, (10 * 126) / wide(say(q, q.n), "Manrope", "bold", 10)) });
        text(`${Math.round(q.protein * q.n)} g protein`, x + 31, y + 30, { size: 8.5, color: SLATE });
      });
      y += 44;
    }
    y += 18;
  }

  const list = shopping(p.day);
  const rows = Math.ceil(list.length / 3);
  room(60 + rows * 19);
  heading("Shopping list for a week", "Seven days like this one, for one person. Dry weights. Add your vegetables, fruit and masalas.");
  const cw = (W - M * 2 - 32) / 3;
  list.forEach(({ id, grams }, i) => {
    const x = M + Math.floor(i / rows) * (cw + 16);
    const at = y + (i % rows) * 19;
    doc.setDrawColor("#9AA3C2").setLineWidth(1);
    doc.roundedRect(x, at + 1, 9, 9, 2.5, 2.5, "S");
    const need = amount(id, grams);
    const name = plain(id).replace(/^Egg$/, "Eggs");
    text(name, x + 16, at + 9.5, { size: Math.min(9.5, (9.5 * (cw - 74)) / wide(name, "Manrope", "normal", 9.5)) });
    text(need, x + cw, at + 9.5, { style: "bold", size: 9.5, align: "right" });
  });
  y += rows * 19 + 26;

  const tips = TIPS[p.tips];
  room(50 + tips.length * 20);
  heading("Make it stick");
  tips.forEach((t, i) => {
    box(M, y, 17, 17, "#E8EEFE", 6);
    text(String(i + 1), M + 8.5, y + 12, { font: "Sora", size: 9, color: BLUE, align: "center" });
    text(t, M + 27, y + 12.2, { size: 10.5 });
    y += 23;
  });
  y += 16;

  room(122);
  box(M, y, W - M * 2, 112, INK, 18);
  text("Want this planned around you?", M + 24, y + 34, { font: "Sora", size: 15, color: "#FFFFFF" });
  text("A Transformica coach analyses your blood report, writes the diet and workouts with a dietitian, and checks in with you every week to fix what isn't working.", M + 24, y + 52, { size: 10, color: "#D3D8EA", width: 296 });
  box(W - M - 178, y + 34, 154, 38, BLUE, 12);
  text("Message a coach", W - M - 101, y + 57.5, { style: "bold", size: 11.5, color: "#FFFFFF", align: "center" });
  doc.link(W - M - 178, y + 34, 154, 38, { url: whatsappLink(p.message) });
  text(`WhatsApp ${PHONES[0]}`, W - M - 101, y + 88, { size: 9, color: "#C3C9DE", align: "center" });

  /* on every page: the watermark, the logo again, and where it came from */
  const mark = watermark(onLight);
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.addImage(mark, "PNG", 0, 0, W, H, "watermark", "FAST");
    doc.setDrawColor(LINE).setLineWidth(1).line(M, H - 44, W - M, H - 44);
    logo(M, H - 34, 15, false);
    text("transformica.in", W / 2, H - 23, { style: "bold", size: 9, color: BLUE, align: "center" });
    doc.link(W / 2 - 45, H - 36, 90, 20, { url: SITE });
    text(`Page ${i} of ${pages}`, W - M, H - 23, { size: 9, color: SLATE, align: "right" });
  }
  return doc.output("blob");
}
