import React, { useState, useEffect, useMemo } from "react";
import { GraduationCap, X, ChevronRight, ChevronLeft, TrendingDown, TrendingUp, Minus, Plus, Check } from "lucide-react";
import type { Training, Department, Year, Employee, BudgetProfile } from "@hify/shared";

import { Stack } from "../../../../components/layout/Stack";
import { Heading, Text } from "../../../../components/ui/Typography";
import { Button } from "../../../../components/ui/Button";
import { Input } from "../../../../components/ui/Input";
import { Select } from "../../../../components/ui/Select";
import { SearchableSelect } from "../../../../components/ui/SearchableSelect";
import { Card } from "../../../../components/ui/card";
import { FormGroup } from "../../../../components/layout/FormGroup";
import { DeptMultiSelect } from "./DeptMultiSelect";

import {
  trainingFormValid, assignmentFormValid, emptyDeptData, GRADE_CFG, GRADES, isQuotaValid,
  computeTheoreticalCost, fmt,
} from "./budgetUtils";
import type { TrainingForm, AssignmentForm, DeptData } from "./budgetUtils";
import { useTranslation } from "l_i18n";
import { Money } from "../../../../components/ui/Money";

// ─── Local helpers ────────────────────────────────────────────────────────────

const SectionDivider: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex items-center gap-4 pt-2">
    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] opacity-50 whitespace-nowrap">{label}</span>
    <div className="flex-1 h-px bg-black/[0.06]" />
  </div>
);

// ─── CreateModal ──────────────────────────────────────────────────────────────

export interface CreateModalProps {
  card: "TrainingAssignment" | "Training";
  onCardChange: (c: "TrainingAssignment" | "Training") => void;
  trainingForm: TrainingForm;
  setTrainingForm: React.Dispatch<React.SetStateAction<TrainingForm>>;
  assignmentForm: AssignmentForm;
  setAssignmentForm: React.Dispatch<React.SetStateAction<AssignmentForm>>;
  trainings: Training[];
  departments: Department[];
  years: Year[];
  employees: Employee[];
  budgetProfiles: BudgetProfile[];
  defaultBudgetProfileId?: number | null;
  savingT: boolean;
  savingA: boolean;
  onSaveTraining: () => void;
  onSaveAssignment: () => void;
  onAddYear: (value: number) => Promise<Year>;
  onClose: () => void;
}

