import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { tapHaptic } from "../lib/haptics.js";
import { Pic } from "./AppIcon.jsx";
import { FEATURES } from "./features.js";
import "../styles/feature-list.css";

/** Everything else in the app, with its own pictures. On phones the first eight show, then the rest on a tap. */
export function FeatureList({ className = "" }) {
  const [all, setAll] = useState(false);
  return (
    <div className={`fl ${className}`} data-all={all || undefined}>
      <ul>
        {FEATURES.map(([pic, title, text]) => (
          <li key={title}>
            <span className="fl__pic">
              <Pic name={pic} size={30} />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
      <button type="button" className="fl__all" onClick={() => { tapHaptic(8); setAll(true); }}>
        Show all {FEATURES.length} features <ChevronDown size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
