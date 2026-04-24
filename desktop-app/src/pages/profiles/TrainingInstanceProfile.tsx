import React, { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  GraduationCap,
  Building2,
  Users,
  Clock,
  MapPin,
  Target,
  ArrowUpRight,
  Info,
  CalendarDays,
  TrendingUp,
  Check,
  X as XIcon,
  CircleSlash,
  Globe2,
  Home,
} from "lucide-react";
import { api } from "../../lib/api";
import { Button } from "@hify/ui";

const ACCENT = "#E4241C";
const INK = "#18160f";
const PAPER = "#f4f1ec";
const RULE = "rgba(20,18,16,0.08)";

const T = {
  bg: "#f7f5f0",
  surface: "var(--surface)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  muted2: "var(--text-muted2)",
  border: "var(--border)",
  borderStrong: "var(--border-strong)",
  primary: "var(--primary)",
  primarySoft: "var(--primary-soft)",
  ok: "var(--color-ok)",
  okSoft: "var(--color-ok-soft)",
  warn: "var(--color-warn)",
  warnSoft: "var(--color-warn-soft)",
};

const serif = `'Instrument Serif', 'Iowan Old Style', Georgia, serif`;
const sans = `'Inter', -apple-system, sans-serif`;
const mono = `'JetBrains Mono', ui-monospace, monospace`;

const fmtPct = (n: number) =>
  Number.isFinite(n) ? `${Math.round(n * 100)}%` : "—";
const fmtDZD = (n: number) =>
  n > 0
    ? new Intl.NumberFormat("fr-DZ", {
        style: "currency",
        currency: "DZD",
        maximumFractionDigits: 0,
      }).format(n)
    : "—";

const StatCard: React.FC<{
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: React.ElementType;
  color?: string;
}> = ({ label, value, hint, icon: Icon, color = INK }) => (
  <div
    style={{
      background: T.surface,
      padding: 24,
      borderRadius: 20,
      border: `1px solid ${T.border}`,
      display: "flex",
      flexDirection: "column",
      gap: 16,
      boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          background: "rgba(0,0,0,0.03)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: T.muted,
        }}
      >
        <Icon size={16} />
      </div>
      <span
        style={{
          fontFamily: mono,
          fontSize: 10,
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.14em",
          color: T.muted,
        }}
      >
        {label}
      </span>
    </div>
    <div
      style={{
        fontFamily: mono,
        fontSize: 28,
        fontWeight: 700,
        color,
        lineHeight: 1,
      }}
    >
      {value}
    </div>
    {hint && (
      <div style={{ fontFamily: sans, fontSize: 11, color: T.muted }}>{hint}</div>
    )}
  </div>
);

const SectionHeader: React.FC<{
  title: string;
  icon: React.ElementType;
  count?: number;
}> = ({ title, icon: Icon, count }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      marginBottom: 24,
      marginTop: 40,
    }}
  >
    <div style={{ color: ACCENT }}>
      <Icon size={22} strokeWidth={2.5} />
    </div>
    <h2
      style={{
        fontFamily: serif,
        fontSize: 32,
        fontWeight: 400,
        margin: 0,
        fontStyle: "italic",
      }}
    >
      {title}
    </h2>
    {count !== undefined && (
      <span
        style={{
          fontFamily: mono,
          fontSize: 12,
          fontWeight: 700,
          background: "white",
          padding: "2px 8px",
          borderRadius: 6,
          border: `1px solid ${RULE}`,
        }}
      >
        {count}
      </span>
    )}
    <div style={{ flex: 1, height: 1, background: RULE, marginLeft: 12 }} />
  </div>
);

const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toLowerCase();
  const palette: Record<string, { bg: string; color: string }> = {
    pending: { bg: T.warnSoft, color: T.warn },
    approved: { bg: T.primarySoft, color: T.primary },
    completed: { bg: T.okSoft, color: T.ok },
    urgent: { bg: "rgba(228,36,28,0.14)", color: ACCENT },
    cancelled: { bg: "rgba(20,18,16,0.08)", color: T.muted },
    rejected: { bg: "rgba(20,18,16,0.08)", color: T.muted },
  };
  const p = palette[s] || { bg: T.warnSoft, color: T.warn };
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 10px",
        borderRadius: 4,
        background: p.bg,
        color: p.color,
        fontFamily: mono,
        fontSize: 10,
        fontWeight: 800,
        textTransform: "uppercase",
        letterSpacing: "0.12em",
      }}
    >
      {status}
    </span>
  );
};