export const CreateModal: React.FC<CreateModalProps> = (p) => {
  const { t } = useTranslation("finance");
  const [step, setStep] = useState(-1);
  const [addingYear, setAddingYear] = useState(false);
  const [newYearValue, setNewYearValue] = useState("");
  const [savingYear, setSavingYear] = useState(false);

  const selectedTraining = p.trainings.find(tr => String(tr.id) === p.assignmentForm.training_id);
  const selectedDepts = p.assignmentForm.department_ids;
  const durationDays = parseInt(p.assignmentForm.duration_days || "0", 10) || 0;

  // Budget profiles (mission/transport per-diem rates) only apply to external
  // trainings — internal trainings carry no travel costs, so no theoretical cost.
  const isExternalTraining = !!selectedTraining && !selectedTraining.is_internal;

  const currentDeptId = step >= 0 ? selectedDepts[step] : null;
  const currentDept = p.departments.find(d => d.id === currentDeptId);
  const currentData = currentDeptId ? p.assignmentForm.deptData[currentDeptId] : null;

  useEffect(() => {
    p.setAssignmentForm(f => {
      const nextData = { ...f.deptData };
      f.department_ids.forEach(id => {
        if (!nextData[id]) nextData[id] = emptyDeptData();
      });
      return { ...f, deptData: nextData };
    });
  }, [p.assignmentForm.department_ids]);

  const theoCost = useMemo(() => {
    if (!isExternalTraining) return null;
    if (!currentDeptId || !currentData || durationDays <= 0) return null;
    return computeTheoreticalCost(currentData, durationDays, p.employees, p.budgetProfiles, p.defaultBudgetProfileId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isExternalTraining, currentDeptId, p.assignmentForm.deptData, durationDays, p.employees, p.budgetProfiles]);

  useEffect(() => {
    if (!currentDeptId || !theoCost) return;
    p.setAssignmentForm(f => ({
      ...f,
      deptData: { ...f.deptData, [currentDeptId]: { ...f.deptData[currentDeptId], budget_override: String(theoCost.total) } },
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theoCost?.total, currentDeptId]);

  const handleNext = () => {
    if (step === -1) {
      if (assignmentFormValid(p.assignmentForm)) setStep(0);
    } else if (step < selectedDepts.length - 1) {
      if (currentData && isQuotaValid(currentData)) setStep(step + 1);
    } else {
      if (currentData && isQuotaValid(currentData)) p.onSaveAssignment();
    }
  };

  const handleBack = () => {
    if (step > -1) setStep(step - 1);
  };

  const updateCurrentData = (updates: Partial<DeptData>) => {
    if (!currentDeptId) return;
    p.setAssignmentForm(f => ({
      ...f,
      deptData: { ...f.deptData, [currentDeptId]: { ...f.deptData[currentDeptId], ...updates } },
    }));
  };

  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-8">
      <div onClick={p.onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl" />
      <Card
        width="100%"
        height="100%"
        theme="white"
        interactive={false}
        config={{ radius: 40 }}
        className="relative max-w-[880px] max-h-[88vh] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500"
      >
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-10 py-7 border-b border-[var(--border)] bg-black/[0.01] flex-shrink-0">
          <div className="flex items-center gap-6">
            <div className="w-12 h-12 rounded-[18px] bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-lg shadow-[var(--accent-crimson)]/20 shrink-0">
              <GraduationCap size={24} strokeWidth={1.5} />
            </div>

            {step === -1 ? (
              <>
                <Heading level={2} className="text-xl tracking-tight">{t("labels.financialPlanning")}</Heading>
                <div className="w-px h-7 bg-black/10" />
                {/* Mode switcher */}
                <div className="flex p-1 bg-black/[0.05] rounded-2xl gap-1">
                  {(["TrainingAssignment", "Training"] as const).map(mode => (
                    <button
                      key={mode}
                      onClick={() => p.onCardChange(mode)}
                      className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.18em] transition-all duration-200
                        ${p.card === mode ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                    >
                      {mode === "Training" ? t("actions.newCatalog") : t("actions.assignment")}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-4 animate-in fade-in slide-in-from-left-4 duration-300">
                <Heading level={2} className="text-xl tracking-tight">{t("labels.financialPlanning")}</Heading>
                <div className="w-px h-7 bg-black/10" />
                {/* Step breadcrumb */}
                <div className="flex items-center gap-2.5">
                  <div className="flex gap-1">
                    {selectedDepts.map((_, i) => (
                      <div
                        key={i}
                        className="h-1.5 rounded-full transition-all duration-300"
                        style={{
                          width: i === step ? 20 : 6,
                          backgroundColor: i === step ? "var(--accent-crimson)" : i < step ? "rgba(0,0,0,0.25)" : "rgba(0,0,0,0.1)",
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-40">
                    {step + 1}/{selectedDepts.length}
                  </span>
                  <div className="w-px h-4 bg-black/10" />
                  <span className="text-sm font-bold">{currentDept?.name}</span>
                </div>
              </div>
            )}
          </div>
          <Button variant="ghost" onClick={p.onClose} className="w-10 h-10">
            <X size={18} className="opacity-55" />
          </Button>
        </div>

        {/* ── Body ────────────────────────────────────────────────────────── */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
          <div className="p-10">

            {p.card === "TrainingAssignment" ? (
              <div className="max-w-2xl mx-auto">

                {/* ── Step -1: Config ──────────────────────────────────── */}
                {step === -1 && (
                  <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <Stack gap={24}>

                      <SectionDivider label={t("labels.selectTrainingReference")} />
                      <SearchableSelect
                        value={p.assignmentForm.training_id}
                        onChange={val => p.setAssignmentForm(f => ({ ...f, training_id: val }))}
                        options={p.trainings.map(tr => ({ value: String(tr.id), label: tr.title }))}
                        placeholder={t("messages.chooseTraining")}
                        className="h-14 text-sm font-bold"
                      />

                      <SectionDivider label={t("labels.targetFiscalYear") + " · " + t("labels.trainingDuration")} />
                      <div className="grid grid-cols-2 gap-6">
                        <FormGroup label={t("labels.targetFiscalYear")}>
                          {addingYear ? (
                            <div className="flex gap-2">
                              <Input
                                autoFocus
                                type="number"
                                value={newYearValue}
                                onChange={e => setNewYearValue(e.target.value)}
                                placeholder={String(new Date().getFullYear())}
                                className="font-bold"
                                onKeyDown={async e => {
                                  if (e.key === "Enter") {
                                    const v = parseInt(newYearValue, 10);
                                    if (!v) return;
                                    setSavingYear(true);
                                    const created = await p.onAddYear(v);
                                    p.setAssignmentForm(f => ({ ...f, year_id: String(created.id) }));
                                    setAddingYear(false); setNewYearValue(""); setSavingYear(false);
                                  }
                                  if (e.key === "Escape") { setAddingYear(false); setNewYearValue(""); }
                                }}
                              />
                              <Button variant="primary" className="shrink-0 px-3" disabled={!newYearValue || savingYear} isLoading={savingYear}
                                onClick={async () => {
                                  const v = parseInt(newYearValue, 10);
                                  if (!v) return;
                                  setSavingYear(true);
                                  const created = await p.onAddYear(v);
                                  p.setAssignmentForm(f => ({ ...f, year_id: String(created.id) }));
                                  setAddingYear(false); setNewYearValue(""); setSavingYear(false);
                                }}
                              ><Check size={14} /></Button>
                              <Button variant="ghost" className="shrink-0 px-3" onClick={() => { setAddingYear(false); setNewYearValue(""); }}><X size={14} /></Button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <SearchableSelect
                                value={p.assignmentForm.year_id}
                                onChange={val => p.setAssignmentForm(f => ({ ...f, year_id: val }))}
                                options={p.years.map(y => ({ value: String(y.id), label: String(y.value) }))}
                                className="flex-1"
                              />
                              <Button variant="ghost" className="shrink-0 px-3 border border-[var(--border)]" onClick={() => setAddingYear(true)}>
                                <Plus size={14} />
                              </Button>
                            </div>
                          )}
                        </FormGroup>

                        <FormGroup label={t("labels.trainingDuration")} helperText={t("labels.daysPerSession")}>
                          <div className="relative">
                            <Input
                              type="number"
                              value={p.assignmentForm.duration_days}
                              onChange={e => p.setAssignmentForm(f => ({ ...f, duration_days: e.target.value }))}
                              placeholder={t("labels.durationExample")}
                              className="pr-16 font-bold"
                            />
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black uppercase opacity-40">{t("labels.days_plural")}</span>
                          </div>
                        </FormGroup>
                      </div>

                      <SectionDivider label={t("labels.affectedSubDepartments")} />
                      <DeptMultiSelect
                        departments={p.departments}
                        value={p.assignmentForm.department_ids}
                        onChange={ids => p.setAssignmentForm(f => ({ ...f, department_ids: ids }))}
                      />

                    </Stack>
                  </div>
                )}

                {/* ── Step N: Per-department ────────────────────────── */}
                {step >= 0 && (
                  <div key={currentDeptId} className="animate-in fade-in slide-in-from-right-8 duration-500">
                    <Stack gap={24}>

                      {/* Quota cards */}
                      <SectionDivider label={t("labels.quotaByGrade")} />
                      <div className="grid grid-cols-3 gap-3">
                        {GRADES.map(grade => {
                          const gc = GRADE_CFG[grade];
                          const val = currentData?.[`quota_${grade}` as "quota_cadre" | "quota_maitrise" | "quota_execution"] ?? "";
                          const filled = parseInt(String(val), 10) > 0;
                          return (
                            <div
                              key={grade}
                              className="rounded-2xl border-2 overflow-hidden transition-all"
                              style={{
                                borderColor: filled ? gc.color + "50" : "rgba(0,0,0,0.07)",
                                background: filled ? gc.bg : "rgba(0,0,0,0.02)",
                              }}
                            >
                              <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: filled ? gc.color + "25" : "rgba(0,0,0,0.06)" }}>
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: gc.color, boxShadow: filled ? `0 0 6px ${gc.color}` : "none" }} />
                                <span className="text-[10px] font-black uppercase tracking-[0.15em]" style={{ color: gc.color }}>
                                  {t(`grades.${grade}`)}
                                </span>
                              </div>
                              <div className="p-4">
                                <Input
                                  type="number"
                                  min="0"
                                  value={val}
                                  onChange={e => updateCurrentData({ [`quota_${grade}`]: e.target.value } as Partial<DeptData>)}
                                  placeholder="0"
                                  className="text-center font-black text-2xl h-14 bg-transparent border-transparent focus:bg-white focus:border-[var(--border)] transition-all"
                                />
                                <p className="text-center text-[9px] font-bold uppercase tracking-widest opacity-30 mt-1">{t("labels.assigned_plural")}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Theoretical cost — budget profiles apply to external trainings only */}
                      {isExternalTraining && (
                        <>
                          <SectionDivider label={t("labels.theoreticalTotal")} />
                          <div className="rounded-2xl border border-[var(--border)] bg-black/[0.015] overflow-hidden">
                            <div className="p-5 flex flex-col gap-2.5">
                              {GRADES.map(grade => {
                                const row = theoCost?.byGrade[grade];
                                if (!row || row.count <= 0) return null;
                                return (
                                  <div key={grade} className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: GRADE_CFG[grade].color }} />
                                      <span className="text-[12px] opacity-60">
                                        {row.count} {t(`grades.${grade}`)} × <Money>{fmt(row.ratePerDay)} {t("labels.da")}</Money>/j × {durationDays}j
                                      </span>
                                    </div>
                                    <span className="text-[12px] font-bold font-mono"><Money>{fmt(row.total)} {t("labels.da")}</Money></span>
                                  </div>
                                );
                              })}
                              {(!theoCost || Object.values(theoCost.byGrade).every(r => r.count <= 0)) && (
                                <p className="text-[11px] italic opacity-30 text-center py-2">
                                  {t("messages.projectedCostDzd")}
                                </p>
                              )}
                              {theoCost && Object.values(theoCost.byGrade).some(r => r.count > 0) && (
                                <div className="pt-3 border-t border-[var(--border)] flex justify-between items-center">
                                  <span className="text-[10px] font-black uppercase tracking-widest opacity-50">{t("labels.theoreticalTotal")}</span>
                                  <span className="font-mono font-black text-lg text-[var(--accent-crimson)]"><Money>{fmt(theoCost.total)} {t("labels.da")}</Money></span>
                                </div>
                              )}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Notified budget */}
                      <SectionDivider label={t("labels.costBreakdown")} />
                      <div className="grid grid-cols-3 gap-4">
                        {([
                          { key: "realized_frais_mission",   label: t("labels.fraisMission") },
                          { key: "realized_frais_hebt_rest", label: t("labels.fraisHebtRest") },
                          { key: "realized_frais_formation", label: t("labels.fraisFormation") },
                        ] as const).map(({ key, label }) => (
                          <div key={key}>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-45 mb-2">{label}</p>
                            <div className="relative">
                              <Input
                                type="number"
                                value={(currentData as DeptData | null)?.[key] ?? ""}
                                onChange={e => updateCurrentData({ [key]: e.target.value } as Partial<DeptData>)}
                                placeholder="0"
                                className="pr-10 font-bold"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-black opacity-35">{t("labels.da")}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Budget total + delta */}
                      {(() => {
                        const notifiedTotal =
                          (parseFloat(currentData?.realized_frais_mission || "0") || 0) +
                          (parseFloat(currentData?.realized_frais_hebt_rest || "0") || 0) +
                          (parseFloat(currentData?.realized_frais_formation || "0") || 0);
                        const delta = theoCost && notifiedTotal > 0 ? notifiedTotal - theoCost.total : null;
                        const over = delta != null && delta > 0;
                        const Icon = delta === 0 ? Minus : over ? TrendingUp : TrendingDown;
                        const deltaColor = delta === 0 ? "var(--text-muted)" : over ? "var(--color-warn)" : "var(--color-ok)";
                        return (
                          <div className="flex gap-3">
                            <div className="flex-1 flex items-center justify-between px-5 py-3.5 rounded-2xl bg-black/[0.03] border border-black/[0.05]">
                              <span className="text-[9px] font-black uppercase tracking-widest opacity-50">{t("labels.totalBudget")}</span>
                              <span className={`font-mono font-black text-base ${notifiedTotal > 0 ? "text-[var(--accent-crimson)]" : "opacity-25"}`}>
                                {notifiedTotal > 0 ? <Money>{fmt(notifiedTotal)} {t("labels.da")}</Money> : <>— {t("labels.da")}</>}
                              </span>
                            </div>
                            {delta != null && (
                              <div className="flex items-center gap-2 px-5 py-3.5 rounded-2xl border" style={{ background: deltaColor + "10", borderColor: deltaColor + "33" }}>
                                <Icon size={15} style={{ color: deltaColor }} strokeWidth={2.5} />
                                <span className="text-[11px] font-bold font-mono" style={{ color: deltaColor }}>
                                  {delta === 0 ? t("labels.withinBudget") : <Money>{`${over ? "+" : ""}${fmt(delta)} ${t("labels.da")}`}</Money>}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Notes */}
                      <SectionDivider label={t("labels.internalNotes")} />
                      <textarea
                        value={currentData?.notes}
                        onChange={e => updateCurrentData({ notes: e.target.value })}
                        placeholder={t("messages.financeTeamDetails")}
                        className="w-full min-h-[80px] p-5 rounded-2xl bg-black/[0.02] border border-[var(--border)] focus:bg-white focus:border-[var(--accent-crimson)] outline-none transition-all duration-300 text-sm font-medium resize-none placeholder:opacity-40"
                      />

                    </Stack>
                  </div>
                )}

                {/* Footer */}
                <div className="flex gap-4 mt-8 pt-8 border-t border-[var(--border)]">
                  {step === -1 ? (
                    <Button variant="ghost" className="flex-1 h-13 uppercase font-black text-[10px] tracking-widest" onClick={p.onClose}>
                      {t("actions.cancel")}
                    </Button>
                  ) : (
                    <Button variant="ghost" className="flex-1 h-13 uppercase font-black text-[10px] tracking-widest" onClick={handleBack} leftIcon={<ChevronLeft size={16} />}>
                      {t("actions.edit")}
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    className="flex-[2.5] h-13 shadow-xl shadow-[var(--accent-crimson)]/20 font-black tracking-widest"
                    onClick={handleNext}
                    disabled={step === -1 ? !assignmentFormValid(p.assignmentForm) : (currentData ? !isQuotaValid(currentData) : true)}
                    isLoading={p.savingA}
                    rightIcon={step < selectedDepts.length - 1 ? <ChevronRight size={16} /> : undefined}
                  >
                    {step === -1
                      ? t("actions.nextConfigureBudgets")
                      : step < selectedDepts.length - 1
                        ? t("actions.nextDepartment")
                        : t("actions.completed")}
                  </Button>
                </div>
              </div>

            ) : (

              /* ── New Training form ───────────────────────────────────── */
              <div className="max-w-2xl mx-auto">
                <Stack gap={24}>

                  <SectionDivider label={t("labels.trainingCampaignTitle")} />
                  <Input
                    autoFocus
                    value={p.trainingForm.title}
                    onChange={e => p.setTrainingForm(f => ({ ...f, title: e.target.value }))}
                    placeholder={t("messages.trainingTitleExample")}
                    className="text-xl font-serif h-16 px-7 rounded-2xl bg-black/[0.02] border-transparent focus:bg-white transition-all duration-300"
                  />

                  <SectionDivider label={t("labels.categoryTier") + " · " + t("labels.operationalFormat")} />
                  <div className="grid grid-cols-2 gap-6">
                    <FormGroup label={t("labels.categoryTier")}>
                      <div className="flex p-1 bg-black/[0.04] rounded-2xl gap-1">
                        {(["common", "specific"] as const).map(cat => (
                          <button
                            key={cat}
                            onClick={() => p.setTrainingForm(f => ({ ...f, category: cat }))}
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.18em] transition-all duration-200
                              ${p.trainingForm.category === cat ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                          >
                            {t(`categories.${cat}`)}
                          </button>
                        ))}
                      </div>
                    </FormGroup>
                    <FormGroup label={t("labels.operationalFormat")}>
                      <div className="flex p-1 bg-black/[0.04] rounded-2xl gap-1">
                        {([true, false] as const).map(internal => (
                          <button
                            key={String(internal)}
                            onClick={() => p.setTrainingForm(f => ({ ...f, is_internal: internal }))}
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.18em] transition-all duration-200
                              ${p.trainingForm.is_internal === internal ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                          >
                            {internal ? t("categories.internal") : t("categories.external")}
                          </button>
                        ))}
                      </div>
                    </FormGroup>
                  </div>

                  <SectionDivider label={t("labels.tacticalLocation")} />
                  <Input
                    value={p.trainingForm.location}
                    onChange={e => p.setTrainingForm(f => ({ ...f, location: e.target.value }))}
                    placeholder={t("messages.locationExample")}
                    className="h-14 font-bold"
                  />

                  <div className="flex gap-4 pt-6 border-t border-[var(--border)]">
                    <Button variant="ghost" className="flex-1 h-13 uppercase font-black text-[10px] tracking-widest" onClick={p.onClose}>
                      {t("actions.discard")}
                    </Button>
                    <Button
                      variant="primary"
                      className="flex-[2.5] h-13 shadow-xl shadow-[var(--accent-crimson)]/20 font-black tracking-widest"
                      onClick={p.onSaveTraining}
                      disabled={!trainingFormValid(p.trainingForm)}
                      isLoading={p.savingT}
                    >
                      {t("actions.registerTraining")}
                    </Button>
                  </div>

                </Stack>
              </div>
            )}

          </div>
        </div>
      </Card>
    </div>
  );
};
