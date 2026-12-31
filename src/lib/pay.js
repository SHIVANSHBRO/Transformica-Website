// Razorpay takes the payments, on pages of its own, so no card details, keys or
// passwords ever touch this site. Each plan has one Payment Page, made in the
// Razorpay dashboard with a fixed price (keep it the same as in data/plans.js).
//
// To add or change one, paste its long address here, the one that starts with
// https://pages.razorpay.com/. While a plan's address is empty, its key opens
// WhatsApp instead.
import { fullNumber } from "../test/contact.js";

const PAY_PAGES = {
  lite: "",
  pro: "",
  "pro-max": "",
  "pro-care": "",
  "glp-1": "",
  challenge: "", // set "Units available" to 50 on this one, so it closes by itself
};

export const canPay = (plan) => !!PAY_PAGES[plan.id];

/** The plan's Payment Page. `who`: a name and number typed earlier in the visit,
 *  so nobody types them twice (the page's own fields are "Full Name" and phone). */
export function payLink(plan, who) {
  const known = [];
  const name = who?.name.trim();
  const phone = who && fullNumber(who);
  if (name) known.push(`full_name=${encodeURIComponent(name)}`);
  if (phone?.startsWith("+91")) known.push(`phone=${phone.slice(3)}`); // the page takes Indian numbers without the code
  return PAY_PAGES[plan.id] + (known.length ? `?${known.join("&")}` : "");
}
