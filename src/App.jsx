import { useState, useEffect, useRef } from "react";
import { Helmet } from 'react-helmet-async';
import {
  Activity, Apple, Brain, Dumbbell, Heart, MessageCircle, Star,
  Users, User, Zap, Check, ArrowRight, Award, TrendingUp, Clock, Shield,
  Flame, Target, Cpu, ChevronDown, Menu, Plus, Trash2, X,
  ChevronRight, Package, Leaf, Phone, Camera, LogOut, BarChart3,
  Download, Sparkles
} from "lucide-react";
import { supabase, PRODUCT_IMAGE_BUCKET } from "./supabase";
import { SUPPLEMENT_CATEGORIES } from "./data/supplements.js";
import { useSupplementsStore } from "./lib/supplementsStore.js";
import { SiteNav } from "./components/SiteNav.jsx";
import { MobileActionBar, WhatsAppFab } from "./components/ActionBar.jsx";
import { Hero } from "./sections/Hero.jsx";
import { Results } from "./sections/Results.jsx";
import { HowItWorks } from "./sections/HowItWorks.jsx";
import { CoachAasha } from "./sections/CoachAasha.jsx";
import { Plans } from "./sections/Plans.jsx";
import { SupplementsTeaser } from "./sections/SupplementsTeaser.jsx";
import { Faq } from "./sections/Faq.jsx";
import { Closing } from "./sections/Closing.jsx";
import DesignPreview from "./pages/DesignPreview.jsx";
import AppPage from "./pages/AppPage.jsx";
import FitnessTest from "./pages/FitnessTest.jsx";
import Supplements from "./pages/Supplements.jsx";
import About from "./pages/About.jsx";
import { WHATSAPP_NUMBER as WA_INTL_NUMBER } from "./lib/contact.js";
import LogoImage from "../Transformica New logo.png";


/* ─────────────────────────── DESIGN TOKENS ─────────────────────────── */
const C = {
  bg:        "#04040f",
  bg2:       "#080818",
  card:      "rgba(10,10,30,0.9)",
  cyan:      "#00c8ff",
  green:     "#22d97e",
  violet:    "#7c3aed",
  orange:    "#f97316",
  textPrimary:  "#f0f4ff",
  textMuted:    "#A3ABCB", // 7:1 on the navy backgrounds (was #6b7a99)
  border:    "rgba(0,200,255,0.12)",
  borderHover: "rgba(0,200,255,0.35)",
};

// The redesign's type families (see src/styles/tx.css). The App page keeps its own.
const FONT_DISPLAY = "var(--tx-font-display)";
const FONT_BODY = "var(--tx-font-body)";

