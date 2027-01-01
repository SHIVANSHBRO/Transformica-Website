import { EyeOff, HandCoins, Radar, Trash2 } from "lucide-react";
import { Complaints, LegalContact, LegalPage } from "../components/LegalPage.jsx";
import { MeasureChoice } from "../components/Measure.jsx";
import { EMAIL } from "../lib/contact.js";
import { CHECKOUT, MEASURING } from "../lib/switches.js";

const APP_POLICY = "https://shivanshbro.github.io/transformica-admin/privacy.html";
const APP_DELETE = "https://shivanshbro.github.io/transformica-admin/delete-account.html";
const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

const SHORT = [
  { icon: HandCoins, title: "We never sell your information", body: "It's used to coach you, answer you and send your order, and for nothing else." },
  { icon: EyeOff, title: "Health conditions stay with you", body: "If you tick one in the fitness test or the calculator, it's never saved. It reaches a coach only if you send it." },
  MEASURING
    ? { icon: Radar, title: "Adverts are measured only if you agree", body: "Only on the challenge page and the page after paying. Never on the pages about health conditions." }
    : { icon: Radar, title: "No ad trackers here", body: "This website has no advertising pixels, no analytics scripts and no cookies." },
  { icon: Trash2, title: "You can have it deleted", body: `Write to ${EMAIL} to see, correct or delete what we hold about you.` },
];

