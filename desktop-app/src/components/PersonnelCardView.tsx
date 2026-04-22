import React, { useState, useMemo, memo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Filter, RotateCcw, Users, GraduationCap, ArrowUpRight } from "lucide-react";
import { Button } from "@hify/ui";

/* ── Types ──────────────────────────────────────────────────────────── */
export interface Employee {
  id: number | string;
  name: string;
  speciality?: string;
  grade?: string; // 'cadre', 'maitrise', 'execution'
  department_id: number | string;
  ate_status?: string; // 'none', 'active', 'inactive'
  is_active?: boolean;
}

export interface Department {
  id: number | string;
  name: string;
}

export interface TrainingHistory {
  id: number | string;
  employee_id: number | string;
}

export interface PersonnelCardViewProps {
  data: Employee[];
  sousDirections: Department[];
  historiques: TrainingHistory[];
  onRefresh?: () => void;
  onAdd?: () => void;
}

/* ── Aurora Design Tokens ────────────────────────────────────────────── */
const ACCENT = "#E4241C";
const INK = "#18160f";
const PAPER = "#f4f1ec";
const MUTED = "rgba(20,18,16,0.55)";
const RULE = "rgba(20,18,16,0.08)";

const T = {
  bg: "#f7f5f0",
  surface: "#ffffff",
  elevated: "#fbfaf6",
  ink: "#18160f",
  ink2: "#4a463b",
  muted: "#8a8374",
  muted2: "#b8b3a4",
  border: "rgba(24, 22, 15, 0.08)",
  borderStrong: "rgba(24, 22, 15, 0.16)",
  primary: "oklch(0.48 0.14 35)",
} as const;

const serif = `'Instrument Serif', 'Iowan Old Style', Georgia, serif`;
const sans = `'Inter', -apple-system, sans-serif`;
const mono = `'JetBrains Mono', ui-monospace, monospace`;

/* ── Grade Config ────────────────────────────────────────────────────── */
const GRADE_MAP: Record<string, any> = {
  cadre: { label: "C", color: "#3b82f6", bg: "rgba(59, 130, 246, 0.05)" },
  maitrise: { label: "M", color: "#10b981", bg: "rgba(16, 185, 129, 0.05)" },
  execution: { label: "E", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.05)" },
};

const getGradeCfg = (grade?: string) => GRADE_MAP[grade?.toLowerCase() || ""] || { label: "-", color: T.muted, bg: "transparent" };

/* ── Sub-components ────────────────────────────────────────────────────── */

