import { useEffect, useRef, useState } from "react";
import { Check, Download, ExternalLink, LoaderCircle, MessageCircle, Share2, X } from "lucide-react";
import { whatsappLink } from "../lib/contact.js";
import { saveLead } from "../lib/leads.js";
import { ContactStep } from "../test/ContactStep.jsx";
import { contactOk, emptyContact, fullNumber } from "../test/contact.js";
import "../styles/test.css";
import { Key } from "./Key.jsx";

const NOTE =
  "A Transformica coach will message you on WhatsApp about your plan. We save your name and number with your age, height, weight, goal and diet for that. We don't sell or share them, and you can ask us to stop or delete them any time.";
let last = emptyContact; // typed once per visit is enough

/** Name and number first, then the PDF. `build(name)` returns the plan's details, `lead` what to save with the contact. */
export default function PlanDialog({ build, lead, onClose }) {
  const box = useRef(null);
  const title = useRef(null);
  const [who, setWho] = useState(last);
  const [tried, setTried] = useState(0);
  const [step, setStep] = useState("ask"); // ask, making, done, failed
  const [file, setFile] = useState(null);
  useEffect(() => {
    const el = box.current;
    const opener = document.activeElement;
    el.showModal();
    title.current?.focus();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      el.close();
      opener?.focus?.({ preventScroll: true });
    };
  }, []);
  useEffect(() => () => file && URL.revokeObjectURL(file.url), [file]);

  const make = async () => {
    setStep("making");
    try {
      const { makePlan } = await import("../lib/planPdf.jsx");
      const blob = await makePlan(build(who.name.trim()));
      const name = `Transformica meal plan${/^[\w .'-]+$/.test(who.name.trim()) ? ` for ${who.name.trim()}` : ""}.pdf`;
      const pdf = new File([blob], name, { type: "application/pdf" });
      const url = URL.createObjectURL(pdf);
      setFile({ url, name, pdf });
      setStep("done");
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
    } catch (e) {
      console.error(e);
      setStep("failed");
    }
  };
  const submit = (e) => {
    e.preventDefault();
    if (!contactOk(who)) return setTried((n) => n + 1);
    last = who;
    // the plan doesn't wait for this: if it can't be saved now, it's sent on a later visit
    saveLead({ name: who.name.trim(), phone: fullNumber(who), ...lead });
    return make();
  };
  const canShare = !!file && !!navigator.canShare?.({ files: [file.pdf] });

  return (
    <dialog
      ref={box}
      className="pc-dlg tx-on-ink"
      aria-labelledby="plan-t"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === box.current && onClose()}
    >
      <div className="pc-dlg__in">
        <button type="button" className="pc-dlg__x" aria-label="Close" onClick={onClose}>
          <X size={22} aria-hidden="true" />
        </button>
        {step === "ask" || step === "making" ? (
          <form onSubmit={submit} noValidate>
            <h2 id="plan-t" ref={title} tabIndex={-1}>Who's the plan for?</h2>
            <p>Your name goes on the first page, and the PDF downloads straight away.</p>
            <ContactStep value={who} onChange={setWho} tried={tried} note={NOTE} />
            <button type="submit" className="tx-key tx-key--lg tx-key--block" aria-busy={step === "making"} disabled={step === "making"}>
              {step === "making" ? <LoaderCircle className="pc-spin" size={20} aria-hidden="true" /> : <Download size={20} aria-hidden="true" />}
              {step === "making" ? "Making your plan" : "Download my plan"}
            </button>
          </form>
        ) : step === "done" ? (
          <div className="pc-dlg__done" role="status">
            <span className="pc-dlg__ok" aria-hidden="true">
              <Check size={30} strokeWidth={3} />
            </span>
            <h2 id="plan-t">Your plan is ready, {who.name.trim().split(/\s+/)[0]}.</h2>
            <p>It should be in your downloads. If nothing happened, open it here.</p>
            <Key size="lg" block href={file.url} external>
              <ExternalLink size={19} aria-hidden="true" />
              Open the PDF
            </Key>
            {canShare && (
              <Key block variant="ink" onClick={() => navigator.share({ files: [file.pdf], title: "My meal plan" }).catch(() => {})}>
                <Share2 size={19} aria-hidden="true" />
                Share or save it
              </Key>
            )}
            <Key block variant="ink" href={whatsappLink(build("").message)} external>
              <MessageCircle size={19} className="tx-wa-glyph" aria-hidden="true" />
              Ask a coach to check it
            </Key>
          </div>
        ) : (
          <div className="pc-dlg__done" role="alert">
            <h2 id="plan-t">The PDF didn't come through.</h2>
            <p>That's on our side, or the connection dropped. Your tray is still here.</p>
            <Key size="lg" block onClick={make}>
              Try again
            </Key>
          </div>
        )}
      </div>
    </dialog>
  );
}
