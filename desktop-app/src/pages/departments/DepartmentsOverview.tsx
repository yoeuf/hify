import React, { useState, useMemo } from "react";
import { 
  Building2,
  Search, 
  Activity,
  LayoutGrid,
  List,
  ChevronRight,
  X
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import { useCustomDepartments } from "../../lib/departments";
import AddDepartmentDialog from "../../components/features/AddDepartmentDialog";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";
import DepartmentDetailPanel from "./DepartmentDetail";

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

const StatTile: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div style={{ textAlign: "center", padding: "12px 20px", minWidth: 100 }}>
    <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontFamily: serif, fontSize: 32, color: T.ink, lineHeight: 1, fontWeight: 400 }}>{value}</div>
  </div>
);

const DepartmentsOverview: React.FC = () => {
  const customDepts = useCustomDepartments();
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [viewMode, setViewMode] = useState<"row" | "card">("row");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: apiDepts = [], isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["trainingAssignments"],
    queryFn: api.trainingAssignments.list,
  });

  const { data: years = [] } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });

  const activeYear = useMemo(() => {
    return years.find(y => y.value === new Date().getFullYear()) || years[0];
  }, [years]);

  const allDepts = useMemo(() => {
    const apiDeptsWrapped = apiDepts.map(d => ({ ...d, isApi: true }));
    const customDeptsWrapped = customDepts.map(d => ({ ...d, isApi: false }));
    return [...apiDeptsWrapped, ...customDeptsWrapped];
  }, [apiDepts, customDepts]);

  const stats = useMemo(() => {
    const map = new Map<string, { employees: number; trainings: number; totalBudget: number; usedBudget: number; realizedCount: number }>();

    allDepts.forEach(d => {
      const deptId = String(d.id);
      const deptEmployees = employees.filter(e => String(e.department_id) === deptId);
      const deptAssignments = assignments.filter(a => String(a.department_id) === deptId && a.year_id === activeYear?.id);
      
      const totalBudget = deptAssignments.reduce((acc, a) => acc + (a.budget_override || 50000), 0);
      const usedBudget = deptAssignments
        .filter(a => a.status === "completed")
        .reduce((acc, a) => acc + (a.budget_override || 50000), 0);

      map.set(deptId, {
        employees: deptEmployees.length,
        trainings: deptAssignments.length,
        totalBudget,
        usedBudget,
        realizedCount: deptAssignments.filter(a => a.status === "completed").length
      });
    });

    return map;
  }, [allDepts, employees, assignments, activeYear]);

  const filteredDepts = useMemo(() => {
    return allDepts.filter(d => 
      String(d.id) !== "100" &&
      d.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [allDepts, searchTerm]);

  if (loadingDepts) {
    return (
      <div style={{ height: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <Activity className="animate-spin" size={32} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>Loading…</span>
      </div>
    );
  }


  return (
    <div style={{ position: "relative", minHeight: "100vh", paddingBottom: 100 }}>
      {/* Decorative Blobs */}
      <div style={{ position: "absolute", top: 300, left: -250, width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(225,29,72,0.06) 0%, transparent 70%)", pointerEvents: "none", filter: "blur(60px)" }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "24px 0 56px", gap: 32 }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontFamily: serif, fontSize: 84, lineHeight: 0.9, letterSpacing: "-0.03em", margin: 0, fontWeight: 400, color: T.ink }}>
              Departments <span style={{ fontStyle: "italic", color: T.primary, position: "relative" }}>
                overview
                <div style={{ position: "absolute", bottom: 8, left: 0, right: 0, height: 4, background: "rgba(227,18,30,0.12)", borderRadius: 2, zIndex: -1 }} />
              </span>
            </h1>
            <p style={{ color: T.ink2, fontSize: 18, marginTop: 24, maxWidth: 580, lineHeight: 1.6, fontWeight: 400 }}>
              Consolidated view of all organizational units. Monitor resource allocation, budget execution, and training progress for {activeYear?.value}.
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, flexShrink: 0 }}>
            <StatTile label="Departments" value={filteredDepts.length} />
            <StatTile label="Employees" value={employees.length} />
            <StatTile label="Trainings" value={assignments.filter(a => a.year_id === activeYear?.id).length} />
          </div>
        </div>

        {/* Floating toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", marginBottom: 32 }}>
          <div style={{ position: "relative", flex: 1, display: "flex", alignItems: "center" }}>
            <Search size={18} style={{ position: "absolute", left: 14, color: T.muted, opacity: 0.6 }} />
            <input 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)} 
              placeholder="Search for a department…" 
              style={{ 
                width: "100%", height: 48, padding: "0 16px 0 44px", border: "1px solid rgba(0,0,0,0.06)", 
                background: "rgba(255,255,255,0.7)", backdropFilter: "blur(8px)", borderRadius: 16, 
                fontFamily: sans, fontSize: 14, color: T.ink, outline: "none", transition: "all 200ms" 
              }} 
            />
            {searchTerm && <button onClick={() => setSearchTerm("")} style={{ position: "absolute", right: 12, background: "none", border: "none", cursor: "pointer", color: T.muted }}><X size={16} /></button>}
          </div>

          <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)", margin: "0 4px" }} />

          <div style={{ display: "flex", background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14, gap: 2 }}>
            {(["row", "card"] as const).map(mode => (
              <button 
                key={mode} 
                onClick={() => setViewMode(mode)} 
                style={{ 
                  width: 40, height: 40, borderRadius: 10, border: "none", cursor: "pointer", 
                  display: "flex", alignItems: "center", justifyContent: "center", 
                  background: viewMode === mode ? "#fff" : "transparent", 
                  color: viewMode === mode ? T.primary : T.muted, 
                  boxShadow: viewMode === mode ? "0 4px 10px rgba(0,0,0,0.08)" : "none", 
                  transition: "all 300ms cubic-bezier(0.34,1.56,0.64,1)" 
                }}
              >
                {mode === "row" ? <List size={18} /> : <LayoutGrid size={18} />}
              </button>
            ))}
          </div>

          <PlusRotateButton primary="#E3121E" onClick={() => setAdding(true)} style={{ width: 48, height: 48, borderRadius: 18 }} />
        </div>

        {/* Row mode column headers */}
        {viewMode === "row" && filteredDepts.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 100px 100px 180px 48px", padding: "6px 24px", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 4 }}>
            <div>Department</div>
            <div style={{ textAlign: "center" }}>Staff</div>
            <div style={{ textAlign: "center" }}>Trainings</div>
            <div>Budget Usage</div>
            <div />
          </div>
        )}

        {/* Department list */}
        {viewMode === "row" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filteredDepts.map((d, idx) => {
              const s = stats.get(String(d.id)) || { employees: 0, trainings: 0, totalBudget: 0, usedBudget: 0, realizedCount: 0 };
              const progress = s.totalBudget > 0 ? (s.usedBudget / s.totalBudget) * 100 : 0;
              const theme = { L: 0.97, C: 0.02, H: 15 }; // Crimson red theme
              const color = "#e11d48"; // Brand crimson
              
              return (
                <Row key={d.id} height={88} theme={theme} onClick={() => setSelectedDeptId(String(d.id))} config={{ iridescence: 0.05, specularOpacity: 0.1, glow: 0.8, tiltMaxX: 0, tiltMaxY: 0 }} style={{ boxShadow: `0 0 30px 0 ${color}08` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "0 24px", height: "100%" }}>
                    <div style={{ width: 42, height: 42, borderRadius: 12, flexShrink: 0, background: "rgba(0,0,0,0.03)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Building2 size={20} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                        <span style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, color: T.muted, textTransform: "uppercase" }}>Ref {String(idx + 1).padStart(3, '0')}</span>
                        {d.isApi && <span style={{ fontSize: 7, fontWeight: 900, background: "rgba(227,18,30,0.08)", color: T.primary, padding: "1px 4px", borderRadius: 4, textTransform: "uppercase" }}>System</span>}
                      </div>
                      <h3 style={{ fontFamily: serif, fontSize: 18, fontWeight: 600, margin: 0, color: T.ink, lineHeight: 1.1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</h3>
                    </div>
                    <div style={{ textAlign: "center", flexShrink: 0, minWidth: 100 }}>
                      <div style={{ fontFamily: mono, fontSize: 15, fontWeight: 700, color: T.ink }}>{s.employees}</div>
                      <div style={{ fontFamily: mono, fontSize: 8, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>Staff</div>
                    </div>
                    <div style={{ textAlign: "center", flexShrink: 0, minWidth: 100 }}>
                      <div style={{ fontFamily: mono, fontSize: 15, fontWeight: 700, color: T.ink }}>{s.realizedCount}<span style={{ color: T.muted, fontSize: 12 }}>/{s.trainings}</span></div>
                      <div style={{ fontFamily: mono, fontSize: 8, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>Trainings</div>
                    </div>
                    <div style={{ flexShrink: 0, minWidth: 180 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
                        <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: T.ink }}>{fmt(s.usedBudget)} <span style={{ fontSize: 9, color: T.muted }}>DA</span></div>
                        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: progress >= 100 ? "#059669" : T.primary }}>{Math.round(progress)}%</span>
                      </div>
                      <div style={{ height: 4, borderRadius: 2, background: T.surface, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${progress}%`, background: progress >= 100 ? "#059669" : T.primary, borderRadius: 2, transition: "width 600ms cubic-bezier(0.34,1.56,0.64,1)", boxShadow: `0 0 6px ${T.primary}33` }} />
                      </div>
                    </div>
                    <ChevronRight size={15} style={{ color: T.muted, flexShrink: 0 }} />
                  </div>
                </Row>
              );
            })}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(256px, 1fr))", gap: 24 }}>
            {filteredDepts.map((d, idx) => {
              const s = stats.get(String(d.id)) || { employees: 0, trainings: 0, totalBudget: 0, usedBudget: 0, realizedCount: 0 };
              const progress = s.totalBudget > 0 ? (s.usedBudget / s.totalBudget) * 100 : 0;
              const theme = { L: 0.97, C: 0.02, H: 15 }; // Crimson red theme
              const color = "#e11d48"; // Brand crimson
              
              return (
                <Card key={d.id} width="100%" height={220} theme={theme} onClick={() => setSelectedDeptId(String(d.id))} config={{ contrast: 0.1, lift: 12, scale: 1.02, glow: 0.8, iridescence: 0.1 }} style={{ boxShadow: `0 20px 40px -12px ${color}15` }}>
                  <div style={{ padding: "20px", height: "100%", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, background: "rgba(0,0,0,0.03)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Building2 size={20} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                          <span style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, color: T.muted }}>Ref {String(idx + 1).padStart(3, '0')}</span>
                          {d.isApi && <span style={{ fontSize: 7, fontWeight: 900, background: "rgba(227,18,30,0.08)", color: T.primary, padding: "1px 4px", borderRadius: 4 }}>System</span>}
                        </div>
                        <h3 style={{ fontFamily: serif, fontSize: 18, fontWeight: 600, margin: 0, color: T.ink, lineHeight: 1.1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</h3>
                      </div>
                    </div>
                    
                    <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                      <div>
                        <div style={{ fontFamily: mono, fontSize: 16, fontWeight: 700, color: T.ink }}>{s.employees}</div>
                        <div style={{ fontFamily: mono, fontSize: 8, color: T.muted, textTransform: "uppercase" }}>Staff</div>
                      </div>
                      <div>
                        <div style={{ fontFamily: mono, fontSize: 16, fontWeight: 700, color: T.ink }}>{s.realizedCount}<span style={{ color: T.muted, fontSize: 12 }}>/{s.trainings}</span></div>
                        <div style={{ fontFamily: mono, fontSize: 8, color: T.muted, textTransform: "uppercase" }}>Trainings</div>
                      </div>
                    </div>

                    <div style={{ flex: 1 }} />
                    
                    <div style={{ paddingTop: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                        <span style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>{fmt(s.usedBudget)} DA</span>
                        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: progress >= 100 ? "#059669" : T.primary }}>{Math.round(progress)}%</span>
                      </div>
                      <div style={{ height: 4, borderRadius: 2, background: T.surface, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${progress}%`, background: progress >= 100 ? "#059669" : T.primary, borderRadius: 2, transition: "width 600ms cubic-bezier(0.34,1.56,0.64,1)" }} />
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {filteredDepts.length === 0 && (
          <div style={{ padding: "120px 20px", textAlign: "center" }}>
            <div style={{ position: "relative", display: "inline-block", marginBottom: 24 }}>
              <Building2 size={64} style={{ color: T.primary, opacity: 0.1 }} />
              <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle, rgba(227,18,30,0.1) 0%, transparent 70%)", filter: "blur(20px)" }} />
            </div>
            <h3 style={{ fontFamily: serif, fontSize: 32, color: T.ink, fontStyle: "italic", margin: "0 0 16px", fontWeight: 400 }}>
              No results found
            </h3>
            <p style={{ color: T.muted, fontSize: 15, maxWidth: 400, margin: "0 auto 32px", lineHeight: 1.6 }}>
              Adjust your search or add a new department to the organization.
            </p>
            <button 
              onClick={() => setSearchTerm("")} 
              style={{ background: T.primary, color: "#fff", border: "none", padding: "14px 32px", borderRadius: 14, cursor: "pointer", fontFamily: sans, fontSize: 14, fontWeight: 700, boxShadow: `0 10px 20px ${T.primary}33`, transition: "all 200ms" }}
            >
              Reset search
            </button>
          </div>
        )}

        {selectedDeptId && (
        <DepartmentDetailPanel 
          id={selectedDeptId} 
          onClose={() => setSelectedDeptId(null)} 
        />
      )}

      <AddDepartmentDialog 
        open={adding} 
        onClose={() => setAdding(false)} 
      />
      </div>
    </div>
  );
};

export default DepartmentsOverview;
