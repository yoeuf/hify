import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, GraduationCap, Building2, Calendar, ChevronRight, TrendingUp, TrendingDown, Minus, Settings2, UploadCloud, ArrowRight } from "lucide-react";
import { T } from "../../lib/tokens";
import { api } from "../../lib/api";
import type { Training, TrainingAssignment, Department } from "@hify/shared";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/StandardCard";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "../../components/ui/Table";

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
  if (a.start_month == null || a.end_date == null) return false;
  const endMonth = new Date(a.end_date).getMonth() + 1;
  const pMin = Math.min(...months), pMax = Math.max(...months);
  return a.start_month <= pMax && endMonth >= pMin;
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
    <div className="shrink-0 min-w-[300px]">
      {/* Per-type breakdown */}
      <div className={`grid grid-cols-2 gap-x-6 gap-y-1 ${hasAny ? 'mb-3' : ''}`}>
        {BUDGET_TYPES.map(({ key, label }) => {
          const val = a[key];
          return (
            <div key={key} className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono text-[var(--text-muted)] whitespace-nowrap">{label}</span>
              <span className={`text-[11px] font-mono font-bold ${val != null ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)] italic'}`}>
                {val != null ? fmtDA(val) : "—"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Totals row */}
      <div className={`flex items-center gap-6 ${hasAny ? 'pt-2 border-t border-[var(--border)]' : ''}`}>
        {estimated != null && (
          <div className="text-right">
            <Text variant="small">Estimé</Text>
            <p className="text-[13px] font-mono font-bold text-[var(--text-secondary)]">{fmtDA(estimated)}</p>
          </div>
        )}
        {hasAny && (
          <div className="text-right">
            <Text variant="small">Réalisé</Text>
            <p className="text-[13px] font-mono font-bold text-[var(--text-main)]">{fmtDA(realizedTotal)}</p>
          </div>
        )}
        {variance != null && (
          <div className="text-right">
            <Text variant="small">Écart</Text>
            <div className="flex items-center gap-1 justify-end">
              {variance > 0 ? <TrendingUp size={11} className="text-[var(--accent-crimson)]" />
                : variance < 0 ? <TrendingDown size={11} className="text-[var(--color-ok)]" />
                : <Minus size={11} className="text-[var(--text-muted)]" />}
              <p className={`text-[13px] font-mono font-bold ${variance > 0 ? 'text-[var(--accent-crimson)]' : variance < 0 ? 'text-[var(--color-ok)]' : 'text-[var(--text-muted)]'}`}>
                {variance === 0 ? "0 DA" : `${variance > 0 ? "+" : ""}${fmtDA(variance)}`}
              </p>
            </div>
          </div>
        )}
        {!hasAny && (
          <Text variant="muted" className="italic">Budget non saisi</Text>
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
  <Card variant="normal" className="border-[var(--border)]">
    <div className="flex items-center justify-between p-4 gap-6">
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center ${t.category === "specific" ? 'bg-[var(--primary-soft)] text-[var(--accent-crimson)]' : 'bg-[var(--color-ok-soft)] text-[var(--color-ok)]'}`}>
          <GraduationCap size={18} />
        </div>
        <div className="min-w-0">
          <Heading level={4} className="truncate">{t.title}</Heading>
          <div className="flex items-center gap-2 mt-1">
            {t.location && <Text variant="small">{t.location}</Text>}
            {t.location && <span className="text-[var(--text-muted)] text-[10px]">·</span>}
            <span className="text-[10px] font-mono font-bold text-[var(--text-muted)]">{a.duration_days}j</span>
            {a.start_month != null && (
              <>
                <span className="text-[var(--text-muted)] text-[10px]">·</span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  {MOIS[a.start_month - 1].slice(0, 3)}
                  {a.end_date && ` – ${new Date(a.end_date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}`}
                </span>
              </>
            )}
            <Badge variant={t.is_internal ? "default" : "outline"} className="ml-2">
              {t.is_internal ? "Interne" : "Externe"}
            </Badge>
          </div>
        </div>
      </div>
      <BudgetBlock assignment={a} />
    </div>
  </Card>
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
    <Stack gap={12}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Building2 size={14} className="text-[var(--text-muted)]" />
          <Heading level={4} className="uppercase tracking-widest text-[11px] font-bold text-[var(--text-secondary)]">
            {dept.name}
          </Heading>
          <Badge variant="default" className="w-fit px-2 h-5 text-[10px]">
            {assignments.length}
          </Badge>
        </div>
        {(totalEstimated > 0 || hasAnyRealized) && (
          <div className="flex gap-6">
            {totalEstimated > 0 && (
              <div className="flex gap-2 items-baseline">
                <Text variant="small">Estimé</Text>
                <Text weight={700} className="font-mono">{fmtDA(totalEstimated)}</Text>
              </div>
            )}
            {hasAnyRealized && (
              <div className="flex gap-2 items-baseline">
                <Text variant="small">Réalisé</Text>
                <Text weight={700} className="font-mono text-[var(--accent-crimson)]">{fmtDA(totalRealized)}</Text>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3 pl-6 border-l border-[var(--border)]">
        {assignments.map(a => {
          const training = trainingMap.get(a.training_id);
          if (!training) return null;
          return <FormationRow key={a.id} assignment={a} training={training} />;
        })}
      </div>
    </Stack>
  );
};

// ─── Summary stats bar ────────────────────────────────────────────────────────

const StatBar: React.FC<{ assignments: TrainingAssignment[] }> = ({ assignments }) => {
  const totalEst = assignments.reduce((s, a) => s + (a.budget_override ?? 0), 0);
  const completedWithReal = assignments.filter(a => a.realized_budget != null);
  const totalReal = completedWithReal.reduce((s, a) => s + (a.realized_budget ?? 0), 0);
  const variance = totalReal - completedWithReal.reduce((s, a) => s + (a.budget_override ?? 0), 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[
        { label: "Formations terminées", value: String(assignments.length), color: "text-[var(--accent-crimson)]" },
        { label: "Budget estimé total", value: totalEst > 0 ? fmtDA(totalEst) : "—", color: "text-[var(--text-main)]" },
        { label: "Budget réalisé total", value: completedWithReal.length > 0 ? fmtDA(totalReal) : "—", color: "text-[var(--color-ok)]" },
        {
          label: "Écart global",
          value: completedWithReal.length > 0 ? `${variance > 0 ? "+" : ""}${fmtDA(variance)}` : "—",
          color: variance > 0 ? "text-[var(--accent-crimson)]" : variance < 0 ? "text-[var(--color-ok)]" : "text-[var(--text-muted)]",
        },
      ].map(({ label, value, color }) => (
        <Card key={label} variant="magic">
          <Card.Content>
            <Stack gap={8}>
              <Text variant="small">{label}</Text>
              <p className={`text-2xl font-bold tracking-tight font-mono ${color}`}>{value}</p>
            </Stack>
          </Card.Content>
        </Card>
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
    <Card variant="normal" className={`overflow-hidden transition-all duration-300 ${isExpanded ? 'border-[var(--accent-crimson)]' : ''}`}>
      <div 
        onClick={onToggle} 
        className={`flex items-center justify-between p-5 cursor-pointer select-none transition-colors duration-200 ${isExpanded ? 'bg-[var(--bg-elevated)]' : ''}`}
      >
        <div className="flex items-center gap-4">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300 ${isExpanded ? 'bg-[var(--accent-crimson)] text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}`}>
            <Calendar size={20} />
          </div>
          <Stack gap={4}>
            <Heading level={3}>{group.label}</Heading>
            {group.range && <Text variant="small">{group.range}</Text>}
          </Stack>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex gap-2 mr-4">
            <span className="px-3 py-1 rounded-lg text-[11px] font-bold font-mono bg-white border border-[var(--border)] text-[var(--text-main)]">
              {assignments.length} formations
            </span>
            {totalEst > 0 && (
              <span className="px-3 py-1 rounded-lg text-[11px] font-bold font-mono bg-white border border-[var(--border)] text-[var(--text-main)]">
                Est. {fmtDA(totalEst)}
              </span>
            )}
            {completedWithReal.length > 0 && (
              <span className="px-3 py-1 rounded-lg text-[11px] font-bold font-mono bg-[var(--color-ok-soft)] text-[var(--color-ok)]">
                Réal. {fmtDA(totalReal)}
              </span>
            )}
          </div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-300 border ${isExpanded ? 'bg-[var(--accent-crimson)] border-[var(--accent-crimson)] text-white rotate-180' : 'bg-white border-[var(--border)] text-[var(--text-muted)]'}`}>
            <ChevronDown size={18} />
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="p-6 border-t border-[var(--border)] bg-white animate-in slide-in-from-top-2 duration-300">
          {assignments.length === 0 ? (
            <Text variant="muted" className="text-center italic py-4">
              Aucune formation terminée pour cette période.
            </Text>
          ) : (
            <Stack gap={24}>
              {departments.filter(d => byDept.has(d.id!)).map((dept, i) => (
                <Stack key={dept.id} gap={24}>
                  {i > 0 && <hr className="border-t border-[var(--border)]" />}
                  <DepartmentBlock dept={dept} assignments={byDept.get(dept.id!)!} trainingMap={trainingMap} />
                </Stack>
              ))}
            </Stack>
          )}
        </div>
      )}
    </Card>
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
      if (a.start_month == null || a.end_date == null) return true;
      const endMonth = new Date(a.end_date).getMonth() + 1;
      return a.start_month <= toMonth && endMonth >= fromMonth;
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
      <Card variant="normal" className="p-10 text-center">
        <Text variant="muted" className="italic">Aucune formation terminée pour cette période.</Text>
      </Card>
    );
  }

  return (
    <Card variant="normal" className="overflow-hidden">
      <Stack gap={0}>
        {months.map((month, idx) => {
          const monthAssignments = byMonth.get(month)!;
          const byDept = new Map<number, TrainingAssignment[]>();
          for (const a of monthAssignments) {
            if (!byDept.has(a.department_id)) byDept.set(a.department_id, []);
            byDept.get(a.department_id)!.push(a);
          }
          return (
            <div key={month ?? "null"} className={`p-8 ${idx > 0 ? 'border-t border-[var(--border)]' : ''}`}>
              <div className="flex items-center gap-4 mb-6">
                <Heading level={3} className={month ? 'text-[var(--accent-crimson)]' : 'text-[var(--text-muted)]'}>
                  {month ? MOIS[month - 1] : "Non planifié"}
                </Heading>
                <Badge variant="default">
                  {monthAssignments.length} formations
                </Badge>
              </div>
              <Stack gap={24}>
                {departments.filter(d => byDept.has(d.id!)).map((dept, i) => (
                  <Stack key={dept.id} gap={24}>
                    {i > 0 && <hr className="border-t border-dashed border-[var(--border)]" />}
                    <DepartmentBlock dept={dept} assignments={byDept.get(dept.id!)!} trainingMap={trainingMap} />
                  </Stack>
                ))}
              </Stack>
            </div>
          );
        })}
      </Stack>
    </Card>
  );
};

// ─── Main page ────────────────────────────────────────────────────────────────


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
    { value: "specific", label: "Spécifique", color: "var(--accent-crimson)", bg: "var(--primary-soft)" },
    { value: "common", label: "Commune", color: "var(--color-warn)", bg: "var(--color-warn-soft)" },
  ];

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* Header Section (Static) */}
        <header className="flex-none">
          <Heading level={1}>
            Suivi et <span className="text-[var(--accent-crimson)]">Rapports</span>
          </Heading>
        </header>

        {/* Viewport-Locked Content Area */}
        <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
          <Stack gap={24}>
            {/* ── Section 1 : filters ────────────────────────────────────────── */}
            <Card variant="normal">
              <Card.Content>
                <div className="flex items-center gap-6 flex-wrap">
                  {/* Period tabs */}
                  <div className="flex bg-[var(--bg-elevated)] p-1 rounded-[14px] border border-[var(--border)] gap-1">
                    {PERIOD_TABS.map(tab => (
                      <button 
                        key={tab.value} 
                        onClick={() => switchPeriod(tab.value)}
                        className={`
                          px-4 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-widest transition-all duration-200
                          ${period === tab.value ? 'bg-[var(--accent-crimson)] text-white' : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)]'}
                        `}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Year Select */}
                  <div className="flex items-center gap-3">
                    <Calendar size={14} className="text-[var(--text-muted)]" />
                    <Select 
                      value={activeYearId ?? ""} 
                      onChange={(val) => setSelectedYearId(Number(val))}
                      className="min-w-[120px]"
                      options={years.map(y => ({ value: y.id, label: String(y.value) }))}
                    />
                  </div>

                  {/* Custom range */}
                  {period === "custom" && (
                    <div className="flex items-center gap-3 px-4 py-2 bg-[var(--bg-elevated)] rounded-xl border border-[var(--border)]">
                      <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">De</span>
                      <Select 
                        value={fromMonth} 
                        onChange={(val) => setFromMonth(Number(val))}
                        className="min-w-[130px]"
                        options={MOIS.map((m, i) => ({ value: i + 1, label: m }))}
                      />
                      <ChevronRight size={14} className="text-[var(--text-muted)]" />
                      <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">À</span>
                      <Select 
                        value={toMonth} 
                        onChange={(val) => setToMonth(Number(val))}
                        className="min-w-[130px]"
                        options={MOIS.map((m, i) => ({ value: i + 1, label: m }))
                          .filter(o => o.value >= fromMonth)}
                      />
                    </div>
                  )}
                </div>

                {/* Category tabs */}
                <div className="flex items-center gap-4 mt-6 pt-6 border-t border-[var(--border)]">
                  <Text variant="small">Type</Text>
                  <div className="flex gap-2">
                    {CATEGORY_TABS.map(tab => (
                      <button 
                        key={tab.value} 
                        onClick={() => setCategory(tab.value)}
                        className={`
                          px-4 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-widest transition-all duration-200 border
                          ${category === tab.value 
                            ? 'bg-[var(--bg-elevated)] border-[var(--accent-crimson)] text-[var(--accent-crimson)]' 
                            : 'border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--text-muted)]'}
                        `}
                      >
                        {tab.label}
                        {category === tab.value && (
                          <span className="ml-2 opacity-60">({baseAssignments.length})</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </Card.Content>
            </Card>

            {/* ── Summary stats ──────────────────────────────────────────────────── */}
            {!isLoading && <StatBar assignments={baseAssignments} />}

            {/* ── Section 2 : formations ─────────────────────────────────────────── */}
            {isLoading ? (
              <Card variant="normal" className="p-10 text-center">
                <Text variant="muted">Chargement des données…</Text>
              </Card>
            ) : period === "annee" || period === "custom" ? (
              <FlatView
                assignments={baseAssignments}
                departments={departments}
                trainingMap={trainingMap}
                fromMonth={period === "custom" ? fromMonth : undefined}
                toMonth={period === "custom" ? toMonth : undefined}
              />
            ) : (
              <Stack gap={12}>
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
              </Stack>
            )}
          </Stack>
        </div>
      </Stack>
    </PageWrapper>
  );
};

export default ReportsPage;
