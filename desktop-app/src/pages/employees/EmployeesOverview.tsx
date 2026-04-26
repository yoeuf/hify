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
  X,
  ArrowRight,
  LayoutGrid,
  List
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import PlusRotateButton from "../../components/ui/PlusRotateButton";

/* ── Per-grade accent palette ─────────────────────────────────────────── */
const GRADE_CONFIG: Record<string, { color: string; bg: string; avatarBg: string; border: string }> = {
  cadre:      { color: "#3b82f6", bg: "#eff6ff", avatarBg: "#dbeafe", border: "#93c5fd" },
  maitrise:   { color: "#10b981", bg: "#f0fdf4", avatarBg: "#d1fae5", border: "#6ee7b7" },
  "maîtrise": { color: "#10b981", bg: "#f0fdf4", avatarBg: "#d1fae5", border: "#6ee7b7" },
  execution:  { color: "#f59e0b", bg: "#fffbeb", avatarBg: "#fef3c7", border: "#fcd34d" },
  "exécution":{ color: "#f59e0b", bg: "#fffbeb", avatarBg: "#fef3c7", border: "#fcd34d" },
};

const EmployeesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialDeptId = searchParams.get("deptId");
  const [searchTerm, setSearchTerm] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [ateFilter, setAteFilter] = useState(false);
  const [deptFilter, setDeptFilter] = useState<string | null>(initialDeptId);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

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
      const matchesAte = !ateFilter || e.ate_status === "active";
      return matchesSearch && matchesGrade && matchesDept && matchesAte;
    });
  }, [employees, searchTerm, gradeFilter, ateFilter, deptFilter]);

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

        <button
          onClick={() => setAteFilter(a => !a)}
          style={{
            padding: "6px 14px",
            borderRadius: 8,
            border: `1px solid ${ateFilter ? "#22c55e" : T.border}`,
            cursor: "pointer",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            background: ateFilter ? "#22c55e15" : "transparent",
            color: ateFilter ? "#22c55e" : T.muted,
            boxShadow: ateFilter ? "0 2px 8px #22c55e22" : "none",
            transition: "all 200ms",
            display: "flex",
            alignItems: "center",
            gap: 5
          }}
        >
          <ShieldCheck size={12} /> ATE
        </button>

        <div style={{ display: "flex", background: "rgba(0,0,0,0.03)", padding: 3, borderRadius: 10, gap: 2 }}>
          {(["table", "cards"] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              title={mode === "table" ? "Row view" : "Card view"}
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: viewMode === mode ? "#fff" : "transparent",
                color: viewMode === mode ? T.primary : T.muted,
                boxShadow: viewMode === mode ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
                transition: "all 200ms"
              }}
            >
              {mode === "table" ? <List size={15} /> : <LayoutGrid size={15} />}
            </button>
          ))}
        </div>

        <PlusRotateButton style={{ width: 40, height: 40, borderRadius: 10 }} />
      </div>

      {viewMode === "table" ? (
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
              {filteredEmployees.map((e, idx) => {
                const gradeCfg = GRADE_CONFIG[e.grade?.toLowerCase() || ""];
                return (
                  <tr
                    key={e.id}
                    onClick={() => navigate(`/personnel/${e.id}`)}
                    style={{ borderBottom: idx === filteredEmployees.length - 1 ? "none" : `1px solid ${T.border}`, transition: "background 150ms", cursor: "pointer" }}
                    className="employee-row"
                  >
                    <td style={{ padding: "16px 20px", borderLeft: `3px solid ${gradeCfg?.border || "transparent"}` }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div
                          className="employee-avatar"
                          style={{
                            width: 36, height: 36, borderRadius: "50%",
                            background: gradeCfg?.avatarBg || "#f3f4f6",
                            color: gradeCfg?.color || T.primary,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontWeight: 700, fontSize: 13,
                            transition: "background 200ms, color 200ms"
                          }}
                        >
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
                      <div
                        className="row-cta"
                        style={{
                          display: "inline-flex", alignItems: "center", gap: 4,
                          fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em",
                          color: gradeCfg?.color || T.primary,
                          opacity: 0, transform: "translateX(4px)",
                          transition: "opacity 180ms, transform 180ms"
                        }}
                      >
                        Voir <ArrowRight size={12} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredEmployees.length === 0 && <EmptyState />}
        </div>
      ) : (
        <>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 20
          }}>
            {filteredEmployees.map(e => (
              <EmployeeCard
                key={e.id}
                employee={e}
                deptName={e.department_id ? (deptMap.get(Number(e.department_id)) || "Unknown") : "Unassigned"}
                onClick={() => navigate(`/personnel/${e.id}`)}
              />
            ))}
          </div>
          {filteredEmployees.length === 0 && <EmptyState />}
        </>
      )}

      <style>{`
        .employee-row:hover { background: rgba(0,0,0,0.015); }
        .employee-row:hover .row-cta { opacity: 1 !important; transform: translateX(0) !important; }
        .employee-row:hover .employee-avatar { filter: brightness(0.93) saturate(1.2); }
        .emp-card:hover .card-cta { opacity: 1 !important; transform: translateX(0) !important; }
        .emp-card:hover .card-avatar { filter: brightness(0.9) saturate(1.3); }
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
  const cfg = GRADE_CONFIG[grade.toLowerCase()];
  const color = cfg?.color || T.muted;
  const bg = cfg?.avatarBg || T.border;

  return (
    <div style={{
      display: "inline-flex",
      alignItems: "center",
      padding: "3px 9px",
      borderRadius: 6,
      background: bg,
      color: color,
      border: `1px solid ${cfg?.border || T.border}`,
      fontSize: 10,
      fontWeight: 800,
      textTransform: "uppercase",
      letterSpacing: "0.08em"
    }}>
      {grade}
    </div>
  );
};

type EmployeeCardProps = {
  employee: { id?: number; name: string; grade?: string; speciality?: string; ate_status?: string };
  deptName: string;
  onClick: () => void;
};

const EmployeeCard: React.FC<EmployeeCardProps> = ({ employee: e, deptName, onClick }) => {
  const gradeCfg = GRADE_CONFIG[e.grade?.toLowerCase() || ""];
  const color = gradeCfg?.color || "#d31e28"; // Use hex fallback instead of T.primary for concatenation
  const avatarBg = gradeCfg?.avatarBg || "#f3f4f6";
  const border = gradeCfg?.border || T.border;

  return (
    <div
      onClick={onClick}
      className="emp-card"
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        background: gradeCfg ? gradeCfg.bg : T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 20,
        overflow: "hidden",
        cursor: "pointer",
        transition: "box-shadow 250ms, border-color 250ms, transform 250ms",
      }}
    >
      {/* Glow blob */}
      <div style={{
        position: "absolute",
        top: -28,
        left: -28,
        width: 100,
        height: 100,
        borderRadius: "50%",
        background: color + "15", // Lowered opacity slightly
        filter: "blur(24px)",
        pointerEvents: "none",
        zIndex: 0,
        transform: "translateZ(0)",
      }} />

      {/* Grade + ATE corner badges */}
      <div style={{ position: "absolute", top: 0, right: 0, display: "flex" }}>
        {e.ate_status === "active" && (
          <div style={{
            padding: "4px 10px",
            background: "#22c55e18",
            color: "#22c55e",
            fontSize: 9,
            fontWeight: 900,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            borderBottom: "1px solid #22c55e30",
            borderLeft: "1px solid #22c55e30",
            borderBottomLeftRadius: 10
          }}>
            ATE
          </div>
        )}
        {e.grade && (
          <div style={{
            padding: "4px 10px",
            background: avatarBg,
            color: color,
            fontSize: 9,
            fontWeight: 900,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            borderBottom: `1px solid ${border}`,
            borderLeft: `1px solid ${border}`,
            borderBottomLeftRadius: e.ate_status === "active" ? 0 : 10
          }}>
            {e.grade}
          </div>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: "20px 20px 16px", display: "flex", flexDirection: "column", flex: 1, gap: 0 }}>
        {/* Avatar + name */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16, marginTop: 4 }}>
          <div
            className="card-avatar"
            style={{
              width: 44, height: 44, borderRadius: "50%",
              background: avatarBg, color,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 800, fontSize: 16,
              transition: "filter 200ms", flexShrink: 0
            }}
          >
            {e.name.charAt(0)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: serif, fontSize: 15, fontWeight: 700, color: T.ink, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {e.name}
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: T.muted, marginTop: 3 }}>
              {e.speciality || "Agent"}
            </div>
          </div>
        </div>

        {/* Meta rows */}
        <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted }}>Direction</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: T.ink, textAlign: "right", maxWidth: 130, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {deptName}
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted }}>ID</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: T.ink, fontFamily: mono }}>{e.id}</span>
          </div>
        </div>

        {/* Hover CTA */}
        <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
          <div
            className="card-cta"
            style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              fontSize: 9, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.12em",
              color,
              opacity: 0, transform: "translateX(6px)",
              transition: "opacity 200ms, transform 200ms"
            }}
          >
            Voir profil <ArrowRight size={11} />
          </div>
        </div>
      </div>
    </div>
  );
};

const EmptyState: React.FC = () => (
  <div style={{ padding: "80px 20px", textAlign: "center" }}>
    <Users size={48} style={{ color: T.muted, opacity: 0.2, margin: "0 auto 16px" }} />
    <h3 style={{ fontFamily: serif, fontSize: 24, color: T.muted, margin: 0 }}>No employees found</h3>
    <p style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>Try adjusting your search or filters.</p>
  </div>
);

export default EmployeesPage;
