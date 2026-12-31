import { useId, useState } from "react";
import { MessageCircle, Plus } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { FITNESS_FAQS, TRANSFORMICA_FAQS } from "../data/faqs.js";
import { whatsappLink } from "../lib/contact.js";

const FITNESS_PREVIEW = 5;

function FaqRow({ item, open, onToggle, hidden, as: Heading = "h4" }) {
  const id = useId();
  return (
    <li className="tx-faq-row" data-open={open} hidden={hidden}>
      <Heading className="tx-faq-row__q">
        <button
          type="button"
          className="tx-faq-row__btn"
          aria-expanded={open}
          aria-controls={`${id}-a`}
          id={`${id}-q`}
          onClick={onToggle}
        >
          <span>{item.q}</span>
          <Plus size={20} className="tx-faq-row__icon" aria-hidden="true" />
        </button>
      </Heading>
      <div className="tx-faq-row__a" id={`${id}-a`} role="region" aria-labelledby={`${id}-q`} hidden={!open}>
        <p>{item.a}</p>
        {item.from && (
          <p className="tx-faq-row__from">
            {item.from.length > 1 ? "Sources" : "Source"}:{" "}
            {item.from.map(([label, url], i) => (
              <span key={url}>
                {i > 0 && ", "}
                <a className="tx-link" href={url} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}

/** What search engines read the questions from. */
const FaqLd = ({ items }) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{
      __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      }),
    }}
  />
);

/** A plain list of questions, for other pages. */
export function FaqList({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <>
      <ul className="tx-faq-list">
        {items.map((item, i) => (
          <FaqRow key={item.q} item={item} as="h3" open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
        ))}
      </ul>
      <FaqLd items={items} />
    </>
  );
}

function FaqGroup({ title, items, preview }) {
  const [open, setOpen] = useState(() => new Set(preview == null ? [0] : []));
  const [showAll, setShowAll] = useState(preview == null);
  const toggle = (i) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  return (
    <div className="tx-faq-group">
      <h3 className="tx-h3 tx-faq-group__title">{title}</h3>
      <ul className="tx-faq-list">
        {items.map((item, i) => (
          <FaqRow
            key={item.q}
            item={item}
            open={open.has(i)}
            onToggle={() => toggle(i)}
            hidden={!showAll && i >= preview}
          />
        ))}
      </ul>
      {!showAll && (
        <button type="button" className="tx-faq-more" onClick={() => setShowAll(true)}>
          Show all {items.length} questions
        </button>
      )}
    </div>
  );
}

export function Faq() {
  const all = [...TRANSFORMICA_FAQS, ...FITNESS_FAQS];
  return (
    <section id="faq" className="tx-sec tx-sec--field" aria-labelledby="faq-title">
      <div className="tx-wrap tx-faq">
        <div className="tx-faq__side">
          <h2 id="faq-title" className="tx-h2">
            Questions, answered.
          </h2>
          <p className="tx-lede">Still unsure about something? Ask on WhatsApp and a real person replies.</p>
          <Key variant="light" href={whatsappLink("Hi Transformica, I have a question.")} external>
            <MessageCircle size={18} className="tx-wa-glyph" aria-hidden="true" />
            Ask a question
          </Key>
        </div>
        <div className="tx-faq__lists">
          <FaqGroup title="About Transformica" items={TRANSFORMICA_FAQS} />
          <FaqGroup title="Fitness questions" items={FITNESS_FAQS} preview={FITNESS_PREVIEW} />
        </div>
      </div>
      <FaqLd items={all} />
    </section>
  );
}
