import { useEffect, useMemo, useState } from "react";
import { ArrowRight, MessageCircle, Search } from "lucide-react";
import articles from "virtual:articles";
import { Key } from "../components/Key.jsx";
import { Cover } from "../components/Cover.jsx";
import { ARTICLE_TOPICS } from "../data/recipeFilters.js";
import { whatsappLink } from "../lib/contact.js";
import { readableDate, topicName } from "../lib/articles.js";
import { PageLink, query } from "../lib/router.jsx";
import "../styles/articles.css";

const PAGE = 24;
const START = [
  { slug: "indian-diet-plan-for-weight-loss", label: "Weight loss: 7 days at 1,500 calories" },
  { slug: "pcos-diet-chart", label: "PCOS and PCOD: 7 days of meals" },
  { slug: "thyroid-diet-chart", label: "Thyroid: meals around your tablet" },
  { slug: "vegetarian-diet-for-muscle-gain", label: "Muscle: 130 g of protein, vegetarian" },
].filter((s) => articles.some((a) => a.slug === s.slug));

function Row({ a, lead }) {
  return (
    <article className={lead ? "ar-lead" : "ar-card"}>
      <Cover a={a} eager={lead} />
      <div>
        <p className="ar-meta">
          <span>{topicName(a.topic)}</span>
          <span className="tx-num">{a.minutes} min read</span>
          {a.draft && <span className="ar-draft">Draft</span>}
        </p>
        <h2 className={lead ? "tx-h2" : "tx-h3"}>
          <PageLink to="article" slug={a.slug}>
            {a.title}
          </PageLink>
        </h2>
        <p className="ar-sum">{a.summary}</p>
        {lead && (
          <time dateTime={a.date} className="ar-date">
            {readableDate(a.date)}
          </time>
        )}
      </div>
    </article>
  );
}

export default function Articles() {
  const topics = ARTICLE_TOPICS.filter((t) => articles.some((a) => a.topic === t.id));
  const [topic, setTopic] = useState(() => {
    const t = new URLSearchParams(query()).get("topic");
    return topics.some((x) => x.id === t) ? t : "";
  });
  const [q, setQ] = useState("");
  const [many, setMany] = useState(PAGE);
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return articles.filter((a) => (!topic || a.topic === topic) && words.every((w) => `${a.title} ${a.summary}`.toLowerCase().includes(w)));
  }, [topic, q]);
  useEffect(() => {
    const want = window.location.pathname + (topic ? `?topic=${topic}` : "");
    if (want !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, "", want);
    setMany(PAGE);
  }, [topic]);
  const [first, ...rest] = list;

  return (
    <div className="ar">
      <header className="ar-hero">
        <div className="tx-wrap ar-hero__in">
          <div>
            <h1 className="tx-h1">Indian diet charts and guides, with the numbers done.</h1>
            <p className="tx-lede">Weight loss, PCOS, thyroid, pregnancy and muscle. Each chart has its protein and calories worked out, and every health claim links to where it comes from.</p>
          </div>
          {START.length > 0 && (
            <nav className="ar-start" aria-labelledby="start-t">
              <p id="start-t">Start with a chart</p>
              <ul>
                {START.map((s) => (
                  <li key={s.slug}>
                    <PageLink to="article" slug={s.slug}>
                      {s.label}
                      <ArrowRight size={19} aria-hidden="true" />
                    </PageLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </header>
      {articles.length === 0 ? (
        <div className="tx-wrap ar-soon">
          <h2 className="tx-h2">We're writing the first ones.</h2>
          <p className="tx-lede">Have a question now? Ask a coach on WhatsApp. The good ones become articles.</p>
          <div>
            <Key size="lg" href={whatsappLink("Hi Transformica, I have a question about ")} external>
              <MessageCircle size={20} aria-hidden="true" />
              Ask a question
            </Key>
            <Key size="lg" variant="light" to="protein-calculator">
              Open the protein calculator
            </Key>
          </div>
        </div>
      ) : (
        <section className="tx-wrap ar-main" aria-label="Diet charts and guides">
          <div className="ar-tools">
            <div className="ar-topics" role="group" aria-label="Topic">
              {[{ id: "", label: "All" }, ...topics].map((t) => (
                <button key={t.id} type="button" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
            <label className="ar-search">
              <Search size={19} aria-hidden="true" />
              <span className="tx-sr">Search the guides</span>
              <input type="search" value={q} maxLength={60} placeholder="Search the guides" autoComplete="off" onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
          <p className="tx-sr" aria-live="polite">
            {list.length} {list.length === 1 ? "guide" : "guides"}
          </p>
          {first ? (
            <>
              <Row a={first} lead />
              {rest.length > 0 && (
                <ul className="ar-list">
                  {rest.slice(0, many).map((a) => (
                    <li key={a.slug}>
                      <Row a={a} />
                    </li>
                  ))}
                </ul>
              )}
              {rest.length > many && (
                <Key variant="light" onClick={() => setMany(many + PAGE)}>
                  Show more guides
                </Key>
              )}
            </>
          ) : (
            <p className="ar-none">
              Nothing on that yet.{" "}
              <a className="tx-link" href={whatsappLink(`Hi Transformica, I have a question about ${q.trim() || "food"}: `)} target="_blank" rel="noopener noreferrer">
                Ask a coach instead
              </a>
            </p>
          )}
        </section>
      )}
    </div>
  );
}
