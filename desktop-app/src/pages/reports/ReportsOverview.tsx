import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, GraduationCap, Building2, Calendar, ChevronRight, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { T, serif, sans, mono } from "../../lib/tokens";
import { api } from "../../lib/api";
import type { Training, TrainingAssignment, Department } from "@hify/shared";

// ─── Types & constants ────────────────────────────────────────────────────────

type PeriodType = "mois" | "trimestre" | "semestre" | "annee" | "custom";
type CategoryFilter = "all" | "specific" | "common";

const MOIS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

type PeriodGroup = { label: string; range?: string; months: number[] };

const GROUPINGS: Record<Exclude<PeriodType, "annee" | "custom">, PeriodGroup[]> = {
  mois: MOIS.map((label, i) => ({ label, months: [i + 1] })),
  trimestre: [
    { label: "1er Trimestre", range: "Jan – Mar", months: [1, 2, 3] },
    { label: "2ème Trimestre", range: "Avr – Jun", months: [4, 5, 6] },
    { label: "3ème Trimestre", range: "Jul – Sep", months: [7, 8, 9] },
    { label: "4ème Trimestre", range: "Oct – Déc", months: [10, 11, 12] },
  ],
  semestre: [
    { label: "1er Semestre", range: "Jan – Jun", months: [1, 2, 3, 4, 5, 6] },
    { label: "2ème Semestre", range: "Jul – Déc", months: [7, 8, 9, 10, 11, 12] },
  ],
};

const PERIOD_TABS: { value: PeriodType; label: string }[] = [
  { value: "mois", label: "Mois" },
  { value: "trimestre", label: "Trimestre" },
  { value: "semestre", label: "Semestre" },
  { value: "annee", label: "Année entière" },
  { value: "custom", label: "Période" },
];

const fmtDA = (n: number) =>
  new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 0 }).format(n) + " DA";

const assignmentInMonths = (a: TrainingAssignment, months: number[]): boolean => {
  if (a.start_month == null || a.end_month == null) return false;
  const pMin = Math.min(...months), pMax = Math.max(...months);
  return a.start_month <= pMax && a.end_month >= pMin;
};

// ─── Budget breakdown block ───────────────────────────────────────────────────

const BUDGET_TYPES = [
  { key: "realized_cout_stage"     as const, label: "Frais de stage" },
  { key: "realized_frais_mission"  as const, label: "Frais de mission" },
  { key: "realized_frais_hebt_rest" as const, label: "Hébergement & rest." },
  { key: "realized_frais_formation" as const, label: "Frais de formation" },
];

