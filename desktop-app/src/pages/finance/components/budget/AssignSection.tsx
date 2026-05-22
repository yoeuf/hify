import React, { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  GraduationCap, Search, Loader2, X, Globe,
  Building2, Check, Trash2, MapPin, Plus,
  ChevronDown, LayoutGrid, List, ChevronRight, Lock,
} from "lucide-react";
import { api } from "../../../../lib/api";
import { T, serif, sans, mono } from "../../../../lib/tokens";
import type {
  Training, TrainingAssignment, TrainingHistory,
  Employee, Department, Year, AssignmentStatus, Grade,
} from "@hify/shared";

import { PageWrapper } from "../../../../components/layout/PageWrapper";
import { Heading, Text } from "../../../../components/ui/Typography";
import { Button } from "../../../../components/ui/Button";
import { Input } from "../../../../components/ui/Input";
import { DateInput } from "../../../../components/ui/DateInput";
import { Badge } from "../../../../components/ui/Badge";
import { Select } from "../../../../components/ui/Select";

import { Card } from "../../../../components/ui/card";
import { Row } from "../../../../components/ui/row";

import DeleteConfirmDialog from "../../../../components/ui/DeleteConfirmDialog";
import PlusRotateButton from "../../../../components/ui/PlusRotateButton";
import TrashShakeButton from "../../../../components/ui/TrashShakeButton";

import { fmt, STATUS_CFG, parseQuota, qTotal, ALL_STATUSES, GRADE_CFG, GRADES } from "./budgetUtils";
import type { Instance } from "./budgetUtils";
import { useTranslation } from "l_i18n";
import { Money } from "../../../../components/ui/Money";
// ─── AssignSection ────────────────────────────────────────────────────────────

