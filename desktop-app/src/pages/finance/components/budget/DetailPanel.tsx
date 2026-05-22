import React, { useState, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { GraduationCap, X, Check, Trash2, MapPin } from "lucide-react";
import { mono } from "../../../../lib/tokens";
import type { TrainingAssignment, TrainingHistory, Employee, Department, Grade, AssignmentStatus } from "@hify/shared";

import { Heading, Text } from "../../../../components/ui/Typography";
import { Button } from "../../../../components/ui/Button";
import { Badge } from "../../../../components/ui/Badge";
import { Card } from "../../../../components/ui/card";
import TrashShakeButton from "../../../../components/ui/TrashShakeButton";

import { GRADE_CFG, GRADES, fmt, CAT_CFG, parseQuota, qTotal, STATUS_CFG } from "./budgetUtils";
import type { Instance } from "./budgetUtils";
import { AssignSection } from "./AssignSection";
import { useTranslation } from "l_i18n";

export interface DetailPanelProps {
  instance: Instance;
  employees: Employee[];
  histories: TrainingHistory[];
  allAssignments: TrainingAssignment[];
  deptMap: Map<number | undefined, Department>;
  onClose: () => void;
  qc: ReturnType<typeof useQueryClient>;
  onDeleteInstance: () => void;
  onDeleteAssign: (a: TrainingAssignment) => void;
}

export const DetailPanel: React.FC<DetailPanelProps> = ({
  instance: inst, employees, histories, allAssignments, deptMap,
  onClose, qc, onDeleteInstance, onDeleteAssign,
}) => {
  const { t: trans } = useTranslation("finance");
  const [selAssign, setSelAssign] = useState<TrainingAssignment | null>(null);
  const [empGradeFilter, setEmpGradeFilter] = useState<Grade | "all">("all");

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  // Auto-select the first department card so participants section is immediately visible
  useEffect(() => {
    if (inst.assignments.length > 0) {
      setSelAssign(inst.assignments[0]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Employees who attended this training in ANY year / ANY department
  const certifiedEmpIds = useMemo(() => {
    const allAssignIds = new Set(
      allAssignments.filter(a => a.training_id === inst.training.id).map(a => a.id).filter(Boolean) as number[]
    );
    return new Set(histories.filter(h => allAssignIds.has(h.assignment_id)).map(h => h.employee_id));
  }, [histories, allAssignments, inst.training.id]);

  const t = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[t.category as keyof typeof CAT_CFG] || CAT_CFG.common;
  const { L, C, H } = cfg.theme;
  const statusCounts = useMemo(() =>
    inst.assignments.reduce<Partial<Record<AssignmentStatus, number>>>((acc, a) => {
      acc[a.status] = (acc[a.status] ?? 0) + 1;
      return acc;
    }, {}),
  [inst.assignments]);

  const modalStyle: React.CSSProperties = {
    boxShadow: `
      0 1px 0 oklch(${(L + 0.25).toFixed(3)} ${C} ${H} / 0.35) inset,
      0 60px 100px -30px rgba(0,0,0,0.5)`,
  };

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl" />

      <div
        className="relative z-10 w-full max-w-[1280px] max-h-[90vh] flex flex-col rounded-[40px] overflow-hidden animate-in zoom-in-95 duration-500 bg-[var(--bg-main)]"
        style={modalStyle}
      >
        {/* scrollable body */}
        <div className="overflow-y-auto flex-1 min-h-0 custom-scrollbar">

          {/* ── Header ─────────────────────────────────────────────────── */}
          <div className="p-12 border-b border-black/[0.08] bg-black/[0.02]">
            <div className="flex items-start justify-between gap-12 mb-10">
              <div className="flex items-start gap-8">
                <div
                  className="w-20 h-20 rounded-[32px] bg-white shadow-2xl flex items-center justify-center"
                  style={{ color: cfg.color }}
                >
                  <GraduationCap size={42} strokeWidth={1.5} />
                </div>
                <div>
                  <Text variant="small" weight={700} className="mb-3 tracking-[0.25em] uppercase opacity-60">
                    {trans("labels.trainingCampaignAnalysis")}
                  </Text>
                  <Heading level={1} className="text-4xl lg:text-5xl tracking-tight leading-[1.1] mb-6 pb-4 break-words text-wrap">
                    {t.title}
                  </Heading>
                  <div className="flex gap-3 flex-wrap">
                    <Badge variant="outline" className="h-7 px-4 text-[10px] font-black uppercase tracking-widest border-current" style={{ color: cfg.color }}>
                      {trans(`categories.${t.category as "common" | "specific"}`)}
                    </Badge>
                    <Badge variant="outline" className="h-7 px-4 text-[10px] font-black uppercase tracking-widest border-current" style={{ color: t.is_internal ? "var(--success)" : "var(--color-warn)" }}>
                      {t.is_internal ? trans("categories.internal") : trans("categories.external")}
                    </Badge>
                    {t.location && (
                      <Badge variant="outline" className="h-7 px-4 text-[10px] font-black uppercase tracking-widest bg-black/5 border-transparent">
                        <MapPin size={12} className="mr-2 opacity-50" />{t.location}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-5 flex-wrap">
                    {(Object.entries(statusCounts) as [AssignmentStatus, number][]).map(([s, count]) => {
                      const sCfg = STATUS_CFG[s];
                      if (!sCfg) return null;
                      return (
                        <div key={s} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
                          style={{ background: sCfg.bg, border: `1px solid ${sCfg.color}33` }}>
                          <div className="w-1.5 h-1.5 rounded-full" style={{ background: sCfg.color }} />
                          <span className="font-mono text-[9px] font-black uppercase tracking-widest" style={{ color: sCfg.color }}>
                            {count} {sCfg.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <Button variant="ghost" onClick={onClose} className="w-14 h-14 hover:bg-black/10 shrink-0">
                <X size={24} className="opacity-55" />
              </Button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
              <div className="flex flex-col p-5 rounded-2xl bg-black/[0.04] border border-white/[0.12]">
                <Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-50 text-[10px]">{trans("stats.year")}</Text>
                <Text weight={700} className="font-mono text-4xl leading-none">{inst.year.value}</Text>
              </div>
              <div className="flex flex-col p-5 rounded-2xl bg-black/[0.04] border border-white/[0.12]">
                <Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-50 text-[10px]">{trans("labels.directions_plural")}</Text>
                <Text weight={700} className="font-mono text-4xl leading-none">{inst.assignments.length}</Text>
              </div>
              {inst.totalBudget > 0 ? (
                <>
                  <div className="flex flex-col p-5 rounded-2xl bg-black/[0.04] border border-white/[0.12]">
                    <Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-50 text-[10px]">{trans("stats.budgetUtilization")}</Text>
                    <Text weight={700} className="font-mono text-2xl leading-none">
                      {fmt(inst.totalBudget)} <span className="text-xs opacity-50">{trans("labels.da")}</span>
                    </Text>
                  </div>
                  <div className="flex flex-col p-5 rounded-2xl border border-white/[0.12]" style={{ background: `${cfg.color}14` }}>
                    <div className="flex items-center justify-between mb-3">
                      <Text variant="small" weight={700} className="uppercase tracking-widest opacity-50 text-[10px]">{trans("stats.consolidationProgress")}</Text>
                      <span className="font-mono text-lg font-black leading-none" style={{ color: cfg.color }}>{pct}%</span>
                    </div>
                    <Text weight={700} className="font-mono text-2xl leading-none mb-4">
                      {inst.totalAssigned}<span className="text-base opacity-40"> / {inst.totalQuota}</span>
                    </Text>
                    <div className="h-2 rounded-full bg-black/[0.08] overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{ width: `${pct}%`, backgroundColor: cfg.color, boxShadow: `0 0 16px ${cfg.color}80` }} />
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col p-5 rounded-2xl border border-white/[0.12] col-span-2" style={{ background: `${cfg.color}14` }}>
                  <div className="flex items-center justify-between mb-3">
                    <Text variant="small" weight={700} className="uppercase tracking-widest opacity-50 text-[10px]">{trans("stats.consolidationProgress")}</Text>
                    <span className="font-mono text-2xl font-black leading-none" style={{ color: cfg.color }}>{pct}%</span>
                  </div>
                  <Text weight={700} className="font-mono text-2xl leading-none mb-4">
                    {inst.totalAssigned}<span className="text-base opacity-40"> / {inst.totalQuota}</span>
                  </Text>
                  <div className="h-2 rounded-full bg-black/[0.08] overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{ width: `${pct}%`, backgroundColor: cfg.color, boxShadow: `0 0 16px ${cfg.color}80` }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── Department cards ───────────────────────────────────────── */}
          <div className="p-12">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-4">
                <div className="w-2 h-6 rounded-full bg-current opacity-40" style={{ color: cfg.color }} />
                <Text variant="small" weight={700} className="tracking-[0.2em] uppercase opacity-60">{trans("stats.departmentalQuotas")}</Text>
              </div>
              <TrashShakeButton
                label={trans("actions.decommissionInstance")}
                onClick={onDeleteInstance}
                style={{ height: 36, padding: "0 20px", borderRadius: 14, fontFamily: mono, fontSize: 10, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase" }}
              />
            </div>

            <div className="flex flex-wrap gap-6">
              {inst.assignments.map(a => {
                const dept = deptMap.get(a.department_id);
                const aH = histories.filter(h => h.assignment_id === a.id);
                const quota = parseQuota(a.notes);
                const total = qTotal(quota);
                const assigned = aH.length;
                const dpct = total > 0 ? Math.round((assigned / total) * 100) : 0;
                const isSel = selAssign?.id === a.id;

                return (
                  <Card
                    key={a.id}
                    width={270}
                    height={300}
                    theme={isSel ? cfg.theme : { L: 0.98, C: 0.005, H: 250 }}
                    config={{ radius: 20 }}
                    onClick={() => { setSelAssign(isSel ? null : a); setEmpGradeFilter("all"); }}
                    className={`cursor-pointer transition-all ${isSel ? "z-10 scale-[1.02]" : "opacity-80 hover:opacity-100 hover:scale-[1.01]"}`}
                    style={isSel ? { boxShadow: `0 12px 32px -8px ${cfg.color}40` } : undefined}
                  >
                    <div className="p-7 h-full flex flex-col box-border">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                          style={{ background: STATUS_CFG[a.status].bg, border: `1px solid ${STATUS_CFG[a.status].color}33` }}>
                          <div className="w-1.5 h-1.5 rounded-full" style={{ background: STATUS_CFG[a.status].color }} />
                          <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: STATUS_CFG[a.status].color }}>
                            {STATUS_CFG[a.status].label}
                          </span>
                        </div>
                        <button
                          onClick={e => { e.stopPropagation(); onDeleteAssign(a); }}
                          className="w-7 h-7 rounded-xl bg-white/50 flex items-center justify-center text-[var(--accent-crimson)] opacity-0 hover:opacity-100 transition-opacity hover:bg-[var(--accent-crimson)] hover:text-white shrink-0"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>

                      <div className="mb-4">
                        <Heading level={4} className="truncate text-lg mb-0.5">{dept?.name ?? `#${a.department_id}`}</Heading>
                        <Text variant="muted" weight={700} className="font-mono tracking-widest uppercase opacity-50 text-[10px]">
                          {a.duration_days} {a.duration_days > 1 ? trans("labels.days_plural") : trans("labels.days")}
                          {a.budget_override != null && a.budget_override > 0 && (
                            <> · {fmt(a.budget_override)} {trans("labels.da")}</>
                          )}
                        </Text>
                      </div>

                      <div className="flex gap-1.5 flex-wrap mb-auto">
                        {GRADES.map(g => {
                          const cap = quota[g];
                          if (!cap) return null;
                          const gc = GRADE_CFG[g];
                          const cnt = aH.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
                          const isFull = cnt >= cap;
                          return (
                            <div
                              key={g}
                              className={`px-2 py-0.5 rounded-md border flex items-center gap-1 transition-all ${isFull ? "shadow-sm" : "opacity-55"}`}
                              style={{ backgroundColor: isFull ? gc.bg : "transparent", borderColor: isFull ? gc.color + "44" : "rgba(0,0,0,0.1)", color: isFull ? gc.color : "inherit" }}
                            >
                              {isFull && <Check size={7} />}
                              <span className="text-[8px] font-black uppercase tracking-widest">{gc.short} {cnt}/{cap}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-4 pt-3 border-t border-black/[0.06]">
                        <div className="flex justify-between items-end mb-2">
                          <Text weight={700} className="font-mono text-xs leading-none opacity-55">{assigned} / {total}</Text>
                          <Text weight={700} className="font-mono text-sm leading-none" style={{ color: dpct >= 100 ? "var(--success)" : cfg.color }}>
                            {dpct}%
                          </Text>
                        </div>
                        <div className="h-1.5 rounded-full bg-black/[0.06] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700 ease-out"
                            style={{ width: `${dpct}%`, backgroundColor: dpct >= 100 ? "var(--success)" : cfg.color, boxShadow: dpct > 0 ? `0 0 8px ${dpct >= 100 ? "var(--color-ok)" : cfg.color}80` : "none" }}
                          />
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* ── Assignment detail ──────────────────────────────────── */}
            {selAssign && (
              <AssignSection
                key={selAssign.id}
                assignment={inst.assignments.find(a => a.id === selAssign.id) ?? selAssign}
                dept={deptMap.get(selAssign.department_id)}
                employees={employees.filter(e => e.department_id === selAssign.department_id)}
                histories={histories.filter(h => h.assignment_id === selAssign.id)}
                certifiedEmpIds={certifiedEmpIds}
                gradeFilter={empGradeFilter}
                onGradeFilter={setEmpGradeFilter}
                qc={qc}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
