import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "@ui/Button.jsx";
import Badge from "@ui/Badge.jsx";
import Input from "@ui/Input.jsx";
import Modal from "@ui/Modal.jsx";
import Switch from "@ui/Switch.jsx";
import KPICard from "@ui/KPICard.jsx";
import Select from "@ui/Select.jsx";
import Tabs from "@ui/Tabs.jsx";
import Textarea from "@ui/Textarea.jsx";
import { triggerToast } from "@ui/Toast.jsx";
import Tooltip from "@ui/Tooltip.jsx";
import { Card, CardHeader, CardTitle, CardContent } from "@ui/Card.jsx";
import {
  AlignCenter, AlignLeft, AlignRight, ArrowLeft, ArrowRight,
  BarChart3, CheckCircle2, AlertCircle, Eye, Hash, Info,
  Layers, Lock, Mail, Search, Star, Trash2, TrendingUp, Users, Zap,
} from "lucide-react";

/* ── Design Tokens ───────────────────────────────────────────────────── */
const T = {
  bg: "var(--background)",
  surface: "var(--surface)",
  elevated: "var(--elevated)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  muted2: "var(--text-muted2)",
  border: "var(--border)",
  borderStrong: "var(--border-strong)",
  primary: "var(--primary)",
};

const serif = `'Instrument Serif', 'Iowan Old Style', Georgia, serif`;
const sans = `'Inter', -apple-system, sans-serif`;
const mono = `'JetBrains Mono', ui-monospace, monospace`;

/* ── Section wrapper ─────────────────────────────────────────────────── */
const Section = ({ id, title, subtitle, children }: {
  id: string; title: string; subtitle?: string; children: React.ReactNode;
}) => (
  <section id={id} style={{ marginBottom: 64 }}>
    <div style={{ marginBottom: 24, paddingBottom: 16, borderBottom: `1px solid ${T.border}` }}>
      <h2 style={{ fontFamily: serif, fontSize: 32, fontWeight: 400, color: T.ink, margin: 0 }}>
        {title}
      </h2>
      {subtitle && (
        <p style={{ fontFamily: sans, fontSize: 14, color: T.muted, marginTop: 6, margin: "6px 0 0" }}>
          {subtitle}
        </p>
      )}
    </div>
    {children}
  </section>
);

/* ── Token chip ──────────────────────────────────────────────────────── */
const TokenChip = ({ label, value, bg, text = T.ink }: {
  label: string; value: string; bg: string; text?: string;
}) => (
  <div style={{
    background: bg,
    borderRadius: 12,
    padding: "20px 16px",
    border: `1px solid ${T.border}`,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  }}>
    <div style={{ width: 32, height: 32, borderRadius: 8, background: bg, border: `1px solid ${T.borderStrong}` }} />
    <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: text === T.ink ? T.muted : "rgba(255,255,255,0.7)" }}>
      {label}
    </div>
    <div style={{ fontFamily: mono, fontSize: 11, color: text === T.ink ? T.ink2 : "rgba(255,255,255,0.9)" }}>
      {value}
    </div>
  </div>
);

/* ── Type sample ─────────────────────────────────────────────────────── */
const TypeRow = ({ name, sample, style: s }: { name: string; sample: string; style: React.CSSProperties }) => (
  <div style={{ display: "flex", alignItems: "baseline", gap: 24, padding: "16px 0", borderBottom: `1px solid ${T.border}` }}>
    <div style={{ width: 160, fontFamily: mono, fontSize: 10, color: T.muted, flexShrink: 0 }}>{name}</div>
    <div style={s}>{sample}</div>
  </div>
);

/* ── Demo row ────────────────────────────────────────────────────────── */
const Row = ({ children, gap = 12 }: { children: React.ReactNode; gap?: number }) => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap }}>{children}</div>
);

