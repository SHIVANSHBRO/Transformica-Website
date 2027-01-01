import { RotateCcw, Stethoscope, TrendingUp, UserCheck } from "lucide-react";
import { Complaints, LegalContact, LegalPage } from "../components/LegalPage.jsx";
import { PageLink } from "../lib/router.jsx";
import { LEAST_KG, PLACES, PRIZES, WEEKS } from "../data/challenge.js";
import { CHALLENGE, rupees } from "../data/plans.js";

const SHORT = [
  { icon: UserCheck, title: "You need to be 18 or older", body: "Plans are personal: one plan is for one person." },
  { icon: Stethoscope, title: "Coaching isn't medical care", body: "Ask your doctor first if you have a condition, are pregnant or take medication." },
  { icon: RotateCcw, title: "7 days to change your mind", body: "On Pro, Pro Care and Pro Max, from the date of purchase. Lite and delivered supplements aren't refundable." },
  { icon: TrendingUp, title: "Results differ", body: "Members' photos show what they achieved. They aren't a promise of what you will." },
];

const SECTIONS = [
  {
    id: "accept",
    title: "Accepting these terms",
    body: (
      <p>
        By creating an account, subscribing to a plan, or otherwise using the Transformica website, mobile application or
        coaching services (together, the "Services"), you agree to these Terms, our{" "}
        <PageLink to="privacy">Privacy policy</PageLink> and any additional terms that apply to specific features. If you do
        not agree, please do not use the Services.
      </p>
    ),
  },
  {
    id: "eligibility",
    title: "Who can use Transformica",
    body: (
      <p>
        You must be at least 18 years old and able to form a legally binding contract under Indian law to use our Services. By
        using Transformica, you confirm you meet these requirements. Use by minors is strictly prohibited.
      </p>
    ),
  },
  {
    id: "health",
    title: "Health and medical disclaimer",
    body: (
      <>
        <p>
          Transformica provides general fitness, nutrition and lifestyle guidance.{" "}
          <strong>Our coaches and dietitians do not provide medical advice, diagnosis or treatment.</strong> They are fitness
          and nutrition professionals, not licensed medical doctors.
        </p>
        <p>
          In the <PageLink to="glp-1">GLP-1 programme</PageLink>, the specialist doctors we work with make the medical decisions and write any
          prescription after a consultation.
        </p>
        <p>
          You agree to consult a qualified healthcare professional before beginning any exercise or nutrition programme,
          especially if you have or suspect any medical condition, are pregnant, have recently given birth, or are taking
          medication. You assume all risks associated with physical exercise.
        </p>
        <p>
          By participating, you confirm that you are physically and mentally fit to undertake the activities prescribed and
          that you have obtained any necessary medical clearance.
        </p>
        <p>
          In the app, AI form scan, the cycle tracker and Aasha give general guidance from what the camera sees and what you
          log. They can be wrong. They are not medical devices, and the cycle tracker must not be used for contraception.
        </p>
      </>
    ),
  },
  {
    id: "results",
    title: "No guaranteed results",
    body: (
      <p>
        Individual results vary with genetics, adherence, lifestyle, medical history and many other factors. Testimonials and
        transformation photos shown on the Services represent individual experiences and do not guarantee similar outcomes for
        anyone else. Transformica makes no warranty about the level or speed of results you will achieve.
      </p>
    ),
  },
  {
    id: "billing",
    title: "Subscriptions, billing and refunds",
    body: (
      <>
        <ul>
          <li>Plan prices, durations and inclusions are shown when you buy and may change from time to time.</li>
          <li>Plans bought on this website are paid once, in full, through Razorpay. They don't renew by themselves.</li>
          <li>All payments are processed by third-party payment companies. By subscribing, you authorise the applicable charges.</li>
          <li>
            <strong>Money-back guarantee:</strong> Transformica Pro, Pro Care and Pro Max include a 7-day money-back guarantee from the
            date of purchase, which is the day you pay. Refund requests after 7 days will not be entertained. The guarantee does not cover the GLP-1
            programme or the 13-week challenge, which has <a href="#challenge">its own refund rule</a>. If the specialist decides against a GLP-1 for you, we move you to Transformica Pro and refund the
            difference in price.
          </li>
          <li>
            <strong>Blood tests:</strong> no plan includes blood tests. Where a plan includes analysis of your blood report, you
            get the tests done at a lab of your choice and pay the lab.
          </li>
          <li>Transformica Lite and supplement purchases are non-refundable once activated or delivered.</li>
          <li>Refunds are made to the original payment method within 7 to 14 business days of approval.</li>
        </ul>
        <p>
          <PageLink to="refunds">Cancellation and refunds</PageLink> explains all of this in plain words, and <PageLink to="delivery">Delivery</PageLink>{" "}
          says how each thing reaches you.
        </p>
        <p>Purchases made through Google Play are also subject to Google Play's own billing and refund terms.</p>
      </>
    ),
  },
  {
    id: "challenge",
    title: "The 13-week challenge",
    body: (
      <>
        <p>These rules apply to the challenge that runs from 10 January to 11 April 2027, on top of the rest of these terms.</p>
        <ul>
          <li>
            <strong>Joining:</strong> the fee is {rupees(CHALLENGE.price)}, paid once, and covers Transformica Pro for 3 months. There are {PLACES} places
            at this price, and after that the price is {rupees(CHALLENGE.next)}. Joining closes on 9 January 2027 at 11:59 pm, Indian time. You must be 18 or
            older, and you must send your first check-in photo between 3 and 9 January 2027. The challenge is meant for people with at least {LEAST_KG} kg
            to lose.
          </li>
          <li>
            <strong>Check-in photos:</strong> you hold that day's newspaper with the date easy to read, and your weight is visible in the
            same photo or in a second one. You weigh yourself in the morning, before food, in light clothes and on the same scale each time. Photos must come straight from a camera. Photos made or changed with AI, filters or editing apps aren't accepted.
          </li>
          <li>
            <strong>Getting the fee back:</strong> we refund the full {rupees(CHALLENGE.price)} if you meet both conditions. First, in every one of the {WEEKS} weeks you
            log your meals in the app on at least 6 days (on an iPhone, with your coach on WhatsApp until the iPhone app is out), complete and log the workouts your coach planned, and send your weight and a photo. Second, you lose
            at least {LEAST_KG} kg between your first and your final check-in. We check the records on 11 April 2027 and make the refund within 7 to 14
            working days after that.
          </li>
          <li>
            <strong>No 7-day guarantee:</strong> the 7-day money-back guarantee doesn't cover the challenge. If you don't meet the
            conditions above, the fee isn't refunded.
          </li>
          <li>
            <strong>Your health:</strong> don't starve yourself or cut down on water to reach a number. If you lose more than about 1.5 kg in a
            week, your coach checks how you're eating. We can pause or end your challenge if carrying on isn't safe for you. You keep your coach and your
            plan until your 3 months are over.
          </li>
          <li>
            <strong>Prizes:</strong> the three best transformations among women and the three best among men win
            supplement stacks worth {PRIZES.map((p) => rupees(p.worth)).join(" / ")} at MRP (first, second and third). To win one, you must have lost at least {LEAST_KG} kg between
            your first and your final check-in, and followed the photo rules. We announce the winners on 15 April 2027.
          </li>
          <li>
            <strong>How winners are chosen:</strong> we rank people by the percentage of their starting weight they lost between their first and final
            check-in. If two people are level, the change in their photos decides. Transformica's coaches are the judges, and their decision is final. Any
            tax due on a prize is dealt with as Indian law requires, and we tell the winner about it before they accept.
          </li>
          <li>
            <strong>Photo check:</strong> final photos go through a check on our server that looks for AI. If a photo was made or changed with AI, you
            lose the right to any prize. We may ask for the original file from your phone.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "conduct",
    title: "Your account and conduct",
    body: (
      <>
        <p>You are responsible for keeping your account details safe and for any activity under your account. You agree not to:</p>
        <ul>
          <li>share your account or plan with another person;</li>
          <li>resell, redistribute or commercially exploit our content;</li>
          <li>reverse-engineer, scrape or otherwise misuse the Services;</li>
          <li>submit false or misleading information;</li>
          <li>do anything that disrupts or harms the Services or other users.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ownership",
    title: "Intellectual property",
    body: (
      <p>
        All content on the Transformica website, in the app and in the programmes we deliver, including text, graphics, logos,
        video, plans and methodology, is the property of Novablitz Smart Fitness Pvt Ltd or its licensors and is protected by
        copyright and other applicable laws. You receive a limited, non-transferable licence to access and use the content
        solely for your personal, non-commercial use.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Limitation of liability",
    body: (
      <>
        <p>
          To the maximum extent permitted by law, Transformica, its founders, employees, coaches and partners shall not be
          liable for:
        </p>
        <ul>
          <li>
            any direct, indirect, incidental, special, consequential or punitive damages arising from your use of (or inability
            to use) the Services;
          </li>
          <li>
            personal injury, illness or death resulting from following any plan or recommendation, where you have failed to
            obtain medical clearance;
          </li>
          <li>loss of data, profits, goodwill or business opportunity;</li>
          <li>any acts of third parties, including supplement manufacturers, payment processors and connected services.</li>
        </ul>
        <p>
          Our aggregate liability for any claim arising out of or relating to the Services shall not exceed the amount you paid
          to Transformica in the three (3) months preceding the event giving rise to the claim.
        </p>
      </>
    ),
  },
  {
    id: "indemnity",
    title: "Indemnification",
    body: (
      <p>
        You agree to indemnify, defend and hold harmless Novablitz Smart Fitness Pvt Ltd and its representatives from any
        claims, damages, losses, liabilities and expenses (including reasonable legal fees) arising from your use of the
        Services, your violation of these Terms, or your infringement of any third-party right.
      </p>
    ),
  },
  {
    id: "third-parties",
    title: "Third-party services",
    body: (
      <p>
        The Services may contain links to third-party websites or work with third-party tools (for example WhatsApp, Google Play
        and payment companies). We are not responsible for the content, privacy practices or actions of any third party.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes and termination",
    body: (
      <p>
        We may modify or discontinue any part of the Services at any time without prior notice. We may suspend or terminate your
        access for any breach of these Terms or for any other reason at our sole discretion. Sections that by their nature
        should survive termination (including disclaimers, limitation of liability, indemnification and governing law) will
        continue to apply.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    body: (
      <p>
        These Terms are governed by the laws of India. Any dispute arising out of or relating to the Services or these Terms
        shall be subject to the exclusive jurisdiction of the courts located in Gautam Buddha Nagar (Noida), Uttar Pradesh,
        India. The parties shall first attempt to resolve disputes amicably through good-faith negotiation before pursuing legal
        proceedings.
      </p>
    ),
  },
  {
    id: "entire",
    title: "The whole agreement",
    body: (
      <p>
        If any provision of these Terms is found to be unenforceable, the remaining provisions shall continue in full force.
        These Terms, together with the Privacy policy, are the entire agreement between you and Transformica regarding the
        Services and supersede all prior understandings.
      </p>
    ),
  },
  { id: "complaints", title: "Complaints", body: <Complaints /> },
  { id: "contact", title: "Contact us", body: <LegalContact /> },
];

export default function Terms() {
  return (
    <LegalPage
      title="Terms and conditions"
      intro="The agreement between you and us when you use the website, the app or a coaching plan, or order supplements."
      updated="1 January 2027"
      short={SHORT}
      sections={SECTIONS}
    />
  );
}
