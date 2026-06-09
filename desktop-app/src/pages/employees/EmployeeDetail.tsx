import React, { useMemo, useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  GraduationCap, Activity, ShieldCheck, Loader2,
  CheckCircle2, XCircle, AlertCircle, X, Briefcase, TrendingUp, Edit2,
} from "lucide-react";
import { useTranslation } from "l_i18n";
import { api } from "../../lib/api";
import { T, serif, mono, sans } from "../../lib/tokens";
import { useToast } from "../../components/ui/toast-tsx";
import type { Employee } from "@hify/shared";
import { EmployeeFormDialog } from "./EmployeeFormDialog";

interface EmployeeDetailPanelProps {
  id: number;
  onClose: () => void;
}

const GRADE_CONFIG: Record<string, { color: string; avatarBg: string; border: string; labelKey: string }> = {
  cadre:     { color: "#3b82f6", avatarBg: "#dbeafe", border: "#93c5fd", labelKey: "cadre"     },
  maitrise:  { color: "#10b981", avatarBg: "#d1fae5", border: "#6ee7b7", labelKey: "maitrise"  },
  execution: { color: "#f59e0b", avatarBg: "#fef3c7", border: "#fcd34d", labelKey: "execution" },
};

const OUTCOME_CONFIG = {
  completed: { color: "#22c55e", bg: "rgba(34,197,94,0.06)",   border: "rgba(34,197,94,0.18)",  icon: CheckCircle2, labelKey: "statusCompleted" },
  absent:    { color: "#ef4444", bg: "rgba(239,68,68,0.06)",   border: "rgba(239,68,68,0.18)",  icon: XCircle,      labelKey: "statusAbsent"    },
  partial:   { color: "#f59e0b", bg: "rgba(245,158,11,0.06)",  border: "rgba(245,158,11,0.18)", icon: AlertCircle,  labelKey: "statusPartial"   },
};

// Background color buckets for an ATE recurring program, based on its expiry date.
const PROGRAM_STATUS_CONFIG = {
  valid:    { color: "#22c55e", bg: "rgba(34,197,94,0.08)",  border: "rgba(34,197,94,0.22)",  labelKey: "statusValid"    },
  expiring: { color: "#f59e0b", bg: "rgba(245,158,11,0.10)", border: "rgba(245,158,11,0.28)", labelKey: "statusExpiring" },
  expired:  { color: "#ef4444", bg: "rgba(239,68,68,0.10)",  border: "rgba(239,68,68,0.28)",  labelKey: "statusExpired"  },
};

// Mirrors the ATE matrix thresholds: <0 days = expired, <180 days = expiring, else valid.
function getProgramStatus(expiryDate?: string | null): keyof typeof PROGRAM_STATUS_CONFIG {
  if (!expiryDate) return "valid";
  const daysLeft = (new Date(expiryDate).getTime() - Date.now()) / 86_400_000;
  if (daysLeft < 0)   return "expired";
  if (daysLeft < 180) return "expiring";
  return "valid";
}

// Display order: most urgent first — expired, then expiring, then valid.
const PROGRAM_STATUS_ORDER: Record<keyof typeof PROGRAM_STATUS_CONFIG, number> = { expired: 0, expiring: 1, valid: 2 };

const sectionLabel: React.CSSProperties = {
  fontFamily: mono, fontSize: 9, fontWeight: 800,
  textTransform: "uppercase", color: T.muted,
  letterSpacing: "0.12em", marginBottom: 12,
};