export const AssignSection: React.FC<{
  assignment: TrainingAssignment; dept?: Department;
  employees: Employee[]; histories: TrainingHistory[];
  certifiedEmpIds: Set<number>;
  qc: ReturnType<typeof useQueryClient>;
}> = ({ assignment: a, dept, employees, histories, certifiedEmpIds, qc }) => {
  const { t } = useTranslation("finance");
  const { t: rT } = useTranslation("reports");
  const [status, setStatus]       = useState<AssignmentStatus>(a.status);
  const [updSt, setUpdSt]         = useState(false);
  const [showRealModal, setShowRealModal] = useState(false);
  const [completionDate, setCompletionDate] = useState(new Date().toISOString().slice(0, 10));
  const [realBudgets, setRealBudgets] = useState({ cout_stage: "", frais_mission: "", frais_hebt_rest: "" });
  const quota = parseQuota(a.notes);
  const assignedIds = useMemo(() => new Set(histories.map(h => h.employee_id)), [histories]);
  const isDirty = status !== a.status;

  const parseBudget = (s: string): number | null => {
    const v = parseFloat(s.trim().replace(/\s/g, "").replace(",", "."));
    return isNaN(v) || v < 0 ? null : v;
  };

  // Null fields from the API must stay as null in JSON (not undefined, which JSON.stringify drops).
  // Dropping optional fields causes the backend to return 422 because serde requires them.
  const doSave = async (realized?: {
    realized_cout_stage: number | null;
    realized_frais_mission: number | null;
    realized_frais_hebt_rest: number | null;
    realized_frais_formation: number | null;
  }) => {
    setUpdSt(true);
    try {
      const payload: any = {
        ...a,  // null fields stay null → included in JSON → backend happy
        status,
        end_date: status === "completed" ? completionDate : a.end_date,
        ...(realized !== undefined && {
          realized_cout_stage:    realized.realized_cout_stage,
          realized_frais_mission: realized.realized_frais_mission,
          realized_frais_hebt_rest: realized.realized_frais_hebt_rest,
          realized_frais_formation: realized.realized_frais_formation,
          realized_budget: (() => {
            const allZero = [realized.realized_cout_stage, realized.realized_frais_mission,
              realized.realized_frais_hebt_rest, realized.realized_frais_formation].every(v => v === 0);
            if (allZero) return 0;
            const total = (realized.realized_cout_stage ?? 0)
              + (realized.realized_frais_mission ?? 0)
              + (realized.realized_frais_hebt_rest ?? 0)
              + (realized.realized_frais_formation ?? 0);
            return total > 0 ? total : null;
          })(),
        }),
      };
      await api.trainingAssignments.update(a.id!, payload);
      await qc.invalidateQueries({ queryKey: ["trainingAssignments"] });
    } finally { setUpdSt(false); }
  };

  const handleSaveClick = () => {
    if (status === "completed") {
      setRealBudgets({
        cout_stage:      a.realized_cout_stage    != null ? String(Math.round(a.realized_cout_stage))    : "",
        frais_mission:   a.realized_frais_mission != null ? String(Math.round(a.realized_frais_mission)) : "",
        frais_hebt_rest: a.realized_frais_hebt_rest != null ? String(Math.round(a.realized_frais_hebt_rest)) : "",
      });
      setShowRealModal(true);
    } else if (status === "cancelled") {
      doSave({
        realized_cout_stage:      0,
        realized_frais_mission:   0,
        realized_frais_hebt_rest: 0,
        realized_frais_formation: 0,
      });
    } else {
      doSave();
    }
  };

  const confirmReal = async () => {
    setShowRealModal(false);
    await doSave({
      realized_cout_stage:      parseBudget(realBudgets.cout_stage),
      realized_frais_mission:   parseBudget(realBudgets.frais_mission),
      realized_frais_hebt_rest: parseBudget(realBudgets.frais_hebt_rest),
      realized_frais_formation: null,
    });
  };

  const isLocked = a.status === "completed" || a.status === "cancelled";

  const toggleEmp = async (emp: Employee) => {
    if (isLocked) return;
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

  return (
    <>
    {/* ── Budget confirmation modal ────────────────────────────────────────── */}
    {showRealModal && (
      <div className="fixed inset-0 z-[3200] flex items-center justify-center p-4">
        <div onClick={() => setShowRealModal(false)} className="absolute inset-0 bg-black/30 backdrop-blur-md" />
        <Card theme="white" interactive={false} width={480} height={760} className="relative shadow-2xl animate-in zoom-in-95 duration-300">
          <div className="p-10 flex flex-col h-full">
            <div className="mb-8">
              <Text variant="small" weight={700} className="mb-2 uppercase tracking-widest opacity-60">{t("labels.realizedBudget")}</Text>
              <Heading level={2} className="leading-tight">{dept?.name ?? t("labels.subDepartment")}</Heading>
              {a.budget_override != null && a.budget_override > 0 && (
                <div className="flex items-center justify-between mt-3 px-4 py-2.5 rounded-xl bg-black/[0.03] border border-black/[0.05]">
                  <Text variant="small" weight={700} className="uppercase tracking-widest opacity-50">{t("labels.notifiedBudget")}</Text>
                  <Text weight={700} className="font-mono">
                    <Money>{fmt(a.budget_override)} {t("labels.da")}</Money>
                  </Text>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
              <div>
                <Text variant="small" weight={700} className="mb-2 block opacity-80">{t("labels.completionDate")}</Text>
                <DateInput
                  value={completionDate}
                  onChange={setCompletionDate}
                />
              </div>

              {([
                { key: "cout_stage",      label: rT("labels.stageFees") },
                { key: "frais_mission",   label: rT("labels.missionFees") },
                { key: "frais_hebt_rest", label: rT("labels.accommodationFees") },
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
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-bold uppercase tracking-wider opacity-55">{t("labels.da")}</span>
                  </div>
                </div>
              ))}
            </div>

            {(() => {
              const total = (parseFloat(realBudgets.cout_stage) || 0)
                + (parseFloat(realBudgets.frais_mission) || 0)
                + (parseFloat(realBudgets.frais_hebt_rest) || 0);
              const notified = a.budget_override;
              const hasNotified = notified != null && notified > 0;
              const delta = hasNotified ? total - notified! : 0;
              const under = delta <= 0;
              return (
                <div className="mt-4 flex flex-col gap-2">
                  <div className="flex justify-between items-center px-5 py-4 rounded-2xl bg-black/[0.03] border border-black/[0.05]">
                    <Text variant="small" weight={700} className="uppercase tracking-widest opacity-60">{t("labels.totalCumulative")}</Text>
                    <Text weight={700} className={`font-mono text-2xl ${total > 0 ? "text-[var(--accent-crimson)]" : "opacity-30"}`}>
                      {total > 0 ? <Money>{fmt(total)} {t("labels.da")}</Money> : <>— {t("labels.da")}</>}
                    </Text>
                  </div>
                  {hasNotified && total > 0 && (
                    <div
                      className="flex justify-between items-center px-5 py-3.5 rounded-2xl border"
                      style={under
                        ? { background: "var(--color-ok-soft)", borderColor: "color-mix(in oklch, var(--color-ok) 25%, transparent)" }
                        : { background: "rgba(228,36,28,0.05)", borderColor: "rgba(228,36,28,0.2)" }
                      }
                    >
                      <Text variant="small" weight={700} className="uppercase tracking-widest" style={{ color: under ? "var(--color-ok)" : "var(--accent-crimson)" }}>
                        {under ? t("labels.underBudget") : t("labels.overBudget")}
                      </Text>
                      <Text weight={700} className="font-mono text-lg" style={{ color: under ? "var(--color-ok)" : "var(--accent-crimson)" }}>
                        <Money>{under ? "−" : "+"}{fmt(Math.abs(delta))} {t("labels.da")}</Money>
                      </Text>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="mt-4">
              <Button variant="primary" className="w-full h-14 shadow-lg shadow-[var(--accent-crimson)]/20" onClick={confirmReal}>
                {t("actions.confirmBudget")}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    )}

    {/* ── Main content (lives inside the right scrollable pane) ────────────── */}
    <div className="flex flex-col h-full">

      {/* Sticky header */}
      <div className="sticky top-0 z-10 bg-[var(--bg-main)] border-b border-black/[0.07] px-8 py-5 flex-shrink-0">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <span className="text-[8px] font-black uppercase tracking-[0.22em] opacity-40">{t("labels.assignments")}</span>
            <div className="text-lg font-bold leading-tight mt-0.5">{dept?.name ?? `#${a.department_id}`}</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="min-w-[155px]">
              <Select
                value={status}
                onChange={val => setStatus(val as AssignmentStatus)}
                disabled={updSt}
                options={ALL_STATUSES.filter(s => s !== "reallocated").map(s => ({ value: s, label: t(`status.${s}` as any) }))}
                className={`h-9 text-[10px] font-black uppercase tracking-widest border-current ${isDirty ? "animate-pulse" : ""}`}
                style={{ color: STATUS_CFG[status].color }}
              />
            </div>
            {isDirty && !updSt && (() => {
              const blocked = (status === "completed" || status === "ongoing") && histories.length === 0;
              return (
                <div className="flex flex-col items-end gap-1">
                  <Button
                    variant="primary"
                    className="h-9 px-5 text-xs animate-in zoom-in-95"
                    onClick={handleSaveClick}
                    leftIcon={<Check size={14} />}
                    disabled={blocked}
                  >
                    {t("actions.saveState")}
                  </Button>
                  {blocked && (
                    <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--color-warn)] opacity-80">
                      No participants assigned
                    </span>
                  )}
                </div>
              );
            })()}
            {updSt && <Loader2 size={15} className="animate-spin text-[var(--accent-crimson)]" />}
          </div>
        </div>

        {/* Quota chips */}
        <div className="flex gap-2 flex-wrap mt-4">
          {GRADES.map(g => {
            const cap = quota[g]; if (!cap) return null;
            const gc = GRADE_CFG[g];
            const cnt = histories.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
            const full = cnt >= cap;
            return (
              <div
                key={g}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${full ? "shadow-sm" : "opacity-55"}`}
                style={{ backgroundColor: full ? gc.bg : "rgba(0,0,0,0.02)", borderColor: full ? gc.color + "33" : "rgba(0,0,0,0.06)" }}
              >
                {full ? <Check size={10} style={{ color: gc.color }} /> : <div className="w-1 h-1 rounded-full bg-black/20" />}
                <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: full ? gc.color : undefined }}>
                  {t(`grades.${g}` as any)} {cnt}/{cap}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scrollable body */}
      <div className="px-8 py-7 flex flex-col gap-7">

        {isLocked && (
          <div
            className="flex items-center gap-3 px-4 py-3 rounded-xl border w-fit"
            style={a.status === "cancelled"
              ? { background: "#f1f5f9", borderColor: "#64748b33" }
              : { background: "var(--color-ok-soft)", borderColor: "color-mix(in oklch, var(--color-ok) 20%, transparent)" }}
          >
            <Lock size={12} style={{ color: a.status === "cancelled" ? "#64748b" : "var(--color-ok)" }} className="shrink-0" />
            <span
              className="text-[9px] font-black uppercase tracking-widest"
              style={{ color: a.status === "cancelled" ? "#64748b" : "var(--color-ok)" }}
            >
              {a.status === "cancelled" ? t("messages.assignmentCancelled") : t("messages.assignmentLocked")}
            </span>
          </div>
        )}

        {/* Employee grade cards — side by side */}
        <div className="flex gap-4 items-start">
          {GRADES.map(grade => {
            const cap = quota[grade]; if (!cap) return null;
            const gc = GRADE_CFG[grade];
            const emps = employees.filter(e =>
              e.grade === grade && (!certifiedEmpIds.has(e.id!) || assignedIds.has(e.id!))
            );
            const cnt = histories.filter(h => emps.some(e => e.id === h.employee_id)).length;
            const full = cnt >= cap;
            const pct = cap > 0 ? Math.round((cnt / cap) * 100) : 0;
            return (
              <div
                key={grade}
                className="flex-1 min-w-0 rounded-2xl border overflow-hidden transition-all"
                style={{
                  borderColor: full ? gc.color + "50" : "rgba(0,0,0,0.07)",
                  background: full ? gc.bg : "rgba(0,0,0,0.02)",
                }}
              >
                {/* Card header */}
                <div className="px-5 py-4 border-b" style={{ borderColor: full ? gc.color + "25" : "rgba(0,0,0,0.06)" }}>
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: gc.color, boxShadow: `0 0 6px ${gc.color}` }} />
                      <span className="text-[10px] font-black uppercase tracking-[0.15em]" style={{ color: gc.color }}>
                        {t(`grades.${grade}` as any)}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold" style={{ color: full ? gc.color : "var(--text-muted)" }}>
                      {cnt}<span className="opacity-40">/{cap}</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/[0.07] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: gc.color, boxShadow: pct > 0 ? `0 0 8px ${gc.color}80` : "none" }}
                    />
                  </div>
                </div>

                {/* Employee rows */}
                <div className="p-3 flex flex-col gap-1">
                  {emps.length === 0 ? (
                    <p className="text-[10px] italic opacity-30 py-3 text-center">
                      {t("messages.noEmployeesForGrade")}
                    </p>
                  ) : emps.map(emp => {
                    const isA = assignedIds.has(emp.id!);
                    const isDis = !isA && (full || isLocked);
                    return (
                      <button
                        key={emp.id}
                        onClick={() => !isDis && !isLocked && toggleEmp(emp)}
                        disabled={isDis || isLocked}
                        title={emp.speciality ?? undefined}
                        className={`
                          w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all duration-150 text-left group
                          ${isA ? "bg-white shadow-sm border-current" : "border-transparent hover:bg-black/[0.03] hover:border-black/[0.06]"}
                          ${isDis || isLocked ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}
                          ${isLocked && isA ? "grayscale-[0.3]" : ""}
                        `}
                        style={isA ? { color: gc.color } : { color: "var(--text-main)" }}
                      >
                        <div className={`w-4 h-4 rounded-md flex-shrink-0 flex items-center justify-center border-2 transition-all
                          ${isA ? "bg-current border-current" : "border-black/[0.15] group-hover:border-black/30"}`}>
                          {isA && (isLocked ? <Lock size={8} color="#fff" /> : <Check size={9} color="#fff" />)}
                        </div>
                        <span className={`text-[12px] ${isA ? "font-bold" : "font-medium"} truncate leading-tight`}>
                          {emp.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
    </>
  );
};

