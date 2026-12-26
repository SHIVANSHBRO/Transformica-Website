import { MessageCircle } from "lucide-react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { Key } from "../components/Key.jsx";
import { whatsappLink } from "../lib/contact.js";

export default function NotFound() {
  return (
    <section className="tx-lost tx-on-ink" aria-labelledby="lost-title">
      <AashaCharacter size={190} mode="wave" />
      <h1 id="lost-title" className="tx-h1">
        This page isn't here.
      </h1>
      <p className="tx-lede">The link may be old, or there's a typo in the address. These will get you moving again.</p>
      <div className="tx-lost__actions">
        <Key size="lg" to="home">
          Go to the home page
        </Key>
        <Key size="lg" variant="ink" href={whatsappLink()} external>
          <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
          Talk to a coach
        </Key>
      </div>
    </section>
  );
}
