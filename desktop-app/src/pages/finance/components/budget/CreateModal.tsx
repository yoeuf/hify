import React, { useState, useEffect, useMemo } from "react";
import { GraduationCap, X, ChevronRight, ChevronLeft, TrendingDown, TrendingUp, Minus, Plus, Check } from "lucide-react";
import type { Training, Department, Year, Employee, BudgetProfile } from "@hify/shared";

import { Stack } from "../../../../components/layout/Stack";
import { Heading, Text } from "../../../../components/ui/Typography";
import { Button } from "../../../../components/ui/Button";
import { Input } from "../../../../components/ui/Input";
import { Select } from "../../../../components/ui/Select";
import { Card } from "../../../../components/ui/card";
import { FormGroup } from "../../../../components/layout/FormGroup";
import { DeptMultiSelect } from "./DeptMultiSelect";

import {
  trainingFormValid, assignmentFormValid, emptyDeptData, GRADE_CFG, GRADES, isQuotaValid,
  computeTheoreticalCost, fmt,
} from "./budgetUtils";
import type { TrainingForm, AssignmentForm, DeptData } from "./budgetUtils";
import { useTranslation } from "l_i18n";

// ─── CreateModal (Cinematic Form) ───────────────────────────────────────────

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
  savingT: boolean;
  savingA: boolean;
  onSaveTraining: () => void;
  onSaveAssignment: () => void;
  onAddYear: (value: number) => Promise<Year>;
  onClose: () => void;
}

