import React, { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { GraduationCap, X, Check, Trash2, MapPin } from "lucide-react";
import { mono } from "../../../../lib/tokens";
import type { TrainingAssignment, TrainingHistory, Employee, Department, Grade } from "@hify/shared";

import { Heading, Text } from "../../../../components/ui/Typography";
import { Button } from "../../../../components/ui/Button";
import { Badge } from "../../../../components/ui/Badge";
import { Card } from "../../../../components/ui/card";
import TrashShakeButton from "../../../../components/ui/TrashShakeButton";

import { GRADE_CFG, GRADES, fmt, CAT_CFG, parseQuota, qTotal } from "./budgetUtils";
import type { Instance } from "./budgetUtils";
import { AssignSection } from "./AssignSection";
import { useTranslation } from "l_i18n";

export interface DetailPanelProps {
  instance: Instance;
  employees: Employee[];
  histories: TrainingHistory[];
  deptMap: Map<number | undefined, Department>;
  onClose: () => void;
  qc: ReturnType<typeof useQueryClient>;
  onDeleteInstance: () => void;
  onDeleteAssign: (a: TrainingAssignment) => void;
}

export const DetailPanel: React.FC<DetailPanelProps> = ({
  instance: inst, employees, histories, deptMap,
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

  const t = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[t.category as keyof typeof CAT_CFG] || CAT_CFG.common;
  const { L, C, H } = cfg.theme;

  const modalStyle: React.CSSProperties = {
    background: `linear-gradient(145deg,
      oklch(${(L + 0.18).toFixed(3)} ${C} ${H}) 0%,
      oklch(${L} ${C} ${H}) 45%,
      oklch(${(L - 0.11).toFixed(3)} ${C} ${H}) 100%)`,
    boxShadow: `
      0 1px 0 oklch(${(L + 0.25).toFixed(3)} ${C} ${H} / 0.35) inset,
      0 0 0 0.5px oklch(${(L - 0.08).toFixed(3)} ${C} ${H}) inset,
      0 60px 100px -30px rgba(0,0,0,0.5)`,
  };

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl" />

      <div
        className="relative z-10 w-full max-w-[1280px] max-h-[90vh] flex flex-col rounded-[40px] overflow-hidden animate-in zoom-in-95 duration-500"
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
                  <Heading level={1} className="text-6xl tracking-tight leading-none mb-6">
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
                </div>
              </div>
              <Button variant="ghost" onClick={onClose} className="w-14 h-14 hover:bg-black/10 shrink-0">
                <X size={24} className="opacity-55" />
              </Button>
            </div>

            <div className="flex gap-16 items-end mt-12 flex-wrap">
              <div className="shrink-0">
                <Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-60">{trans("stats.year")}</Text>
                <Text weight={700} className="font-mono text-4xl leading-none">{inst.year.value}</Text>
              </div>
              {inst.totalBudget > 0 && (
                <div className="shrink-0">
                  <Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-60">{trans("stats.budgetUtilization")}</Text>
                  <Text weight={700} className="font-mono text-3xl leading-none">
                    {fmt(inst.totalBudget)} <span className="text-sm opacity-55">{trans("labels.da")}</span>
                  </Text>
                </div>
              )}
              <div className="shrink-0">
                <Text variant="small" weight={700} className="mb-3 uppercase tracking-widest opacity-60">{trans("stats.globalCapacity")}</Text>
                <Text weight={700} className="font-mono text-3xl leading-none">
                  {inst.totalAssigned}<span className="text-lg opacity-40"> / {inst.totalQuota}</span>
                </Text>
              </div>
              <div className="flex-1 pb-2 min-w-[200px]">
                <div className="flex justify-between mb-4">
                  <Text weight={700} className="uppercase tracking-[0.2em] text-[10px] opacity-60">{trans("stats.consolidationProgress")}</Text>
                  <Text weight={700} className="font-mono text-xl" style={{ color: cfg.color }}>{pct}%</Text>
                </div>
                <div className="h-3 rounded-full bg-black/5 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${pct}%`, backgroundColor: cfg.color, boxShadow: `0 0 20px ${cfg.color}` }}
                  />
                </div>
              </div>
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
                    width={260}
                    height={280}
                    theme={isSel ? cfg.theme : { L: 0.98, C: 0.005, H: 250 }}
                    config={{ radius: 20 }}
                    onClick={() => { setSelAssign(isSel ? null : a); setEmpGradeFilter("all"); }}
                    className={`cursor-pointer transition-all ${isSel ? "z-10 ring-2" : "opacity-80 hover:opacity-100"}`}
                    style={isSel ? { "--ring-color": cfg.color } as React.CSSProperties : undefined}
                  >
                    <div className="p-8 h-full flex flex-col box-border">
                      <div className="flex justify-between items-start mb-6">
                        <div className="min-w-0">
                          <Heading level={4} className="truncate text-xl mb-1">{dept?.name ?? `#${a.department_id}`}</Heading>
                          <Text variant="muted" weight={700} className="font-mono tracking-widest uppercase opacity-50 text-xs">
                            {a.duration_days} {a.duration_days > 1 ? trans("labels.days_plural") : trans("labels.days")}
                          </Text>
                        </div>
                        <button
                          onClick={e => { e.stopPropagation(); onDeleteAssign(a); }}
                          className="w-8 h-8 rounded-xl bg-white/50 flex items-center justify-center text-[var(--accent-crimson)] opacity-0 hover:opacity-100 transition-opacity hover:bg-[var(--accent-crimson)] hover:text-white shrink-0"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <div className="flex gap-2 flex-wrap mb-8">
                        {GRADES.map(g => {
                          const cap = quota[g];
                          if (!cap) return null;
                          const gc = GRADE_CFG[g];
                          const cnt = aH.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
                          const isFull = cnt >= cap;
                          return (
                            <div
                              key={g}
                              className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 transition-all ${isFull ? "shadow-sm" : "opacity-60"}`}
                              style={{ backgroundColor: isFull ? gc.bg : "transparent", borderColor: isFull ? gc.color + "44" : "rgba(0,0,0,0.1)", color: isFull ? gc.color : "inherit" }}
                            >
                              {isFull && <Check size={8} />}
                              <span className="text-[9px] font-black uppercase tracking-widest">{gc.short} {cnt}/{cap}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-auto">
                        <div className="flex justify-between items-end mb-3">
                          <Text weight={700} className="font-mono text-sm leading-none opacity-60">{assigned} / {total}</Text>
                          <Text weight={700} className="font-mono text-base leading-none" style={{ color: dpct >= 100 ? "var(--success)" : cfg.color }}>
                            {dpct}%
                          </Text>
                        </div>
                        <div className="h-1.5 rounded-full bg-black/5 overflow-hidden">
                          <div
                            className="h-full transition-all duration-700 ease-out"
                            style={{ width: `${dpct}%`, backgroundColor: dpct >= 100 ? "var(--success)" : cfg.color }}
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
                employees={employees.filter(e => e.department_id === selAssign.department_id && e.is_active)}
                histories={histories.filter(h => h.assignment_id === selAssign.id)}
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
