import React, { useMemo, useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  GraduationCap, Activity,
  ShieldCheck, Loader2, CheckCircle2,
  XCircle, AlertCircle, X, Briefcase, TrendingUp, Edit2, Check, RotateCcw, User
} from "lucide-react";
import { useTranslation } from "l_i18n";
import { api } from "../../lib/api";
import { T, serif, mono, sans } from "../../lib/tokens";
import { useToast } from "../../components/ui/toast-tsx";
import type { Grade, AteStatus, Employee } from "@hify/shared";

interface EmployeeDetailPanelProps {
  id: number;
  onClose: () => void;
}

const GRADE_CONFIG: Record<string, { color: string; avatarBg: string; border: string; labelKey: string }> = {
  cadre:     { color: "#3b82f6", avatarBg: "#dbeafe", border: "#93c5fd", labelKey: "cadre" },
  maitrise:  { color: "#10b981", avatarBg: "#d1fae5", border: "#6ee7b7", labelKey: "maitrise" },
  execution: { color: "#f59e0b", avatarBg: "#fef3c7", border: "#fcd34d", labelKey: "execution" },
};

const OUTCOME_CONFIG = {
  completed: { color: "#22c55e", bg: "rgba(34,197,94,0.05)", border: "rgba(34,197,94,0.2)", icon: CheckCircle2, labelKey: "statusCompleted" },
  absent:    { color: "#ef4444", bg: "rgba(239,68,68,0.05)", border: "rgba(239,68,68,0.2)", icon: XCircle,      labelKey: "statusAbsent"   },
  partial:   { color: "#f59e0b", bg: "rgba(245,158,11,0.05)", border: "rgba(245,158,11,0.2)", icon: AlertCircle,  labelKey: "statusPartial"  },
};

