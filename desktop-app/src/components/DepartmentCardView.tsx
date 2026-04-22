import React, { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, RotateCcw, Building2, Users, GraduationCap, ArrowUpRight
} from "lucide-react";
import { Button } from "@hify/ui";
import { CustomSelect } from "./CustomSelect";

/* ── Types ──────────────────────────────────────────────────────────── */
export interface Department {
  id: number | string;
  name: string;
}

export interface Employee {
  id: number | string;
  name: string;
  department_id: number | string;
}

export interface TrainingInstance {
  id: number | string;
  sous_direction_id: number | string;
  annee_id: number | string;
}

export interface Training {
  id: number | string;
  instances?: TrainingInstance[];
}

export interface Annee {
  id: number | string;
  annee: string | number;
}

export interface DepartmentCardViewProps {
  data: Department[];
  personnes: Employee[];
  formations: Training[];
  activeAnneeId?: number | string;
  annees?: Annee[];
  onRefresh?: () => void;
}

/* ── Design Tokens ( Aurora Sync ) ───────────────────────────────────── */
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

/* ── Sub-components ────────────────────────────────────────────────────── */

const StatMini = ({ label, value, icon: Icon }: any) => (
  <div>
    <div style={{ 
      fontFamily: mono, 
      fontSize: 9, 
      fontWeight: 700, 
      textTransform: 'uppercase', 
      letterSpacing: '0.14em', 
      color: T.muted,
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      marginBottom: 2
    }}>
      <Icon size={10} /> {label}
    </div>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
      <span style={{ fontFamily: mono, fontSize: 18, fontWeight: 700, color: T.ink }}>
        {value}
      </span>
      <span style={{ fontFamily: sans, fontSize: 10, color: T.muted2, fontWeight: 600 }}>
        UNITÉS
      </span>
    </div>
  </div>
);

/* ── Main Component ───────────────────────────────────────────────────── */

export const DepartmentCardView: React.FC<DepartmentCardViewProps> = ({
  data,
  personnes,
  formations,
  activeAnneeId,
  annees = [],
  onRefresh,
}) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const filtered = useMemo(() => {
    return data.filter(sd => 
      !searchTerm || sd.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  const activeYearLabel = useMemo(() => {
    return annees.find(y => String(y.id) === String(activeAnneeId))?.annee || "N/A";
  }, [annees, activeAnneeId]);

  return (
    <div style={{ background: T.bg, minHeight: "100%", fontFamily: sans, color: T.ink, padding: "40px 48px 64px" }}>
      
      {/* ── Masthead ── */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28, gap: 32 }}>
        <div>
          <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.28em', textTransform: 'uppercase', color: T.muted }}>
            Direction Générale · Organisation
          </span>
          <h1 style={{ fontFamily: serif, fontSize: 64, lineHeight: 0.98, letterSpacing: "-0.015em", margin: "10px 0 0", fontWeight: 400, color: T.ink }}>
            Sous-Directions <span style={{ fontStyle: "italic", color: T.primary }}>actives</span>
          </h1>
          <div style={{ fontSize: 14, color: T.ink2, marginTop: 12, maxWidth: 640, lineHeight: 1.55 }}>
            Index consolidé des unités opérationnelles — gestion du personnel, suivi des formations par exercice et indicateurs de performance.
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.24em', textTransform: 'uppercase', color: T.muted }}>
            Exercice en cours
          </span>
          <div style={{ fontFamily: serif, fontSize: 30, marginTop: 4, color: T.ink }}>
            {activeYearLabel}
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
            placeholder="Rechercher une unité ou sous-direction…"
            style={{
              width: "100%",
              height: "38px",
              padding: "0 14px 0 38px",
              fontFamily: sans,
              fontSize: 14,
              fontWeight: 500,
              color: T.ink,
              background: "transparent",
              border: "none",
              outline: "none",
            }}
          />
        </div>

        <div style={{ width: 1, height: 24, background: T.border, margin: "0 4px" }} />

        <div style={{ padding: "0 12px", height: "38px", display: 'flex', alignItems: 'center' }}>
           <span style={{ fontSize: '10px', fontFamily: mono, fontWeight: 'bold', textTransform: 'uppercase', color: T.primary, letterSpacing: '0.1em' }}>
             Session {activeYearLabel}
           </span>
        </div>

        <div style={{ width: 1, height: 24, background: T.border, margin: "0 4px" }} />

        <Button
          variant="ghost"
          size="md"
          onClick={() => onRefresh?.()}
          style={{ color: T.primary }}
          className="!text-[10px] !font-bold !uppercase !tracking-widest"
          leftIcon={<RotateCcw size={14} strokeWidth={2.5} />}
        >
          Rafraîchir
        </Button>
      </div>

      {/* ── Grid Area ── */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", 
        gap: 20 
      }}>
        {filtered.map((sd, idx) => {
          const memberCount = personnes.filter(p => String(p.department_id) === String(sd.id)).length;
          const formationCount = formations.filter(f => 
            f.instances?.some(inst => 
              String(inst.sous_direction_id) === String(sd.id) && 
              String(inst.annee_id) === String(activeAnneeId)
            )
          ).length;

          return (
            <div 
              key={sd.id} 
              onClick={() => navigate(`/departments/${sd.id}`)}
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
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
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
              <div style={{ 
                width: 44, 
                height: 44, 
                borderRadius: 12, 
                background: 'oklch(0.95 0.02 35)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                color: T.primary,
                marginBottom: 16
              }}>
                <Building2 size={22} />
              </div>

              <div style={{ 
                fontFamily: mono, 
                fontSize: 10, 
                color: T.muted2, 
                marginBottom: 6 
              }}>
                REF · {String(idx + 1).padStart(3, '0')}
              </div>

              <h3 style={{ 
                fontFamily: serif, 
                fontSize: 24, 
                fontWeight: 400, 
                margin: '0 0 20px', 
                color: T.ink,
                lineHeight: 1.1,
                minHeight: '2.2em'
              }}>
                {sd.name}
              </h3>

              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: '1fr 1fr', 
                gap: 16,
                marginTop: 'auto',
                paddingTop: 20,
                borderTop: `1px solid ${RULE}`
              }}>
                <StatMini label="Personnel" value={memberCount} icon={Users} />
                <StatMini label="Formations" value={formationCount} icon={GraduationCap} />
              </div>

              <div style={{ 
                position: 'absolute', 
                top: 24, 
                right: 24, 
                color: T.muted2,
                opacity: 0.5
              }}>
                <ArrowUpRight size={18} />
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div style={{ 
          padding: "80px 20px", 
          textAlign: "center", 
          background: T.surface, 
          borderRadius: 18, 
          border: `1px dashed ${T.borderStrong}`,
          marginTop: 24 
        }}>
          <div style={{ fontFamily: serif, fontSize: 28, color: T.ink, fontStyle: 'italic' }}>
            Aucune unité trouvée.
          </div>
          <Button 
            variant="ghost" 
            size="md" 
            onClick={() => setSearchTerm("")}
            style={{ marginTop: '20px' }}
          >
            Effacer la recherche
          </Button>
        </div>
      )}
    </div>
  );
};
