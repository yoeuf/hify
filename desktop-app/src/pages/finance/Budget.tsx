import React, { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  GraduationCap, Search, Loader2, X, Globe,
  Building2, Check, Trash2, MapPin, Plus,
  ChevronDown, LayoutGrid, List, ChevronRight,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import type {
  Training, TrainingAssignment, TrainingHistory,
  Employee, Department, Year, AssignmentStatus, Grade,
} from "@hify/shared";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";
import TrashShakeButton from "../../components/ui/TrashShakeButton";

// ─── constants ────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<AssignmentStatus, { label: string; color: string; bg: string }> = {
  pending: { label: "Pending", color: "#92400e", bg: "#fef3c7" },
  approved: { label: "Approved", color: "#1d4ed8", bg: "#dbeafe" },
  completed: { label: "Completed", color: "#166534", bg: "#dcfce7" },
  rejected: { label: "Rejected", color: "#991b1b", bg: "#fee2e2" },
  urgent: { label: "Urgent", color: "#9a3412", bg: "#ffedd5" },
  cancelled: { label: "Cancelled", color: "#374151", bg: "#f3f4f6" },
};
const ALL_STATUSES = Object.keys(STATUS_CFG) as AssignmentStatus[];

const GRADE_CFG: Record<Grade, { label: string; short: string; color: string; bg: string }> = {
  cadre: { label: "Executive", short: "E", color: "#3b82f6", bg: "#eff6ff" },
  maitrise: { label: "Mastery", short: "M", color: "#8b5cf6", bg: "#f5f3ff" },
  execution: { label: "Staff", short: "S", color: "#10b981", bg: "#f0fdf4" },
};
const GRADES: Grade[] = ["cadre", "maitrise", "execution"];
const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

const CAT_CFG = {
  common: { color: "#d97706", bg: "#fffbeb", border: "#fde68a", theme: { L: 0.98, C: 0.015, H: 85 } },
  specific: { color: "#e11d48", bg: "#fff1f2", border: "#fecdd3", theme: { L: 0.97, C: 0.02, H: 15 } },
};

// ─── quota helpers ────────────────────────────────────────────────────────────

interface Quota { cadre: number; maitrise: number; execution: number }
function parseQuota(notes?: string | null): Quota {
  try { const o = JSON.parse(notes ?? "{}"); return { cadre: o.quota?.cadre ?? 0, maitrise: o.quota?.maitrise ?? 0, execution: o.quota?.execution ?? 0 }; }
  catch { return { cadre: 0, maitrise: 0, execution: 0 }; }
}
function encodeQuota(q: Quota) { return JSON.stringify({ quota: q }); }
function qTotal(q: Quota) { return q.cadre + q.maitrise + q.execution; }

// ─── form types ───────────────────────────────────────────────────────────────

interface CatalogForm { title: string; location: string; category: "common" | "specific"; is_internal: boolean }
interface DeptEntry { department_id: string; cadre: string; maitrise: string; execution: string; budget: string }
interface InstanceForm { training_id: string; year_id: string; duration_days: string; depts: DeptEntry[] }
const emptyCatalog = (): CatalogForm => ({ title: "", location: "", category: "common", is_internal: false });
const emptyDept = (): DeptEntry => ({ department_id: "", cadre: "0", maitrise: "0", execution: "0", budget: "" });
const emptyInstance = (): InstanceForm => ({ training_id: "", year_id: "", duration_days: "", depts: [emptyDept()] });
const catalogValid = (f: CatalogForm) => f.title.trim().length > 0;
const instanceValid = (f: InstanceForm) =>
  f.training_id !== "" && f.year_id !== "" && parseInt(f.duration_days) > 0 &&
  f.depts.some(d => d.department_id !== "" && (parseInt(d.cadre) + parseInt(d.maitrise) + parseInt(d.execution)) > 0);

// ─── aggregate types ──────────────────────────────────────────────────────────

interface Instance {
  key: string; training: Training; year: Year;
  assignments: TrainingAssignment[];
  totalBudget: number; totalQuota: number; totalAssigned: number;
}
interface BarSegment {
  key: string; label: string; fraction: number; fill: number;
  gradient: string; glowColor: string; dotColor: string; active: boolean;
}

const SEG: Record<string, { gradient: string; glowColor: string; dotColor: string }> = {
  common: { gradient: "linear-gradient(90deg,#E3121E,#7F0D14)", glowColor: "rgba(227,18,30,0.6)", dotColor: "#E3121E" },
  specific: { gradient: "linear-gradient(90deg,#7c3aed,#3b0764)", glowColor: "rgba(124,58,237,0.6)", dotColor: "#7c3aed" },
  neutral: { gradient: "linear-gradient(90deg,#E3121E,#7F0D14)", glowColor: "rgba(227,18,30,0.5)", dotColor: "#E3121E" },
};

function computeBarSegments(
  instances: Instance[],
  filterCategory: "all" | "common" | "specific",
  filterType: "all" | "internal" | "external",
): BarSegment[] {
  const totalBudget = instances.reduce((s, i) => s + i.totalBudget, 0);
  const totalQuota = instances.reduce((s, i) => s + i.totalQuota, 0);
  const norm = totalBudget > 0 ? totalBudget : (totalQuota > 0 ? totalQuota : 1);

  const make = (key: string, label: string, group: Instance[], sk: string, active: boolean): BarSegment => {
    const b = group.reduce((s, i) => s + i.totalBudget, 0);
    const q = group.reduce((s, i) => s + i.totalQuota, 0);
    const a = group.reduce((s, i) => s + i.totalAssigned, 0);
    return { key, label, active, fraction: (totalBudget > 0 ? b : q) / norm, fill: q > 0 ? Math.min(a / q, 1) : 0, ...SEG[sk] };
  };

  const sc = filterCategory !== "all", st = filterType !== "all";

  if (!sc && !st) {
    const q = totalQuota, a = instances.reduce((s, i) => s + i.totalAssigned, 0);
    return [{ key: "all", label: "Global", fraction: 1, fill: q > 0 ? Math.min(a / q, 1) : 0, ...SEG.common, active: true }];
  }
  if (sc && !st) return [
    make("common", "Communes", instances.filter(i => i.training.category === "common"), "common", filterCategory === "common"),
    make("specific", "Spécifiques", instances.filter(i => i.training.category === "specific"), "specific", filterCategory === "specific"),
  ].filter(s => s.fraction > 0.001);
  if (!sc && st) return [
    make("internal", "Internes", instances.filter(i => i.training.is_internal), "neutral", filterType === "internal"),
    make("external", "Externes", instances.filter(i => !i.training.is_internal), "neutral", filterType === "external"),
  ].filter(s => s.fraction > 0.001);

  const quads = [
    { key: "ci", label: "Communes·Int.", f: (i: Instance) => i.training.category === "common" && i.training.is_internal, sk: "common", ac: filterCategory === "common" && filterType === "internal" },
    { key: "ce", label: "Communes·Ext.", f: (i: Instance) => i.training.category === "common" && !i.training.is_internal, sk: "common", ac: filterCategory === "common" && filterType === "external" },
    { key: "si", label: "Spéc.·Int.", f: (i: Instance) => i.training.category === "specific" && i.training.is_internal, sk: "specific", ac: filterCategory === "specific" && filterType === "internal" },
    { key: "se", label: "Spéc.·Ext.", f: (i: Instance) => i.training.category === "specific" && !i.training.is_internal, sk: "specific", ac: filterCategory === "specific" && filterType === "external" },
  ];
  return quads.map(g => make(g.key, g.label, instances.filter(g.f), g.sk, g.ac)).filter(s => s.fraction > 0.001);
}

// ─── BudgetBar ────────────────────────────────────────────────────────────────

