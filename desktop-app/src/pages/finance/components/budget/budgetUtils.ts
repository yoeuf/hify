import type { Training, TrainingAssignment, Year, Employee, BudgetProfile } from "@hify/shared";
import type { AssignmentStatus, Grade } from "@hify/shared";
// ─── Constants ────────────────────────────────────────────────────────────────

export const STATUS_CFG: Record<AssignmentStatus, { label: string; color: string; bg: string }> = {
  planned:     { label: "Planifié",  color: "var(--color-warn)", bg: "var(--color-warn-soft)" },
  ongoing:     { label: "En cours",  color: "#1d4ed8",           bg: "#dbeafe" },
  completed:   { label: "Réalisé",   color: "var(--color-ok)",   bg: "var(--color-ok-soft)" },
  cancelled:   { label: "Annulé",    color: "#64748b",           bg: "#f1f5f9" },
  reallocated: { label: "Réaffecté", color: "#9333ea",           bg: "#f3e8ff" },
};
export const ALL_STATUSES = Object.keys(STATUS_CFG) as AssignmentStatus[];

export const GRADE_CFG: Record<Grade, { label: string; short: string; color: string; bg: string }> = {
  cadre: { label: "Executive", short: "E", color: "var(--accent-crimson)", bg: "rgba(228,36,28,0.06)" },
  maitrise: { label: "Mastery", short: "M", color: "#8b5cf6", bg: "rgba(139,92,246,0.06)" },
  execution: { label: "Staff", short: "S", color: "var(--success)", bg: "rgba(16,185,129,0.06)" },
};
export const GRADES: Grade[] = ["cadre", "maitrise", "execution"];
export const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

export const CAT_CFG = {
  common: { color: "var(--accent-crimson)", bg: "var(--primary-soft)", border: "var(--primary-soft)", theme: { L: 0.98, C: 0.02, H: 15 } },
  specific: { color: "#7c3aed", bg: "rgba(124,58,237,0.05)", border: "rgba(124,58,237,0.1)", theme: { L: 0.97, C: 0.04, H: 280 } },
};

// ─── Quota Helpers ────────────────────────────────────────────────────────────

export interface Quota { cadre: number; maitrise: number; execution: number }
export function parseQuota(notes?: string | null): Quota {
  try { const o = JSON.parse(notes ?? "{}"); return { cadre: o.quota?.cadre ?? 0, maitrise: o.quota?.maitrise ?? 0, execution: o.quota?.execution ?? 0 }; }
  catch { return { cadre: 0, maitrise: 0, execution: 0 }; }
}
export function encodeQuota(q: Quota) { return JSON.stringify({ quota: q }); }
export function qTotal(q: Quota) { return q.cadre + q.maitrise + q.execution; }

// ─── Form Types ───────────────────────────────────────────────────────────────

export interface TrainingForm { 
  title: string; 
  location: string; 
  category: "common" | "specific"; 
  is_internal: boolean; 
}

export interface DeptData {
  budget_override: string;
  is_reallocated: boolean;
  notes: string;
  quota_cadre: string;
  quota_maitrise: string;
  quota_execution: string;
  realized_cout_stage: string;
  realized_frais_mission: string;
  realized_frais_hebt_rest: string;
  realized_frais_formation: string;
}

export interface AssignmentForm {
  training_id: string;
  year_id: string;
  department_ids: number[];
  duration_days: string;
  deptData: Record<number, DeptData>;
}

export const emptyDeptData = (): DeptData => ({
  budget_override: "",
  is_reallocated: false,
  notes: "",
  quota_cadre: "",
  quota_maitrise: "",
  quota_execution: "",
  realized_cout_stage: "",
  realized_frais_mission: "",
  realized_frais_hebt_rest: "",
  realized_frais_formation: "",
});

export const emptyTrainingForm = (): TrainingForm => ({
  title: "",
  location: "",
  category: "common",
  is_internal: true
});

export const emptyAssignmentForm = (currentYearId?: string): AssignmentForm => ({
  training_id: "",
  year_id: currentYearId ?? "",
  department_ids: [],
  duration_days: "",
  deptData: {}
});

export const trainingFormValid = (f: TrainingForm) => f.title.trim().length > 0;