/* ─────────────────────────── GLOBAL STYLES ─────────────────────────── */
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800;900&family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  body { background: ${C.bg}; color: ${C.textPrimary}; font-family: var(--tx-font-body); overflow-x: clip; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: ${C.bg}; }
  ::-webkit-scrollbar-thumb { background: ${C.cyan}; border-radius: 2px; }
  
  @keyframes floatY {
    0%,100% { transform: translateY(0); }
    50%      { transform: translateY(-18px); }
  }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(32px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes spinOrbit {
    from { transform: rotate(0deg) translateX(110px) rotate(0deg); }
    to   { transform: rotate(360deg) translateX(110px) rotate(-360deg); }
  }
  @keyframes pulseGlow {
    0%,100% { box-shadow: 0 0 20px rgba(0,200,255,0.25); }
    50%     { box-shadow: 0 0 45px rgba(0,200,255,0.65), 0 0 90px rgba(0,200,255,0.2); }
  }
  @keyframes orb1 {
    0%,100% { transform: translate(0,0) scale(1); }
    33%     { transform: translate(40px,-60px) scale(1.1); }
    66%     { transform: translate(-30px,40px) scale(0.9); }
  }
  @keyframes orb2 {
    0%,100% { transform: translate(0,0) scale(1); }
    33%     { transform: translate(-50px,30px) scale(0.8); }
    66%     { transform: translate(60px,-40px) scale(1.2); }
  }
  @keyframes scanLine {
    0%   { top: -4px; opacity: 0.6; }
    100% { top: 100%; opacity: 0; }
  }
  @keyframes cardFlip {
    from { transform: perspective(1000px) rotateY(0deg); }
    to   { transform: perspective(1000px) rotateY(180deg); }
  }
  @keyframes shimmer {
    0%   { background-position: -200% center; }
    100% { background-position: 200% center; }
  }
  @keyframes borderPulse {
    0%,100% { border-color: rgba(0,200,255,0.12); }
    50%     { border-color: rgba(0,200,255,0.45); }
  }

  .t-fade-up { animation: fadeUp 0.7s ease both; }
  .t-float   { animation: floatY 4s ease-in-out infinite; }
  .t-pulse   { animation: pulseGlow 2.5s ease-in-out infinite; }

  .flip-card { perspective: 1000px; }
  .flip-card:hover .flip-inner { transform: rotateY(180deg); }
  .flip-inner { transition: transform 0.6s; transform-style: preserve-3d; position: relative; }
  .flip-front, .flip-back { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
  .flip-back { transform: rotateY(180deg); position: absolute; top:0; left:0; width:100%; height:100%; }

  .nav-item::after {
    content: ''; display: block; height: 2px; width: 0;
    background: ${C.cyan}; transition: width 0.3s; margin-top: 2px;
  }
  .nav-item:hover::after, .nav-item.active::after { width: 100%; }

  .glow-text {
    text-shadow: none;
  }
  .shimmer-btn {
    background: linear-gradient(90deg, ${C.cyan} 0%, #0077ff 50%, ${C.cyan} 100%);
    background-size: 200% auto;
    animation: shimmer 2.5s linear infinite;
  }
  .glass {
    background: rgba(10,10,30,0.75);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border: 1px solid ${C.border};
    border-radius: 16px;
  }
  .quiz-option:hover { border-color: ${C.cyan} !important; background: rgba(0,200,255,0.08) !important; }
  .quiz-option.selected { border-color: ${C.cyan} !important; background: rgba(0,200,255,0.15) !important; }
  
  input, textarea, select {
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(0,200,255,0.2);
    border-radius: 8px;
    color: ${C.textPrimary};
    font-family: inherit;
    font-size: 15px;
    padding: 10px 14px;
    width: 100%;
    outline: none;
  }
  input:focus, textarea:focus { border-color: ${C.cyan}; }
  label { font-size: 14px; color: ${C.textMuted}; display: block; margin-bottom: 6px; }
  /* The App page is kept exactly as it was, including its base font. */
  .legacy-app { font-family: 'Outfit', sans-serif; }
  .legacy-app input, .legacy-app textarea, .legacy-app select { font-family: 'Outfit', sans-serif; font-size: 14px; }

  /* ─── 3D feature card hover ─── */
  .feature-3d-card {
    will-change: transform;
  }
  .feature-3d-card:hover {
    transform: translateY(-10px) rotateY(0deg) rotateX(0deg) translateZ(40px) !important;
    box-shadow: 0 35px 70px rgba(28, 42, 94, 0.18), 0 8px 20px rgba(28, 42, 94, 0.08) !important;
  }

  /* ─── Mobile-first orbit scaling (used by spinOrbit keyframes) ─── */
  /* The keyframes use a fixed translateX(110px). On mobile we scale the whole
     container down so the orbit fits and stays visible. */

  /* ─── Responsive layouts ─── */
  @media (max-width: 1023px) {
    .r-grid-hero   { grid-template-columns: 1fr !important; gap: 28px !important; }
    .r-grid-support { grid-template-columns: 1fr !important; gap: 40px !important; }
    .r-grid-analytics { grid-template-columns: 1fr !important; gap: 32px !important; }
    .r-grid-app    { grid-template-columns: 1fr !important; gap: 40px !important; }
    .features-3d-grid {
      grid-template-columns: 1fr !important;
      gap: 32px !important;
    }
    .features-3d-col {
      display: grid !important;
      grid-template-columns: 1fr 1fr !important;
      gap: 16px !important;
    }
    .features-3d-card-tilt {
      transform: none !important;
    }
    .transformations-grid { grid-template-columns: 1fr !important; gap: 50px !important; }
    .pricing-grid {
      grid-template-columns: 1fr !important;
      gap: 28px !important;
      max-width: 460px;
      margin: 0 auto;
    }
    .pricing-grid > div {
      transform: none !important;
    }
    .footer-grid {
      grid-template-columns: 1fr 1fr !important;
      gap: 36px !important;
    }
    .dual-strip {
      grid-template-columns: 1fr !important;
      gap: 24px !important;
      text-align: left;
    }
    .dual-strip > div:nth-child(2) {
      margin: 0 auto;
    }
    /* Shrink the hero orbit instead of hiding it */
    .hero-orbit { transform: scale(0.72); transform-origin: center; }
  }

  @media (max-width: 767px) {
    .wa-text { display: none !important; }
    .r-grid-2 { grid-template-columns: 1fr !important; gap: 20px !important; }
    .features-3d-col { grid-template-columns: 1fr !important; }
    .trans-grid    { grid-template-columns: 1fr !important; }
    .footer-grid   { grid-template-columns: 1fr !important; gap: 28px !important; }

    /* Hero: keep orbit visible but smaller and below the headline */
    .hero-orbit { transform: scale(0.62); margin-top: -20px; }
    .hero-title { font-size: clamp(38px, 11vw, 56px) !important; letter-spacing: 1.5px !important; line-height: 1.02 !important; }
    .hero-sub { font-size: 15px !important; line-height: 1.6 !important; }
    .hero-stats { gap: 18px !important; flex-wrap: wrap !important; margin-top: 28px !important; }
    .hero-stat-num { font-size: 22px !important; }

    /* Section headers */
    .section-h1 { font-size: clamp(30px, 8vw, 44px) !important; letter-spacing: -0.02em !important; line-height: 1.12 !important; }
    .section-h2 { font-size: clamp(26px, 7.5vw, 40px) !important; letter-spacing: -0.02em !important; line-height: 1.14 !important; }

    /* Sections get tighter padding on phones */
    .r-section { padding-left: 16px !important; padding-right: 16px !important; padding-top: 56px !important; padding-bottom: 56px !important; }

    /* Stack button rows */
    .r-btn-row { flex-direction: column !important; align-items: stretch !important; gap: 10px !important; }
    .r-btn-row > * { width: 100% !important; justify-content: center !important; }

    /* Generic 2-up / 3-up card grids */
    .r-cards-2, .r-cards-3, .r-cards-auto { grid-template-columns: 1fr !important; gap: 16px !important; }

    /* Tighten card padding */
    .r-card { padding: 20px !important; }
  }

  @media (max-width: 400px) {
    .nav-logo-text { display: none !important; }
    .hero-orbit { transform: scale(0.52); margin-top: -32px; }
  }

  /* Prevent horizontal overflow from large glow orbs / animations. clip, not
     hidden: hidden turns the page into a scroll box and breaks position: sticky. */
  html, body { overflow-x: clip; max-width: 100%; }
  img { max-width: 100%; height: auto; }
`;

/* ─────────────────────────── UTILITY COMPONENTS ─────────────────────── */
function TiltCard({ children, style = {}, className = "" }) {
  const ref = useRef(null);
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.transform =
      `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(12px)`;
  };
  const onLeave = () => {
    ref.current.style.transform = "perspective(900px) rotateY(0deg) rotateX(0deg) translateZ(0px)";
  };
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave}
      className={className}
      style={{ transition: "transform 0.15s ease", ...style }}>
      {children}
    </div>
  );
}

// Full international format: wa.me can't resolve the number without the 91.
const WHATSAPP_NUMBER = WA_INTL_NUMBER;
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=Hello%20Transformica%20Coach`;

function LogoMark({ size = 42 }) {
  return (
    <img src={LogoImage} alt="Transformica logo" style={{ width: size, height: size, objectFit: "contain" }} />
  );
}

function Btn({ children, variant = "primary", onClick, style = {}, disabled = false }) {
  const base = {
    padding: "13px 26px", borderRadius: "14px", fontFamily: FONT_BODY,
    fontWeight: 700, fontSize: 15, cursor: disabled ? "not-allowed" : "pointer",
    transition: "all 0.3s", border: "none",
    display: "inline-flex", alignItems: "center", gap: 8, opacity: disabled ? 0.55 : 1, ...style,
  };
  if (variant === "primary") return (
    <button className="shimmer-btn" onClick={onClick} disabled={disabled}
      style={{ ...base, color: "#fff" }}
      onMouseEnter={e => { if (disabled) return; e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 30px rgba(0,200,255,0.5)"; }}
      onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}>
      {children}
    </button>
  );
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ ...base, background: "transparent", border: `2px solid ${C.cyan}`, color: C.cyan }}
      onMouseEnter={e => { if (disabled) return; e.currentTarget.style.background = "rgba(0,200,255,0.1)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
      onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.transform = ""; }}>
      {children}
    </button>
  );
}

function SectionHeader({ title, sub, align = "center" }) {
  const centered = align === "center";
  return (
    <div style={{ textAlign: align, marginBottom: centered ? 52 : 28 }}>
      <h2 className="tx-h2" style={{ margin: centered ? "0 auto" : 0, maxWidth: "22ch" }}>{title}</h2>
      {sub && <p className="tx-lede" style={{ maxWidth: 560, margin: centered ? "14px auto 0" : "14px 0 0", padding: centered ? "0 16px" : 0 }}>{sub}</p>}
    </div>
  );
}

function GlowOrb({ size, color, style }) {
  return (
    <div style={{
      position: "absolute", borderRadius: "50%",
      width: size, height: size,
      background: color,
      filter: "blur(80px)",
      opacity: 0.18,
      pointerEvents: "none",
      zIndex: 0,
      ...style,
    }} />
  );
}

/* ─────────────────────────── WHATSAPP HELPERS ─────────────────────────── */
const programWA = (program) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hey Coach, I wanna enquire about ${program}.`)}`;

const waWithMessage = (message) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

/* ─────────────────────────── HOME PAGE ─────────────────────────── */
// Each section lives in src/sections/; the order is the one agreed in the
// redesign questionnaire (31A).
function HomePage({ setPage }) {
  const startTest = () => setPage("fitness-test");
  return (
    <div className="tx-home">
      <Hero onStartTest={startTest} />
      <Results />
      <HowItWorks onStartTest={startTest} />
      <CoachAasha />
      <Plans onStartTest={startTest} />
      <SupplementsTeaser onOpenShop={() => setPage("supplements")} />
      <Faq />
      <Closing onStartTest={startTest} />
    </div>
  );
}

/* ─────────────────────────── SUPPLEMENTS PAGE ─────────────────────────── */
const PEPTIDE_COLOR = "#fbbf24"; // amber for peptides

/* ─── Auth hook ─── */
function useAuth() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);
  return { session, ready };
}

