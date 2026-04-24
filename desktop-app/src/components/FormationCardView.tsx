import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, RotateCcw, MapPin, Clock, ChevronDown, Info, X, FileSpreadsheet,
} from "lucide-react";
import { Button } from "@hify/ui";
import { CustomSelect } from "./CustomSelect";

/* ────────────────────────────── Types ────────────────────────────── */
type Status = "EN_COURS" | "VALIDEE" | "DONE" | string;

export interface Instance {
  id: number | string;
  sous_direction_ids: number[];
  annee_id: number;
  status: Status;
  c?: number;
  duree?: string;
  cout_stage_da?: number;
  frais_mission_da?: number;
  frais_hebt_rest_da?: number;
  frais_formation_da?: number;
}

export interface Formation {
  id: number | string;
  training_id: number | string;
  year_id?: number | string;
  nature_specialite: string;
  formation_type: "COMMUNE" | "SPECIFIQUE" | string;
  is_internal: boolean;
  lieu?: string;
  instances?: Instance[];
}

export interface SousDirection {
  id: number;
  name: string;
}

export interface Annee {
  id: number | string;
  annee: string | number;
}

export interface FormationCardViewProps {
  data: Formation[];
  sousDirections: SousDirection[];
  activeAnneeId?: number | string;
  annees?: Annee[];
  onRefresh?: () => void;
}

type SortOrder =
  | "MOST_DEMANDED"
  | "LESS_DEMANDED"
  | "A-Z"
  | "Z-A"
  | "BUDGET_HI";

type YearFilter = "ALL" | string;
type TypeFilter = "ALL" | "COMMUNE" | "SPECIFIQUE";
type StatusFilter = "ALL" | "DONE" | "ONCOURS";
type OriginFilter = "ALL" | "INTERNAL" | "EXTERNAL";

interface PersistedFilters {
  searchTerm: string;
  typeFilter: TypeFilter;
  yearFilter: YearFilter;
  sortOrder: SortOrder;
  statusFilter: StatusFilter;
  originFilter: OriginFilter;
}

/* ────────────────────────────── Constants ────────────────────────────── */
const PERSISTENCE_KEY = "formation_instances_filters_v3";
const EXPIRATION_TIME = 30 * 60 * 1000;

const fmtDZD = (n: number): string =>
  new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 0,
  }).format(n);

const fmtCompact = (n: number): string => {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(0) + "k";
  return String(n);
};

/* Tokens — match your theme or replace with tailwind classes */
const T = {
  bg: "var(--background)",
  surface: "var(--surface)",
  elevated: "var(--elevated)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  muted2: "var(--text-muted2)",
  border: "var(--border)",
  borderStrong: "var(--border-strong)",
  primary: "var(--primary)",
  primarySoft: "var(--primary-soft)",
  primaryInk: "var(--primary-ink)",
  gold: "var(--color-gold)",
  ok: "var(--color-ok)",
  okSoft: "var(--color-ok-soft)",
  warn: "var(--color-warn)",
  warnSoft: "var(--color-warn-soft)",
};

const serif = `'Instrument Serif', 'Iowan Old Style', Georgia, serif`;
const sans = `'Inter', -apple-system, sans-serif`;
const mono = `'JetBrains Mono', ui-monospace, monospace`;

/* ────────────────────────────── Helpers ────────────────────────────── */
const instanceBudget = (inst: Instance): number =>
  (inst.cout_stage_da || 0) +
  (inst.frais_mission_da || 0) +
  (inst.frais_hebt_rest_da || 0) +
  (inst.frais_formation_da || 0);

const filterInstancesByYear = (f: Formation, yearFilter: YearFilter): Instance[] =>
  (f.instances || []).filter(
    (i) => yearFilter === "ALL" || String(i.annee_id) === yearFilter
  );

const formationDemand = (f: Formation, yearFilter: YearFilter): number =>
  filterInstancesByYear(f, yearFilter).reduce((s, i) => s + (i.c || 0), 0);

const formationBudget = (f: Formation, yearFilter: YearFilter): number =>
  filterInstancesByYear(f, yearFilter).reduce((s, i) => s + instanceBudget(i), 0);

interface YearSeriesPoint {
  year: string | number;
  yearShort: string;
  demand: number;
}

