import React, { useMemo, useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  GraduationCap, 
  TrendingUp, 
  CircleDollarSign, 
  Flame, 
  Building2,
  UserCheck,
  Briefcase,
  Edit2,
  X
} from "lucide-react";
import { useTranslation } from "l_i18n";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import TrashShakeButton from "../../components/ui/TrashShakeButton";
import CheckDrawButton from "../../components/ui/CheckDrawButton";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import { useCustomDepartments, updateDepartment, deleteDepartment } from "../../lib/departments";
import { useToast } from "../../components/ui/toast-tsx";
import EmployeeDetailPanel from "../employees/EmployeeDetail";

export interface DepartmentDetailPanelProps {
  id: string;
  onClose: () => void;
}

const DepartmentDetailPanel: React.FC<DepartmentDetailPanelProps> = ({ id, onClose }) => {
  const { t } = useTranslation("departments");
  const customDepts = useCustomDepartments();

  // ── Edit State ───────────────────────────────────────────────────────────
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState<number | null>(null);
  const qc = useQueryClient();
  const toast = useToast();

  // ── Data Fetching ────────────────────────────────────────────────────────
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

  const { data: employees, isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: assignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ["trainingAssignments"],
    queryFn: api.trainingAssignments.list,
  });

  const { data: trainings, isLoading: loadingTrainings } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.trainings.list,
  });

  const { data: years } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });

  const handleEdit = () => {
    if (!department) return;
    setEditName(department.name);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!id || !editName.trim()) return;
    if (isCustomId) updateDepartment(id, editName);
    setIsEditing(false);
  };

  const { mutate: performDelete, isPending: isDeleting } = useMutation({
    mutationFn: async () => {
      if (!id) return;
      if (isCustomId) {
        deleteDepartment(id);
      } else {
        await api.departments.delete(Number(id));
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["departments"] });
      toast.success(t("departmentRemoved"), { description: t("departmentRemovedDesc") });
      onClose();
    },
    onError: () => {
      toast.error(t("cannotDelete"), { description: t("cannotDeleteDesc") });
    }
  });

  const handleDelete = () => {
    setDeleteDialogOpen(false);
    const numId = Number(id);
    const hasEmployees = employees?.some(e => e.department_id === numId);
    const hasAssignments = assignments?.some(a => a.department_id === numId);
    if (hasEmployees || hasAssignments) {
      toast.error(t("cannotDelete"), { description: t("cannotDeleteDesc") });
      return;
    }
    performDelete();
  };

  const activeYear = useMemo(() => years?.find(y => y.value === new Date().getFullYear()) || years?.[0], [years]);

  const stats = useMemo(() => {
    if (!id || !employees || !assignments || !trainings) return null;
    const deptEmployees = employees.filter(e => String(e.department_id) === id);
    const deptAssignments = assignments.filter(a => String(a.department_id) === id && a.year_id === activeYear?.id);
    const trainingMap = new Map(trainings.map(t => [t.id, t]));

    const totalHeadcount = deptEmployees.length;
    const ateActive = deptEmployees.filter(e => e.ate_status === "active").length;
    const atePercentage = totalHeadcount > 0 ? (ateActive / totalHeadcount) * 100 : 0;
    const totalPlanned = deptAssignments.length;
    const completed = deptAssignments.filter(a => a.status === "completed").length;
    const planExecutionRate = totalPlanned > 0 ? (completed / totalPlanned) * 100 : 0;
    const internalCount = deptAssignments.filter(a => trainingMap.get(a.training_id)?.is_internal).length;
    const internalizationRatio = totalPlanned > 0 ? (internalCount / totalPlanned) * 100 : 0;
    const ongoingCount = deptAssignments.filter(a => a.status === "ongoing").length;
    const ongoingFactor = totalPlanned > 0 ? (ongoingCount / totalPlanned) * 100 : 0;
    const consolidatedBudget = deptAssignments.reduce((acc, a) => acc + (a.budget_override || 50000), 0);
    const usedBudget = deptAssignments.filter(a => a.status === "completed").reduce((acc, a) => acc + (a.budget_override || 50000), 0);
    const budgetBurnRate = consolidatedBudget > 0 ? (usedBudget / consolidatedBudget) * 100 : 0;

    return {
      deptEmployees, totalHeadcount, atePercentage, ateActive, planExecutionRate, internalizationRatio,
      ongoingFactor, consolidatedBudget, usedBudget, budgetBurnRate,
      recentAssignments: deptAssignments.slice(0, 8)
    };
  }, [id, employees, assignments, trainings, activeYear]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "auto";
    };
  }, [onClose]);

  if (loadingDept || loadingEmployees || loadingAssignments || loadingTrainings) {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.15)", backdropFilter: "blur(4px)" }} />
        <div className="hify-glass" style={{ position: "relative", padding: "40px 80px", borderRadius: 24, fontFamily: mono, color: T.primary }}>
          {t("loadingAnalytics")}
        </div>
      </div>
    );
  }

  if (!department) return null;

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
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <Building2 size={24} style={{ color: T.primary }} />
                <span style={{ fontFamily: sans, fontSize: 12, fontWeight: 800, color: T.primary, textTransform: "uppercase", letterSpacing: "0.2em" }}>
                  {t("departmentDetail")} · {id}
                </span>
              </div>

              {isEditing ? (
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <input autoFocus value={editName} onChange={(e) => setEditName(e.target.value)} style={{ fontFamily: serif, fontSize: 56, fontWeight: 400, color: T.ink, margin: 0, background: "transparent", border: "none", borderBottom: `2px solid ${T.primary}`, outline: "none", width: "100%", maxWidth: 500, lineHeight: 1 }} />
                  <CheckDrawButton onClick={handleSave} label="" />
                  <button onClick={() => setIsEditing(false)} style={{ background: T.elevated, color: T.ink2, border: `1px solid ${T.border}`, borderRadius: 12, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><X size={20} /></button>
                </div>
              ) : (
                <h1 style={{ fontFamily: serif, fontSize: 56, lineHeight: 1, letterSpacing: "-0.02em", margin: 0, fontWeight: 400, color: T.ink }}>
                  {department.name.split(' ').slice(0, -1).join(' ')} <span style={{ fontStyle: "italic", color: T.primary, position: "relative" }}>
                    {department.name.split(' ').pop()}
                    <div style={{ position: "absolute", bottom: 6, left: 0, right: 0, height: 4, background: "rgba(227,18,30,0.12)", borderRadius: 2, zIndex: -1 }} />
                  </span>
                </h1>
              )}
            </div>

            <div style={{ display: "flex", gap: 12, flexShrink: 0 }}>
              {!isEditing && (
                <>
                  <button onClick={handleEdit} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 18px", borderRadius: 12, background: "#fff", border: "1px solid rgba(0,0,0,0.06)", cursor: "pointer", fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.ink2 }}><Edit2 size={16} /> {t("edit")}</button>
                  <TrashShakeButton onClick={() => setDeleteDialogOpen(true)} label={t("delete")} compact style={{ height: 40 }} />
                </>
              )}
              <button onClick={onClose} style={{ width: 40, height: 40, borderRadius: 12, border: `1px solid ${T.border}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}><X size={20} /></button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 32, flex: 1, minHeight: 0 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 32, overflowY: "auto", paddingRight: 12 }} className="custom-scrollbar">
              {/* Budget Card */}
              <div className="hify-glass" style={{ padding: 32, borderRadius: 24, border: "1px solid rgba(0,0,0,0.04)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                      <CircleDollarSign size={20} style={{ color: T.primary }} />
                      <span style={{ fontSize: 11, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>{t("budgetExecution")}</span>
                    </div>
                    <div style={{ fontSize: 42, fontFamily: serif, color: T.ink, lineHeight: 1 }}>
                      {fmt(stats?.usedBudget || 0)} <span style={{ fontSize: 18, color: T.muted }}>/ {fmt(stats?.consolidatedBudget || 0)} DA</span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 32, fontWeight: 700, color: T.primary, fontFamily: mono }}>{Math.round(stats?.budgetBurnRate || 0)}%</div>
                  </div>
                </div>
                <div style={{ height: 8, background: "rgba(0,0,0,0.04)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${stats?.budgetBurnRate}%`, background: `linear-gradient(90deg, ${T.primary}, #A11019)`, borderRadius: 4, transition: "width 1.5s cubic-bezier(0.34, 1.56, 0.64, 1)" }} />
                </div>
              </div>

              {/* KPI Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
                <MiniKPI label={t("execution")} value={`${Math.round(stats?.planExecutionRate || 0)}%`} icon={<TrendingUp size={16} />} />
                <MiniKPI label={t("ateStatus")} value={`${stats?.ateActive || 0}`} icon={<UserCheck size={16} />} />
                <MiniKPI label={t("ongoing")} value={`${Math.round(stats?.ongoingFactor || 0)}%`} icon={<Flame size={16} />} />
              </div>

              {/* Achievements */}
              <div className="hify-glass" style={{ padding: 24, borderRadius: 24, border: "1px solid rgba(0,0,0,0.04)" }}>
                <h3 style={{ fontFamily: serif, fontSize: 20, margin: "0 0 20px" }}>{t("trainingAchievements")}</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>
                  {stats?.recentAssignments.map((a, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", background: "rgba(0,0,0,0.02)", borderRadius: 16 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <GraduationCap size={18} style={{ color: T.muted }} />
                        <div style={{ fontSize: 14, fontWeight: 700, color: T.ink }}>{trainings?.find(t => t.id === a.training_id)?.title || t("training")}</div>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: T.primary, fontFamily: mono }}>{fmt(a.budget_override || 0)} DA</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Personnel Column */}
            <div className="hify-glass" style={{ padding: 24, borderRadius: 24, border: "1px solid rgba(0,0,0,0.04)", display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexShrink: 0 }}>
                <h3 style={{ fontFamily: serif, fontSize: 22, margin: 0 }}>{t("personnel")}</h3>
                <span style={{ fontSize: 11, color: T.muted, fontWeight: 700, fontFamily: mono }}>{stats?.totalHeadcount} {t("total")}</span>
              </div>
              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }} className="custom-scrollbar">
                {stats?.deptEmployees.map((emp) => (
                  <div 
                    key={emp.id} 
                    onClick={() => emp.id !== undefined && setSelectedEmpId(emp.id)}
                    style={{ 
                      padding: "12px 14px", 
                      background: "rgba(0,0,0,0.02)", 
                      borderRadius: 12, 
                      display: "flex", 
                      alignItems: "center", 
                      gap: 12,
                      cursor: "pointer",
                      transition: "all 200ms ease"
                    }}
                    className="hover:scale-[1.01] hover:bg-black/[0.04]"
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, border: "1px solid rgba(0,0,0,0.05)" }}><Briefcase size={16} /></div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: T.ink }}>{emp.name}</div>
                      <div style={{ fontSize: 10, color: T.muted, textTransform: "uppercase", fontWeight: 700, fontFamily: mono }}>{emp.grade}</div>
                    </div>
                    {emp.ate_status === "active" && <div style={{ width: 6, height: 6, borderRadius: 3, background: "#10b981" }} />}
                  </div>
                ))}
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

      {selectedEmpId !== null && (
        <EmployeeDetailPanel 
          id={selectedEmpId} 
          onClose={() => setSelectedEmpId(null)} 
        />
      )}
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); borderRadius: 10px; }
        @keyframes modalFadeIn { from{opacity:0;transform:scale(0.96) translateY(10px)} to{opacity:1;transform:scale(1) translateY(0)} }
      `}</style>
    </div>
  );
};

const MiniKPI: React.FC<{ label: string; value: string; icon: React.ReactNode }> = ({ label, value, icon }) => (
  <div className="hify-glass" style={{ borderRadius: 20, padding: 20, display: "flex", flexDirection: "column", gap: 8, border: "1px solid rgba(0,0,0,0.03)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 6, color: T.muted }}>{icon}<span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: mono }}>{label}</span></div>
    <div style={{ fontSize: 24, fontWeight: 700, color: T.ink, fontFamily: mono, lineHeight: 1 }}>{value}</div>
  </div>
);

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

export default DepartmentDetailPanel;