const TrainingInstanceProfile: React.FC = () => {
  const { trainingId, yearId } = useParams<{ trainingId: string; yearId: string }>();
  const navigate = useNavigate();
  const tId = Number(trainingId);
  const yId = Number(yearId);

  const { data: training, isLoading: loadingT } = useQuery({
    queryKey: ["training", tId],
    queryFn: () => api.trainings.get(tId),
    enabled: Number.isFinite(tId),
  });
  const { data: year, isLoading: loadingY } = useQuery({
    queryKey: ["year", yId],
    queryFn: () => api.years.get(yId),
    enabled: Number.isFinite(yId),
  });
  const { data: assignments = [], isLoading: loadingA } = useQuery({
    queryKey: ["trainingAssignments"],
    queryFn: api.trainingAssignments.list,
  });
  const { data: histories = [], isLoading: loadingH } = useQuery({
    queryKey: ["trainingHistories"],
    queryFn: api.trainingHistories.list,
  });
  const { data: departments = [], isLoading: loadingD } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });
  const { data: employees = [], isLoading: loadingE } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });
  const { data: years = [] } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });

  const instanceAssignments = useMemo(
    () =>
      (assignments || []).filter(
        (a) => a.training_id === tId && a.year_id === yId
      ),
    [assignments, tId, yId]
  );

  const instanceHistories = useMemo(() => {
    const ids = new Set(instanceAssignments.map((a) => a.id));
    return (histories || []).filter((h) => ids.has(h.assignment_id));
  }, [histories, instanceAssignments]);

  const instanceDepts = useMemo(() => {
    const ids = new Set(instanceAssignments.map((a) => a.department_id));
    return (departments || []).filter((d) => ids.has(d.id!));
  }, [departments, instanceAssignments]);

  const duration = instanceAssignments[0]?.duration_days ?? 0;
  const budgetTotal = instanceAssignments.reduce(
    (s, a) => s + (a.budget_override || 0),
    0
  );

  const statusCounts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const a of instanceAssignments) {
      out[a.status] = (out[a.status] || 0) + 1;
    }
    return out;
  }, [instanceAssignments]);

  const outcomeCounts = useMemo(() => {
    const out: Record<string, number> = { completed: 0, absent: 0, partial: 0 };
    for (const h of instanceHistories) out[h.outcome] = (out[h.outcome] || 0) + 1;
    return out;
  }, [instanceHistories]);

  const totalParticipants = instanceHistories.length;
  const completionRate =
    totalParticipants > 0 ? outcomeCounts.completed / totalParticipants : NaN;
  const absenceRate =
    totalParticipants > 0 ? outcomeCounts.absent / totalParticipants : NaN;

  const reallocatedCount = instanceAssignments.filter((a) => a.is_reallocated).length;

  // Prior-year trend for the same training
  const priorInstances = useMemo(() => {
    const byYear = new Map<number, number>(); // yearId -> dept count
    for (const a of (assignments || []).filter((a) => a.training_id === tId && a.year_id !== yId)) {
      byYear.set(a.year_id, (byYear.get(a.year_id) || 0) + 1);
    }
    const series = Array.from(byYear.entries())
      .map(([yearId, deptCount]) => {
        const y = years.find((yy) => yy.id === yearId);
        return {
          year: y?.value ?? yearId,
          departments: deptCount,
        };
      })
      .sort((a, b) => Number(a.year) - Number(b.year));
    return series;
  }, [assignments, tId, yId, years]);

  const loading = loadingT || loadingY || loadingA || loadingH || loadingD || loadingE;

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "100px",
          gap: 16,
          background: T.bg,
          minHeight: "calc(100vh - 64px)",
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            border: "3px solid rgba(24,22,15,0.08)",
            borderTopColor: "oklch(0.48 0.14 35)",
            borderRadius: "50%",
          }}
          className="animate-spin"
        />
        <p
          style={{
            fontFamily: mono,
            fontSize: 11,
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.15em",
            color: "rgba(20,18,16,0.55)",
          }}
        >
          Chargement de l'instance…
        </p>
      </div>
    );
  }

  if (!training || !year || instanceAssignments.length === 0) {
    return (
      <div
        style={{
          padding: 80,
          textAlign: "center",
          background: PAPER,
          minHeight: "100vh",
          fontFamily: sans,
        }}
      >
        <h1 style={{ fontFamily: serif, fontSize: 36, fontWeight: 400, margin: 0 }}>
          Instance introuvable
        </h1>
        <p style={{ color: T.muted, margin: "16px 0 32px" }}>
          Aucune affectation n'existe pour cette formation dans l'exercice demandé.
        </p>
        <Button
          variant="secondary"
          onClick={() => navigate("/trainings")}
          leftIcon={<ArrowLeft size={14} />}
        >
          Retour aux instances
        </Button>
      </div>
    );
  }

  return (
    <div
      style={{
        background: PAPER,
        minHeight: "100vh",
        fontFamily: sans,
        color: INK,
        padding: "0 0 100px",
      }}
    >
      {/* Navigation */}
      <nav
        style={{
          padding: "24px 48px",
          borderBottom: `1px solid ${RULE}`,
          display: "flex",
          alignItems: "center",
          gap: 20,
        }}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/trainings")}
          leftIcon={<ArrowLeft size={14} />}
        >
          Liste des Instances
        </Button>
        <div style={{ width: 1, height: 20, background: RULE }} />
        <div
          style={{
            fontFamily: mono,
            fontSize: 10,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: T.muted,
          }}
        >
          Fiche Instance · {training.category === "common" ? "COMMUNE" : "SPÉCIFIQUE"} · Exercice{" "}
          {year.value}
        </div>
      </nav>

      {/* Hero */}
      <header style={{ padding: "60px 48px 40px", borderBottom: `1px solid ${RULE}` }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 40,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 32, minWidth: 0 }}>
            <div
              style={{
                width: 100,
                height: 100,
                borderRadius: 28,
                background: "white",
                border: `1px solid ${T.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: T.primary,
                boxShadow: "0 12px 24px rgba(0,0,0,0.04)",
              }}
            >
              <GraduationCap size={44} strokeWidth={1.5} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: mono,
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.3em",
                  color: T.muted,
                  marginBottom: 8,
                }}
              >
                Instance de Formation
              </div>
              <h1
                style={{
                  fontFamily: serif,
                  fontSize: 64,
                  lineHeight: 0.95,
                  margin: 0,
                  fontWeight: 400,
                  letterSpacing: "-0.015em",
                }}
              >
                {training.title}
              </h1>
              <div
                style={{
                  marginTop: 14,
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 12,
                  color: T.ink2,
                  fontSize: 14,
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "4px 10px",
                    borderRadius: 4,
                    background: training.category === "common" ? T.primarySoft : "rgba(228,36,28,0.12)",
                    color: training.category === "common" ? T.primary : ACCENT,
                    fontFamily: mono,
                    fontSize: 10,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.12em",
                  }}
                >
                  {training.category === "common" ? "Commune" : "Spécifique"}
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontFamily: mono,
                    fontSize: 11,
                    color: T.muted,
                    textTransform: "uppercase",
                    letterSpacing: "0.12em",
                  }}
                >
                  {training.is_internal ? <Home size={12} /> : <Globe2 size={12} />}
                  {training.is_internal ? "Interne" : "Externe"}
                </span>
                {training.location && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontFamily: mono,
                      fontSize: 11,
                      color: T.muted,
                      textTransform: "uppercase",
                      letterSpacing: "0.12em",
                    }}
                  >
                    <MapPin size={12} /> {training.location}
                  </span>
                )}
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontFamily: mono,
                    fontSize: 11,
                    color: T.muted,
                    textTransform: "uppercase",
                    letterSpacing: "0.12em",
                  }}
                >
                  <CalendarDays size={12} /> Exercice {year.value}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* KPIs */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 20,
          padding: "40px 48px 20px",
        }}
      >
        <StatCard
          label="Sous-directions"
          value={instanceDepts.length}
          hint={
            training.category === "specific"
              ? "Spécifique : une seule unité"
              : `Commune : ${instanceDepts.length} unité${instanceDepts.length > 1 ? "s" : ""} concernée${instanceDepts.length > 1 ? "s" : ""}`
          }
          icon={Building2}
          color={T.primary}
        />
        <StatCard
          label="Durée planifiée"
          value={`${duration} j`}
          hint={`${instanceAssignments.length} affectation${instanceAssignments.length > 1 ? "s" : ""}`}
          icon={Clock}
          color={INK}
        />
        <StatCard
          label="Participants"
          value={totalParticipants}
          hint={
            totalParticipants === 0
              ? "Aucun historique enregistré"
              : `${outcomeCounts.completed} complétés · ${outcomeCounts.absent} absents · ${outcomeCounts.partial} partiels`
          }
          icon={Users}
          color={INK}
        />
        <StatCard
          label="Taux de complétion"
          value={fmtPct(completionRate)}
          hint={totalParticipants === 0 ? "Historique non saisi" : `Absentéisme ${fmtPct(absenceRate)}`}
          icon={Target}
          color={completionRate >= 0.8 ? T.ok : completionRate >= 0.5 ? T.warn : ACCENT}
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 20,
          padding: "0 48px",
        }}
      >
        <StatCard
          label="Budget consolidé"
          value={fmtDZD(budgetTotal)}
          hint={budgetTotal > 0 ? "Somme des budgets renseignés" : "Non renseigné"}
          icon={TrendingUp}
          color={T.primary}
        />
        <StatCard
          label="Réallocations"
          value={reallocatedCount}
          hint={
            reallocatedCount === 0
              ? "Aucun transfert de budget"
              : `${reallocatedCount} affectation${reallocatedCount > 1 ? "s" : ""} réallouée${reallocatedCount > 1 ? "s" : ""}`
          }
          icon={ArrowUpRight}
          color={INK}
        />
        <StatCard
          label="Issues (historique)"
          value={
            <span style={{ display: "inline-flex", gap: 16, alignItems: "center" }}>
              <span style={{ color: T.ok, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Check size={18} /> {outcomeCounts.completed}
              </span>
              <span style={{ color: T.warn, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <CircleSlash size={18} /> {outcomeCounts.partial}
              </span>
              <span style={{ color: ACCENT, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <XIcon size={18} /> {outcomeCounts.absent}
              </span>
            </span>
          }
          hint="Complétés · Partiels · Absents"
          icon={Info}
          color={INK}
        />
        <StatCard
          label="Occurrences historiques"
          value={priorInstances.length}
          hint={
            priorInstances.length === 0
              ? "Première édition"
              : `Années : ${priorInstances.map((p) => p.year).join(", ")}`
          }
          icon={CalendarDays}
          color={INK}
        />
      </div>

      <div style={{ padding: "0 48px" }}>
        {/* Status breakdown */}
        <SectionHeader title="Statut des affectations" icon={Info} count={instanceAssignments.length} />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
            gap: 12,
          }}
        >
          {Object.keys(statusCounts).length === 0 && (
            <div style={{ color: T.muted, fontSize: 13 }}>Aucune affectation.</div>
          )}
          {Object.entries(statusCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([st, n]) => (
              <div
                key={st}
                style={{
                  background: "white",
                  border: `1px solid ${T.border}`,
                  borderRadius: 14,
                  padding: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <StatusPill status={st} />
                <div
                  style={{
                    fontFamily: mono,
                    fontSize: 22,
                    fontWeight: 700,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {n}
                </div>
              </div>
            ))}
        </div>

        {/* Departments */}
        <SectionHeader
          title="Sous-directions concernées"
          icon={Building2}
          count={instanceDepts.length}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: 12,
          }}
        >
          {instanceAssignments.map((a) => {
            const d = departments.find((dep) => dep.id === a.department_id);
            return (
              <div
                key={a.id}
                onClick={() => navigate(`/departments/${a.department_id}`)}
                style={{
                  background: "white",
                  padding: "18px 20px",
                  borderRadius: 16,
                  border: `1px solid ${T.border}`,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  transition: "all 160ms",
                }}
                onMouseEnter={(e) =>
                  ((e.currentTarget as HTMLDivElement).style.borderColor = T.borderStrong)
                }
                onMouseLeave={(e) =>
                  ((e.currentTarget as HTMLDivElement).style.borderColor = T.border)
                }
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: mono,
                      fontSize: 9,
                      color: T.muted,
                      textTransform: "uppercase",
                      letterSpacing: "0.16em",
                      marginBottom: 4,
                    }}
                  >
                    Unité
                  </div>
                  <div
                    style={{
                      fontFamily: serif,
                      fontSize: 20,
                      color: INK,
                    }}
                  >
                    {d?.name || `#${a.department_id}`}
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <StatusPill status={a.status} />
                    {a.is_reallocated && (
                      <span
                        style={{
                          fontFamily: mono,
                          fontSize: 9,
                          color: ACCENT,
                          textTransform: "uppercase",
                          letterSpacing: "0.14em",
                        }}
                      >
                        Réallouée
                      </span>
                    )}
                    {a.budget_override ? (
                      <span style={{ fontFamily: mono, fontSize: 11, color: T.primary }}>
                        {fmtDZD(a.budget_override)}
                      </span>
                    ) : null}
                  </div>
                </div>
                <ArrowUpRight size={16} style={{ color: T.muted2 }} />
              </div>
            );
          })}
        </div>

        {/* Historique des années */}
        {priorInstances.length > 0 && (
          <>
            <SectionHeader title="Historique par exercice" icon={TrendingUp} />
            <div
              style={{
                background: "white",
                border: `1px solid ${T.border}`,
                borderRadius: 16,
                overflow: "hidden",
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead style={{ background: "rgba(24,22,15,0.02)" }}>
                  <tr>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "12px 16px",
                        borderBottom: `1px solid ${T.border}`,
                        fontFamily: mono,
                        fontSize: 10,
                        textTransform: "uppercase",
                        color: T.muted,
                        letterSpacing: "0.12em",
                      }}
                    >
                      Exercice
                    </th>
                    <th
                      style={{
                        textAlign: "right",
                        padding: "12px 16px",
                        borderBottom: `1px solid ${T.border}`,
                        fontFamily: mono,
                        fontSize: 10,
                        textTransform: "uppercase",
                        color: T.muted,
                        letterSpacing: "0.12em",
                      }}
                    >
                      Affectations
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {priorInstances.map((p) => (
                    <tr key={String(p.year)}>
                      <td style={{ padding: "12px 16px", borderBottom: `1px solid ${RULE}` }}>
                        {p.year}
                      </td>
                      <td
                        style={{
                          padding: "12px 16px",
                          borderBottom: `1px solid ${RULE}`,
                          textAlign: "right",
                          fontFamily: mono,
                          fontWeight: 600,
                        }}
                      >
                        {p.departments}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Participants */}
        {instanceHistories.length > 0 && (
          <>
            <SectionHeader
              title="Historique de présence"
              icon={Users}
              count={instanceHistories.length}
            />
            <div
              style={{
                background: "white",
                border: `1px solid ${T.border}`,
                borderRadius: 16,
                overflow: "hidden",
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead style={{ background: "rgba(24,22,15,0.02)" }}>
                  <tr>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "12px 16px",
                        borderBottom: `1px solid ${T.border}`,
                        fontFamily: mono,
                        fontSize: 10,
                        textTransform: "uppercase",
                        color: T.muted,
                        letterSpacing: "0.12em",
                      }}
                    >
                      Employé
                    </th>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "12px 16px",
                        borderBottom: `1px solid ${T.border}`,
                        fontFamily: mono,
                        fontSize: 10,
                        textTransform: "uppercase",
                        color: T.muted,
                        letterSpacing: "0.12em",
                      }}
                    >
                      Issue
                    </th>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "12px 16px",
                        borderBottom: `1px solid ${T.border}`,
                        fontFamily: mono,
                        fontSize: 10,
                        textTransform: "uppercase",
                        color: T.muted,
                        letterSpacing: "0.12em",
                      }}
                    >
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {instanceHistories.map((h) => {
                    const emp = employees.find((e) => e.id === h.employee_id);
                    const outcomeColor =
                      h.outcome === "completed"
                        ? T.ok
                        : h.outcome === "partial"
                        ? T.warn
                        : ACCENT;
                    return (
                      <tr
                        key={h.id}
                        onClick={() =>
                          emp?.id && navigate(`/personnel/${emp.id}`)
                        }
                        style={{ cursor: emp ? "pointer" : "default" }}
                      >
                        <td
                          style={{
                            padding: "12px 16px",
                            borderBottom: `1px solid ${RULE}`,
                            fontFamily: serif,
                            fontSize: 15,
                          }}
                        >
                          {emp?.name || `#${h.employee_id}`}
                        </td>
                        <td
                          style={{
                            padding: "12px 16px",
                            borderBottom: `1px solid ${RULE}`,
                            color: outcomeColor,
                            fontFamily: mono,
                            textTransform: "uppercase",
                            letterSpacing: "0.12em",
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          {h.outcome}
                        </td>
                        <td
                          style={{
                            padding: "12px 16px",
                            borderBottom: `1px solid ${RULE}`,
                            fontFamily: mono,
                            color: T.muted,
                          }}
                        >
                          {h.completion_date || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TrainingInstanceProfile;