const BudgetBar: React.FC<{ segments: BarSegment[]; totalBudget: number; totalAssigned: number; totalQuota: number }> = ({ segments, totalBudget, totalAssigned, totalQuota }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div style={{ marginBottom: 48, position: "relative" }} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: T.primary, boxShadow: `0 0 10px ${T.primary}66` }} />
          <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: T.ink }}>Budget Distribution</span>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {totalBudget > 0 && <span style={{ fontFamily: mono, fontSize: 12, color: T.ink2 }}><span style={{ fontWeight: 800, color: T.ink }}>{fmt(totalBudget)}</span><span style={{ color: T.muted }}> DA</span></span>}
          <span style={{ fontFamily: mono, fontSize: 12, color: T.ink2 }}><span style={{ fontWeight: 800, color: T.ink }}>{totalAssigned}</span><span style={{ color: T.muted }}>/{totalQuota} assigned</span></span>
        </div>
      </div>

      <div style={{ height: 28, borderRadius: 14, display: "flex", gap: 4, padding: 4, background: "rgba(0,0,0,0.04)", border: "1px solid rgba(0,0,0,0.05)", boxShadow: "inset 0 2px 4px rgba(0,0,0,0.05)", position: "relative", overflow: "hidden" }}>
        {segments.map(s => (
          <div key={s.key} style={{ flex: s.fraction, borderRadius: 10, position: "relative", overflow: "hidden", background: "rgba(255,255,255,0.2)", transition: "flex 700ms cubic-bezier(0.34,1.56,0.64,1)" }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${s.fill * 100}%`, background: s.active ? s.gradient : "rgba(0,0,0,0.1)", borderRadius: 8, boxShadow: s.active ? `0 0 12px ${s.glowColor}` : "none", transition: "width 900ms cubic-bezier(0.34,1.56,0.64,1)" }} />
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, padding: "0 4px" }}>
        {segments.map(s => (
          <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 6, opacity: s.active ? 1 : 0.4, transition: "opacity 300ms" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: s.dotColor }} />
            <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: T.muted, textTransform: "uppercase" }}>{s.label}</span>
          </div>
        ))}
      </div>

      {hovered && segments.length > 1 && (
        <div style={{ position: "absolute", top: -10, right: 24, background: "rgba(255,255,255,0.95)", backdropFilter: "blur(16px)", border: `1px solid ${T.border}`, borderRadius: 16, padding: "12px 16px", boxShadow: "0 20px 50px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column", gap: 8, zIndex: 20, animation: "legendFadeIn 200ms ease-out" }}>
          {segments.map(s => (
            <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 32, height: 6, borderRadius: 3, background: s.gradient, flexShrink: 0 }} />
              <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: s.active ? T.ink : T.muted }}>{s.label}</span>
              <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 900, color: s.active ? s.dotColor : T.muted, marginLeft: "auto", paddingLeft: 20 }}>{(s.fill * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── DeptMultiSelect ──────────────────────────────────────────────────────────

const DeptMultiSelect: React.FC<{ departments: Department[]; value: number[]; onChange: (v: number[]) => void }> = ({ departments, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative", flexShrink: 0 }}>
      <button onClick={() => setOpen(o => !o)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 12, border: `1px solid ${value.length > 0 ? T.primary + "44" : "rgba(0,0,0,0.08)"}`, background: value.length > 0 ? "rgba(227,18,30,0.04)" : "rgba(255,255,255,0.4)", backdropFilter: "blur(4px)", cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: value.length > 0 ? T.primary : T.muted, transition: "all 200ms" }}>
        <Building2 size={12} />
        {value.length === 0 ? "Directions" : `${value.length} direction${value.length > 1 ? "s" : ""}`}
        <ChevronDown size={11} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 250ms cubic-bezier(0.34,1.56,0.64,1)" }} />
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 100, background: T.bg, border: `1px solid ${T.border}`, borderRadius: 14, padding: 8, minWidth: 220, maxHeight: 280, overflowY: "auto", boxShadow: "0 12px 32px rgba(0,0,0,0.12)", animation: "legendFadeIn 160ms ease-out" }}>
          {value.length > 0 && <button onClick={() => onChange([])} style={{ width: "100%", padding: "6px 10px", marginBottom: 4, borderRadius: 8, border: "none", background: "rgba(227,18,30,0.06)", color: T.primary, cursor: "pointer", fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", textAlign: "left" }}>Tout déselectionner</button>}
          {departments.map(d => {
            const checked = value.includes(d.id as number);
            return (
              <label key={d.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 8, cursor: "pointer", background: checked ? "rgba(227,18,30,0.05)" : "transparent", transition: "background 140ms" }}
                onClick={() => onChange(checked ? value.filter(v => v !== d.id) : [...value, d.id as number])}>
                <div style={{ width: 16, height: 16, borderRadius: 4, flexShrink: 0, border: `1.5px solid ${checked ? T.primary : T.border}`, background: checked ? T.primary : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 140ms" }}>
                  {checked && <Check size={10} color="#fff" />}
                </div>
                <span style={{ fontFamily: sans, fontSize: 13, color: T.ink }}>{d.name}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ─── dark badge (for dark card/row content) ───────────────────────────────────

const Bdg: React.FC<{ label: string; color: string; icon?: React.ReactNode }> = ({ label, color, icon }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 8, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.07em", padding: "2px 6px", borderRadius: 4, background: color + "08", color, border: `1px solid ${color}22` }}>
    {icon}{label}
  </span>
);

// ─── InstanceCard (card grid view) ───────────────────────────────────────────

const InstCard: React.FC<{ instance: Instance; onClick: () => void }> = ({ instance: inst, onClick }) => {
  const t = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[t.category as keyof typeof CAT_CFG] || CAT_CFG.common;
  return (
    <Card width={256} height={210} theme={cfg.theme} config={{ contrast: 0.05, lift: 8, scale: 1.01, glow: 1.0, iridescence: 0.1 }} onClick={onClick} style={{ boxShadow: `0 0 40px 0 ${cfg.color}15` }}>
      <div style={{ padding: "16px 18px", height: "100%", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, flexShrink: 0, background: cfg.bg, color: cfg.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <GraduationCap size={16} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontFamily: serif, fontSize: 17, fontWeight: 600, margin: 0, color: T.ink, lineHeight: 1.2 }}>{t.title}</h3>
            <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.muted }}>{inst.year.value}</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap", marginBottom: 12 }}>
          <Bdg label={t.category === "common" ? "Common" : "Specific"} color={t.category === "common" ? "#d97706" : "#e11d48"} />
          <Bdg label={t.is_internal ? "Internal" : "External"} color={t.is_internal ? "#059669" : "#ea580c"} />
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ paddingTop: 10 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
            <span style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>{inst.totalAssigned}<span style={{ color: T.border }}>/{inst.totalQuota}</span></span>
            <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: T.ink }}>{inst.totalBudget > 0 ? fmt(inst.totalBudget) : inst.assignments.length + " depts"}</span>
          </div>
          <div style={{ height: 3, borderRadius: 1.5, background: T.surface, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: cfg.color, borderRadius: 1.5, transition: "width 600ms cubic-bezier(0.34,1.56,0.64,1)", opacity: 0.85 }} />
          </div>
        </div>
      </div>
    </Card>
  );
};

// ─── InstanceRowItem (row list view) ─────────────────────────────────────────

const InstRow: React.FC<{ instance: Instance; onClick: () => void }> = ({ instance: inst, onClick }) => {
  const t = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[t.category as keyof typeof CAT_CFG] || CAT_CFG.common;
  return (
    <Row height={96} theme={cfg.theme} onClick={onClick} config={{ iridescence: 0.05, specularOpacity: 0.1, glow: 0.8, tiltMaxX: 0, tiltMaxY: 0 }} style={{ boxShadow: `0 0 30px 0 ${cfg.color}10` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "0 24px", height: "100%" }}>
        <div style={{ width: 42, height: 42, borderRadius: 12, flexShrink: 0, background: cfg.bg, color: cfg.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <GraduationCap size={20} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ fontFamily: serif, fontSize: 17, fontWeight: 600, margin: "0 0 5px", color: T.ink, lineHeight: 1.1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</h3>
          <div style={{ display: "flex", gap: 4 }}>
            <Bdg label={t.category === "common" ? "Common" : "Specific"} color={t.category === "common" ? "#d97706" : "#e11d48"} />
            <Bdg label={t.is_internal ? "Internal" : "External"} color={t.is_internal ? "#059669" : "#ea580c"} />
            {t.location && <Bdg label={t.location} color={T.muted} icon={<MapPin size={8} />} />}
          </div>
        </div>
        <div style={{ textAlign: "center", flexShrink: 0 }}>
          <div style={{ fontFamily: mono, fontSize: 15, fontWeight: 700, color: T.ink }}>{inst.year.value}</div>
          <div style={{ fontFamily: mono, fontSize: 8, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>Année</div>
        </div>
        <div style={{ textAlign: "center", flexShrink: 0, minWidth: 44 }}>
          <div style={{ fontFamily: mono, fontSize: 17, fontWeight: 700, color: T.ink }}>{inst.assignments.length}</div>
          <div style={{ fontFamily: mono, fontSize: 8, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>Depts</div>
        </div>
        {inst.totalBudget > 0 && (
          <div style={{ flexShrink: 0, minWidth: 100 }}>
            <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: T.ink }}>{fmt(inst.totalBudget)}</div>
            <div style={{ fontFamily: mono, fontSize: 9, color: T.muted }}>DA</div>
          </div>
        )}
        <div style={{ flexShrink: 0, minWidth: 88 }}>
          <div style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color: T.ink, marginBottom: 5 }}>{inst.totalAssigned}<span style={{ color: T.muted, fontSize: 10 }}>/{inst.totalQuota}</span></div>
          <div style={{ height: 4, borderRadius: 2, background: T.surface, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: cfg.color, borderRadius: 2, transition: "width 600ms cubic-bezier(0.34,1.56,0.64,1)", boxShadow: `0 0 6px ${cfg.color}33` }} />
          </div>
        </div>
        <ChevronRight size={15} style={{ color: T.muted, flexShrink: 0 }} />
      </div>
    </Row>
  );
};

// ─── AssignSection ────────────────────────────────────────────────────────────

const AssignSection: React.FC<{
  assignment: TrainingAssignment; dept?: Department;
  employees: Employee[]; histories: TrainingHistory[];
  gradeFilter: Grade | "all"; onGradeFilter: (g: Grade | "all") => void;
  qc: ReturnType<typeof useQueryClient>;
}> = ({ assignment: a, dept, employees, histories, gradeFilter, onGradeFilter, qc }) => {
  const [status, setStatus] = useState<AssignmentStatus>(a.status);
  const [updSt, setUpdSt] = useState(false);
  const [showRealModal, setShowRealModal] = useState(false);
  const [realBudgets, setRealBudgets] = useState({ cout_stage: "", frais_mission: "", frais_hebt_rest: "", frais_formation: "" });
  const quota = parseQuota(a.notes);
  const assignedIds = useMemo(() => new Set(histories.map(h => h.employee_id)), [histories]);
  const BORDER = "rgba(0,0,0,0.06)", M = T.muted, W = T.ink;
  const isDirty = status !== a.status;

  // Parse a French-formatted number string → number | null (never undefined, which JSON.stringify would drop)
  const parseBudget = (s: string): number | null => {
    const v = parseFloat(s.trim().replace(/\s/g, "").replace(",", "."));
    return isNaN(v) || v < 0 ? null : v;
  };

  const doSave = async (realized?: {
    realized_cout_stage: number | null;
    realized_frais_mission: number | null;
    realized_frais_hebt_rest: number | null;
    realized_frais_formation: number | null;
  }) => {
    setUpdSt(true);
    const { id: _id, ...fields } = a;
    // Always send explicit null for each optional field — never undefined (JSON.stringify drops it → serde errors)
    const rb = realized ?? {
      realized_cout_stage: fields.realized_cout_stage ?? null,
      realized_frais_mission: fields.realized_frais_mission ?? null,
      realized_frais_hebt_rest: fields.realized_frais_hebt_rest ?? null,
      realized_frais_formation: fields.realized_frais_formation ?? null,
    };
    const total = (rb.realized_cout_stage ?? 0) + (rb.realized_frais_mission ?? 0) + (rb.realized_frais_hebt_rest ?? 0) + (rb.realized_frais_formation ?? 0);
    try {
      await api.trainingAssignments.update(a.id!, {
        ...fields,
        status,
        ...rb,
        realized_budget: total > 0 ? total : (fields.realized_budget ?? null),
      });
      await qc.invalidateQueries({ queryKey: ["trainingAssignments"] });
    } finally { setUpdSt(false); }
  };

  const handleSaveClick = () => {
    if (status === "completed") {
      setRealBudgets({
        cout_stage:    a.realized_cout_stage    != null ? String(Math.round(a.realized_cout_stage))    : "",
        frais_mission: a.realized_frais_mission != null ? String(Math.round(a.realized_frais_mission)) : "",
        frais_hebt_rest: a.realized_frais_hebt_rest != null ? String(Math.round(a.realized_frais_hebt_rest)) : "",
        frais_formation: a.realized_frais_formation != null ? String(Math.round(a.realized_frais_formation)) : "",
      });
      setShowRealModal(true);
    } else {
      doSave();
    }
  };

  const confirmReal = async () => {
    setShowRealModal(false);
    await doSave({
      realized_cout_stage:    parseBudget(realBudgets.cout_stage),
      realized_frais_mission: parseBudget(realBudgets.frais_mission),
      realized_frais_hebt_rest: parseBudget(realBudgets.frais_hebt_rest),
      realized_frais_formation: parseBudget(realBudgets.frais_formation),
    });
  };
  const toggleEmp = async (emp: Employee) => {
    const existing = histories.find(h => h.employee_id === emp.id);
    if (existing?.id) { await api.trainingHistories.delete(existing.id); }
    else {
      const cnt = histories.filter(h => employees.find(e => e.id === h.employee_id)?.grade === emp.grade).length;
      if (cnt >= quota[emp.grade]) return;
      await api.trainingHistories.create({ employee_id: emp.id!, assignment_id: a.id!, outcome: "partial" });
    }
    await qc.invalidateQueries({ queryKey: ["trainingHistories"] });
  };
  const cfg = STATUS_CFG[status];
  const visibleGrades = gradeFilter === "all" ? GRADES : [gradeFilter];

  return (
    <>
    {showRealModal && (
      <div style={{ position: "fixed", inset: 0, zIndex: 3200, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div onClick={() => setShowRealModal(false)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)", backdropFilter: "blur(4px)" }} />
        <div className="hify-glass" style={{ position: "relative", width: 480, borderRadius: 24, padding: "32px 36px", boxShadow: "0 32px 64px -16px rgba(0,0,0,0.2)", animation: "detailPanelIn 260ms cubic-bezier(0.22,1,0.36,1)" }}>
          <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: M, textTransform: "uppercase", letterSpacing: "0.18em", marginBottom: 8 }}>Budget Réalisé</div>
          <div style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, color: W, marginBottom: 16, lineHeight: 1.2 }}>{dept?.name ?? "Sous-direction"}</div>

          {/* 4 budget type inputs */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
            {([
              { key: "cout_stage",    label: "Frais de stage" },
              { key: "frais_mission", label: "Frais de mission" },
              { key: "frais_hebt_rest", label: "Hébergement & restauration" },
              { key: "frais_formation", label: "Frais de formation" },
            ] as const).map(({ key, label }, i) => (
              <div key={key}>
                <label style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: M, textTransform: "uppercase", letterSpacing: "0.12em", display: "block", marginBottom: 5 }}>{label}</label>
                <div style={{ display: "flex", alignItems: "center", border: `1px solid ${T.border}`, borderRadius: 10, overflow: "hidden", background: T.surface }}>
                  <input
                    type="number"
                    min="0"
                    value={realBudgets[key]}
                    onChange={e => setRealBudgets(prev => ({ ...prev, [key]: e.target.value }))}
                    onKeyDown={e => e.key === "Enter" && confirmReal()}
                    placeholder="0"
                    autoFocus={i === 0}
                    style={{ flex: 1, padding: "10px 14px", border: "none", outline: "none", background: "transparent", fontFamily: mono, fontSize: 14, fontWeight: 700, color: W }}
                  />
                  <span style={{ padding: "0 12px", fontFamily: mono, fontSize: 10, fontWeight: 800, color: M }}>DA</span>
                </div>
              </div>
            ))}
          </div>

          {/* Running total */}
          {(() => {
            const total = [realBudgets.cout_stage, realBudgets.frais_mission, realBudgets.frais_hebt_rest, realBudgets.frais_formation]
              .reduce((s, v) => s + (parseFloat(v) || 0), 0);
            return total > 0 ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: T.elevated, borderRadius: 10, marginBottom: 20, border: `1px solid ${T.border}` }}>
                <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: M, textTransform: "uppercase", letterSpacing: "0.1em" }}>Total réalisé</span>
                <span style={{ fontFamily: mono, fontSize: 14, fontWeight: 800, color: W }}>{fmt(total)} DA</span>
              </div>
            ) : null;
          })()}

          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => { setShowRealModal(false); doSave(); }}
              style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: `1px solid ${T.border}`, background: T.elevated, color: M, fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", cursor: "pointer" }}>
              Passer
            </button>
            <button onClick={confirmReal}
              style={{ flex: 2, padding: "10px 0", borderRadius: 10, border: "none", background: "#166534", color: "#fff", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", cursor: "pointer" }}>
              Confirmer
            </button>
          </div>
        </div>
      </div>
    )}
    <div style={{ marginTop: 20, borderTop: `1px solid ${BORDER}`, paddingTop: 20, animation: "assignSectionIn 240ms cubic-bezier(0.22,1,0.36,1)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
        <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: M, textTransform: "uppercase", letterSpacing: "0.18em" }}>
          Assignment · {dept?.name ?? `#${a.department_id}`}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <select value={status} onChange={e => setStatus(e.target.value as AssignmentStatus)} disabled={updSt}
            style={{ height: 28, padding: "0 22px 0 8px", borderRadius: 7, border: `1px solid ${cfg.color}44`, background: cfg.bg, color: cfg.color, fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", cursor: "pointer", appearance: "none", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 6px center" }}>
            {ALL_STATUSES.map(s => <option key={s} value={s}>{STATUS_CFG[s].label}</option>)}
          </select>
          {isDirty && !updSt && (
            <button onClick={handleSaveClick}
              style={{ display: "flex", alignItems: "center", gap: 5, height: 28, padding: "0 12px", borderRadius: 7, border: "none", cursor: "pointer", background: "#166534", color: "#fff", fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", transition: "opacity 150ms" }}>
              <Check size={11} /> Save
            </button>
          )}
          {updSt && <Loader2 size={12} className="animate-spin" style={{ color: M }} />}
        </div>
      </div>

      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 14 }}>
        {GRADES.map(g => {
          const cap = quota[g]; if (!cap) return null;
          const gc = GRADE_CFG[g];
          const cnt = histories.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
          return <span key={g} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontFamily: mono, fontSize: 10, fontWeight: 800, padding: "3px 9px", borderRadius: 6, background: cnt >= cap ? gc.bg + "22" : "rgba(255,255,255,0.06)", color: cnt >= cap ? gc.color : "rgba(255,255,255,0.5)", border: `1px solid ${cnt >= cap ? gc.color + "44" : "transparent"}` }}>{cnt >= cap && <Check size={10} />}{gc.label} {cnt}/{cap}</span>;
        })}
      </div>

      <div style={{ display: "flex", gap: 4, marginBottom: 14 }}>
        {(["all", ...GRADES] as const).map(g => (
          <button key={g} onClick={() => onGradeFilter(g)} style={{ padding: "6px 12px", borderRadius: 9, border: "none", cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", background: gradeFilter === g ? "rgba(0,0,0,0.06)" : "transparent", color: gradeFilter === g ? W : M, transition: "all 120ms" }}>
            {g === "all" ? "All" : GRADE_CFG[g as Grade].short}
          </button>
        ))}
      </div>

      {visibleGrades.map(grade => {
        const cap = quota[grade]; if (!cap) return null;
        const gc = GRADE_CFG[grade];
        const emps = employees.filter(e => e.grade === grade);
        const cnt = histories.filter(h => emps.some(e => e.id === h.employee_id)).length;
        const full = cnt >= cap;
        return (
          <div key={grade} style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: gc.color }} />
              <span style={{ fontFamily: serif, fontSize: 16, fontWeight: 400, color: W }}>{gc.label}</span>
              <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 800, color: full ? gc.color : M }}>{cnt}/{cap}</span>
              {full && <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", color: gc.color, background: gc.bg + "22", padding: "2px 7px", borderRadius: 5, display: "flex", alignItems: "center", gap: 3 }}><Check size={9} />Complete</span>}
              <div style={{ flex: 1, height: 1, background: BORDER }} />
            </div>
            {emps.length === 0
              ? <p style={{ fontFamily: sans, fontSize: 12, color: M, margin: 0, fontStyle: "italic" }}>No active employees for this grade.</p>
              : <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {emps.map(emp => {
                  const isA = assignedIds.has(emp.id!), isDis = !isA && full;
                  return (
                    <button key={emp.id} onClick={() => !isDis && toggleEmp(emp)} disabled={isDis} title={emp.speciality ?? undefined}
                      style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", borderRadius: 10, cursor: isDis ? "not-allowed" : "pointer", border: `1.5px solid ${isA ? gc.color : "rgba(0,0,0,0.08)"}`, background: isA ? gc.bg : "rgba(0,0,0,0.02)", color: isA ? gc.color : isDis ? M : T.ink, fontFamily: sans, fontSize: 13, fontWeight: isA ? 700 : 400, opacity: isDis ? 0.4 : 1, transition: "all 140ms", boxShadow: isA ? `0 4px 12px ${gc.color}15` : "none" }}>
                      {isA ? <Check size={14} /> : <div style={{ width: 14, height: 14, borderRadius: "50%", border: "1.5px solid rgba(0,0,0,0.15)" }} />}
                      {emp.name}
                    </button>
                  );
                })}
              </div>
            }
          </div>
        );
      })}
    </div>
    </>
  );
};

