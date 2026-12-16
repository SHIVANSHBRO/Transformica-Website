import { Fragment, useEffect, useRef, useState } from "react";
import { Dumbbell, Lock, MapPin, MessageCircle, Plane, Salad, Smartphone, TestTube, UserCheck } from "lucide-react";
import { AashaCharacter } from "../components/AashaCharacter.jsx";
import { Key } from "../components/Key.jsx";
import { goToLink, NAV_LINKS } from "../components/SiteNav.jsx";
import { COACHES, COMPANY, MEMBERS, OFFICES } from "../data/company.js";
import { RESULTS } from "../data/results.js";
import { prefersReducedMotion } from "../lib/capabilities.js";
import { whatsappLink } from "../lib/contact.js";
import { useNearViewport } from "../lib/useNearViewport.js";
import markOnInk from "../assets/brand/ti-mark-on-ink.png";

// Written for the clients the owner most wants to reach: founders, CXOs,
// senior professionals and families abroad (questionnaire 80, C11–C15). No
// client or coach is named; the team is shown by what it does, the founder by
// his credentials. No "100% certified" claims (C12). No founding year and no
// timeline (owner, 2026-12-16): the page leads with members helped and the team.
// The member photos are the ones cleared for public use (data/results.js),
// shown without names.

const STATS = [
  { value: MEMBERS, label: "members coached" },
  { value: COACHES, label: "coaches and nutrition experts" },
  { value: "12 kg", label: "average loss, in about 12 weeks" },
  { value: "4.5 / 5", label: "rating in our member survey" },
];

const SPECIALISMS = ["Fat loss", "Strength", "PCOS and thyroid", "After pregnancy", "Indian nutrition"];

const CORNER = [
  { id: "coach", icon: UserCheck, title: "Your coach", body: "One dedicated coach writes your plan and changes it every week, from your check-ins." },
  { id: "food", icon: Salad, title: "Nutrition experts", body: "Indian meal plans built around the food you already eat, not imported diet food." },
  { id: "aasha", icon: null, title: "Aasha, AI coach", body: "On Pro and Pro Max, Aasha answers from your own logs at any hour and passes anything important to your coach." },
  { id: "app", icon: Smartphone, title: "The app", body: "Meals, water, steps and workouts in one place, so your coach sees the whole week." },
  { id: "blood", icon: TestTube, title: "Your blood work", body: "On Pro and Pro Max, your blood report shapes the plan from the first week." },
];

const VISION = "To help every person reach their dream physique and peak performance.";

const kg = (n) => `${n} kg`;
/** The card's caption, without the member's name. */
function proofLine(r) {
  const head = r.before != null ? `${kg(r.before)} → ${kg(r.after)}` : r.lost != null ? `${r.approx ? "About " : ""}${kg(r.lost)} lost` : "Before and after";
  return [head, r.period ?? r.note].filter(Boolean).join(" · ");
}

/** True once the element has scrolled into view. */
function useSeen(margin = "-12% 0px") {
  const ref = useRef(null);
  return [ref, useNearViewport(ref, margin)];
}

/** A headline number that counts up when it comes into view. */
function CountUp({ value, on }) {
  const m = value.match(/^([\d,.]+)(.*)$/);
  const target = m ? parseFloat(m[1].replace(/,/g, "")) : 0;
  const decimals = m && m[1].includes(".") ? m[1].split(".")[1].length : 0;
  const grouped = !!m && m[1].includes(",");
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!on || !m) return undefined;
    if (prefersReducedMotion()) {
      setShown(target);
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 1500);
      setShown(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, target]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return value;
  const text = decimals ? shown.toFixed(decimals) : grouped ? Math.round(shown).toLocaleString("en-IN") : String(Math.round(shown));
  return (
    <>
      <span aria-hidden="true">
        {text}
        {m[2]}
      </span>
      <span className="tx-visually-hidden">{value}</span>
    </>
  );
}