const BudgetBlock: React.FC<{ assignment: TrainingAssignment }> = ({ assignment: a }) => {
  const estimated = a.budget_override;
  const hasAny = BUDGET_TYPES.some(t => a[t.key] != null);
  const realizedTotal = BUDGET_TYPES.reduce((s, t) => s + (a[t.key] ?? 0), 0);
  const variance = estimated != null && hasAny ? realizedTotal - estimated : null;

  return (
    <div style={{ flexShrink: 0, minWidth: 300 }}>
      {/* Per-type breakdown */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 16px", marginBottom: hasAny ? 10 : 0 }}>
        {BUDGET_TYPES.map(({ key, label }) => {
          const val = a[key];
          return (
            <div key={key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span style={{ fontSize: 10, fontFamily: mono, color: T.muted, whiteSpace: "nowrap" }}>{label}</span>
              <span style={{ fontSize: 11, fontFamily: mono, fontWeight: 700, color: val != null ? T.ink : T.muted, fontStyle: val == null ? "italic" : "normal" }}>
                {val != null ? fmtDA(val) : "—"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Totals row */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, paddingTop: hasAny ? 8 : 0, borderTop: hasAny ? `1px solid ${T.border}` : "none" }}>
        {estimated != null && (
          <div style={{ textAlign: "right" }}>
            <p style={{ margin: 0, fontSize: 9, fontFamily: mono, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>Estimé</p>
            <p style={{ margin: 0, fontSize: 12, fontFamily: mono, fontWeight: 700, color: T.ink2 }}>{fmtDA(estimated)}</p>
          </div>
        )}
        {hasAny && (
          <div style={{ textAlign: "right" }}>
            <p style={{ margin: 0, fontSize: 9, fontFamily: mono, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>Réalisé</p>
            <p style={{ margin: 0, fontSize: 12, fontFamily: mono, fontWeight: 700, color: T.ink }}>{fmtDA(realizedTotal)}</p>
          </div>
        )}
        {variance != null && (
          <div style={{ textAlign: "right" }}>
            <p style={{ margin: 0, fontSize: 9, fontFamily: mono, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>Écart</p>
            <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
              {variance > 0 ? <TrendingUp size={11} style={{ color: "#991b1b" }} />
                : variance < 0 ? <TrendingDown size={11} style={{ color: "#166534" }} />
                : <Minus size={11} style={{ color: T.muted }} />}
              <p style={{ margin: 0, fontSize: 12, fontFamily: mono, fontWeight: 700, color: variance > 0 ? "#991b1b" : variance < 0 ? "#166534" : T.muted }}>
                {variance === 0 ? "0 DA" : `${variance > 0 ? "+" : ""}${fmtDA(variance)}`}
              </p>
            </div>
          </div>
        )}
        {!hasAny && (
          <span style={{ fontSize: 11, fontFamily: mono, fontStyle: "italic", color: T.muted }}>Budget non saisi</span>
        )}
      </div>
    </div>
  );
};

// ─── Formation row ────────────────────────────────────────────────────────────

interface RowProps {
  assignment: TrainingAssignment;
  training: Training;
}

const FormationRow: React.FC<RowProps> = ({ assignment: a, training: t }) => (
  <div style={{
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "12px 16px", background: T.surface, border: `1px solid ${T.border}`,
    borderRadius: 12, gap: 16,
  }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
      <div style={{
        width: 34, height: 34, borderRadius: 9, flexShrink: 0,
        background: t.category === "specific" ? "color-mix(in srgb, var(--primary) 8%, transparent)" : "#f0fdf4",
        color: t.category === "specific" ? T.primary : "#166534",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <GraduationCap size={16} />
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontFamily: serif, fontSize: 14, fontWeight: 600, color: T.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {t.title}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
          {t.location && <span style={{ fontSize: 10, fontFamily: mono, color: T.muted }}>{t.location}</span>}
          {t.location && <span style={{ color: T.muted, fontSize: 10 }}>·</span>}
          <span style={{ fontSize: 10, fontFamily: mono, fontWeight: 700, color: T.muted }}>{a.duration_days}j</span>
          {a.start_month != null && a.end_month != null && (
            <>
              <span style={{ color: T.muted, fontSize: 10 }}>·</span>
              <span style={{ fontSize: 10, fontFamily: mono, color: T.muted }}>
                {MOIS[a.start_month - 1].slice(0, 3)}{a.start_month !== a.end_month ? ` – ${MOIS[a.end_month - 1].slice(0, 3)}` : ""}
              </span>
            </>
          )}
          <span style={{ fontSize: 9, fontFamily: mono, fontWeight: 800, padding: "1px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.06em", background: t.is_internal ? "color-mix(in srgb, var(--primary) 10%, transparent)" : T.elevated, color: t.is_internal ? T.primary : T.ink2 }}>
            {t.is_internal ? "Interne" : "Externe"}
          </span>
        </div>
      </div>
    </div>
    <BudgetBlock assignment={a} />
  </div>
);

// ─── Department block ─────────────────────────────────────────────────────────

interface DeptBlockProps {
  dept: Department;
  assignments: TrainingAssignment[];
  trainingMap: Map<number, Training>;
}

const DepartmentBlock: React.FC<DeptBlockProps> = ({ dept, assignments, trainingMap }) => {
  const totalEstimated = assignments.reduce((s, a) => s + (a.budget_override ?? 0), 0);
  const totalRealized = assignments.reduce((s, a) => s + (a.realized_budget ?? 0), 0);
  const hasAnyRealized = assignments.some(a => a.realized_budget != null);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Building2 size={13} style={{ color: T.muted }} />
          <span style={{ fontSize: 11, fontFamily: mono, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: T.ink2 }}>
            {dept.name}
          </span>
          <span style={{ fontSize: 10, fontWeight: 700, color: T.primary, background: T.elevated, padding: "1px 6px", borderRadius: 4, border: `1px solid ${T.border}` }}>
            {assignments.length}
          </span>
        </div>
        {(totalEstimated > 0 || hasAnyRealized) && (
          <div style={{ display: "flex", gap: 16, fontSize: 11, fontFamily: mono, color: T.muted }}>
            {totalEstimated > 0 && <span>Estimé <strong style={{ color: T.ink2 }}>{fmtDA(totalEstimated)}</strong></span>}
            {hasAnyRealized && <span>Réalisé <strong style={{ color: T.ink }}>{fmtDA(totalRealized)}</strong></span>}
          </div>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingLeft: 20 }}>
        {assignments.map(a => {
          const training = trainingMap.get(a.training_id);
          if (!training) return null;
          return <FormationRow key={a.id} assignment={a} training={training} />;
        })}
      </div>
    </div>
  );
};

// ─── Summary stats bar ────────────────────────────────────────────────────────

const StatBar: React.FC<{ assignments: TrainingAssignment[] }> = ({ assignments }) => {
  const totalEst = assignments.reduce((s, a) => s + (a.budget_override ?? 0), 0);
  const completedWithReal = assignments.filter(a => a.realized_budget != null);
  const totalReal = completedWithReal.reduce((s, a) => s + (a.realized_budget ?? 0), 0);
  const variance = totalReal - completedWithReal.reduce((s, a) => s + (a.budget_override ?? 0), 0);

  return (
    <div style={{ display: "flex", gap: 1, marginBottom: 28, background: T.border, borderRadius: 16, overflow: "hidden" }}>
      {[
        { label: "Formations terminées", value: String(assignments.length), accent: T.primary },
        { label: "Budget estimé total", value: totalEst > 0 ? fmtDA(totalEst) : "—", accent: T.ink2 },
        { label: "Budget réalisé total", value: completedWithReal.length > 0 ? fmtDA(totalReal) : "—", accent: "#166534" },
        {
          label: "Écart global",
          value: completedWithReal.length > 0 ? `${variance > 0 ? "+" : ""}${fmtDA(variance)}` : "—",
          accent: variance > 0 ? "#991b1b" : variance < 0 ? "#166534" : T.muted,
        },
      ].map(({ label, value, accent }) => (
        <div key={label} style={{ flex: 1, padding: "18px 20px", background: T.surface }}>
          <p style={{ margin: "0 0 4px", fontSize: 9, fontFamily: mono, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>{label}</p>
          <p style={{ margin: 0, fontSize: 18, fontFamily: mono, fontWeight: 800, color: accent }}>{value}</p>
        </div>
      ))}
    </div>
  );
};

// ─── Accordion section ────────────────────────────────────────────────────────

interface AccordionProps {
  group: PeriodGroup;
  assignments: TrainingAssignment[];
  departments: Department[];
  trainingMap: Map<number, Training>;
  isExpanded: boolean;
  onToggle: () => void;
}

const AccordionSection: React.FC<AccordionProps> = ({ group, assignments, departments, trainingMap, isExpanded, onToggle }) => {
  const byDept = useMemo(() => {
    const map = new Map<number, TrainingAssignment[]>();
    for (const a of assignments) {
      if (!map.has(a.department_id)) map.set(a.department_id, []);
      map.get(a.department_id)!.push(a);
    }
    return map;
  }, [assignments]);

  const totalEst = assignments.reduce((s, a) => s + (a.budget_override ?? 0), 0);
  const completedWithReal = assignments.filter(a => a.realized_budget != null);
  const totalReal = completedWithReal.reduce((s, a) => s + (a.realized_budget ?? 0), 0);

  return (
    <div style={{
      border: `1px solid ${isExpanded ? T.primary : T.border}`, borderRadius: 20, overflow: "hidden",
      transition: "border-color 200ms, box-shadow 200ms",
      boxShadow: isExpanded ? "0 8px 24px rgba(0,0,0,0.06)" : "none",
    }}>
      <div onClick={onToggle} style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "18px 24px", cursor: "pointer",
        background: isExpanded ? T.elevated : T.surface,
        transition: "background 200ms", userSelect: "none",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: isExpanded ? T.primary : T.elevated,
            color: isExpanded ? "#fff" : T.ink2,
            display: "flex", alignItems: "center", justifyContent: "center", transition: "all 200ms",
          }}>
            <Calendar size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontFamily: serif, fontSize: 20, fontWeight: 400, color: T.ink, fontStyle: isExpanded ? "italic" : "normal" }}>
              {group.label}
            </h3>
            {group.range && (
              <p style={{ margin: "2px 0 0", fontSize: 11, fontFamily: mono, color: T.muted, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>
                {group.range}
              </p>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 11, fontFamily: mono, fontWeight: 700, color: T.ink2, padding: "4px 10px", borderRadius: 8, background: T.elevated, border: `1px solid ${T.border}` }}>
            {assignments.length} formation{assignments.length !== 1 ? "s" : ""}
          </span>
          {totalEst > 0 && (
            <span style={{ fontSize: 11, fontFamily: mono, fontWeight: 700, color: T.ink2, padding: "4px 10px", borderRadius: 8, background: T.elevated, border: `1px solid ${T.border}` }}>
              Est. {fmtDA(totalEst)}
            </span>
          )}
          {completedWithReal.length > 0 && (
            <span style={{ fontSize: 11, fontFamily: mono, fontWeight: 700, color: "#166534", padding: "4px 10px", borderRadius: 8, background: "#d1fae5" }}>
              Réal. {fmtDA(totalReal)}
            </span>
          )}
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: isExpanded ? T.primary : T.elevated, color: isExpanded ? "#fff" : T.ink2,
            border: `1px solid ${isExpanded ? T.primary : T.border}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 200ms", transform: isExpanded ? "rotate(180deg)" : "none",
          }}>
            <ChevronDown size={18} />
          </div>
        </div>
      </div>

      {isExpanded && (
        <div style={{ padding: "24px", borderTop: `1px solid ${T.border}`, background: T.surface }}>
          {assignments.length === 0 ? (
            <p style={{ margin: 0, textAlign: "center", color: T.muted, fontSize: 14, fontStyle: "italic" }}>
              Aucune formation terminée pour cette période.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {departments.filter(d => byDept.has(d.id!)).map((dept, i) => (
                <React.Fragment key={dept.id}>
                  {i > 0 && <hr style={{ border: "none", borderTop: `1px solid ${T.border}`, margin: 0 }} />}
                  <DepartmentBlock dept={dept} assignments={byDept.get(dept.id!)!} trainingMap={trainingMap} />
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Flat view (annee / custom) ───────────────────────────────────────────────

interface FlatViewProps {
  assignments: TrainingAssignment[];
  departments: Department[];
  trainingMap: Map<number, Training>;
  fromMonth?: number;
  toMonth?: number;
}

const FlatView: React.FC<FlatViewProps> = ({ assignments, departments, trainingMap, fromMonth, toMonth }) => {
  const filtered = useMemo(() => {
    if (fromMonth == null || toMonth == null) return assignments;
    return assignments.filter(a => {
      if (a.start_month == null || a.end_month == null) return true;
      return a.start_month <= toMonth && a.end_month >= fromMonth;
    });
  }, [assignments, fromMonth, toMonth]);

  const byMonth = useMemo(() => {
    const map = new Map<number | null, TrainingAssignment[]>();
    map.set(null, []);
    for (let m = 1; m <= 12; m++) map.set(m, []);
    for (const a of filtered) map.get(a.start_month ?? null)!.push(a);
    return map;
  }, [filtered]);

  const months = useMemo(() => {
    const lo = fromMonth ?? 1, hi = toMonth ?? 12;
    const result: (number | null)[] = [];
    for (let m = lo; m <= hi; m++) if ((byMonth.get(m)?.length ?? 0) > 0) result.push(m);
    if ((byMonth.get(null)?.length ?? 0) > 0) result.push(null);
    return result;
  }, [byMonth, fromMonth, toMonth]);

  if (months.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: "center", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20 }}>
        <p style={{ margin: 0, color: T.ink2, fontStyle: "italic" }}>Aucune formation terminée pour cette période.</p>
      </div>
    );
  }

  return (
    <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20, overflow: "hidden" }}>
      {months.map((month, idx) => {
        const monthAssignments = byMonth.get(month)!;
        const byDept = new Map<number, TrainingAssignment[]>();
        for (const a of monthAssignments) {
          if (!byDept.has(a.department_id)) byDept.set(a.department_id, []);
          byDept.get(a.department_id)!.push(a);
        }
        return (
          <React.Fragment key={month ?? "null"}>
            {idx > 0 && <hr style={{ border: "none", borderTop: `1px solid ${T.border}`, margin: 0 }} />}
            <div style={{ padding: "28px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <h3 style={{ margin: 0, fontFamily: serif, fontSize: 28, fontWeight: 400, fontStyle: "italic", color: month ? T.primary : T.muted }}>
                  {month ? MOIS[month - 1] : "Non planifié"}
                </h3>
                <span style={{ fontSize: 11, fontFamily: mono, fontWeight: 700, color: T.ink2, padding: "3px 8px", background: T.elevated, borderRadius: 6, border: `1px solid ${T.border}` }}>
                  {monthAssignments.length} formation{monthAssignments.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                {departments.filter(d => byDept.has(d.id!)).map((dept, i) => (
                  <React.Fragment key={dept.id}>
                    {i > 0 && <hr style={{ border: "none", borderTop: `1px dashed ${T.border}`, margin: 0 }} />}
                    <DepartmentBlock dept={dept} assignments={byDept.get(dept.id!)!} trainingMap={trainingMap} />
                  </React.Fragment>
                ))}
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ─── Main page ────────────────────────────────────────────────────────────────

const selectStyle: React.CSSProperties = {
  padding: "8px 14px", borderRadius: 10, border: `1px solid ${T.border}`,
  background: T.surface, color: T.ink, fontSize: 13, fontFamily: mono, fontWeight: 600,
  cursor: "pointer", outline: "none", appearance: "none",
};

const ReportsPage: React.FC = () => {
  const [period, setPeriod] = useState<PeriodType>("mois");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [selectedYearId, setSelectedYearId] = useState<number | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set());
  const [fromMonth, setFromMonth] = useState<number>(1);
  const [toMonth, setToMonth] = useState<number>(12);

  const { data: years = [] } = useQuery({ queryKey: ["years"], queryFn: api.years.list });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: api.departments.list });
  const { data: trainings = [] } = useQuery({ queryKey: ["trainings"], queryFn: api.trainings.list });
  const { data: assignments = [], isLoading } = useQuery({ queryKey: ["trainingAssignments"], queryFn: api.trainingAssignments.list });

  const activeYearId = useMemo(() => {
    if (selectedYearId != null) return selectedYearId;
    const cur = new Date().getFullYear();
    return (years.find(y => y.value === cur) ?? years[0])?.id ?? null;
  }, [selectedYearId, years]);

  const trainingMap = useMemo(() => new Map(trainings.map(t => [t.id!, t])), [trainings]);

  // Completed assignments for the selected year + category
  const baseAssignments = useMemo(() => {
    return assignments.filter(a => {
      if (a.status !== "completed") return false;
      if (activeYearId != null && a.year_id !== activeYearId) return false;
      if (category === "all") return true;
      const t = trainingMap.get(a.training_id);
      return t?.category === (category === "specific" ? "specific" : "common");
    });
  }, [assignments, activeYearId, category, trainingMap]);

  const toggleSection = (idx: number) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx); else next.add(idx);
      return next;
    });
  };

  const switchPeriod = (p: PeriodType) => { setPeriod(p); setExpandedSections(new Set()); };

  const CATEGORY_TABS: { value: CategoryFilter; label: string; color: string; bg: string }[] = [
    { value: "all", label: "Toutes", color: T.primary, bg: T.elevated },
    { value: "specific", label: "Spécifique", color: "#e11d48", bg: "#fff1f2" },
    { value: "common", label: "Commune", color: "#d97706", bg: "#fffbeb" },
  ];

  return (
    <div style={{ paddingBottom: 100 }}>
      {/* Header */}
      <div style={{ padding: "24px 0 48px" }}>
        <h1 style={{ fontFamily: serif, fontSize: 84, lineHeight: 0.9, letterSpacing: "-0.03em", margin: 0, fontWeight: 400, color: T.ink }}>
          Suivi des <span style={{ fontStyle: "italic", color: T.primary }}>Réalisations</span>
        </h1>
        <p style={{ color: T.ink2, fontSize: 18, marginTop: 16, maxWidth: 600, lineHeight: 1.6 }}>
          Formations terminées — comparaison budget estimé / réalisé, par période et sous-direction.
        </p>
      </div>

      {/* ── Section 1 : filters ────────────────────────────────────────────── */}
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20, padding: "20px 24px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>

          {/* Period tabs */}
          <div style={{ display: "flex", background: T.elevated, padding: 4, borderRadius: 14, border: `1px solid ${T.border}`, gap: 2 }}>
            {PERIOD_TABS.map(tab => (
              <button key={tab.value} onClick={() => switchPeriod(tab.value)} style={{
                padding: "7px 16px", borderRadius: 10, border: "none", cursor: "pointer",
                fontSize: 11, fontFamily: mono, fontWeight: 800, letterSpacing: "0.07em", textTransform: "uppercase",
                transition: "all 180ms",
                background: period === tab.value ? T.primary : "transparent",
                color: period === tab.value ? "#fff" : T.ink2,
              }}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Year */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Calendar size={13} style={{ color: T.muted }} />
            <select value={activeYearId ?? ""} onChange={e => setSelectedYearId(Number(e.target.value))} style={selectStyle}>
              {years.map(y => <option key={y.id} value={y.id}>{y.value}</option>)}
            </select>
          </div>

          {/* Custom range */}
          {period === "custom" && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 14px", background: T.elevated, borderRadius: 12, border: `1px solid ${T.border}` }}>
              <span style={{ fontSize: 10, fontFamily: mono, fontWeight: 700, color: T.muted, textTransform: "uppercase" }}>De</span>
              <select value={fromMonth} onChange={e => setFromMonth(Number(e.target.value))} style={{ ...selectStyle, padding: "4px 10px" }}>
                {MOIS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
              <ChevronRight size={13} style={{ color: T.muted }} />
              <span style={{ fontSize: 10, fontFamily: mono, fontWeight: 700, color: T.muted, textTransform: "uppercase" }}>À</span>
              <select value={toMonth} onChange={e => setToMonth(Number(e.target.value))} style={{ ...selectStyle, padding: "4px 10px" }}>
                {MOIS.map((m, i) => <option key={i} value={i + 1} disabled={i + 1 < fromMonth}>{m}</option>)}
              </select>
            </div>
          )}
        </div>

        {/* Category tabs */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14, paddingTop: 14, borderTop: `1px solid ${T.border}` }}>
          <span style={{ fontSize: 10, fontFamily: mono, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginRight: 4 }}>Type</span>
          {CATEGORY_TABS.map(tab => (
            <button key={tab.value} onClick={() => setCategory(tab.value)} style={{
              padding: "6px 16px", borderRadius: 10, border: `1px solid ${category === tab.value ? tab.color + "44" : T.border}`,
              cursor: "pointer", fontSize: 11, fontFamily: mono, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase",
              background: category === tab.value ? tab.bg : "transparent",
              color: category === tab.value ? tab.color : T.ink2,
              transition: "all 180ms",
            }}>
              {tab.label}
              {category === tab.value && (
                <span style={{ marginLeft: 6, fontSize: 10, fontWeight: 700, opacity: 0.7 }}>
                  ({baseAssignments.length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Summary stats ──────────────────────────────────────────────────── */}
      {!isLoading && <StatBar assignments={baseAssignments} />}

      {/* ── Section 2 : formations ─────────────────────────────────────────── */}
      {isLoading ? (
        <div style={{ padding: 60, textAlign: "center", color: T.muted, fontSize: 14, fontFamily: sans }}>
          Chargement des données…
        </div>
      ) : period === "annee" || period === "custom" ? (
        <FlatView
          assignments={baseAssignments}
          departments={departments}
          trainingMap={trainingMap}
          fromMonth={period === "custom" ? fromMonth : undefined}
          toMonth={period === "custom" ? toMonth : undefined}
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {GROUPINGS[period].map((group, idx) => {
            const groupAssignments = baseAssignments.filter(a => assignmentInMonths(a, group.months));
            return (
              <AccordionSection
                key={idx}
                group={group}
                assignments={groupAssignments}
                departments={departments}
                trainingMap={trainingMap}
                isExpanded={expandedSections.has(idx)}
                onToggle={() => toggleSection(idx)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
