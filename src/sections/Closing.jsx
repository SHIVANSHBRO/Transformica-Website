import { MessageCircle } from "lucide-react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { Key } from "../components/Key.jsx";
import { PLAY_STORE_URL, whatsappLink } from "../lib/contact.js";
import playBadge from "../assets/brand/google-play-badge.png";

export function Closing() {
  return (
    <section className="tx-sec tx-sec--ink tx-on-ink tx-closing" aria-labelledby="closing-title">
      <div className="tx-wrap tx-closing__inner">
        <AashaCharacter size={170} mode="wave" className="tx-closing__figure" />
        <h2 id="closing-title" className="tx-h2">
          Start with the test.
        </h2>
        <p className="tx-lede">
          Free, and it takes two minutes. You'll see your fitness level and the plan that fits you, and a coach is a message
          away if you want one.
        </p>
        <div className="tx-closing__actions">
          <Key size="lg" haptic to="fitness-test">
            Take the 2-minute test
          </Key>
          <Key size="lg" variant="ink" href={whatsappLink()} external>
            <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
            Talk to a coach
          </Key>
        </div>
        <div className="tx-closing__app">
          <p>Track meals, water and steps with the Transformica app.</p>
          <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className="tx-play">
            <img src={playBadge} alt="Get it on Google Play" width="646" height="250" />
          </a>
        </div>
      </div>
    </section>
  );
}