const SECTIONS = [
  {
    id: "covers",
    title: "What this policy covers",
    body: (
      <>
        <p>
          This policy explains how Novablitz Smart Fitness Pvt Ltd ("Transformica", "we", "us") handles information on this
          website, in our coaching plans and when you order supplements.
        </p>
        <p>
          The Transformica app has <Out href={APP_POLICY}>its own privacy policy</Out>, because the app does more: it covers
          your logs, the cycle tracker and AI form scan.
        </p>
      </>
    ),
  },
  {
    id: "collect",
    title: "What we collect",
    body: (
      <>
        <h3>When you take the 2-minute fitness test</h3>
        <p>
          The test asks for your name and WhatsApp number at the end. We save them with your answers and your result: goal,
          gender, age, height, weight, food and exercise habits, sleep, stress, score and suggested plan. If you came from one
          of our ads, we also save which ad it was. A coach uses this to message you on WhatsApp about your result and our plans.
        </p>
        <p>
          If you're under 18, the test doesn't ask for your name or number and nothing is saved.
        </p>
        <p>
          If our database can't be reached at that moment, your details wait in your own browser for up to a week and are sent
          on your next visit.
        </p>
        <p>
          If you tick a health condition such as PCOS, thyroid or an injury, it's used on your screen to shape your result
          and is <strong>never saved</strong>. It reaches a coach only if you send your result on WhatsApp, and you can edit
          that message first.
        </p>
        <h3>When you use the protein calculator</h3>
        <p>
          Your numbers and the food on your tray stay in your own browser. They reach us only if you send them on WhatsApp.
        </p>
        <p>
          To download your meal plan as a PDF, you give us your name and WhatsApp number. We save them with your age, gender,
          height, weight, goal, diet, protein and calories, so a coach can message you about your plan. If you told the calculator
          that you're pregnant, breastfeeding or have kidney disease, that isn't saved, and neither are your goal and targets. The
          PDF itself is made in your browser, and we don't get a copy.
        </p>
        <h3>When you message or call us</h3>
        <p>Your name, number and whatever you choose to write or send, such as a question, a photo or a test result.</p>
        <h3>When you join a coaching plan</h3>
        <ul>
          <li>Your name, age, gender, city and contact details.</li>
          <li>Height, weight, measurements, food preferences, exercise history, sleep and activity.</li>
          <li>Medical history you choose to share and, on every plan except Lite, a blood report you send us.</li>
          <li>Progress photos, if you send them.</li>
          <li>
            If you join the 13-week challenge, a check-in photo with that day's newspaper, a photo of your weight on the scale
            and a photo every week.
          </li>
        </ul>
        <h3>When you buy something</h3>
        <p>
          Your delivery details and order. Payments go through payment companies, and we never see or store your full card
          details. If you pay for a plan on this website, you do it with Razorpay. Razorpay asks for your name, email and
          phone number, and shows them to us with your payment. If you took the fitness test just before, we fill in your name and
          number there so you don't have to type them again.
        </p>
        {CHECKOUT && (
          <p>
            To join the 13-week challenge on this website, you give us your name and WhatsApp number first. We save them with your order number, the
            amount, Razorpay's payment number, whether it was paid or refunded, and the advert you came from, if there was one. If you don't finish
            paying, a coach may message you once to ask if you need help.
          </p>
        )}
      </>
    ),
  },
  {
    id: "use",
    title: "How we use it",
    body: (
      <ul>
        <li>To write, deliver and adjust your diet and workout plan, and to coach you.</li>
        <li>To take payments, deliver orders, send service updates and answer you.</li>
        <li>To tell you about our plans and offers. You can stop these messages at any time.</li>
        <li>To message you on WhatsApp about your fitness test result or the meal plan you downloaded, and to improve both.</li>
        <li>To prevent fraud and misuse, and to follow the law.</li>
      </ul>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and tracking",
    body: (
      <>
        <p>
          {MEASURING ? "While a tab is open," : "This website doesn't use cookies, advertising pixels or analytics scripts. While a tab is open,"} your browser keeps
          a note of how far you'd scrolled on each page so the Back button works, and of the ad you came from, if there was
          one. Both disappear when you close the tab. The ad is sent to us only if you finish the fitness test{CHECKOUT ? ", join the challenge" : ""} or
          download a meal plan.
        </p>
        {MEASURING ? (
          <>
            <h3>Measuring our adverts</h3>
            <p>
              On the 13-week challenge page, and the page you see after paying, we ask if we may measure your visit. Until you say yes, nothing is
              loaded. If you say yes, the Meta pixel and Google Analytics set cookies and tell Meta and Google that you opened the page, saw the
              price, pressed Pay, paid, or messaged a coach. When you pay, our server tells them too, with the amount and the order number. We don't
              send them your name, phone number, weight, photos or anything about your health.
            </p>
            <p>These tools never run on any other page, so they can't see that you read about PCOS, thyroid or any other condition.</p>
            <MeasureChoice />
          </>
        ) : (
          <p>
            If we ever add a tool that measures visits or ads, we'll update this policy first and ask for your permission where
            the law requires it.
          </p>
        )}
      </>
    ),
  },
  {
    id: "sharing",
    title: "Who sees it",
    body: (
      <>
        <p>We don't sell your personal information. It's shared only with:</p>
        <ul>
          <li>
            <strong>Your coaching team</strong>, so they can plan for you.
          </li>
          <li>
            <strong>The doctor we consult for you</strong>, if you join the GLP-1 programme. This can be a specialist from outside our team, and they see your blood report and
            health history so they can decide on treatment.
          </li>
          <li>
            <strong>Companies that run services for us</strong>: website hosting (GitHub), our database (Supabase), WhatsApp,
            email, payments (Razorpay) and delivery{MEASURING ? ", and, if you agreed, Meta and Google for measuring our adverts" : ""}. They may only use it to provide that service. Like any web host, ours logs visitors'
            IP addresses to keep the site running and secure.
          </li>
          <li>
            <strong>Authorities</strong>, when the law or a court order requires it, or to protect someone's rights or safety.
          </li>
          <li>
            <strong>A new owner</strong>, if the business is merged or sold. This policy would still apply.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "photos",
    title: "Members' photos and reviews",
    body: (
      <p>
        Before-and-after photos and members' reviews appear on this website only with the member's written consent. A member can
        withdraw it at any time by writing to us, and we'll take the photo or review down.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>You can ask us to:</p>
        <ul>
          <li>show you the personal information we hold about you, or send you a copy;</li>
          <li>correct it or delete it;</li>
          <li>stop using it for marketing, or withdraw a consent you gave;</li>
          <li>look into a complaint.</li>
        </ul>
        <p>
          Write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a> and we'll reply within 30 days. If you aren't satisfied, you can
          complain to the data protection authority. For a fitness test result or a meal plan, tell us the WhatsApp number you gave and we'll
          find it. To stop our messages, reply "stop" on WhatsApp.
        </p>
        <p>
          To delete an app account, use the app itself or <Out href={APP_DELETE}>the account deletion page</Out>.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "How we protect it",
    body: (
      <p>
        We use encrypted connections (HTTPS), limit who on our team can open your records, and review our security. No system
        is completely secure, so if something goes wrong that affects you, we'll tell you as the law requires.
      </p>
    ),
  },
  {
    id: "keeping",
    title: "How long we keep it",
    body: (
      <p>
        We keep your information while you're a member and for a reasonable time afterwards, to meet legal duties, settle
        disputes and enforce our agreements. You can ask us to delete it sooner; we'll do so unless the law requires us to keep
        some of it.
      </p>
    ),
  },
  {
    id: "children",
    title: "Under 18s",
    body: (
      <p>
        Our services are for people aged 18 and over, and we don't knowingly collect information from anyone younger. If you
        think a child has sent us information, tell us and we'll delete it promptly.
      </p>
    ),
  },
  {
    id: "transfers",
    title: "Information outside India",
    body: (
      <p>
        Your information is primarily stored in India. Some of the companies listed in section 5 process data in other
        countries. Where they do, we take steps to see that it stays protected, through contracts and technical safeguards.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>If we change this policy, we'll update the date at the top. For a major change we'll also tell you on this website or by email.</p>,
  },
  { id: "complaints", title: "Complaints", body: <Complaints /> },
  {
    id: "contact",
    title: "Contact us",
    body: (
      <>
        <p>For any question about your privacy, or to use your rights:</p>
        <LegalContact />
      </>
    ),
  },
];

export default function Privacy() {
  return (
    <LegalPage
      title="Your privacy"
      intro="What we collect, why we need it and how to have it deleted, in plain words."
      updated="1 January 2027"
      short={SHORT}
      sections={SECTIONS}
    />
  );
}
