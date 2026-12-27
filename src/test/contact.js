// The last step of the fitness test: checking a name and a WhatsApp number.
export const CODES = [
  { code: "+91", label: "India" },
  { code: "+971", label: "UAE" },
  { code: "+1", label: "US, Canada" },
  { code: "+44", label: "UK" },
  { code: "+61", label: "Australia" },
  { code: "+65", label: "Singapore" },
  { code: "+966", label: "Saudi Arabia" },
  { code: "+974", label: "Qatar" },
  { code: "+968", label: "Oman" },
  { code: "+965", label: "Kuwait" },
  { code: "+973", label: "Bahrain" },
  { code: "+64", label: "New Zealand" },
  { code: "+60", label: "Malaysia" },
  { code: "+49", label: "Germany" },
  { code: "+977", label: "Nepal" },
  { code: "", label: "Another country" },
];

export const emptyContact = { name: "", code: "+91", phone: "" };

/** The full number with its country code, or null if it can't be right. */
export function fullNumber({ code, phone }) {
  const typed = phone.trim();
  let d = typed.replace(/\D/g, "");
  if (code === "+91") {
    // people also type 098…, 91 98… or +91 98…
    if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
    else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) && !/^(\d)\1+$/.test(d) ? `+91${d}` : null;
  }
  if (code) {
    if (typed.startsWith("+") && d.startsWith(code.slice(1))) d = d.slice(code.length - 1);
    d = d.replace(/^0+/, "");
  } else d = d.replace(/^00/, "");
  const all = code.slice(1) + d;
  return d.length >= (code ? 6 : 8) && all.length <= 15 && !all.startsWith("0") && !/^(\d)\1+$/.test(d) ? `+${all}` : null;
}

/** The number as people read it: +91 98765 43210. */
export function readableNumber(c) {
  const n = fullNumber(c) ?? "";
  if (c.code === "+91") return n.replace(/^(\+91)(\d{5})(\d{5})$/, "$1 $2 $3");
  return c.code ? n.replace(c.code, `${c.code} `) : n;
}

/** What to say about each field, or nothing when it's fine. */
export function checkContact(c) {
  const out = {};
  const name = c.name.trim();
  if (name.length < 2) out.name = "Add your name so your coach knows what to call you.";
  else if (name.length > 60 || !/\p{L}/u.test(name)) out.name = "Write your name in letters, up to 60 of them.";
  if (!c.phone.trim()) out.phone = "Add your WhatsApp number so your coach can reach you.";
  else if (!fullNumber(c))
    out.phone =
      c.code === "+91"
        ? "Check the number: Indian mobiles have 10 digits and start with 6, 7, 8 or 9."
        : c.code
          ? "Check the number. Leave out the country code, it's already added."
          : "Write the full number with its country code, for example +33 6 12 34 56 78.";
  return out;
}
export const contactOk = (c) => !Object.keys(checkContact(c)).length;
