import React, { useState, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { GraduationCap, X, Check, Trash2, MapPin } from "lucide-react";
import { mono } from "../../../../lib/tokens";
import type { TrainingAssignment, TrainingHistory, Employee, Department, AssignmentStatus } from "@hify/shared";

import { Heading, Text } from "../../../../components/ui/Typography";
import { Button } from "../../../../components/ui/Button";
import { Badge } from "../../../../components/ui/Badge";
import TrashShakeButton from "../../../../components/ui/TrashShakeButton";

import { GRADE_CFG, GRADES, fmt, CAT_CFG, parseQuota, qTotal, STATUS_CFG } from "./budgetUtils";
import type { Instance } from "./budgetUtils";
import { AssignSection } from "./AssignSection";
import { useTranslation } from "l_i18n";
import { Money } from "../../../../components/ui/Money";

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

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  useEffect(() => {
    if (inst.assignments.length > 0) setSelAssign(inst.assignments[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const certifiedEmpIds = useMemo(() => {
    const allAssignIds = new Set(
      allAssignments.filter(a => a.training_id === inst.training.id).map(a => a.id).filter(Boolean) as number[]
    );
    return new Set(histories.filter(h => allAssignIds.has(h.assignment_id)).map(h => h.employee_id));
  }, [histories, allAssignments, inst.training.id]);

  const tr = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[tr.category as keyof typeof CAT_CFG] || CAT_CFG.common;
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
        className="relative z-10 w-full max-w-[1300px] max-h-[90vh] flex flex-col rounded-[40px] overflow-hidden animate-in zoom-in-95 duration-500 bg-[var(--bg-main)]"
        style={modalStyle}
      >
        {/* ── Fixed Header ──────────────────────────────────────────────────── */}
        <div className="flex-shrink-0 px-9 py-6 border-b border-black/[0.07] bg-black/[0.015]">
          <div className="flex items-center gap-6">
            <div
              className="w-13 h-13 w-[52px] h-[52px] rounded-[18px] bg-white shadow-xl flex items-center justify-center shrink-0"
              style={{ color: cfg.color }}
            >
              <GraduationCap size={26} strokeWidth={1.5} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <Badge
                  variant="outline"
                  className="h-5 px-2.5 text-[8px] font-black uppercase tracking-widest border-current"
                  style={{ color: cfg.color }}
                >
                  {trans(`categories.${tr.category as "common" | "specific"}`)}
                </Badge>
                <Badge
                  variant="outline"
                  className="h-5 px-2.5 text-[8px] font-black uppercase tracking-widest border-current"
                  style={{ color: tr.is_internal ? "var(--color-ok)" : "var(--color-warn)" }}
                >
                  {tr.is_internal ? trans("categories.internal") : trans("categories.external")}
                </Badge>
                {tr.location && (
                  <Badge variant="outline" className="h-5 px-2.5 text-[8px] font-black uppercase tracking-widest bg-black/5 border-transparent">
                    <MapPin size={9} className="mr-1 opacity-50" />{tr.location}
                  </Badge>
                )}
                {(Object.entries(statusCounts) as [AssignmentStatus, number][]).map(([s, count]) => {
                  const sCfg = STATUS_CFG[s];
                  if (!sCfg) return null;
                  return (
                    <div key={s} className="flex items-center gap-1 px-2.5 py-1 rounded-full"
                      style={{ background: sCfg.bg, border: `1px solid ${sCfg.color}33` }}>
                      <div className="w-1 h-1 rounded-full" style={{ background: sCfg.color }} />
                      <span className="font-mono text-[8px] font-black uppercase tracking-widest" style={{ color: sCfg.color }}>
                        {count} {sCfg.label}
                      </span>
                    </div>
                  );
                })}
              </div>
              <Heading level={2} className="text-xl tracking-tight truncate leading-snug">
                {tr.title}
              </Heading>
            </div>

            <Button variant="ghost" onClick={onClose} className="w-10 h-10 hover:bg-black/10 shrink-0">
              <X size={18} className="opacity-55" />
            </Button>
          </div>
        </div>

        {/* ── Body: Two columns ─────────────────────────────────────────────── */}
        <div className="flex flex-1 min-h-0">

          {/* Left: Stats + Department cards */}
          <div className="w-[340px] flex-shrink-0 border-r border-black/[0.06] overflow-y-auto custom-scrollbar flex flex-col">

            {/* Compact stats grid */}
            <div className="p-5 border-b border-black/[0.06] grid grid-cols-2 gap-2.5">
              <div className="flex flex-col p-4 rounded-2xl bg-black/[0.04]">
                <span className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-1.5">{trans("stats.year")}</span>
                <span className="font-mono text-3xl font-bold leading-none">{inst.year.value}</span>
              </div>
              <div className="flex flex-col p-4 rounded-2xl bg-black/[0.04]">
                <span className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-1.5">{trans("labels.directions_plural")}</span>
                <span className="font-mono text-3xl font-bold leading-none">{inst.assignments.length}</span>
              </div>
              {inst.totalBudget > 0 && (
                <div className="col-span-2 flex flex-col p-4 rounded-2xl bg-black/[0.04]">
                  <span className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-1.5">{trans("stats.budgetUtilization")}</span>
                  <span className="font-mono text-xl font-bold leading-none">
                    <Money>{fmt(inst.totalBudget)} <span className="text-xs opacity-45">{trans("labels.da")}</span></Money>
                  </span>
                </div>
              )}
              <div className="col-span-2 flex flex-col p-4 rounded-2xl" style={{ background: `${cfg.color}10` }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[8px] font-black uppercase tracking-widest opacity-40">{trans("stats.consolidationProgress")}</span>
                  <span className="font-mono text-sm font-black" style={{ color: cfg.color }}>{pct}%</span>
                </div>
                <span className="font-mono text-xl font-bold leading-none mb-3">
                  {inst.totalAssigned}<span className="opacity-35 text-base"> / {inst.totalQuota}</span>
                </span>
                <div className="h-2 rounded-full bg-black/[0.08] overflow-hidden">
                  <div className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: cfg.color, boxShadow: `0 0 12px ${cfg.color}80` }} />
                </div>
              </div>
            </div>

            {/* Section header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-black/[0.05]">
              <div className="flex items-center gap-2.5">
                <div className="w-1 h-5 rounded-full opacity-35" style={{ backgroundColor: cfg.color }} />
                <span className="text-[9px] font-black uppercase tracking-[0.18em] opacity-50">{trans("stats.departmentalQuotas")}</span>
              </div>
              <TrashShakeButton
                label={trans("actions.decommissionInstance")}
                onClick={onDeleteInstance}
                style={{ height: 28, padding: "0 12px", borderRadius: 8, fontFamily: mono, fontSize: 8, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase" }}
              />
            </div>

            {/* Department cards (stacked full-width) */}
            <div className="p-4 flex flex-col gap-3 flex-1">
              {inst.assignments.map(a => {
                const dept = deptMap.get(a.department_id);
                const aH = histories.filter(h => h.assignment_id === a.id);
                const quota = parseQuota(a.notes);
                const total = qTotal(quota);
                const assigned = aH.length;
                const dpct = total > 0 ? Math.round((assigned / total) * 100) : 0;
                const isSel = selAssign?.id === a.id;

                return (
                  <div
                    key={a.id}
                    onClick={() => setSelAssign(isSel ? null : a)}
                    className="cursor-pointer rounded-[18px] p-4 border-2 transition-all duration-200 group"
                    style={isSel ? {
                      background: `oklch(${(L + 0.28).toFixed(3)} ${C} ${H} / 0.09)`,
                      borderColor: cfg.color + "50",
                      boxShadow: `0 6px 20px -6px ${cfg.color}35`,
                    } : {
                      background: "rgba(0,0,0,0.02)",
                      borderColor: "rgba(0,0,0,0.06)",
                    }}
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-full"
                        style={{ background: STATUS_CFG[a.status].bg, border: `1px solid ${STATUS_CFG[a.status].color}30` }}>
                        <div className="w-1 h-1 rounded-full" style={{ background: STATUS_CFG[a.status].color }} />
                        <span className="text-[8px] font-black uppercase tracking-widest" style={{ color: STATUS_CFG[a.status].color }}>
                          {STATUS_CFG[a.status].label}
                        </span>
                      </div>
                      <button
                        onClick={e => { e.stopPropagation(); onDeleteAssign(a); }}
                        className="w-6 h-6 rounded-lg flex items-center justify-center text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>

                    <div className="mb-2.5">
                      <div className="text-[13px] font-bold truncate leading-tight">{dept?.name ?? `#${a.department_id}`}</div>
                      <div className="text-[9px] font-mono font-bold uppercase tracking-widest opacity-35 mt-0.5">
                        {a.duration_days} {a.duration_days > 1 ? trans("labels.days_plural") : trans("labels.days")}
                        {a.budget_override != null && a.budget_override > 0 && (
                          <> · <Money>{fmt(a.budget_override)} {trans("labels.da")}</Money></>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-1 flex-wrap mb-3">
                      {GRADES.map(g => {
                        const cap = quota[g];
                        if (!cap) return null;
                        const gc = GRADE_CFG[g];
                        const cnt = aH.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
                        const isFull = cnt >= cap;
                        return (
                          <div
                            key={g}
                            className={`px-1.5 py-0.5 rounded-md border flex items-center gap-1 ${isFull ? "shadow-sm" : "opacity-40"}`}
                            style={{
                              backgroundColor: isFull ? gc.bg : "transparent",
                              borderColor: isFull ? gc.color + "44" : "rgba(0,0,0,0.08)",
                              color: isFull ? gc.color : "inherit",
                            }}
                          >
                            {isFull && <Check size={6} />}
                            <span className="text-[7px] font-black uppercase tracking-widest">{gc.short} {cnt}/{cap}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-black/[0.05]">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="font-mono text-[9px] font-bold opacity-40">{assigned} / {total}</span>
                        <span className="font-mono text-[10px] font-black" style={{ color: dpct >= 100 ? "var(--color-ok)" : cfg.color }}>{dpct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${dpct}%`,
                            backgroundColor: dpct >= 100 ? "var(--color-ok)" : cfg.color,
                            boxShadow: dpct > 0 ? `0 0 8px ${dpct >= 100 ? "var(--color-ok)" : cfg.color}80` : "none",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: AssignSection or placeholder */}
          <div className="flex-1 min-w-0 overflow-y-auto custom-scrollbar">
            {selAssign ? (
              <AssignSection
                key={selAssign.id}
                assignment={inst.assignments.find(a => a.id === selAssign.id) ?? selAssign}
                dept={deptMap.get(selAssign.department_id)}
                employees={employees.filter(e => e.department_id === selAssign.department_id)}
                histories={histories.filter(h => h.assignment_id === selAssign.id)}
                certifiedEmpIds={certifiedEmpIds}
                qc={qc}
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-center p-12 opacity-25">
                <GraduationCap size={44} strokeWidth={1} />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                  {trans("messages.selectDepartment")}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
