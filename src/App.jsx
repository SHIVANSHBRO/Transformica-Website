import { Component, Suspense, lazy, useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { MobileActionBar, WhatsAppFab } from "./components/ActionBar.jsx";
import { Key } from "./components/Key.jsx";
import { SiteFooter } from "./components/SiteFooter.jsx";
import { SiteNav } from "./components/SiteNav.jsx";
import { rememberAd, retryLead } from "./lib/leads.js";
import { RouterProvider, useRouter } from "./lib/router.jsx";
import Home from "./pages/Home.jsx";

// Home ships with the site; every other page loads when it's opened.
const LOADERS = {
  app: () => import("./pages/AppPage.jsx"),
  supplements: () => import("./pages/Supplements.jsx"),
  about: () => import("./pages/About.jsx"),
  "fitness-test": () => import("./pages/FitnessTest.jsx"),
  pcos: () => import("./goals/Pcos.jsx"),
  thyroid: () => import("./goals/Thyroid.jsx"),
  "post-pregnancy": () => import("./goals/PostPregnancy.jsx"),
  wedding: () => import("./goals/Wedding.jsx"),
  "busy-professionals": () => import("./goals/Busy.jsx"),
  "protein-calculator": () => import("./pages/ProteinCalculator.jsx"),
  recipes: () => import("./pages/Recipes.jsx"),
  recipe: () => import("./pages/Recipe.jsx"),
  articles: () => import("./pages/Articles.jsx"),
  article: () => import("./pages/Article.jsx"),
  privacy: () => import("./pages/Privacy.jsx"),
  terms: () => import("./pages/Terms.jsx"),
  "admin-supplements": () => import("./pages/Admin.jsx"),
  "not-found": () => import("./pages/NotFound.jsx"),
};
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
  const Page = PAGES[page];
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
        </>
      )}
    </>
  );
}

export default function App() {
  useEffect(() => {
    rememberAd();
    retryLead();
  }, []);
  return (
    <RouterProvider>
      <Site />
    </RouterProvider>
  );
}