const EmployeeDetailPanel: React.FC<EmployeeDetailPanelProps> = ({ id: employeeId, onClose }) => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<Employee | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape" && !isEditing) onClose(); };
    window.addEventListener("keydown", handleEsc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "unset";
    };
  }, [onClose, isEditing]);

  const { data: employee, isLoading: loadingEmp } = useQuery({
    queryKey: ["employee", employeeId],
    queryFn: () => api.employees.get(employeeId),
  });

  const { data: departments = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const { data: histories = [] } = useQuery({
    queryKey: ["trainingHistories"],
    queryFn: api.trainingHistories.list,
  });

  const { data: trainings = [] } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.trainings.list,
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["trainingAssignments"],
    queryFn: api.trainingAssignments.list,
  });

  const { data: programProgress = [] } = useQuery({
    queryKey: ["programProgress"],
    queryFn: api.programProgress.list,
  });

  const { data: programs = [] } = useQuery({
    queryKey: ["recurringPrograms"],
    queryFn: api.recurringPrograms.list,
  });

  useEffect(() => {
    if (employee) {
      setForm({ ...employee });
    }
  }, [employee]);

  const { mutate: handleSave, isPending: isSaving } = useMutation({
    mutationFn: () => {
      if (!form) throw new Error("No form data");
      return api.employees.update(employeeId, form);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["employee", employeeId] });
      toast.success(t("employees.profileUpdated"));
      setIsEditing(false);
    },
    onError: (err: any) => toast.error(t("employees.updateFailed"), { description: err.message })
  });

  const empHistories = useMemo(() => {
    return histories
      .filter(h => h.employee_id === employeeId)
      .map(h => {
        const assignment = assignments.find(a => a.id === h.assignment_id);
        const training = trainings.find(t => t.id === assignment?.training_id);
        return { ...h, training };
      })
      .sort((a, b) => (b.completion_date || "").localeCompare(a.completion_date || ""));
  }, [histories, assignments, trainings, employeeId]);

  const empProgress = useMemo(() => {
    return programProgress
      .filter(p => p.employee_id === employeeId)
      .map(p => ({ ...p, program: programs.find(pr => pr.id === p.program_id) }));
  }, [programProgress, programs, employeeId]);

  const deptName = useMemo(() => {
    if (!employee?.department_id) return t("employees.unassigned");
    return departments.find(d => d.id === employee.department_id)?.name || t("employees.unknown");
  }, [departments, employee, t]);

  if (loadingEmp || !employee || !form) {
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

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", padding: "80px 16px 24px" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(16,14,12,0.3)", backdropFilter: "blur(6px)" }} />
      
      <div 
        className="hify-glass"
        style={{ 
          position: "relative", width: "100%", maxWidth: 1100, height: "80vh", 
          borderRadius: 32, boxShadow: "0 40px 100px -20px rgba(0,0,0,0.25)", 
          overflow: "hidden", display: "flex", flexDirection: "column",
          animation: "modalFadeIn 300ms cubic-bezier(0.22,1,0.36,1)"
        }}
      >
        <div style={{ flex: 1, padding: "40px", display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 40, gap: 32, flexShrink: 0 }}>
            <div style={{ display: "flex", gap: 24, alignItems: "center", flex: 1 }}>
              <div style={{ 
                width: 80, height: 80, borderRadius: 24, 
                background: isEditing ? "rgba(0,0,0,0.03)" : gradeCfg.avatarBg, 
                color: isEditing ? T.muted : gradeCfg.color, 
                display: "flex", alignItems: "center", justifyContent: "center", 
                fontSize: 32, fontWeight: 800, fontFamily: serif, 
                border: isEditing ? `2px dashed ${T.border}` : `2px solid ${gradeCfg.border}`,
                transition: "all 300ms",
                flexShrink: 0
              }}>
                {isEditing ? <User size={32} /> : employee.name.charAt(0)}
              </div>
              <div style={{ flex: 1 }}>
                {isEditing ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <input 
                      value={form.name} 
                      onChange={e => setForm(f => f ? ({ ...f, name: e.target.value }) : null)}
                      placeholder={t("employees.agentIdentity")}
                      style={{ 
                        fontFamily: serif, fontSize: 32, fontWeight: 400, border: "none", 
                        background: "rgba(0,0,0,0.04)", borderRadius: 12, padding: "4px 12px", 
                        width: "100%", color: T.ink, outline: "none", borderBottom: `2px solid ${T.primary}`
                      }}
                    />
                    <div style={{ display: "flex", gap: 8 }}>
                       <input 
                        value={form.speciality || ""} 
                        onChange={e => setForm(f => f ? ({ ...f, speciality: e.target.value }) : null)}
                        placeholder={t("employees.specialtyPlaceholder")}
                        style={{ 
                          flex: 1, fontFamily: sans, fontSize: 13, border: "none", 
                          background: "rgba(0,0,0,0.04)", borderRadius: 8, padding: "6px 12px", 
                          color: T.muted, outline: "none"
                        }}
                      />
                      <select 
                        value={form.department_id || 0}
                        onChange={e => setForm(f => f ? ({ ...f, department_id: Number(e.target.value) }) : null)}
                        style={{ 
                          fontFamily: mono, fontSize: 11, border: "none", 
                          background: "rgba(0,0,0,0.06)", borderRadius: 8, padding: "0 10px", 
                          color: T.ink, outline: "none", fontWeight: 700, height: 32
                        }}
                      >
                        <option value={0}>{t("employees.unassigned")}</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                      <span style={{ padding: "3px 8px", background: gradeCfg.avatarBg, color: gradeCfg.color, borderRadius: 6, fontSize: 9, fontWeight: 900, fontFamily: mono, textTransform: "uppercase" }}>{t(`employees.${gradeCfg.labelKey as any}`)}</span>
                      {employee.ate_status === "active" && <span style={{ padding: "3px 8px", background: "rgba(34,197,94,0.1)", color: "#22c55e", borderRadius: 6, fontSize: 9, fontWeight: 900, fontFamily: mono, textTransform: "uppercase" }}>{t("employees.ateCertified")}</span>}
                      <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, letterSpacing: "0.1em" }}>{t("employees.ref")}-{String(employee.id).padStart(4,'0')}</span>
                    </div>
                    <h1 style={{ fontFamily: serif, fontSize: 48, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>{employee.name}</h1>
                    <div style={{ fontSize: 14, color: T.muted, marginTop: 6, display: "flex", alignItems: "center", gap: 8 }}>
                      <Briefcase size={14} />
                      {employee.metadata?.job_title || employee.speciality || t("employees.aviationSpecialist")}
                      {" · "}{deptName}
                      {employee.sub_department && <span style={{ opacity: 0.6 }}>/ {employee.sub_department}</span>}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, flexShrink: 0 }}>
              {isEditing ? (
                <>
                  <button 
                    onClick={() => {
                       setIsEditing(false);
                       setForm({ ...employee });
                    }} 
                    style={{ height: 44, padding: "0 20px", borderRadius: 12, border: `1px solid ${T.border}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, color: T.muted, fontFamily: mono, fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}
                  >
                    <RotateCcw size={16} /> {t("employees.cancel")}
                  </button>
                  <button 
                    onClick={() => handleSave()}
                    disabled={isSaving}
                    style={{ height: 44, padding: "0 24px", borderRadius: 12, border: "none", background: T.primary, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, color: "#fff", fontFamily: mono, fontSize: 11, fontWeight: 700, textTransform: "uppercase", boxShadow: `0 8px 20px ${T.primary}33` }}
                  >
                    {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />} {t("employees.saveChanges")}
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => setIsEditing(true)} 
                  style={{ width: 44, height: 44, borderRadius: 12, border: `1px solid ${T.border}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.primary, transition: "all 200ms" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "rgba(227,18,30,0.04)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "#fff")}
                >
                  <Edit2 size={20} />
                </button>
              )}
              <button onClick={onClose} style={{ width: 44, height: 44, borderRadius: 12, border: `1px solid ${T.border}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, flexShrink: 0 }}><X size={24} /></button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: employee.ate_status !== "none" ? '1.5fr 1fr' : '1fr', gap: 32, flex: 1, minHeight: 0 }}>
            {/* Left Column: History & Stats */}
            <div style={{ display: "flex", flexDirection: "column", gap: 32, overflowY: "auto", paddingRight: 12 }} className="custom-scrollbar">
              
              {isEditing && (
                <div className="hify-glass" style={{ padding: 32, borderRadius: 24, border: `1px solid ${T.primary}22`, background: "rgba(227,18,30,0.01)" }}>
                   <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
                    <Edit2 size={20} style={{ color: T.primary }} />
                    <span style={{ fontSize: 11, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>{t("employees.classificationStatus")}</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

                    {/* Extra identity fields */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      {([
                        { labelKey: "jobTitle", val: form.metadata?.job_title ?? "", key: "job_title" },
                        { labelKey: "subDepartment", val: form.sub_department ?? "", key: "sub_department" },
                        { labelKey: "entryDate", val: form.start_date ?? "", key: "start_date", type: "date" },
                        { labelKey: "birthDate", val: form.metadata?.birth_date ?? "", key: "birth_date", type: "date" },
                        { labelKey: "diploma", val: form.metadata?.diploma ?? "", key: "diploma" },
                        { labelKey: "diplomaDate", val: form.metadata?.diploma_date ?? "", key: "diploma_date", type: "date" },
                      ] as const).map(({ labelKey, val, key, type }) => (
                        <div key={key}>
                          <label style={{ display: "block", fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", color: T.muted, marginBottom: 6 }}>{t(`employees.${labelKey}`)}</label>
                          <input
                            type={type ?? "text"}
                            value={val}
                            onChange={e => {
                              const v = e.target.value;
                              if (key === "sub_department") {
                                setForm(f => f ? ({ ...f, sub_department: v }) : null);
                              } else if (key === "start_date") {
                                setForm(f => f ? ({ ...f, start_date: v }) : null);
                              } else {
                                setForm(f => f ? ({ ...f, metadata: { ...f.metadata, [key]: v } }) : null);
                              }
                            }}
                            style={{ width: "100%", fontFamily: sans, fontSize: 12, border: "none", background: "rgba(0,0,0,0.04)", borderRadius: 8, padding: "6px 10px", color: T.ink, outline: "none", boxSizing: "border-box" }}
                          />
                        </div>
                      ))}
                    </div>

                    <div>
                      <label style={{ display: "block", fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", color: T.muted, marginBottom: 12 }}>{t("employees.gradeClassification")}</label>
                      <div style={{ display: "flex", gap: 6, background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14 }}>
                        {(["cadre", "maitrise", "execution"] as Grade[]).map(g => (
                          <button
                            key={g}
                            onClick={() => setForm(f => f ? ({ ...f, grade: g }) : null)}
                            style={{ 
                              flex: 1, height: 36, borderRadius: 10, border: "none", cursor: "pointer",
                              fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase",
                              background: form.grade === g ? "#fff" : "transparent",
                              color: form.grade === g ? T.primary : T.muted,
                              boxShadow: form.grade === g ? "0 4px 10px rgba(0,0,0,0.08)" : "none",
                              transition: "all 200ms"
                            }}
                          >
                            {t(`employees.${g as any}`)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label style={{ display: "block", fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", color: T.muted, marginBottom: 12 }}>{t("employees.ateStatus")}</label>
                      <div style={{ display: "flex", gap: 6, background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14 }}>
                        {(["none", "active", "inactive"] as AteStatus[]).map(s => (
                          <button
                            key={s}
                            onClick={() => setForm(f => f ? ({ ...f, ate_status: s }) : null)}
                            style={{ 
                              flex: 1, height: 36, borderRadius: 10, border: "none", cursor: "pointer",
                              fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase",
                              background: form.ate_status === s ? "#fff" : "transparent",
                              color: form.ate_status === s ? (s === "active" ? "#22c55e" : T.primary) : T.muted,
                              boxShadow: form.ate_status === s ? "0 4px 10px rgba(0,0,0,0.08)" : "none",
                              transition: "all 200ms"
                            }}
                          >
                            {t(`employees.${s as any}`)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Training History */}
              <div className="hify-glass" style={{ padding: 32, borderRadius: 24, border: "1px solid rgba(0,0,0,0.04)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
                  <GraduationCap size={20} style={{ color: T.primary }} />
                  <span style={{ fontSize: 11, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>{t("employees.trainingHistory")}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {empHistories.length > 0 ? empHistories.map((h, i) => {
                    const oc = OUTCOME_CONFIG[h.outcome as keyof typeof OUTCOME_CONFIG] || OUTCOME_CONFIG.partial;
                    const OutcomeIcon = oc.icon;
                    return (
                      <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px", background: "rgba(0,0,0,0.02)", borderRadius: 16 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                          <div style={{ width: 36, height: 36, borderRadius: 10, background: oc.bg, color: oc.color, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${oc.border}` }}>
                            <OutcomeIcon size={18} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14, color: T.ink }}>{h.training?.title || t("employees.unknownTraining")}</div>
                            <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{h.completion_date ? new Date(h.completion_date).toLocaleDateString("fr-DZ") : t("employees.inProgress")}</div>
                          </div>
                        </div>
                        <span style={{ fontSize: 9, fontWeight: 900, textTransform: "uppercase", color: oc.color }}>{t(`employees.${oc.labelKey as any}`)}</span>
                      </div>
                    );
                  }) : (
                    <div style={{ padding: "40px", textAlign: "center", border: `1px dashed ${T.border}`, borderRadius: 16 }}>
                      <p style={{ fontFamily: serif, fontSize: 16, color: T.muted, margin: 0 }}>{t("employees.noTrainingRecords")}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Personal details */}
              {(employee.sub_department || employee.metadata?.job_title || employee.metadata?.birth_date || employee.metadata?.diploma || employee.start_date) && (
                <div className="hify-glass" style={{ padding: 24, borderRadius: 24, border: "1px solid rgba(0,0,0,0.04)" }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 16 }}>{t("employees.personalInfo")}</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {employee.metadata?.job_title && <InfoRow label={t("employees.position")} value={employee.metadata.job_title} />}
                    {employee.sub_department && <InfoRow label={t("employees.subDepartment")} value={employee.sub_department} />}
                    {employee.start_date && <InfoRow label={t("employees.entryDate")} value={new Date(employee.start_date).toLocaleDateString("fr-DZ")} />}
                    {employee.metadata?.birth_date && <InfoRow label={t("employees.birthDate")} value={new Date(employee.metadata.birth_date).toLocaleDateString("fr-DZ")} />}
                    {employee.metadata?.diploma && <InfoRow label={t("employees.diploma")} value={employee.metadata.diploma} />}
                    {employee.metadata?.diploma_date && <InfoRow label={t("employees.diplomaDate")} value={new Date(employee.metadata.diploma_date).toLocaleDateString("fr-DZ")} />}
                  </div>
                </div>
              )}

              {/* KPI Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
                <MiniKPI label={t("employees.stages")} value={String(empHistories.length)} icon={<GraduationCap size={16} />} />
                <MiniKPI label={t("employees.cert")} value={employee.ate_status === "active" ? "ATE" : "STD"} icon={<ShieldCheck size={16} />} />
                <MiniKPI label={t("employees.tenure")} value={employee.start_date ? String(new Date().getFullYear() - new Date(employee.start_date).getFullYear()) + t("employees.years") : "—"} icon={<TrendingUp size={16} />} />
              </div>
            </div>

            {/* Right Column: ATE & Progress — only for ATE employees */}
            {employee.ate_status !== "none" && (
              <div className="hify-glass" style={{ padding: 24, borderRadius: 24, border: "1px solid rgba(0,0,0,0.04)", display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24, flexShrink: 0 }}>
                  <Activity size={20} style={{ color: T.primary }} />
                  <h3 style={{ fontFamily: serif, fontSize: 22, margin: 0 }}>{t("employees.atePerformance")}</h3>
                </div>
                <div style={{ flex: 1, overflowY: "auto", paddingRight: 8 }} className="custom-scrollbar">
                  <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                    {empProgress.map((p, i) => {
                      const pct = Math.min(100, Math.round((p.hours_count / (p.program?.hours || 1)) * 100));
                      return (
                        <div key={i}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                            <span style={{ fontSize: 13, fontWeight: 700, color: T.ink }}>{p.program?.name}</span>
                            <span style={{ fontFamily: mono, fontSize: 11, color: T.primary, fontWeight: 700 }}>{p.hours_count}h / {p.program?.hours}h</span>
                          </div>
                          <div style={{ height: 6, background: "rgba(0,0,0,0.04)", borderRadius: 3, overflow: "hidden" }}>
                            <div style={{ width: `${pct}%`, height: "100%", background: pct >= 100 ? "#22c55e" : T.primary, borderRadius: 3, transition: "width 1.5s cubic-bezier(0.34, 1.56, 0.64, 1)" }} />
                          </div>
                          {p.expiry_date && <div style={{ fontSize: 9, color: T.muted, marginTop: 6, fontWeight: 700, textTransform: "uppercase" }}>{t("employees.expires")} {new Date(p.expiry_date).toLocaleDateString()}</div>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); borderRadius: 10px; }
        @keyframes modalFadeIn { from{opacity:0;transform:scale(0.96) translateY(10px)} to{opacity:1;transform:scale(1) translateY(0)} }
      `}</style>
    </div>
  );
};

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", color: T.muted, letterSpacing: "0.08em", marginBottom: 3 }}>{label}</div>
    <div style={{ fontSize: 13, fontWeight: 600, color: T.ink }}>{value}</div>
  </div>
);

const MiniKPI: React.FC<{ label: string; value: string; icon: React.ReactNode }> = ({ label, value, icon }) => (
  <div className="hify-glass" style={{ borderRadius: 20, padding: 20, display: "flex", flexDirection: "column", gap: 8, border: "1px solid rgba(0,0,0,0.03)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 6, color: T.muted }}>{icon}<span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: mono }}>{label}</span></div>
    <div style={{ fontSize: 24, fontWeight: 700, color: T.ink, fontFamily: mono, lineHeight: 1 }}>{value}</div>
  </div>
);

export default EmployeeDetailPanel;
