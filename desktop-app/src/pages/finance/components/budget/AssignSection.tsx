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
import { Stack } from "../../../../components/layout/Stack";
import { Heading, Text } from "../../../../components/ui/Typography";
import { Button } from "../../../../components/ui/Button";
import { Input } from "../../../../components/ui/Input";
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
// ─── AssignSection ────────────────────────────────────────────────────────────

export const AssignSection: React.FC<{
  assignment: TrainingAssignment; dept?: Department;
  employees: Employee[]; histories: TrainingHistory[];
  certifiedEmpIds: Set<number>;
  gradeFilter: Grade | "all"; onGradeFilter: (g: Grade | "all") => void;
  qc: ReturnType<typeof useQueryClient>;
}> = ({ assignment: a, dept, employees, histories, certifiedEmpIds, gradeFilter, onGradeFilter, qc }) => {
  const { t } = useTranslation("finance");
  const { t: rT } = useTranslation("reports");
  const [status, setStatus]       = useState<AssignmentStatus>(a.status);
  const [updSt, setUpdSt]         = useState(false);
  const [showRealModal, setShowRealModal] = useState(false);
  const [completionDate, setCompletionDate] = useState(new Date().toISOString().slice(0, 10));
  const [realBudgets, setRealBudgets] = useState({ cout_stage: "", frais_mission: "", frais_hebt_rest: "", frais_formation: "" });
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

  const isLocked = a.status === "completed";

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
  const visibleGrades = gradeFilter === "all" ? GRADES : [gradeFilter];

  return (
    <>
    {showRealModal && (
      <div className="fixed inset-0 z-[3200] flex items-center justify-center p-4">
        <div onClick={() => setShowRealModal(false)} className="absolute inset-0 bg-black/30 backdrop-blur-md" />
        <Card theme="white" interactive={false} width={480} height={640} className="relative shadow-2xl animate-in zoom-in-95 duration-300">
          <div className="p-10 flex flex-col h-full">
            <div className="mb-8">
              <Text variant="small" weight={700} className="mb-2 uppercase tracking-widest opacity-60">{t("labels.realizedBudget")}</Text>
              <Heading level={2} className="leading-tight">{dept?.name ?? t("labels.subDepartment")}</Heading>
            </div>

            <Stack gap={16} className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {/* Completion date — only relevant when marking as completed */}
              <div>
                <Text variant="small" weight={700} className="mb-2 block opacity-80">{t("labels.completionDate")}</Text>
                <Input
                  type="date"
                  value={completionDate}
                  onChange={e => setCompletionDate(e.target.value)}
                  className="h-12 bg-white/50 border-[var(--border)] focus:border-[var(--accent-crimson)] text-base font-bold"
                />
              </div>

              {([
                { key: "cout_stage",    label: rT("labels.stageFees") },
                { key: "frais_mission", label: rT("labels.missionFees") },
                { key: "frais_hebt_rest", label: rT("labels.accommodationFees") },
                { key: "frais_formation", label: rT("labels.trainingFees") },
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
            </Stack>

            <div className="mt-8">
              {(() => {
                const total = [realBudgets.cout_stage, realBudgets.frais_mission, realBudgets.frais_hebt_rest, realBudgets.frais_formation]
                  .reduce((s, v) => s + (parseFloat(v) || 0), 0);
                return total > 0 ? (
                  <div className="flex justify-between items-center p-5 rounded-2xl bg-black/[0.03] border border-black/[0.05] mb-6 shadow-inner">
                    <Text variant="small" weight={700} className="uppercase tracking-widest opacity-60">{t("labels.totalCumulative")}</Text>
                    <Text weight={700} className="font-mono text-2xl text-[var(--accent-crimson)]">{fmt(total)} {t("labels.da")}</Text>
                  </div>
                ) : null;
              })()}

              <div className="flex gap-4">
                <Button variant="ghost" className="flex-1 h-14 uppercase font-black text-[10px] tracking-widest" onClick={() => { setShowRealModal(false); doSave(); }}>
                  {t("actions.skip")}
                </Button>
                <Button variant="primary" className="flex-[2] h-14 shadow-lg shadow-[var(--accent-crimson)]/20" onClick={confirmReal}>
                  {t("actions.confirmBudget")}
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
          <div className="w-1.5 h-6 rounded-full bg-[var(--accent-crimson)] opacity-40" />
          <Text variant="small" weight={700} className="tracking-[0.2em] uppercase text-[var(--text-muted)]">
            {t("labels.assignments")} · <span className="text-[var(--text-main)]">{dept?.name ?? `#${a.department_id}`}</span>
          </Text>
        </div>
        <div className="flex items-center gap-4">
          <div className="min-w-[160px]">
            <Select 
              value={status} 
              onChange={val => setStatus(val as AssignmentStatus)} 
              disabled={updSt}
              options={ALL_STATUSES.filter(s => s !== "reallocated").map(s => ({ value: s, label: t(`status.${s}` as any) }))}
              className={`h-10 text-[11px] font-black uppercase tracking-widest border-current transition-all ${isDirty ? "animate-pulse" : ""}`}
              style={{ color: STATUS_CFG[status].color }}
            />
          </div>
          {isDirty && !updSt && (
            <Button variant="primary" className="h-10 px-6 animate-in zoom-in-95" onClick={handleSaveClick} leftIcon={<Check size={16} />}>
              {t("actions.saveState")}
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
                {t(`grades.${g}` as any)} {cnt}/{cap}
              </Text>
            </div>
          );
        })}
      </div>

      {isLocked && (
        <div className="flex items-center gap-3 mb-6 px-5 py-3.5 rounded-2xl bg-[var(--color-ok-soft)] border border-[var(--color-ok)]/20 w-fit">
          <Lock size={13} className="text-[var(--color-ok)] shrink-0" />
          <Text variant="small" weight={700} className="uppercase tracking-widest text-[var(--color-ok)]">
            {t("messages.assignmentLocked")}
          </Text>
        </div>
      )}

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
            {g === "all" ? t("labels.allGrades") : t(`grades.${g as Grade}` as any)}
          </button>
        ))}
      </div>

      <Stack gap={32}>
        {visibleGrades.map(grade => {
          const cap = quota[grade]; if (!cap) return null;
          const gc = GRADE_CFG[grade];
          // Hide employees already registered in another dept's assignment for this training
          // (keep those already in THIS assignment so they can still be deregistered)
          const emps = employees.filter(e =>
            e.grade === grade && (!certifiedEmpIds.has(e.id!) || assignedIds.has(e.id!))
          );
          const cnt = histories.filter(h => emps.some(e => e.id === h.employee_id)).length;
          const full = cnt >= cap;
          return (
            <div key={grade}>
              <div className="flex items-center gap-6 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full shadow-[0_0_8px_currentcolor]" style={{ backgroundColor: gc.color, color: gc.color }} />
                  <Heading level={3}>{t(`grades.${grade}` as any)}</Heading>
                </div>
                <div className="flex-1 h-px bg-[rgba(0,0,0,0.08)]" />
                <Text weight={700} className="font-mono tracking-widest" style={{ color: full ? gc.color : "var(--text-muted)" }}>
                  {cnt}<span className="opacity-55"> / {cap}</span>
                </Text>
              </div>
              
              {emps.length === 0 ? (
                <Text variant="muted" className="italic py-4 text-center border-2 border-dashed border-[rgba(0,0,0,0.04)] rounded-2xl">{t("messages.noEmployeesForGrade")}</Text>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {emps.map(emp => {
                    const isA = assignedIds.has(emp.id!), isDis = !isA && (full || isLocked);
                    return (
                      <button
                        key={emp.id}
                        onClick={() => !isDis && !isLocked && toggleEmp(emp)}
                        disabled={isDis || isLocked}
                        title={emp.speciality ?? undefined}
                        className={`
                          flex items-center gap-4 px-6 py-3.5 rounded-[20px] border-2 transition-all duration-300 group
                          ${isA
                            ? "bg-white shadow-xl scale-[1.01] border-current"
                            : "bg-white/40 border-[var(--border)] hover:border-[rgba(0,0,0,0.15)] text-[var(--text-main)]"}
                          ${isDis || isLocked ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
                          ${isLocked && isA ? "grayscale-[0.4]" : ""}
                        `}
                        style={isA ? { color: gc.color, borderColor: gc.color } : {}}
                      >
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center border-2 transition-all ${isA ? "bg-current border-current" : "border-[rgba(0,0,0,0.1)] group-hover:border-[rgba(0,0,0,0.2)]"}`}>
                          {isA && (isLocked ? <Lock size={10} color="#fff" /> : <Check size={12} color="#fff" />)}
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

