import { useEffect, useRef, useState } from "react";
import { COMPANY, GRIEVANCE } from "../data/company.js";
import { EMAIL, PHONES } from "../lib/contact.js";
import "../styles/legal.css";

/**
 * A page of legal text that people can actually use: the short version first,
 * then a contents list that follows along, then the full wording.
 *
 * short:    [{ icon, title, body }]
 * sections: [{ id, title, body }]   (numbered here, so links can say "section 5")
 */
export function LegalPage({ title, intro, updated, short, sections }) {
  const [current, setCurrent] = useState(sections[0].id);
  const article = useRef(null);
  const contents = useRef(null);

  // the section being read is the last one whose heading has passed the top
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!article.current) return; // the page has just been left
      const line = window.innerHeight * 0.3;
      let id = sections[0].id;
      article.current.querySelectorAll("section[id]").forEach((el) => {
        if (el.getBoundingClientRect().top <= line) id = el.id;
      });
      const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setCurrent(end ? sections[sections.length - 1].id : id);
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [sections]);

  const jump = (e) => {
    const id = e.currentTarget.hash.slice(1);
    e.preventDefault();
    if (contents.current) contents.current.open = false;
    const el = document.getElementById(id);
    window.history.replaceState(window.history.state, "", `#${id}`);
    requestAnimationFrame(() => {
      el.scrollIntoView({ block: "start" });
      el.querySelector("h2").focus({ preventScroll: true });
    });
  };
  const list = (
    <ol className="lg-toc__list">
      {sections.map((s, i) => (
        <li key={s.id}>
          <a href={`#${s.id}`} onClick={jump} aria-current={current === s.id ? "true" : undefined}>
            <span className="tx-num">{i + 1}</span>
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="lg">
      <header className="lg-top tx-on-ink">
        <div className="lg-top__in">
          <h1 className="tx-h1">{title}</h1>
          <p className="tx-lede">{intro}</p>
          <p className="lg-date">Last updated {updated}</p>
          <h2 className="lg-short__title">The short version</h2>
          <ul className="lg-short">
            {short.map(({ icon: Icon, title: t, body }) => (
              <li key={t}>
                <span className="lg-short__icon">
                  <Icon size={21} aria-hidden="true" />
                </span>
                <b>{t}</b>
                <p>{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </header>

      <div className="lg-body">
        <nav className="lg-toc" aria-label="Contents">
          <p className="lg-toc__title">On this page</p>
          {list}
        </nav>
        <details className="lg-toc-sm" ref={contents}>
          <summary>On this page</summary>
          {list}
        </details>
        <article className="lg-text" ref={article}>
          {sections.map((s, i) => (
            <section key={s.id} id={s.id}>
              <h2 tabIndex={-1}>
                <span className="tx-num">{i + 1}.</span> {s.title}
              </h2>
              {s.body}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}

export function LegalContact() {
  return (
    <address className="lg-contact">
      <b>{COMPANY}</b>
      <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
      <span>
        {PHONES.map((p, i) => (
          <span key={p}>
            {i > 0 && ", "}
            <a className="tx-num" href={`tel:${p.replace(/\s/g, "")}`}>
              {p}
            </a>
          </span>
        ))}
      </span>
      <span>Office: Sector 132, Noida, Uttar Pradesh, India</span>
    </address>
  );
}

/** Who to write to when something hasn't been put right. */
export function Complaints() {
  return (
    <>
      <p>
        Tell your coach first, or write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. If that doesn't settle it, write to our grievance officer. We reply
        within 48 hours, and settle complaints within a month of getting them.
      </p>
      <address className="lg-contact">
        <b>{GRIEVANCE.name}, grievance officer</b>
        <span>
          {GRIEVANCE.role}, {COMPANY}
        </span>
        <a href={`mailto:${EMAIL}?subject=${encodeURIComponent("Complaint for the grievance officer")}`}>{EMAIL}</a>
        <a className="tx-num" href={`tel:${PHONES[0].replace(/\s/g, "")}`}>
          {PHONES[0]}
        </a>
      </address>
    </>
  );
}
