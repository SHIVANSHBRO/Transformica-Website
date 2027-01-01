import { useEffect, useState } from "react";
import { PageLink } from "../lib/router.jsx";
import { choice, choose, isMeasured, measure, track } from "../lib/track.js";
import { Key } from "./Key.jsx";
import "../styles/measure.css";

/** On the pages that adverts lead to: asks before anything is measured, then
 *  reports the visit, the price being seen and messages to a coach. */
export function Measure({ page }) {
  const [asked, setAsked] = useState(() => choice());
  const [near, setNear] = useState(false);
  const mine = isMeasured(page);
  useEffect(() => measure(page), [page, asked]);

  // the question waits until they've had a first look
  useEffect(() => {
    if (!mine || asked) return undefined;
    const show = () => setNear(true);
    const t = window.setTimeout(show, 9000);
    const seen = () => window.scrollY > 160 && show();
    window.addEventListener("scroll", seen, { passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("scroll", seen);
    };
  }, [mine, asked]);

  useEffect(() => {
    if (!mine || asked !== "yes") return undefined;
    const price = document.querySelector(".cc-bib");
    const io =
      price &&
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting || e.boundingClientRect.top > 0) return; // not scrolled past yet
        track("ViewContent", { value: 2999 });
        io.disconnect();
      });
    io?.observe(price);
    const tap = (e) => e.target.closest?.('a[href^="https://wa.me"]') && track("Contact");
    document.addEventListener("click", tap);
    return () => {
      io?.disconnect();
      document.removeEventListener("click", tap);
    };
  }, [mine, asked, page]);

  if (!mine || asked || !near) return null;
  const answer = (a) => () => {
    choose(a);
    setAsked(a);
  };
  return (
    <aside className="tx-ask tx-on-ink" aria-label="Measuring our adverts">
      <p>
        <b>May we count this visit?</b> If you say yes, Meta and Google tell us which advert brought you here and whether you joined. It only runs on
        this page. <PageLink className="tx-link" to="privacy" anchor="cookies">Read more</PageLink>
      </p>
      <div>
        <Key size="sm" variant="light" onClick={answer("yes")}>Yes, that's fine</Key>
        <Key size="sm" variant="light" onClick={answer("no")}>No, thanks</Key>
      </div>
    </aside>
  );
}

/** On the privacy page: what this visitor chose, and a way to change it. */
export function MeasureChoice() {
  const [asked, setAsked] = useState(null);
  useEffect(() => setAsked(choice()), []);
  const change = () => {
    const next = asked === "yes" ? "no" : "yes";
    choose(next);
    setAsked(next);
  };
  return (
    <p>
      {asked === "yes" ? "You said yes." : asked === "no" ? "You said no, so nothing is measured." : "You haven't been asked yet, so nothing is measured."}{" "}
      {asked && (
        <button type="button" className="lg-change" onClick={change}>
          {asked === "yes" ? "Change to no" : "Change to yes"}
        </button>
      )}
    </p>
  );
}
