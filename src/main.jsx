import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/sora";
import "@fontsource-variable/manrope";
import "./styles/base.css";
import "./styles/tx.css";
import "./styles/home.css";
import "./styles/footer.css";
import App from "./App.jsx";
import { prepare } from "./lib/pageLoaders.js";
import { routeFor } from "./lib/routes.js";

const root = document.getElementById("root");
const draw = () => {
  if (root.firstChild) root.dataset.shown = ""; // the entrances have played (tx.css)
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
};

// The file already shows this page's words (scripts/pages-plugin.mjs). They stay
// until its code is here, then the live page takes their place in one go. If the
// code can't load, the page says so itself.
const { page, slug } = routeFor(window.location.pathname);
prepare(page, slug).then(draw, draw);