const PersonneCard = memo(({ p, sdName, histCount, onClick }: any) => {
  const cfg = getGradeCfg(p.grade);
  const isAte = p.ate_status === "active";

  return (
    <div 
      onClick={() => onClick(p.id)}
      style={{
        background: T.surface,
        borderRadius: 16,
        border: `1px solid ${T.border}`,
        padding: '24px',
        cursor: 'pointer',
        transition: 'all 240ms ease',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
        overflow: 'hidden'
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = T.borderStrong;
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = "0 12px 24px rgba(24,22,15,0.06)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = T.border;
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = "0 2px 8px rgba(0,0,0,0.02)";
      }}
    >
      {/* Decorative Stripe */}
      <div style={{
        position: 'absolute',
        top: -20,
        left: -20,
        width: 80,
        height: 80,
        borderRadius: '50%',
        background: cfg.bg,
        filter: 'blur(20px)',
        pointerEvents: 'none'
      }} />

      {/* Badges */}
      <div style={{ position: 'absolute', top: 0, right: 0, display: 'flex' }}>
        {isAte && (
          <span style={{ 
            padding: '4px 8px', background: `${ACCENT}15`, color: ACCENT, 
            fontFamily: mono, fontSize: 8, fontWeight: 800, letterSpacing: '0.1em',
            borderBottom: `1px solid ${RULE}`, borderLeft: `1px solid ${RULE}`,
            borderRadius: '0 0 0 12px'
          }}>
            ATE
          </span>
        )}
        <span style={{ 
          padding: '4px 10px', background: cfg.bg, color: cfg.color, 
          fontFamily: mono, fontSize: 9, fontWeight: 800,
          borderBottom: `1px solid ${RULE}`, borderLeft: `1px solid ${RULE}`,
          borderRadius: isAte ? '0' : '0 0 0 12px'
        }}>
          {cfg.label}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, marginTop: 4 }}>
        <div style={{ 
          width: 48, height: 48, borderRadius: '50%', background: 'oklch(0.95 0.02 35)', 
          display: 'flex', alignItems: 'center', color: T.primary,
          boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)', flexShrink: 0,
          justifyContent: 'center'
        }}>
          <Users size={22} />
        </div>
        <div style={{ minWidth: 0 }}>
          <h4 style={{ 
            fontFamily: serif, fontSize: 20, fontWeight: 400, margin: 0, color: INK, 
            lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' 
          }}>
            {p.name}
          </h4>
          <div style={{ 
            fontFamily: mono, fontSize: 9, textTransform: 'uppercase', 
            letterSpacing: '0.12em', color: T.muted, marginTop: 4 
          }}>
            {p.speciality || "Agent"}
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${RULE}` }}>
          <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: T.muted }}>Direction</span>
          <span style={{ fontFamily: sans, fontSize: 11, fontWeight: 600, color: INK, textAlign: 'right', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {sdName}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
          <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: T.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
            <GraduationCap size={10} /> Formations
          </span>
          <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 800, color: INK }}>
            {histCount} Stages
          </span>
        </div>
      </div>

      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'flex-end' }}>
        <div style={{ 
          fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: 'uppercase', 
          letterSpacing: '0.1em', color: T.primary, display: 'flex', alignItems: 'center', gap: 4,
          opacity: 0.8
        }}>
          Voir Profil <ArrowUpRight size={12} />
        </div>
      </div>
    </div>
  );
});

/* ── Main View ────────────────────────────────────────────────────────── */

export const PersonnelCardView: React.FC<PersonnelCardViewProps> = ({
  data,
  sousDirections,
  historiques,
  onRefresh,
  onAdd
}) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [ateFilter, setAteFilter] = useState(false);

  const enrichedData = useMemo(() => {
    const sdMap = new Map(sousDirections.map(sd => [String(sd.id), sd.name]));
    const histCounts = new Map();
    
    historiques.forEach(h => {
      const eid = String(h.employee_id);
      histCounts.set(eid, (histCounts.get(eid) || 0) + 1);
    });

    return data.filter(p => {
      const sdName = sdMap.get(String(p.department_id)) || "";
      const searchStr = `${p.name} ${sdName} ${p.speciality || ""}`.toLowerCase();
      const term = searchTerm.toLowerCase();

      const matchSearch = !term || searchStr.includes(term);
      const pGrade = p.grade?.toLowerCase() || "";
      const matchGrade = gradeFilter === "ALL" || 
                         (gradeFilter === "C" && pGrade === "cadre") ||
                         (gradeFilter === "M" && pGrade === "maitrise") ||
                         (gradeFilter === "E" && pGrade === "execution");
      const matchAte = !ateFilter || p.ate_status === "active";

      return matchSearch && matchGrade && matchAte;
    }).map(p => ({
      ...p,
      computedSdName: sdMap.get(String(p.department_id)) || "Non affecté",
      computedHistCount: histCounts.get(String(p.id)) || 0
    }));
  }, [data, sousDirections, historiques, searchTerm, gradeFilter, ateFilter]);

  return (
    <div style={{ background: T.bg, minHeight: "100%", fontFamily: sans, color: T.ink, padding: "40px 48px 64px" }}>
      
      {/* ── Masthead ── */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28, gap: 32 }}>
        <div>
          <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.28em', textTransform: 'uppercase', color: T.muted }}>
            Direction Générale · Ressources Humaines
          </span>
          <h1 style={{ fontFamily: serif, fontSize: 64, lineHeight: 0.98, letterSpacing: "-0.015em", margin: "10px 0 0", fontWeight: 400, color: T.ink }}>
            Personnel <span style={{ fontStyle: "italic", color: T.primary }}>navigant & sol</span>
          </h1>
          <div style={{ fontSize: 14, color: T.ink2, marginTop: 12, maxWidth: 640, lineHeight: 1.55 }}>
            Base de données unifiée des agents — gestion des grades, spécialités et parcours de formation continue.
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.24em', textTransform: 'uppercase', color: T.muted }}>
            Effectif Total
          </span>
          <div style={{ fontFamily: serif, fontSize: 30, marginTop: 4, color: T.ink }}>
            {data.length} <span style={{ fontSize: 16, fontFamily: sans, fontWeight: 600, color: T.muted2 }}>AGENTS</span>
          </div>
        </div>
      </div>

      {/* ── Standardized Search Bar ── */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 12px",
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
        marginBottom: 32
      }}>
        <div style={{ position: "relative", flex: 1, display: 'flex', alignItems: 'center' }}>
          <Search size={16} style={{ position: "absolute", left: 12, color: T.muted, opacity: 0.6 }} />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un agent, une spécialité..."
            style={{
              width: "100%",
              height: "38px",
              padding: "0 14px 0 38px",
              fontFamily: sans,
              fontSize: 14,
              fontWeight: 500,
              color: INK,
              background: "transparent",
              border: "none",
              outline: "none",
            }}
          />
        </div>

        <div style={{ width: 1, height: 24, background: RULE, margin: "0 4px" }} />

        <div style={{ display: 'flex', background: '#f0f0f0', padding: 2, borderRadius: 10, gap: 2 }}>
          {["ALL", "C", "M", "E"].map((g) => (
            <Button
              key={g}
              variant={gradeFilter === g ? "primary" : "ghost"}
              size="sm"
              onClick={() => setGradeFilter(g)}
              style={{ height: 34, borderRadius: 8, minWidth: 40 }}
            >
              {g === "ALL" ? "Tous" : g}
            </Button>
          ))}
        </div>

        <div style={{ width: 1, height: 24, background: RULE, margin: "0 4px" }} />

        <Button
          variant={ateFilter ? "primary" : "secondary"}
          size="md"
          onClick={() => setAteFilter(!ateFilter)}
          style={{ height: 38, borderRadius: 10 }}
        >
          ATE {ateFilter && "✓"}
        </Button>

        <div style={{ width: 1, height: 24, background: RULE, margin: "0 4px" }} />

        <Button
          variant="ghost"
          size="md"
          onClick={() => onRefresh?.()}
          style={{ color: T.primary }}
          className="ml-auto !text-[10px] !font-bold !uppercase !tracking-widest"
          leftIcon={<RotateCcw size={14} strokeWidth={2.5} />}
        >
          Rafraîchir
        </Button>

        <Button
          variant="primary"
          size="md"
          onClick={() => onAdd?.()}
          style={{ height: 38, borderRadius: 10 }}
          leftIcon={<Users size={16} />}
        >
          Nouveau Agent
        </Button>
      </div>

      {/* ── Grid Area ── */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", 
        gap: 20 
      }}>
        {enrichedData.map((p) => (
          <PersonneCard 
            key={p.id} 
            p={p} 
            sdName={p.computedSdName}
            histCount={p.computedHistCount}
            onClick={(id: any) => navigate(`/personnel/${id}`)} 
          />
        ))}
      </div>

      {enrichedData.length === 0 && (
        <div style={{ 
          padding: "80px 20px", 
          textAlign: "center", 
          background: T.surface, 
          borderRadius: 18, 
          border: `1px dashed ${T.borderStrong}`,
          marginTop: 24 
        }}>
          <div style={{ fontFamily: serif, fontSize: 28, color: T.ink, fontStyle: 'italic' }}>
            Aucun agent ne correspond à vos critères.
          </div>
          <Button 
            variant="ghost" 
            size="md" 
            onClick={() => { setSearchTerm(""); setGradeFilter("ALL"); setAteFilter(false); }}
            style={{ marginTop: '20px' }}
          >
            Réinitialiser les filtres
          </Button>
        </div>
      )}
    </div>
  );
};