const yearlyDemandSeries = (f: Formation, annees: Annee[]): YearSeriesPoint[] =>
  annees
    .slice()
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((a) => ({
      year: a.annee,
      yearShort: String(a.id).slice(-2),
      demand: (f.instances || [])
        .filter((i) => String(i.annee_id) === String(a.id))
        .reduce((s, i) => s + (i.c || 0), 0),
    }));

const getInitialFilters = (): PersistedFilters | null => {
  try {
    const saved = localStorage.getItem(PERSISTENCE_KEY);
    if (!saved) return null;
    const { data, timestamp } = JSON.parse(saved);
    if (Date.now() - timestamp > EXPIRATION_TIME) {
      localStorage.removeItem(PERSISTENCE_KEY);
      return null;
    }
    return data;
  } catch {
    return null;
  }
};

/* ────────────────────────────── Primitives ────────────────────────────── */
interface MicroProps {
  children: React.ReactNode;
  color?: string;
  tracking?: string;
  weight?: number;
  size?: number;
  style?: React.CSSProperties;
}

const Micro = ({
  children,
  color = T.muted,
  tracking = "0.2em",
  weight = 700,
  size = 10,
  style,
}: MicroProps) => (
  <span
    style={{
      fontFamily: sans,
      fontSize: size,
      fontWeight: weight,
      letterSpacing: tracking,
      textTransform: "uppercase",
      color,
      ...style,
    }}
  >
    {children}
  </span>
);

interface ChipProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

const Chip = ({ active, onClick, children }: ChipProps) => {
  const styles = active
    ? { bg: T.ink, fg: T.bg, border: T.ink }
    : { bg: "transparent", fg: T.ink2, border: T.borderStrong };
  return (
    <button
      onClick={onClick}
      style={{
        fontFamily: sans,
        fontSize: 10.5,
        fontWeight: 700,
        letterSpacing: "0.18em",
        textTransform: "uppercase",
        padding: "7px 14px",
        borderRadius: 999,
        background: styles.bg,
        color: styles.fg,
        border: `1px solid ${styles.border}`,
        cursor: "pointer",
        transition: "all 160ms ease",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </button>
  );
};

/* ── Sparkline ── */
interface SparklineProps {
  data: YearSeriesPoint[];
  width?: number;
  height?: number;
  accent?: string;
}

const Sparkline = ({
  data,
  width = 96,
  height = 28,
  accent = T.primary,
}: SparklineProps) => {
  if (data.length === 0) return null;
  const max = Math.max(1, ...data.map((d) => d.demand));
  const step = width / Math.max(1, data.length - 1);
  const pts: [number, number][] = data.map((d, i) => [
    i * step,
    height - (d.demand / max) * (height - 4) - 2,
  ]);
  const path = pts
    .map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1))
    .join(" ");
  const area = `${path} L ${width} ${height} L 0 ${height} Z`;
  const last = pts[pts.length - 1];
  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <path d={area} fill={accent} opacity={0.08} />
      <path
        d={path}
        fill="none"
        stroke={accent}
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p[0]}
          cy={p[1]}
          r={i === pts.length - 1 ? 2.5 : 1}
          fill={i === pts.length - 1 ? accent : T.muted2}
        />
      ))}
      <circle
        cx={last[0]}
        cy={last[1]}
        r={5}
        fill="none"
        stroke={accent}
        strokeWidth={0.5}
        opacity={0.35}
      />
    </svg>
  );
};

/* ── Heat pip ── */
const HeatPip = ({ level }: { level: number }) => (
  <div style={{ display: "inline-flex", gap: 2 }}>
    {[0, 1, 2, 3, 4].map((i) => (
      <span
        key={i}
        style={{
          width: 4,
          height: 12,
          borderRadius: 1,
          background: i < level ? T.primary : T.border,
          transition: "background 200ms",
        }}
      />
    ))}
  </div>
);

