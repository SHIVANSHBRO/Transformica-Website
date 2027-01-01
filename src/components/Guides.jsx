// A row of guides beside the page they belong with.
import articles from "virtual:articles";
import { Cover } from "./Cover.jsx";
import { GUIDES_FOR } from "../data/guides.js";
import { PageLink } from "../lib/router.jsx";
import "../styles/articles.css";

export function Guides({ page }) {
  const list = (GUIDES_FOR[page] ?? []).map((s) => articles.find((a) => a.slug === s)).filter(Boolean);
  if (!list.length) return null;
  return (
    <section className="ar-next ar-beside" aria-labelledby="guides-t">
      <div className="tx-wrap">
        <h2 id="guides-t" className="tx-h2">
          Free to read and use
        </h2>
        <ul>
          {list.map((a) => (
            <li key={a.slug}>
              <Cover a={a} />
              <h3>
                <PageLink to="article" slug={a.slug}>
                  {a.title}
                </PageLink>
              </h3>
              <p className="ar-sum">{a.summary}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