/** The members' before/after photos as a fanned stack that deals itself. */
function ProofStack({ onSeeAll }) {
  const [front, setFront] = useState(0);
  const [hold, setHold] = useState(false);
  const n = RESULTS.length;
  useEffect(() => {
    if (hold || prefersReducedMotion()) return undefined;
    const id = window.setInterval(() => setFront((f) => (f + 1) % n), 3400);
    return () => window.clearInterval(id);
  }, [hold, n]);
  return (
    <figure className="ab-proof" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
      <div className="ab-proof__stack" data-spread={hold || undefined}>
        {RESULTS.map((r, i) => {
          const pos = (i - front + n) % n;
          return (
            <button
              key={r.id}
              type="button"
              className="ab-proof__card"
              data-pos={pos}
              style={{ zIndex: n - pos }}
              aria-label={`Show the before and after photo: ${proofLine(r)}`}
              aria-pressed={pos === 0}
              onClick={() => setFront(i)}
              onFocus={() => setHold(true)}
              onBlur={() => setHold(false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              <span className="ab-proof__photo" style={{ backgroundImage: `url(${r.src})` }} />
              <span className="ab-proof__tags" aria-hidden="true">
                <span>Before</span>
                <span>After</span>
              </span>
              <span className="ab-proof__line tx-num">{proofLine(r)}</span>
              <span className="tx-ba__mark" aria-hidden="true">
                transformica.in
              </span>
            </button>
          );
        })}
      </div>
      <figcaption className="ab-proof__cap">
        Real members, shared with their written consent.{" "}
        <button type="button" className="tx-link ab-link" onClick={onSeeAll}>
          Compare their photos
        </button>
      </figcaption>
    </figure>
  );
}

/** You in the middle, and everyone working with you around you. */
function Corner() {
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const [box, seen] = useSeen();
  useEffect(() => {
    if (touched || !seen || prefersReducedMotion()) return undefined;
    const id = window.setInterval(() => setActive((a) => (a + 1) % CORNER.length), 2800);
    return () => window.clearInterval(id);
  }, [touched, seen]);
  const pick = (i) => {
    setTouched(true);
    setActive(i);
  };
  const at = (i) => {
    const a = ((-90 + (360 / CORNER.length) * i) * Math.PI) / 180;
    return { x: 50 + Math.cos(a) * 39, y: 50 + Math.sin(a) * 39 };
  };
  const item = CORNER[active];
  return (
    <div className="ab-corner" ref={box} data-seen={seen || undefined}>
      <div className="ab-orbit">
        <svg viewBox="0 0 100 100" className="ab-orbit__lines" aria-hidden="true">
          <circle cx="50" cy="50" r="39" className="ab-orbit__ring" />
          <circle cx="50" cy="50" r="24" className="ab-orbit__ring ab-orbit__ring--in" />
          {CORNER.map((c, i) => {
            const p = at(i);
            return <line key={c.id} x1={p.x} y1={p.y} x2="50" y2="50" className="ab-orbit__link" data-on={i === active || undefined} />;
          })}
        </svg>
        <div className="ab-orbit__you" aria-hidden="true">
          <span>You</span>
        </div>
        {CORNER.map((c, i) => {
          const p = at(i);
          const Icon = c.icon;
          return (
            <button
              key={c.id}
              type="button"
              className="ab-orbit__node"
              style={{ left: `${p.x}%`, top: `${p.y}%`, "--i": i }}
              aria-pressed={i === active}
              onClick={() => pick(i)}
              onPointerEnter={() => pick(i)}
            >
              <span className="ab-orbit__badge">{Icon ? <Icon size={22} aria-hidden="true" /> : <AashaCharacter size={50} />}</span>
              <span className="ab-orbit__name">{c.title}</span>
            </button>
          );
        })}
      </div>
      <p className="ab-corner__say" aria-live="polite">
        <b>{item.title}.</b> {item.body}
      </p>
    </div>
  );
}

/** The promise, as a card that tilts toward the mouse. */
function PromiseCard() {
  const ref = useRef(null);
  const onMove = (e) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    ref.current.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
    ref.current.style.setProperty("--ry", `${((x - 0.5) * 8).toFixed(2)}deg`);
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
    <li className="ab-tile ab-tile--promise">
      <figure className="ab-promise" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave}>
        <div className="ab-promise__top">
          <span className="ab-tile__icon ab-tile__icon--ink" aria-hidden="true">
            <Lock size={20} />
          </span>
          <img src={markOnInk} alt="" width="40" height="30" />
        </div>
        <h3 className="ab-tile__title">Discretion by default</h3>
        <blockquote>Your name and photos are never used without your written consent.</blockquote>
        <figcaption>Not in ads, not on social media, not in case studies. Your coach talks to you, not about you.</figcaption>
        <ul className="ab-promise__rows">
          {[
            ["Your name", "Private"],
            ["Your photos", "Private"],
            ["Ads and case studies", "Only with written consent"],
          ].map(([what, how]) => (
            <li key={what}>
              <Lock size={14} aria-hidden="true" />
              <span>{what}</span>
              <b>{how}</b>
            </li>
          ))}
        </ul>
      </figure>
    </li>
  );
}

