import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Building2, Users, Activity, CheckSquare,
  Settings, FileSpreadsheet, FileText, Wallet, ChevronRight,
  LogOut, Search, Plus, Download, RefreshCw, AlertCircle,
  Clock, X, ArrowUpRight, TrendingUp,
  Globe, Power, Loader2, ExternalLink
} from "lucide-react";
import { FloatingNav } from "../../components/layout/FloatingNav";
import { type TreeNode } from "../../hooks/useSidebar";

// ─── Tokens ────────────────────────────────────────────────────────────────
const PAPER   = "#020617"; // Deep dark navy
const WHITE   = "#ffffff";
const NAVY    = "#0b1829";
const ACCENT  = "#E3121E"; 
const ACCENT_S = "rgba(227, 18, 30, 0.15)";
const ACCENT_B = "rgba(227, 18, 30, 0.3)";
const INK     = "rgba(255, 255, 255, 0.95)";
const MUTED   = "rgba(255, 255, 255, 0.45)";
const SOFT    = "rgba(255, 255, 255, 0.04)";
const BORD    = "rgba(255, 255, 255, 0.08)";
const SUCCESS = "#22c55e";
const WARN    = "#eab308";
const DANGER  = "#ef4444";
const INFO    = "#3b82f6";

const serif = `'Instrument Serif', Georgia, serif`;
const sans  = `'Inter', system-ui, -apple-system, sans-serif`;
const mono  = `'JetBrains Mono', ui-monospace, monospace`;

const CARD: React.CSSProperties = {
  background: "rgba(255, 255, 255, 0.03)",
  borderRadius: 20,
  backdropFilter: "blur(12px)",
  border: "1px solid rgba(255, 255, 255, 0.06)",
  boxShadow: "0 4px 24px rgba(0,0,0,0.2)",
  padding: 20,
};

const DARK_CARD = CARD; // Alias for consistency
const DARK_EYE = "rgba(255, 255, 255, 0.4)";
const DARK_SUB = "rgba(255, 255, 255, 0.55)";
const DARK_INK = "rgba(255, 255, 255, 0.95)";

// ─── Data ────────────────────────────────────────────────────────────────────
const DEPTS = [
  { code: "DTEC",  name: "Direction Technique",                   staff: 312, done: 71, total: 88,  budget: 12_600_000, used: 9_576_000 },
  { code: "DOPS",  name: "Direction des Opérations",              staff: 234, done: 49, total: 63,  budget:  8_400_000, used: 6_552_000 },
  { code: "DFL",   name: "Direction Fret & Logistique",           staff: 143, done: 41, total: 55,  budget:  4_900_000, used: 4_361_000 },
  { code: "DCOM",  name: "Direction Commerciale",                 staff: 187, done: 41, total: 41,  budget:  5_200_000, used: 4_732_000 },
  { code: "DRH",   name: "Direction des Ressources Humaines",     staff: 67,  done: 20, total: 28,  budget:  2_100_000, used:   882_000 },
  { code: "DQS",   name: "Direction Qualité & Sécurité des Vols", staff: 78,  done: 28, total: 34,  budget:  3_100_000, used: 2_108_000 },
  { code: "DFIN",  name: "Direction Financière",                  staff: 89,  done: 11, total: 19,  budget:  2_800_000, used: 1_624_000 },
  { code: "DFORM", name: "Direction de la Formation",             staff: 45,  done: 28, total: 28,  budget:  1_400_000, used: 1_330_000 },
  { code: "DSI",   name: "Direction Systèmes d'Information",      staff: 56,  done: 14, total: 22,  budget:  1_800_000, used: 1_008_000 },
  { code: "DMKT",  name: "Direction Marketing & Communication",   staff: 29,  done:  9, total: 14,  budget:    980_000, used:   558_600 },
];

const ATE_PROGS = ["Nav. Aérienne", "Météorologie", "Sécurité Vols", "Gestion Carb.", "Urgences"];
type AteStatus = "certified" | "expiring" | "overdue" | "norecord";

