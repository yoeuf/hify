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

// Design System Components (Structural)
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { Select } from "../../components/ui/Select";

// Cinematic Components (Visual Soul)
import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";

import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import TrashShakeButton from "../../components/ui/TrashShakeButton";

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<AssignmentStatus, { label: string; color: string; bg: string }> = {
  pending:   { label: "Pending",   color: "var(--color-warn)",    bg: "var(--color-warn-soft)" },
  approved:  { label: "Approved",  color: "#1d4ed8",              bg: "#dbeafe" },
  completed: { label: "Completed", color: "var(--color-ok)",      bg: "var(--color-ok-soft)" },
  rejected:  { label: "Rejected",  color: "var(--danger)",        bg: "var(--danger-bg)" },
  urgent:    { label: "Urgent",    color: "#9a3412",              bg: "#ffedd5" },
  cancelled: { label: "Cancelled", color: "var(--text-secondary)", bg: "var(--bg-secondary)" },
};
const ALL_STATUSES = Object.keys(STATUS_CFG) as AssignmentStatus[];

const GRADE_CFG: Record<Grade, { label: string; short: string; color: string; bg: string }> = {
  cadre: { label: "Executive", short: "E", color: "var(--accent-crimson)", bg: "rgba(228,36,28,0.06)" },
  maitrise: { label: "Mastery", short: "M", color: "#8b5cf6", bg: "rgba(139,92,246,0.06)" },
  execution: { label: "Staff", short: "S", color: "var(--success)", bg: "rgba(16,185,129,0.06)" },
};
const GRADES: Grade[] = ["cadre", "maitrise", "execution"];
const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

const CAT_CFG = {
  common: { color: "var(--accent-crimson)", bg: "var(--primary-soft)", border: "var(--primary-soft)", theme: { L: 0.98, C: 0.02, H: 15 } },
  specific: { color: "#7c3aed", bg: "rgba(124,58,237,0.05)", border: "rgba(124,58,237,0.1)", theme: { L: 0.97, C: 0.04, H: 280 } },
};

// ─── Quota Helpers ────────────────────────────────────────────────────────────

interface Quota { cadre: number; maitrise: number; execution: number }
function parseQuota(notes?: string | null): Quota {
  try { const o = JSON.parse(notes ?? "{}"); return { cadre: o.quota?.cadre ?? 0, maitrise: o.quota?.maitrise ?? 0, execution: o.quota?.execution ?? 0 }; }
  catch { return { cadre: 0, maitrise: 0, execution: 0 }; }
}
function encodeQuota(q: Quota) { return JSON.stringify({ quota: q }); }
function qTotal(q: Quota) { return q.cadre + q.maitrise + q.execution; }

// ─── Form Types ───────────────────────────────────────────────────────────────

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

