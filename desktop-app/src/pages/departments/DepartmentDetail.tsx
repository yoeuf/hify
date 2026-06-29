import React, { useMemo, useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  GraduationCap, TrendingUp, CircleDollarSign, Flame,
  Building2, UserCheck, Edit2, X, Check, ShieldCheck, Trash2,
} from "lucide-react";
import { useTranslation } from "l_i18n";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import { useCustomDepartments, updateDepartment, deleteDepartment } from "../../lib/departments";
import { useToast } from "../../components/ui/toast-tsx";
import EmployeeDetailPanel from "../employees/EmployeeDetail";
import { Money } from "../../components/ui/Money";

export interface DepartmentDetailPanelProps {
  id: string;
  onClose: () => void;
}

const GRADE_CFG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  cadre:     { color: "#3b82f6", bg: "#dbeafe", border: "#93c5fd", label: "Cadre"     },
  maitrise:  { color: "#10b981", bg: "#d1fae5", border: "#6ee7b7", label: "Maîtrise"  },
  execution: { color: "#f59e0b", bg: "#fef3c7", border: "#fcd34d", label: "Exécution" },
};

const STATUS_CFG: Record<string, { color: string; bg: string }> = {
  planned:     { color: "#f59e0b", bg: "rgba(245,158,11,0.08)"  },
  ongoing:     { color: "#3b82f6", bg: "rgba(59,130,246,0.08)"  },
  completed:   { color: "#22c55e", bg: "rgba(34,197,94,0.08)"   },
  reallocated: { color: "#9333ea", bg: "rgba(147,51,234,0.08)"  },
};

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

const sectionLabel: React.CSSProperties = {
  fontFamily: mono, fontSize: 9, fontWeight: 800,
  textTransform: "uppercase", color: T.muted, letterSpacing: "0.12em", marginBottom: 14,
};