const ATE_ROWS: { name: string; id: string; grade: string; cells: [AteStatus, string][] }[] = [
  { name: "BENALI Karim",      id: "0024", grade: "Cadre",     cells: [["certified","12/06"],["expiring","05/07"],["norecord","—"],    ["certified","11/09"],["certified","03/11"]] },
  { name: "HADJ AHMED Rachid", id: "0031", grade: "Maîtrise",  cells: [["certified","08/03"],["certified","09/07"],["certified","08/03"],["norecord","—"],    ["expiring","02/06"]] },
  { name: "ZEGHIB Mohamed",    id: "0047", grade: "Maîtrise",  cells: [["overdue","04/11"],  ["certified","04/11"],["overdue","04/11"], ["certified","04/11"],["certified","10/08"]] },
  { name: "KHELIF Billal",     id: "0058", grade: "Exécution", cells: [["norecord","—"],    ["expiring","15/02"], ["norecord","—"],    ["expiring","15/02"], ["norecord","—"]]    },
  { name: "MANSOURI Tarek",    id: "0062", grade: "Cadre",     cells: [["certified","02/09"],["norecord","—"],    ["certified","02/09"],["norecord","—"],    ["certified","07/12"]] },
  { name: "AISSAOUI Lyes",     id: "0071", grade: "Maîtrise",  cells: [["expiring","28/06"], ["certified","14/08"],["certified","22/04"],["expiring","28/06"],["certified","11/10"]] },
  { name: "BOUCHENAK Sofiane", id: "0085", grade: "Exécution", cells: [["certified","30/11"],["certified","30/11"],["norecord","—"],   ["certified","30/11"],["overdue","01/03"]]  },
  { name: "FERHAT Djamel",     id: "0093", grade: "Cadre",     cells: [["overdue","07/02"],  ["overdue","07/02"],  ["certified","19/05"],["certified","08/07"],["norecord","—"]]   },
];

const ATE_CFG: Record<AteStatus, { bg: string; fg: string; label: string }> = {
  certified: { bg: "#dcfce7", fg: "#15803d", label: "Certifié"          },
  expiring:  { bg: "#fef9c3", fg: "#a16207", label: "Proche échéance"   },
  overdue:   { bg: "#fee2e2", fg: "#b91c1c", label: "Échu"              },
  norecord:  { bg: "#f3f4f6", fg: "#6b7280", label: "Non renseigné"     },
};

const GRADE_CFG: Record<string, string> = {
  "Cadre": "#2563eb", "Maîtrise": "#7c3aed", "Exécution": "#d97706",
};

const ALERTS = [
  { id: 1, level: "danger", icon: AlertCircle, text: "ATE ZEGHIB M. — 2 habilitations échues",     dept: "DTEC"  },
  { id: 2, level: "warn",   icon: Clock,       text: "Formation ESN expire dans 12 jours",           dept: "DFORM" },
  { id: 3, level: "warn",   icon: Clock,       text: "FERHAT D. — 2 modules en retard",             dept: "DTEC"  },
  { id: 4, level: "info",   icon: TrendingUp,  text: "DFORM atteint 100% de réalisation",           dept: "DFORM" },
  { id: 5, level: "warn",   icon: AlertCircle, text: "Budget DRH exécuté à 42% seulement",          dept: "DRH"   },
];

const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n);
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

// ─── Sidebar item ─────────────────────────────────────────────────────────────
function SideItem({
  icon: Icon, label, active, dim, onClick,
}: {
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
  label: string; active?: boolean; dim?: boolean; onClick?: () => void;
}) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={!dim ? { x: 2 } : {}}
      transition={{ type: "spring", stiffness: 500, damping: 35 }}
      style={{
        display: "flex", alignItems: "center", gap: 10,
        width: "100%", padding: "8px 12px",
        borderRadius: 10, margin: "1px 0",
        background: active ? ACCENT_S : "transparent",
        border: active ? `1px solid ${ACCENT_B}` : "1px solid transparent",
        cursor: dim ? "default" : "pointer", textAlign: "left",
      }}
    >
      <Icon
        size={15}
        style={{ color: active ? ACCENT : `rgba(255,255,255,${dim ? 0.2 : 0.45})`, flexShrink: 0 }}
      />
      <span style={{
        fontFamily: sans, fontSize: 13,
        fontWeight: active ? 500 : 400,
        color: active ? "rgba(255,255,255,0.95)" : `rgba(255,255,255,${dim ? 0.2 : 0.5})`,
        flex: 1,
      }}>
        {label}
      </span>
      {active && (
        <div style={{
          width: 5, height: 5, borderRadius: "50%",
          background: ACCENT, boxShadow: `0 0 6px ${ACCENT}`,
        }} />
      )}
    </motion.button>
  );
}