function Tile({ icon: Icon, title, children, visual, wide }) {
  return (
    <li className={`ab-tile${wide ? " ab-tile--wide" : ""}`}>
      <div className="ab-tile__visual" aria-hidden="true">
        {visual}
      </div>
      <div className="ab-tile__text">
        <span className="ab-tile__icon" aria-hidden="true">
          <Icon size={20} />
        </span>
        <h3 className="ab-tile__title">{title}</h3>
        <p>{children}</p>
      </div>
    </li>
  );
}

/* the tiles' little pictures (examples, not anyone's real data) */
const TravelVisual = () => (
  <div className="ab-v-travel">
    <svg viewBox="0 0 300 120">
      <path d="M40 86 C 100 10, 200 10, 260 86" className="ab-v-travel__arc" />
    </svg>
    <span className="ab-v-travel__plane">
      <Plane size={18} />
    </span>
    {[
      ["Mumbai", "7:00 am", 8],
      ["Dubai", "5:30 am", 50],
      ["London", "1:30 am", 92],
    ].map(([city, time, x]) => (
      <span key={city} className="ab-v-travel__city" style={{ left: `${x}%` }}>
        <b>{city}</b>
        {time}
      </span>
    ))}
  </div>
);

const BloodVisual = () => (
  <div className="ab-v-blood">
    <p className="ab-v-blood__head">
      Your report <em>Example</em>
    </p>
    {[
      ["Vitamin D", 18, "Low"],
      ["Vitamin B12", 58, "OK"],
      ["Ferritin", 22, "Low"],
    ].map(([name, at, flag], i) => (
      <div key={name} className="ab-v-blood__row" style={{ "--at": `${at}%`, "--i": i }}>
        <span>{name}</span>
        <span className="ab-v-blood__bar">
          <i />
        </span>
        <b data-low={flag === "Low" || undefined}>{flag}</b>
      </div>
    ))}
    <p className="ab-v-blood__out">
      <Salad size={14} /> Plan updated: more iron and vitamin D
    </p>
  </div>
);

const CoachVisual = () => (
  <div className="ab-v-chat">
    <p className="ab-v-chat__from">
      Your coach <em>Example</em>
    </p>
    <p className="ab-v-chat__bubble">Flying on Wednesday? I&apos;ve moved leg day to Thursday.</p>
    <p className="ab-v-chat__bubble ab-v-chat__bubble--me">Perfect, thank you!</p>
  </div>
);

const ScheduleVisual = () => (
  <div className="ab-v-week">
    {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
      <span key={i} className="ab-v-week__day" data-on={i === 6 || undefined} style={{ "--i": i }}>
        {d}
      </span>
    ))}
    <span className="ab-v-week__note">
      <MessageCircle size={14} /> Sunday check-in, 9:30 pm
    </span>
  </div>
);

const ProgressVisual = () => (
  <div className="ab-v-prog">
    <svg viewBox="0 0 420 150" preserveAspectRatio="none">
      <path d="M10 30 C 60 34, 90 48, 140 58 S 230 86, 280 96 S 370 116, 410 118" className="ab-v-prog__weight" pathLength="1" />
      <path d="M10 128 C 80 124, 150 112, 220 96 S 340 66, 410 52" className="ab-v-prog__strength" pathLength="1" />
    </svg>
    <span className="ab-v-prog__key ab-v-prog__key--w">Weight</span>
    <span className="ab-v-prog__key ab-v-prog__key--s">
      <Dumbbell size={13} /> Strength
    </span>
    <em className="ab-v-prog__eg">Example</em>
  </div>
);