export const assignmentFormValid = (f: AssignmentForm) =>
  f.training_id !== "" && 
  f.year_id !== "" && 
  f.department_ids.length > 0 && 
  f.duration_days.trim().length > 0;

export const isQuotaValid = (d: DeptData) => {
  const c = parseInt(d.quota_cadre || "0", 10) || 0;
  const m = parseInt(d.quota_maitrise || "0", 10) || 0;
  const e = parseInt(d.quota_execution || "0", 10) || 0;
  return (c + m + e) > 0;
};

export const allQuotasValid = (f: AssignmentForm) =>
  f.department_ids.every(id => f.deptData[id] && isQuotaValid(f.deptData[id]));

// ─── Aggregate Types ──────────────────────────────────────────────────────────

export interface Instance {
  key: string; training: Training; year: Year;
  assignments: TrainingAssignment[];
  totalBudget: number; totalQuota: number; totalAssigned: number;
}
export interface BarSegment {
  key: string; label: string; fraction: number; fill: number;
  gradient: string; glowColor: string; dotColor: string; active: boolean;
}

export const SEG: Record<string, { gradient: string; glowColor: string; dotColor: string }> = {
  common: { gradient: "linear-gradient(90deg,var(--accent-crimson),var(--primary-ink))", glowColor: "var(--primary-glow)", dotColor: "var(--accent-crimson)" },
  specific: { gradient: "linear-gradient(90deg,#7c3aed,#3b0764)", glowColor: "rgba(124,58,237,0.3)", dotColor: "#7c3aed" },
  neutral: { gradient: "linear-gradient(90deg,var(--accent-crimson),var(--primary-ink))", glowColor: "var(--primary-glow)", dotColor: "var(--accent-crimson)" },
};

// ─── Theoretical Cost ─────────────────────────────────────────────────────────

export interface GradeCostRow { count: number; ratePerDay: number; total: number }

export interface TheoreticalCost {
  byGrade: Partial<Record<Grade, GradeCostRow>>;
  total: number;
}

export function computeTheoreticalCost(
  deptData: DeptData,
  durationDays: number,
  employees: Employee[],
  budgetProfiles: BudgetProfile[],
  defaultProfileId?: number | null,
): TheoreticalCost {
  const profileMap = new Map(budgetProfiles.map(p => [p.id!, p]));

  // Rate lookup is done across all active company employees, not filtered by department.
  // Budget profile rules are defined grade-wide (e.g. "all cadre → profile X"), so the
  // representative rate for a grade comes from the whole company, not a single dept's sample.
  const activeEmps = employees.filter(e => e.is_active);

  const gradeQuotas: Record<Grade, number> = {
    cadre: parseInt(deptData.quota_cadre || "0", 10) || 0,
    maitrise: parseInt(deptData.quota_maitrise || "0", 10) || 0,
    execution: parseInt(deptData.quota_execution || "0", 10) || 0,
  };

  const byGrade: Partial<Record<Grade, GradeCostRow>> = {};
  let perDiem = 0;

  // Both mission_per_night=true ("per night") and false ("per day") are daily rates —
  // the flag is a display label only. Total = fee × days × count.
  const dailyRate = (p: BudgetProfile) => p.mission_fee + p.transport_fee;

  for (const grade of GRADES) {
    const count = gradeQuotas[grade];
    if (count <= 0) continue;

    const gradeEmps = activeEmps.filter(e => e.grade === grade);

    let avgRate = 0;
    let resolvedCount = 0;
    let rateSum = 0;

    for (const e of gradeEmps) {
      const profileId = e.budget_profile_id ?? defaultProfileId ?? null;
      if (profileId == null) continue;
      const p = profileMap.get(profileId);
      if (!p) continue;
      rateSum += dailyRate(p);
      resolvedCount++;
    }

    if (resolvedCount > 0) {
      avgRate = rateSum / resolvedCount;
    } else if (defaultProfileId != null) {
      const p = profileMap.get(defaultProfileId);
      if (p) avgRate = dailyRate(p);
    }

    const total = avgRate * durationDays * count;
    byGrade[grade] = { count, ratePerDay: Math.round(avgRate), total: Math.round(total) };
    perDiem += total;
  }

  return { byGrade, total: Math.round(perDiem) };
}

export function computeBarSegments(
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

