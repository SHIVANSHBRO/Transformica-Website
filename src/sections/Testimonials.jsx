import { useState } from "react";
import { TESTIMONIALS } from "../data/testimonials.js";

const STAR = "M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z";

function Stars({ value }) {
  return (
    <span className="tx-stars" role="img" aria-label={`${value} out of 5 stars`}>
      <Row className="tx-stars__off" />
      <span className="tx-stars__on" style={{ width: `${(value / 5) * 100}%` }}>
        <Row />
      </span>
    </span>
  );
}

const Row = ({ className }) => (
  <svg className={className} width="100" height="20" viewBox="0 0 100 20" aria-hidden="true">
    {[0, 1, 2, 3, 4].map((i) => (
      <path key={i} d={STAR} transform={`translate(${i * 20} 0)`} fill="currentColor" />
    ))}
  </svg>
);

/** One member. On phones a long quote starts folded, with a button for the rest. */
function Quote({ t }) {
  const [open, setOpen] = useState(false);
  const textId = `quote-${t.id}`;
  // when the large line opens the quote, the text below carries on from it
  const opens = !!t.line && t.quote.startsWith(t.line);
  return (
    <li className={`tx-quote${t.line ? "" : " tx-quote--short"}`}>
      <figure>
        <figcaption className="tx-quote__who">
          <span className="tx-quote__name">
            {t.name}, <span className="tx-num">{t.age}</span>
          </span>
          <Stars value={t.stars} />
        </figcaption>
        {t.line ? (
          <blockquote>
            {/* a line from the middle is repeated in the text below, so it is read out only there */}
            <p className="tx-quote__line" aria-hidden={opens ? undefined : true}>
              {t.line}
            </p>
            <p id={textId} className="tx-quote__text" data-open={open || undefined}>
              {opens ? t.quote.slice(t.line.length).trim() : t.quote}
            </p>
          </blockquote>
        ) : (
          <blockquote className="tx-quote__line">{t.quote}</blockquote>
        )}
        {t.line && (
          <button type="button" className="tx-link tx-quote__more" aria-expanded={open} aria-controls={textId} onClick={() => setOpen(!open)}>
            {open ? "Show less" : "Read it all"}
            <span className="tx-visually-hidden"> from {t.name}</span>
          </button>
        )}
      </figure>
    </li>
  );
}

export function Testimonials() {
  return (
    <section id="testimonials" className="tx-sec tx-sec--white" aria-labelledby="quotes-title">
      <div className="tx-wrap">
        <header className="tx-head">
          <h2 id="quotes-title" className="tx-h2">
            In our members&apos; own words
          </h2>
          <p className="tx-lede">After a baby, before a wedding, between work trips: what changed for them, and how.</p>
        </header>
        <ul className="tx-quotes">
          {TESTIMONIALS.map((t) => (
            <Quote key={t.id} t={t} />
          ))}
        </ul>
      </div>
    </section>
  );
}