/* ─────────────────────────── SUPPLEMENTS ADMIN PAGE ─────────────────────────── */
const PRODUCT_COLOR_OPTIONS = [
  { label: "Cyan (Whey)", value: C.cyan },
  { label: "Violet (Creatine)", value: C.violet },
  { label: "Pink (Pre-Workout)", value: "#ff6b8a" },
  { label: "Orange (Vitamins)", value: C.orange },
  { label: "Amber (Peptides)", value: PEPTIDE_COLOR },
  { label: "Green (Others)", value: C.green },
];

const EMPTY_PRODUCT = {
  name: "", brand: "", price: "", category: SUPPLEMENT_CATEGORIES[0],
  tag: "", color: C.cyan, benefits: ["", "", "", ""],
  flavours: [], image: null,
};

function SupplementsAdminPage() {
  const { session, ready } = useAuth();
  if (!ready) return <div style={{ paddingTop: 140, textAlign: "center", color: C.textMuted }}>Loading…</div>;
  if (!session) return <AdminLogin />;
  return <SupplementsAdminPageInner />;
}

function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setErr(error.message);
    setBusy(false);
  };

  const inputStyle = {
    width: "100%", padding: "12px 14px", borderRadius: 8,
    background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`,
    color: C.textPrimary, fontSize: 14, fontFamily: "'Outfit', sans-serif", outline: "none",
    marginBottom: 14,
  };

  return (
    <div style={{ paddingTop: 140, minHeight: "100vh" }}>
      <div style={{ maxWidth: 420, margin: "0 auto", padding: "0 20px" }}>
        <div style={{ fontSize: 13,  color: C.cyan,  fontWeight: 700, marginBottom: 8 }}>Admin</div>
        <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 36, marginBottom: 8 }}>Sign in</h1>
        <p style={{ color: C.textMuted, fontSize: 15, marginBottom: 28 }}>Access the Supplement Manager.</p>
        <form onSubmit={submit}>
          <input style={inputStyle} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <input style={inputStyle} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          {err && <div style={{ color: "#ff6b8a", fontSize: 14, marginBottom: 14 }}>{err}</div>}
          <Btn onClick={submit} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Btn>
        </form>
      </div>
    </div>
  );
}

function SupplementsAdminPageInner() {
  const store = useSupplementsStore();
  const [editing, setEditing] = useState(null); // null | "new" | productId
  const [filterCat, setFilterCat] = useState("All");
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [flavInput, setFlavInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const startNew = () => {
    setForm(EMPTY_PRODUCT);
    setFlavInput("");
    setEditing("new");
  };
  const startEdit = (product) => {
    setForm({
      ...EMPTY_PRODUCT,
      ...product,
      benefits: [...(product.benefits || []), "", "", "", ""].slice(0, 4),
      flavours: product.flavours || [],
    });
    setFlavInput("");
    setEditing(product.id);
  };
  const cancel = () => { setEditing(null); setForm(EMPTY_PRODUCT); setFlavInput(""); };

  const signOut = async () => { await supabase.auth.signOut(); };

  const save = async () => {
    if (!form.name.trim() || !form.brand.trim() || !form.price.trim()) {
      alert("Name, Brand and Price are required.");
      return;
    }
    const cleanBenefits = form.benefits.map((b) => b.trim()).filter(Boolean);
    const productData = { ...form, benefits: cleanBenefits, flavours: form.flavours.filter(Boolean) };
    setSaving(true);
    try {
      if (editing === "new") await store.add(productData);
      else await store.update(editing, productData);
      cancel();
    } catch (e) {
      alert("Save failed: " + (e.message || e));
    } finally {
      setSaving(false);
    }
  };

  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Image too large. Please use a file under 5 MB.");
      e.target.value = "";
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop().toLowerCase();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from(PRODUCT_IMAGE_BUCKET).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(path);
      setForm((f) => ({ ...f, image: data.publicUrl }));
    } catch (err) {
      alert("Upload failed: " + (err.message || err));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const addFlavour = () => {
    const trimmed = flavInput.trim();
    if (!trimmed) return;
    if (form.flavours.includes(trimmed)) { setFlavInput(""); return; }
    setForm((f) => ({ ...f, flavours: [...f.flavours, trimmed] }));
    setFlavInput("");
  };
  const removeFlavour = (fl) => {
    setForm((f) => ({ ...f, flavours: f.flavours.filter((x) => x !== fl) }));
  };

  const allCats = ["All", ...SUPPLEMENT_CATEGORIES];
  const visible = filterCat === "All" ? store.items : store.items.filter((p) => p.category === filterCat);

  const inputStyle = {
    width: "100%", padding: "10px 14px", borderRadius: 8,
    background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`,
    color: C.textPrimary, fontSize: 14, fontFamily: "'Outfit', sans-serif",
    outline: "none",
  };
  const labelStyle = { fontSize: 12, color: C.textMuted, letterSpacing: 1, textTransform: "uppercase", fontWeight: 600, marginBottom: 6, display: "block" };

  return (
    <div style={{ paddingTop: 100, minHeight: "100vh" }}>
      <section style={{ padding: "60px clamp(16px,4vw,60px) 100px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          {/* Header */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18, justifyContent: "space-between", alignItems: "center", marginBottom: 36 }}>
            <div>
              <div style={{ fontSize: 13,  color: C.cyan,  fontWeight: 700, marginBottom: 8 }}>Admin</div>
              <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: "clamp(34px,5vw,56px)", letterSpacing: "-0.02em", lineHeight: 1.12 }}>
                Supplement Manager
              </h1>
              <p style={{ color: C.textMuted, fontSize: 15, marginTop: 8 }}>
                Add, edit, or remove products. Changes save to your browser (local storage).
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Btn onClick={startNew}><Plus size={15} /> Add Product</Btn>
              <Btn variant="outline" onClick={signOut}><LogOut size={14} /> Sign out</Btn>
            </div>
          </div>

          {/* Edit form */}
          {editing && (
            <div style={{
              background: C.card, border: `1px solid ${C.cyan}55`, borderRadius: 16,
              padding: "28px clamp(20px, 3vw, 36px)", marginBottom: 36,
              boxShadow: `0 0 40px ${C.cyan}20`,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 24, color: C.cyan, letterSpacing: "-0.02em" }}>
                  {editing === "new" ? "New Product" : "Edit Product"}
                </h2>
                <button onClick={cancel} style={{ background: "none", border: "none", color: C.textMuted, cursor: "pointer" }}>
                  <X size={22} />
                </button>
              </div>

              {/* Image upload */}
              <div style={{ marginBottom: 22 }}>
                <label style={labelStyle}>Product Image (max 800 KB)</label>
                <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div style={{
                    width: 160, height: 110, borderRadius: 10,
                    background: form.image ? "#000" : `${form.color}15`,
                    border: `1px dashed ${C.border}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    overflow: "hidden", flexShrink: 0,
                  }}>
                    {form.image ? (
                      <img src={form.image} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <Camera size={32} style={{ color: form.color, opacity: 0.6 }} />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} style={{ display: "none" }} />
                    <Btn variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
                      <Camera size={14} /> {uploading ? "Uploading…" : form.image ? "Replace Image" : "Upload Image"}
                    </Btn>
                    {form.image && (
                      <button onClick={() => setForm((f) => ({ ...f, image: null }))}
                        style={{ marginLeft: 10, background: "none", border: "none", color: C.textMuted, cursor: "pointer", fontSize: 14, textDecoration: "underline" }}>
                        Remove
                      </button>
                    )}
                    <div style={{ marginTop: 10 }}>
                      <input
                        type="text"
                        placeholder="…or paste an image URL"
                        value={form.image && form.image.startsWith("http") ? form.image : ""}
                        onChange={(e) => setForm((f) => ({ ...f, image: e.target.value || null }))}
                        style={inputStyle}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Two-column form */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }} className="r-grid-2">
                <div>
                  <label style={labelStyle}>Product Name *</label>
                  <input style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>Brand *</label>
                  <input style={inputStyle} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>Price (e.g., ₹1,999) *</label>
                  <input style={inputStyle} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>Tag (e.g., Best Seller)</label>
                  <input style={inputStyle} value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>Category</label>
                  <select style={inputStyle} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {SUPPLEMENT_CATEGORIES.map((c) => (
                      <option key={c} value={c} style={{ background: C.bg2 }}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Accent Colour</label>
                  <select style={inputStyle} value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })}>
                    {PRODUCT_COLOR_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value} style={{ background: C.bg2 }}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Benefits */}
              <div style={{ marginBottom: 18 }}>
                <label style={labelStyle}>Benefits (up to 4 short bullets)</label>
                {form.benefits.map((b, i) => (
                  <input
                    key={i}
                    style={{ ...inputStyle, marginBottom: 8 }}
                    placeholder={`Benefit ${i + 1}`}
                    value={b}
                    onChange={(e) => {
                      const next = [...form.benefits];
                      next[i] = e.target.value;
                      setForm({ ...form, benefits: next });
                    }}
                  />
                ))}
              </div>

              {/* Flavours */}
              <div style={{ marginBottom: 24 }}>
                <label style={labelStyle}>Flavours / Forms</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    style={{ ...inputStyle, flex: 1 }}
                    placeholder="Add a flavour and press Enter (e.g., Chocolate)"
                    value={flavInput}
                    onChange={(e) => setFlavInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addFlavour(); } }}
                  />
                  <Btn variant="outline" onClick={addFlavour}>Add</Btn>
                </div>
                {form.flavours.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                    {form.flavours.map((f) => (
                      <span key={f} style={{
                        display: "inline-flex", alignItems: "center", gap: 8,
                        fontSize: 13, padding: "6px 10px 6px 12px", borderRadius: 99,
                        background: `${form.color}18`, color: form.color,
                        border: `1px solid ${form.color}40`, fontWeight: 600,
                      }}>
                        {f}
                        <button onClick={() => removeFlavour(f)} style={{ background: "none", border: "none", color: form.color, cursor: "pointer", display: "flex", alignItems: "center" }}>
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Save / Cancel */}
              <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
                <Btn variant="outline" onClick={cancel} disabled={saving}>Cancel</Btn>
                <Btn onClick={save} disabled={saving || uploading}>
                  {saving ? "Saving…" : editing === "new" ? "Add Product" : "Save Changes"}
                </Btn>
              </div>
            </div>
          )}

          {/* Filter chips */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 24 }}>
            {allCats.map((cat) => (
              <button key={cat} onClick={() => setFilterCat(cat)}
                style={{
                  padding: "8px 16px", borderRadius: 999,
                  border: `1px solid ${filterCat === cat ? C.cyan : "rgba(255,255,255,0.10)"}`,
                  background: filterCat === cat ? "rgba(0,200,255,0.10)" : "rgba(255,255,255,0.02)",
                  color: filterCat === cat ? C.cyan : C.textMuted,
                  cursor: "pointer", fontSize: 13, 
                  fontFamily: FONT_BODY, fontWeight: 600,
                }}>
                {cat} {cat === "All" ? `(${store.items.length})` : `(${store.items.filter((p) => p.category === cat).length})`}
              </button>
            ))}
          </div>

          {/* Product list */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 16 }}>
            {visible.map((p) => (
              <div key={p.id} style={{
                background: C.card, border: `1px solid ${C.border}`, borderRadius: 14,
                padding: 16, display: "flex", gap: 14,
              }}>
                <div style={{
                  width: 70, height: 70, borderRadius: 10, flexShrink: 0,
                  background: p.image ? "#000" : `${p.color}15`,
                  border: `1px solid ${p.color}30`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  overflow: "hidden",
                }}>
                  {p.image ? (
                    <img src={p.image} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <Package size={28} style={{ color: p.color, opacity: 0.6 }} />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: p.color, lineHeight: 1.2, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 6 }}>{p.brand} · {p.category}</div>
                  <div style={{ fontSize: 14, color: C.textPrimary, fontWeight: 600, marginBottom: 8 }}>{p.price}</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => startEdit(p)}
                      style={{ flex: 1, padding: "6px 10px", borderRadius: 6, border: `1px solid ${C.cyan}40`, background: `${C.cyan}10`, color: C.cyan, cursor: "pointer", fontSize: 12, fontWeight: 700,  }}>
                      Edit
                    </button>
                    <button onClick={async () => {
                        if (!confirm(`Delete "${p.name}"?`)) return;
                        try { await store.remove(p.id); } catch (e) { alert("Delete failed: " + (e.message || e)); }
                      }}
                      style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid #ff6b8a40`, background: "#ff6b8a10", color: "#ff6b8a", cursor: "pointer", display: "flex", alignItems: "center" }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {visible.length === 0 && (
            <div style={{ textAlign: "center", padding: "80px 20px", color: C.textMuted }}>
              No products in this category. Click "Add Product" to create one.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ─────────────────────────── PRIVACY POLICY PAGE ─────────────────────────── */
function LegalSection({ title, children }) {
  return (
    <div style={{ marginBottom: 36 }}>
      <h2 style={{
        fontFamily: FONT_DISPLAY, fontWeight: 600,
        fontSize: "clamp(22px, 2.6vw, 30px)",
        color: C.cyan,
        letterSpacing: "-0.02em",
        marginBottom: 14,
        lineHeight: 1.2,
      }}>
        {title}
      </h2>
      <div style={{ color: C.textMuted, fontSize: 15, lineHeight: 1.8 }}>
        {children}
      </div>
    </div>
  );
}

function PrivacyPage() {
  return (
    <div style={{ paddingTop: 100, minHeight: "100vh" }}>
      <section style={{ padding: "60px clamp(16px,4vw,60px) 100px" }}>
        <div style={{ maxWidth: 880, margin: "0 auto" }}>
          <div style={{ marginBottom: 56 }}>
            <div style={{ fontSize: 13,  color: C.cyan,  fontWeight: 700, marginBottom: 12 }}>Legal</div>
            <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: "clamp(38px, 5vw, 64px)", letterSpacing: "-0.02em", lineHeight: 1.12, marginBottom: 18 }}>
              Privacy Policy
            </h1>
            <p style={{ color: C.textMuted, fontSize: 15, lineHeight: 1.7 }}>
              Last updated: 15 May 2026 · This Privacy Policy describes how Novablitz Smart Fitness Pvt Ltd ("Transformica", "we", "us", "our") collects, uses, and protects your information when you use our website, mobile application, and services.
            </p>
          </div>

          <LegalSection title="1. Information We Collect">
            <p style={{ marginBottom: 12 }}>We collect the following categories of information when you interact with our services:</p>
            <ul style={{ paddingLeft: 22, marginBottom: 12 }}>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Personal information:</strong> name, email address, phone number, age, gender, city, and (where you provide them) photographs of your physical progress.</li>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Health & fitness data:</strong> height, weight, body measurements, medical history you choose to share, dietary preferences, exercise history, sleep, and activity data.</li>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Payment information:</strong> processed by third-party payment gateways. We do not store your full card details on our servers.</li>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Device & usage data:</strong> IP address, browser type, device identifiers, pages visited, session duration, and click activity.</li>
              <li><strong style={{ color: C.textPrimary }}>Marketing data:</strong> interactions with our ads, source of referral, and conversion events.</li>
            </ul>
          </LegalSection>

          <LegalSection title="2. How We Use Your Information">
            <ul style={{ paddingLeft: 22 }}>
              <li style={{ marginBottom: 8 }}>To deliver and personalise the diet, workout, and coaching services you subscribe to.</li>
              <li style={{ marginBottom: 8 }}>To process payments, send service updates, and provide customer support.</li>
              <li style={{ marginBottom: 8 }}>To send marketing communications about our products, promotions, and content (you may opt out any time).</li>
              <li style={{ marginBottom: 8 }}>To measure the performance of our website, app, and advertising campaigns.</li>
              <li style={{ marginBottom: 8 }}>To prevent fraud, debug issues, and improve our services.</li>
              <li>To comply with applicable laws and respond to lawful requests from authorities.</li>
            </ul>
          </LegalSection>

          <LegalSection title="3. Cookies, Pixels & Tracking Technologies">
            <p style={{ marginBottom: 12 }}>We use cookies and similar technologies on our website and app to enable core functionality, remember your preferences, analyse traffic, and personalise content. We also use the following third-party tracking technologies:</p>
            <ul style={{ paddingLeft: 22, marginBottom: 12 }}>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Meta (Facebook) Pixel:</strong> to measure ad performance, build custom audiences, and show you relevant ads on Facebook and Instagram.</li>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Google Analytics & Google Ads:</strong> to understand site usage and run conversion-tracked ads on Google services.</li>
              <li>Other industry-standard analytics SDKs inside our mobile application.</li>
            </ul>
            <p>You can control cookies via your browser settings and opt out of personalised ads through your Facebook and Google ad-preference dashboards. Disabling cookies may affect website functionality.</p>
          </LegalSection>

          <LegalSection title="4. Sharing of Information">
            <p style={{ marginBottom: 12 }}>We do not sell your personal information. We share data only in these limited circumstances:</p>
            <ul style={{ paddingLeft: 22 }}>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Service providers:</strong> hosting, analytics, payment, communication (WhatsApp, email/SMS providers), and customer-support tools that process data on our behalf under strict confidentiality.</li>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Advertising partners:</strong> Meta, Google and similar platforms receive hashed identifiers and conversion events to optimise the ads we run.</li>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Legal & safety:</strong> when required by law, court order, or to protect rights, property, and safety.</li>
              <li><strong style={{ color: C.textPrimary }}>Business transfers:</strong> in case of a merger, acquisition, or asset sale, where data may be transferred subject to this Policy.</li>
            </ul>
          </LegalSection>

          <LegalSection title="5. Your Rights">
            <ul style={{ paddingLeft: 22 }}>
              <li style={{ marginBottom: 8 }}>Access the personal information we hold about you.</li>
              <li style={{ marginBottom: 8 }}>Request correction or deletion of your data.</li>
              <li style={{ marginBottom: 8 }}>Withdraw consent for marketing communications at any time.</li>
              <li style={{ marginBottom: 8 }}>Request a copy of your data in a machine-readable format.</li>
              <li>Lodge a complaint with the relevant data protection authority.</li>
            </ul>
            <p style={{ marginTop: 12 }}>To exercise these rights, contact us at <strong style={{ color: C.cyan }}>support@transformica.in</strong>. We will respond within 30 days.</p>
          </LegalSection>

          <LegalSection title="6. Data Security">
            <p>We implement reasonable administrative, technical, and physical safeguards designed to protect your information from unauthorised access, alteration, disclosure, or destruction. These measures include encryption in transit (HTTPS), restricted access controls, and regular security reviews. No system, however, is 100% secure; you use our services at your own risk.</p>
          </LegalSection>

          <LegalSection title="7. Data Retention">
            <p>We retain your personal information for as long as your account is active and for a reasonable period thereafter to comply with legal obligations, resolve disputes, and enforce our agreements. You may request deletion of your account and associated data at any time, subject to applicable retention requirements.</p>
          </LegalSection>

          <LegalSection title="8. Children's Privacy">
            <p>Our services are intended for users aged 18 and above. We do not knowingly collect personal information from children under 18. If you believe a minor has provided us information, please contact us so we can delete it promptly.</p>
          </LegalSection>

          <LegalSection title="9. International Transfers">
            <p>Your information is primarily stored on servers located in India. Where data is processed outside India by our service providers, we take steps to ensure equivalent protection through contractual and technical safeguards.</p>
          </LegalSection>

          <LegalSection title="10. Updates to This Policy">
            <p>We may update this Privacy Policy from time to time. The "Last updated" date at the top reflects the latest revision. Material changes will be notified through the website or email.</p>
          </LegalSection>

          <LegalSection title="11. Contact Us">
            <p>For any questions about this Privacy Policy or our data practices, please reach out to:</p>
            <p style={{ marginTop: 12, color: C.textPrimary }}>
              <strong>Novablitz Smart Fitness Pvt Ltd</strong><br />
              Email: <a href="mailto:support@transformica.in" style={{ color: C.cyan }}>support@transformica.in</a><br />
              Phone: +91 9899901124 / +91 8595432548<br />
              Registered office: Noida Sector 132, Uttar Pradesh, India
            </p>
          </LegalSection>
        </div>
      </section>
    </div>
  );
}

/* ─────────────────────────── TERMS & CONDITIONS PAGE ─────────────────────────── */
function TermsPage() {
  return (
    <div style={{ paddingTop: 100, minHeight: "100vh" }}>
      <section style={{ padding: "60px clamp(16px,4vw,60px) 100px" }}>
        <div style={{ maxWidth: 880, margin: "0 auto" }}>
          <div style={{ marginBottom: 56 }}>
            <div style={{ fontSize: 13,  color: C.cyan,  fontWeight: 700, marginBottom: 12 }}>Legal</div>
            <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: "clamp(38px, 5vw, 64px)", letterSpacing: "-0.02em", lineHeight: 1.12, marginBottom: 18 }}>
              Terms & Conditions
            </h1>
            <p style={{ color: C.textMuted, fontSize: 15, lineHeight: 1.7 }}>
              Last updated: 15 May 2026 · By accessing or using Transformica, you agree to be bound by these Terms & Conditions ("Terms"). If you do not agree, please do not use the services.
            </p>
          </div>

          <LegalSection title="1. Acceptance of Terms">
            <p>By creating an account, subscribing to a plan, or otherwise using the Transformica website, mobile application, or coaching services (collectively, the "Services"), you agree to these Terms, our Privacy Policy, and any additional terms applicable to specific features.</p>
          </LegalSection>

          <LegalSection title="2. Eligibility">
            <p>You must be at least 18 years old and capable of forming a legally binding contract under Indian law to use our Services. By using Transformica, you confirm you meet these requirements. Use by minors is strictly prohibited.</p>
          </LegalSection>

          <LegalSection title="3. Health & Medical Disclaimer">
            <p style={{ marginBottom: 12 }}>Transformica provides general fitness, nutrition, and lifestyle guidance. <strong style={{ color: C.textPrimary }}>We do not provide medical advice, diagnosis, or treatment.</strong> Our coaches are fitness and nutrition professionals, not licensed medical doctors.</p>
            <p style={{ marginBottom: 12 }}>You agree to consult a qualified healthcare professional before beginning any exercise or nutrition program, especially if you have or suspect any medical condition, are pregnant, postpartum, or are taking medication. You assume all risks associated with physical exercise.</p>
            <p>By participating, you represent that you are physically and mentally fit to undertake the activities prescribed and that you have obtained any necessary medical clearance.</p>
          </LegalSection>

          <LegalSection title="4. No Guaranteed Results">
            <p>Individual results vary based on genetics, adherence, lifestyle, medical history, and many other factors. Testimonials and transformation photos shown on the Services represent individual experiences and are not guarantees of similar outcomes for any specific user. Transformica makes no warranty regarding the level or speed of results you will achieve.</p>
          </LegalSection>

          <LegalSection title="5. Subscriptions, Billing & Refunds">
            <ul style={{ paddingLeft: 22 }}>
              <li style={{ marginBottom: 8 }}>Plan prices, durations, and inclusions are displayed at the point of purchase and may change from time to time.</li>
              <li style={{ marginBottom: 8 }}>All payments are processed through third-party gateways. By subscribing, you authorise the applicable charges.</li>
              <li style={{ marginBottom: 8 }}><strong style={{ color: C.textPrimary }}>Money-back guarantee:</strong> Transformica Pro and Pro Max plans include a 7-day money-back guarantee from the date of activation. Refund requests after 7 days will not be entertained.</li>
              <li style={{ marginBottom: 8 }}>Transformica Lite and supplement purchases are non-refundable once delivered or activated.</li>
              <li>Refunds are processed to the original payment method within 7–14 business days of approval.</li>
            </ul>
          </LegalSection>

          <LegalSection title="6. User Accounts & Conduct">
            <p style={{ marginBottom: 12 }}>You are responsible for safeguarding your account credentials and for any activity under your account. You agree not to:</p>
            <ul style={{ paddingLeft: 22 }}>
              <li style={{ marginBottom: 6 }}>Share your account or plan with another person.</li>
              <li style={{ marginBottom: 6 }}>Resell, redistribute, or commercially exploit our content.</li>
              <li style={{ marginBottom: 6 }}>Reverse-engineer, scrape, or otherwise misuse the Services.</li>
              <li style={{ marginBottom: 6 }}>Submit false or misleading information.</li>
              <li>Engage in any conduct that disrupts or harms the Services or other users.</li>
            </ul>
          </LegalSection>

          <LegalSection title="7. Intellectual Property">
            <p>All content on the Transformica website, app, and within delivered programs — including text, graphics, logos, video, plans, and methodology — is the property of Novablitz Smart Fitness Pvt Ltd or its licensors and is protected by copyright and other applicable laws. You receive a limited, non-transferable licence to access and use the content solely for your personal, non-commercial use.</p>
          </LegalSection>

          <LegalSection title="8. Limitation of Liability">
            <p style={{ marginBottom: 12 }}>To the maximum extent permitted by law, Transformica, its founders, employees, coaches, and partners shall not be liable for:</p>
            <ul style={{ paddingLeft: 22, marginBottom: 12 }}>
              <li style={{ marginBottom: 6 }}>Any direct, indirect, incidental, special, consequential, or punitive damages arising from your use of (or inability to use) the Services.</li>
              <li style={{ marginBottom: 6 }}>Personal injury, illness, or death resulting from following any plan or recommendation, where you have failed to obtain medical clearance.</li>
              <li style={{ marginBottom: 6 }}>Loss of data, profits, goodwill, or business opportunity.</li>
              <li>Any acts of third parties, including supplement manufacturers, payment processors, and connected services.</li>
            </ul>
            <p>Our aggregate liability for any claim arising out of or relating to the Services shall not exceed the amount you paid to Transformica in the three (3) months preceding the event giving rise to the claim.</p>
          </LegalSection>

          <LegalSection title="9. Indemnification">
            <p>You agree to indemnify, defend, and hold harmless Novablitz Smart Fitness Pvt Ltd and its representatives from any claims, damages, losses, liabilities, and expenses (including reasonable legal fees) arising from your use of the Services, your violation of these Terms, or your infringement of any third-party right.</p>
          </LegalSection>

          <LegalSection title="10. Third-Party Services">
            <p>The Services may contain links to third-party websites or integrate with third-party tools (e.g., WhatsApp, payment gateways, analytics providers). We are not responsible for the content, privacy practices, or actions of any third party.</p>
          </LegalSection>

          <LegalSection title="11. Modifications & Termination">
            <p>We reserve the right to modify or discontinue any part of the Services at any time without prior notice. We may suspend or terminate your access for any breach of these Terms or for any other reason at our sole discretion. Sections that, by their nature, should survive termination (including disclaimers, limitation of liability, indemnification, and governing law) will continue to apply.</p>
          </LegalSection>

          <LegalSection title="12. Governing Law & Dispute Resolution">
            <p>These Terms are governed by the laws of India. Any dispute arising out of or relating to the Services or these Terms shall be subject to the exclusive jurisdiction of the courts located in Gautam Buddha Nagar (Noida), Uttar Pradesh, India. The parties shall first attempt to resolve disputes amicably through good-faith negotiation before pursuing legal proceedings.</p>
          </LegalSection>

          <LegalSection title="13. Severability & Entire Agreement">
            <p>If any provision of these Terms is found to be unenforceable, the remaining provisions shall continue in full force. These Terms, together with the Privacy Policy, constitute the entire agreement between you and Transformica regarding the Services and supersede all prior understandings.</p>
          </LegalSection>

          <LegalSection title="14. Contact">
            <p style={{ color: C.textPrimary }}>
              <strong>Novablitz Smart Fitness Pvt Ltd</strong><br />
              Email: <a href="mailto:support@transformica.in" style={{ color: C.cyan }}>support@transformica.in</a><br />
              Phone: +91 9899901124 / +91 8595432548<br />
              Registered office: Noida Sector 132, Uttar Pradesh, India
            </p>
          </LegalSection>
        </div>
      </section>
    </div>
  );
}

/* ─────────────────────────── FOOTER ─────────────────────────── */
const ADDRESSES = [
  "Noida Sector 132, Uttar Pradesh",
  "Sector 44, Gurugram, Haryana",
  "Ramghat Road, Aligarh, Uttar Pradesh",
];

function Footer({ setPage }) {
  const programs = [
    { label: "Fat Loss", msg: "Fat Loss" },
    { label: "Muscle Building", msg: "Muscle Building" },
    { label: "PCOS / PCOD Care", msg: "PCOS Care" },
    { label: "Injury Rehab", msg: "Injury Rehab" },
    { label: "Postpartum Recovery", msg: "Postpartum Recovery" },
    { label: "Body Recomposition", msg: "Body Recomposition" },
  ];

  const linkStyle = {
    color: C.textMuted, fontSize: 13, marginBottom: 10, cursor: "pointer",
    textDecoration: "none", display: "block", transition: "color 0.2s",
    background: "none", border: "none", padding: 0, textAlign: "left",
    fontFamily: "'Outfit', sans-serif",
  };

  const goToPricing = () => {
    setPage("home");
    setTimeout(() => document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" }), 100);
  };
  const goToFaq = () => {
    setPage("home");
    setTimeout(() => document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" }), 100);
  };

  return (
    <footer style={{ background: C.bg2, borderTop: `1px solid ${C.border}`, padding: "70px clamp(16px,4vw,60px) 30px" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr 1fr 1.3fr",
          gap: 40,
          marginBottom: 48,
        }} className="footer-grid">
          {/* Brand */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, cursor: "pointer" }} onClick={() => setPage("home")}>
              <img src={LogoImage} alt="Transformica" style={{ width: 42, height: 42, objectFit: "contain" }} />
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 24, letterSpacing: "-0.02em", color: C.cyan, fontWeight: 600 }}>Transformica</div>
            </div>
            <p style={{ color: C.textMuted, fontSize: 14, lineHeight: 1.7, marginBottom: 14 }}>
              Novablitz Smart Fitness Pvt Ltd<br />
              Science-backed fitness coaching for every Indian.
            </p>
            <a
              href={waWithMessage("Hi Transformica, I'd like to learn more about your programs.")}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                background: "#25D366", color: "#fff",
                padding: "10px 18px", borderRadius: 99,
                fontSize: 14, fontWeight: 600, textDecoration: "none",
                fontFamily: FONT_BODY,
              }}
            >
              <MessageCircle size={15} /> Chat on WhatsApp
            </a>
          </div>

          {/* Programs */}
          <div>
            <div style={{ fontWeight: 700, fontSize: 14,   marginBottom: 16, color: C.textPrimary, fontFamily: FONT_BODY }}>Programs</div>
            {programs.map((p) => (
              <a
                key={p.label}
                href={programWA(p.msg)}
                target="_blank"
                rel="noreferrer"
                style={linkStyle}
                onMouseEnter={(e) => { e.currentTarget.style.color = C.cyan; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = C.textMuted; }}
              >
                {p.label}
              </a>
            ))}
          </div>

          {/* Support */}
          <div>
            <div style={{ fontWeight: 700, fontSize: 14,   marginBottom: 16, color: C.textPrimary, fontFamily: FONT_BODY }}>Support</div>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi Transformica, I need support.")}`}
              target="_blank"
              rel="noreferrer"
              style={linkStyle}
              onMouseEnter={(e) => { e.currentTarget.style.color = C.cyan; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = C.textMuted; }}
            >
              WhatsApp Us
            </a>
            <button onClick={goToFaq} style={linkStyle}
              onMouseEnter={(e) => { e.currentTarget.style.color = C.cyan; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = C.textMuted; }}
            >
              FAQ
            </button>
            <button onClick={goToPricing} style={linkStyle}
              onMouseEnter={(e) => { e.currentTarget.style.color = C.cyan; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = C.textMuted; }}
            >
              Pricing & Plans
            </button>
            <button onClick={() => setPage("privacy")} style={linkStyle}
              onMouseEnter={(e) => { e.currentTarget.style.color = C.cyan; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = C.textMuted; }}
            >
              Privacy Policy
            </button>
            <button onClick={() => setPage("terms")} style={linkStyle}
              onMouseEnter={(e) => { e.currentTarget.style.color = C.cyan; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = C.textMuted; }}
            >
              Terms & Conditions
            </button>
          </div>

          {/* Contact */}
          <div>
            <div style={{ fontWeight: 700, fontSize: 14,   marginBottom: 16, color: C.textPrimary, fontFamily: FONT_BODY }}>Contact</div>

            {/* Addresses */}
            <div style={{ marginBottom: 16 }}>
              {ADDRESSES.map((addr, i) => (
                <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, fontSize: 14, color: C.textMuted, lineHeight: 1.5 }}>
                  <span style={{ color: C.cyan, flexShrink: 0, marginTop: 2 }}>•</span>
                  <span>{addr}</span>
                </div>
              ))}
            </div>

            {/* Phones */}
            <div style={{ marginBottom: 12 }}>
              <a href="tel:+919899901124" style={{ ...linkStyle, color: C.textPrimary, fontWeight: 600, marginBottom: 4, display: "flex", alignItems: "center", gap: 8 }}>
                <Phone size={13} style={{ color: C.cyan }} /> +91 9899901124
              </a>
              <a href="tel:+918595432548" style={{ ...linkStyle, color: C.textPrimary, fontWeight: 600, marginBottom: 0, display: "flex", alignItems: "center", gap: 8 }}>
                <Phone size={13} style={{ color: C.cyan }} /> +91 8595432548
              </a>
            </div>

            {/* Email */}
            <a href="mailto:support@transformica.in" style={{ ...linkStyle, color: C.textPrimary, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
              <MessageCircle size={13} style={{ color: C.cyan }} /> support@transformica.in
            </a>
          </div>
        </div>

        {/* Bottom strip */}
        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ fontSize: 13, color: C.textMuted }}>
            © 2026 Novablitz Smart Fitness Pvt Ltd · All rights reserved
          </div>
          <div style={{ display: "flex", gap: 18, fontSize: 13, color: C.textMuted, alignItems: "center" }}>
            <button onClick={() => setPage("privacy")} style={{ background: "none", border: "none", color: C.textMuted, fontSize: 13, cursor: "pointer", fontFamily: FONT_BODY }}>Privacy</button>
            <button onClick={() => setPage("terms")} style={{ background: "none", border: "none", color: C.textMuted, fontSize: 13, cursor: "pointer", fontFamily: FONT_BODY }}>Terms</button>
            <button
              onClick={() => setPage("admin-supplements")}
              title="Manage supplement products"
              style={{ background: "none", border: "none", color: "rgba(255,255,255,0.18)", fontSize: 12, cursor: "pointer",  fontFamily: FONT_BODY, }}
            >
              Admin
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─────────────────────────── MAIN APP ─────────────────────────── */
const HASH_PAGES = { "#admin": "admin-supplements", "#design": "design" };