// ─── Aggregate Types ──────────────────────────────────────────────────────────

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
  common: { gradient: "linear-gradient(90deg,var(--accent-crimson),var(--primary-ink))", glowColor: "var(--primary-glow)", dotColor: "var(--accent-crimson)" },
  specific: { gradient: "linear-gradient(90deg,#7c3aed,#3b0764)", glowColor: "rgba(124,58,237,0.3)", dotColor: "#7c3aed" },
  neutral: { gradient: "linear-gradient(90deg,var(--accent-crimson),var(--primary-ink))", glowColor: "var(--primary-glow)", dotColor: "var(--accent-crimson)" },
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
    <div className="mb-12 relative" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-[var(--accent-crimson)] shadow-[0_0_10px_rgba(228,36,28,0.4)]" />
          <Text variant="small" weight={700} className="tracking-[0.15em] text-[var(--text-main)] uppercase">Budget Distribution</Text>
        </div>
        <div className="flex gap-6">
          {totalBudget > 0 && (
            <span className="font-mono text-[13px] text-[var(--text-muted)]">
              <span className="font-extrabold text-[var(--text-main)]">{fmt(totalBudget)}</span> DA
            </span>
          )}
          <span className="font-mono text-[13px] text-[var(--text-muted)]">
            <span className="font-extrabold text-[var(--text-main)]">{totalAssigned}</span>/{totalQuota} assigned
          </span>
        </div>
      </div>

      <div className="h-8 rounded-full flex gap-1 p-1 bg-[rgba(0,0,0,0.04)] border border-[rgba(0,0,0,0.05)] shadow-inner relative overflow-hidden">
        {segments.map(s => (
          <div key={s.key} className="relative overflow-hidden bg-[rgba(255,255,255,0.2)] rounded-lg transition-all duration-700 ease-out" style={{ flex: s.fraction }}>
            <div 
              className="absolute inset-y-0 left-0 rounded-md transition-all duration-1000 ease-out"
              style={{ 
                width: `${s.fill * 100}%`, 
                background: s.active ? s.gradient : "rgba(0,0,0,0.1)",
                boxShadow: s.active ? `0 0 12px ${s.glowColor}` : "none"
              }} 
            />
          </div>
        ))}
      </div>

      <div className="flex justify-between mt-3 px-1">
        {segments.map(s => (
          <div key={s.key} className={`flex items-center gap-2 transition-opacity duration-300 ${s.active ? "opacity-100" : "opacity-40"}`}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.dotColor }} />
            <Text variant="muted" weight={700} className="uppercase tracking-widest">{s.label}</Text>
          </div>
        ))}
      </div>

      {hovered && segments.length > 1 && (
        <div className="absolute -top-2.5 right-6 bg-[rgba(255,255,255,0.95)] backdrop-blur-xl border border-[var(--border)] rounded-2xl p-4 shadow-xl flex flex-col gap-2 z-20 animate-in fade-in slide-in-from-top-1">
          {segments.map(s => (
            <div key={s.key} className="flex items-center gap-4">
              <div className="w-8 h-2 rounded-full" style={{ background: s.gradient }} />
              <Text weight={700} className={s.active ? "text-[var(--text-main)]" : "text-[var(--text-muted)]"}>{s.label}</Text>
              <Text weight={700} className={`ml-auto pl-5 ${s.active ? "" : "text-[var(--text-muted)]"}`} style={{ color: s.active ? s.dotColor : undefined }}>
                {(s.fill * 100).toFixed(0)}%
              </Text>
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
    <div ref={ref} className="relative shrink-0">
      <button 
        onClick={() => setOpen(o => !o)} 
        className={`
          flex items-center gap-2 px-4 h-12 rounded-2xl border backdrop-blur-sm transition-all duration-200
          ${value.length > 0 ? "border-[rgba(228,36,28,0.2)] bg-[rgba(228,36,28,0.04)] text-[var(--accent-crimson)]" : "border-[var(--border)] bg-white/60 text-[var(--text-muted)]"}
        `}
      >
        <Building2 size={14} />
        <Text variant="small" weight={700} className="text-current uppercase tracking-wider">
          {value.length === 0 ? "Directions" : `${value.length} direction${value.length > 1 ? "s" : ""}`}
        </Text>
        <ChevronDown size={12} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-[100] bg-white border border-[var(--border)] rounded-2xl p-2 min-w-[260px] max-h-72 overflow-y-auto shadow-2xl animate-in fade-in slide-in-from-top-2">
          {value.length > 0 && (
            <button 
              onClick={() => onChange([])} 
              className="w-full p-2.5 mb-1 rounded-xl bg-[rgba(228,36,28,0.06)] text-[var(--accent-crimson)] font-extrabold text-[10px] uppercase text-left tracking-[0.1em]"
            >
              Tout déselectionner
            </button>
          )}
          {departments.map(d => {
            const checked = value.includes(d.id as number);
            return (
              <label 
                key={d.id} 
                className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-colors ${checked ? "bg-[rgba(228,36,28,0.04)]" : "hover:bg-[rgba(0,0,0,0.02)]"}`}
                onClick={() => onChange(checked ? value.filter(v => v !== d.id) : [...value, d.id as number])}
              >
                <div className={`w-4 h-4 rounded-md flex items-center justify-center border-2 transition-all ${checked ? "bg-[var(--accent-crimson)] border-[var(--accent-crimson)]" : "border-[rgba(0,0,0,0.1)] bg-transparent"}`}>
                  {checked && <Check size={10} color="#fff" />}
                </div>
                <Text weight={checked ? 700 : 500}>{d.name}</Text>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ─── Instance Components (Cinematic) ─────────────────────────────────────────

const InstCard: React.FC<{ instance: Instance; onClick: () => void }> = ({ instance: inst, onClick }) => {
  const t = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[t.category as keyof typeof CAT_CFG] || CAT_CFG.common;
  
  return (
    <Card 
      width="100%" 
      height={260} 
      theme={cfg.theme} 
      config={{ lift: 12, glow: 0.8, iridescence: 0.2 }} 
      onClick={onClick}
    >
      <div className="flex flex-col h-full p-6 box-border">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center" style={{ backgroundColor: cfg.bg, color: cfg.color }}>
            <GraduationCap size={20} />
          </div>
          <div className="min-w-0">
            <Heading level={4} className="line-clamp-2 leading-tight mb-1">{t.title}</Heading>
            <Text variant="muted" weight={700} className="font-mono tracking-widest">{inst.year.value}</Text>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap mb-4">
          <Badge variant="outline" className="text-[9px] uppercase tracking-widest border-current opacity-60" style={{ color: cfg.color }}>{t.category}</Badge>
          <Badge variant="outline" className="text-[9px] uppercase tracking-widest border-current opacity-60" style={{ color: t.is_internal ? "var(--success)" : "var(--color-warn)" }}>{t.is_internal ? "Internal" : "External"}</Badge>
        </div>

        <div className="mt-auto">
          <div className="flex items-center justify-between mb-2">
            <Text weight={700} variant="muted" className="font-mono">
              {inst.totalAssigned}<span className="opacity-30">/{inst.totalQuota}</span>
            </Text>
            <Text weight={700} className="font-mono">
              {inst.totalBudget > 0 ? `${fmt(inst.totalBudget)} DA` : `${inst.assignments.length} depts`}
            </Text>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
            <div className="h-full transition-all duration-1000 ease-out" style={{ width: `${pct}%`, backgroundColor: cfg.color }} />
          </div>
        </div>
      </div>
    </Card>
  );
};

const InstRow: React.FC<{ instance: Instance; onClick: () => void }> = ({ instance: inst, onClick }) => {
  const t = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[t.category as keyof typeof CAT_CFG] || CAT_CFG.common;
  
  return (
    <Row 
      height={100} 
      theme={cfg.theme} 
      onClick={onClick} 
      config={{ glow: 0.6, iridescence: 0.1, lift: 8 }}
    >
      <div className="flex items-center gap-8 h-full px-8">
        <div className="w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center shadow-sm" style={{ backgroundColor: cfg.bg, color: cfg.color }}>
          <GraduationCap size={24} />
        </div>
        
        <div className="flex-[14] min-w-0">
          <Heading level={3} className="truncate mb-1.5">{t.title}</Heading>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-[9px] uppercase font-black tracking-widest px-2" style={{ color: cfg.color, borderColor: cfg.color + "44" }}>{t.category}</Badge>
            <Badge variant="outline" className="text-[9px] uppercase font-black tracking-widest px-2" style={{ color: t.is_internal ? "var(--success)" : "var(--color-warn)", borderColor: t.is_internal ? "rgba(16,185,129,0.27)" : "rgba(245,158,11,0.27)" }}>{t.is_internal ? "Internal" : "External"}</Badge>
            {t.location && (
              <span className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)] font-extrabold uppercase tracking-widest">
                <MapPin size={11} className="opacity-50" /> {t.location}
              </span>
            )}
          </div>
        </div>

        <div className="text-center shrink-0 flex-[2]">
          <Text weight={700} className="font-mono text-xl block leading-none mb-1">{inst.year.value}</Text>
          <Text variant="muted" weight={700} className="uppercase tracking-widest">Année</Text>
        </div>

        <div className="text-center shrink-0 flex-[2]">
          <Text weight={700} className="font-mono text-xl block leading-none mb-1">{inst.assignments.length}</Text>
          <Text variant="muted" weight={700} className="uppercase tracking-widest">Depts</Text>
        </div>

        {inst.totalBudget > 0 && (
          <div className="shrink-0 flex-[4] text-right">
            <Text weight={700} className="font-mono text-base block leading-none mb-1 text-[var(--text-main)]">{fmt(inst.totalBudget)}</Text>
            <Text variant="muted" weight={700} className="uppercase tracking-widest">Budget (DA)</Text>
          </div>
        )}

        <div className="shrink-0 flex-[3] ml-4">
          <div className="flex justify-between items-end mb-2">
            <Text weight={700} className="font-mono text-sm leading-none">
              {inst.totalAssigned}<span className="text-[11px] opacity-30">/{inst.totalQuota}</span>
            </Text>
            <Text weight={700} className="font-mono" style={{ color: cfg.color }}>{pct}%</Text>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
            <div className="h-full transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(0,0,0,0.1)]" style={{ width: `${pct}%`, backgroundColor: cfg.color }} />
          </div>
        </div>

        <div className="flex-[1] flex justify-end">
          <ChevronRight size={18} className="text-[var(--text-muted)] opacity-30" />
        </div>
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
  const isDirty = status !== a.status;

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
    const rb = realized ?? {
      realized_cout_stage: a.realized_cout_stage ?? null,
      realized_frais_mission: a.realized_frais_mission ?? null,
      realized_frais_hebt_rest: a.realized_frais_hebt_rest ?? null,
      realized_frais_formation: a.realized_frais_formation ?? null,
    };
    const total = (rb.realized_cout_stage ?? 0) + (rb.realized_frais_mission ?? 0) + (rb.realized_frais_hebt_rest ?? 0) + (rb.realized_frais_formation ?? 0);
    try {
      await api.trainingAssignments.update(a.id!, {
        ...a,
        status,
        ...rb,
        realized_budget: total > 0 ? total : (a.realized_budget ?? null),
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
      <div className="fixed inset-0 z-[3200] flex items-center justify-center p-4">
        <div onClick={() => setShowRealModal(false)} className="absolute inset-0 bg-black/30 backdrop-blur-md" />
        <Card theme="bone" width={480} height={560} className="relative shadow-2xl animate-in zoom-in-95 duration-300">
          <div className="p-10 flex flex-col h-full">
            <div className="mb-8">
              <Text variant="small" weight={700} className="mb-2 uppercase tracking-widest opacity-60">Budget Réalisé</Text>
              <Heading level={2} className="leading-tight">{dept?.name ?? "Sous-direction"}</Heading>
            </div>

            <Stack gap={16} className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {([
                { key: "cout_stage",    label: "Frais de stage" },
                { key: "frais_mission", label: "Frais de mission" },
                { key: "frais_hebt_rest", label: "Hébergement & restauration" },
                { key: "frais_formation", label: "Frais de formation" },
              ] as const).map(({ key, label }) => (
                <div key={key}>
                  <Text variant="small" weight={700} className="mb-2 block opacity-80">{label}</Text>
                  <div className="relative">
                    <Input 
                      type="number"
                      min="0"
                      value={realBudgets[key]}
                      onChange={e => setRealBudgets(prev => ({ ...prev, [key]: e.target.value }))}
                      placeholder="0.00"
                      className="h-12 bg-white/50 border-[var(--border)] focus:border-[var(--accent-crimson)] text-lg font-bold pr-14"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-bold uppercase tracking-wider opacity-30">DA</span>
                  </div>
                </div>
              ))}
            </Stack>

            <div className="mt-8">
              {(() => {
                const total = [realBudgets.cout_stage, realBudgets.frais_mission, realBudgets.frais_hebt_rest, realBudgets.frais_formation]
                  .reduce((s, v) => s + (parseFloat(v) || 0), 0);
                return total > 0 ? (
                  <div className="flex justify-between items-center p-5 rounded-2xl bg-black/[0.03] border border-black/[0.05] mb-6 shadow-inner">
                    <Text variant="small" weight={700} className="uppercase tracking-widest opacity-60">Total cumulé</Text>
                    <Text weight={700} className="font-mono text-2xl text-[var(--accent-crimson)]">{fmt(total)} DA</Text>
                  </div>
                ) : null;
              })()}

              <div className="flex gap-4">
                <Button variant="ghost" className="flex-1 h-14 uppercase font-black text-[10px] tracking-widest" onClick={() => { setShowRealModal(false); doSave(); }}>
                  Passer
                </Button>
                <Button variant="primary" className="flex-[2] h-14 shadow-lg shadow-[var(--accent-crimson)]/20" onClick={confirmReal}>
                  Confirmer le budget
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    )}

    <div className="mt-12 pt-12 border-t border-[rgba(0,0,0,0.08)] animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-6">
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-6 rounded-full bg-[var(--accent-crimson)] opacity-20" />
          <Text variant="small" weight={700} className="tracking-[0.2em] uppercase text-[var(--text-muted)]">
            Assignments · <span className="text-[var(--text-main)]">{dept?.name ?? `#${a.department_id}`}</span>
          </Text>
        </div>
        <div className="flex items-center gap-4">
          <div className="min-w-[160px]">
            <Select 
              value={status} 
              onChange={val => setStatus(val as AssignmentStatus)} 
              disabled={updSt}
              options={ALL_STATUSES.map(s => ({ value: s, label: STATUS_CFG[s].label }))}
              className={`h-10 text-[11px] font-black uppercase tracking-widest border-current transition-all ${isDirty ? "animate-pulse" : ""}`}
              style={{ color: STATUS_CFG[status].color, backgroundColor: STATUS_CFG[status].bg }}
            />
          </div>
          {isDirty && !updSt && (
            <Button variant="primary" className="h-10 px-6 animate-in zoom-in-95" onClick={handleSaveClick} leftIcon={<Check size={16} />}>
              Save State
            </Button>
          )}
          {updSt && <Loader2 size={16} className="animate-spin text-[var(--accent-crimson)]" />}
        </div>
      </div>

      <div className="flex gap-3 flex-wrap mb-8">
        {GRADES.map(g => {
          const cap = quota[g]; if (!cap) return null;
          const gc = GRADE_CFG[g];
          const cnt = histories.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
          const full = cnt >= cap;
          return (
            <div 
              key={g} 
              className={`flex items-center gap-3 px-4 py-2 rounded-2xl border transition-all ${full ? "shadow-sm" : "opacity-60"}`}
              style={{ backgroundColor: full ? gc.bg : "rgba(0,0,0,0.02)", borderColor: full ? gc.color + "33" : "transparent" }}
            >
              {full ? <Check size={12} style={{ color: gc.color }} /> : <div className="w-1 h-1 rounded-full bg-[var(--text-muted)]" />}
              <Text weight={full ? 700 : 500} className="uppercase tracking-widest" style={{ color: full ? gc.color : undefined }}>
                {gc.label} {cnt}/{cap}
              </Text>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2 mb-8 p-1.5 bg-[rgba(0,0,0,0.04)] rounded-2xl w-fit border border-[rgba(0,0,0,0.04)]">
        {(["all", ...GRADES] as const).map(g => (
          <button 
            key={g} 
            onClick={() => onGradeFilter(g)} 
            className={`
              px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300
              ${gradeFilter === g ? "bg-white text-[var(--text-main)] shadow-xl shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}
            `}
          >
            {g === "all" ? "All Grades" : GRADE_CFG[g as Grade].label}
          </button>
        ))}
      </div>

      <Stack gap={32}>
        {visibleGrades.map(grade => {
          const cap = quota[grade]; if (!cap) return null;
          const gc = GRADE_CFG[grade];
          const emps = employees.filter(e => e.grade === grade);
          const cnt = histories.filter(h => emps.some(e => e.id === h.employee_id)).length;
          const full = cnt >= cap;
          return (
            <div key={grade}>
              <div className="flex items-center gap-6 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full shadow-[0_0_8px_currentcolor]" style={{ backgroundColor: gc.color, color: gc.color }} />
                  <Heading level={3}>{gc.label}</Heading>
                </div>
                <div className="flex-1 h-px bg-[rgba(0,0,0,0.08)]" />
                <Text weight={700} className="font-mono tracking-widest" style={{ color: full ? gc.color : "var(--text-muted)" }}>
                  {cnt}<span className="opacity-30"> / {cap}</span>
                </Text>
              </div>
              
              {emps.length === 0 ? (
                <Text variant="muted" className="italic py-4 text-center border-2 border-dashed border-[rgba(0,0,0,0.04)] rounded-2xl">No active employees found for this grade.</Text>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {emps.map(emp => {
                    const isA = assignedIds.has(emp.id!), isDis = !isA && full;
                    return (
                      <button 
                        key={emp.id} 
                        onClick={() => !isDis && toggleEmp(emp)} 
                        disabled={isDis}
                        title={emp.speciality ?? undefined}
                        className={`
                          flex items-center gap-4 px-6 py-3.5 rounded-[20px] border-2 transition-all duration-300 group
                          ${isA 
                            ? "bg-white shadow-xl scale-105 border-current" 
                            : "bg-white/40 border-[var(--border)] hover:border-[rgba(0,0,0,0.15)] text-[var(--text-main)]"}
                          ${isDis ? "opacity-20 cursor-not-allowed grayscale" : "cursor-pointer"}
                        `}
                        style={isA ? { color: gc.color, borderColor: gc.color } : {}}
                      >
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center border-2 transition-all ${isA ? "bg-current border-current" : "border-[rgba(0,0,0,0.1)] group-hover:border-[rgba(0,0,0,0.2)]"}`}>
                          {isA && <Check size={12} color="#fff" />}
                        </div>
                        <Text weight={isA ? 700 : 600} className="text-current tracking-tight">{emp.name}</Text>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </Stack>
    </div>
    </>
  );
};

// ─── Main Budget Component ───────────────────────────────────────────────────

export default function Budget() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<"all" | "common" | "specific">("all");
  const [filterType, setFilterType] = useState<"all" | "internal" | "external">("all");
  const [filterDepts, setFilterDepts] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<"row" | "card">("card");

  const [createOpen, setCreateOpen] = useState(false);
  const [modalCard, setModalCard] = useState<"catalog" | "instance">("instance");
  const [catalogForm, setCatalogForm] = useState(emptyCatalog());
  const [instanceForm, setInstanceForm] = useState(emptyInstance());
  const [savingC, setSavingC] = useState(false);
  const [savingI, setSavingI] = useState(false);

  const [selectedInst, setSelectedInst] = useState<Instance | null>(null);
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

  const trainingMap = useMemo(() => new Map(trainings.map(t => [t.id!, t])), [trainings]);
  const yearMap     = useMemo(() => new Map(years.map(y => [y.id!, y])), [years]);
  const deptMap     = useMemo(() => new Map(departments.map(d => [d.id!, d])), [departments]);

  const instances = useMemo(() => {
    const map = new Map<string, TrainingAssignment[]>();
    for (const a of assignments) {
      const k = `${a.training_id}-${a.year_id}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(a);
    }
    const result: Instance[] = [];
    map.forEach((asgns, key) => {
      const training = trainingMap.get(asgns[0].training_id), year = yearMap.get(asgns[0].year_id);
      if (!training || !year) return;
      result.push({ 
        key, training, year, assignments: asgns, 
        totalBudget: asgns.reduce((s, a) => s + (a.budget_override ?? 0), 0), 
        totalQuota: asgns.reduce((s, a) => s + qTotal(parseQuota(a.notes)), 0), 
        totalAssigned: asgns.reduce((s, a) => s + histories.filter(h => h.assignment_id === a.id).length, 0) 
      });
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
    <div className="h-[70vh] flex flex-col items-center justify-center gap-8">
      <div className="relative">
        <Loader2 className="animate-spin text-[var(--accent-crimson)]" size={48} />
        <div className="absolute inset-0 bg-[var(--accent-crimson)] opacity-20 blur-xl animate-pulse" />
      </div>
      <Text variant="small" weight={700} className="tracking-[0.3em] uppercase text-[var(--text-muted)]">Consolidating Budget…</Text>
    </div>
  );

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* === Pinned Header (Strict Design Standard) === */}
        <header className="flex-none pt-2 flex items-end justify-between">
          <div className="flex-1">
            <Heading level={1}>
              Budget <span className="text-[var(--accent-crimson)]">overview</span>
            </Heading>
          </div>
          <div className="flex gap-12 flex-shrink-0 mb-4 pr-6">
            <StatTile label="Instances" value={instances.length} />
            <StatTile label="Quotas" value={totalQuotaAll} />
            <StatTile label="Assigned" value={totalAssignedAll} />
          </div>
        </header>

        {/* === Scrollable Content Area === */}
        <div className="flex-1 overflow-y-auto pr-6 custom-scrollbar pb-20">
          <Stack gap={32}>
            <Stack gap={0}>
              {/* Cinematic Budget Analytics */}
              {instances.length > 0 && (
                <BudgetBar segments={barSegments} totalBudget={totalBudgetAll} totalAssigned={totalAssignedAll} totalQuota={totalQuotaAll} />
              )}

              {/* High-Energy Toolbar */}
              <div className="flex items-center gap-4 py-3 sticky top-0 z-50 bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] p-3 pr-5 shadow-2xl shadow-black/5">
                <div className="relative flex-1 group">
                  <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-crimson)] transition-all duration-300" />
                  <Input 
                    value={search} 
                    onChange={e => setSearch(e.target.value)} 
                    placeholder="Search for a specific training campaign…" 
                    className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium placeholder:text-[var(--text-muted)] placeholder:opacity-50"
                  />
                  {search && <button onClick={() => setSearch("")} className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><X size={18} /></button>}
                </div>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
                  {([{ v: "all", l: "All" }, { v: "common", l: "Common" }, { v: "specific", l: "Spec." }] as const).map(o => (
                    <button 
                      key={o.v} 
                      onClick={() => setFilterCategory(o.v)}
                      className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${filterCategory === o.v ? "bg-white text-[var(--text-main)] shadow-lg shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                    >
                      {o.l}
                    </button>
                  ))}
                </div>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
                  {([{ v: "all", l: "All" }, { v: "internal", l: "Int." }, { v: "external", l: "Ext." }] as const).map(o => (
                    <button 
                      key={o.v} 
                      onClick={() => setFilterType(o.v)}
                      className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${filterType === o.v ? "bg-white text-[var(--text-main)] shadow-lg shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                    >
                      {o.l}
                    </button>
                  ))}
                </div>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <DeptMultiSelect departments={departments} value={filterDepts} onChange={setFilterDepts} />

                <div className="w-px h-8 bg-black/5 mx-1" />

                <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
                  {(["row", "card"] as const).map(mode => (
                    <button 
                      key={mode} 
                      onClick={() => setViewMode(mode)} 
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${viewMode === mode ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-105" : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5"}`}
                    >
                      {mode === "row" ? <List size={22} /> : <LayoutGrid size={22} />}
                    </button>
                  ))}
                </div>

                <PlusRotateButton primary="var(--accent-crimson)" onClick={() => setCreateOpen(true)} style={{ width: 52, height: 52, borderRadius: 20 }} />
              </div>
            </Stack>

            {/* Cinematic Content View */}
            <div className={viewMode === "row" ? "flex flex-col gap-4" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8"}>
              {filtered.map(inst => (
                viewMode === "row" 
                  ? <InstRow key={inst.key} instance={inst} onClick={() => setSelectedInst(inst)} />
                  : <InstCard key={inst.key} instance={inst} onClick={() => setSelectedInst(inst)} />
              ))}
            </div>

            {/* Empty State (Alive) */}
            {filtered.length === 0 && (
              <div className="py-40 text-center animate-in fade-in zoom-in-95 duration-700">
                <Stack gap={32}>
                  <div className="relative inline-block mx-auto mb-4">
                    <GraduationCap size={84} className="text-[var(--accent-crimson)] opacity-5" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle,var(--primary-soft)_0%,transparent_80%)] blur-3xl animate-pulse" />
                  </div>
                  <div>
                    <Heading level={2} className="mb-4 text-[var(--text-main)]">
                      {search || filterCategory !== "all" || filterType !== "all" || filterDepts.length > 0 ? "No active records matching filters" : "Your budget canvas is empty"}
                    </Heading>
                    <Text variant="muted" className="max-w-lg mx-auto opacity-60">
                      Adjust your search parameters or initialize a new training fiscal year to start planning.
                    </Text>
                  </div>
                  {!search && filterCategory === "all" && filterType === "all" && filterDepts.length === 0 && (
                    <Button variant="primary" className="mx-auto h-14 px-10 shadow-2xl shadow-[var(--accent-crimson)]/30" onClick={() => setCreateOpen(true)}>
                      Initialize First Instance
                    </Button>
                  )}
                </Stack>
              </div>
            )}
          </Stack>
        </div>

        {/* Cinematic Detail Panel */}
        {selectedInst && (
          <DetailPanel 
            instance={selectedInst} 
            employees={employees} 
            histories={histories} 
            deptMap={deptMap as Map<number | undefined, Department>} 
            onClose={() => setSelectedInst(null)} 
            qc={qc} 
            onDeleteInstance={() => { setDelInstance(selectedInst); setSelectedInst(null); }} 
            onDeleteAssign={a => setDelAssign(a)} 
          />
        )}

        {/* Management Modals */}
        {createOpen && (
          <CreateModal 
            card={modalCard} 
            onCardChange={setModalCard} 
            catalogForm={catalogForm} 
            setCatalogForm={setCatalogForm} 
            instanceForm={instanceForm} 
            setInstanceForm={setInstanceForm} 
            trainings={trainings} 
            departments={departments} 
            years={years} 
            savingC={savingC} 
            savingI={savingI} 
            onSaveCatalog={handleCreateCatalog} 
            onSaveInstance={handleCreateInstance} 
            onClose={() => { setCreateOpen(false); setCatalogForm(emptyCatalog()); setInstanceForm(emptyInstance()); }} 
          />
        )}

        <DeleteConfirmDialog 
          open={delInstance != null} 
          onClose={() => setDelInstance(null)} 
          onConfirm={handleDeleteInstance} 
          loading={deletingInst} 
          title="Archive Instance" 
          confirmLabel="Purge Records" 
          description={`Caution: You are about to archive the entire training campaign « ${delInstance?.training.title} ». This will permanently dissociate all department assignments.`} 
        />
        
        <DeleteConfirmDialog 
          open={delAssign != null} 
          onClose={() => setDelAssign(null)} 
          onConfirm={handleDeleteAssign} 
          loading={deletingA} 
          title="Remove Department" 
          confirmLabel="Remove" 
          description="This will cancel the training assignment for the selected department and reset its allocated quota." 
        />

      </Stack>
    </PageWrapper>
  );
}

// ─── Refined Micro-Components ────────────────────────────────────────────────

const StatTile: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="text-center px-6">
    <Text variant="small" weight={700} className="mb-3 tracking-[0.2em] uppercase text-[var(--text-muted)] opacity-50">{label}</Text>
    <div className="font-serif text-5xl text-[var(--text-main)] leading-none tracking-tighter">{value}</div>
  </div>
);

// ─── DetailPanel (Expanded cinematic layout) ───────────────────────────────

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

  const t = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[t.category as keyof typeof CAT_CFG] || CAT_CFG.common;

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl" />
      <Card 
        width="100%" 
        height="100%" 
        theme={cfg.theme} 
        config={{ lift: 0, glow: 1, iridescence: 0.1, radius: 40 }}
        className="relative max-w-[1280px] max-h-[90vh] shadow-[0_60px_100px_-30px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden animate-in zoom-in-95 duration-500"
      >
        <div className="overflow-y-auto flex-1 custom-scrollbar">
          {/* Cinematic Header Panel */}
          <div className="p-12 border-b border-[var(--border)] bg-black/[0.02]">
            <div className="flex items-start justify-between gap-12 mb-10">
              <div className="flex items-start gap-8">
                <div className="w-20 h-20 rounded-[32px] bg-white shadow-2xl flex items-center justify-center text-current" style={{ color: cfg.color }}>
                  <GraduationCap size={42} strokeWidth={1.5} />
                </div>
                <div>
                  <Text variant="small" weight={700} className="mb-3 tracking-[0.25em] uppercase opacity-40">Training Campaign Analysis</Text>
                  <Heading level={1} className="text-6xl tracking-tight leading-none mb-6">{t.title}</Heading>
                  <div className="flex gap-3">
                    <Badge variant="outline" className="h-7 px-4 text-[10px] font-black uppercase tracking-widest border-current" style={{ color: cfg.color }}>{t.category}</Badge>
                    <Badge variant="outline" className="h-7 px-4 text-[10px] font-black uppercase tracking-widest border-current" style={{ color: t.is_internal ? "var(--success)" : "var(--color-warn)" }}>{t.is_internal ? "Internal" : "External"}</Badge>
                    {t.location && <Badge variant="outline" className="h-7 px-4 text-[10px] font-black uppercase tracking-widest bg-black/5 border-transparent"><MapPin size={12} className="mr-2 opacity-50" /> {t.location}</Badge>}
                  </div>
                </div>
              </div>
              <Button variant="ghost" onClick={onClose} className="w-14 h-14 hover:bg-black/10">
                <X size={24} className="opacity-30" />
              </Button>
            </div>
            
            <div className="flex gap-16 items-end mt-12">
              <div className="shrink-0"><Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-40">Year</Text><Text weight={700} className="font-mono text-4xl leading-none">{inst.year.value}</Text></div>
              {inst.totalBudget > 0 && <div className="shrink-0"><Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-40">Budget Utilization</Text><Text weight={700} className="font-mono text-3xl leading-none">{fmt(inst.totalBudget)} <span className="text-sm opacity-30">DA</span></Text></div>}
              <div className="shrink-0"><Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-40">Global Capacity</Text><Text weight={700} className="font-mono text-3xl leading-none">{inst.totalAssigned}<span className="text-lg opacity-20"> / {inst.totalQuota}</span></Text></div>
              <div className="flex-1 pb-2">
                <div className="flex justify-between mb-4">
                  <Text weight={700} className="uppercase tracking-[0.2em] text-[10px] opacity-40">Consolidation Progress</Text>
                  <Text weight={700} className="font-mono text-xl" style={{ color: cfg.color }}>{pct}%</Text>
                </div>
                <div className="h-3 rounded-full bg-black/5 overflow-hidden p-0.5">
                  <div 
                    className="h-full rounded-full transition-all duration-1500 ease-out shadow-[0_0_20px_currentcolor]"
                    style={{ width: `${pct}%`, backgroundColor: cfg.color, color: cfg.color }} 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Cinematic Department Modules */}
          <div className="p-12">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-4">
                <div className="w-2 h-6 rounded-full bg-current opacity-20" style={{ color: cfg.color }} />
                <Text variant="small" weight={700} className="tracking-[0.2em] uppercase opacity-40">Departmental Quotas</Text>
              </div>
              <TrashShakeButton 
                label="Decommission Instance" 
                onClick={onDeleteInstance}
                style={{ height: 36, padding: "0 20px", borderRadius: 14, fontFamily: mono, fontSize: 10, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase" }}
              />
            </div>

            <div className="flex flex-wrap gap-6">
              {inst.assignments.map(a => {
                const dept = deptMap.get(a.department_id);
                const aH = histories.filter(h => h.assignment_id === a.id);
                const quota = parseQuota(a.notes);
                const total = qTotal(quota), assigned = aH.length;
                const dpct = total > 0 ? Math.round((assigned / total) * 100) : 0;
                const isSel = selAssign?.id === a.id;
                
                return (
                  <Card 
                    key={a.id} 
                    width={260} 
                    height={280}
                    theme={isSel ? cfg.theme : { L: 0.98, C: 0.005, H: 250 }}
                    config={isSel ? { glow: 1, lift: 15, scale: 1.05 } : { lift: 5, glow: 0 }}
                    onClick={() => { setSelAssign(isSel ? null : a); setEmpGradeFilter("all"); }}
                    className={`transition-all cursor-pointer ${isSel ? "z-10 shadow-2xl" : "opacity-80 hover:opacity-100"}`}
                  >
                    <div className="p-8 h-full flex flex-col box-border">
                      <div className="flex justify-between items-start mb-6">
                        <div className="min-w-0">
                          <Heading level={4} className="truncate text-xl mb-1">{dept?.name ?? `#${a.department_id}`}</Heading>
                          <Text variant="muted" weight={700} className="font-mono tracking-widest uppercase opacity-50">{a.duration_days} Days Duration</Text>
                        </div>
                      </div>

                      <div className="flex gap-2 flex-wrap mb-8">
                        {GRADES.map(g => {
                          const cap = quota[g]; if (!cap) return null;
                          const gc = GRADE_CFG[g];
                          const cnt = aH.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
                          const isFull = cnt >= cap;
                          return (
                            <div key={g} className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 transition-all ${isFull ? "shadow-sm" : "opacity-40"}`} style={{ backgroundColor: isFull ? gc.bg : "transparent", borderColor: isFull ? gc.color + "44" : "rgba(0,0,0,0.1)", color: isFull ? gc.color : "inherit" }}>
                              {isFull && <Check size={8} />}
                              <span className="text-[9px] font-black uppercase tracking-widest">{gc.short} {cnt}/{cap}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-auto">
                        <div className="flex justify-between items-end mb-3">
                          <Text weight={700} className="font-mono text-sm leading-none opacity-40">{assigned} / {total}</Text>
                          <Text weight={700} className="font-mono text-base leading-none" style={{ color: dpct >= 100 ? "var(--success)" : cfg.color }}>{dpct}%</Text>
                        </div>
                        <div className="h-1.5 rounded-full bg-black/5 overflow-hidden">
                          <div className="h-full transition-all duration-800 ease-out" style={{ width: `${dpct}%`, backgroundColor: dpct >= 100 ? "var(--success)" : cfg.color }} />
                        </div>
                      </div>

                      <button 
                        onClick={e => { e.stopPropagation(); onDeleteAssign(a); }} 
                        className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-white/50 flex items-center justify-center text-[var(--accent-crimson)] opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[var(--accent-crimson)] hover:text-white"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>

            {selAssign && (
              <AssignSection 
                key={selAssign.id} 
                assignment={inst.assignments.find(a => a.id === selAssign.id) ?? selAssign} 
                dept={deptMap.get(selAssign.department_id)} 
                employees={employees.filter(e => e.department_id === selAssign.department_id && e.is_active)} 
                histories={histories.filter(h => h.assignment_id === selAssign.id)} 
                gradeFilter={empGradeFilter} 
                onGradeFilter={setEmpGradeFilter} 
                qc={qc} 
              />
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

// ─── CreateModal (Cinematic Form) ───────────────────────────────────────────

interface CreateModalProps {
  card: "catalog" | "instance"; onCardChange: (c: "catalog" | "instance") => void;
  catalogForm: CatalogForm; setCatalogForm: React.Dispatch<React.SetStateAction<CatalogForm>>;
  instanceForm: InstanceForm; setInstanceForm: React.Dispatch<React.SetStateAction<InstanceForm>>;
  trainings: Training[]; departments: Department[]; years: Year[];
  savingC: boolean; savingI: boolean;
  onSaveCatalog: () => void; onSaveInstance: () => void; onClose: () => void;
}

const CreateModal: React.FC<CreateModalProps> = (p) => {
  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-8">
      <div onClick={p.onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl" />
      <Card 
        width="100%" 
        height="100%" 
        theme="bone"
        config={{ radius: 40, lift: 0, glow: 1 }}
        className="relative max-w-[880px] max-h-[80vh] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500"
      >
        <div className="flex items-center justify-between p-10 border-b border-[var(--border)] bg-black/[0.01]">
          <div className="flex items-center gap-12">
            <div className="flex items-center gap-6">
              <div className="w-14 h-14 rounded-3xl bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-xl shadow-[var(--accent-crimson)]/20">
                <GraduationCap size={32} strokeWidth={1.5} />
              </div>
              <Heading level={2} className="text-3xl tracking-tight">Campaign Creation</Heading>
            </div>

            <div className="w-px h-10 bg-black/10" />

            <div className="flex p-1.5 bg-black/[0.05] rounded-3xl gap-1">
              {(["instance", "catalog"] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => p.onCardChange(mode)}
                  className={`
                    px-8 py-3 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all duration-300
                    ${p.card === mode ? "bg-white text-[var(--accent-crimson)] shadow-xl shadow-black/5 scale-105" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}
                  `}
                >
                  {mode === "catalog" ? "Catalog Reference" : "Active Campaign"}
                </button>
              ))}
            </div>
          </div>
          <Button variant="ghost" onClick={p.onClose} className="w-12 h-12">
            <X size={20} className="opacity-30" />
          </Button>
        </div>

        <div className="p-12 flex-1 overflow-y-auto custom-scrollbar">
          {p.card === "catalog" ? (
            <div className="max-w-2xl mx-auto py-10">
              <Stack gap={40}>
                <div>
                  <Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-40">Training Campaign Title</Text>
                  <Input 
                    autoFocus
                    value={p.catalogForm.title}
                    onChange={e => p.setCatalogForm(f => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. Strategic Asset Management 2026"
                    className="text-3xl font-serif h-20 rounded-3xl bg-black/[0.02] border-transparent focus:bg-white shadow-inner focus:shadow-2xl transition-all duration-500 px-8"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-12">
                  <div>
                    <Text variant="small" weight={700} className="mb-4 uppercase tracking-widest opacity-40">Category Tier</Text>
                    <div className="flex p-1.5 bg-black/[0.04] rounded-2xl gap-1">
                      {(["common", "specific"] as const).map(cat => (
                        <button 
                          key={cat} 
                          onClick={() => p.setCatalogForm(f => ({ ...f, category: cat }))}
                          className={`flex-1 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${p.catalogForm.category === cat ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-105" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Text variant="small" weight={700} className="mb-4 uppercase tracking-widest opacity-40">Operational Format</Text>
                    <div className="flex p-1.5 bg-black/[0.04] rounded-2xl gap-1">
                      {([true, false] as const).map(internal => (
                        <button 
                          key={String(internal)} 
                          onClick={() => p.setCatalogForm(f => ({ ...f, is_internal: internal }))}
                          className={`flex-1 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${p.catalogForm.is_internal === internal ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-105" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                        >
                          {internal ? "Internal" : "External"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-40">Tactical Location (Optional)</Text>
                  <Input 
                    value={p.catalogForm.location}
                    onChange={e => p.setCatalogForm(f => ({ ...f, location: e.target.value }))}
                    placeholder="e.g. Algiers HQ · Flight Operations Center"
                    className="h-14 rounded-2xl bg-black/[0.02] border-transparent px-6 font-bold"
                  />
                </div>

                <div className="flex gap-6 mt-12 pt-12 border-t border-[var(--border)]">
                  <Button variant="ghost" className="flex-1 h-16 uppercase font-black text-[11px] tracking-widest" onClick={p.onClose}>Discard Changes</Button>
                  <Button variant="primary" className="flex-[2.5] h-16 shadow-2xl shadow-[var(--accent-crimson)]/30 text-base font-black tracking-widest" onClick={p.onSaveCatalog} disabled={!catalogValid(p.catalogForm)} isLoading={p.savingC}>
                    Finalize Catalog Reference
                  </Button>
                </div>
              </Stack>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto py-10">
              <Stack gap={40}>
                 <div className="grid grid-cols-2 gap-12">
                   <div>
                     <Text variant="small" weight={700} className="mb-4 uppercase tracking-widest opacity-40">Select Reference Template</Text>
                     <Select 
                       value={p.instanceForm.training_id}
                       onChange={val => p.setInstanceForm(f => ({ ...f, training_id: val }))}
                       options={p.trainings.map(t => ({ value: String(t.id), label: t.title }))}
                       className="h-14 rounded-2xl bg-black/[0.02] border-transparent px-6 font-bold text-lg"
                     />
                   </div>
                   <div>
                     <Text variant="small" weight={700} className="mb-4 uppercase tracking-widest opacity-40">Fiscal Target Year</Text>
                     <Select 
                       value={p.instanceForm.year_id}
                       onChange={val => p.setInstanceForm(f => ({ ...f, year_id: val }))}
                       options={p.years.map(y => ({ value: String(y.id), label: String(y.value) }))}
                       className="h-14 rounded-2xl bg-black/[0.02] border-transparent px-6 font-bold text-lg"
                     />
                   </div>
                 </div>

                 <div className="grid grid-cols-2 gap-12">
                    <div>
                      <Text variant="small" weight={700} className="mb-4 uppercase tracking-widest opacity-40">Standard Duration</Text>
                      <div className="relative">
                        <Input 
                          type="number"
                          value={p.instanceForm.duration_days}
                          onChange={e => p.setInstanceForm(f => ({ ...f, duration_days: e.target.value }))}
                          className="h-14 rounded-2xl bg-black/[0.02] border-transparent px-6 font-bold text-lg pr-16"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-bold uppercase tracking-wider opacity-30">Days</span>
                      </div>
                    </div>
                 </div>

                 <div className="flex gap-6 mt-12 pt-12 border-t border-[var(--border)]">
                  <Button variant="ghost" className="flex-1 h-16 uppercase font-black text-[11px] tracking-widest" onClick={p.onClose}>Cancel Creation</Button>
                  <Button variant="primary" className="flex-[2.5] h-16 shadow-2xl shadow-[var(--accent-crimson)]/30 text-base font-black tracking-widest" onClick={p.onSaveInstance} disabled={!instanceValid(p.instanceForm)} isLoading={p.savingI}>
                    Deploy Campaign Instances
                  </Button>
                </div>
              </Stack>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
