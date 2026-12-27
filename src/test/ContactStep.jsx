import { useEffect, useId, useState } from "react";
import { PageLink } from "../lib/router.jsx";
import { CODES, checkContact } from "./contact.js";

const RESULT_NOTE =
  "A Transformica coach will message you on WhatsApp about your result. We save your name, number and answers for that, never the health conditions you ticked, and we don't sell or share them. You can ask us to stop or delete them any time.";

/** Name and WhatsApp number. A field is checked when it's left, and its message
 *  goes away as soon as it's put right. `note` says what happens with them. */
export function ContactStep({ value, onChange, tried, note = RESULT_NOTE }) {
  const id = useId();
  const [left, setLeft] = useState({});
  const wrong = checkContact(value);
  const show = (k) => (tried || left[k]) && wrong[k];
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  // after "See my result" with something missing, go to it
  useEffect(() => {
    if (tried) document.getElementById(`${id}-${wrong.name ? "name" : "phone"}`)?.focus();
  }, [tried]); // eslint-disable-line react-hooks/exhaustive-deps
  const field = (k) => ({
    id: `${id}-${k}`,
    value: value[k],
    onChange: set(k),
    onBlur: () => value[k].trim() && setLeft((l) => ({ ...l, [k]: true })),
    "aria-invalid": !!show(k),
    "aria-describedby": show(k) ? `${id}-${k}-e` : undefined,
    required: true,
  });
  const error = (k) =>
    show(k) && (
      <p className="ft-field__e" id={`${id}-${k}-e`} role="alert">
        {wrong[k]}
      </p>
    );
  return (
    <div className="ft-contact">
      <div className="ft-field">
        <label htmlFor={`${id}-name`}>Your name</label>
        <input type="text" autoComplete="name" autoCapitalize="words" maxLength={60} {...field("name")} />
        {error("name")}
      </div>
      <div className="ft-field">
        <label htmlFor={`${id}-phone`}>WhatsApp number</label>
        <span className="ft-phone">
          <select aria-label="Country code" autoComplete="tel-country-code" value={value.code} onChange={set("code")}>
            {CODES.map((c) => (
              <option key={c.label} value={c.code}>
                {c.code ? `${c.label} ${c.code}` : c.label}
              </option>
            ))}
          </select>
          <span className="ft-phone__code tx-num" aria-hidden="true">
            {value.code || "+"}
          </span>
          <input type="tel" inputMode="tel" autoComplete={value.code ? "tel-national" : "tel"} maxLength={22} {...field("phone")} />
        </span>
        {error("phone")}
      </div>
      <p className="ft-contact__note">
        {note}{" "}
        <PageLink className="tx-link" to="privacy">
          Privacy
        </PageLink>
      </p>
    </div>
  );
}
