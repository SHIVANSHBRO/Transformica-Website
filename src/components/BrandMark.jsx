import markOnInk from "../assets/brand/ti-mark-on-ink.png";
import markOnLight from "../assets/brand/ti-mark-on-light.png";

/** The "Ti" mark with the wordmark set in Sora, as a home link. */
export function BrandMark({ onInk = true, onClick, className = "" }) {
  return (
    <button type="button" className={`tx-brand ${className}`} onClick={onClick} aria-label="Transformica, home">
      <img src={onInk ? markOnInk : markOnLight} alt="" width="34" height="25" />
      <span className="tx-brand__word" aria-hidden="true">Transformica</span>
    </button>
  );
}