/* ── Budget meter ── */
const BudgetMeter = ({ inst }: { inst: Instance }) => {
  const parts = [
    { key: "Stage", v: inst.cout_stage_da || 0, color: T.primary },
    { key: "Mission", v: inst.frais_mission_da || 0, color: T.gold },
    { key: "Hébergement", v: inst.frais_hebt_rest_da || 0, color: T.warn },
    { key: "Formation", v: inst.frais_formation_da || 0, color: T.ok },
  ];
  const total = parts.reduce((s, p) => s + p.v, 0) || 1;
  return (
    <div>
      <div
        style={{
          display: "flex",
          height: 6,
          borderRadius: 99,
          overflow: "hidden",
          background: T.border,
        }}
      >
        {parts.map((p) => (
          <div
            key={p.key}
            style={{ width: `${(p.v / total) * 100}%`, background: p.color }}
          />
        ))}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 8,
          gap: 8,
        }}
      >
        {parts.map((p) => (
          <div key={p.key} style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 99,
                  background: p.color,
                }}
              />
              <Micro
                size={8.5}
                tracking="0.14em"
                color={T.muted}
                style={{
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {p.key}
              </Micro>
            </div>
            <div
              style={{
                fontFamily: mono,
                fontSize: 10.5,
                fontWeight: 500,
                color: T.ink2,
                marginTop: 2,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {fmtCompact(p.v)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── Status dot-trail ── */
const StatusTrail = ({ instances }: { instances: Instance[] }) => {
  const sorted = instances.slice().sort((a, b) => Number(a.id) - Number(b.id));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
      {sorted.map((i, idx) => {
        const c =
          i.status === "DONE"
            ? T.ok
            : i.status === "VALIDEE"
            ? T.primary
            : T.warn;
        return (
          <span key={i.id} style={{ display: "flex", alignItems: "center", gap: 3 }}>
            <span
              title={String(i.status)}
              style={{
                width: 8,
                height: 8,
                borderRadius: 99,
                background: c,
                boxShadow: `0 0 0 2px ${T.surface}`,
              }}
            />
            {idx < sorted.length - 1 && (
              <span style={{ width: 6, height: 1, background: T.border }} />
            )}
          </span>
        );
      })}
    </div>
  );
};

/* ────────────────────────────── Main component ────────────────────────────── */
export const FormationCardView = ({
  data,
  sousDirections,
  activeAnneeId,
  annees = [],
  onRefresh,
}: FormationCardViewProps) => {
  const navigate = useNavigate();
  const initial = useRef(getInitialFilters()).current;

  const [searchTerm, setSearchTerm] = useState<string>(initial?.searchTerm || "");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(
    initial?.typeFilter || "ALL"
  );
  const [yearFilter, setYearFilter] = useState<YearFilter>(
    initial?.yearFilter || String(activeAnneeId || "ALL")
  );
  const [sortOrder, setSortOrder] = useState<SortOrder>(
    initial?.sortOrder || "MOST_DEMANDED"
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    initial?.statusFilter || "ALL"
  );
  const [originFilter, setOriginFilter] = useState<OriginFilter>(
    initial?.originFilter || "ALL"
  );
  const [expandedId, setExpandedId] = useState<number | string | null>(null);

  useEffect(() => {
    const filterState: PersistedFilters = {
      searchTerm,
      typeFilter,
      yearFilter,
      sortOrder,
      statusFilter,
      originFilter,
    };
    localStorage.setItem(
      PERSISTENCE_KEY,
      JSON.stringify({ data: filterState, timestamp: Date.now() })
    );
  }, [searchTerm, typeFilter, yearFilter, sortOrder, statusFilter, originFilter]);

  // Self-heal: if the persisted yearFilter references a year that no longer
  // exists in the loaded annees list, fall back to the active year (or "ALL").
  useEffect(() => {
    if (yearFilter === "ALL") return;
    if (annees.length === 0) return;
    const exists = annees.some((a) => String(a.id) === yearFilter);
    if (!exists) setYearFilter(String(activeAnneeId || "ALL"));
  }, [annees, yearFilter, activeAnneeId]);

  const filtered = useMemo(() => {
    return data
      .filter((f) => {
        const q = searchTerm.toLowerCase();
        const matchSearch =
          !q ||
          f.nature_specialite?.toLowerCase().includes(q) ||
          f.lieu?.toLowerCase().includes(q);
        const matchType = typeFilter === "ALL" || f.formation_type === typeFilter;
        const active = filterInstancesByYear(f, yearFilter);
        let matchStatus = true;
        if (statusFilter === "DONE")
          matchStatus = active.length > 0 && active.every((i) => i.status === "DONE");
        if (statusFilter === "ONCOURS")
          matchStatus = active.some((i) => i.status !== "DONE");
        const matchOrigin =
          originFilter === "ALL" ||
          (originFilter === "INTERNAL" && f.is_internal) ||
          (originFilter === "EXTERNAL" && !f.is_internal);
        return matchSearch && matchType && matchStatus && matchOrigin;
      })
      .sort((a, b) => {
        if (sortOrder === "MOST_DEMANDED")
          return formationDemand(b, yearFilter) - formationDemand(a, yearFilter);
        if (sortOrder === "LESS_DEMANDED")
          return formationDemand(a, yearFilter) - formationDemand(b, yearFilter);
        if (sortOrder === "A-Z")
          return (a.nature_specialite || "").localeCompare(b.nature_specialite || "");
        if (sortOrder === "Z-A")
          return (b.nature_specialite || "").localeCompare(a.nature_specialite || "");
        if (sortOrder === "BUDGET_HI")
          return formationBudget(b, yearFilter) - formationBudget(a, yearFilter);
        return 0;
      });
  }, [data, searchTerm, typeFilter, yearFilter, sortOrder, statusFilter, originFilter]);

  const maxDemand = Math.max(1, ...filtered.map((f) => formationDemand(f, yearFilter)));
  const totalBudget = filtered.reduce((s, f) => s + formationBudget(f, yearFilter), 0);
  const totalSessions = filtered.reduce(
    (s, f) => s + filterInstancesByYear(f, yearFilter).length,
    0
  );
  const totalCandidates = filtered.reduce(
    (s, f) => s + formationDemand(f, yearFilter),
    0
  );

  const activeChips: { label: string; reset: () => void }[] = [];
  if (typeFilter !== "ALL")
    activeChips.push({ label: typeFilter, reset: () => setTypeFilter("ALL") });
  if (originFilter !== "ALL")
    activeChips.push({
      label: originFilter === "INTERNAL" ? "Interne" : "Externe",
      reset: () => setOriginFilter("ALL"),
    });
  if (statusFilter !== "ALL")
    activeChips.push({
      label: statusFilter === "DONE" ? "Terminées" : "En cours",
      reset: () => setStatusFilter("ALL"),
    });
  if (searchTerm)
    activeChips.push({
      label: `« ${searchTerm} »`,
      reset: () => setSearchTerm(""),
    });

  const reset = useCallback(() => {
    setSearchTerm("");
    setTypeFilter("ALL");
    setYearFilter(String(activeAnneeId || "ALL"));
    setStatusFilter("ALL");
    setOriginFilter("ALL");
    setSortOrder("MOST_DEMANDED");
    localStorage.removeItem(PERSISTENCE_KEY);
  }, [activeAnneeId]);

  const toggleExpand = (id: number | string | null) =>
    setExpandedId((curr) => (curr === id ? null : id));

  const currentYearLabel =
    annees.find((a) => String(a.id) === yearFilter)?.annee ?? "Toutes";

  return (
    <div
      style={{
        background: T.bg,
        minHeight: "100%",
        fontFamily: sans,
        color: T.ink,
        padding: "40px 48px 64px",
      }}
    >
      {/* ── Masthead ── */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          marginBottom: 28,
          gap: 32,
        }}
      >
        <div>
          <Micro tracking="0.28em" color={T.muted}>
            Direction Générale · Catalogue
          </Micro>
          <h1
            style={{
              fontFamily: serif,
              fontSize: 64,
              lineHeight: 0.98,
              letterSpacing: "-0.015em",
              margin: "10px 0 0",
              fontWeight: 400,
              color: T.ink,
            }}
          >
            Instances de{" "}
            <span style={{ fontStyle: "italic", color: T.primary }}>formations</span>
          </h1>
          <div
            style={{
              fontSize: 14,
              color: T.ink2,
              marginTop: 12,
              maxWidth: 640,
              lineHeight: 1.55,
            }}
          >
            Vue consolidée du catalogue de formations — toutes spécialités, toutes
            origines, toutes années. Classement par demande, par nom, ou par budget.
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <Micro tracking="0.24em" color={T.muted}>
            Année de référence
          </Micro>
          <div
            style={{
              fontFamily: serif,
              fontSize: 30,
              marginTop: 4,
              color: T.ink,
            }}
          >
            {currentYearLabel}
          </div>
        </div>
      </div>

      {/* ── Search + primary controls ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 12px",
          background: T.surface,
          border: `1px solid ${T.border}`,
          borderRadius: 14,
          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
        }}
      >
        <div style={{ position: "relative", flex: 1, display: 'flex', alignItems: 'center' }}>
          <Search
            size={16}
            style={{
              position: "absolute",
              left: 12,
              color: T.muted,
              opacity: 0.6
            }}
          />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher par spécialité ou lieu…"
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

        <CustomSelect
          value={sortOrder}
          onChange={(v: any) => setSortOrder(v)}
          width="w-[190px]"
          options={[
            { value: "MOST_DEMANDED", label: "Plus demandées" },
            { value: "LESS_DEMANDED", label: "Moins demandées" },
            { value: "A-Z", label: "A — Z" },
            { value: "Z-A", label: "Z — A" },
            { value: "BUDGET_HI", label: "Budget ↓" },
          ]}
        />

        <div style={{ width: 1, height: 24, background: T.border, margin: "0 4px" }} />

        <CustomSelect
          value={yearFilter}
          onChange={(val: any) => {
            setYearFilter(val);
            setExpandedId(null);
          }}
          width="w-[170px]"
          options={[
            { value: "ALL", label: "Toutes les années" },
            ...annees.map((y) => ({
              value: String(y.id),
              label: `${y.annee}`,
            })),
          ]}
        />

        <div style={{ width: 1, height: 24, background: T.border, margin: "0 4px" }} />

        <Button
          variant="ghost"
          size="md"
          onClick={reset}
          className="!text-[10px] !font-bold !uppercase !tracking-widest text-text-muted"
          leftIcon={<RotateCcw size={14} strokeWidth={2.5} />}
        >
          Réinit.
        </Button>

        {onRefresh && (
          <Button
            variant="ghost"
            size="md"
            onClick={onRefresh}
            style={{ color: T.primary }}
            className="!text-[10px] !font-bold !uppercase !tracking-widest"
            leftIcon={<RotateCcw size={14} strokeWidth={2.5} />}
          >
            Rafraîchir
          </Button>
        )}
      </div>

      {/* ── Chip filters ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          marginTop: 14,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", gap: 6 }}>
          <Micro color={T.muted2} style={{ alignSelf: "center", marginRight: 6 }}>
            Type
          </Micro>
          <Chip active={typeFilter === "ALL"} onClick={() => setTypeFilter("ALL")}>
            Tous
          </Chip>
          <Chip
            active={typeFilter === "COMMUNE"}
            onClick={() => setTypeFilter("COMMUNE")}
          >
            Commune
          </Chip>
          <Chip
            active={typeFilter === "SPECIFIQUE"}
            onClick={() => setTypeFilter("SPECIFIQUE")}
          >
            Spécifique
          </Chip>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Micro color={T.muted2} style={{ alignSelf: "center", marginRight: 6 }}>
            Origine
          </Micro>
          <Chip
            active={originFilter === "ALL"}
            onClick={() => setOriginFilter("ALL")}
          >
            Toutes
          </Chip>
          <Chip
            active={originFilter === "INTERNAL"}
            onClick={() => setOriginFilter("INTERNAL")}
          >
            Interne
          </Chip>
          <Chip
            active={originFilter === "EXTERNAL"}
            onClick={() => setOriginFilter("EXTERNAL")}
          >
            Externe
          </Chip>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Micro color={T.muted2} style={{ alignSelf: "center", marginRight: 6 }}>
            Statut
          </Micro>
          <Chip
            active={statusFilter === "ALL"}
            onClick={() => setStatusFilter("ALL")}
          >
            Tous
          </Chip>
          <Chip
            active={statusFilter === "ONCOURS"}
            onClick={() => setStatusFilter("ONCOURS")}
          >
            En cours
          </Chip>
          <Chip
            active={statusFilter === "DONE"}
            onClick={() => setStatusFilter("DONE")}
          >
            Terminées
          </Chip>
        </div>
      </div>

      {/* ── Results summary ── */}
      <div
        style={{
          marginTop: 32,
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr 1fr 1fr",
          gap: 24,
          padding: "20px 24px",
          borderTop: `1px solid ${T.ink}`,
          borderBottom: `1px solid ${T.border}`,
        }}
      >
        <div>
          <Micro color={T.muted}>Résultats</Micro>
          <div
            style={{
              fontFamily: serif,
              fontSize: 36,
              lineHeight: 1,
              marginTop: 6,
              color: T.ink,
            }}
          >
            {filtered.length}
            <span
              style={{
                fontFamily: sans,
                fontSize: 13,
                color: T.muted,
                marginLeft: 8,
                letterSpacing: "0.05em",
              }}
            >
              formations
            </span>
          </div>
        </div>
        <div>
          <Micro color={T.muted}>Sessions</Micro>
          <div
            style={{
              fontFamily: mono,
              fontSize: 28,
              fontVariantNumeric: "tabular-nums",
              marginTop: 10,
              color: T.ink,
              fontWeight: 500,
            }}
          >
            {totalSessions}
          </div>
        </div>
        <div>
          <Micro color={T.muted}>Candidats</Micro>
          <div
            style={{
              fontFamily: mono,
              fontSize: 28,
              fontVariantNumeric: "tabular-nums",
              marginTop: 10,
              color: T.ink,
              fontWeight: 500,
            }}
          >
            {totalCandidates}
          </div>
        </div>
        <div>
          <Micro color={T.muted}>Budget consolidé</Micro>
          <div
            style={{
              fontFamily: mono,
              fontSize: 22,
              fontVariantNumeric: "tabular-nums",
              marginTop: 12,
              color: T.primary,
              fontWeight: 600,
            }}
          >
            {fmtDZD(totalBudget)}
          </div>
        </div>
      </div>

      {/* ── Active chips ── */}
      {activeChips.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginTop: 20,
            flexWrap: "wrap",
          }}
        >
          <Micro color={T.muted}>Actifs</Micro>
          {activeChips.map((c, i) => (
            <button
              key={i}
              onClick={c.reset}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "5px 10px 5px 12px",
                background: T.primarySoft,
                color: T.primaryInk,
                border: `1px solid ${T.primary}22`,
                borderRadius: 999,
                fontFamily: sans,
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.02em",
                cursor: "pointer",
              }}
            >
              {c.label}
              <X size={12} opacity={0.6} />
            </button>
          ))}
        </div>
      )}

      {/* ── Rows ── */}
      <div
        style={{
          marginTop: 24,
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        {filtered.map((f, rowIdx) => {
          const expanded = expandedId === f.id;
          const active = filterInstancesByYear(f, yearFilter);
          const demand = formationDemand(f, yearFilter);
          const budget = formationBudget(f, yearFilter);
          const series = yearlyDemandSeries(f, annees);
          const heat = Math.ceil((demand / maxDemand) * 5);

          return (
            <div
              key={f.id}
              style={{
                background: expanded ? T.surface : "transparent",
                border: `1px solid ${expanded ? T.borderStrong : "transparent"}`,
                borderRadius: 14,
                boxShadow: expanded
                  ? "0 1px 0 rgba(24,22,15,0.02), 0 20px 40px -32px rgba(24,22,15,0.24)"
                  : "none",
                transition: "all 220ms ease",
              }}
            >
              {/* Row */}
              <div
                onClick={() =>
                  navigate(
                    f.year_id !== undefined
                      ? `/trainings/${f.training_id}/year/${f.year_id}`
                      : `/trainings/${f.training_id}`
                  )
                }
                style={{
                  display: "grid",
                  gridTemplateColumns: "36px 1fr 120px 100px 180px 44px",
                  gap: 20,
                  alignItems: "center",
                  padding: "18px 20px",
                  cursor: "pointer",
                  borderBottom: `1px solid ${T.border}`,
                  transition: "background 160ms",
                }}
                onMouseEnter={(e) => {
                  if (!expanded)
                    (e.currentTarget as HTMLDivElement).style.background =
                      T.elevated;
                }}
                onMouseLeave={(e) => {
                  if (!expanded)
                    (e.currentTarget as HTMLDivElement).style.background =
                      "transparent";
                }}
              >
                <div
                  style={{
                    fontFamily: mono,
                    fontSize: 11,
                    color: T.muted2,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {String(rowIdx + 1).padStart(2, "0")}
                </div>

                <div style={{ minWidth: 0 }}>
                  <h3
                    style={{
                      fontFamily: serif,
                      fontSize: 22,
                      fontWeight: 400,
                      letterSpacing: "-0.01em",
                      margin: 0,
                      color: T.ink,
                      lineHeight: 1.15,
                    }}
                  >
                    {f.nature_specialite}
                  </h3>
                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                      marginTop: 6,
                      flexWrap: "wrap",
                    }}
                  >
                    <Micro
                      size={9.5}
                      color={f.is_internal ? T.primary : T.ink2}
                      tracking="0.2em"
                    >
                      {f.is_internal ? "● Interne" : "◌ Externe"}
                    </Micro>
                    <Micro size={9.5} color={T.muted} tracking="0.2em">
                      · {f.formation_type}
                    </Micro>
                    {f.lieu && (
                      <Micro size={9.5} color={T.muted} tracking="0.2em">
                        · <MapPin size={9} style={{ display: "inline", verticalAlign: -1 }} /> {f.lieu}
                      </Micro>
                    )}
                    <StatusTrail instances={active} />
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: 2,
                  }}
                >
                  <Micro size={8.5} color={T.muted2} tracking="0.16em">
                    {annees.length} années
                  </Micro>
                  <Sparkline data={series} />
                </div>

                <div>
                  <Micro size={8.5} color={T.muted2} tracking="0.16em">
                    Demande
                  </Micro>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: 8,
                      marginTop: 2,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: mono,
                        fontSize: 20,
                        fontWeight: 600,
                        color: T.ink,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {demand}
                    </div>
                    <HeatPip level={heat} />
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <Micro size={8.5} color={T.muted2} tracking="0.16em">
                    Budget
                  </Micro>
                  <div
                    style={{
                      fontFamily: mono,
                      fontSize: 14,
                      fontWeight: 600,
                      color: T.ink,
                      fontVariantNumeric: "tabular-nums",
                      marginTop: 4,
                    }}
                  >
                    {fmtDZD(budget)}
                  </div>
                  <div
                    style={{
                      fontFamily: sans,
                      fontSize: 10,
                      color: T.muted,
                      marginTop: 2,
                    }}
                  >
                    {active.length} session{active.length > 1 ? "s" : ""}
                  </div>
                </div>

                <div
                  role="button"
                  aria-label={expanded ? "Réduire" : "Développer"}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(f.id);
                  }}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 99,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: expanded ? T.ink : "transparent",
                    border: `1px solid ${expanded ? T.ink : T.border}`,
                    color: expanded ? T.bg : T.ink,
                    transition: "all 200ms",
                    transform: expanded ? "rotate(180deg)" : "rotate(0)",
                    cursor: "pointer",
                  }}
                >
                  <ChevronDown size={14} strokeWidth={2} />
                </div>
              </div>

              {/* Expanded */}
              <div
                style={{
                  display: "grid",
                  gridTemplateRows: expanded ? "1fr" : "0fr",
                  transition:
                    "grid-template-rows 360ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 280ms",
                  opacity: expanded ? 1 : 0,
                }}
              >
                <div style={{ overflow: "hidden" }}>
                  <div
                    style={{
                      padding: "20px 24px 26px",
                      background: T.elevated,
                      borderRadius: "0 0 14px 14px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 16,
                      }}
                    >
                      <Micro color={T.muted}>
                        Sessions · {currentYearLabel}
                      </Micro>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          navigate(
                            f.year_id !== undefined
                              ? `/trainings/${f.training_id}/year/${f.year_id}`
                              : `/trainings/${f.training_id}`
                          );
                        }}
                        className="!text-[10px] !font-black !uppercase !tracking-widest !text-primary"
                        leftIcon={<Info size={12} />}
                      >
                        Ouvrir fiche complète →
                      </Button>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fill, minmax(320px, 1fr))",
                        gap: 14,
                      }}
                    >
                      {active.map((inst) => {
                        const instDepts = sousDirections.filter((s) =>
                          inst.sous_direction_ids.includes(s.id)
                        );
                        const sd = instDepts[0];
                        const firstDeptId = inst.sous_direction_ids[0];
                        const tot = instanceBudget(inst);
                        const statusColor =
                          inst.status === "DONE"
                            ? T.ok
                            : inst.status === "VALIDEE"
                            ? T.primary
                            : T.warn;
                        const statusBg =
                          inst.status === "DONE"
                            ? T.okSoft
                            : inst.status === "VALIDEE"
                            ? T.primarySoft
                            : T.warnSoft;
                        return (
                          <div
                            key={inst.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (firstDeptId !== undefined) {
                                navigate(`/departments/${firstDeptId}`);
                              }
                            }}
                            style={{
                              background: T.surface,
                              borderRadius: 12,
                              border: `1px solid ${T.border}`,
                              padding: 16,
                              cursor: "pointer",
                              transition: "all 160ms",
                            }}
                            onMouseEnter={(e) => {
                              (e.currentTarget as HTMLDivElement).style.borderColor =
                                T.borderStrong;
                              (e.currentTarget as HTMLDivElement).style.transform =
                                "translateY(-1px)";
                            }}
                            onMouseLeave={(e) => {
                              (e.currentTarget as HTMLDivElement).style.borderColor =
                                T.border;
                              (e.currentTarget as HTMLDivElement).style.transform =
                                "translateY(0)";
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                justifyContent: "space-between",
                                marginBottom: 14,
                                gap: 10,
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <Micro size={9} color={T.muted}>
                                  {instDepts.length > 1 ? `Unités · ${instDepts.length}` : "Unité"}
                                </Micro>
                                <div
                                  style={{
                                    fontFamily: serif,
                                    fontSize: 17,
                                    color: T.ink,
                                    marginTop: 2,
                                    letterSpacing: "-0.005em",
                                  }}
                                >
                                  {instDepts.length === 0
                                    ? "—"
                                    : instDepts.length === 1
                                    ? sd?.name
                                    : `${sd?.name} +${instDepts.length - 1}`}
                                </div>
                                {instDepts.length > 1 && (
                                  <div
                                    style={{
                                      marginTop: 4,
                                      fontFamily: sans,
                                      fontSize: 11,
                                      color: T.muted,
                                    }}
                                  >
                                    {instDepts.slice(1).map((d) => d.name).join(" · ")}
                                  </div>
                                )}
                              </div>
                              <div
                                style={{
                                  padding: "3px 8px",
                                  borderRadius: 4,
                                  background: statusBg,
                                  color: statusColor,
                                  fontFamily: sans,
                                  fontSize: 9,
                                  fontWeight: 800,
                                  letterSpacing: "0.12em",
                                  textTransform: "uppercase",
                                  whiteSpace: "nowrap",
                                  flexShrink: 0,
                                }}
                              >
                                {String(inst.status).replace("_", " ")}
                              </div>
                            </div>

                            <div
                              style={{
                                display: "flex",
                                gap: 18,
                                marginBottom: 14,
                              }}
                            >
                              <div>
                                <Micro size={8.5} color={T.muted2}>
                                  Candidats
                                </Micro>
                                <div
                                  style={{
                                    fontFamily: mono,
                                    fontSize: 15,
                                    fontWeight: 600,
                                    color: T.ink,
                                    fontVariantNumeric: "tabular-nums",
                                  }}
                                >
                                  {inst.c}
                                </div>
                              </div>
                              <div>
                                <Micro size={8.5} color={T.muted2}>
                                  <Clock size={8} style={{ display: "inline", verticalAlign: -1 }} /> Durée
                                </Micro>
                                <div
                                  style={{
                                    fontFamily: mono,
                                    fontSize: 15,
                                    fontWeight: 600,
                                    color: T.ink,
                                    fontVariantNumeric: "tabular-nums",
                                  }}
                                >
                                  {inst.duree || "—"}
                                </div>
                              </div>
                              <div style={{ marginLeft: "auto", textAlign: "right" }}>
                                <Micro size={8.5} color={T.muted2}>
                                  Total
                                </Micro>
                                <div
                                  style={{
                                    fontFamily: mono,
                                    fontSize: 15,
                                    fontWeight: 700,
                                    color: T.primary,
                                    fontVariantNumeric: "tabular-nums",
                                  }}
                                >
                                  {fmtDZD(tot)}
                                </div>
                              </div>
                            </div>

                            <BudgetMeter inst={inst} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div
          style={{
            padding: "80px 20px",
            textAlign: "center",
            background: T.surface,
            borderRadius: 18,
            border: `1px dashed ${T.borderStrong}`,
            marginTop: 24,
          }}
        >
          <div
            style={{
              fontFamily: serif,
              fontSize: 28,
              color: T.ink,
              fontStyle: "italic",
            }}
          >
            Aucune formation ne correspond.
          </div>
          <div style={{ fontSize: 13, color: T.muted, marginTop: 8 }}>
            Essayez d'assouplir les filtres actifs.
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={reset}
            className="!mt-5 !rounded-full !text-[10px] !font-black !uppercase !tracking-widest"
          >
            Réinitialiser
          </Button>
        </div>
      )}
    </div>
  );
};