// ─── Screen shell ─────────────────────────────────────────────────────────────
function Screen({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.25, 0.46, 0.45, 0.94] }}
      style={{ 
        padding: "120px 40px 100px",
        maxWidth: 1400,
        margin: "0 auto",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {children}
    </motion.div>
  );
}

// ─── Page header ──────────────────────────────────────────────────────────────
function PageHeader({ eyebrow, title, sub }: { eyebrow: string; title: React.ReactNode; sub?: string }) {
  return (
    <div style={{ marginBottom: 36 }}>
      <div style={{
        fontFamily: mono, fontSize: 9, fontWeight: 700,
        letterSpacing: "0.22em", textTransform: "uppercase",
        color: "rgba(15, 23, 42, 0.6)", marginBottom: 10,
      }}>
        {eyebrow}
      </div>
      <h1 style={{
        fontFamily: serif, fontSize: 58, lineHeight: 0.95,
        letterSpacing: "-0.02em", fontWeight: 400,
        color: INK, margin: 0,
      }}>
        {title}
      </h1>
      {sub && (
        <p style={{ fontFamily: sans, fontSize: 14, color: MUTED, marginTop: 12, marginBottom: 0 }}>
          {sub}
        </p>
      )}
    </div>
  );
}

// ─── Dashboard screen ─────────────────────────────────────────────────────────
function DashboardScreen() {
  const totalStaff  = DEPTS.reduce((a, d) => a + d.staff, 0);
  const totalDone   = DEPTS.reduce((a, d) => a + d.done, 0);
  const totalTotal  = DEPTS.reduce((a, d) => a + d.total, 0);
  const totalBudget = DEPTS.reduce((a, d) => a + d.budget, 0);
  const totalUsed   = DEPTS.reduce((a, d) => a + d.used, 0);
  const overallPct  = pct(totalDone, totalTotal);
  const budgetPct   = pct(totalUsed, totalBudget);

  return (
    <Screen>
      <PageHeader
        eyebrow="Air Algérie · Plan de formation 2026"
        title={<>Vue<br /><em style={{ color: ACCENT }}>d'ensemble</em></>}
      />

      {/* Hero row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 20 }}>
        {/* Big metric */}
        <motion.div
          whileHover={{ y: -3, boxShadow: "0 8px 32px rgba(0,0,0,0.15)" }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          style={{ ...DARK_CARD, padding: "32px 28px 28px", gridColumn: "span 1" }}
        >
          <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DARK_EYE, marginBottom: 12 }}>
            Effectif total
          </div>
          <div style={{ fontFamily: serif, fontSize: 72, lineHeight: 1, color: DARK_INK, marginBottom: 6 }}>
            {fmt(totalStaff)}
          </div>
          <div style={{ fontFamily: sans, fontSize: 13, color: DARK_SUB }}>agents · 10 directions</div>
        </motion.div>

        {/* Completion */}
        <motion.div
          whileHover={{ y: -3, boxShadow: "0 8px 32px rgba(0,0,0,0.15)" }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          style={{ ...DARK_CARD, padding: "32px 28px 28px", gridColumn: "span 1" }}
        >
          <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DARK_EYE, marginBottom: 12 }}>
            Réalisation formations
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginBottom: 16 }}>
            <span style={{ fontFamily: serif, fontSize: 72, lineHeight: 1, color: DARK_INK }}>{overallPct}</span>
            <span style={{ fontFamily: mono, fontSize: 20, color: ACCENT, marginBottom: 8, fontWeight: 700 }}>%</span>
          </div>
          <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${overallPct}%` }}
              transition={{ duration: 0.9, ease: "easeOut", delay: 0.3 }}
              style={{ height: "100%", borderRadius: 3, background: ACCENT }}
            />
          </div>
          <div style={{ fontFamily: mono, fontSize: 9, color: DARK_SUB, marginTop: 8 }}>{totalDone} / {totalTotal} formations</div>
        </motion.div>

        {/* Budget */}
        <motion.div
          whileHover={{ y: -3, boxShadow: "0 8px 32px rgba(0,0,0,0.15)" }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          style={{ ...DARK_CARD, padding: "32px 28px 28px", gridColumn: "span 1" }}
        >
          <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DARK_EYE, marginBottom: 12 }}>
            Exécution budgétaire
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginBottom: 16 }}>
            <span style={{ fontFamily: serif, fontSize: 72, lineHeight: 1, color: DARK_INK }}>{budgetPct}</span>
            <span style={{ fontFamily: mono, fontSize: 20, color: WARN, marginBottom: 8, fontWeight: 700 }}>%</span>
          </div>
          <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${budgetPct}%` }}
              transition={{ duration: 0.9, ease: "easeOut", delay: 0.45 }}
              style={{ height: "100%", borderRadius: 3, background: WARN }}
            />
          </div>
          <div style={{ fontFamily: mono, fontSize: 9, color: DARK_SUB, marginTop: 8 }}>
            {fmt(totalUsed)} DA / {fmt(totalBudget)} DA
          </div>
        </motion.div>
      </div>

      {/* Lower row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Alerts */}
        <div style={{ ...CARD, padding: "22px 24px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: MUTED }}>
              À surveiller
            </span>
            <span style={{ fontFamily: mono, fontSize: 9, color: DANGER, fontWeight: 700 }}>
              {ALERTS.filter(a => a.level === "danger").length} urgent
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {ALERTS.map((a, i) => {
              const color = a.level === "danger" ? DANGER : a.level === "warn" ? WARN : INFO;
              const bg    = a.level === "danger" ? "rgba(239, 68, 68, 0.12)" : a.level === "warn" ? "rgba(234, 179, 8, 0.1)" : "rgba(59, 130, 246, 0.1)";
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06, duration: 0.2 }}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "9px 12px", borderRadius: 10, background: bg,
                  }}
                >
                  <a.icon size={13} style={{ color, flexShrink: 0 }} />
                  <span style={{ fontFamily: sans, fontSize: 12, color: INK, flex: 1 }}>{a.text}</span>
                  <span style={{
                    fontFamily: mono, fontSize: 8, fontWeight: 700,
                    color, background: "rgba(255, 255, 255, 0.05)", borderRadius: 5,
                    padding: "2px 6px", flexShrink: 0,
                  }}>{a.dept}</span>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Top departments */}
        <div style={{ ...CARD, padding: "22px 24px" }}>
          <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: MUTED, marginBottom: 16 }}>
            Classement · Réalisation
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[...DEPTS].sort((a, b) => pct(b.done, b.total) - pct(a.done, a.total)).slice(0, 5).map((d, i) => {
              const p = pct(d.done, d.total);
              return (
                <div key={d.code} style={{ display: "grid", gridTemplateColumns: "16px 1fr 100px 44px", alignItems: "center", gap: 10 }}>
                  <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: MUTED }}>{i + 1}</span>
                  <div>
                    <div style={{ fontFamily: sans, fontSize: 12, fontWeight: 500, color: INK }}>{d.name}</div>
                  </div>
                  <div style={{ height: 5, borderRadius: 3, background: `rgba(0,0,0,0.06)`, overflow: "hidden" }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${p}%` }}
                      transition={{ duration: 0.7, ease: "easeOut", delay: 0.2 + i * 0.07 }}
                      style={{ height: "100%", borderRadius: 3, background: p === 100 ? SUCCESS : ACCENT }}
                    />
                  </div>
                  <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: p === 100 ? SUCCESS : INK, textAlign: "right" }}>{p}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Screen>
  );
}

// ─── Directions screen ────────────────────────────────────────────────────────
function DirectionsScreen() {
  const [search, setSearch] = useState("");
  const filtered = DEPTS.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.code.toLowerCase().includes(search.toLowerCase())
  );
  const totalStaff  = DEPTS.reduce((a, d) => a + d.staff, 0);
  const totalDone   = DEPTS.reduce((a, d) => a + d.done, 0);
  const totalTotal  = DEPTS.reduce((a, d) => a + d.total, 0);
  const totalBudget = DEPTS.reduce((a, d) => a + d.budget, 0);
  const totalUsed   = DEPTS.reduce((a, d) => a + d.used, 0);

  return (
    <Screen>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 32, marginBottom: 36 }}>
        <div style={{ flex: 1 }}>
          <PageHeader
            eyebrow="Formation · 2026"
            title={<>Directions<br /><em style={{ color: ACCENT }}>& formations</em></>}
          />
        </div>
        <div style={{ display: "flex", gap: 28, paddingBottom: 6, flexShrink: 0 }}>
          {[
            { label: "Effectif",  value: fmt(totalStaff) },
            { label: "Prévues",   value: fmt(totalTotal) },
            { label: "Réalisées", value: fmt(totalDone)  },
          ].map(s => (
            <div key={s.label} style={{ textAlign: "right" }}>
              <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: MUTED, marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontFamily: serif, fontSize: 32, color: INK, lineHeight: 1 }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <div style={{ position: "relative", flex: 1, maxWidth: 380 }}>
          <Search size={13} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: MUTED }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher une direction…"
            style={{
              width: "100%", height: 40, padding: "0 40px 0 38px",
              border: `1px solid ${BORD}`, borderRadius: 10,
              background: "rgba(255,255,255,0.03)", fontFamily: sans, fontSize: 13,
              color: INK, outline: "none", boxSizing: "border-box",
            }}
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: MUTED, display: "flex" }}
            >
              <X size={13} />
            </button>
          )}
        </div>
        <div style={{ flex: 1 }} />
        <button style={{
          display: "flex", alignItems: "center", gap: 6, height: 40, padding: "0 16px",
          borderRadius: 10, border: `1px solid ${BORD}`, background: "rgba(255,255,255,0.03)",
          fontFamily: sans, fontSize: 13, color: MUTED, cursor: "pointer",
        }}>
          <Download size={13} /> Exporter
        </button>
        <button style={{
          display: "flex", alignItems: "center", gap: 7, height: 40, padding: "0 20px",
          borderRadius: 10, border: "none", background: ACCENT, color: WHITE,
          fontFamily: sans, fontSize: 13, fontWeight: 600, cursor: "pointer",
        }}>
          <Plus size={14} /> Nouvelle direction
        </button>
      </div>

      {/* Column headers */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "2.2fr 90px 110px 90px 220px 28px",
        padding: "0 24px 10px",
        fontFamily: mono, fontSize: 8, fontWeight: 700,
        textTransform: "uppercase", letterSpacing: "0.14em", color: MUTED,
      }}>
        <div>Direction</div>
        <div style={{ textAlign: "right" }}>Effectif</div>
        <div style={{ textAlign: "right" }}>Réalisé</div>
        <div style={{ textAlign: "right" }}>Taux</div>
        <div>Budget</div>
        <div />
      </div>

      {/* Rows */}
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {filtered.map((d, i) => {
          const formPct   = pct(d.done, d.total);
          const budPct    = pct(d.used, d.budget);
          const barColor  = formPct === 100 ? SUCCESS : ACCENT;
          return (
            <motion.div
              key={d.code}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.2 }}
              whileHover={{ y: -1, boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}
              style={{
                ...CARD,
                display: "grid",
                gridTemplateColumns: "2.2fr 90px 110px 90px 220px 28px",
                alignItems: "center",
                padding: "0 24px",
                height: 72,
                cursor: "pointer",
                transition: "box-shadow 120ms",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{
                  fontFamily: mono, fontSize: 8, fontWeight: 800,
                  color: WHITE, background: "rgba(15, 23, 42, 0.9)", borderRadius: 5,
                  padding: "3px 7px", letterSpacing: "0.06em", flexShrink: 0,
                }}>{d.code}</span>
                <span style={{ fontFamily: sans, fontSize: 14, fontWeight: 500, color: INK }}>{d.name}</span>
              </div>

              <div style={{ textAlign: "right", fontFamily: mono, fontSize: 15, fontWeight: 700, color: INK, fontVariantNumeric: "tabular-nums" }}>{d.staff}</div>

              <div style={{ textAlign: "right", fontFamily: mono, fontVariantNumeric: "tabular-nums" }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: formPct === 100 ? SUCCESS : INK }}>{d.done}</span>
                <span style={{ fontSize: 11, color: MUTED }}>/{d.total}</span>
              </div>

              <div style={{ textAlign: "right", fontFamily: mono, fontSize: 13, fontWeight: 800, color: formPct === 100 ? SUCCESS : formPct > 70 ? INK : MUTED }}>{formPct}%</div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ fontFamily: mono, fontSize: 8, color: MUTED }}>{fmt(d.used)} DA</span>
                  <span style={{ fontFamily: mono, fontSize: 8, fontWeight: 700, color: budPct >= 95 ? SUCCESS : budPct >= 60 ? WARN : MUTED }}>{budPct}%</span>
                </div>
                <div style={{ height: 5, borderRadius: 3, background: "rgba(0,0,0,0.06)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${budPct}%`, borderRadius: 3, background: budPct >= 95 ? SUCCESS : ACCENT, transition: "width 500ms ease" }} />
                </div>
              </div>

              <ChevronRight size={13} style={{ color: MUTED, justifySelf: "end" }} />
            </motion.div>
          );
        })}

        {filtered.length === 0 && (
          <div style={{ padding: "80px 0", textAlign: "center" }}>
            <p style={{ fontFamily: serif, fontSize: 24, color: MUTED, fontStyle: "italic", margin: 0 }}>Aucun résultat pour « {search} »</p>
          </div>
        )}
      </div>
    </Screen>
  );
}

