import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Users, 
  GraduationCap, 
  TrendingUp, 
  CircleDollarSign, 
  Flame, 
  Globe,
  Building2,
  ChevronRight,
  UserCheck,
  Briefcase,
  Edit2,
  Trash2,
  Check,
  X
} from "lucide-react";
import { api } from "../lib/api";
import { T, serif, sans, mono } from "../lib/tokens";
import { BackSlideButton } from "../components/CollectionButtons";
import { useCustomDepartments, updateDepartment, deleteDepartment } from "../lib/departments";

const DepartmentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const customDepts = useCustomDepartments();

  // ── Edit State ───────────────────────────────────────────────────────────
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");

  // ── Data Fetching ────────────────────────────────────────────────────────
  const isCustomId = useMemo(() => {
    return isNaN(Number(id));
  }, [id]);

  const { data: apiDept, isLoading: loadingDept } = useQuery({
    queryKey: ["departments", id],
    queryFn: () => api.departments.get(Number(id)),
    enabled: !!id && !isCustomId,
  });

  const department = useMemo(() => {
    if (isCustomId) {
      return customDepts.find(d => d.id === id);
    }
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

  // ── Actions ──────────────────────────────────────────────────────────────
  const handleEdit = () => {
    if (!department) return;
    setEditName(department.name);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!id || !editName.trim()) return;
    
    if (isCustomId) {
      updateDepartment(id, editName);
    } else {
      // In a real app we'd call api.departments.update
      // For this prototype, we'll just mock it or handle custom ones
      console.log("Saving API department:", id, editName);
    }
    setIsEditing(false);
  };

  const handleDelete = () => {
    if (!id) return;
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette sous-direction ? Cette action est irréversible.")) return;

    if (isCustomId) {
      deleteDepartment(id);
      navigate("/departments");
    } else {
      // api.departments.delete(Number(id))
      console.log("Deleting API department:", id);
      navigate("/departments");
    }
  };

  // ── Logic & KPIs ────────────────────────────────────────────────────────
  const activeYear = useMemo(() => {
    return years?.find(y => y.value === new Date().getFullYear()) || years?.[0];
  }, [years]);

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

    const urgentCount = deptAssignments.filter(a => a.status === "urgent").length;
    const urgencyFactor = totalPlanned > 0 ? (urgentCount / totalPlanned) * 100 : 0;

    const consolidatedBudget = deptAssignments.reduce((acc, a) => acc + (a.budget_override || 50000), 0);
    const usedBudget = deptAssignments
      .filter(a => a.status === "completed")
      .reduce((acc, a) => acc + (a.budget_override || 50000), 0);
    const budgetBurnRate = consolidatedBudget > 0 ? (usedBudget / consolidatedBudget) * 100 : 0;

    return {
      deptEmployees,
      totalHeadcount,
      atePercentage,
      planExecutionRate,
      internalizationRatio,
      urgencyFactor,
      consolidatedBudget,
      usedBudget,
      budgetBurnRate,
      recentAssignments: deptAssignments.slice(0, 8)
    };
  }, [id, employees, assignments, trainings, activeYear]);

  const isLoading = loadingDept || loadingEmployees || loadingAssignments || loadingTrainings;

  if (isLoading) {
    return <div style={{ padding: 100, textAlign: 'center', color: T.muted, fontFamily: mono }}>CHARGEMENT DES DONNÉES...</div>;
  }

  if (!department) {
    return <div style={{ padding: 100, textAlign: 'center' }}>Sous-direction introuvable.</div>;
  }

  return (
    <div style={{ paddingBottom: 100 }}>
      {/* Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 40 }}>
        <BackSlideButton onClick={() => navigate("/departments")} label="Retour" />
        <div style={{ height: 1, width: 24, background: T.border }} />
        <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: T.muted, textTransform: 'uppercase' }}>
          Département · {id}
        </span>
      </div>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 64 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <Building2 size={24} style={{ color: T.primary }} />
            <span style={{ fontFamily: sans, fontSize: 12, fontWeight: 800, color: T.primary, textTransform: 'uppercase', letterSpacing: '0.2em' }}>
              Rapport de Performance
            </span>
          </div>
          
          {isEditing ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <input 
                autoFocus
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                style={{ 
                  fontFamily: serif, fontSize: 64, fontWeight: 400, color: T.ink, margin: 0,
                  background: 'transparent', border: 'none', borderBottom: `2px solid ${T.primary}`, outline: 'none',
                  width: '100%', maxWidth: 800
                }}
              />
              <button onClick={handleSave} style={{ background: T.primary, color: 'white', border: 'none', borderRadius: 12, width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <Check size={24} />
              </button>
              <button onClick={() => setIsEditing(false)} style={{ background: T.elevated, color: T.ink2, border: `1px solid ${T.border}`, borderRadius: 12, width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <X size={24} />
              </button>
            </div>
          ) : (
            <h1 style={{ fontFamily: serif, fontSize: 64, fontWeight: 400, color: T.ink, margin: 0 }}>
              {department.name}
            </h1>
          )}
        </div>

        {/* Action Buttons */}
        {!isEditing && (
          <div style={{ display: 'flex', gap: 12 }}>
            <button 
              onClick={handleEdit}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '12px 20px', borderRadius: 12,
                background: T.surface, border: `1px solid ${T.border}`, cursor: 'pointer',
                fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.ink2, transition: 'all 200ms'
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = T.primary}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = T.border}
            >
              <Edit2 size={16} /> Modifier
            </button>
            <button 
              onClick={handleDelete}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '12px 20px', borderRadius: 12,
                background: 'rgba(228, 36, 28, 0.05)', border: '1px solid rgba(228, 36, 28, 0.1)', cursor: 'pointer',
                fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.primary, transition: 'all 200ms'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(228, 36, 28, 0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(228, 36, 28, 0.05)'}
            >
              <Trash2 size={16} /> Supprimer
            </button>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 32, marginBottom: 32 }}>
        {/* Left Column: Budget & Operations */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          
          {/* Big Budget Card */}
          <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 32, padding: 40 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 40 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <CircleDollarSign size={24} style={{ color: T.primary }} />
                  <span style={{ fontSize: 13, fontWeight: 800, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Utilisation du Budget</span>
                </div>
                <div style={{ fontSize: 48, fontFamily: serif, color: T.ink }}>
                  {new Intl.NumberFormat('fr-DZ').format(stats?.usedBudget || 0)} <span style={{ fontSize: 24, color: T.muted }}>/ {new Intl.NumberFormat('fr-DZ').format(stats?.consolidatedBudget || 0)} DA</span>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 32, fontWeight: 700, color: T.primary, fontFamily: mono }}>{Math.round(stats?.budgetBurnRate || 0)}%</div>
                <div style={{ fontSize: 11, fontWeight: 800, color: T.muted, textTransform: 'uppercase' }}>Consommé</div>
              </div>
            </div>

            {/* Large Progress Bar */}
            <div style={{ height: 16, background: 'rgba(0,0,0,0.05)', borderRadius: 8, overflow: 'hidden', position: 'relative' }}>
              <div style={{ 
                height: '100%', 
                width: `${stats?.budgetBurnRate}%`, 
                background: `linear-gradient(90deg, ${T.primary}, oklch(0.65 0.15 45))`, 
                borderRadius: 8,
                transition: 'width 1.5s cubic-bezier(0.34, 1.56, 0.64, 1)'
              }} />
            </div>
            
            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', color: T.ink2, fontSize: 13, fontWeight: 500 }}>
              <span>Engagement Initial</span>
              <span>Clôture de l'exercice</span>
            </div>
          </div>

          {/* Core Metrics Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
            <MiniKPI label="Exécution" value={`${Math.round(stats?.planExecutionRate || 0)}%`} icon={<TrendingUp size={16} />} color={T.primary} />
            <MiniKPI label="ATE" value={`${Math.round(stats?.atePercentage || 0)}%`} icon={<UserCheck size={16} />} color="#000" />
            <MiniKPI label="Urgence" value={`${Math.round(stats?.urgencyFactor || 0)}%`} icon={<Flame size={16} />} color="oklch(0.55 0.15 25)" />
          </div>
        </div>

        {/* Right Column: Employee List (Scrollable) */}
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 32, padding: 32, display: 'flex', flexDirection: 'column', maxHeight: 600 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <div>
              <h3 style={{ fontFamily: serif, fontSize: 24, margin: 0 }}>Personnel</h3>
              <span style={{ fontSize: 12, color: T.muted, fontWeight: 600 }}>{stats?.totalHeadcount} Employés au total</span>
            </div>
            <Users size={24} style={{ color: T.muted, opacity: 0.5 }} />
          </div>

          <div style={{ 
            flex: 1, 
            overflowY: 'auto', 
            paddingRight: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }} className="custom-scrollbar">
            {stats?.deptEmployees.map((emp) => (
              <div 
                key={emp.id} 
                onClick={() => navigate(`/employees/${emp.id}`)}
                style={{ 
                  padding: '16px', 
                  background: T.elevated, 
                  borderRadius: 16, 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 16,
                  cursor: 'pointer',
                  transition: 'transform 0.2s ease, border-color 0.2s ease',
                  border: '1px solid transparent'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = T.primary;
                  e.currentTarget.style.transform = 'translateX(4px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'transparent';
                  e.currentTarget.style.transform = 'none';
                }}
              >
                <div style={{ 
                  width: 40, height: 40, borderRadius: 10, background: 'rgba(0,0,0,0.03)', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted 
                }}>
                  <Briefcase size={18} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: T.ink }}>{emp.name}</div>
                  <div style={{ fontSize: 11, color: T.muted, textTransform: 'uppercase', fontWeight: 600 }}>{emp.grade} · {emp.speciality || 'N/A'}</div>
                </div>
                {emp.ate_status === 'active' && (
                  <div style={{ width: 8, height: 8, borderRadius: 4, background: '#10b981' }} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Row: Trainings & Activities */}
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 32, padding: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <h3 style={{ fontFamily: serif, fontSize: 28, margin: 0 }}>Réalisations de l'exercice</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: T.muted, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Globe size={14} /> {Math.round(stats?.internalizationRatio || 0)}% Interne
            </span>
          </div>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
          {stats?.recentAssignments.map((a, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', background: T.elevated, borderRadius: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: T.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted }}>
                  <GraduationCap size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: T.ink }}>{trainings?.find(t => t.id === a.training_id)?.title || 'Formation'}</div>
                  <div style={{ fontSize: 12, color: T.muted, fontWeight: 500 }}>{a.status.toUpperCase()} · {a.duration_days} Jours</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                 <div style={{ fontSize: 13, fontWeight: 800, color: T.ink }}>{new Intl.NumberFormat('fr-DZ').format(a.budget_override || 50000)} DA</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); borderRadius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(0,0,0,0.2); }
      `}</style>
    </div>
  );
};

const MiniKPI: React.FC<{ label: string; value: string; icon: React.ReactNode; color: string }> = ({ label, value, icon, color }) => (
  <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 24, padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: T.muted }}>
      {icon}
      <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
    </div>
    <div style={{ fontSize: 24, fontWeight: 700, color: T.ink, fontFamily: mono }}>{value}</div>
  </div>
);

export default DepartmentDetail;
