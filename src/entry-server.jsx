// Draws a page without a browser. The build uses it to put every page's words
// into its own file, for search engines, AI tools and slow connections.
import { renderToString } from "react-dom/server";
import App from "./App.jsx";
import { prepare } from "./lib/pageLoaders.js";
import { routeFor } from "./lib/routes.js";

export async function render(pathname) {
  const { page, slug } = routeFor(pathname);
  await prepare(page, slug);
  return renderToString(<App at={pathname} />);
}