const EmployeeDetailPanel: React.FC<EmployeeDetailPanelProps> = ({ id: employeeId, onClose }) => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToast();
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape" && !editOpen) onClose(); };
    window.addEventListener("keydown", handleEsc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "unset";
    };
  }, [onClose, editOpen]);

  const { data: employee, isLoading: loadingEmp } = useQuery({
    queryKey: ["employee", employeeId],
    queryFn: () => api.employees.get(employeeId),
  });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"],         queryFn: api.departments.list });
  const { data: histories   = [] } = useQuery({ queryKey: ["trainingHistories"],   queryFn: api.trainingHistories.list });
  const { data: trainings   = [] } = useQuery({ queryKey: ["trainings"],           queryFn: api.trainings.list });
  const { data: assignments = [] } = useQuery({ queryKey: ["trainingAssignments"], queryFn: api.trainingAssignments.list });
  const { data: programProgress = [] } = useQuery({ queryKey: ["programProgress"], queryFn: api.programProgress.list });
  const { data: programs    = [] } = useQuery({ queryKey: ["recurringPrograms"],   queryFn: api.recurringPrograms.list });

  const { mutateAsync: saveEmployee } = useMutation({
    mutationFn: (updated: Employee) => api.employees.update(employeeId, updated),
    onSuccess: (_data, variables) => {
      qc.setQueryData<Employee[]>(["employees"], (old) =>
        old?.map(e => e.id === employeeId ? { ...e, ...variables, id: employeeId } : e)
      );
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["employee", employeeId] });
      qc.invalidateQueries({ queryKey: ["program-progress"] });
      qc.invalidateQueries({ queryKey: ["programProgress"] });
      toast.success(t("employees.profileUpdated"));
    },
    onError: (err: any) => toast.error(t("employees.updateFailed"), { description: err.message }),
  });

  const empHistories = useMemo(() =>
    histories
      .filter(h => h.employee_id === employeeId)
      .map(h => {
        const assignment = assignments.find(a => a.id === h.assignment_id);
        const training   = trainings.find(tr => tr.id === assignment?.training_id);
        return { ...h, training };
      })
      .sort((a, b) => (b.completion_date || "").localeCompare(a.completion_date || "")),
    [histories, assignments, trainings, employeeId]
  );

  const empProgress = useMemo(() =>
    programProgress
      .filter(p => p.employee_id === employeeId)
      .map(p => ({ ...p, program: programs.find(pr => pr.id === p.program_id) }))
      .sort((a, b) =>
        PROGRAM_STATUS_ORDER[getProgramStatus(a.expiry_date)] -
        PROGRAM_STATUS_ORDER[getProgramStatus(b.expiry_date)]
      ),
    [programProgress, programs, employeeId]
  );

  const deptName = useMemo(() => {
    if (!employee?.department_id) return t("employees.unassigned");
    return departments.find(d => d.id === employee.department_id)?.name || t("employees.unknown");
  }, [departments, employee, t]);

  if (loadingEmp || !employee) {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", inset: 0, background: "rgba(16,14,12,0.4)", backdropFilter: "blur(8px)" }} />
        <div className="hify-glass" style={{ padding: 40, borderRadius: 24, textAlign: "center", zIndex: 1 }}>
          <Loader2 className="animate-spin" size={32} style={{ color: T.primary, margin: "0 auto 16px" }} />
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>{t("employees.loadingProfile")}</div>
        </div>
      </div>
    );
  }

  const gradeCfg = GRADE_CONFIG[employee.grade?.toLowerCase() || ""] || GRADE_CONFIG.execution;
  const isATE    = employee.ate_status !== "none";
  const hasPersonalInfo = !!(
    employee.sub_department || employee.metadata?.job_title ||
    employee.metadata?.birth_date || employee.metadata?.diploma || employee.start_date
  );

  return (
    <>
      <div style={{ position: "fixed", inset: 0, zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", padding: "32px 24px" }}>
        <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(16,14,12,0.3)", backdropFilter: "blur(6px)" }} />

        <div
          className="hify-glass"
          style={{
            position: "relative", width: "100%", maxWidth: 1100, height: "88vh",
            borderRadius: 32, boxShadow: "0 40px 100px -20px rgba(0,0,0,0.25)",
            overflow: "hidden", display: "flex", flexDirection: "column",
            animation: "modalFadeIn 300ms cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          {/* ── HEADER ─────────────────────────────────────────── */}
          <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 20, padding: "22px 32px", borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
            <div style={{
              width: 52, height: 52, borderRadius: 16, flexShrink: 0,
              background: gradeCfg.avatarBg, color: gradeCfg.color,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 20, fontWeight: 800, fontFamily: serif,
              border: `2px solid ${gradeCfg.border}`,
            }}>
              {employee.name.charAt(0)}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                <span style={{ padding: "2px 8px", background: gradeCfg.avatarBg, color: gradeCfg.color, borderRadius: 5, fontSize: 9, fontWeight: 900, fontFamily: mono, textTransform: "uppercase" }}>
                  {t(`employees.${gradeCfg.labelKey as any}`)}
                </span>
                {employee.ate_status === "active" && (
                  <span style={{ padding: "2px 8px", background: "rgba(34,197,94,0.1)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 5, fontSize: 9, fontWeight: 900, fontFamily: mono, textTransform: "uppercase" }}>
                    {t("employees.ateCertified")}
                  </span>
                )}
                {employee.ate_status === "inactive" && (
                  <span style={{ padding: "2px 8px", background: "#fef3c7", color: "#f59e0b", border: "1px solid #fcd34d", borderRadius: 5, fontSize: 9, fontWeight: 900, fontFamily: mono, textTransform: "uppercase" }}>
                    {t("employees.inactive")} ATE
                  </span>
                )}
                <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, opacity: 0.5 }}>
                  {t("employees.ref")}-{String(employee.id).padStart(4, "0")}
                </span>
              </div>
              <h1 style={{ fontFamily: serif, fontSize: 34, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>
                {employee.name}
              </h1>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 5, fontSize: 13, color: T.muted }}>
                <Briefcase size={13} />
                <span>{employee.metadata?.job_title || employee.speciality || t("employees.aviationSpecialist")}</span>
                <span style={{ opacity: 0.4 }}>·</span>
                <span>{deptName}</span>
                {employee.sub_department && (
                  <><span style={{ opacity: 0.4 }}>/</span><span style={{ opacity: 0.6 }}>{employee.sub_department}</span></>
                )}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <button
                onClick={() => setEditOpen(true)}
                title={t("employees.edit")}
                style={{ width: 38, height: 38, borderRadius: 11, border: `1px solid ${T.border}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.primary }}
              >
                <Edit2 size={16} />
              </button>
              <button
                onClick={onClose}
                style={{ width: 38, height: 38, borderRadius: 11, border: `1px solid ${T.border}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* ── BODY ───────────────────────────────────────────── */}
          <div style={{ flex: 1, display: "flex", overflow: "hidden", minHeight: 0 }}>

            {/* LEFT SIDEBAR */}
            <div
              className="custom-scrollbar"
              style={{ width: 292, flexShrink: 0, overflowY: "auto", borderRight: "1px solid rgba(0,0,0,0.05)", padding: "24px 20px", display: "flex", flexDirection: "column", gap: 14 }}
            >
              {/* KPI stats */}
              <div style={{ padding: "18px 18px 20px", background: "rgba(0,0,0,0.02)", borderRadius: 18, border: "1px solid rgba(0,0,0,0.04)" }}>
                <StatRow icon={<GraduationCap size={14} />} label={t("employees.stages")} value={String(empHistories.length)} />
                <StatRow icon={<ShieldCheck size={14} />}   label={t("employees.cert")}   value={employee.ate_status === "active" ? "ATE" : "STD"} />
                <StatRow
                  icon={<TrendingUp size={14} />}
                  label={t("employees.tenure")}
                  value={employee.start_date ? `${new Date().getFullYear() - new Date(employee.start_date).getFullYear()}${t("employees.years")}` : "—"}
                  last
                />
              </div>

              {/* Personal info */}
              {hasPersonalInfo && (
                <div style={{ padding: "18px 18px 20px", background: "rgba(0,0,0,0.02)", borderRadius: 18, border: "1px solid rgba(0,0,0,0.04)" }}>
                  <div style={sectionLabel}>{t("employees.personalInfo")}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {employee.metadata?.job_title    && <InfoRow label={t("employees.position")}     value={employee.metadata.job_title} />}
                    {employee.sub_department         && <InfoRow label={t("employees.subDepartment")} value={employee.sub_department} />}
                    {employee.start_date             && <InfoRow label={t("employees.entryDate")}     value={new Date(employee.start_date).toLocaleDateString("fr-DZ")} />}
                    {employee.metadata?.birth_date   && <InfoRow label={t("employees.birthDate")}     value={new Date(employee.metadata.birth_date).toLocaleDateString("fr-DZ")} />}
                    {employee.metadata?.diploma      && <InfoRow label={t("employees.diploma")}       value={employee.metadata.diploma} />}
                    {employee.metadata?.diploma_date && <InfoRow label={t("employees.diplomaDate")}   value={new Date(employee.metadata.diploma_date).toLocaleDateString("fr-DZ")} />}
                  </div>
                </div>
              )}

              {/* ATE progress */}
              {isATE && empProgress.length > 0 && (
                <div style={{ padding: "18px 18px 20px", background: "rgba(0,0,0,0.02)", borderRadius: 18, border: "1px solid rgba(0,0,0,0.04)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 14 }}>
                    <Activity size={14} style={{ color: T.primary }} />
                    <span style={{ ...sectionLabel, marginBottom: 0 }}>{t("employees.atePerformance")}</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {empProgress.map((p, i) => {
                      const sc = PROGRAM_STATUS_CONFIG[getProgramStatus(p.expiry_date)];
                      return (
                        <div
                          key={i}
                          style={{ padding: "11px 13px", background: sc.bg, borderRadius: 12, border: `1px solid ${sc.border}` }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.program?.name}</span>
                            <span style={{ fontFamily: mono, fontSize: 8, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.06em", color: sc.color, flexShrink: 0 }}>
                              {t(`employees.${sc.labelKey as any}`)}
                            </span>
                          </div>
                          {p.expiry_date && (
                            <div style={{ fontSize: 9, color: T.muted, marginTop: 5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                              {t("employees.expires")} {new Date(p.expiry_date).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: Training History */}
            <div
              className="custom-scrollbar"
              style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
                <GraduationCap size={17} style={{ color: T.primary }} />
                <span style={{ fontSize: 11, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.12em", fontFamily: mono }}>
                  {t("employees.trainingHistory")}
                </span>
                <span style={{ marginLeft: "auto", fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.muted, background: "rgba(0,0,0,0.05)", padding: "2px 9px", borderRadius: 6 }}>
                  {empHistories.length}
                </span>
              </div>

              {empHistories.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {empHistories.map((h, i) => {
                    const oc = OUTCOME_CONFIG[h.outcome as keyof typeof OUTCOME_CONFIG] || OUTCOME_CONFIG.partial;
                    const OutcomeIcon = oc.icon;
                    return (
                      <div
                        key={i}
                        style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 16px", background: "rgba(0,0,0,0.02)", borderRadius: 14, border: "1px solid rgba(0,0,0,0.04)" }}
                      >
                        <div style={{ width: 32, height: 32, borderRadius: 9, flexShrink: 0, background: oc.bg, color: oc.color, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${oc.border}` }}>
                          <OutcomeIcon size={15} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {h.training?.title || t("employees.unknownTraining")}
                          </div>
                          <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>
                            {h.completion_date ? new Date(h.completion_date).toLocaleDateString("fr-DZ") : t("employees.inProgress")}
                          </div>
                        </div>
                        <span style={{ fontSize: 9, fontWeight: 900, textTransform: "uppercase", color: oc.color, flexShrink: 0, letterSpacing: "0.06em" }}>
                          {t(`employees.${oc.labelKey as any}`)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 40px", border: `1px dashed ${T.border}`, borderRadius: 20, opacity: 0.6 }}>
                  <GraduationCap size={36} style={{ color: T.muted, marginBottom: 14, opacity: 0.4 }} />
                  <p style={{ fontFamily: serif, fontSize: 16, color: T.muted, margin: 0 }}>
                    {t("employees.noTrainingRecords")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <style>{`
          .custom-scrollbar::-webkit-scrollbar { width: 4px; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 10px; }
          @keyframes modalFadeIn {
            from { opacity: 0; transform: scale(0.96) translateY(10px); }
            to   { opacity: 1; transform: scale(1)    translateY(0);     }
          }
        `}</style>
      </div>

      {editOpen && (
        <EmployeeFormDialog
          mode="edit"
          initial={employee}
          departments={departments}
          onClose={() => setEditOpen(false)}
          onSaved={async (data) => {
            const wasNone = employee.ate_status === "none";
            const becomingAte = data.ate_status === "active" || data.ate_status === "inactive";

            await saveEmployee({
              ...employee,
              name:          data.name,
              grade:         data.grade,
              department_id: data.department_id,
              sub_department:data.sub_department || undefined,
              speciality:    data.speciality    || undefined,
              ate_status:    data.ate_status,
              start_date:    data.start_date    || undefined,
              is_active:     data.is_active,
              metadata: {
                job_title:    data.metadata.job_title    || undefined,
                birth_date:   data.metadata.birth_date   || undefined,
                diploma:      data.metadata.diploma      || undefined,
                diploma_date: data.metadata.diploma_date || undefined,
              },
            });

            // When ate_status transitions from "none" → "active"/"inactive",
            // seed ProgramProgress for every RecurringProgram so the employee
            // appears in the ATE matrix immediately.
            if (wasNone && becomingAte && programs.length > 0) {
              const existingProgIds = new Set(
                programProgress
                  .filter(p => p.employee_id === employeeId)
                  .map(p => p.program_id)
              );

              const entryDate = data.start_date
                ? new Date(data.start_date)
                : new Date();

              await Promise.all(
                programs
                  .filter(prog => !existingProgIds.has(prog.id!))
                  .map(prog => {
                    const months = prog.recurrence_months || 36;
                    const expiry = new Date(entryDate);
                    expiry.setMonth(expiry.getMonth() + months);

                    return api.programProgress.create({
                      employee_id: employeeId,
                      program_id:  prog.id!,
                      is_current:  false,
                      expiry_date: expiry.toISOString(),
                      hours_count: 0,
                    });
                  })
              );

              qc.invalidateQueries({ queryKey: ["program-progress"] });
              qc.invalidateQueries({ queryKey: ["programProgress"] });
            }

            setEditOpen(false);
          }}
        />
      )}
    </>
  );
};

// ── Sub-components ─────────────────────────────────────────────────────────────

const StatRow: React.FC<{ icon: React.ReactNode; label: string; value: string; last?: boolean }> = ({ icon, label, value, last }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 4px", borderBottom: last ? "none" : "1px solid rgba(0,0,0,0.05)" }}>
    <span style={{ color: T.muted, opacity: 0.6, flexShrink: 0 }}>{icon}</span>
    <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: T.muted, flex: 1 }}>{label}</span>
    <span style={{ fontFamily: mono, fontSize: 15, fontWeight: 700, color: T.ink }}>{value}</span>
  </div>
);

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, textTransform: "uppercase", color: T.muted, letterSpacing: "0.08em", marginBottom: 3, opacity: 0.7 }}>{label}</div>
    <div style={{ fontSize: 12, fontWeight: 600, color: T.ink }}>{value}</div>
  </div>
);

export default EmployeeDetailPanel;
