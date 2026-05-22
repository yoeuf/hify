import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen, CheckCircle2, XCircle, AlertCircle,
  BarChart3, Building2, Banknote,
} from "lucide-react";
import { api } from "../../../lib/api";
import { T, serif, sans, mono } from "../../../lib/tokens";
import { Section } from "./TrainingSection";
import { useTranslation } from "l_i18n";
import { Money } from "../../../components/ui/Money";

const STALE = 5 * 60 * 1000;

const fmt = (n: number) =>
  n.toLocaleString("fr-DZ", { maximumFractionDigits: 0 }) + " DA";

// ─── Training Recap ───────────────────────────────────────────────────────────

export function TrainingRecapSection({ yearId }: { yearId: number }) {
  const { t } = useTranslation();

  const { data: allAssignments = [] } = useQuery({ queryKey: ["training-assignments"], queryFn: api.trainingAssignments.list, staleTime: STALE });
  const { data: allHistories = [] }   = useQuery({ queryKey: ["trainingHistories"],    queryFn: api.trainingHistories.list,    staleTime: STALE });
  const { data: trainings = [] }      = useQuery({ queryKey: ["trainings"],             queryFn: api.trainings.list,             staleTime: STALE });

  const assignments = allAssignments.filter(a => a.year_id === yearId);
  const assignmentIds = useMemo(() => new Set(assignments.map(a => a.id!)), [assignments]);
  const histories = allHistories.filter(h => assignmentIds.has(h.assignment_id));

  const total       = assignments.length;
  const completed   = assignments.filter(a => a.status === "completed").length;
  const reallocated = assignments.filter(a => a.status === "reallocated").length;
  const pct         = total > 0 ? Math.round((completed / total) * 100) : 0;
  const uniqueTrainings = new Set(assignments.map(a => a.training_id)).size;

  const outcomeCompleted = histories.filter(h => h.outcome === "completed").length;
  const outcomeAbsent    = histories.filter(h => h.outcome === "absent").length;
  const outcomePartial   = histories.filter(h => h.outcome === "partial").length;
  const totalOutcomes    = histories.length;

  const topTrainings = useMemo(() => {
    const trainingMap = new Map(trainings.map(tr => [tr.id!, tr]));
    const counts = new Map<number, number>();
    for (const h of histories) {
      const a = assignments.find(a => a.id === h.assignment_id);
      if (!a) continue;
      counts.set(a.training_id, (counts.get(a.training_id) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tid, count]) => ({ training: trainingMap.get(tid), count }))
      .filter(x => x.training);
  }, [histories, assignments, trainings]);

  return (
    <Section icon={<BookOpen size={18} />} title={t("dashboard.trainingTitle")} subtitle={t("dashboard.trainingSubtitle")}>
      <div style={{ display: "flex", gap: 28 }}>

        {/* Left: stats + circle */}
        <div style={{ flex: "0 0 290px", display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <CompactStat label={t("dashboard.trainingAssigned")} value={total} />
            <CompactStat label={t("dashboard.trainingCompleted")} value={completed} accent />
            <CompactStat label={t("dashboard.trainingUnique")} value={uniqueTrainings} />
          </div>

          <div style={{ display: "flex", justifyContent: "center" }}>
            <CircleProgress pct={pct} label={t("dashboard.trainingRate")} />
          </div>

          {reallocated > 0 && (
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "8px 12px", borderRadius: 10,
              background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)",
              fontFamily: sans, fontSize: 12, color: "#b45309",
            }}>
              <AlertCircle size={13} />
              {t("dashboard.reallocationThisYear", { count: String(reallocated) })}
            </div>
          )}
        </div>

        {/* Divider */}
        <div style={{ width: 1, background: T.border, flexShrink: 0 }} />

        {/* Right: outcome breakdown + top trainings */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>

          {/* Outcomes */}
          <div>
            <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted, marginBottom: 12 }}>
              {t("dashboard.participantResults", { count: String(totalOutcomes) })}
            </div>
            {totalOutcomes === 0 ? (
              <div style={{ padding: "20px 0", color: T.muted, fontFamily: sans, fontSize: 13 }}>
                {t("dashboard.noResultsThisYear")}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <OutcomeBar label={t("dashboard.outcomeCompleted")} value={outcomeCompleted} total={totalOutcomes} color="#22c55e" icon={<CheckCircle2 size={13} />} />
                <OutcomeBar label={t("dashboard.outcomeAbsent")}   value={outcomeAbsent}    total={totalOutcomes} color="#ef4444" icon={<XCircle size={13} />} />
                <OutcomeBar label={t("dashboard.outcomePartial")}  value={outcomePartial}   total={totalOutcomes} color="#f59e0b" icon={<AlertCircle size={13} />} />
              </div>
            )}
          </div>

          {/* Top trainings by participation */}
          {topTrainings.length > 0 && (
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted, marginBottom: 10 }}>
                {t("dashboard.topTrainings")}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {topTrainings.map(({ training, count }, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 9,
                    padding: "5px 8px", borderRadius: 7,
                    background: i === 0 ? `${T.primary}06` : "rgba(0,0,0,0.018)",
                  }}>
                    <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: i === 0 ? T.primary : T.muted, width: 16, flexShrink: 0 }}>
                      {i + 1}
                    </span>
                    <span style={{ fontFamily: sans, fontSize: 12, fontWeight: 600, color: T.ink, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {training!.title}
                    </span>
                    <span style={{ fontFamily: mono, fontSize: 11, color: T.muted, flexShrink: 0 }}>
                      {count} {count > 1 ? t("dashboard.participantPlural") : t("dashboard.participantSingular")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}

// ─── Department Performance ───────────────────────────────────────────────────

export function DeptPerformanceSection({ yearId }: { yearId: number }) {
  const { t } = useTranslation();
  const { data: allAssignments = [] } = useQuery({ queryKey: ["training-assignments"], queryFn: api.trainingAssignments.list, staleTime: STALE });
  const { data: departments = [] }    = useQuery({ queryKey: ["departments"],            queryFn: api.departments.list,            staleTime: STALE });

  const assignments = allAssignments.filter(a => a.year_id === yearId);

  const deptStats = useMemo(() => {
    const deptMap = new Map(departments.map(d => [d.id!, d]));
    const stats = new Map<number, { total: number; completed: number; budget: number }>();

    for (const a of assignments) {
      const cur = stats.get(a.department_id) ?? { total: 0, completed: 0, budget: 0 };
      stats.set(a.department_id, {
        total: cur.total + 1,
        completed: cur.completed + (a.status === "completed" ? 1 : 0),
        budget: cur.budget + (a.budget_override ?? 0),
      });
    }

    return [...stats.entries()]
      .map(([deptId, s]) => ({
        dept: deptMap.get(deptId),
        ...s,
        rate: s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0,
      }))
      .filter(x => x.dept)
      .sort((a, b) => b.rate - a.rate || b.total - a.total);
  }, [assignments, departments]);

  if (deptStats.length === 0) return null;

  const maxBudget = Math.max(...deptStats.map(d => d.budget), 1);

  return (
    <Section icon={<Building2 size={18} />} title={t("dashboard.deptPerformanceTitle")} subtitle={t("dashboard.deptPerformanceSubtitle")}>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {deptStats.map((s, i) => {
          const rateColor = s.rate >= 80 ? "#22c55e" : s.rate >= 50 ? "#f59e0b" : "#ef4444";
          return (
            <div key={s.dept!.id} style={{
              display: "grid", alignItems: "center",
              gridTemplateColumns: "20px 1fr 80px 100px 56px",
              gap: 12, padding: "10px 14px", borderRadius: 12,
              background: i === 0 ? `${T.primary}05` : "rgba(0,0,0,0.015)",
              border: `1px solid ${i === 0 ? `${T.primary}15` : T.border}`,
            }}>
              <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: i < 3 ? T.primary : T.muted, textAlign: "center" }}>
                {i + 1}
              </span>
              <span style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {s.dept!.name}
              </span>
              <span style={{ fontFamily: mono, fontSize: 11, color: T.muted, textAlign: "right" }}>
                {s.completed}/{s.total}
              </span>
              {/* Budget bar */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ flex: 1, height: 4, borderRadius: 2, background: T.border, overflow: "hidden" }}>
                  <div style={{ width: `${(s.budget / maxBudget) * 100}%`, height: "100%", background: `${T.primary}60`, borderRadius: 2 }} />
                </div>
              </div>
              <span style={{
                fontFamily: mono, fontSize: 12, fontWeight: 800,
                color: rateColor, textAlign: "right",
              }}>
                {s.rate}%
              </span>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

// ─── Budget Recap ─────────────────────────────────────────────────────────────

export function BudgetRecapSection({ yearId }: { yearId: number }) {
  const { t } = useTranslation();
  const { data: allAssignments = [] } = useQuery({ queryKey: ["training-assignments"], queryFn: api.trainingAssignments.list, staleTime: STALE });

  const assignments = allAssignments.filter(a => a.year_id === yearId);

  const totalPlanned  = assignments.reduce((s, a) => s + (a.budget_override ?? 0), 0);
  const totalRealized = assignments.reduce((s, a) => s + (a.realized_budget ?? 0), 0);
  const hasRealized   = assignments.some(a => (a.realized_budget ?? 0) > 0);
  const utilizationPct = totalPlanned > 0 ? Math.min(100, Math.round((totalRealized / totalPlanned) * 100)) : 0;

  const byCategory = useMemo(() => {
    return {
      common:   assignments.filter(a => a.is_reallocated === false).reduce((s, a) => s + (a.budget_override ?? 0), 0),
      reallocated: assignments.filter(a => a.is_reallocated === true).reduce((s, a) => s + (a.budget_override ?? 0), 0),
    };
  }, [assignments]);

  if (totalPlanned === 0) return null;

  return (
    <Section icon={<Banknote size={18} />} title={t("dashboard.budgetRecapTitle")} subtitle={t("dashboard.budgetRecapSubtitle")}>
      <div style={{ display: "flex", gap: 28 }}>

        {/* Left: totals */}
        <div style={{ flex: "0 0 260px", display: "flex", flexDirection: "column", gap: 16 }}>
          <BudgetStat label={t("dashboard.budgetPlanned")} value={fmt(totalPlanned)} accent={false} />
          {hasRealized && (
            <>
              <BudgetStat label={t("dashboard.budgetRealized")} value={fmt(totalRealized)} accent />
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted }}>
                    {t("dashboard.utilizationRate")}
                  </span>
                  <span style={{ fontFamily: mono, fontSize: 12, fontWeight: 800, color: utilizationPct >= 80 ? "#22c55e" : T.primary }}>
                    {utilizationPct}%
                  </span>
                </div>
                <div style={{ height: 6, background: T.border, borderRadius: 3, overflow: "hidden" }}>
                  <div style={{
                    width: `${utilizationPct}%`, height: "100%", borderRadius: 3,
                    background: utilizationPct >= 80 ? "#22c55e" : T.primary,
                    transition: "width 900ms cubic-bezier(0.23,1,0.32,1)",
                  }} />
                </div>
              </div>
            </>
          )}
          {!hasRealized && (
            <div style={{ fontFamily: sans, fontSize: 12, color: T.muted, fontStyle: "italic" }}>
              {t("dashboard.noRealizedBudget")}
            </div>
          )}
        </div>

        {/* Divider */}
        <div style={{ width: 1, background: T.border, flexShrink: 0 }} />

        {/* Right: breakdown */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted, marginBottom: 4 }}>
            {t("dashboard.breakdown")}
          </div>
          <BudgetBreakRow label={t("dashboard.directTrainings")} value={fmt(byCategory.common)} pct={totalPlanned > 0 ? Math.round((byCategory.common / totalPlanned) * 100) : 0} color={T.primary} />
          {byCategory.reallocated > 0 && (
            <BudgetBreakRow label={t("dashboard.reallocationsReceived")} value={fmt(byCategory.reallocated)} pct={totalPlanned > 0 ? Math.round((byCategory.reallocated / totalPlanned) * 100) : 0} color="#f59e0b" />
          )}
        </div>
      </div>
    </Section>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function OutcomeBar({ label, value, total, color, icon }: { label: string; value: number; total: number; color: string; icon: React.ReactNode }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ color, flexShrink: 0 }}>{icon}</div>
      <span style={{ fontFamily: sans, fontSize: 12, color: T.ink2, width: 72, flexShrink: 0 }}>{label}</span>
      <div style={{ flex: 1, height: 5, borderRadius: 3, background: T.border, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 3, transition: "width 900ms cubic-bezier(0.23,1,0.32,1)" }} />
      </div>
      <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color, width: 32, textAlign: "right", flexShrink: 0 }}>{value}</span>
      <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, width: 36, textAlign: "right", flexShrink: 0 }}>{pct}%</span>
    </div>
  );
}

