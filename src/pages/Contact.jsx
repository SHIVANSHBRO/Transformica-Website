import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Key } from "../components/Key.jsx";
import { Complaints } from "../components/LegalPage.jsx";
import { COMPANY, OFFICES } from "../data/company.js";
import { EMAIL, PHONES, whatsappLink } from "../lib/contact.js";
import { PageLink } from "../lib/router.jsx";
import "../styles/legal.css";

const ABOUT = [
  { title: "Joining a plan", text: "Which plan fits you, and what it costs", say: "Hi Transformica, I'd like to ask about joining a plan." },
  { title: "A payment or a refund", text: "Have your order number or receipt ready", say: "Hi Transformica, I have a question about a payment or a refund. My order number is: " },
  { title: "My plan or my coach", text: "For members", say: "Hi Transformica, I'm a member and I need help with my plan." },
  { title: "A supplement order", text: "Price, delivery or a problem with what came", say: "Hi Transformica, I have a question about a supplement order." },
  { title: "My information", text: "See, correct or delete what we hold", say: "Hi Transformica, I'd like to ask about the information you hold about me." },
];

export default function Contact() {
  return (
    <div className="lg ct">
      <header className="lg-top tx-on-ink">
        <div className="lg-top__in ct-top">
          <div>
            <h1 className="tx-h1">Contact us</h1>
            <p className="tx-lede">Message us on WhatsApp, and a person answers. You can also call or write.</p>
            <Key size="lg" haptic href={whatsappLink()} external>
              <MessageCircle size={21} aria-hidden="true" />
              Message us on WhatsApp
            </Key>
          </div>
          <ul className="ct-lines">
            {PHONES.map((p) => (
              <li key={p}>
                <a href={`tel:${p.replace(/\s/g, "")}`}>
                  <Phone size={21} aria-hidden="true" />
                  <span className="tx-num">{p}</span>
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${EMAIL}`}>
                <Mail size={21} aria-hidden="true" />
                <span>{EMAIL}</span>
              </a>
            </li>
          </ul>
        </div>
      </header>

      <div className="ct-in">
        <section aria-labelledby="ct-about">
          <h2 className="tx-h2" id="ct-about">
            What is it about?
          </h2>
          <p className="ct-say">Pick one and WhatsApp opens with the message started for you.</p>
          <ul className="ct-about">
            {ABOUT.map((a) => (
              <li key={a.title}>
                <a href={whatsappLink(a.say)} target="_blank" rel="noopener noreferrer">
                  <b>{a.title}</b>
                  <span>{a.text}</span>
                  <ArrowUpRight size={20} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ct-where">
          <h2 className="tx-h2" id="ct-where">
            Our offices
          </h2>
          <ul className="ct-where">
            {OFFICES.map((o) => (
              <li key={o.city}>
                <MapPin size={24} strokeWidth={1.9} aria-hidden="true" />
                <b>{o.city}</b>
                <span>{o.line}, India</span>
              </li>
            ))}
          </ul>
          <p className="ct-say">Transformica is run by {COMPANY}.</p>
        </section>

        <section aria-labelledby="ct-wrong" id="complaints" className="lg-text">
          <h2 className="tx-h2" id="ct-wrong">
            If something has gone wrong
          </h2>
          <Complaints />
          <p>
            Want your money back? Read <PageLink to="refunds">cancellation and refunds</PageLink> first, it says what can be refunded and how.
          </p>
        </section>
      </div>
    </div>
  );
}
