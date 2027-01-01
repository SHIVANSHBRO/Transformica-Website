// The January challenge (/challenge): Pro at a lower price, and the money back
// for whoever keeps to the plan and loses the weight. Every date, rule and prize on the page, in the
// terms and on the pinned keys comes from here.
import { CHALLENGE, rupees } from "./plans.js";

export const WEEKS = 13;
export const PLACES = 50;
/** Without the live count (lib/switches.js), turn this to true once all the places have gone. */
export const FULL = false;

const day = (date) => new Date(`${date}T00:00:00+05:30`).getTime(); // Indian time, wherever the visitor is
export const DATES = {
  photos: day("2027-01-03"),
  start: day("2027-01-10"),
  end: day("2027-04-11"),
  winners: day("2027-04-15"),
};

/** "before" the check-in week, "photos" during it, "full" when the places have
 *  gone, "closed" once week 1 has begun. `left`: places left, when it's known. */
export function phaseAt(now, left = null) {
  if (now >= DATES.start) return "closed";
  if (FULL || left === 0) return "full";
  return now < DATES.photos ? "before" : "photos";
}
/** Can people still join, and can they join at the challenge price? */
export const isOpen = (phase) => phase !== "closed";
export const atOffer = (phase) => phase === "before" || phase === "photos";

/** The money back takes all of these, every week, and LEAST_KG lost by the end. */
export const KEEP = [
  { id: "food", title: "Log your meals", text: "In the app, at least 6 days every week. A photo of the plate is enough.", short: "Meals logged 6 days" },
  { id: "train", title: "Do your workouts", text: "The ones your coach planned for that week, logged in the app as you finish them.", short: "Workouts done" },
  { id: "update", title: "Send your weekly update", text: "Your weight and a new photo, before your coach calls you.", short: "Update sent" },
];

/** To lose between the first and the last check-in, for the money back and for the prizes. */
export const LEAST_KG = CHALLENGE.leastKg;
export const PRIZES = [
  { place: 1, name: "First", worth: 20000 },
  { place: 2, name: "Second", worth: 10000 },
  { place: 3, name: "Third", worth: 5000 },
];
export const PRIZE_TOTAL = PRIZES.reduce((sum, p) => sum + p.worth, 0) * 2; // men and women each

/** What joining costs in this phase. */
export const priceIn = (phase) => rupees(phase === "full" ? CHALLENGE.next : CHALLENGE.price);
export const joinMessage = (phase) =>
  isOpen(phase)
    ? `Hi Transformica, I'd like to join the 13-week challenge (${priceIn(phase)}, starting 10 January).`
    : "Hi Transformica, please tell me when the next 13-week challenge opens.";
export const joinLabel = (phase) => (isOpen(phase) ? `Join for ${priceIn(phase)}` : "Ask about the next round");

/** "Sunday, 3 January 2027" */
export const longDate = (time) => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(time).replace(/^(\w+) /, "$1, ");
