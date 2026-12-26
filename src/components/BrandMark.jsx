import markOnInk from "../assets/brand/ti-mark-on-ink.png";
import markOnLight from "../assets/brand/ti-mark-on-light.png";
import { PageLink } from "../lib/router.jsx";

/** The "Ti" mark with the wordmark set in Sora, as a home link. */
export function BrandMark({ onInk = true, className = "", ...rest }) {
  return (
    <PageLink to="home" className={`tx-brand ${className}`} aria-label="Transformica, home" aria-current={undefined} {...rest}>
      <img src={onInk ? markOnInk : markOnLight} alt="" width="34" height="25" />
      <span className="tx-brand__word" aria-hidden="true">Transformica</span>
    </PageLink>
  );
}