function BudgetStat({ label, value, accent }: { label: string; value: string; accent: boolean }) {
  return (
    <div style={{
      padding: "12px 16px", borderRadius: 12,
      background: accent ? `${T.primary}08` : "rgba(0,0,0,0.03)",
      border: `1px solid ${accent ? `${T.primary}20` : T.border}`,
    }}>
      <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: accent ? T.primary : T.muted, marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, color: accent ? T.primary : T.ink, lineHeight: 1 }}>
        <Money>{value}</Money>
      </div>
    </div>
  );
}

function BudgetBreakRow({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontFamily: sans, fontSize: 12, color: T.ink2 }}>{label}</span>
        <span style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color }}><Money>{value}</Money></span>
      </div>
      <div style={{ height: 4, background: T.border, borderRadius: 2, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 2 }} />
      </div>
    </div>
  );
}

// ─── Shared sub-components (same as TrainingSection) ─────────────────────────

function CircleProgress({ pct, label }: { pct: number; label: string }) {
  const { t } = useTranslation();
  const r = 46, size = 120, cx = size / 2, circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  const color  = pct >= 80 ? "var(--color-ok)" : pct >= 40 ? "var(--color-warn)" : T.primary;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={cx} cy={cx} r={r} fill="none" stroke="var(--border)" strokeWidth={9} />
          <circle cx={cx} cy={cx} r={r} fill="none" stroke={color} strokeWidth={9}
            strokeDasharray={circ} strokeDashoffset={pct === 0 ? circ : offset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.23,1,0.32,1)" }}
          />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontFamily: mono, fontSize: 22, fontWeight: 800, color, lineHeight: 1 }}>{pct}%</span>
          <span style={{ fontFamily: sans, fontSize: 9, fontWeight: 700, color: T.muted, textTransform: "uppercase", letterSpacing: "0.12em", marginTop: 4 }}>{t("dashboard.circleDone")}</span>
        </div>
      </div>
      <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 600, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>{label}</span>
    </div>
  );
}

function CompactStat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div style={{
      padding: "10px 12px", borderRadius: 12,
      background: accent ? `${T.primary}08` : "rgba(0,0,0,0.03)",
      border: `1px solid ${accent ? `${T.primary}20` : T.border}`,
    }}>
      <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: accent ? T.primary : T.muted, marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontFamily: serif, fontSize: 30, fontWeight: 400, color: accent ? T.primary : T.ink, lineHeight: 1 }}>
        {value}
      </div>
    </div>
  );
}
