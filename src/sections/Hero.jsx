import { Suspense, lazy, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { canRun3D } from "../lib/capabilities.js";
import { whatsappLink } from "../lib/contact.js";
import { heroPoster } from "./heroPoster.js";

const HeroScene = lazy(() => import("../three/HeroScene.jsx"));

export function Hero() {
  const [load3D, setLoad3D] = useState(false);
  const [ready, setReady] = useState(false);

  // Start fetching the 3D only after the page has painted and the browser is idle.
  useEffect(() => {
    if (!canRun3D()) return undefined;
    const start = () => setLoad3D(true);
    if (new URLSearchParams(window.location.search).has("capture")) {
      start();
      return undefined;
    }
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(start, 700);
    return () => window.clearTimeout(id);
  }, []);

  const fallBack = () => {
    setLoad3D(false);
    setReady(false);
  };

  return (
    <section className="tx-hero tx-on-ink" aria-labelledby="hero-title">
      <div className="tx-hero__inner">
        <div className="tx-hero__copy">
          <h1 id="hero-title" className="tx-hero__title">
            Online fitness coaching, built for Indian kitchens and real life.
          </h1>
          <p className="tx-hero__lede">
            A real coach builds your meals and workouts around your food and your schedule, then checks in every week on
            WhatsApp and fixes what isn't working. The app keeps meals, water and steps in one place.
          </p>
          <div className="tx-hero__actions" id="hero-ctas">
            <Key size="lg" haptic to="fitness-test">
              Take the 2-minute test
            </Key>
            <Key size="lg" variant="ink" href={whatsappLink()} external>
              <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" />
              Talk to a coach
            </Key>
          </div>
          <p className="tx-hero__note">Free, and it takes two minutes.</p>
        </div>

        <div
          className="tx-hero__stage"
          role="img"
          aria-label="The Transformica app's Today screen on a phone, with the meal, water and move rings rising out of it"
        >
          {heroPoster && (
            <picture>
              <source media="(max-width: 999px)" srcSet={heroPoster.compact} />
              <img
                className="tx-hero__poster"
                src={heroPoster.wide}
                alt=""
                width={heroPoster.width}
                height={heroPoster.height}
                decoding="async"
                data-hidden={ready}
              />
            </picture>
          )}
          {load3D && (
            <div className="tx-hero__canvas" data-ready={ready}>
              <Suspense fallback={null}>
                <HeroScene onReady={() => setReady(true)} onFallback={fallBack} />
              </Suspense>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
