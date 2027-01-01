// What's turned on. Plain values, because the build (scripts/pages-plugin.mjs)
// reads them too: it lets the browser talk to Razorpay, Meta or Google only
// when one of them is in use. None of these is a secret.

/** Paying for the challenge on the page itself, and the live count of places.
 *  Turn on once supabase/06_challenge_orders.sql has been run and
 *  supabase/functions/razorpay is deployed with its secrets. */
export const CHECKOUT = false;

/** The Meta pixel's number and the GA4 measurement id ("G-…"). While both are
 *  empty the site has no trackers, and the privacy policy says so. */
export const META_PIXEL = "";
export const GA4 = "";
export const MEASURING = !!(META_PIXEL || GA4);