export default function About({ setPage }) {
  const [stats, statsSeen] = useSeen("-5% 0px");
  const [bento, bentoSeen] = useSeen();
  const [vision, visionSeen] = useSeen("-20% 0px");
  const seeResults = () => goToLink(NAV_LINKS.find((l) => l.id === "results"), "about", setPage);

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
            <div className="ab-hero__actions">
              <Key size="lg" href={whatsappLink("Hi Transformica, I'd like to talk to a coach privately.")} external>
                <MessageCircle size={20} className="tx-wa-glyph" aria-hidden="true" /> Talk to a coach
              </Key>
              <Key size="lg" variant="ink" haptic onClick={() => setPage("fitness-test")}>
                Take the 2-minute test
              </Key>
            </div>
            <p className="ab-company">{COMPANY} · Noida, Gurugram and Aligarh</p>
          </div>
          <ProofStack onSeeAll={seeResults} />
        </div>
        <div className="tx-wrap">
          <dl className="ab-stats" ref={stats}>
            {STATS.map((s, i) => (
              <div key={s.label} style={{ "--i": i }} data-seen={statsSeen || undefined}>
                <dt>{s.label}</dt>
                <dd className="tx-num">
                  <CountUp value={s.value} on={statsSeen} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {/* ─── who's in your corner ─── */}
      <section className="tx-sec tx-sec--white" aria-labelledby="ab-team">
        <div className="tx-wrap ab-team">
          <div>
            <h2 id="ab-team" className="tx-h2">
              Everyone in your corner.
            </h2>
            <p className="ab-text">
              Transformica was founded by an exercise scientist. Today a team of {COACHES} coaches and nutrition experts
              works with our members, with Aasha and the app keeping things moving between check-ins.
            </p>
            <div className="ab-founder">
              <span className="ab-founder__mark" aria-hidden="true">
                <img src={markOnInk} alt="" width="40" height="30" />
              </span>
              <div>
                <h3 className="ab-founder__title">Built by an exercise scientist</h3>
                <p>
                  Our founder holds a Master&apos;s degree in Exercise Science and spent years training athletes and busy
                  professionals one to one, before starting Transformica to make that level of coaching available without
                  the guesswork.
                </p>
                <ul className="ab-creds" aria-label="Founder's credentials">
                  <li>MSc, Exercise Science</li>
                  <li>High-performance coach</li>
                  <li>Lifestyle coach</li>
                </ul>
              </div>
            </div>
            <p className="ab-text ab-text--sm">
              Like our members, our coaches stay private. Between them they cover:
            </p>
            <ul className="ab-specs">
              {SPECIALISMS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <Corner />
        </div>
      </section>

      {/* ─── how we work ─── */}
      <section className="tx-sec tx-sec--field" aria-labelledby="ab-how">
        <div className="tx-wrap">
          <header className="tx-head">
            <h2 id="ab-how" className="tx-h2">
              How we work with busy people.
            </h2>
            <p className="tx-lede">Premium isn&apos;t a lounge or a logo. It&apos;s a coach who fits around your life and keeps it private.</p>
          </header>
          <ul className="ab-bento" ref={bento} data-seen={bentoSeen || undefined}>
            <PromiseCard />
            <Tile icon={Plane} title="A plan that travels with you" visual={<TravelVisual />}>
              Business trips, time zones, hotel gyms and client dinners. Your coach rewrites the week around your calendar,
              wherever you are.
            </Tile>
            <Tile icon={UserCheck} title="One coach who knows you" visual={<CoachVisual />}>
              A dedicated coach who knows your history, backed by our nutrition experts. No call centre.
            </Tile>
            <Tile icon={TestTube} title="Led by your blood work" visual={<BloodVisual />}>
              Pro and Pro Max start from your blood report, so the plan targets what your body actually needs.
            </Tile>
            <Tile icon={MessageCircle} title="On your schedule" visual={<ScheduleVisual />}>
              Quick check-ins on WhatsApp at times that suit you. Pro Max adds round-the-clock support.
            </Tile>
            <Tile icon={Dumbbell} title="Progress you can see" visual={<ProgressVisual />} wide>
              Weight, measurements and strength, tracked in the app, with your coach looking at it every week.
            </Tile>
          </ul>
        </div>
      </section>

      {/* ─── vision ─── */}
      <section className="tx-sec tx-sec--ink tx-on-ink ab-vision" aria-labelledby="ab-vision">
        <div className="tx-wrap" ref={vision}>
          <h2 className="ab-vision__quote" id="ab-vision" data-seen={visionSeen || undefined} aria-label={VISION}>
            {VISION.split(" ").map((w, i) => (
              <Fragment key={i}>
                <span style={{ "--i": i }} aria-hidden="true">
                  {w}
                </span>{" "}
              </Fragment>
            ))}
          </h2>
          <p className="tx-lede ab-vision__mission">
            That&apos;s our vision. Our mission is personal, human-led coaching, backed by smart technology, so every member has
            a world-class coach in their pocket, whatever their starting point.
          </p>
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
              Tell us what you&apos;d like to change. A coach replies on WhatsApp, and nothing you share is used without your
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
          <div>
            <p className="ab-offices__label">{COMPANY}</p>
            <ul className="ab-offices" aria-label="Our offices">
              {OFFICES.map((o) => (
                <li key={o.city}>
                  <MapPin size={18} aria-hidden="true" />
                  <span>
                    <b>{o.city}</b>
                    {o.line}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
