// wa.me links need the full international number (country code, no "+").
// The legacy site used "9899901124" without the 91, which WhatsApp reads as a
// different (invalid) number.
export const WHATSAPP_NUMBER = "919899901124";

export const PHONES = ["+91 98999 01124", "+91 85954 32548"];
export const EMAIL = "support@transformica.in";

// The app's Play Store page. While APP_PUBLIC is false the site sends people to
// a coach instead of a page that says "not found". Set it to true once the
// address opens in a private window.
export const APP_PUBLIC = false;
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.transformica.app&pcampaignid=web_share";

export function whatsappLink(message = "Hi Transformica, I'd like to talk to a coach.") {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
