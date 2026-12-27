import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Search } from "lucide-react";
import articles from "virtual:articles";
import { Key } from "../components/Key.jsx";
import { TopicArt } from "../components/TopicArt.jsx";
import { ARTICLE_TOPICS } from "../data/recipeFilters.js";
import { whatsappLink } from "../lib/contact.js";
import { readableDate, topicName } from "../lib/articles.js";
import { PageLink } from "../lib/router.jsx";
import "../styles/articles.css";

const PAGE = 20;

function Row({ a, lead }) {
  return (
    <article className={lead ? "ar-lead" : "ar-row"}>
      <TopicArt topic={a.topic} />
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
    const t = new URLSearchParams(window.location.search).get("topic");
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
        <div className="tx-wrap">
          <h1 className="tx-h1">Clear answers on food, fat loss and training.</h1>
          <p className="tx-lede">Short reads for Indian kitchens and busy weeks. Every health claim links to where it comes from.</p>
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
        <section className="tx-wrap ar-main" aria-label="Articles">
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
              <span className="tx-sr">Search articles</span>
              <input type="search" value={q} maxLength={60} placeholder="Search articles" autoComplete="off" onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
          <p className="tx-sr" aria-live="polite">
            {list.length} {list.length === 1 ? "article" : "articles"}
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
                  Show more articles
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