export default function TransformicaWebsite() {
  const [page, setPage] = useState(() =>
    (typeof window !== "undefined" && HASH_PAGES[window.location.hash]) || "home"
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  useEffect(() => {
    const onHash = () => {
      if (HASH_PAGES[window.location.hash]) setPage(HASH_PAGES[window.location.hash]);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const getMetaData = () => {
    const baseUrl = "https://transformica.in";
    const meta = {
      home: {
        title: "Transformica - Your Complete Health & Fitness Ecosystem",
        description: "Transform your body, mind, and life with Transformica. Expert human guidance, AI analytics, and a mobile app for sustainable fitness results.",
        keywords: "fitness app, health transformation, workout tracker, diet planner, coach guidance",
        canonical: `${baseUrl}/`,
      },
      app: {
        title: "Transformica app: meals, steps and Aasha, built around your coach's plan",
        description: "Log Indian meals five ways, check what your body may be missing, track steps and workouts, and ask Aasha, your AI coach. On Android, with a 7-day free trial; iPhone coming soon.",
        keywords: "fitness app India, calorie tracker Indian food, step tracker, AI fitness coach, Transformica app",
        canonical: `${baseUrl}/app`,
      },
      supplements: {
        title: "Premium Supplements | Transformica Supplement Lab",
        description: "Shop genuine imported supplements at Transformica. Whey protein, creatine, pre-workouts, and more with expert recommendations.",
        keywords: "supplements, whey protein, creatine, pre workout, fitness supplements",
        canonical: `${baseUrl}/supplements`,
      },
      about: {
        title: "About Transformica - Expert Fitness Coaching",
        description: "Learn about Transformica's mission to make fitness accessible. Meet our expert coaches and discover our science-backed approach.",
        keywords: "about fitness app, transformica team, fitness coaching",
        canonical: `${baseUrl}/about`,
      },
      "fitness-test": {
        title: "Fitness Test | Get Your Personalized Plan",
        description: "Take our comprehensive fitness test to get a customized workout and diet plan. Start your transformation journey today.",
        keywords: "fitness test, personalized plan, workout assessment",
        canonical: `${baseUrl}/fitness-test`,
      },
      privacy: {
        title: "Privacy Policy | Transformica",
        description: "Read how Novablitz Smart Fitness Pvt Ltd (Transformica) collects, uses, and protects your information across our website, app, and coaching services.",
        keywords: "privacy policy, transformica, data protection, fitness app privacy",
        canonical: `${baseUrl}/privacy`,
      },
      terms: {
        title: "Terms & Conditions | Transformica",
        description: "Terms governing your use of Transformica's website, mobile app, coaching plans, and supplement purchases.",
        keywords: "terms and conditions, transformica, fitness coaching terms",
        canonical: `${baseUrl}/terms`,
      },
    };
    return meta[page] || meta.home;
  };

  const meta = getMetaData();

  return (
    <>
      <Helmet>
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        <meta name="keywords" content={meta.keywords} />
        <link rel="canonical" href={meta.canonical} />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:url" content={meta.canonical} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={meta.title} />
        <meta name="twitter:description" content={meta.description} />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            "name": "Transformica",
            "description": "Your complete health and fitness ecosystem with AI-powered analytics and human expert guidance.",
            "url": "https://transformica.in",
            "applicationCategory": "HealthApplication",
            "operatingSystem": "Android, iOS",
            "offers": {
              "@type": "Offer",
              "price": "0",
              "priceCurrency": "INR"
            },
            "creator": {
              "@type": "Organization",
              "name": "Novablitz Smart Fitness Pvt Ltd"
            }
          })}
        </script>
      </Helmet>
      <style>{STYLES}</style>
      <style>{`
        @media(max-width:1099px){.hide-mobile{display:none!important}.show-mobile{display:block!important}}
        @media(min-width:1100px){.show-mobile{display:none!important}}
        @media(max-width:767px){
          .nav-bar-inner{height:72px!important}
          .nav-logo-img{width:42px!important;height:42px!important}
          .nav-logo-text{font-size:22px!important;letter-spacing:2px!important}
        }
        @media(min-width:768px) and (max-width:1099px){
          .nav-bar-inner{height:78px!important}
        }
        *{box-sizing:border-box}
      `}</style>

      <SiteNav page={page} setPage={setPage} />

      <main id="main">
        {page === "home" && <HomePage setPage={setPage} />}
        {page === "design" && <DesignPreview />}
        {page === "app" && <AppPage setPage={setPage} />}
        {page === "supplements" && <Supplements setPage={setPage} />}
        {page === "about" && <About setPage={setPage} />}
        {page === "fitness-test" && <FitnessTest setPage={setPage} />}
        {page === "privacy" && <PrivacyPage />}
        {page === "terms" && <TermsPage />}
        {page === "admin-supplements" && <SupplementsAdminPage />}
      </main>

      <WhatsAppFab page={page} />
      <Footer setPage={setPage} />
      <MobileActionBar page={page} setPage={setPage} />
    </>
  );
}
