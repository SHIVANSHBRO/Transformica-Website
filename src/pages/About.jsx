import { useRef } from "react";
import { CalendarClock, LineChart, Lock, MapPin, MessageCircle, Plane, TestTube, UserCheck } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { whatsappLink } from "../lib/contact.js";
import markOnInk from "../assets/brand/ti-mark-on-ink.png";

// Written for the clients the owner most wants to reach: founders, CXOs,
// senior professionals and families abroad (questionnaire 80, C11–C15). No
// client or coach is named; the team is shown by what it does, the founder by
// his credentials. No "100% certified" claims (C12).

const PILLARS = [
  {
    icon: Lock,
    title: "Discretion by default",
    body: "Your name and photos are never used without your written consent. Your coach talks to you, not about you.",
  },
  {
    icon: Plane,
    title: "A plan that travels with you",
    body: "Business trips, time zones, hotel gyms and client dinners. Your coach rewrites the week around your calendar, wherever you are.",
  },
  {
    icon: TestTube,
    title: "Led by your blood work",
    body: "Pro and Pro Max start from your blood report, so the plan targets what your body actually needs.",
  },
  {
    icon: UserCheck,
    title: "One coach who knows you",
    body: "A dedicated coach who knows your history, backed by our nutrition experts. No call centre.",
  },
  {
    icon: CalendarClock,
    title: "On your schedule",
    body: "Quick check-ins on WhatsApp at times that suit you. Pro Max adds round-the-clock support.",
  },
  {
    icon: LineChart,
    title: "Progress you can see",
    body: "Weight, measurements and strength, tracked in the app, with your coach looking at it every week.",
  },
];

const NUMBERS = [
  { value: "2022", label: "coaching since" },
  { value: "5,000+", label: "members coached" },
  { value: "6+", label: "coaches and nutrition experts" },
  { value: "12 kg", label: "average loss, in about 12 weeks" },
];

const TIMELINE = [
  { year: "2022", title: "Founded in Noida", body: "Novablitz Smart Fitness started with one idea: coaching that fits real Indian lives, not textbook ones." },
  { year: "2023", title: "The first 500 members", body: "We grew through referrals alone." },
  { year: "2024", title: "The Transformica app", body: "Our own app for meals, water, steps and workouts, so coaching continues between check-ins." },
  { year: "2025", title: "5,000 members", body: "A team of 6+ coaches and nutrition experts, and supplements delivered across India." },
  { year: "2026", title: "Aasha and AI form check", body: "An AI coach in the app between check-ins, and live rep counting for every workout." },
];

const OFFICES = ["Noida Sector 132, Uttar Pradesh", "Sector 44, Gurugram, Haryana", "Ramghat Road, Aligarh, Uttar Pradesh"];

/** The promise, as a card that tilts toward the mouse. */
function PromiseCard() {
  const ref = useRef(null);
  const onMove = (e) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    ref.current.style.setProperty("--rx", `${((0.5 - y) * 8).toFixed(2)}deg`);
    ref.current.style.setProperty("--ry", `${((x - 0.5) * 10).toFixed(2)}deg`);
    ref.current.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    ref.current.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    ref.current.dataset.lit = "true";
  };
  const onLeave = () => {
    ref.current.style.setProperty("--rx", "0deg");
    ref.current.style.setProperty("--ry", "0deg");
    ref.current.dataset.lit = "false";
  };
  return (
    <div className="ab-promise-wrap">
      <figure className="ab-promise" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave}>
        <div className="ab-promise__top">
          <span>Our promise</span>
          <img src={markOnInk} alt="" width="40" height="30" />
        </div>
        <blockquote>Your name and photos are never used without your written consent.</blockquote>
        <figcaption>Not in ads, not on social media, not in case studies.</figcaption>
      </figure>
    </div>
  );
}

