import { useSyncExternalStore } from "react";

// What the WhatsApp message says when someone writes to a coach from each page.
export const ASKS = {
  pcos: "Hi Transformica, I have PCOS and I'd like a coach to help me lose fat and feel better.",
  thyroid: "Hi Transformica, I have a thyroid condition and I'd like a coach to help me lose fat.",
  "post-pregnancy": "Hi Transformica, I've had a baby and I'd like a coach to help me get strong and lose fat.",
  wedding: "Hi Transformica, there's a wedding coming up and I'd like a coach to plan my weeks.",
  "busy-professionals": "Hi Transformica, I work long hours and I'd like a coach to plan fat loss around my week.",
  "building-muscle": "Hi Transformica, I want to build muscle and I'd like a coach to plan my training and food.",
  "injury-rehab": "Hi Transformica, I'm coming back from an injury and I'd like a coach to help me get strong again.",
  "glp-1": "Hi Transformica, I'd like to know about your doctor-led GLP-1 programme.",
  challenge: "Hi Transformica, I'd like to join the 13-week challenge (₹2,999, starting 10 January).",
  "protein-calculator": "Hi Transformica, I used the protein calculator and I'd like a coach to plan my meals.",
  "calorie-calculator": "Hi Transformica, I used the calorie calculator and I'd like a coach to plan my meals.",
  recipes: "Hi Transformica, I found your recipes and I'd like a coach to plan my meals.",
  recipe: "Hi Transformica, I'm cooking from your recipes and I'd like a coach to plan my meals.",
};

// The pinned keys sit outside the page, so the page tells them what the
// visitor has picked and they send the same message.
let now = null;
const listeners = new Set();
const listen = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export function tellKeys(message) {
  now = message;
  listeners.forEach((f) => f());
}
export const usePageAsk = (page) => useSyncExternalStore(listen, () => now, () => null) ?? ASKS[page];
