import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/sora";
import "@fontsource-variable/manrope";
import "./styles/base.css";
import "./styles/tx.css";
import "./styles/home.css";
import "./styles/footer.css";
import App from "./App.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
