// The shareable result card: a 1080 × 1350 image (Instagram portrait, fine
// on WhatsApp) drawn on a canvas. Shared through the phone's share sheet when
// it supports files, otherwise downloaded.
import markOnInk from "../assets/brand/ti-mark-on-ink.png";
import { FINDINGS, RINGS } from "./model.js";

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export async function drawResultCard(result) {
  await Promise.all([
    document.fonts.load('600 120px "Sora Variable"'),
    document.fonts.load('700 40px "Manrope Variable"'),
  ]).catch(() => {});
  const W = 1080;
  const H = 1350;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");

  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0E1330");
  bg.addColorStop(1, "#080B1A");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W, 0, 0, W, 0, W * 0.9);
  glow.addColorStop(0, "rgba(46,92,246,.45)");
  glow.addColorStop(1, "rgba(46,92,246,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  try {
    const mark = await loadImage(markOnInk);
    g.drawImage(mark, 90, 90, 92, 69);
  } catch {
    /* the card still works without the logo */
  }
  g.fillStyle = "#F5F6FB";
  g.font = '600 46px "Sora Variable", Sora, sans-serif';
  g.fillText("Transformica", 200, 142);

  g.fillStyle = "#A3ABCB";
  g.font = '700 40px "Manrope Variable", Manrope, sans-serif';
  g.fillText("My 2-minute fitness check", 90, 300);

  g.fillStyle = "#FFFFFF";
  g.font = '600 132px "Sora Variable", Sora, sans-serif';
  g.fillText(result.score.level, 84, 440);

  const finding = FINDINGS[result.score.weakest ?? "none"].title;
  g.fillStyle = "#5EE6B8";
  g.font = '600 52px "Sora Variable", Sora, sans-serif';
  g.fillText(finding, 90, 530);

  // three rings
  const cy = 820;
  RINGS.forEach((ring, i) => {
    const cx = 210 + i * 330;
    const r = 120;
    g.lineWidth = 34;
    g.lineCap = "round";
    g.strokeStyle = "#1D2442";
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    const p = Math.max(0.02, result.score.rings[ring.id]);
    g.strokeStyle = ring.color;
    g.beginPath();
    g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    g.stroke();
    g.textAlign = "center";
    g.fillStyle = "#FFFFFF";
    g.font = '600 56px "Sora Variable", Sora, sans-serif';
    g.fillText(`${Math.round(p * 100)}%`, cx, cy + 20);
    g.fillStyle = "#A3ABCB";
    g.font = '700 38px "Manrope Variable", Manrope, sans-serif';
    g.fillText(ring.label, cx, cy + r + 90);
    g.textAlign = "left";
  });

  g.fillStyle = "#2E5CF6";
  g.beginPath();
  g.roundRect(90, 1150, W - 180, 110, 30);
  g.fill();
  g.fillStyle = "#FFFFFF";
  g.font = '700 42px "Manrope Variable", Manrope, sans-serif';
  g.textAlign = "center";
  g.fillText("Take yours free at transformica.in", W / 2, 1219);
  return c;
}

export async function shareResultCard(result) {
  const canvas = await drawResultCard(result);
  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  const file = new File([blob], "my-fitness-check.png", { type: "image/png" });
  const text = `I'm ${result.score.level} on the Transformica 2-minute fitness check. Take yours: https://transformica.in`;
  // phones get the share sheet (WhatsApp, Instagram…); computers just download it
  const phone = window.matchMedia("(pointer: coarse)").matches;
  if (phone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return "shared";
    } catch (e) {
      if (e?.name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "my-fitness-check.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "downloaded";
}
