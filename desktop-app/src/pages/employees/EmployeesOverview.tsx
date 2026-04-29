import React, { useState, useMemo, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  Users,
  ShieldCheck,
  Loader2,
  X,
  ChevronRight,
  LayoutGrid,
  List,
  Building2,
  ChevronDown,
  Check
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";
import EmployeeDetailPanel from "./EmployeeDetail";
import { useToast } from "../../components/ui/toast-tsx";
import type { Department, Grade } from "@hify/shared";

/* ── Per-grade accent palette ─────────────────────────────────────────── */
const GRADE_CONFIG: Record<string, { color: string; bg: string; avatarBg: string; border: string; theme: any }> = {
  cadre:      { color: "#3b82f6", bg: "rgba(59,130,246,0.03)", avatarBg: "#dbeafe", border: "rgba(59,130,246,0.2)", theme: { L: 0.98, C: 0.01, H: 220 } },
  maitrise:   { color: "#10b981", bg: "rgba(16,185,129,0.03)", avatarBg: "#d1fae5", border: "rgba(16,185,129,0.2)", theme: { L: 0.98, C: 0.01, H: 160 } },
  "maîtrise": { color: "#10b981", bg: "rgba(16,185,129,0.03)", avatarBg: "#d1fae5", border: "rgba(16,185,129,0.2)", theme: { L: 0.98, C: 0.01, H: 160 } },
  execution:  { color: "#f59e0b", bg: "rgba(245,158,11,0.03)",  avatarBg: "#fef3c7", border: "rgba(245,158,11,0.2)",  theme: { L: 0.98, C: 0.01, H: 45  } },
  "exécution":{ color: "#f59e0b", bg: "rgba(245,158,11,0.03)",  avatarBg: "#fef3c7", border: "rgba(245,158,11,0.2)",  theme: { L: 0.98, C: 0.01, H: 45  } },
};

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

const EmployeesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const qc = useQueryClient();
  const toast = useToast();

  const initialDeptId = searchParams.get("deptId");
  const [searchTerm, setSearchTerm] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [ateFilter, setAteFilter] = useState(false);
  const [deptFilter, setDeptFilter] = useState<number[]>(initialDeptId ? [Number(initialDeptId)] : []);
  const [viewMode, setViewMode] = useState<"row" | "card">("row");
  const [selectedEmpId, setSelectedEmpId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Sync state with URL params
  useEffect(() => {
    const dId = searchParams.get("deptId");
    if (dId) setDeptFilter([Number(dId)]);
  }, [searchParams]);

  const { data: employees = [], isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: departments = [], isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const filteredEmployees = useMemo(() => {
    return employees.filter(e => {
      const matchesSearch = e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (e.speciality?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
      const matchesGrade = gradeFilter === "ALL" || e.grade?.toLowerCase() === gradeFilter.toLowerCase();
      const matchesDept = deptFilter.length === 0 || deptFilter.includes(Number(e.department_id));
      const matchesAte = !ateFilter || e.ate_status === "active";
      return matchesSearch && matchesGrade && matchesDept && matchesAte;
    });
  }, [employees, searchTerm, gradeFilter, ateFilter, deptFilter]);

  const deptMap = useMemo(() => {
    const map = new Map<number, string>();
    departments.forEach(d => map.set(d.id!, d.name));
    return map;
  }, [departments]);

  const clearDeptFilter = () => {
    searchParams.delete("deptId");
    setSearchParams(searchParams);
    setDeptFilter([]);
  };

  if (loadingEmployees || loadingDepts) {
    return (
      <div style={{ height: "80vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <Loader2 className="animate-spin" size={32} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>Loading workforce…</span>
      </div>
    );
  }

  return (
    <div style={{ position: "relative", minHeight: "100vh", paddingBottom: 100 }}>
      {/* Background Ambience */}
      <div style={{ position: "absolute", top: 200, right: -200, width: 600, height: 600, background: "radial-gradient(circle, rgba(227,18,30,0.04) 0%, transparent 70%)", pointerEvents: "none", filter: "blur(60px)" }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "24px 0 56px", gap: 32 }}>
          <div>
            <h1 style={{ fontFamily: serif, fontSize: 84, lineHeight: 0.9, letterSpacing: "-0.03em", margin: 0, fontWeight: 400, color: T.ink }}>
              {deptFilter.length === 1 ? "Direction " : "Personnel "}
              <span style={{ fontStyle: "italic", color: T.primary }}>Overview</span>
            </h1>
            {deptFilter.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 16, padding: "6px 12px", background: "rgba(227,18,30,0.06)", borderRadius: 8, width: "fit-content" }}>
                <span style={{ fontFamily: mono, fontSize: 11, color: T.primary, fontWeight: 700, textTransform: "uppercase" }}>
                  {deptFilter.length === 1 ? (deptMap.get(deptFilter[0]) || "Unknown") : `${deptFilter.length} Directions Selected`}
                </span>
                <button onClick={clearDeptFilter} style={{ background: 'none', border: 'none', color: T.primary, cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 0 }}><X size={14} /></button>
              </div>
            )}
          </div>
          
          <div style={{ display: "flex", gap: 32 }}>
            <HeaderStat label="Total Staff" value={fmt(employees.length)} />
            <HeaderStat label="Current Filter" value={fmt(filteredEmployees.length)} />
          </div>
        </div>

        {/* Floating toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", marginBottom: 32 }}>
          <div style={{ position: "relative", flex: 1, display: "flex", alignItems: "center" }}>
            <Search size={18} style={{ position: "absolute", left: 14, color: T.muted, opacity: 0.6 }} />
            <input 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for an agent…"
              style={{
                width: "100%", height: 48, padding: "0 16px 0 44px", border: "1px solid rgba(0,0,0,0.06)",
                background: "rgba(255,255,255,0.7)", backdropFilter: "blur(8px)", borderRadius: 16,
                fontFamily: sans, fontSize: 14, color: T.ink, outline: "none", transition: "all 200ms"
              }}
            />
            {searchTerm && <button onClick={() => setSearchTerm("")} style={{ position: "absolute", right: 12, background: "none", border: "none", cursor: "pointer", color: T.muted }}><X size={16} /></button>}
          </div>
          
          <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)", margin: "0 4px" }} />

          <FPills 
            options={[
              { v: "ALL", l: "All" },
              { v: "CADRE", l: "Cdr." },
              { v: "MAITRISE", l: "Mtr." },
              { v: "EXECUTION", l: "Exe." }
            ]} 
            value={gradeFilter} 
            onChange={v => setGradeFilter(v)} 
          />

          <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)", margin: "0 4px" }} />

          <button
            onClick={() => setAteFilter(a => !a)}
            style={{
              height: 44, padding: "0 18px", borderRadius: 14, cursor: "pointer", fontSize: 10, fontWeight: 800, letterSpacing: "0.05em", textTransform: "uppercase", fontFamily: mono,
              background: ateFilter ? "rgba(34,197,94,0.08)" : "rgba(255,255,255,0.4)", 
              backdropFilter: "blur(4px)", 
              color: ateFilter ? "#22c55e" : T.muted, 
              border: `1px solid ${ateFilter ? "#22c55e" : "rgba(0,0,0,0.08)"}`, 
              boxShadow: ateFilter ? "0 0 12px rgba(34,197,94,0.25)" : "none",
              transition: "all 300ms cubic-bezier(0.4, 0, 0.2, 1)",
              display: "flex", alignItems: "center", gap: 8
            }}
          >
            <ShieldCheck size={14} /> ATE
          </button>

          <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)", margin: "0 4px" }} />

          <DeptMultiSelect departments={departments} value={deptFilter} onChange={setDeptFilter} />

          <div style={{ width: 1, height: 32, background: "rgba(0,0,0,0.08)", margin: "0 4px" }} />

          <div style={{ display: "flex", background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14, gap: 2 }}>
            {(["row", "card"] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                style={{
                  width: 40, height: 40, borderRadius: 10, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                  background: viewMode === mode ? "#fff" : "transparent",
                  color: viewMode === mode ? T.primary : T.muted,
                  boxShadow: viewMode === mode ? "0 4px 10px rgba(0,0,0,0.08)" : "none", transition: "all 300ms cubic-bezier(0.34,1.56,0.64,1)"
                }}
              >
                {mode === "row" ? <List size={18} /> : <LayoutGrid size={18} />}
              </button>
            ))}
          </div>

          <PlusRotateButton primary={T.primary} style={{ width: 48, height: 48, borderRadius: 18 }} onClick={() => setCreateOpen(true)} />
        </div>

        {/* Content */}
        {viewMode === "row" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filteredEmployees.map((e) => {
              const cfg = GRADE_CONFIG[e.grade?.toLowerCase() || ""] || GRADE_CONFIG.execution;
              return (
                <Row key={e.id} height={80} theme={cfg.theme} onClick={() => setSelectedEmpId(e.id || null)} config={{ iridescence: 0.05, specularOpacity: 0.1, glow: 0.8, tiltMaxX: 0, tiltMaxY: 0 }} style={{ boxShadow: `0 4px 20px -5px ${cfg.color}10` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "0 24px", height: "100%" }}>
                    <div style={{ width: 44, height: 44, borderRadius: 14, background: cfg.avatarBg, color: cfg.color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 18, fontFamily: serif, border: `1px solid ${cfg.border}` }}>
                      {e.name.charAt(0)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                        <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: T.muted, textTransform: "uppercase" }}>ID-{String(e.id).padStart(4,'0')}</span>
                        {e.ate_status === "active" && <span style={{ fontSize: 7, fontWeight: 900, background: "rgba(34,197,94,0.1)", color: "#22c55e", padding: "1px 5px", borderRadius: 4, textTransform: "uppercase" }}>ATE</span>}
                      </div>
                      <h3 style={{ fontFamily: serif, fontSize: 20, fontWeight: 600, margin: 0, color: T.ink, lineHeight: 1.1 }}>{e.name}</h3>
                    </div>
                    <div style={{ flexShrink: 0, minWidth: 140 }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>Grade</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: cfg.color, display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ width: 6, height: 6, borderRadius: 3, background: cfg.color }} />
                        {e.grade}
                      </div>
                    </div>
                    <div style={{ flexShrink: 0, minWidth: 200 }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>Department</div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: T.ink2, display: "flex", alignItems: "center", gap: 8 }}>
                        <Building2 size={14} style={{ opacity: 0.4 }} />
                        {e.department_id ? (deptMap.get(Number(e.department_id)) || "Unknown") : "Unassigned"}
                      </div>
                    </div>
                    <div style={{ flexShrink: 0, minWidth: 160 }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>Speciality</div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: T.ink2 }}>{e.speciality || "—"}</div>
                    </div>
                    <ChevronRight size={18} style={{ color: T.muted, opacity: 0.3 }} />
                  </div>
                </Row>
              );
            })}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
            {filteredEmployees.map(e => {
              const cfg = GRADE_CONFIG[e.grade?.toLowerCase() || ""] || GRADE_CONFIG.execution;
              return (
                <Card 
                  key={e.id} width="100%" height={260} theme={cfg.theme} onClick={() => setSelectedEmpId(e.id || null)} 
                  config={{ contrast: 0.05, lift: 8, scale: 1.01, glow: 1.0, iridescence: 0.1 }}
                  style={{ boxShadow: `0 20px 40px -15px ${cfg.color}20` }}
                >
                  <div style={{ padding: "24px", height: "100%", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                      <div style={{ width: 56, height: 56, borderRadius: 18, background: cfg.avatarBg, color: cfg.color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 24, fontFamily: serif, border: `1px solid ${cfg.border}` }}>
                        {e.name.charAt(0)}
                      </div>
                      {e.ate_status === "active" && (
                        <div style={{ padding: "5px 10px", background: "rgba(34,197,94,0.1)", color: "#22c55e", borderRadius: 8, display: "flex", alignItems: "center", gap: 6 }}>
                           <ShieldCheck size={14} />
                          <span style={{ fontSize: 10, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.05em" }}>ATE</span>
                        </div>
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: T.muted, textTransform: "uppercase", marginBottom: 4 }}>{e.grade} · ID-{e.id}</div>
                      <h3 style={{ fontFamily: serif, fontSize: 24, fontWeight: 600, margin: 0, color: T.ink, lineHeight: 1.1, marginBottom: 8 }}>{e.name}</h3>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, color: T.muted, fontSize: 13, fontWeight: 600 }}>
                        <Building2 size={14} />
                        {e.department_id ? (deptMap.get(Number(e.department_id)) || "Unknown") : "Unassigned"}
                      </div>
                    </div>
                    <div style={{ marginTop: "auto", paddingTop: 16, borderTop: "1px solid rgba(0,0,0,0.04)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: T.ink2 }}>{e.speciality || "Generalist"}</span>
                      <div style={{ color: cfg.color, display: "flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 900, textTransform: "uppercase" }}>
                        View Profile <ChevronRight size={12} />
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {filteredEmployees.length === 0 && (
          <div style={{ padding: "100px 0", textAlign: "center" }}>
            <Users size={64} style={{ color: T.muted, opacity: 0.1, margin: "0 auto 24px" }} />
            <h3 style={{ fontFamily: serif, fontSize: 32, color: T.muted, fontWeight: 400 }}>No agents found</h3>
            <p style={{ color: T.muted, fontSize: 16 }}>Try adjusting your search or filters.</p>
          </div>
        )}
      </div>

      {selectedEmpId && (
        <EmployeeDetailPanel
          id={selectedEmpId}
          onClose={() => setSelectedEmpId(null)}
        />
      )}

      {createOpen && (
        <CreateEmployeeDialog
          departments={departments}
          onClose={() => setCreateOpen(false)}
          onSaved={async (data) => {
            await api.employees.create(data);
            qc.invalidateQueries({ queryKey: ["employees"] });
            toast.success("Agent créé", { description: `"${data.name}" a été ajouté.` });
            setCreateOpen(false);
          }}
        />
      )}
    </div>
  );
};

/* ── Micro Components (MIRRORING BUDGET.TSX) ─────────────────────────── */

const HeaderStat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div style={{ textAlign: "right" }}>
    <div style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 6 }}>{label}</div>
    <div style={{ fontFamily: serif, fontSize: 40, color: T.ink, lineHeight: 1, fontWeight: 400 }}>{value}</div>
  </div>
);

const FPills: React.FC<{ options: { v: string; l: string }[]; value: string; onChange: (v: string) => void }> = ({ options, value, onChange }) => (
  <div style={{ display: "flex", background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 14, gap: 2 }}>
    {options.map(o => (
      <button key={o.v} onClick={() => onChange(o.v)} style={{ padding: "8px 14px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", background: value === o.v ? "#fff" : "transparent", color: value === o.v ? T.primary : T.muted, boxShadow: value === o.v ? "0 4px 10px rgba(0,0,0,0.08)" : "none", transition: "all 300ms cubic-bezier(0.34,1.56,0.64,1)" }}>{o.l}</button>
    ))}
  </div>
);

const DeptMultiSelect: React.FC<{ departments: Department[]; value: number[]; onChange: (v:number[])=>void }> = ({ departments, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative", flexShrink: 0 }}>
      <button onClick={() => setOpen(o => !o)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 12, border: `1px solid ${value.length > 0 ? T.primary + "44" : "rgba(0,0,0,0.08)"}`, background: value.length > 0 ? "rgba(227,18,30,0.04)" : "rgba(255,255,255,0.4)", backdropFilter: "blur(4px)", cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: value.length > 0 ? T.primary : T.muted, transition: "all 200ms" }}>
        <Building2 size={12} />
        {value.length === 0 ? "Directions" : `${value.length} direction${value.length > 1 ? "s" : ""}`}
        <ChevronDown size={11} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 250ms cubic-bezier(0.34,1.56,0.64,1)" }} />
      </button>
      {open && (
        <div style={{ position:"absolute", top:"calc(100% + 6px)", right:0, zIndex:100, background:T.bg, border:`1px solid ${T.border}`, borderRadius:14, padding:8, minWidth:220, maxHeight:280, overflowY:"auto", boxShadow:"0 12px 32px rgba(0,0,0,0.12)", animation:"legendFadeIn 160ms ease-out" }}>
          {value.length > 0 && <button onClick={()=>onChange([])} style={{ width:"100%", padding:"6px 10px", marginBottom:4, borderRadius:8, border:"none", background:"rgba(227,18,30,0.06)", color:T.primary, cursor:"pointer", fontFamily:mono, fontSize:9, fontWeight:800, textTransform:"uppercase", textAlign:"left" }}>Clear all</button>}
          {departments.map(d=>{
            const checked = value.includes(d.id as number);
            return (
              <label key={d.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 10px", borderRadius:8, cursor:"pointer", background:checked?"rgba(227,18,30,0.05)":"transparent", transition:"background 140ms" }}
                onClick={()=>onChange(checked?value.filter(v=>v!==d.id):[...value,d.id as number])}>
                <div style={{ width:16, height:16, borderRadius:4, flexShrink:0, border:`1.5px solid ${checked?T.primary:T.border}`, background:checked?T.primary:"transparent", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 140ms" }}>
                  {checked && <Check size={10} color="#fff"/>}
                </div>
                <span style={{ fontFamily:sans, fontSize:13, color:T.ink }}>{d.name}</span>
              </label>
            );
          })}
        </div>
      )}
      <style>{`
        @keyframes legendFadeIn { from{opacity:0;transform:translateY(-4px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
    </div>
  );
};

// ─── CustomSelect ────────────────────────────────────────────────────────────

const CustomSelect: React.FC<{
  label?: string;
  value: string | number | undefined;
  options: { value: string | number; label: string }[];
  onChange: (v: any) => void;
  placeholder?: string;
}> = ({ label, value, options, onChange, placeholder }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const selected = options.find(o => String(o.value) === String(value));
  const FL = ({ children }: { children: React.ReactNode }) => <label style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted, marginBottom: 8, display: "block" }}>{children}</label>;

  return (
    <div ref={ref} style={{ position: "relative", width: "100%" }}>
      {label && <FL>{label}</FL>}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        style={{
          width: "100%", height: 44, padding: "0 16px", borderRadius: 12,
          border: "1px solid rgba(0,0,0,0.06)", background: "rgba(255,255,255,0.6)",
          backdropFilter: "blur(4px)", display: "flex", alignItems: "center",
          justifyContent: "space-between", cursor: "pointer", fontFamily: sans,
          fontSize: 14, color: value ? T.ink : T.muted, transition: "all 200ms",
          outline: "none"
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {selected ? selected.label : (placeholder || "Select…")}
        </span>
        <ChevronDown size={14} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 250ms cubic-bezier(0.34,1.56,0.64,1)", opacity: 0.5 }} />
      </button>
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0,
          zIndex: 1000, background: "rgba(255,255,255,0.95)", backdropFilter: "blur(16px)",
          border: `1px solid ${T.border}`, borderRadius: 14, padding: 6,
          maxHeight: 220, overflowY: "auto", boxShadow: "0 12px 32px rgba(0,0,0,0.12)",
          animation: "legendFadeIn 160ms ease-out"
        }}>
          {options.map(o => (
            <div
              key={o.value}
              onClick={() => { onChange(o.value); setOpen(false); }}
              style={{
                padding: "10px 12px", borderRadius: 8, cursor: "pointer",
                background: String(o.value) === String(value) ? "rgba(227,18,30,0.05)":"transparent",
                color: String(o.value) === String(value) ? T.primary : T.ink,
                fontFamily: sans, fontSize: 13, fontWeight: String(o.value) === String(value) ? 600 : 400,
                transition: "all 120ms", display: "flex", alignItems: "center", justifyContent: "space-between"
              }}
            >
              {o.label}
              {String(o.value) === String(value) && <Check size={14} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── CustomDateInput ─────────────────────────────────────────────────────────

const CustomDateInput: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}> = ({ label, value, onChange, placeholder }) => {
  const [displayValue, setDisplayValue] = useState("");

  useEffect(() => {
    if (value && value.includes("-")) {
      const [y, m, d] = value.split("-");
      if (y && m && d) setDisplayValue(`${m}/${d}/${y}`);
    } else if (!value) {
      setDisplayValue("");
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    const raw = input.replace(/\D/g, "").slice(0, 8);
    
    let formatted = "";
    if (raw.length > 0) formatted += raw.slice(0, 2);
    if (raw.length > 2) formatted += "/" + raw.slice(2, 4);
    if (raw.length > 4) formatted += "/" + raw.slice(4, 8);
    
    setDisplayValue(formatted);

    if (raw.length === 8) {
      const m = raw.slice(0, 2);
      const d = raw.slice(2, 4);
      const y = raw.slice(4, 8);
      onChange(`${y}-${m}-${d}`);
    } else {
      onChange("");
    }
  };

  const FL = ({ children }: { children: React.ReactNode }) => <label style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted, marginBottom: 8, display: "block" }}>{children}</label>;
  const IS = (): React.CSSProperties => ({ width: "100%", height: 44, padding: "0 16px", borderRadius: 12, border: "1px solid rgba(0,0,0,0.06)", background: "rgba(255,255,255,0.8)", fontFamily: sans, fontSize: 14, color: T.ink, outline: "none", transition: "all 200ms", boxSizing: "border-box" });

  return (
    <div style={{ width: "100%" }}>
      <FL>{label}</FL>
      <input
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder || "MM/DD/YYYY"}
        style={{ ...IS(), background: "rgba(0,0,0,0.02)" }}
      />
    </div>
  );
};

// ─── CreateEmployeeDialog ────────────────────────────────────────────────────

interface CreateEmployeeForm {
  id?: number;
  name: string; grade: Grade; department_id?: number;
  speciality: string; ate_status: "none" | "active" | "inactive";
  start_date: string; is_active: boolean;
}

const CreateEmployeeDialog: React.FC<{
  departments: Department[];
  onClose: () => void;
  onSaved: (data: CreateEmployeeForm) => Promise<void>;
}> = ({ departments, onClose, onSaved }) => {
  const [form, setForm] = useState<CreateEmployeeForm>({
    name: "", grade: "execution", department_id: undefined,
    speciality: "", ate_status: "none", start_date: "", is_active: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.documentElement.style.overflow = "auto";
      document.body.style.overflow = "auto";
    };
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { setError("Le nom est requis."); return; }
    setSaving(true); setError(null);
    try { await onSaved(form); }
    catch (err) { setError(err instanceof Error ? err.message : "Erreur lors de la création."); setSaving(false); }
  }

  const IS = (): React.CSSProperties => ({ width: "100%", height: 44, padding: "0 16px", borderRadius: 12, border: "1px solid rgba(0,0,0,0.06)", background: "rgba(255,255,255,0.8)", fontFamily: sans, fontSize: 14, color: T.ink, outline: "none", transition: "all 200ms", boxSizing: "border-box" });
  const FL = ({ children }: { children: React.ReactNode }) => <label style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted, marginBottom: 8, display: "block" }}>{children}</label>;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 90, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(16,14,12,0.12)", backdropFilter: "blur(4px)" }} />
      <div
        className="hify-glass"
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 600,
          borderRadius: 32,
          boxShadow: "0 32px 80px -16px rgba(0,0,0,0.2)",
          animation: "modalFadeIn 250ms cubic-bezier(0.22,1,0.36,1)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column"
        }}
      >
        {/* Header */}
        <div style={{ padding: "24px 32px", borderBottom: "1px solid rgba(0,0,0,0.06)", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(227,18,30,0.08)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}><Users size={20} /></div>
            <div>
              <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 2 }}>Workforce Directory</div>
              <h2 style={{ fontFamily: serif, fontSize: 24, fontWeight: 400, margin: 0, color: T.ink }}>New Employee</h2>
            </div>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}><X size={16} /></button>
        </div>

        {/* Form Content */}
        <form onSubmit={submit} style={{ padding: "32px", display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 16 }}>
            <div>
              <FL>Employee ID</FL>
              <input
                type="text"
                value={form.id || ""}
                onChange={e => setForm(f => ({ ...f, id: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : undefined }))}
                placeholder="0000"
                style={IS()}
              />
            </div>
            <div>
              <FL>Full Name</FL>
              <input
                autoFocus
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. John Doe"
                style={{ ...IS(), fontSize: 18, background: "rgba(0,0,0,0.02)" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <FL>Grade</FL>
              <div style={{ display: "flex", gap: 4, background: "rgba(0,0,0,0.03)", padding: 4, borderRadius: 14, height: 44, boxSizing: "border-box", border: "1px solid rgba(0,0,0,0.05)" }}>
                {[
                  { v: "cadre", l: "Cadre", c: "#3b82f6", bg: "rgba(59,130,246,0.12)" },
                  { v: "maitrise", l: "Maîtrise", c: "#10b981", bg: "rgba(16,185,129,0.12)" },
                  { v: "execution", l: "Exécution", c: "#f59e0b", bg: "rgba(245,158,11,0.12)" }
                ].map(o => {
                  const active = form.grade === o.v;
                  return (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, grade: o.v as any }))}
                      style={{
                        flex: 1, height: "100%", borderRadius: 10, cursor: "pointer",
                        fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em",
                        transition: "all 300ms cubic-bezier(0.4, 0, 0.2, 1)",
                        background: active ? o.bg : "transparent",
                        color: active ? o.c : T.muted,
                        border: active ? `1px solid ${o.c}44` : "none",
                        boxShadow: active ? `0 0 15px ${o.c}22` : "none"
                      }}
                    >
                      {o.l}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <FL>ATE Status</FL>
              <div style={{ display: "flex", gap: 4, background: "rgba(0,0,0,0.03)", padding: 4, borderRadius: 14, height: 44, boxSizing: "border-box", border: "1px solid rgba(0,0,0,0.05)" }}>
                {[
                  { v: "none", l: "None" },
                  { v: "active", l: "ATE" },
                  { v: "inactive", l: "Inactive" }
                ].map(o => {
                  const active = form.ate_status === o.v;
                  const isAte = o.v === "active";
                  return (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, ate_status: o.v as any }))}
                      style={{
                        flex: 1, height: "100%", borderRadius: 10, cursor: "pointer",
                        fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em",
                        transition: "all 300ms cubic-bezier(0.4, 0, 0.2, 1)",
                        background: active ? (isAte ? "rgba(34,197,94,0.12)" : "#fff") : "transparent",
                        color: active ? (isAte ? "#22c55e" : T.primary) : T.muted,
                        border: active && isAte ? "1px solid rgba(34,197,94,0.4)" : "none",
                        boxShadow: active ? (isAte ? "0 0 15px rgba(34,197,94,0.2)" : "0 4px 12px rgba(0,0,0,0.08)") : "none"
                      }}
                    >
                      {o.l}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <CustomSelect
            label="Department / Unit"
            value={form.department_id}
            onChange={v => setForm(f => ({ ...f, department_id: v }))}
            placeholder="— Unassigned —"
            options={departments.map(d => ({ value: d.id!, label: d.name }))}
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <FL>Speciality</FL>
              <input style={IS()} value={form.speciality} onChange={e => setForm(f => ({ ...f, speciality: e.target.value }))} placeholder="e.g. Navigation" />
            </div>
            <CustomDateInput
              label="Start Date"
              value={form.start_date}
              onChange={v => setForm(f => ({ ...f, start_date: v }))}
            />
          </div>

          {error && (
            <div style={{ fontFamily: mono, fontSize: 11, color: T.primary, background: "rgba(227,18,30,0.06)", padding: "12px 16px", borderRadius: 12, border: "1px solid rgba(227,18,30,0.1)" }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", gap: 12, marginTop: 12, borderTop: "1px solid rgba(0,0,0,0.06)", paddingTop: 24 }}>
            <button type="button" onClick={onClose} style={{ flex: 1, height: 48, borderRadius: 12, border: `1px solid ${T.border}`, background: "rgba(255,255,255,0.5)", cursor: "pointer", fontFamily: sans, fontSize: 14, fontWeight: 600, color: T.muted }}>Cancel</button>
            <button
              type="submit"
              disabled={saving || !form.name.trim()}
              style={{
                flex: 2, height: 48, borderRadius: 12, border: "none",
                background: saving ? T.muted : T.primary, color: "#fff",
                fontFamily: mono, fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em",
                cursor: saving ? "not-allowed" : "pointer",
                boxShadow: saving ? "none" : `0 8px 20px ${T.primary}33`,
                transition: "all 200ms"
              }}
            >
              {saving ? "Creating…" : "Add to Workforce"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EmployeesPage;
