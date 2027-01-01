import { Component, Suspense, lazy, useEffect, useLayoutEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { MobileActionBar, WhatsAppFab } from "./components/ActionBar.jsx";
import { Key } from "./components/Key.jsx";
import { SiteFooter } from "./components/SiteFooter.jsx";
import { SiteNav } from "./components/SiteNav.jsx";
import { MEASURING } from "./lib/switches.js";
import { rememberAd, retryLead } from "./lib/leads.js";
import { LOADERS, prepared } from "./lib/pageLoaders.js";
import { RouterProvider, useRouter } from "./lib/router.jsx";
import Home from "./pages/Home.jsx";

const Measure = MEASURING ? lazy(() => import("./components/Measure.jsx").then((m) => ({ default: m.Measure }))) : null;
const PAGES = { home: Home, ...Object.fromEntries(Object.entries(LOADERS).map(([id, load]) => [id, lazy(load)])) };

/** If a page can't load (the connection dropped, or a new version went live
 *  while the site was open), say so instead of leaving a blank screen. */
class PageGuard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(prev) {
    if (prev.page !== this.props.page && this.state.failed) this.setState({ failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="tx-lost tx-on-ink" role="alert">
        <h1 className="tx-h2">This page didn't load.</h1>
        <p className="tx-lede">Check your connection and try again.</p>
        <Key size="lg" onClick={() => window.location.reload()}>
          <RotateCcw size={18} aria-hidden="true" /> Try again
        </Key>
      </section>
    );
  }
}

function Site() {
  const { page } = useRouter();
  const [first] = useState(page); // its code came before anything was drawn
  const Page = (page === first && prepared(page)) || PAGES[page];
  // once they leave the page they came to, pages open with their own small entrances again
  useLayoutEffect(() => {
    if (page !== first) delete document.getElementById("root").dataset.shown;
  }, [page, first]);
  const bare = page === "admin-supplements"; // the shop admin has its own header and no footer

  return (
    <>
      {!bare && <SiteNav page={page} />}
      <main id="main" tabIndex={-1}>
        <PageGuard page={page}>
          <Suspense
            fallback={
              <div className="tx-page-wait" role="status">
                <span aria-hidden="true" />
                <p className="tx-sr">Loading</p>
              </div>
            }
          >
            <Page />
          </Suspense>
        </PageGuard>
      </main>
      {!bare && (
        <>
          <SiteFooter />
          <WhatsAppFab page={page} />
          <MobileActionBar page={page} />
          {Measure && (
            <Suspense fallback={null}>
              <Measure page={page} />
            </Suspense>
          )}
        </>
      )}
    </>
  );
}

/** `at`: the address to draw when there's no browser (src/entry-server.jsx). */
export default function App({ at }) {
  useEffect(() => {
    rememberAd();
    retryLead();
  }, []);
  return (
    <RouterProvider at={at}>
      <Site />
    </RouterProvider>
  );
}