/* ── Main Component ──────────────────────────────────────────────────── */
export default function UITweaks() {
  const navigate = useNavigate();

  const [modalOpen, setModalOpen] = useState(false);
  const [sw1, setSw1] = useState(true);
  const [sw2, setSw2] = useState(false);
  const [sw3, setSw3] = useState(true);
  const [selectVal, setSelectVal] = useState("");
  const [inputVal, setInputVal] = useState("");
  const [textareaVal, setTextareaVal] = useState("");

  const navLinks = [
    { id: "typography", label: "Typography" },
    { id: "colors", label: "Colors" },
    { id: "buttons", label: "Buttons" },
    { id: "badges", label: "Badges" },
    { id: "inputs", label: "Inputs" },
    { id: "select", label: "Select" },
    { id: "switches", label: "Switches" },
    { id: "kpicards", label: "KPI Cards" },
    { id: "tabs", label: "Tabs" },
    { id: "modals", label: "Modals" },
    { id: "toasts", label: "Toasts" },
    { id: "tooltips", label: "Tooltips" },
  ];

  return (
    <div style={{ background: T.bg, margin: "-32px -36px", minHeight: "calc(100vh - 64px)", display: "flex" }}>

      {/* ── Sticky sidebar nav ── */}
      <nav style={{
        width: 200,
        flexShrink: 0,
        position: "sticky",
        top: 0,
        height: "100vh",
        padding: "40px 20px",
        borderRight: `1px solid ${T.border}`,
        background: T.surface,
        display: "flex",
        flexDirection: "column",
        gap: 4,
        overflowY: "auto",
      }}>
        <button
          onClick={() => navigate("/settings")}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            fontFamily: mono, fontSize: 10, fontWeight: 700,
            textTransform: "uppercase", letterSpacing: "0.12em",
            color: T.muted, background: "none", border: "none",
            cursor: "pointer", padding: "6px 0", marginBottom: 16,
          }}
        >
          <ArrowLeft size={14} /> Settings
        </button>

        <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.18em", color: T.muted2, marginBottom: 8 }}>
          Components
        </div>

        {navLinks.map(link => (
          <a
            key={link.id}
            href={`#${link.id}`}
            style={{
              fontFamily: sans, fontSize: 13, fontWeight: 500,
              color: T.ink2, textDecoration: "none",
              padding: "7px 10px", borderRadius: 8,
              display: "block", transition: "background 150ms",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = T.elevated)}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            {link.label}
          </a>
        ))}
      </nav>

      {/* ── Main content ── */}
      <main style={{ flex: 1, padding: "48px 56px 80px", overflowY: "auto", maxWidth: 900 }}>

        {/* Header */}
        <div style={{ marginBottom: 56 }}>
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.24em", color: T.muted, marginBottom: 10 }}>
            Hify · Design System
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 60, lineHeight: 0.98, letterSpacing: "-0.015em", margin: "0 0 16px", fontWeight: 400, color: T.ink }}>
            UI <span style={{ fontStyle: "italic", color: T.primary }}>Library</span>
          </h1>
          <p style={{ fontFamily: sans, fontSize: 15, color: T.ink2, lineHeight: 1.6, maxWidth: 560 }}>
            Reference catalogue of all shared components — tokens, typography, interactive elements, and layout primitives used across the application.
          </p>
        </div>

        {/* ── Typography ── */}
        <Section id="typography" title="Typography" subtitle="Three typefaces — serif for display, sans for body, mono for data.">
          <TypeRow name="Display / Serif · 48px" sample="Sous-Directions actives" style={{ fontFamily: serif, fontSize: 48, color: T.ink, fontWeight: 400 }} />
          <TypeRow name="Display / Serif · 32px" sample="Rapport annuel de formation" style={{ fontFamily: serif, fontSize: 32, color: T.ink, fontWeight: 400 }} />
          <TypeRow name="Display / Serif Italic" sample="Exercice en cours" style={{ fontFamily: serif, fontSize: 28, fontStyle: "italic", color: T.primary }} />
          <TypeRow name="Body / Sans · 16px" sample="Index consolidé des unités opérationnelles — gestion du personnel." style={{ fontFamily: sans, fontSize: 16, color: T.ink2, lineHeight: 1.6 }} />
          <TypeRow name="Body / Sans · 14px" sample="Suivi des formations par exercice et indicateurs de performance." style={{ fontFamily: sans, fontSize: 14, color: T.ink2, lineHeight: 1.55 }} />
          <TypeRow name="Label / Sans · 12px bold" sample="Section opérationnelle" style={{ fontFamily: sans, fontSize: 12, fontWeight: 700, color: T.ink2 }} />
          <TypeRow name="Mono · 13px" sample="REF · 001  ·  SESSION 2025  ·  ÉTAT: ACTIF" style={{ fontFamily: mono, fontSize: 13, color: T.ink }} />
          <TypeRow name="Mono label · 10px caps" sample="DIRECTION GÉNÉRALE · ORGANISATION" style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.24em", color: T.muted }} />
          <TypeRow name="Mono data · 18px bold" sample="142" style={{ fontFamily: mono, fontSize: 18, fontWeight: 700, color: T.ink }} />
        </Section>

        {/* ── Colors ── */}
        <Section id="colors" title="Colors" subtitle="Warm neutral palette derived from a parchment base.">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12 }}>
            <TokenChip label="Background" value="#f7f5f0" bg="#f7f5f0" />
            <TokenChip label="Surface" value="#ffffff" bg="#ffffff" />
            <TokenChip label="Elevated" value="#fbfaf6" bg="#fbfaf6" />
            <TokenChip label="Border" value="rgba(24,22,15,0.08)" bg="rgba(24,22,15,0.08)" />
            <TokenChip label="Border Strong" value="rgba(24,22,15,0.16)" bg="rgba(24,22,15,0.16)" />
            <TokenChip label="Ink" value="#18160f" bg="#18160f" text="white" />
            <TokenChip label="Ink 2" value="#4a463b" bg="#4a463b" text="white" />
            <TokenChip label="Muted" value="#8a8374" bg="#8a8374" text="white" />
            <TokenChip label="Muted 2" value="#b8b3a4" bg="#b8b3a4" />
            <TokenChip label="Primary" value="oklch(0.48 0.14 35)" bg="oklch(0.48 0.14 35)" text="white" />
            <TokenChip label="Primary Soft" value="oklch(0.95 0.02 35)" bg="oklch(0.95 0.02 35)" />
            <TokenChip label="Success" value="#059669" bg="#059669" text="white" />
            <TokenChip label="Warning" value="#D97706" bg="#D97706" text="white" />
            <TokenChip label="Danger" value="#e4241c" bg="#e4241c" text="white" />
            <TokenChip label="Info" value="#2563EB" bg="#2563EB" text="white" />
          </div>
        </Section>

        {/* ── Buttons ── */}
        <Section id="buttons" title="Buttons" subtitle="Five variants · three sizes · icon-only · loading · disabled · toolbar.">
          <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>

            {/* Variants */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>Variants</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
                {(["primary", "secondary", "outline", "ghost", "danger"] as const).map(v => (
                  <div key={v} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                    <Button variant={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</Button>
                    <code style={{ fontFamily: mono, fontSize: 9, color: T.muted, background: T.elevated, padding: "2px 7px", borderRadius: 5, border: `1px solid ${T.border}` }}>
                      variant="{v}"
                    </code>
                  </div>
                ))}
              </div>
            </div>

            {/* Sizes + icon-only */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>Sizes + icon-only</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-end" }}>
                {(["sm", "md", "lg"] as const).map(s => (
                  <div key={s} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                    <Button variant="primary" size={s}>
                      {s === "sm" ? "Small" : s === "md" ? "Medium" : "Large"}
                    </Button>
                    <code style={{ fontFamily: mono, fontSize: 9, color: T.muted, background: T.elevated, padding: "2px 7px", borderRadius: 5, border: `1px solid ${T.border}` }}>
                      size="{s}"
                    </code>
                  </div>
                ))}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <Button variant="secondary" size="icon"><Search size={16} /></Button>
                  <code style={{ fontFamily: mono, fontSize: 9, color: T.muted, background: T.elevated, padding: "2px 7px", borderRadius: 5, border: `1px solid ${T.border}` }}>
                    size="icon"
                  </code>
                </div>
              </div>
            </div>

            {/* Icon combinations */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>Icon combinations</div>
              <Row>
                <Button variant="primary" leftIcon={<Star size={14} />}>Left icon</Button>
                <Button variant="secondary" rightIcon={<Zap size={14} />}>Right icon</Button>
                <Button variant="outline" leftIcon={<Users size={14} />} rightIcon={<ArrowRight size={14} />}>Both</Button>
                <Button variant="ghost" size="icon"><Search size={16} /></Button>
                <Button variant="secondary" size="icon"><Star size={16} /></Button>
                <Button variant="danger" size="icon"><Trash2 size={16} /></Button>
              </Row>
            </div>

            {/* States */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>States</div>
              <Row>
                <Button variant="primary" isLoading>Saving…</Button>
                <Button variant="secondary" isLoading>Loading…</Button>
                <Button variant="primary" disabled>Disabled</Button>
                <Button variant="secondary" disabled>Disabled</Button>
                <Button variant="ghost" disabled>Disabled</Button>
              </Row>
            </div>

            {/* Toolbar */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>Toolbar / button group</div>
              <div style={{ display: "inline-flex", background: T.elevated, border: `1px solid ${T.border}`, borderRadius: 14, padding: 4, gap: 2 }}>
                {[
                  { icon: <AlignLeft size={15} />, active: true },
                  { icon: <AlignCenter size={15} />, active: false },
                  { icon: <AlignRight size={15} />, active: false },
                ].map(({ icon, active }, i) => (
                  <button key={i} style={{
                    width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center",
                    borderRadius: 10, border: "none", cursor: "pointer",
                    background: active ? T.surface : "transparent",
                    color: active ? T.primary : T.muted,
                    boxShadow: active ? "0 1px 3px rgba(0,0,0,0.07)" : "none",
                    transition: "all 150ms",
                  }}>
                    {icon}
                  </button>
                ))}
                <div style={{ width: 1, height: 24, background: T.border, alignSelf: "center", margin: "0 2px" }} />
                {[<Search size={15} />, <Star size={15} />, <Zap size={15} />].map((icon, i) => (
                  <button key={i} style={{
                    width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center",
                    borderRadius: 10, border: "none", cursor: "pointer",
                    background: "transparent", color: T.muted, transition: "all 150ms",
                  }}>
                    {icon}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </Section>

        {/* ── Badges ── */}
        <Section id="badges" title="Badges" subtitle="Six semantic variants — labels, status rows, and filter chips.">
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

            {/* All variants with icons */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>All variants</div>
              <Row gap={8}>
                {([
                  { variant: "neutral",  icon: <Hash size={10} />,        label: "Neutral"  },
                  { variant: "primary",  icon: <Star size={10} />,        label: "Primary"  },
                  { variant: "success",  icon: <CheckCircle2 size={10} />, label: "Success"  },
                  { variant: "warning",  icon: <AlertCircle size={10} />,  label: "Warning"  },
                  { variant: "danger",   icon: <Trash2 size={10} />,       label: "Danger"   },
                  { variant: "info",     icon: <Info size={10} />,         label: "Info"     },
                ] as const).map(({ variant, icon, label }) => (
                  <Badge key={variant} variant={variant}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>{icon}{label}</span>
                  </Badge>
                ))}
              </Row>
            </div>

            {/* Status in a list */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>Status in context</div>
              <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 14, overflow: "hidden", maxWidth: 520 }}>
                {[
                  { name: "Formation bureautique",   dept: "DSI", v: "success", label: "Complétée"  },
                  { name: "Sécurité des systèmes",   dept: "DRH", v: "warning", label: "En cours"   },
                  { name: "Management avancé",        dept: "DAF", v: "neutral", label: "Planifiée"  },
                  { name: "Gestion de projet",        dept: "DO",  v: "danger",  label: "Annulée"    },
                ].map(({ name, dept, v, label }, i, arr) => (
                  <div key={name} style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "13px 18px",
                    borderBottom: i < arr.length - 1 ? `1px solid ${T.border}` : "none",
                  }}>
                    <div>
                      <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.ink }}>{name}</div>
                      <div style={{ fontFamily: mono, fontSize: 10, color: T.muted2, marginTop: 2 }}>{dept}</div>
                    </div>
                    <Badge variant={v as "success" | "warning" | "neutral" | "danger"}>{label}</Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Filter chips */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>Filter chips</div>
              <Row gap={6}>
                {(["Bureautique", "Management", "Sécurité", "Langues", "RH", "Informatique"] as const).map((tag, i) => (
                  <div key={tag} style={{
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "5px 10px 5px 12px",
                    background: i === 0 ? "oklch(0.95 0.02 35)" : T.surface,
                    border: `1px solid ${i === 0 ? T.primary : T.border}`,
                    borderRadius: 999, cursor: "pointer",
                    fontFamily: mono, fontSize: 10, fontWeight: 700,
                    textTransform: "uppercase" as const, letterSpacing: "0.1em",
                    color: i === 0 ? T.primary : T.ink2,
                    transition: "all 150ms",
                  }}>
                    {tag}
                    <span style={{
                      width: 14, height: 14, borderRadius: "50%",
                      background: i === 0 ? T.primary : T.border,
                      color: i === 0 ? "white" : T.muted,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 9, flexShrink: 0,
                    }}>×</span>
                  </div>
                ))}
                <div style={{
                  padding: "5px 12px", border: `1px dashed ${T.border}`, borderRadius: 999,
                  fontFamily: mono, fontSize: 10, fontWeight: 700, cursor: "pointer",
                  textTransform: "uppercase" as const, letterSpacing: "0.1em", color: T.muted,
                }}>
                  + Ajouter
                </div>
              </Row>
            </div>

          </div>
        </Section>

        {/* ── Inputs ── */}
        <Section id="inputs" title="Inputs & Textarea" subtitle="Labels, icon slots, validation states, character counting, and disabled.">
          <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>

            {/* Input variants */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>Input variants</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 640 }}>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>Default</div>
                  <Input placeholder="Nom complet" value={inputVal} onChange={e => setInputVal(e.target.value)} />
                </div>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>E-mail + icon</div>
                  <Input placeholder="adresse@email.com" icon={Mail} type="email" />
                </div>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>Password</div>
                  <Input placeholder="••••••••" icon={Lock} type="password" />
                </div>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>Search</div>
                  <Input placeholder="Rechercher une formation…" icon={Search} />
                </div>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>Error state</div>
                  <Input placeholder="Identifiant" error="Ce champ est requis." />
                </div>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>Disabled</div>
                  <Input placeholder="Non modifiable" disabled />
                </div>

              </div>
            </div>

            {/* Textarea variants */}
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 14 }}>Textarea variants</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 640 }}>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>Default + char count</div>
                  <Textarea
                    placeholder="Saisir des remarques…"
                    value={textareaVal}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setTextareaVal(e.target.value)}
                    rows={3}
                  />
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 5 }}>
                    <span style={{
                      fontFamily: mono, fontSize: 9, color: textareaVal.length > 400 ? "#e4241c" : T.muted2,
                      transition: "color 200ms",
                    }}>
                      {textareaVal.length} / 500
                    </span>
                  </div>
                </div>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>With label prop</div>
                  <Textarea label="Observations" placeholder="Observations sur la formation…" rows={3} />
                </div>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>Error state</div>
                  <Textarea placeholder="Ce champ est requis" error="Ce champ ne peut pas être vide." rows={3} />
                </div>

                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted2, marginBottom: 6 }}>Disabled</div>
                  <Textarea placeholder="Non modifiable" disabled rows={3} />
                </div>

              </div>
            </div>

          </div>
        </Section>

        {/* ── Select ── */}
        <Section id="select" title="Select" subtitle="Searchable portal dropdown — never clipped by overflow.">
          <div style={{ maxWidth: 320 }}>
            <Select
              label="Département"
              placeholder="Sélectionner un département…"
              value={selectVal}
              onChange={setSelectVal}
              options={[
                { value: "rh", label: "Ressources Humaines", subLabel: "DRH" },
                { value: "it", label: "Informatique", subLabel: "DSI" },
                { value: "fin", label: "Finances", subLabel: "DAF" },
                { value: "ops", label: "Opérations", subLabel: "DO" },
                { value: "jur", label: "Juridique", subLabel: "DJ" },
              ]}
            />
          </div>
        </Section>

        {/* ── Switches ── */}
        <Section id="switches" title="Switches" subtitle="Toggle controls for binary settings.">
          <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 360 }}>
            {([
              { label: "Notifications activées", val: sw1, set: setSw1 },
              { label: "Mode compact", val: sw2, set: setSw2 },
              { label: "Synchronisation auto", val: sw3, set: setSw3 },
            ] as { label: string; val: boolean; set: (v: boolean) => void }[]).map(({ label, val, set }) => (
              <div key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: T.surface, borderRadius: 12, border: `1px solid ${T.border}` }}>
                <div>
                  <div style={{ fontFamily: sans, fontSize: 14, fontWeight: 600, color: T.ink }}>{label}</div>
                  <div style={{ fontFamily: sans, fontSize: 12, color: T.muted, marginTop: 2 }}>{val ? "Activé" : "Désactivé"}</div>
                </div>
                <Switch checked={val} onCheckedChange={set} />
              </div>
            ))}
          </div>
        </Section>

        {/* ── KPI Cards ── */}
        <Section id="kpicards" title="KPI Cards" subtitle="Metric tiles with trend indicators.">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
            <KPICard title="Personnel actif" value="284" icon={Users} trend={12} color="oklch(0.48 0.14 35)" />
            <KPICard title="Formations planifiées" value="47" icon={BarChart3} trend={-3} color="#2563EB" trendLabel="vs trimestre précédent" />
            <KPICard title="Taux de complétion" value="91%" icon={CheckCircle2} trend={0} color="#059669" />
            <KPICard title="Alertes actives" value="6" icon={AlertCircle} trend={-25} color="#D97706" trendLabel="vs semaine précédente" />
          </div>
        </Section>

        {/* ── Tabs ── */}
        <Section id="tabs" title="Tabs" subtitle="Segmented navigation control.">
          <Tabs
            defaultValue="overview"
            tabs={[
              {
                id: "overview",
                label: "Overview",
                icon: <Eye size={14} />,
                content: (
                  <div style={{ padding: "24px", background: T.surface, borderRadius: 16, border: `1px solid ${T.border}` }}>
                    <p style={{ fontFamily: sans, fontSize: 14, color: T.ink2, margin: 0, lineHeight: 1.6 }}>
                      Vue d'ensemble — données agrégées de l'exercice en cours. Toutes les unités opérationnelles, taux de réalisation, et alertes actives.
                    </p>
                  </div>
                ),
              },
              {
                id: "details",
                label: "Details",
                icon: <Hash size={14} />,
                badge: "12",
                content: (
                  <div style={{ padding: "24px", background: T.surface, borderRadius: 16, border: `1px solid ${T.border}` }}>
                    <p style={{ fontFamily: sans, fontSize: 14, color: T.ink2, margin: 0, lineHeight: 1.6 }}>
                      Détails analytiques — répartition par sous-direction, catégorie de formation, et indicateurs de performance individuels.
                    </p>
                  </div>
                ),
              },
              {
                id: "history",
                label: "History",
                icon: <TrendingUp size={14} />,
                content: (
                  <div style={{ padding: "24px", background: T.surface, borderRadius: 16, border: `1px solid ${T.border}` }}>
                    <p style={{ fontFamily: sans, fontSize: 14, color: T.ink2, margin: 0, lineHeight: 1.6 }}>
                      Historique — évolution sur les exercices précédents, comparatifs et tendances long terme.
                    </p>
                  </div>
                ),
              },
            ]}
          />
        </Section>

        {/* ── Modals ── */}
        <Section id="modals" title="Modals" subtitle="Overlay dialogs with backdrop blur.">
          <Button variant="primary" leftIcon={<Layers size={14} />} onClick={() => setModalOpen(true)}>
            Open Modal
          </Button>
          <Modal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Exemple de dialogue"
            footer={
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="ghost" onClick={() => setModalOpen(false)}>Annuler</Button>
                <Button variant="primary" onClick={() => setModalOpen(false)}>Confirmer</Button>
              </div>
            }
          >
            <p style={{ fontFamily: sans, fontSize: 14, color: T.ink2, lineHeight: 1.65, margin: 0 }}>
              Cette boîte de dialogue illustre le composant <code style={{ fontFamily: mono, fontSize: 12, background: T.elevated, padding: "2px 6px", borderRadius: 4 }}>Modal</code>.
              Elle supporte un titre, un corps de contenu scrollable, et un footer fixe pour les actions.
            </p>
            <div style={{ marginTop: 20 }}>
              <Input placeholder="Champ dans la modal" />
            </div>
          </Modal>
        </Section>

        {/* ── Toasts ── */}
        <Section id="toasts" title="Toasts" subtitle="Non-blocking notification system.">
          <Row>
            <Button
              variant="ghost"
              leftIcon={<CheckCircle2 size={14} style={{ color: "#059669" }} />}
              onClick={() => triggerToast("Opération réalisée avec succès.", "success")}
            >
              Success
            </Button>
            <Button
              variant="ghost"
              leftIcon={<AlertCircle size={14} style={{ color: "#e4241c" }} />}
              onClick={() => triggerToast("Une erreur est survenue.", "error")}
            >
              Error
            </Button>
            <Button
              variant="ghost"
              leftIcon={<Info size={14} style={{ color: "#2563EB" }} />}
              onClick={() => triggerToast("Mise à jour disponible.", "info")}
            >
              Info
            </Button>
          </Row>
        </Section>

        {/* ── Tooltips ── */}
        <Section id="tooltips" title="Tooltips" subtitle="Contextual hints attached to any element.">
          <Row gap={20}>
            <Tooltip content="Afficher le rapport complet" position="top">
              <Button variant="secondary" leftIcon={<Eye size={14} />}>Hover me (top)</Button>
            </Tooltip>
            <Tooltip content="Synchroniser les données" position="bottom">
              <Button variant="secondary">Hover me (bottom)</Button>
            </Tooltip>
            <Tooltip content="Ajouter un élément" position="right">
              <Button variant="secondary">Hover me (right)</Button>
            </Tooltip>
          </Row>
        </Section>

        {/* ── Card ── */}
        <Section id="cards" title="Cards" subtitle="Composable surface container.">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 680 }}>
            <Card>
              <CardHeader>
                <CardTitle>Rapport trimestriel</CardTitle>
              </CardHeader>
              <CardContent>
                <p style={{ fontFamily: sans, fontSize: 13, color: T.muted, margin: 0 }}>
                  Synthèse des formations réalisées au cours du dernier trimestre par unité.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Alertes</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <Badge variant="warning">3 échéances proches</Badge>
                  <Badge variant="danger">1 formation annulée</Badge>
                  <Badge variant="success">Toutes les unités à jour</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </Section>

      </main>
    </div>
  );
}
