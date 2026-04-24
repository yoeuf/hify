import React, { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useNavigate } from "react-router-dom";
import { 
  Search, 
  Users, 
  Filter, 
  ChevronDown, 
  MoreHorizontal, 
  UserPlus, 
  Download,
  Building2,
  Mail,
  Smartphone,
  ShieldCheck,
  Loader2,
  X
} from "lucide-react";
import { api } from "../lib/api";
import { T, serif, sans, mono } from "../lib/tokens";
import { PlusRotateButton } from "../components/CollectionButtons";

const EmployeesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const initialDeptId = searchParams.get("deptId");
  const [searchTerm, setSearchTerm] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [deptFilter, setDeptFilter] = useState<string | null>(initialDeptId);

  // Sync state with URL params
  useEffect(() => {
    setDeptFilter(searchParams.get("deptId"));
  }, [searchParams]);

  const { data: employees, isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: departments, isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const filteredEmployees = useMemo(() => {
    if (!employees) return [];
    return employees.filter(e => {
      const matchesSearch = e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (e.speciality?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
      const matchesGrade = gradeFilter === "ALL" || e.grade?.toLowerCase() === gradeFilter.toLowerCase();
      const matchesDept = !deptFilter || String(e.department_id) === String(deptFilter);
      return matchesSearch && matchesGrade && matchesDept;
    });
  }, [employees, searchTerm, gradeFilter, deptFilter]);

  const deptMap = useMemo(() => {
    const map = new Map<number, string>();
    departments?.forEach(d => map.set(d.id!, d.name));
    return map;
  }, [departments]);

  const selectedDeptName = useMemo(() => {
    if (!deptFilter) return null;
    return deptMap.get(Number(deptFilter)) || "Unknown Department";
  }, [deptFilter, deptMap]);

  const clearDeptFilter = () => {
    searchParams.delete("deptId");
    setSearchParams(searchParams);
  };

  if (loadingEmployees || loadingDepts) {
    return (
      <div style={{ 
        height: "80vh", 
        display: "flex", 
        flexDirection: "column", 
        alignItems: "center", 
        justifyContent: "center", 
        gap: 16 
      }}>
        <Loader2 className="animate-spin" size={32} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>
          Chargement de l'effectif...
        </span>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 40, gap: 24 }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.24em", textTransform: "uppercase", color: T.muted, marginBottom: 12 }}>
            Hify · People & Culture
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 56, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>
            {deptFilter ? "Department Personnel" : "All employees"}
          </h1>
          {selectedDeptName && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
              <span style={{ fontFamily: sans, fontSize: 14, color: T.primary, fontWeight: 600 }}>Viewing {selectedDeptName}</span>
              <button 
                onClick={clearDeptFilter}
                style={{ background: 'none', border: 'none', color: T.muted, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <X size={14} />
              </button>
            </div>
          )}
          <p style={{ color: T.ink2, fontSize: 16, marginTop: selectedDeptName ? 8 : 12, maxWidth: 600 }}>
            Manage and monitor your organization's workforce. Search across departments, 
            grades, and technical specialties.
          </p>
        </div>
        
        <div style={{ display: "flex", gap: 12 }}>
          <HeaderStat label="Total Active" value={employees?.length || 0} />
          <HeaderStat label="Filtered" value={filteredEmployees.length} />
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ 
        display: "flex", 
        alignItems: "center", 
        gap: 16, 
        marginBottom: 24,
        padding: "12px 16px",
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 16,
        boxShadow: "0 2px 8px rgba(0,0,0,0.02)"
      }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.muted }} />
          <input 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name or specialty..."
            style={{
              width: "100%",
              padding: "10px 12px 10px 40px",
              borderRadius: 10,
              border: `1px solid ${T.border}`,
              background: T.bg,
              fontFamily: sans,
              fontSize: 14,
              outline: "none",
              color: T.ink
            }}
          />
        </div>
        
        <div style={{ display: "flex", background: "rgba(0,0,0,0.03)", padding: 3, borderRadius: 10 }}>
          {["ALL", "CADRE", "MAITRISE", "EXECUTION"].map(g => (
            <button
              key={g}
              onClick={() => setGradeFilter(g)}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.02em",
                background: gradeFilter === g ? "#fff" : "transparent",
                color: gradeFilter === g ? T.primary : T.muted,
                boxShadow: gradeFilter === g ? "0 2px 6px rgba(0,0,0,0.05)" : "none",
                transition: "all 200ms"
              }}
            >
              {g}
            </button>
          ))}
        </div>
        
        <PlusRotateButton size={40} style={{ borderRadius: 10 }} />
      </div>

      {/* Table */}
      <div style={{ 
        background: T.surface, 
        border: `1px solid ${T.border}`, 
        borderRadius: 18, 
        overflow: "hidden",
        boxShadow: "0 4px 20px rgba(0,0,0,0.04)"
      }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "rgba(0,0,0,0.02)", borderBottom: `1px solid ${T.border}` }}>
              <th style={TH_STYLE}>Employee</th>
              <th style={TH_STYLE}>Grade</th>
              <th style={TH_STYLE}>Department</th>
              <th style={TH_STYLE}>Specialty</th>
              <th style={TH_STYLE}>Status</th>
              <th style={{ ...TH_STYLE, textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredEmployees.map((e, idx) => (
              <tr 
                key={e.id} 
                onClick={() => navigate(`/personnel/${e.id}`)}
                style={{ borderBottom: idx === filteredEmployees.length - 1 ? "none" : `1px solid ${T.border}`, transition: "background 150ms", cursor: 'pointer' }} 
                className="employee-row"
              >
                <td style={{ padding: "16px 20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: `oklch(0.95 0.02 35)`, color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13 }}>
                      {e.name.charAt(0)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, color: T.ink, fontSize: 14 }}>{e.name}</div>
                      <div style={{ fontSize: 12, color: T.muted }}>ID: {e.id}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: "16px 20px" }}>
                  <GradeBadge grade={e.grade || "N/A"} />
                </td>
                <td style={{ padding: "16px 20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: T.ink2 }}>
                    <Building2 size={14} style={{ color: T.muted }} />
                    {e.department_id ? (deptMap.get(Number(e.department_id)) || "Unknown") : "Unassigned"}
                  </div>
                </td>
                <td style={{ padding: "16px 20px" }}>
                  <span style={{ fontSize: 13, color: T.ink2 }}>{e.speciality || "—"}</span>
                </td>
                <td style={{ padding: "16px 20px" }}>
                  {e.ate_status === "active" ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#22c55e", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      <ShieldCheck size={14} /> ATE
                    </div>
                  ) : (
                    <div style={{ color: T.muted, fontSize: 11, fontWeight: 700 }}>STANDARD</div>
                  )}
                </td>
                <td style={{ padding: "16px 20px", textAlign: "right" }}>
                  <button style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", padding: 4 }}>
                    <MoreHorizontal size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {filteredEmployees.length === 0 && (
          <div style={{ padding: "80px 20px", textAlign: "center" }}>
            <Users size={48} style={{ color: T.muted, opacity: 0.2, margin: "0 auto 16px" }} />
            <h3 style={{ fontFamily: serif, fontSize: 24, color: T.muted, margin: 0 }}>No employees found</h3>
            <p style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>Try adjusting your search or filters.</p>
          </div>
        )}
      </div>

      <style>{`
        .employee-row:hover { background: rgba(0,0,0,0.01); }
      `}</style>
    </div>
  );
};

const TH_STYLE: React.CSSProperties = {
  padding: "14px 20px",
  fontSize: 11,
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.12em",
  color: T.muted,
};

const HeaderStat: React.FC<{ label: string; value: number | string }> = ({ label, value }) => (
  <div style={{ textAlign: "right" }}>
    <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontFamily: serif, fontSize: 32, color: T.ink, lineHeight: 1 }}>{value}</div>
  </div>
);

const GradeBadge: React.FC<{ grade: string }> = ({ grade }) => {
  const g = grade.toLowerCase();
  const colors: Record<string, string> = {
    cadre: "#3b82f6",
    maitrise: "#10b981",
    execution: "#f59e0b"
  };
  const color = colors[g] || T.muted;
  
  return (
    <div style={{ 
      display: "inline-flex", 
      alignItems: "center", 
      padding: "2px 8px", 
      borderRadius: 6, 
      background: color + "15", 
      color: color,
      fontSize: 10,
      fontWeight: 800,
      textTransform: "uppercase",
      letterSpacing: "0.05em"
    }}>
      {grade}
    </div>
  );
};

export default EmployeesPage;
