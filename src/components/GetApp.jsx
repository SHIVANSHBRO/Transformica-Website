import { MessageCircle } from "lucide-react";
import { Key } from "./Key.jsx";
import { APP_PUBLIC, PLAY_STORE_URL, whatsappLink } from "../lib/contact.js";
import playBadge from "../assets/brand/google-play-badge.png";
import playQr from "../assets/brand/play-qr.svg";

const ASK = "Hi Transformica, how do I get the app?";

/** The way to the app: the Play badge once its page is public, a coach until then. */
export function GetApp({ className = "", qr = false, variant = "ink" }) {
  if (!APP_PUBLIC)
    return (
      <div className={className}>
        <Key variant={variant} href={whatsappLink(ASK)} external>
          <MessageCircle size={19} className="tx-wa-glyph" aria-hidden="true" />
          Ask a coach for the app
        </Key>
      </div>
    );
  return (
    <div className={className}>
      <a className="tx-play" href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">
        <img src={playBadge} alt="Get it on Google Play" width="646" height="250" />
      </a>
      {qr && (
        <div className="ap-get__qr">
          <img src={playQr} alt="QR code for the Transformica app on Google Play" width="84" height="84" />
          <span>Scan with your phone's camera to install</span>
        </div>
      )}
    </div>
  );
}
