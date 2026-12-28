// The files the two people are made of, apart from the code that draws them, so
// a page can start fetching them before that code has arrived.
import manBin from "../assets/lifter/man.bin?url";
import manBrows from "../assets/lifter/man-brows.webp";
import manHair from "../assets/lifter/man-hair.webp";
import manShoes from "../assets/lifter/man-shoes.webp";
import manSkin from "../assets/lifter/man-skin.webp";
import manTop from "../assets/lifter/man-top-n.webp";
import womanBin from "../assets/lifter/woman.bin?url";
import womanBrows from "../assets/lifter/woman-brows.webp";
import womanHair from "../assets/lifter/woman-hair.webp";
import womanShoes from "../assets/lifter/woman-shoes.webp";
import womanSkin from "../assets/lifter/woman-skin.webp";
import womanTop from "../assets/lifter/woman-top-n.webp";
import { mayRun3D } from "../lib/capabilities.js";

export const FILES = {
  woman: { bin: womanBin, skin: womanSkin, top: womanTop, shoes: womanShoes, hair: womanHair, brows: womanBrows },
  man: { bin: manBin, skin: manSkin, top: manTop, shoes: manShoes, hair: manHair, brows: manBrows },
};

const shapes = {};
/** A person's shape, still packed. Fetched once; asked for again if it failed. */
export function fetchShape(who) {
  return (shapes[who] ??= fetch(FILES[who].bin)
    .then((res) => {
      if (!res.ok) throw new Error(`The figure didn't load (${res.status})`);
      return res.arrayBuffer();
    })
    .catch((e) => {
      delete shapes[who];
      throw e;
    }));
}

const started = new Set();
const pictures = []; // held on to, so the browser doesn't drop them half way
function start(who, names) {
  if (!mayRun3D()) return;
  fetchShape(who).catch(() => {});
  for (const n of names) {
    const url = FILES[who][n];
    if (started.has(url)) continue;
    started.add(url);
    const img = new Image();
    img.crossOrigin = "anonymous"; // the way three.js asks for it, so it's the same download
    img.src = url;
    pictures.push(img);
  }
}
/** Starts on people a scene is about to need, whole. */
export const startPeople = (...people) => people.forEach((who) => start(who, ["skin", "hair", "brows", "top", "shoes"]));
/** Only the shape and the hair, for the figures made of light. */
export const startShape = (who) => start(who, ["hair"]);