// ─── ATE screen ───────────────────────────────────────────────────────────────
type AteFilter = "ALL" | "OVERDUE" | "EXPIRING" | "CERTIFIED";

function ATEScreen() {
  const [filter, setFilter] = useState<AteFilter>("ALL");

  const ateCert     = ATE_ROWS.flatMap(r => r.cells).filter(([s]) => s === "certified").length;
  const ateTotal    = ATE_ROWS.length * ATE_PROGS.length;
  const ateOverdue  = ATE_ROWS.flatMap(r => r.cells).filter(([s]) => s === "overdue").length;
  const ateExpiring = ATE_ROWS.flatMap(r => r.cells).filter(([s]) => s === "expiring").length;
  const compliance  = pct(ateCert, ateTotal);

  const filtered = ATE_ROWS.filter(r => {
    if (filter === "ALL")       return true;
    if (filter === "OVERDUE")   return r.cells.some(([s]) => s === "overdue");
    if (filter === "EXPIRING")  return r.cells.some(([s]) => s === "expiring");
    if (filter === "CERTIFIED") return r.cells.every(([s]) => s === "certified");
    return true;
  });

  return (
    <Screen>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 32, marginBottom: 36 }}>
        <div style={{ flex: 1 }}>
          <PageHeader
            eyebrow="ATE · Autorisation de Travail sur Équipement"
            title={<>Matrice de<br /><em style={{ color: ACCENT }}>conformité</em></>}
          />
        </div>
        <div style={{ display: "flex", gap: 24, paddingBottom: 6, flexShrink: 0 }}>
          {[
            { label: "Techniciens",  value: String(ATE_ROWS.length), color: INK  },
            { label: "Conformité",   value: `${compliance}%`,         color: compliance >= 70 ? SUCCESS : DANGER },
            { label: "Échus",        value: String(ateOverdue),        color: ateOverdue  > 0 ? DANGER : SUCCESS },
            { label: "Expirant",     value: String(ateExpiring),       color: ateExpiring > 0 ? WARN   : SUCCESS },
          ].map(s => (
            <div key={s.label} style={{ textAlign: "right" }}>
              <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: MUTED, marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontFamily: serif, fontSize: 32, lineHeight: 1, color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <div style={{ display: "flex", background: "rgba(255,255,255,0.03)", border: `1px solid ${BORD}`, borderRadius: 12, padding: 3, gap: 2 }}>
          {(["ALL", "OVERDUE", "EXPIRING", "CERTIFIED"] as AteFilter[]).map(f => {
            const labels: Record<AteFilter, string> = { ALL: "Tous", OVERDUE: "Échus", EXPIRING: "Expirant", CERTIFIED: "Certifiés" };
            const active = filter === f;
            return (
              <motion.button
                key={f}
                onClick={() => setFilter(f)}
                whileTap={{ scale: 0.97 }}
                style={{
                  padding: "6px 14px", borderRadius: 9,
                  border: "none",
                  background: active ? ACCENT : "transparent",
                  color: active ? WHITE : MUTED,
                  fontFamily: mono, fontSize: 9, fontWeight: 700,
                  textTransform: "uppercase", letterSpacing: "0.06em",
                  cursor: "pointer", transition: "all 120ms",
                }}
              >
                {labels[f]}
              </motion.button>
            );
          })}
        </div>
      </div>

      <div style={{ ...CARD, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
            <thead>
              <tr style={{ background: "rgba(15, 23, 42, 0.95)", borderBottom: `1px solid rgba(255,255,255,0.1)` }}>
                <th style={{ ...TH, textAlign: "left", minWidth: 240, position: "sticky", left: 0, background: "rgba(15, 23, 42, 0.98)", borderRight: `1px solid rgba(255,255,255,0.1)`, zIndex: 2, color: "rgba(255,255,255,0.7)" }}>Technicien</th>
                {ATE_PROGS.map(p => <th key={p} style={{ ...TH, textAlign: "center", minWidth: 120, color: "rgba(255,255,255,0.7)" }}>{p}</th>)}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, ri) => {
                const gradColor = GRADE_CFG[row.grade] ?? MUTED;
                return (
                  <motion.tr key={row.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: ri * 0.05 }} style={{ borderBottom: ri < filtered.length - 1 ? `1px solid rgba(255,255,255,0.05)` : "none" }}>
                    <td style={{ padding: "14px 20px", whiteSpace: "nowrap", position: "sticky", left: 0, background: "rgba(2, 6, 23, 0.98)", borderRight: `2px solid rgba(255,255,255,0.08)`, zIndex: 1, boxShadow: "4px 0 10px rgba(0,0,0,0.2)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 34, height: 34, borderRadius: "50%", background: `${gradColor}18`, border: `1px solid ${gradColor}40`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: sans, fontWeight: 700, fontSize: 13, color: gradColor, flexShrink: 0 }}>{row.name.charAt(0)}</div>
                        <div>
                          <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: INK }}>{row.name}</div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                            <span style={{ fontFamily: mono, fontSize: 9, color: MUTED }}>#{row.id}</span>
                            <span style={{ fontFamily: mono, fontSize: 8, fontWeight: 700, color: gradColor, background: `${gradColor}14`, borderRadius: 4, padding: "1px 5px" }}>{row.grade}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    {row.cells.map(([status, date], ci) => {
                      const cfg = ATE_CFG[status];
                      return (
                        <td key={ci} style={{ padding: "12px 14px", textAlign: "center" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 68, height: 28, borderRadius: 8, background: cfg.bg, color: cfg.fg, fontFamily: mono, fontSize: 10, fontWeight: 700, cursor: "pointer" }}>{date}</span>
                        </td>
                      );
                    })}
                  </motion.tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={ATE_PROGS.length + 1} style={{ padding: "60px 20px", textAlign: "center" }}>
                    <p style={{ fontFamily: serif, fontSize: 20, color: MUTED, fontStyle: "italic", margin: 0 }}>Aucun technicien correspond au filtre sélectionné</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{
          display: "flex", alignItems: "center", flexWrap: "wrap", gap: 16,
          padding: "12px 18px", borderTop: `1px solid ${BORD}`, background: "rgba(15, 23, 42, 0.4)",
        }}>
          {(Object.entries(ATE_CFG) as [AteStatus, typeof ATE_CFG[AteStatus]][]).map(([s, cfg]) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: 3, background: cfg.bg, border: `1px solid ${cfg.fg}40` }} />
              <span style={{ fontFamily: sans, fontSize: 11, color: MUTED }}>{cfg.label}</span>
            </div>
          ))}
          <div style={{ marginLeft: "auto", fontFamily: mono, fontSize: 10, color: MUTED }}>
            {filtered.length} techniciens · {ATE_PROGS.length} modules
          </div>
        </div>
      </div>
    </Screen>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
type Screen = "dashboard" | "directions" | "ate";

export default function Preview() {
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const id = "preview-gfonts";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id; link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;700&family=Inter:wght@300;400;500;600;700&display=swap";
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const timeStr = time.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const dateStr = time.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  const activePath = useMemo(() => {
    if (screen === "dashboard") return "/dashboard";
    if (screen === "directions") return "/directions";
    if (screen === "ate") return "/ate";
    return "/dashboard";
  }, [screen]);

  const navNodes = useMemo(() => ({
    homeTab: { id: "home", label: "Tableau de bord", path: "/dashboard", icon: LayoutDashboard } as TreeNode,
    groupMain: [
      { id: "directions", label: "Directions", path: "/directions", icon: Building2 },
      { id: "personnel", label: "Personnel", path: "/personnel", icon: Users },
      { id: "budget", label: "Budget", path: "/budget", icon: Wallet },
      { id: "import", label: "Import", path: "/import", icon: FileSpreadsheet },
      { id: "reports", label: "Rapports", path: "/reports", icon: FileText },
    ] as TreeNode[],
    groupTools: [
      { id: "ate", label: "ATE", path: "/ate", icon: Activity },
      { id: "realisation", label: "Réalisation", path: "/realisation", icon: CheckSquare },
    ] as TreeNode[],
    settingsTab: { id: "settings", label: "Paramètres", path: "/settings", icon: Settings } as TreeNode,
  }), []);

  const onNavigate = (path: string) => {
    if (path === "/dashboard") setScreen("dashboard");
    else if (path === "/directions") setScreen("directions");
    else if (path === "/ate") setScreen("ate");
  };

  return (
    <div style={{ minHeight: "100vh", background: PAPER, fontFamily: sans, color: INK }}>
      
      <FloatingNav
        {...navNodes}
        activePath={activePath}
        onNavigate={onNavigate}
        onContextMenu={() => {}}
      />

      {/* ── Status Bar Left (Clock) ────────────────────────────────────────── */}
      <div
        className="hify-glass"
        style={{
          position: "fixed",
          top: 20,
          left: 20,
          zIndex: 100,
          display: "flex",
          alignItems: "center",
          height: 52,
          padding: "0 20px",
          borderRadius: 20,
          background: "rgba(15, 23, 42, 0.8)",
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
        }}
      >
        <div
          style={{
            display: "flex", alignItems: "center", gap: 12,
            userSelect: "none", flexShrink: 0,
          }}
        >
          <span
            style={{
              fontFamily: mono, fontSize: 8, fontWeight: 700, color: ACCENT,
              textTransform: "uppercase", letterSpacing: "0.14em",
            }}
          >
            {dateStr.split(" ")[0]}
          </span>
          <div style={{ width: 1, height: 16, background: "rgba(255, 255, 255, 0.1)" }} />
          <span
            style={{
              fontFamily: mono, fontSize: 14, fontWeight: 700,
              color: "rgba(255, 255, 255, 0.95)", fontVariantNumeric: "tabular-nums",
            }}
          >
            {timeStr}
          </span>
        </div>
      </div>

      {/* ── Status Bar Right (Tools) ────────────────────────────────────────── */}
      <div
        className="hify-glass"
        style={{
          position: "fixed",
          top: 20,
          right: 20,
          zIndex: 100,
          display: "flex",
          alignItems: "center",
          gap: 4,
          height: 52,
          padding: "0 10px",
          borderRadius: 20,
          background: "rgba(15, 23, 42, 0.8)",
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
        }}
      >
        {/* Web App Toggle (Mock) */}
        <button
          type="button"
          style={{
            display: "flex", alignItems: "center", gap: 6, padding: "6px 10px",
            borderRadius: 10, border: "none", cursor: "pointer",
            background: "transparent", flexShrink: 0,
          }}
        >
          <span
            style={{
              width: 24, height: 24, borderRadius: 7, display: "flex",
              alignItems: "center", justifyContent: "center", flexShrink: 0,
              background: "rgba(34,197,94,0.15)",
              color: "#22c55e",
            }}
          >
            <Globe size={12} />
          </span>
          <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.1, alignItems: "flex-start", gap: 1 }}>
            <span
              style={{
                fontFamily: mono, fontSize: 8, fontWeight: 700, letterSpacing: "0.16em",
                textTransform: "uppercase", color: "#22c55e", display: "flex", alignItems: "center", gap: 4,
              }}
            >
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#22c55e", flexShrink: 0 }} />
              Online
            </span>
            <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: "rgba(255, 255, 255, 0.45)", fontVariantNumeric: "tabular-nums" }}>
              :5173
            </span>
          </span>
        </button>

        <button
          type="button"
          style={{
            width: 32, height: 32, display: "flex", alignItems: "center",
            justifyContent: "center", borderRadius: 8, border: "none",
            cursor: "pointer", background: "transparent", color: "rgba(255, 255, 255, 0.45)",
            flexShrink: 0,
          }}
        >
          <ExternalLink size={12} />
        </button>

        <div style={{ width: 1, height: 20, background: "rgba(255, 255, 255, 0.1)", margin: "0 2px", flexShrink: 0 }} />

        {/* Logout */}
        <button
          type="button"
          style={{
            width: 36, height: 36, display: "flex", alignItems: "center",
            justifyContent: "center", borderRadius: 10, border: "none",
            cursor: "pointer", background: "transparent", color: "rgba(255, 255, 255, 0.45)",
            flexShrink: 0,
          }}
        >
          <LogOut size={15} />
        </button>
      </div>

      <main>
        <AnimatePresence mode="wait">
          {screen === "dashboard" && <DashboardScreen key="dash" />}
          {screen === "directions" && <DirectionsScreen key="depts" />}
          {screen === "ate" && <ATEScreen key="ate" />}
        </AnimatePresence>
      </main>
    </div>
  );
}

const TH: React.CSSProperties = {
  padding: "10px 12px",
  fontFamily: mono,
  fontSize: 8,
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.14em",
  color: MUTED,
  whiteSpace: "nowrap",
};