export const CreateModal: React.FC<CreateModalProps> = (p) => {
  const { t } = useTranslation("finance");
  const [step, setStep] = useState(-1); // -1: Config, 0+: Per-Dept
  const [addingYear, setAddingYear] = useState(false);
  const [newYearValue, setNewYearValue] = useState("");
  const [savingYear, setSavingYear] = useState(false);

  const selectedTraining = p.trainings.find(t => String(t.id) === p.assignmentForm.training_id);
  const isSpecific = selectedTraining?.category === "specific";
  const selectedDepts = p.assignmentForm.department_ids;
  const durationDays = parseInt(p.assignmentForm.duration_days || "0", 10) || 0;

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
    if (!currentDeptId || !currentData || durationDays <= 0) return null;
    return computeTheoreticalCost(currentDeptId, currentData, durationDays, p.employees, p.budgetProfiles);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDeptId, p.assignmentForm.deptData, durationDays, p.employees, p.budgetProfiles]);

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
      deptData: { ...f.deptData, [currentDeptId]: { ...f.deptData[currentDeptId], ...updates } }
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
        className="relative max-w-[880px] max-h-[85vh] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500"
      >
        {/* Header Section */}
        <div className="flex items-center justify-between p-10 border-b border-[var(--border)] bg-black/[0.01]">
          <div className="flex items-center gap-12">
            <div className="flex items-center gap-6">
              <div className="w-14 h-14 rounded-3xl bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-xl shadow-[var(--accent-crimson)]/20">
                <GraduationCap size={32} strokeWidth={1.5} />
              </div>
              <Heading level={2} className="text-3xl tracking-tight">{t("labels.financialPlanning")}</Heading>
            </div>

            <div className="w-px h-10 bg-black/10" />

            {/* Mode Switcher */}
            {step === -1 && (
              <div className="flex p-1.5 bg-black/[0.05] rounded-3xl gap-1 animate-in fade-in duration-300">
                {(["TrainingAssignment", "Training"] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => p.onCardChange(mode)}
                    className={`
                      px-8 py-3 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all duration-300
                      ${p.card === mode ? "bg-white text-[var(--accent-crimson)] shadow-xl shadow-black/5 scale-[1.01]" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}
                    `}
                  >
                    {mode === "Training" ? t("actions.newCatalog") : t("actions.assignment")}
                  </button>
                ))}
              </div>
            )}

            {step >= 0 && (
              <div className="flex items-center gap-4 animate-in fade-in slide-in-from-left-4 duration-500">
                <div className="px-5 py-2 rounded-2xl bg-black/5 border border-black/5">
                  <Text variant="small" weight={900} className="uppercase tracking-[0.15em] opacity-60">
                    {t("labels.stepOf", { step: step + 1, total: selectedDepts.length })}
                  </Text>
                </div>
                <Text weight={700} className="text-xl">{currentDept?.name}</Text>
              </div>
            )}
          </div>
          <Button variant="ghost" onClick={p.onClose} className="w-12 h-12">
            <X size={20} className="opacity-55" />
          </Button>
        </div>

        {/* Content Section */}
        <div className="p-12 flex-1 min-h-0 overflow-y-auto custom-scrollbar">
          {p.card === "TrainingAssignment" ? (
            <div className="max-w-2xl mx-auto py-6">
              <Stack gap={32}>
                {step === -1 ? (
                  <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <Stack gap={32}>
                      <div className="grid grid-cols-2 gap-10">
                        <FormGroup label={t("labels.selectTrainingReference")}>
                          <Select 
                            value={p.assignmentForm.training_id}
                            onChange={val => p.setAssignmentForm(f => ({ ...f, training_id: val }))}
                            options={p.trainings.map(t => ({ value: String(t.id), label: t.title }))}
                            placeholder={t("messages.chooseTraining")}
                          />
                        </FormGroup>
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
                              <Button
                                variant="primary"
                                className="shrink-0 px-3"
                                disabled={!newYearValue || savingYear}
                                isLoading={savingYear}
                                onClick={async () => {
                                  const v = parseInt(newYearValue, 10);
                                  if (!v) return;
                                  setSavingYear(true);
                                  const created = await p.onAddYear(v);
                                  p.setAssignmentForm(f => ({ ...f, year_id: String(created.id) }));
                                  setAddingYear(false); setNewYearValue(""); setSavingYear(false);
                                }}
                              >
                                <Check size={14} />
                              </Button>
                              <Button variant="ghost" className="shrink-0 px-3" onClick={() => { setAddingYear(false); setNewYearValue(""); }}>
                                <X size={14} />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <Select
                                value={p.assignmentForm.year_id}
                                onChange={val => p.setAssignmentForm(f => ({ ...f, year_id: val }))}
                                options={p.years.map(y => ({ value: String(y.id), label: String(y.value) }))}
                                className="flex-1"
                              />
                              <Button variant="ghost" className="shrink-0 px-3 border border-[var(--border)]" onClick={() => setAddingYear(true)} title={t("actions.addYear")}>
                                <Plus size={14} />
                              </Button>
                            </div>
                          )}
                        </FormGroup>
                      </div>

                      <FormGroup label={t("labels.affectedSubDepartments")}>
                        <DeptMultiSelect 
                          departments={p.departments} 
                          value={p.assignmentForm.department_ids} 
                          onChange={ids => p.setAssignmentForm(f => ({ ...f, department_ids: ids }))} 
                        />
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
                    </Stack>
                  </div>
                ) : (
                  <div key={currentDeptId} className="animate-in fade-in slide-in-from-right-8 duration-500">
                    <Stack gap={28}>
                      {/* Quota per Grade */}
                      <FormGroup label={t("labels.quotaByGrade")}>
                        <div className="grid grid-cols-3 gap-3">
                          {GRADES.map(grade => (
                            <div key={grade} className="rounded-2xl border border-[var(--border)] bg-black/[0.02] p-4 flex flex-col gap-3">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full" style={{ background: GRADE_CFG[grade].color }} />
                                <Text variant="small" weight={800} className="uppercase tracking-widest" style={{ color: GRADE_CFG[grade].color }}>
                                  {t(`grades.${grade}`)}
                                </Text>
                              </div>
                              <Input
                                type="number"
                                min="0"
                                value={currentData?.[`quota_${grade}` as "quota_cadre" | "quota_maitrise" | "quota_execution"] ?? ""}
                                onChange={e => updateCurrentData({ [`quota_${grade}`]: e.target.value } as Partial<DeptData>)}
                                placeholder="0"
                                className="text-center font-bold text-lg"
                              />
                            </div>
                          ))}
                        </div>
                      </FormGroup>

                      <>

                          {/* Theoretical Cost Breakdown */}
                          <div className="rounded-3xl border border-[var(--border)] bg-black/[0.015] overflow-hidden">
                            <div className="px-6 py-4 border-b border-[var(--border)] bg-black/[0.02] flex items-center justify-between">
                              <Text variant="small" weight={800} className="uppercase tracking-widest opacity-60">
                                Coût Théorique
                              </Text>
                              {theoCost && (
                                <Text weight={800} className="text-[var(--accent-crimson)] font-mono">
                                  {fmt(theoCost.total)} DA
                                </Text>
                              )}
                            </div>
                            <div className="p-5 flex flex-col gap-3">
                              {/* Per-grade rows */}
                              {GRADES.map(grade => {
                                const row = theoCost?.byGrade[grade];
                                if (!row || row.count <= 0) return null;
                                return (
                                  <div key={grade} className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2">
                                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: GRADE_CFG[grade].color }} />
                                      <Text variant="small" className="opacity-70">
                                        {row.count} {t(`grades.${grade}`)} × {fmt(row.ratePerDay)} DA/j × {durationDays}j
                                      </Text>
                                    </div>
                                    <Text variant="small" weight={700} className="font-mono">{fmt(row.total)} DA</Text>
                                  </div>
                                );
                              })}
                              {(!theoCost || Object.keys(theoCost.byGrade).length === 0) && (
                                <Text variant="muted" size="xs" className="text-center py-2 opacity-50">
                                  Entrez les quotas et la durée pour calculer le coût théorique
                                </Text>
                              )}
                              {/* Total */}
                              {theoCost && Object.keys(theoCost.byGrade).length > 0 && (
                                <div className="pt-2 border-t border-[var(--border)] flex justify-between">
                                  <Text variant="small" weight={800} className="uppercase tracking-wider">{t("labels.theoreticalTotal")}</Text>
                                  <Text weight={800} className="font-mono text-[var(--accent-crimson)]">{fmt(theoCost.total)} DA</Text>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Actual costs */}
                          <FormGroup label={t("labels.costBreakdown")}>
                            <div className="grid grid-cols-3 gap-4">
                              {([
                                { key: "realized_frais_mission",   label: t("labels.fraisMission") },
                                { key: "realized_frais_hebt_rest", label: t("labels.fraisHebtRest") },
                                { key: "realized_frais_formation", label: t("labels.fraisFormation") },
                              ] as const).map(({ key, label }) => (
                                <div key={key}>
                                  <Text variant="small" weight={700} className="mb-2 opacity-60 block">{label}</Text>
                                  <div className="relative">
                                    <Input
                                      type="number"
                                      value={(currentData as DeptData | null)?.[key] ?? ""}
                                      onChange={e => updateCurrentData({ [key]: e.target.value } as Partial<DeptData>)}
                                      placeholder="0"
                                      className="pr-10 font-bold"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-black opacity-40">DA</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                            {(() => {
                              const notifiedTotal =
                                (parseFloat(currentData?.realized_frais_mission || "0") || 0) +
                                (parseFloat(currentData?.realized_frais_hebt_rest || "0") || 0) +
                                (parseFloat(currentData?.realized_frais_formation || "0") || 0);
                              if (notifiedTotal <= 0) return null;
                              return (
                                <div className="mt-4 pt-4 border-t border-[var(--border)] flex items-center justify-between">
                                  <Text variant="small" weight={800} className="uppercase tracking-wider opacity-70">
                                    {t("labels.totalBudget")}
                                  </Text>
                                  <Text weight={800} className="font-mono text-lg text-[var(--accent-crimson)]">
                                    {fmt(notifiedTotal)} {t("labels.da")}
                                  </Text>
                                </div>
                              );
                            })()}
                          </FormGroup>

                          {/* Delta */}
                          {(() => {
                            const actualTotal =
                              (parseFloat(currentData?.realized_frais_mission || "0") || 0) +
                              (parseFloat(currentData?.realized_frais_hebt_rest || "0") || 0) +
                              (parseFloat(currentData?.realized_frais_formation || "0") || 0);
                            if (!theoCost || actualTotal === 0) return null;
                            const delta = actualTotal - theoCost.total;
                            const over = delta > 0;
                            const Icon = delta === 0 ? Minus : over ? TrendingUp : TrendingDown;
                            const color = delta === 0 ? "var(--text-muted)" : over ? "var(--color-warn)" : "var(--color-ok)";
                            return (
                              <div className="flex items-center justify-between px-6 py-4 rounded-2xl border border-[var(--border)] bg-black/[0.015]">
                                <div className="flex items-center gap-3">
                                  <Icon size={18} style={{ color }} strokeWidth={2.5} />
                                  <Text variant="small" weight={700} style={{ color }}>
                                    {delta === 0 ? t("labels.withinBudget") : over ? t("labels.overrun") : t("labels.savings")}
                                  </Text>
                                </div>
                                <Text weight={800} className="font-mono" style={{ color }}>
                                  {delta === 0 ? "—" : `${over ? "+" : ""}${fmt(delta)} DA`}
                                </Text>
                              </div>
                            );
                          })()}
                      </>

                      <FormGroup label={t("labels.internalNotes")}>
                        <textarea
                          value={currentData?.notes}
                          onChange={e => updateCurrentData({ notes: e.target.value })}
                          placeholder={t("messages.financeTeamDetails")}
                          className="w-full min-h-[80px] p-5 rounded-3xl bg-black/[0.02] border border-[var(--border)] focus:bg-white focus:border-[var(--accent-crimson)] outline-none transition-all duration-300 text-sm font-medium resize-none placeholder:opacity-60"
                        />
                      </FormGroup>
                    </Stack>
                  </div>
                )}

                <div className="flex gap-6 mt-6 pt-10 border-t border-[var(--border)]">
                  {step === -1 ? (
                    <Button variant="ghost" className="flex-1 h-14 uppercase font-black text-[10px] tracking-widest" onClick={p.onClose}>{t("actions.cancel")}</Button>
                  ) : (
                    <Button variant="ghost" className="flex-1 h-14 uppercase font-black text-[10px] tracking-widest" onClick={handleBack} leftIcon={<ChevronLeft size={16} />}>{t("actions.edit")}</Button>
                  )}
                  
                  <Button 
                    variant="primary" 
                    className="flex-[2] h-14 shadow-xl shadow-[var(--accent-crimson)]/20 text-sm font-black tracking-widest" 
                    onClick={handleNext} 
                    disabled={step === -1 ? !assignmentFormValid(p.assignmentForm) : (currentData ? !isQuotaValid(currentData) : true)} 
                    isLoading={p.savingA}
                    rightIcon={step < selectedDepts.length - 1 ? <ChevronRight size={16} /> : undefined}
                  >
                    {step === -1 ? t("actions.nextConfigureBudgets") : (step < selectedDepts.length - 1 ? t("actions.nextDepartment") : t("actions.completed"))}
                  </Button>
                </div>
              </Stack>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto py-10">
              <Stack gap={40}>
                <FormGroup label={t("labels.trainingCampaignTitle")}>
                  <Input 
                    autoFocus
                    value={p.trainingForm.title}
                    onChange={e => p.setTrainingForm(f => ({ ...f, title: e.target.value }))}
                    placeholder={t("messages.trainingTitleExample")}
                    className="text-2xl font-serif h-16 px-8 rounded-3xl"
                  />
                </FormGroup>
                
                <div className="grid grid-cols-2 gap-12">
                  <FormGroup label={t("labels.categoryTier")}>
                    <div className="flex p-1.5 bg-black/[0.04] rounded-2xl gap-1">
                      {(["common", "specific"] as const).map(cat => (
                        <button 
                          key={cat} 
                          onClick={() => p.setTrainingForm(f => ({ ...f, category: cat }))}
                          className={`flex-1 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${p.trainingForm.category === cat ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-[1.01]" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                        >
                          {t(`categories.${cat}`)}
                        </button>
                      ))}
                    </div>
                  </FormGroup>
                  <FormGroup label={t("labels.operationalFormat")}>
                    <div className="flex p-1.5 bg-black/[0.04] rounded-2xl gap-1">
                      {([true, false] as const).map(internal => (
                        <button 
                          key={String(internal)} 
                          onClick={() => p.setTrainingForm(f => ({ ...f, is_internal: internal }))}
                          className={`flex-1 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${p.trainingForm.is_internal === internal ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-[1.01]" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                        >
                          {internal ? t("categories.internal") : t("categories.external")}
                        </button>
                      ))}
                    </div>
                  </FormGroup>
                </div>

                <FormGroup label={t("labels.tacticalLocation")}>
                  <Input 
                    value={p.trainingForm.location}
                    onChange={e => p.setTrainingForm(f => ({ ...f, location: e.target.value }))}
                    placeholder={t("messages.locationExample")}
                    className="h-14 font-bold"
                  />
                </FormGroup>

                <div className="flex gap-6 mt-8 pt-10 border-t border-[var(--border)]">
                  <Button variant="ghost" className="flex-1 h-14 uppercase font-black text-[10px] tracking-widest" onClick={p.onClose}>{t("actions.discard")}</Button>
                  <Button 
                    variant="primary" 
                    className="flex-[2] h-14 shadow-xl shadow-[var(--accent-crimson)]/20 text-sm font-black tracking-widest" 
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
      </Card>
    </div>
  );
};
