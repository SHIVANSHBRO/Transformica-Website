import { ArrowRight } from "lucide-react";
import busy from "../assets/goals/small/busy.webp";
import pcos from "../assets/goals/small/pcos.webp";
import glp from "../assets/goals/small/glp-1.webp";
import injury from "../assets/goals/small/injury-rehab.webp";
import muscle from "../assets/goals/small/building-muscle.webp";
import baby from "../assets/goals/small/post-pregnancy.webp";
import thyroid from "../assets/goals/small/thyroid.webp";
import wedding from "../assets/goals/small/wedding.webp";
import { FoodArt } from "../components/FoodArt.jsx";
import { PageLink } from "../lib/router.jsx";
import "../styles/goals-home.css";

const DOORS = [
  { page: "pcos", img: pcos, title: "PCOS or PCOD", note: "Steady your insulin with food and strength. No banned foods." },
  { page: "thyroid", img: thyroid, title: "Slow thyroid", note: "What it changes, what it doesn't, and what to do once your levels are steady." },
  { page: "post-pregnancy", img: baby, title: "After pregnancy", note: "Heal, get strong, then lose fat." },
  { page: "wedding", img: wedding, title: "Your wedding", note: "A plan counted back from the date." },
  { page: "busy-professionals", img: busy, title: "No spare time", note: "Three hours out of your 168." },
  { page: "building-muscle", img: muscle, title: "Building muscle", note: "Twelve weeks of growth, seen from inside." },
  { page: "injury-rehab", img: injury, title: "Injury rehabilitation", note: "Strength back, one joint and one step at a time." },
  { page: "glp-1", img: glp, title: "GLP-1 programme", note: "Blood tests first. Then a doctor decides if you need it." },
];

/** Doors to the goal pages, and a strip to the protein calculator. */
export function Goals() {
  return (
    <section id="goals" className="tx-sec tx-sec--field" aria-labelledby="goals-title">
      <div className="tx-wrap">
        <header className="tx-head">
          <h2 id="goals-title" className="tx-h2">
            Is one of these you?
          </h2>
          <p className="tx-lede">A general plan falls short here. Each page shows how we'd approach it, with the research behind it.</p>
        </header>
        <ul className="hg">
          {DOORS.map((d) => (
            <li key={d.page} className={`hg__door hg__door--${d.page}`}>
              <img src={d.img} alt="" loading="lazy" decoding="async" />
              <div>
                <h3 className="tx-h3">
                  <PageLink to={d.page}>{d.title}</PageLink>
                </h3>
                <p>{d.note}</p>
              </div>
              <ArrowRight className="hg__go" size={22} aria-hidden="true" />
            </li>
          ))}
        </ul>
        <PageLink className="hg-calc" to="protein-calculator">
          <span className="hg-calc__art" aria-hidden="true">
            {[["roti"], ["bowl", "#E8B93C"], ["cubes", "#FFF8E6"], ["egg"]].map((a) => (
              <FoodArt key={a[0]} art={a} size={58} />
            ))}
          </span>
          <span>
            <b>How much protein do you need?</b>
            <span>Find your number, then add up your day in rotis and katoris.</span>
          </span>
          <ArrowRight size={22} aria-hidden="true" />
        </PageLink>
      </div>
    </section>
  );
}
