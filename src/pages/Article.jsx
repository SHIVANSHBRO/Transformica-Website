import { useEffect } from "react";
import { ArrowLeft, MessageCircle } from "lucide-react";
import articles, { load } from "virtual:articles";
import { Key } from "../components/Key.jsx";
import { TopicArt } from "../components/TopicArt.jsx";
import { nextReads, readableDate, topicName } from "../lib/articles.js";
import { whatsappLink } from "../lib/contact.js";
import { PageLink, setMeta, useRouter } from "../lib/router.jsx";
import { COLLECTIONS, PAGES, pathFor, routeFor } from "../lib/routes.js";
import { useItem } from "../lib/useItem.js";
import NotFound from "./NotFound.jsx";
import "../styles/articles.css";

/** Links inside the site move without reloading; others open on their own. */
function Go({ href, children }) {
  if (!href.startsWith("/"))
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  const [path, anchor] = href.split("#");
  const { page, slug } = routeFor(path);
  return page === "not-found" ? <a href={href}>{children}</a> : <PageLink to={page} slug={slug} anchor={anchor}>{children}</PageLink>;
}

const Text = ({ c }) =>
  c.map((x, i) => {
    if (typeof x === "string") return x;
    if (x.b) return <strong key={i}>{x.b}</strong>;
    if (x.i) return <em key={i}>{x.i}</em>;
    return (
      <Go key={i} href={x.href}>
        {x.a}
      </Go>
    );
  });

function Block({ b }) {
  switch (b.t) {
    case "h2":
      return <h2 id={b.id}>{b.text}</h2>;
    case "h3":
      return <h3>{b.text}</h3>;
    case "ul":
    case "ol": {
      const List = b.t;
      return (
        <List>
          {b.items.map((c, i) => (
            <li key={i}>
              <Text c={c} />
            </li>
          ))}
        </List>
      );
    }
    case "note":
      return (
        <aside className="ar-note">
          <Text c={b.c} />
        </aside>
      );
    case "table":
      return (
        <div className="ar-table" tabIndex={0} role="group" aria-label="Table">
          <table>
            <thead>
              <tr>
                {b.head.map((c, i) => (
                  <th key={i} scope="col">
                    <Text c={c} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, k) => (
                    <td key={k}>
                      <Text c={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return (
        <p>
          <Text c={b.c} />
        </p>
      );
  }
}

export default function Article() {
  const { slug } = useRouter();
  const a = useItem(load, slug);
  useEffect(() => {
    if (a) setMeta({ title: `${a.title} | Transformica`, description: a.summary, path: pathFor("article", slug), hidden: a.draft });
    else if (a === null) setMeta({ ...PAGES["not-found"], path: pathFor("article", slug) });
  }, [a, slug]);

  if (a === null) return <NotFound />;
  if (!a)
    return (
      <div className="tx-page-wait" role="status">
        <span aria-hidden="true" />
        <p className="tx-sr">Loading</p>
      </div>
    );
  const parts = a.blocks.filter((b) => b.t === "h2");
  const next = nextReads(articles, a);
  return (
    <article className="ar ar-one">
      <header className="ar-one__top">
        <div className="tx-wrap">
          <PageLink className="ar-back" to={COLLECTIONS.article.list}>
            <ArrowLeft size={18} aria-hidden="true" /> All articles
          </PageLink>
          <h1 className="tx-h1">{a.title}</h1>
          <p className="tx-lede">{a.summary}</p>
          <p className="ar-meta">
            <span>{topicName(a.topic)}</span>
            <time dateTime={a.date}>{readableDate(a.date)}</time>
            <span className="tx-num">{a.minutes} min read</span>
            {a.draft && <span className="ar-draft">Draft, only on this computer</span>}
          </p>
        </div>
      </header>
      <div className="tx-wrap ar-one__in">
        {parts.length > 1 && (
          <nav className="ar-toc" aria-labelledby="toc-t">
            <p id="toc-t">In this article</p>
            <ol>
              {parts.map((p) => (
                <li key={p.id}>
                  <a href={`#${p.id}`}>{p.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="ar-body">
          {a.blocks.map((b, i) => (
            <Block key={i} b={b} />
          ))}
          <div className="ar-ask">
            <p>
              <b>Want this worked out for you?</b> A coach can look at your day and tell you what to change first.
            </p>
            <Key href={whatsappLink(`Hi Transformica, I just read "${a.title}". Can a coach help me with this?`)} external>
              <MessageCircle size={19} aria-hidden="true" />
              Ask a coach
            </Key>
          </div>
          <p className="ar-fine">This is general information for adults and doesn't replace advice from your own doctor.</p>
        </div>
      </div>
      {next.length > 0 && (
        <section className="ar-next" aria-labelledby="next-t">
          <div className="tx-wrap">
            <h2 id="next-t" className="tx-h2">
              Read this next
            </h2>
            <ul>
              {next.map((x) => (
                <li key={x.slug}>
                  <TopicArt topic={x.topic} />
                  <h3>
                    <PageLink to="article" slug={x.slug}>
                      {x.title}
                    </PageLink>
                  </h3>
                  <p className="ar-meta">
                    <span>{topicName(x.topic)}</span>
                    <span className="tx-num">{x.minutes} min read</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