export default function About({ setPage }) {
  return (
    <div className="ab">
      {/* ─── opening ─── */}
      <header className="ab-hero tx-on-ink">
        <div className="tx-wrap ab-hero__inner">
          <div>
            <h1 className="tx-h1 ab-title">Private, personal coaching for demanding lives.</h1>
            <p className="tx-lede ab-lede">
              We coach founders, senior professionals and families living abroad who want real results without the noise: a
              plan built around their calendar, a coach who knows their history, and complete discretion.
            </p>
            <p className="ab-company">Novablitz Smart Fitness Pvt Ltd · Noida · since 2022</p>
          </div>
          <PromiseCard />
        </div>
      </header>

      {/* ─── how we work ─── */}
      <section className="tx-sec tx-sec--field" aria-labelledby="ab-how">
        <div className="tx-wrap">
          <header className="tx-head">
            <h2 id="ab-how" className="tx-h2">
              How we work with busy people.
            </h2>
            <p className="tx-lede">Premium isn't a lounge or a logo. It's a coach who fits around your life and keeps it private.</p>
          </header>
          <ul className="ab-pillars">
            {PILLARS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="ab-pillar">
                <span className="ab-pillar__icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <h3 className="ab-pillar__title">{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ─── founder and team ─── */}
      <section className="tx-sec tx-sec--white" aria-labelledby="ab-founder">
        <div className="tx-wrap ab-founder">
          <div className="ab-founder__mark" aria-hidden="true">
            <img src={markOnInk} alt="" width="120" height="90" />
            <span>Exercise science first</span>
          </div>
          <div>
            <h2 id="ab-founder" className="tx-h2">
              Built by an exercise scientist.
            </h2>
            <p className="ab-text">
              Our founder holds a Master's degree in Exercise Science and specialises in high-performance and lifestyle
              coaching. After years of training athletes and busy professionals one to one, he started Transformica to make
              that level of coaching available without the guesswork.
            </p>
            <ul className="ab-creds" aria-label="Founder's credentials">
              <li>MSc, Exercise Science</li>
              <li>High-performance coach</li>
              <li>Lifestyle coach</li>
            </ul>
            <p className="ab-text">
              Today we're a team of 6+ coaches and nutrition experts. Like our members, they stay private, but between them
              they cover fat loss, strength, PCOS and thyroid, and getting fit after pregnancy.
            </p>
          </div>
        </div>
        <div className="tx-wrap">
          <dl className="ab-numbers">
            {NUMBERS.map((n) => (
              <div key={n.label}>
                <dt>{n.label}</dt>
                <dd className="tx-num">{n.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ─── vision ─── */}
      <section className="tx-sec tx-sec--ink tx-on-ink ab-vision" aria-labelledby="ab-vision">
        <div className="tx-wrap">
          <h2 className="ab-vision__quote" id="ab-vision">
            To help every person reach their dream physique and peak performance.
          </h2>
          <p className="tx-lede ab-vision__mission">
            That's our vision. Our mission is personal, human-led coaching, backed by smart technology, so every member has
            a world-class coach in their pocket, whatever their starting point.
          </p>
        </div>
      </section>

      {/* ─── story ─── */}
      <section className="tx-sec tx-sec--field" aria-labelledby="ab-story">
        <div className="tx-wrap">
          <header className="tx-head">
            <h2 id="ab-story" className="tx-h2">
              Our story so far.
            </h2>
          </header>
          <ol className="ab-timeline">
            {TIMELINE.map((t, i) => (
              <li key={t.year}>
                <span className="ab-timeline__node" aria-hidden="true">
                  <svg width="34" height="34" viewBox="0 0 34 34">
                    <circle cx="17" cy="17" r="13" fill="none" stroke="#DCE1EE" strokeWidth="5" />
                    <circle
                      cx="17"
                      cy="17"
                      r="13"
                      fill="none"
                      stroke={i === TIMELINE.length - 1 ? "#2E5CF6" : "#17C98F"}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 13}
                      strokeDashoffset={2 * Math.PI * 13 * (1 - (i + 1) / TIMELINE.length)}
                      transform="rotate(-90 17 17)"
                    />
                  </svg>
                </span>
                <p className="ab-timeline__year tx-num">{t.year}</p>
                <h3 className="ab-timeline__title">{t.title}</h3>
                <p className="ab-timeline__body">{t.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ─── closing ─── */}
      <section className="tx-sec tx-sec--ink tx-on-ink ab-close" aria-labelledby="ab-close">
        <div className="tx-wrap ab-close__inner">
          <div>
            <h2 id="ab-close" className="tx-h2">
              Start with a private conversation.
            </h2>
            <p className="tx-lede">
              Tell us what you'd like to change. A coach replies on WhatsApp, and nothing you share is used without your
              consent.
            </p>
            <div className="ab-close__actions">
              <Key size="lg" href={whatsappLink("Hi Transformica, I'd like to talk to a coach privately.")} external>
                <MessageCircle size={20} aria-hidden="true" /> Talk to a coach
              </Key>
              <Key size="lg" variant="ink" haptic onClick={() => setPage("fitness-test")}>
                Take the 2-minute test
              </Key>
            </div>
          </div>
          <ul className="ab-offices" aria-label="Our offices">
            {OFFICES.map((o) => (
              <li key={o}>
                <MapPin size={17} aria-hidden="true" /> {o}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