const DepartmentDetailPanel: React.FC<DepartmentDetailPanelProps> = ({ id, onClose }) => {
  const { t } = useTranslation("departments");
  const customDepts = useCustomDepartments();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState<number | null>(null);
  const qc = useQueryClient();
  const toast = useToast();

  const isCustomId = useMemo(() => isNaN(Number(id)), [id]);

  const { data: apiDept, isLoading: loadingDept } = useQuery({
    queryKey: ["departments", id],
    queryFn: () => api.departments.get(Number(id)),
    enabled: !!id && !isCustomId,
  });

  const department = useMemo(() => {
    if (isCustomId) return customDepts.find(d => d.id === id);
    return apiDept;
  }, [id, isCustomId, customDepts, apiDept]);

  const { data: employees,   isLoading: loadingEmployees   } = useQuery({ queryKey: ["employees"],          queryFn: api.employees.list          });
  const { data: assignments, isLoading: loadingAssignments } = useQuery({ queryKey: ["trainingAssignments"], queryFn: api.trainingAssignments.list });
  const { data: trainings,   isLoading: loadingTrainings   } = useQuery({ queryKey: ["trainings"],           queryFn: api.trainings.list           });
  const { data: years } = useQuery({ queryKey: ["years"], queryFn: api.years.list });

  const [isSavingName, setIsSavingName] = useState(false);

  const handleEdit = () => { if (!department) return; setEditName(department.name); setIsEditing(true); };

  const handleSave = async () => {
    if (!editName.trim()) return;
    setIsSavingName(true);
    try {
      if (isCustomId) {
        updateDepartment(id, editName);
      } else {
        await api.departments.update(Number(id), { name: editName.trim() });
        qc.invalidateQueries({ queryKey: ["departments"] });
        qc.invalidateQueries({ queryKey: ["departments", id] });
      }
      setIsEditing(false);
    } catch {
      toast.error(t("unexpectedError"));
    } finally {
      setIsSavingName(false);
    }
  };

  const { mutate: performDelete, isPending: isDeleting } = useMutation({
    mutationFn: async () => {
      if (!id) return;
      if (isCustomId) deleteDepartment(id);
      else await api.departments.delete(Number(id));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["departments"] });
      toast.success(t("departmentRemoved"), { description: t("departmentRemovedDesc") });
      onClose();
    },
    onError: () => toast.error(t("cannotDelete"), { description: t("cannotDeleteDesc") }),
  });

  const handleDelete = () => {
    setDeleteDialogOpen(false);
    const numId = Number(id);
    if (employees?.some(e => e.department_id === numId) || assignments?.some(a => a.department_id === numId)) {
      toast.error(t("cannotDelete"), { description: t("cannotDeleteDesc") });
      return;
    }
    performDelete();
  };

  const activeYear = useMemo(() => years?.find(y => y.value === new Date().getFullYear()) || years?.[0], [years]);

  const stats = useMemo(() => {
    if (!id || !employees || !assignments || !trainings) return null;
    const deptEmployees  = employees.filter(e => String(e.department_id) === id);
    const deptAssignments = assignments.filter(a => String(a.department_id) === id && a.year_id === activeYear?.id);
    const trainingById = new Map(trainings.map(tr => [tr.id, tr]));

    const totalHeadcount    = deptEmployees.length;
    const ateActive         = deptEmployees.filter(e => e.ate_status === "active").length;
    const totalPlanned      = deptAssignments.length;
    const completed         = deptAssignments.filter(a => a.status === "completed").length;
    const planExecutionRate = totalPlanned > 0 ? (completed / totalPlanned) * 100 : 0;
    const internalCount     = deptAssignments.filter(a => trainingById.get(a.training_id)?.is_internal).length;
    const internalizationRatio = totalPlanned > 0 ? (internalCount / totalPlanned) * 100 : 0;
    const ongoingCount      = deptAssignments.filter(a => a.status === "ongoing").length;
    const plannedCount      = deptAssignments.filter(a => a.status === "planned").length;
    const consolidatedBudget = deptAssignments.reduce((s, a) => s + (a.budget_override || 0), 0);
    const usedBudget         = deptAssignments.filter(a => a.status === "completed").reduce((s, a) => s + (a.budget_override || 0), 0);
    const budgetBurnRate     = consolidatedBudget > 0 ? (usedBudget / consolidatedBudget) * 100 : 0;

    const gradeCounts = { cadre: 0, maitrise: 0, execution: 0 };
    deptEmployees.forEach(e => { if (e.grade in gradeCounts) gradeCounts[e.grade as keyof typeof gradeCounts]++; });

    return {
      deptEmployees, totalHeadcount, ateActive, planExecutionRate, internalizationRatio,
      ongoingCount, plannedCount, consolidatedBudget, usedBudget, budgetBurnRate, gradeCounts,
      recentAssignments: deptAssignments.map(a => ({ ...a, training: trainingById.get(a.training_id) })),
    };
  }, [id, employees, assignments, trainings, activeYear]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", h); document.body.style.overflow = "auto"; };
  }, [onClose]);

  if (loadingDept || loadingEmployees || loadingAssignments || loadingTrainings) {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.15)", backdropFilter: "blur(4px)" }} />
        <div className="hify-glass" style={{ position: "relative", padding: "32px 64px", borderRadius: 24, fontFamily: mono, color: T.primary, fontSize: 11, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          {t("loadingAnalytics")}
        </div>
      </div>
    );
  }

  if (!department) return null;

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
            animation: "deptModalIn 300ms cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          {/* ── HEADER ─────────────────────────────────────────── */}
          <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 18, padding: "20px 28px", borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: "rgba(227,18,30,0.06)", border: "1px solid rgba(227,18,30,0.12)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Building2 size={20} style={{ color: T.primary }} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              {isEditing ? (
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <input
                    autoFocus
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") setIsEditing(false); }}
                    style={{ fontFamily: serif, fontSize: 30, fontWeight: 400, color: T.ink, background: "transparent", border: "none", borderBottom: `2px solid ${T.primary}`, outline: "none", minWidth: 0, flex: 1, maxWidth: 500, lineHeight: 1.2 }}
                  />
                  <button
                    onClick={handleSave}
                    disabled={isSavingName}
                    style={{ width: 34, height: 34, borderRadius: 10, border: "none", background: T.primary, cursor: isSavingName ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", flexShrink: 0, opacity: isSavingName ? 0.7 : 1 }}
                  >
                    {isSavingName
                      ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 0.8s linear infinite" }}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                      : <Check size={16} />
                    }
                  </button>
                  <button
                    onClick={() => setIsEditing(false)}
                    style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${T.border}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, flexShrink: 0 }}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                    <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: T.muted, opacity: 0.5, textTransform: "uppercase", letterSpacing: "0.15em" }}>{t("departmentDetail")} · #{id}</span>
                  </div>
                  <h1 style={{ fontFamily: serif, fontSize: 30, lineHeight: 1, margin: 0, fontWeight: 400, color: T.ink }}>
                    {department.name.split(" ").slice(0, -1).join(" ")}{" "}
                    <span style={{ fontStyle: "italic", color: T.primary }}>{department.name.split(" ").pop()}</span>
                  </h1>
                </>
              )}
            </div>

            {!isEditing && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                <button
                  onClick={handleEdit}
                  style={{ width: 36, height: 36, borderRadius: 10, border: `1px solid ${T.border}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.primary }}
                >
                  <Edit2 size={15} />
                </button>
                <button
                  onClick={() => setDeleteDialogOpen(true)}
                  title={t("delete")}
                  style={{ width: 36, height: 36, borderRadius: 10, border: "1px solid #fca5a5", background: "#fff5f5", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#ef4444" }}
                >
                  <Trash2 size={16} />
                </button>
                <button
                  onClick={onClose}
                  style={{ width: 36, height: 36, borderRadius: 10, border: `1px solid ${T.border}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>

          {/* ── BODY ───────────────────────────────────────────── */}
          <div style={{ flex: 1, display: "flex", overflow: "hidden", minHeight: 0 }}>

            {/* LEFT: Analytics */}
            <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto", padding: "24px 24px 24px 28px", display: "flex", flexDirection: "column", gap: 16 }}>

              {/* Budget card */}
              <div style={{ padding: "22px 24px", background: "rgba(0,0,0,0.02)", borderRadius: 20, border: "1px solid rgba(0,0,0,0.04)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <CircleDollarSign size={15} style={{ color: T.primary }} />
                  <span style={sectionLabel}>{t("budgetExecution")}</span>
                  <span style={{ marginLeft: "auto", fontFamily: mono, fontSize: 22, fontWeight: 700, color: T.primary }}>{Math.round(stats?.budgetBurnRate || 0)}%</span>
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 14 }}>
                  <span style={{ fontFamily: serif, fontSize: 36, fontWeight: 400, color: T.ink, lineHeight: 1 }}><Money>{fmt(stats?.usedBudget || 0)}</Money></span>
                  <span style={{ fontSize: 14, color: T.muted, fontWeight: 600 }}>/ <Money>{fmt(stats?.consolidatedBudget || 0)} DA</Money></span>
                </div>
                <div style={{ height: 7, background: "rgba(0,0,0,0.05)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min(stats?.budgetBurnRate || 0, 100)}%`, background: `linear-gradient(90deg,${T.primary},#a11019)`, borderRadius: 4 }} />
                </div>
              </div>

              {/* KPI row */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
                <KpiCard icon={<TrendingUp size={15} />} label={t("execution")}  value={`${Math.round(stats?.planExecutionRate || 0)}%`} />
                <KpiCard icon={<UserCheck  size={15} />} label={t("ate")}      value={String(stats?.ateActive || 0)} />
                <KpiCard icon={<Flame      size={15} />} label={t("planned")}  value={String(stats?.plannedCount || 0)} />
              </div>

              {/* Training sessions */}
              <div style={{ padding: "20px 22px", background: "rgba(0,0,0,0.02)", borderRadius: 20, border: "1px solid rgba(0,0,0,0.04)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <GraduationCap size={15} style={{ color: T.primary }} />
                  <span style={sectionLabel}>{t("trainingSessions")}</span>
                  <span style={{ marginLeft: "auto", fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.muted, background: "rgba(0,0,0,0.05)", padding: "2px 8px", borderRadius: 6 }}>
                    {stats?.recentAssignments.length ?? 0}
                  </span>
                </div>

                {(stats?.recentAssignments.length ?? 0) > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                    {stats!.recentAssignments.map((a, i) => {
                      const sc = STATUS_CFG[a.status] || STATUS_CFG.planned;
                      return (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 14px", background: "#fff", borderRadius: 12, border: "1px solid rgba(0,0,0,0.04)" }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {a.training?.title || t("training")}
                            </div>
                            {a.budget_override != null && a.budget_override > 0 && (
                              <div style={{ fontSize: 10, color: T.muted, marginTop: 2, fontFamily: mono, fontWeight: 600 }}>
                                <Money>{fmt(a.budget_override)} DA</Money>
                              </div>
                            )}
                          </div>
                          <span style={{ fontSize: 9, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.08em", color: sc.color, background: sc.bg, padding: "3px 8px", borderRadius: 6, flexShrink: 0 }}>
                            {t(a.status as any) || a.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ padding: "32px", textAlign: "center", border: `1px dashed ${T.border}`, borderRadius: 14, opacity: 0.5 }}>
                    <p style={{ fontFamily: serif, fontSize: 14, color: T.muted, margin: 0 }}>{t("noTrainingSessions")}</p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Personnel */}
            <div className="custom-scrollbar" style={{ width: 280, flexShrink: 0, overflowY: "auto", borderLeft: "1px solid rgba(0,0,0,0.05)", padding: "24px 18px", display: "flex", flexDirection: "column", gap: 14 }}>

              {/* Headcount + grade breakdown */}
              <div style={{ padding: "18px 18px 20px", background: "rgba(0,0,0,0.02)", borderRadius: 18, border: "1px solid rgba(0,0,0,0.04)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
                  <span style={sectionLabel}>{t("headcount")}</span>
                  <span style={{ fontFamily: mono, fontSize: 22, fontWeight: 700, color: T.ink }}>{stats?.totalHeadcount ?? 0}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {(["cadre", "maitrise", "execution"] as const).map(g => {
                    const cfg = GRADE_CFG[g];
                    const count = stats?.gradeCounts[g] ?? 0;
                    const pct   = stats?.totalHeadcount ? Math.round((count / stats.totalHeadcount) * 100) : 0;
                    return (
                      <div key={g}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <div style={{ width: 7, height: 7, borderRadius: "50%", background: cfg.color }} />
                            <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", color: T.muted, letterSpacing: "0.06em" }}>{cfg.label}</span>
                          </div>
                          <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: T.ink }}>{count}</span>
                        </div>
                        <div style={{ height: 3, background: "rgba(0,0,0,0.06)", borderRadius: 2, overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${pct}%`, background: cfg.color, borderRadius: 2 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {(stats?.ateActive ?? 0) > 0 && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(0,0,0,0.05)", display: "flex", alignItems: "center", gap: 7 }}>
                    <ShieldCheck size={12} style={{ color: "#22c55e" }} />
                    <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", color: "#22c55e", letterSpacing: "0.06em" }}>{stats!.ateActive} {t("ate")}</span>
                  </div>
                )}
              </div>

              {/* Employee list */}
              <div style={{ padding: "18px 18px 20px", background: "rgba(0,0,0,0.02)", borderRadius: 18, border: "1px solid rgba(0,0,0,0.04)" }}>
                <div style={sectionLabel}>{t("personnel")}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {(stats?.deptEmployees ?? []).map(emp => {
                    const gc = GRADE_CFG[emp.grade?.toLowerCase() || ""] || GRADE_CFG.execution;
                    return (
                      <button
                        key={emp.id}
                        onClick={() => emp.id !== undefined && setSelectedEmpId(emp.id)}
                        style={{
                          display: "flex", alignItems: "center", gap: 10,
                          padding: "10px 12px", background: "#fff", borderRadius: 12,
                          border: "1px solid rgba(0,0,0,0.04)", cursor: "pointer",
                          textAlign: "left", width: "100%", transition: "box-shadow 150ms",
                        }}
                        className="hover:shadow-md"
                      >
                        <div style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, background: gc.bg, color: gc.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, fontFamily: serif, border: `1px solid ${gc.border}` }}>
                          {emp.name.charAt(0)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{emp.name}</div>
                          <div style={{ fontSize: 9, fontWeight: 800, textTransform: "uppercase", color: gc.color, fontFamily: mono, letterSpacing: "0.06em", marginTop: 1 }}>{gc.label}</div>
                        </div>
                        {emp.ate_status === "active" && (
                          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e", flexShrink: 0, boxShadow: "0 0 6px #22c55e" }} />
                        )}
                        {emp.ate_status === "inactive" && (
                          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#f59e0b", flexShrink: 0 }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <DeleteConfirmDialog
          open={deleteDialogOpen}
          onClose={() => setDeleteDialogOpen(false)}
          onConfirm={handleDelete}
          title={t("deleteDepartment")}
          description={t("deleteConfirm").replace("{name}", department.name)}
          confirmLabel={t("delete")}
          loading={isDeleting}
        />
      </div>

      {selectedEmpId !== null && (
        <EmployeeDetailPanel id={selectedEmpId} onClose={() => setSelectedEmpId(null)} />
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 10px; }
        @keyframes deptModalIn {
          from { opacity: 0; transform: scale(0.96) translateY(10px); }
          to   { opacity: 1; transform: scale(1)    translateY(0);     }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
};

// ── Sub-components ─────────────────────────────────────────────────────────────

const KpiCard: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div style={{ padding: "16px 18px", background: "rgba(0,0,0,0.02)", borderRadius: 16, border: "1px solid rgba(0,0,0,0.04)", display: "flex", flexDirection: "column", gap: 8 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 6, color: T.muted }}>
      {icon}
      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</span>
    </div>
    <div style={{ fontFamily: mono, fontSize: 26, fontWeight: 700, color: T.ink, lineHeight: 1 }}>{value}</div>
  </div>
);

export default DepartmentDetailPanel;
