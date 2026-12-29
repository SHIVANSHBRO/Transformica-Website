import { CoachAasha } from "../sections/CoachAasha.jsx";
import { CycleHome } from "../sections/CycleHome.jsx";
import { Closing } from "../sections/Closing.jsx";
import { Faq } from "../sections/Faq.jsx";
import { FormScanHome } from "../sections/FormScanHome.jsx";
import { Goals } from "../sections/Goals.jsx";
import { Hero } from "../sections/Hero.jsx";
import { HowItWorks } from "../sections/HowItWorks.jsx";
import { Plans } from "../sections/Plans.jsx";
import { PriceStrip } from "../sections/PriceStrip.jsx";
import { Results } from "../sections/Results.jsx";
import { SupplementsTeaser } from "../sections/SupplementsTeaser.jsx";
import { Testimonials } from "../sections/Testimonials.jsx";

export default function Home() {
  return (
    <div className="tx-home">
      <Hero />
      <Results />
      <PriceStrip />
      <HowItWorks />
      <Goals />
      <FormScanHome />
      <CoachAasha />
      <CycleHome />
      <Testimonials />
      <Plans />
      <SupplementsTeaser />
      <Faq />
      <Closing />
    </div>
  );
}