// ─── DetailPanel ──────────────────────────────────────────────────────────────

interface DetailPanelProps {
  instance: Instance; employees: Employee[]; histories: TrainingHistory[];
  deptMap: Map<number | undefined, Department>;
  onClose: () => void; qc: ReturnType<typeof useQueryClient>;
  onDeleteInstance: () => void; onDeleteAssign: (a: TrainingAssignment) => void;
}

const DetailPanel: React.FC<DetailPanelProps> = ({ instance: inst, employees, histories, deptMap, onClose, qc, onDeleteInstance, onDeleteAssign }) => {
  const [selAssign, setSelAssign] = useState<TrainingAssignment | null>(null);
  const [empGradeFilter, setEmpGradeFilter] = useState<Grade | "all">("all");
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "auto";
    };
  }, [onClose]);

  const t = inst.training, W = T.ink, M = T.muted, BORDER = "rgba(0,0,0,0.06)";
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px 16px" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.25)", backdropFilter: "blur(4px)" }} />
      <div
        className="hify-glass"
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 1100,
          maxHeight: "94vh",
          borderRadius: 32,
          boxShadow: "0 40px 80px -20px rgba(0,0,0,0.15)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          animation: "detailPanelIn 300ms cubic-bezier(0.22,1,0.36,1)"
        }}
      >
        <div style={{ overflowY: "auto", flex: 1 }}>
          {/* header */}
          <div style={{ padding: "28px 28px 24px", borderBottom: `1px solid ${BORDER}` }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 18 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, flexShrink: 0, background: "rgba(227,18,30,0.08)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <GraduationCap size={22} />
                </div>
                <div>
                  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: M, textTransform: "uppercase", letterSpacing: "0.18em", marginBottom: 5 }}>Training Plan</div>
                  <h2 style={{ fontFamily: serif, fontSize: 24, fontWeight: 400, margin: "0 0 8px", color: W, lineHeight: 1.1 }}>{t.title}</h2>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    <Bdg label={t.category === "common" ? "Common" : "Specific"} color={t.category === "common" ? "#d97706" : "#e11d48"} />
                    <Bdg label={t.is_internal ? "Internal" : "External"} color={t.is_internal ? "#059669" : "#ea580c"} icon={t.is_internal ? <Building2 size={8} /> : <Globe size={8} />} />
                    {t.location && <Bdg label={t.location} color={T.muted} icon={<MapPin size={8} />} />}
                  </div>
                </div>
              </div>
              <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, flexShrink: 0 }}>
                <X size={14} />
              </button>
            </div>
            {/* stats */}
            <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
              <div><div style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, color: M, textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 3 }}>Fiscal Year</div><div style={{ fontFamily: mono, fontSize: 18, fontWeight: 700, color: W }}>{inst.year.value}</div></div>
              {inst.totalBudget > 0 && <div><div style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, color: M, textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 3 }}>Budget</div><div style={{ fontFamily: mono, fontSize: 16, fontWeight: 700, color: W }}>{fmt(inst.totalBudget)}<span style={{ fontSize: 10, color: M }}> DA</span></div></div>}
              <div><div style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, color: M, textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 3 }}>Assigned</div><div style={{ fontFamily: mono, fontSize: 16, fontWeight: 700, color: W }}>{inst.totalAssigned}<span style={{ color: M, fontSize: 11 }}>/{inst.totalQuota}</span></div></div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, color: M, textTransform: "uppercase" }}>Rate</span>
                  <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 900, color: pct >= 100 ? "#059669" : T.primary }}>{pct}%</span>
                </div>
                <div style={{ height: 5, borderRadius: 3, background: "rgba(0,0,0,0.04)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: pct >= 100 ? "linear-gradient(90deg,#059669,#10b981)" : "linear-gradient(90deg,#E3121E,#f43f5e)", borderRadius: 3, transition: "width 700ms cubic-bezier(0.34,1.56,0.64,1)", boxShadow: `0 0 10px ${pct >= 100 ? "rgba(5,150,105,0.2)" : "rgba(227,18,30,0.2)"}` }} />
                </div>
              </div>
            </div>
          </div>

          {/* dept cards */}
          <div style={{ padding: "24px 28px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
              <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: M, textTransform: "uppercase", letterSpacing: "0.18em" }}>Departments</span>
              <TrashShakeButton
                label="Delete Instance"
                compact
                onClick={e => { e.stopPropagation(); onDeleteInstance(); }}
                style={{ height: 28, textTransform: "uppercase", fontFamily: mono, fontSize: 9, fontWeight: 800, letterSpacing: "0.1em", padding: "0 10px", borderRadius: 8 }}
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              {inst.assignments.map(a => {
                const dept = deptMap.get(a.department_id);
                const aH = histories.filter(h => h.assignment_id === a.id);
                const quota = parseQuota(a.notes);
                const total = qTotal(quota), assigned = aH.length;
                const dpct = total > 0 ? Math.round((assigned / total) * 100) : 0;
                const isSel = selAssign?.id === a.id;
                return (
                  <div key={a.id} style={{ flexShrink: 0 }}>
                    <Card width={220} height={240} theme={isSel ? { L: 0.98, C: 0.02, H: 15 } : { L: 1, C: 0, H: 0 }} config={isSel ? { glow: 0.6, edgeSheen: 0.4 } : {}} onClick={() => { setSelAssign(isSel ? null : a); setEmpGradeFilter("all"); }}>
                      <div style={{ padding: "20px", height: "100%", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(0,0,0,0.03)", color: T.muted, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Building2 size={14} /></div>
                            <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 700, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{dept?.name ?? `#${a.department_id}`}</div>
                          </div>
                          <button onClick={e => { e.stopPropagation(); onDeleteAssign(a); }} style={{ width: 24, height: 24, borderRadius: 7, border: "1px solid rgba(239,68,68,0.15)", background: "rgba(239,68,68,0.04)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#ef4444", opacity: 0.65, flexShrink: 0 }} onMouseEnter={e => e.currentTarget.style.opacity = "1"} onMouseLeave={e => e.currentTarget.style.opacity = "0.65"}><Trash2 size={11} /></button>
                        </div>
                        <div style={{ fontFamily: mono, fontSize: 10, color: T.muted, marginBottom: 12 }}>{a.duration_days} day{a.duration_days !== 1 ? "s" : ""}{a.budget_override ? ` · ${fmt(a.budget_override)} DA` : ""}</div>
                        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 12 }}>
                          {GRADES.map(g => {
                            const cap = quota[g]; if (!cap) return null;
                            const gc = GRADE_CFG[g];
                            const cnt = aH.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
                            return <span key={g} style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 6, background: cnt >= cap ? gc.bg : "rgba(0,0,0,0.03)", color: cnt >= cap ? gc.color : T.muted, border: `1px solid ${cnt >= cap ? gc.color + "33" : "transparent"}` }}>{gc.short} {cnt}/{cap}</span>;
                          })}
                        </div>
                        <div style={{ flex: 1 }} />
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                            <span style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>{assigned}/{total}</span>
                            <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: dpct >= 100 ? "#059669" : T.muted }}>{dpct}%</span>
                          </div>
                          <div style={{ height: 4, borderRadius: 2, background: "rgba(0,0,0,0.04)", overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${dpct}%`, background: dpct >= 100 ? "#059669" : T.primary, borderRadius: 2, transition: "width 500ms cubic-bezier(0.34,1.56,0.64,1)" }} />
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                );
              })}
            </div>

            {selAssign && (() => {
              const liveAssign = inst.assignments.find(a => a.id === selAssign.id) ?? selAssign;
              return (
                <AssignSection key={liveAssign.id} assignment={liveAssign} dept={deptMap.get(liveAssign.department_id)} employees={employees.filter(e => e.department_id === liveAssign.department_id && e.is_active)} histories={histories.filter(h => h.assignment_id === liveAssign.id)} gradeFilter={empGradeFilter} onGradeFilter={setEmpGradeFilter} qc={qc} />
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── CreateModal + sub-cards (unchanged logic, renamed) ───────────────────────

interface CreateModalProps {
  card: "catalog" | "instance"; onCardChange: (c: "catalog" | "instance") => void;
  catalogForm: CatalogForm; setCatalogForm: React.Dispatch<React.SetStateAction<CatalogForm>>;
  instanceForm: InstanceForm; setInstanceForm: React.Dispatch<React.SetStateAction<InstanceForm>>;
  trainings: Training[]; departments: Department[]; years: Year[];
  savingC: boolean; savingI: boolean;
  onSaveCatalog: () => void; onSaveInstance: () => void; onClose: () => void;
}

const CreateModal: React.FC<CreateModalProps> = (p) => {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = "unset"; };
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9000, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onKeyDown={e => e.key === "Escape" && p.onClose()}>
      <div onClick={p.onClose} style={{ position: "absolute", inset: 0, background: "rgba(16,14,12,0.25)", backdropFilter: "blur(4px)" }} />
      <div
        className="hify-glass"
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 825,
          height: "75vh",
          borderRadius: 32,
          boxShadow: "0 32px 80px -16px rgba(0,0,0,0.2)",
          animation: "modalFadeIn 250ms cubic-bezier(0.22,1,0.36,1)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column"
        }}
      >
        <div style={{ padding: "24px 32px", borderBottom: "1px solid rgba(0,0,0,0.06)", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(227,18,30,0.08)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}><GraduationCap size={20} /></div>
              <h2 style={{ fontFamily: serif, fontSize: 24, fontWeight: 400, margin: 0, color: T.ink }}>Management</h2>
            </div>

            <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)" }} />

            <div style={{ display: "flex", background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14, gap: 2 }}>
              {(["instance", "catalog"] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => p.onCardChange(mode)}
                  style={{
                    padding: "10px 24px", borderRadius: 10, border: "none", cursor: "pointer",
                    fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em",
                    background: p.card === mode ? "#fff" : "transparent",
                    color: p.card === mode ? T.primary : T.muted,
                    boxShadow: p.card === mode ? "0 4px 10px rgba(0,0,0,0.08)" : "none",
                    transition: "all 300ms cubic-bezier(0.34,1.56,0.64,1)"
                  }}
                >
                  {mode === "catalog" ? "Catalog Reference" : "Active Instance"}
                </button>
              ))}
            </div>
          </div>
          <button onClick={p.onClose} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}><X size={16} /></button>
        </div>

        <div style={{ padding: "32px", overflowY: "auto", flex: 1 }} className="custom-scrollbar">
          {p.card === "catalog"
            ? <CatalogFormCard form={p.catalogForm} setForm={p.setCatalogForm} saving={p.savingC} onSave={p.onSaveCatalog} onClose={p.onClose} />
            : <InstanceFormCard form={p.instanceForm} setForm={p.setInstanceForm} trainings={p.trainings} departments={p.departments} years={p.years} saving={p.savingI} onSave={p.onSaveInstance} onClose={p.onClose} />
          }
        </div>
      </div>
    </div>
  );
};

const CatalogFormCard: React.FC<{ form: CatalogForm; setForm: React.Dispatch<React.SetStateAction<CatalogForm>>; saving: boolean; onSave: () => void; onClose: () => void }> = ({ form, setForm, saving, onSave, onClose }) => {
  const set = <K extends keyof CatalogForm>(k: K, v: CatalogForm[K]) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "40px 0", display: "flex", flexDirection: "column", gap: 32 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div>
          <FL>Training Title</FL>
          <input
            autoFocus
            value={form.title}
            onChange={e => set("title", e.target.value)}
            placeholder="e.g. Advanced Leadership Strategy"
            style={{ ...IS(), fontSize: 22, padding: "18px 24px", borderRadius: 16, background: "rgba(0,0,0,0.02)" }}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <FL>Primary Category</FL>
            <div style={{ display: "flex", background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14, gap: 2 }}>
              {(["common", "specific"] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => set("category", cat)}
                  style={{
                    flex: 1, padding: "10px 0", borderRadius: 10, border: "none",
                    background: form.category === cat ? "#fff" : "transparent",
                    color: form.category === cat ? T.primary : T.muted,
                    boxShadow: form.category === cat ? "0 4px 12px rgba(0,0,0,0.08)" : "none",
                    cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", transition: "all 250ms"
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div>
            <FL>Delivery Format</FL>
            <div style={{ display: "flex", background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14, gap: 2 }}>
              {([true, false] as const).map(internal => (
                <button
                  key={String(internal)}
                  onClick={() => set("is_internal", internal)}
                  style={{
                    flex: 1, padding: "10px 0", borderRadius: 10, border: "none",
                    background: form.is_internal === internal ? "#fff" : "transparent",
                    color: form.is_internal === internal ? T.primary : T.muted,
                    boxShadow: form.is_internal === internal ? "0 4px 12px rgba(0,0,0,0.08)" : "none",
                    cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", transition: "all 250ms"
                  }}
                >
                  {internal ? "Internal" : "External"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <FL>Location / Organization</FL>
          <div style={{ position: "relative" }}>
            <MapPin size={18} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: T.muted }} />
            <input
              value={form.location}
              onChange={e => set("location", e.target.value)}
              placeholder="e.g. Training Center Algiers or Provider Name"
              style={{ ...IS(), paddingLeft: 48, background: "rgba(0,0,0,0.02)" }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 24, borderTop: `1px solid rgba(0,0,0,0.06)`, paddingTop: 32 }}>
        <Gbtn onClick={onClose} disabled={saving} style={{ height: 48, borderRadius: 12 }}>Cancel</Gbtn>
        <Pbtn
          onClick={onSave}
          disabled={saving || !catalogValid(form)}
          loading={saving}
          style={{ height: 48, flex: 2, borderRadius: 12, fontSize: 14 }}
        >
          Add to Training Catalog
        </Pbtn>
      </div>
    </div>
  );
};

const InstanceFormCard: React.FC<{ form: InstanceForm; setForm: React.Dispatch<React.SetStateAction<InstanceForm>>; trainings: Training[]; departments: Department[]; years: Year[]; saving: boolean; onSave: () => void; onClose: () => void }> = ({ form, setForm, trainings, departments, years, saving, onSave, onClose }) => {
  const set = <K extends keyof InstanceForm>(k: K, v: InstanceForm[K]) => setForm(f => ({ ...f, [k]: v }));
  const [draft, setDraft] = useState<DeptEntry>(emptyDept());
  const removeDept = (i: number) => setForm(f => ({ ...f, depts: f.depts.filter((_, j) => j !== i) }));
  const onAddDraft = () => {
    if (!draft.department_id) return;
    setForm(f => ({ ...f, depts: [...f.depts, draft] }));
    setDraft(emptyDept());
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32, position: "relative" }}>
      {/* Global Settings Bar */}
      <div className="hify-glass" style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 24, padding: 24, borderRadius: 24, border: "1px solid rgba(0,0,0,0.05)" }}>
        <div>
          <FL>Select Training Reference</FL>
          <select value={form.training_id} onChange={e => set("training_id", e.target.value)} style={{ ...SS(), height: 48, fontSize: 16 }}>
            <option value="">Choose from catalog…</option>
            {trainings.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </div>
        <div>
          <FL>Fiscal Year</FL>
          <select value={form.year_id} onChange={e => set("year_id", e.target.value)} style={{ ...SS(), height: 48, fontSize: 16 }}>
            <option value="">Year…</option>
            {years.map(y => <option key={y.id} value={y.id}>{y.value}</option>)}
          </select>
        </div>
        <div>
          <FL>Duration (Days)</FL>
          <input type="text" inputMode="numeric" value={form.duration_days} onChange={e => set("duration_days", e.target.value.replace(/\D/g, ""))} style={{ ...IS(), height: 48, fontSize: 16 }} />
        </div>
      </div>

      {/* Integrated Allocation Form Card */}
      <div className="hify-glass" style={{ padding: 28, borderRadius: 28, border: "1px solid rgba(227,18,30,0.1)", background: "rgba(227,18,30,0.02)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
          <Building2 size={20} style={{ color: T.primary }} />
          <h3 style={{ fontFamily: serif, fontSize: 22, margin: 0, fontWeight: 400, color: T.ink }}>New Department Allocation</h3>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16 }}>
            <div>
              <FL>Target Department</FL>
              <select value={draft.department_id} onChange={e => setDraft(d => ({ ...d, department_id: e.target.value }))} style={{ ...SS(), height: 44 }}>
                <option value="">Choose department…</option>
                {departments.filter(dep => !form.depts.some(ad => String(ad.department_id) === String(dep.id))).map(dep => (
                  <option key={dep.id} value={dep.id}>{dep.name}</option>
                ))}
              </select>
            </div>
            <div>
              <FL>Budget Allocation (DA)</FL>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", fontFamily: mono, fontSize: 9, color: T.muted }}>DA</span>
                <input type="text" inputMode="numeric" placeholder="0.00" value={draft.budget} onChange={e => setDraft(d => ({ ...d, budget: e.target.value }))} style={{ ...IS(), height: 44, fontWeight: 700, paddingRight: 32 }} />
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "3fr 1.5fr", gap: 16, alignItems: "end" }}>
            <div>
              <FL>Employee Distribution (C, M, E)</FL>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <input type="text" inputMode="numeric" placeholder="C" title="Cadre" value={draft.cadre} onChange={e => setDraft(d => ({ ...d, cadre: e.target.value.replace(/\D/g, "") }))} style={{ ...IS(), height: 44, textAlign: "center", background: GRADE_CFG.cadre.bg + "33", color: GRADE_CFG.cadre.color, fontWeight: 700 }} />
                <input type="text" inputMode="numeric" placeholder="M" title="Maîtrise" value={draft.maitrise} onChange={e => setDraft(d => ({ ...d, maitrise: e.target.value.replace(/\D/g, "") }))} style={{ ...IS(), height: 44, textAlign: "center", background: GRADE_CFG.maitrise.bg + "33", color: GRADE_CFG.maitrise.color, fontWeight: 700 }} />
                <input type="text" inputMode="numeric" placeholder="E" title="Exécution" value={draft.execution} onChange={e => setDraft(d => ({ ...d, execution: e.target.value.replace(/\D/g, "") }))} style={{ ...IS(), height: 44, textAlign: "center", background: GRADE_CFG.execution.bg + "33", color: GRADE_CFG.execution.color, fontWeight: 700 }} />
              </div>
            </div>
            <Pbtn onClick={onAddDraft} disabled={!draft.department_id} style={{ height: 44, borderRadius: 12, fontSize: 12, width: "100%" }}>
              <Plus size={16} style={{ marginRight: 6 }} /> Add to Instance
            </Pbtn>
          </div>
        </div>
      </div>

      {/* List of current allocations */}
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
          <div style={{ width: 8, height: 8, borderRadius: 4, background: T.primary }} />
          <h3 style={{ fontFamily: serif, fontSize: 18, margin: 0, fontWeight: 400, color: T.ink }}>Allocated Departments ({form.depts.length})</h3>
        </div>

        {form.depts.length === 0 ? (
          <div style={{ padding: "40px 0", textAlign: "center", border: `1.5px dashed ${T.border}`, borderRadius: 24, background: "rgba(0,0,0,0.01)" }}>
            <p style={{ color: T.muted, fontSize: 13 }}>No departments assigned yet.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 12 }}>
            {form.depts.map((d, i) => {
              const depObj = departments.find(dep => String(dep.id) === String(d.department_id));
              return (
                <div key={i} className="hify-glass" style={{ padding: 16, borderRadius: 16, position: "relative", border: "1px solid rgba(0,0,0,0.04)" }}>
                  <button onClick={() => removeDept(i)} style={{ position: "absolute", top: 12, right: 12, width: 24, height: 24, borderRadius: 6, border: "none", background: "rgba(0,0,0,0.04)", color: T.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <X size={12} />
                  </button>
                  <div style={{ fontFamily: serif, fontSize: 16, color: T.ink, marginBottom: 4 }}>{depObj?.name}</div>
                  <div style={{ display: "flex", gap: 12, fontFamily: mono, fontSize: 10, color: T.muted }}>
                    <span>C: <b style={{ color: GRADE_CFG.cadre.color }}>{d.cadre}</b></span>
                    <span>M: <b style={{ color: GRADE_CFG.maitrise.color }}>{d.maitrise}</b></span>
                    <span>E: <b style={{ color: GRADE_CFG.execution.color }}>{d.execution}</b></span>
                    <span style={{ marginLeft: "auto", color: T.primary }}>{d.budget} DA</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 16, justifyContent: "flex-end", borderTop: `1px solid rgba(0,0,0,0.06)`, paddingTop: 32 }}>
        <Gbtn onClick={onClose} disabled={saving} style={{ width: 160, height: 48, borderRadius: 12 }}>Cancel</Gbtn>
        <Pbtn onClick={onSave} disabled={saving || !instanceValid(form)} loading={saving} style={{ width: 240, height: 48, borderRadius: 12, fontSize: 15 }}>Launch Training Instance</Pbtn>
      </div>
    </div>
  );
};
// ─── main page ────────────────────────────────────────────────────────────────

export default function Budget() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<"all" | "common" | "specific">("all");
  const [filterType, setFilterType] = useState<"all" | "internal" | "external">("all");
  const [filterDepts, setFilterDepts] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<"row" | "card">("row");
  const [selectedInst, setSelectedInst] = useState<Instance | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [modalCard, setModalCard] = useState<"catalog" | "instance">("instance");
  const [catalogForm, setCatalogForm] = useState<CatalogForm>(emptyCatalog());
  const [instanceForm, setInstanceForm] = useState<InstanceForm>(emptyInstance());
  const [savingC, setSavingC] = useState(false);
  const [savingI, setSavingI] = useState(false);
  const [delInstance, setDelInstance] = useState<Instance | null>(null);
  const [deletingInst, setDeletingInst] = useState(false);
  const [delAssign, setDelAssign] = useState<TrainingAssignment | null>(null);
  const [deletingA, setDeletingA] = useState(false);

  const { data: trainings = [], isLoading: lT } = useQuery({ queryKey: ["trainings"], queryFn: api.trainings.list });
  const { data: assignments = [], isLoading: lA } = useQuery({ queryKey: ["trainingAssignments"], queryFn: api.trainingAssignments.list });
  const { data: histories = [], isLoading: lH } = useQuery({ queryKey: ["trainingHistories"], queryFn: api.trainingHistories.list });
  const { data: employees = [], isLoading: lE } = useQuery({ queryKey: ["employees"], queryFn: api.employees.list });
  const { data: departments = [], isLoading: lD } = useQuery({ queryKey: ["departments"], queryFn: api.departments.list });
  const { data: years = [], isLoading: lY } = useQuery({ queryKey: ["years"], queryFn: api.years.list });

  const trainingMap = useMemo(() => new Map(trainings.map(t => [t.id, t])), [trainings]);
  const yearMap = useMemo(() => new Map(years.map(y => [y.id, y])), [years]);
  const deptMap = useMemo(() => new Map(departments.map(d => [d.id, d])), [departments]);

  const instances = useMemo<Instance[]>(() => {
    const map = new Map<string, TrainingAssignment[]>();
    assignments.forEach(a => { const k = `${a.training_id}-${a.year_id}`; const l = map.get(k) ?? []; l.push(a); map.set(k, l); });
    const result: Instance[] = [];
    map.forEach((asgns, key) => {
      const training = trainingMap.get(asgns[0].training_id), year = yearMap.get(asgns[0].year_id);
      if (!training || !year) return;
      result.push({ key, training, year, assignments: asgns, totalBudget: asgns.reduce((s, a) => s + (a.budget_override ?? 0), 0), totalQuota: asgns.reduce((s, a) => s + qTotal(parseQuota(a.notes)), 0), totalAssigned: asgns.reduce((s, a) => s + histories.filter(h => h.assignment_id === a.id).length, 0) });
    });
    return result.sort((a, b) => b.year.value - a.year.value);
  }, [assignments, histories, trainingMap, yearMap]);

  const filtered = useMemo(() => instances.filter(inst => {
    if (search && !inst.training.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterCategory !== "all" && inst.training.category !== filterCategory) return false;
    if (filterType === "internal" && !inst.training.is_internal) return false;
    if (filterType === "external" && inst.training.is_internal) return false;
    if (filterDepts.length > 0 && !inst.assignments.some(a => filterDepts.includes(a.department_id as number))) return false;
    return true;
  }), [instances, search, filterCategory, filterType, filterDepts]);

  const barSegments = useMemo(() => computeBarSegments(instances, filterCategory, filterType), [instances, filterCategory, filterType]);
  const totalBudgetAll = useMemo(() => instances.reduce((s, i) => s + i.totalBudget, 0), [instances]);
  const totalAssignedAll = useMemo(() => instances.reduce((s, i) => s + i.totalAssigned, 0), [instances]);
  const totalQuotaAll = useMemo(() => instances.reduce((s, i) => s + i.totalQuota, 0), [instances]);



  const handleCreateCatalog = async () => {
    if (!catalogValid(catalogForm)) return;
    setSavingC(true);
    try { await api.trainings.create({ title: catalogForm.title.trim(), location: catalogForm.location.trim() || undefined, category: catalogForm.category, is_internal: catalogForm.is_internal }); await qc.invalidateQueries({ queryKey: ["trainings"] }); setCreateOpen(false); setCatalogForm(emptyCatalog()); }
    finally { setSavingC(false); }
  };

  const handleCreateInstance = async () => {
    if (!instanceValid(instanceForm)) return;
    setSavingI(true);
    try {
      for (const d of instanceForm.depts) {
        if (!d.department_id) continue;
        const quota: Quota = { cadre: parseInt(d.cadre) || 0, maitrise: parseInt(d.maitrise) || 0, execution: parseInt(d.execution) || 0 };
        if (qTotal(quota) === 0) continue;
        await api.trainingAssignments.create({ training_id: parseInt(instanceForm.training_id), department_id: parseInt(d.department_id), year_id: parseInt(instanceForm.year_id), duration_days: parseInt(instanceForm.duration_days) || 1, status: "pending", is_reallocated: false, budget_override: parseFloat(d.budget) || undefined, notes: encodeQuota(quota) });
      }
      await qc.invalidateQueries({ queryKey: ["trainingAssignments"] }); setCreateOpen(false); setInstanceForm(emptyInstance());
    } finally { setSavingI(false); }
  };

  const handleDeleteInstance = async () => {
    if (!delInstance) return; setDeletingInst(true);
    try { for (const a of delInstance.assignments) { if (a.id) await api.trainingAssignments.delete(a.id); } await qc.invalidateQueries({ queryKey: ["trainingAssignments"] }); await qc.invalidateQueries({ queryKey: ["trainingHistories"] }); setDelInstance(null); if (selectedInst?.key === delInstance.key) setSelectedInst(null); }
    finally { setDeletingInst(false); }
  };

  const handleDeleteAssign = async () => {
    if (!delAssign?.id) return; setDeletingA(true);
    try { await api.trainingAssignments.delete(delAssign.id); await qc.invalidateQueries({ queryKey: ["trainingAssignments"] }); await qc.invalidateQueries({ queryKey: ["trainingHistories"] }); setDelAssign(null); }
    finally { setDeletingA(false); }
  };

  if (lT || lA || lH || lE || lD || lY) return (
    <div style={{ height: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
      <Loader2 className="animate-spin" size={32} style={{ color: T.primary }} />
      <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>Loading…</span>
    </div>
  );

  return (
    <div style={{ position: "relative", minHeight: "100vh", paddingBottom: 100 }}>
      {/* Decorative Blobs */}
      <div style={{ position: "absolute", top: 300, left: -250, width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(225,29,72,0.06) 0%, transparent 70%)", pointerEvents: "none", filter: "blur(60px)" }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "24px 0 56px", gap: 32 }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontFamily: serif, fontSize: 84, lineHeight: 0.9, letterSpacing: "-0.03em", margin: 0, fontWeight: 400, color: T.ink }}>
              Budget <span style={{ fontStyle: "italic", color: T.primary, position: "relative" }}>
                overview
                <div style={{ position: "absolute", bottom: 8, left: 0, right: 0, height: 4, background: "rgba(227,18,30,0.12)", borderRadius: 2, zIndex: -1 }} />
              </span>
            </h1>
            <p style={{ color: T.ink2, fontSize: 18, marginTop: 24, maxWidth: 580, lineHeight: 1.6, fontWeight: 400 }}>
              Manage quotas and assignments per fiscal year. A consolidated view to drive skills development.
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, flexShrink: 0 }}>
            <StatTile label="Instances" value={instances.length} />
            <StatTile label="Quotas" value={totalQuotaAll} />
            <StatTile label="Assigned" value={totalAssignedAll} />
          </div>
        </div>

        {/* Budget bar */}
        {instances.length > 0 && (
          <BudgetBar segments={barSegments} totalBudget={totalBudgetAll} totalAssigned={totalAssignedAll} totalQuota={totalQuotaAll} />
        )}

        {/* Floating toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", marginBottom: 32 }}>
          <div style={{ position: "relative", flex: 1, display: "flex", alignItems: "center" }}>
            <Search size={18} style={{ position: "absolute", left: 14, color: T.muted, opacity: 0.6 }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search for a training…" style={{ width: "100%", height: 48, padding: "0 16px 0 44px", border: "1px solid rgba(0,0,0,0.06)", background: "rgba(255,255,255,0.7)", backdropFilter: "blur(8px)", borderRadius: 16, fontFamily: sans, fontSize: 14, color: T.ink, outline: "none", transition: "all 200ms" }} />
            {search && <button onClick={() => setSearch("")} style={{ position: "absolute", right: 12, background: "none", border: "none", cursor: "pointer", color: T.muted }}><X size={16} /></button>}
          </div>

          <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)", margin: "0 4px" }} />

          <FPills options={[{ v: "all", l: "All" }, { v: "common", l: "Common" }, { v: "specific", l: "Spec." }]} value={filterCategory} onChange={v => setFilterCategory(v as typeof filterCategory)} />

          <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)", margin: "0 4px" }} />

          <FPills options={[{ v: "all", l: "All" }, { v: "internal", l: "Int." }, { v: "external", l: "Ext." }]} value={filterType} onChange={v => setFilterType(v as typeof filterType)} />

          <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)", margin: "0 4px" }} />

          <DeptMultiSelect departments={departments} value={filterDepts} onChange={setFilterDepts} />

          <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)", margin: "0 4px" }} />

          <div style={{ display: "flex", background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14, gap: 2 }}>
            {(["row", "card"] as const).map(mode => (
              <button key={mode} onClick={() => setViewMode(mode)} style={{ width: 40, height: 40, borderRadius: 10, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", background: viewMode === mode ? "#fff" : "transparent", color: viewMode === mode ? T.primary : T.muted, boxShadow: viewMode === mode ? "0 4px 10px rgba(0,0,0,0.08)" : "none", transition: "all 300ms cubic-bezier(0.34,1.56,0.64,1)" }}>
                {mode === "row" ? <List size={18} /> : <LayoutGrid size={18} />}
              </button>
            ))}
          </div>


          <PlusRotateButton primary="#E3121E" onClick={() => setCreateOpen(true)} style={{ width: 48, height: 48, borderRadius: 18 }} />
        </div>

        {/* Row mode column headers */}
        {viewMode === "row" && filtered.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 56px 52px 52px 100px 90px 20px", padding: "6px 24px", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 4 }}>
            <div>Training</div><div style={{ textAlign: "center" }}>Year</div><div style={{ textAlign: "center" }}>Depts</div><div /><div>Budget</div><div>Assigned</div><div />
          </div>
        )}

        {/* Instance list */}
        {viewMode === "row" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filtered.map(inst => <InstRow key={inst.key} instance={inst} onClick={() => setSelectedInst(inst)} />)}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(256px,1fr))", gap: 24 }}>
            {filtered.map(inst => <InstCard key={inst.key} instance={inst} onClick={() => setSelectedInst(inst)} />)}
          </div>
        )}

        {filtered.length === 0 && (
          <div style={{ padding: "120px 20px", textAlign: "center" }}>
            <div style={{ position: "relative", display: "inline-block", marginBottom: 24 }}>
              <GraduationCap size={64} style={{ color: T.primary, opacity: 0.1 }} />
              <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle, rgba(227,18,30,0.1) 0%, transparent 70%)", filter: "blur(20px)" }} />
            </div>
            <h3 style={{ fontFamily: serif, fontSize: 32, color: T.ink, fontStyle: "italic", margin: "0 0 16px", fontWeight: 400 }}>
              {search || filterCategory !== "all" || filterType !== "all" || filterDepts.length > 0 ? "No results found" : "No training instances"}
            </h3>
            <p style={{ color: T.muted, fontSize: 15, maxWidth: 400, margin: "0 auto 32px", lineHeight: 1.6 }}>
              Adjust your filters or create a new instance to start planning your trainings.
            </p>
            {!search && filterCategory === "all" && filterType === "all" && filterDepts.length === 0 && (
              <button onClick={() => setCreateOpen(true)} style={{ background: T.primary, color: "#fff", border: "none", padding: "14px 32px", borderRadius: 14, cursor: "pointer", fontFamily: sans, fontSize: 14, fontWeight: 700, boxShadow: `0 10px 20px ${T.primary}33`, transition: "all 200ms" }}>Create the first instance</button>
            )}
          </div>
        )}

        {/* Detail panel */}
        {selectedInst && (
          <DetailPanel instance={selectedInst} employees={employees} histories={histories} deptMap={deptMap as Map<number | undefined, Department>} onClose={() => setSelectedInst(null)} qc={qc} onDeleteInstance={() => { setDelInstance(selectedInst); setSelectedInst(null); }} onDeleteAssign={a => setDelAssign(a)} />
        )}

        {/* Create modal */}
        {createOpen && (
          <CreateModal card={modalCard} onCardChange={setModalCard} catalogForm={catalogForm} setCatalogForm={setCatalogForm} instanceForm={instanceForm} setInstanceForm={setInstanceForm} trainings={trainings} departments={departments} years={years} savingC={savingC} savingI={savingI} onSaveCatalog={handleCreateCatalog} onSaveInstance={handleCreateInstance} onClose={() => { setCreateOpen(false); setCatalogForm(emptyCatalog()); setInstanceForm(emptyInstance()); }} />
        )}

        {/* Delete dialogs */}
        <DeleteConfirmDialog open={delInstance != null} onClose={() => setDelInstance(null)} onConfirm={handleDeleteInstance} loading={deletingInst} title="Delete instance" confirmLabel="Delete" description={`The instance « ${delInstance?.training.title} » (${delInstance?.year.value}) and all its assignments will be deleted.`} />
        <DeleteConfirmDialog open={delAssign != null} onClose={() => setDelAssign(null)} onConfirm={handleDeleteAssign} loading={deletingA} title="Delete department" confirmLabel="Delete" description="This department assignment and its assigned employees will be deleted." />

        <style>{`
        @keyframes modalFadeIn { from{opacity:0;transform:scale(0.96) translateY(8px)} to{opacity:1;transform:scale(1) translateY(0)} }
        @keyframes detailPanelIn { from{opacity:0;transform:scale(0.95) translateY(12px)} to{opacity:1;transform:scale(1) translateY(0)} }
        @keyframes assignSectionIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes legendFadeIn { from{opacity:0;transform:translateY(-4px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
      </div>
    </div>
  );
}

// ─── micro components ─────────────────────────────────────────────────────────

const StatTile: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div style={{ textAlign: "center", padding: "12px 20px", minWidth: 100 }}>
    <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontFamily: serif, fontSize: 32, color: T.ink, lineHeight: 1, fontWeight: 400 }}>{value}</div>
  </div>
);


const FPills: React.FC<{ options: { v: string; l: string }[]; value: string; onChange: (v: string) => void }> = ({ options, value, onChange }) => (
  <div style={{ display: "flex", background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14, gap: 2 }}>
    {options.map(o => (
      <button key={o.v} onClick={() => onChange(o.v)} style={{ padding: "8px 14px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", background: value === o.v ? "#fff" : "transparent", color: value === o.v ? T.primary : T.muted, boxShadow: value === o.v ? "0 4px 10px rgba(0,0,0,0.08)" : "none", transition: "all 300ms cubic-bezier(0.34,1.56,0.64,1)" }}>{o.l}</button>
    ))}
  </div>
);

const FL: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.16em", color: T.muted, marginBottom: 6 }}>{children}</div>
);

const Gbtn: React.FC<{ onClick: () => void; disabled?: boolean; style?: React.CSSProperties; children: React.ReactNode }> = ({ onClick, disabled, style, children }) => (
  <button onClick={onClick} disabled={disabled} style={{ flex: 1, height: 40, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: disabled ? "not-allowed" : "pointer", fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.ink2, opacity: disabled ? 0.5 : 1, ...style }}>{children}</button>
);

const Pbtn: React.FC<{ onClick: () => void; disabled?: boolean; loading?: boolean; style?: React.CSSProperties; children: React.ReactNode }> = ({ onClick, disabled, loading, style, children }) => (
  <button onClick={onClick} disabled={disabled} style={{ flex: 1.5, height: 40, borderRadius: 10, border: "none", background: disabled ? "rgba(0,0,0,0.06)" : T.primary, color: disabled ? T.muted : "#fff", cursor: disabled ? "not-allowed" : "pointer", fontFamily: sans, fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transition: "background 180ms", ...style }}>
    {loading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}{children}
  </button>
);

const IS = (): React.CSSProperties => ({
  width: "100%",
  height: 40,
  padding: "0 16px",
  borderRadius: 12,
  border: "1px solid rgba(0,0,0,0.06)",
  background: "rgba(0,0,0,0.03)",
  fontFamily: sans,
  fontSize: 14,
  color: T.ink,
  outline: "none",
  boxSizing: "border-box",
  transition: "all 200ms ease"
});
const SS = (): React.CSSProperties => ({ ...IS(), appearance: "none" as const, backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 8px center", paddingRight: 26, cursor: "pointer" });
