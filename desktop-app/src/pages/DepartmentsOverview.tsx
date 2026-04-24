import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Building2, 
  Plus, 
  Loader2, 
  Search, 
  Users, 
  GraduationCap, 
  ArrowUpRight,
  RotateCcw,
  Sparkles,
  TrendingUp,
  CircleDollarSign,
  Activity
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { T, serif, sans, mono } from "../lib/tokens";
import { useCustomDepartments } from "../lib/departments";
import AddDepartmentDialog from "../components/AddDepartmentDialog";
import { PlusRotateButton, BackSlideButton } from "../components/CollectionButtons";

const DepartmentsOverview: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const customDepts = useCustomDepartments();
  const [adding, setAdding] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState<string>(new Date().toLocaleTimeString());

  // ── Data Fetching ────────────────────────────────────────────────────────
  const { data: apiDepts, isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const { data: employees, isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: trainings, isLoading: loadingTrainings } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.trainings.list,
  });

  const { data: years, isLoading: loadingYears } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });

  const { data: assignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ["trainingAssignments"],
    queryFn: api.trainingAssignments.list,
  });

  // ── Logic ───────────────────────────────────────────────────────────────
  
  const activeYear = useMemo(() => {
    return years?.find(y => y.value === new Date().getFullYear()) || years?.[0];
  }, [years]);

  const stats = useMemo(() => {
    const map = new Map<string, { 
      employees: number; 
      trainings: number; 
      totalBudget: number; 
      usedBudget: number;
      realizedCount: number;
    }>();
    
    // Default stats for all departments
    const allDeptsList = [...(apiDepts || []), ...customDepts];
    
    allDeptsList.forEach(d => {
      const deptId = String(d.id);
      
      const eCount = employees?.filter(e => String(e.department_id) === deptId).length || 0;
      
      const deptAssignments = assignments?.filter(a => 
        String(a.department_id) === deptId && a.year_id === activeYear?.id
      ) || [];
      
      const tCount = deptAssignments.length;
      
      const totalBudget = deptAssignments.reduce((acc, a) => acc + (a.budget_override || 50000), 0); // fallback cost
      const realizedAssignments = deptAssignments.filter(a => a.status === "completed");
      const usedBudget = realizedAssignments.reduce((acc, a) => acc + (a.budget_override || 50000), 0);
      const realizedCount = realizedAssignments.length;

      map.set(deptId, { 
        employees: eCount, 
        trainings: tCount, 
        totalBudget, 
        usedBudget,
        realizedCount
      });
    });
    
    return map;
  }, [apiDepts, customDepts, employees, assignments, activeYear]);

  const filteredDepts = useMemo(() => {
    const apiMapped = (apiDepts || []).map(d => ({ ...d, isApi: true }));
    const customMapped = customDepts.map(d => ({ ...d, isApi: false }));
    const combined = [...apiMapped, ...customMapped];
    
    return combined.filter(d => 
      !searchTerm || d.name.toLowerCase().includes(searchTerm.toLowerCase())
    ).sort((a, b) => a.name.localeCompare(b.name));
  }, [apiDepts, customDepts, searchTerm]);

  const handleRefresh = async () => {
    await queryClient.invalidateQueries();
    setLastRefreshed(new Date().toLocaleTimeString());
  };

  const isLoading = loadingDepts || loadingEmployees || loadingTrainings || loadingYears || loadingAssignments;

  if (isLoading) {
    return (
      <div style={{ height: "80vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>
        <Loader2 className="animate-spin" size={40} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>
          Synchronisation des données...
        </span>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 100, overflowY: 'visible' }}>
      {/* Header Area */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 48, gap: 32 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
             <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.28em', textTransform: 'uppercase', color: T.muted }}>
              Hify · Organization
            </span>
            <div style={{ height: 1, width: 20, background: T.border }} />
            <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.primary, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Activity size={12} /> Resource Allocation
            </span>
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 72, lineHeight: 0.95, letterSpacing: "-0.02em", margin: "0", fontWeight: 400, color: T.ink }}>
            Performance des <span style={{ fontStyle: "italic", color: T.primary }}>unités</span>
          </h1>
          <p style={{ color: T.ink2, fontSize: 16, marginTop: 16, maxWidth: 680, lineHeight: 1.6 }}>
            Vue consolidée des sous-directions. Suivez l'utilisation du budget formation, 
            le taux de réalisation des plans et la distribution du personnel pour l'exercice {activeYear?.value}.
          </p>
        </div>
        
        <div style={{ textAlign: "right" }}>
          <div style={{ padding: '12px 20px', background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16 }}>
            <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: T.muted }}>
              Exercice {activeYear?.value}
            </span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "8px 12px",
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 20,
        boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
        marginBottom: 32,
        position: 'sticky',
        top: 24,
        zIndex: 10
      }}>
        <div style={{ position: "relative", flex: 1, display: 'flex', alignItems: 'center' }}>
          <Search size={18} style={{ position: "absolute", left: 16, color: T.muted, opacity: 0.5 }} />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher une sous-direction..."
            style={{
              width: "100%",
              height: "44px",
              padding: "0 16px 0 48px",
              fontFamily: sans,
              fontSize: 15,
              fontWeight: 500,
              color: T.ink,
              background: "transparent",
              border: "none",
              outline: "none",
            }}
          />
        </div>

        <div style={{ width: 1, height: 28, background: T.border, margin: "0 4px" }} />

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', padding: '0 12px' }}>
          <span style={{ fontSize: 9, fontWeight: 800, color: T.muted, textTransform: 'uppercase' }}>Mis à jour</span>
          <span style={{ fontSize: 11, fontWeight: 600, color: T.ink2, fontFamily: mono }}>{lastRefreshed}</span>
        </div>

        <button
          onClick={handleRefresh}
          style={{
            background: T.elevated,
            border: `1px solid ${T.border}`,
            cursor: "pointer",
            color: T.primary,
            display: "flex",
            alignItems: "center",
            justifyContent: 'center',
            width: 44,
            height: 44,
            borderRadius: 12,
          }}
        >
          <RotateCcw size={18} />
        </button>

        <PlusRotateButton 
          onClick={() => setAdding(true)} 
          size={44}
          style={{ borderRadius: 14 }}
        />
      </div>

      {/* Row List Area */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {/* Table Header */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr 1fr 1.5fr 40px",
          padding: "12px 32px",
          fontFamily: mono,
          fontSize: 10,
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          color: T.muted,
          alignItems: "center"
        }}>
          <div>Sous-Direction</div>
          <div style={{ textAlign: 'center' }}>Personnel</div>
          <div style={{ textAlign: 'center' }}>Formations</div>
          <div>Budget Utilisé</div>
          <div />
        </div>

        {filteredDepts.map((d, idx) => {
          const s = stats.get(String(d.id)) || { employees: 0, trainings: 0, totalBudget: 0, usedBudget: 0, realizedCount: 0 };
          const progress = s.totalBudget > 0 ? (s.usedBudget / s.totalBudget) * 100 : 0;
          
          return (
            <div 
              key={d.id} 
              onClick={() => navigate(`/departments/${d.id}`)}
              style={{
                background: T.surface,
                borderRadius: 20,
                border: `1px solid ${T.border}`,
                padding: '24px 32px',
                cursor: 'pointer',
                transition: 'all 200ms ease',
                display: "grid",
                gridTemplateColumns: "2fr 1fr 1fr 1.5fr 40px",
                alignItems: "center",
                boxShadow: '0 2px 4px rgba(0,0,0,0.01)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = T.primary;
                e.currentTarget.style.transform = "translateX(4px)";
                e.currentTarget.style.boxShadow = "0 8px 24px rgba(24,22,15,0.05)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = T.border;
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.boxShadow = "0 2px 4px rgba(0,0,0,0.01)";
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ 
                  width: 44, 
                  height: 44, 
                  borderRadius: 12, 
                  background: 'oklch(0.95 0.02 35)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  color: T.primary,
                  flexShrink: 0
                }}>
                  <Building2 size={22} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, fontWeight: 700 }}>
                      REF {String(idx + 1).padStart(3, '0')}
                    </span>
                    {d.isApi && (
                      <span style={{ fontSize: 8, fontWeight: 800, color: T.primary, background: "rgba(228, 36, 28, 0.08)", padding: "2px 6px", borderRadius: 4, textTransform: 'uppercase' }}>
                        System
                      </span>
                    )}
                  </div>
                  <h3 style={{ 
                    fontFamily: serif, 
                    fontSize: 22, 
                    fontWeight: 400, 
                    margin: 0, 
                    color: T.ink,
                    lineHeight: 1.1,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {d.name}
                  </h3>
                </div>
              </div>

              <div 
                onClick={(e) => { e.stopPropagation(); navigate(`/employees?deptId=${d.id}`); }}
                style={{ textAlign: 'center', cursor: 'pointer', padding: '8px', borderRadius: 12, transition: 'background 200ms' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.03)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ fontFamily: mono, fontSize: 20, fontWeight: 700, color: T.ink }}>{s.employees}</div>
                <div style={{ fontSize: 10, color: T.muted, textTransform: 'uppercase', fontWeight: 600 }}>Personnel</div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: mono, fontSize: 20, fontWeight: 700, color: T.ink }}>
                  {s.realizedCount}<span style={{ color: T.muted, fontSize: 14 }}>/{s.trainings}</span>
                </div>
                <div style={{ fontSize: 10, color: T.muted, textTransform: 'uppercase', fontWeight: 600 }}>Réalisées</div>
              </div>

              <div style={{ paddingRight: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                  <span style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color: T.ink }}>
                    {new Intl.NumberFormat('fr-DZ').format(s.usedBudget)} <span style={{ fontSize: 10, color: T.muted }}>DA</span>
                  </span>
                  <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: T.primary }}>
                    {Math.round(progress)}%
                  </span>
                </div>
                <div style={{ height: 6, background: 'rgba(0,0,0,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ 
                    height: '100%', 
                    width: `${progress}%`, 
                    background: T.primary, 
                    borderRadius: 3,
                    transition: 'width 600ms cubic-bezier(0.34, 1.56, 0.64, 1)' 
                  }} />
                </div>
              </div>

              <div style={{ color: T.muted, display: 'flex', justifyContent: 'flex-end' }}>
                <ArrowUpRight size={18} />
              </div>
            </div>
          );
        })}
      </div>

      {filteredDepts.length === 0 && (
        <div style={{ padding: "80px 20px", textAlign: "center" }}>
          <h3 style={{ fontFamily: serif, fontSize: 28, color: T.ink, fontStyle: 'italic' }}>
            Aucun résultat.
          </h3>
          <button 
            onClick={() => setSearchTerm("")}
            style={{ marginTop: '20px', background: "none", border: `1px solid ${T.border}`, padding: "8px 16px", borderRadius: 8, cursor: "pointer" }}
          >
            Réinitialiser la recherche
          </button>
        </div>
      )}

      <AddDepartmentDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
};

export default DepartmentsOverview;
