import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, X } from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import type { Employee, RecurringProgram, ProgramProgress } from "@hify/shared";

// ─── status logic ─────────────────────────────────────────────────────────────

type CellStatus = "none" | "not_started" | "in_progress" | "current" | "expiring" | "expired";

function cellStatus(progress: ProgramProgress | undefined): CellStatus {
  if (!progress) return "none";
  if (!progress.is_current) {
    return progress.hours_count > 0 ? "in_progress" : "not_started";
  }
  if (!progress.expiry_date) return "current";
  const daysLeft = (new Date(progress.expiry_date).getTime() - Date.now()) / 86_400_000;
  if (daysLeft < 0) return "expired";
  if (daysLeft < 30) return "expiring";
  return "current";
}

type StatusCfg = { bg: string; color: string; border: string; symbol: string; label: string };

const STATUS: Record<CellStatus, StatusCfg> = {
  current:     { bg: "#f0fdf4", color: "#16a34a", border: "#bbf7d0", symbol: "✓",  label: "Valide" },
  expiring:    { bg: "#fffbeb", color: "#d97706", border: "#fcd34d", symbol: "~",  label: "Expire bientôt" },
  expired:     { bg: "#fef2f2", color: "#dc2626", border: "#fecaca", symbol: "!",  label: "Expiré" },
  in_progress: { bg: "#eff6ff", color: "#3b82f6", border: "#bfdbfe", symbol: "→",  label: "En cours" },
  not_started: { bg: "#f9fafb", color: "#9ca3af", border: "#e5e7eb", symbol: "○",  label: "Non renseigné" },
  none:        { bg: "transparent", color: T.muted, border: "transparent", symbol: "–", label: "Pas de données" },
};

function fmtDate(date?: string | null) {
  if (!date) return null;
  return new Date(date).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

// ─── detail panel ─────────────────────────────────────────────────────────────

type DetailTarget = {
  employee: Employee;
  program: RecurringProgram;
  progress: ProgramProgress | undefined;
};

const DetailPanel: React.FC<{ target: DetailTarget; onClose: () => void }> = ({ target, onClose }) => {
  const { employee: emp, program: prog, progress } = target;
  const status = cellStatus(progress);
  const cfg = STATUS[status];

  return (
    <>
      <div
        onClick={onClose}
        style={{ position: "fixed", inset: 0, zIndex: 40, background: "rgba(0,0,0,0.15)" }}
      />
      <div style={{
        position: "fixed", top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        zIndex: 50,
        width: "min(420px, 92vw)",
        background: T.bg,
        border: `1px solid ${T.border}`,
        borderRadius: 20,
        boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
        overflow: "hidden",
        animation: "panelFadeIn 180ms ease-out",
      }}>
        {/* Header */}
        <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${T.border}`, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.2em", color: T.muted, marginBottom: 6 }}>
              ATE · Détail module
            </div>
            <h2 style={{ fontFamily: serif, fontSize: 28, fontWeight: 400, margin: 0, color: T.ink, lineHeight: 1 }}>
              {emp.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: 9, border: `1px solid ${T.border}`, background: T.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, flexShrink: 0, marginTop: 2 }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Program badge */}
        <div style={{ padding: "14px 24px 0" }}>
          <div style={{
            display: "inline-block", padding: "5px 12px", borderRadius: 7,
            background: "rgba(0,0,0,0.04)", border: `1px solid ${T.border}`,
            fontFamily: mono, fontSize: 9, fontWeight: 800, letterSpacing: "0.15em",
            textTransform: "uppercase", color: T.muted,
          }}>
            {prog.name}
          </div>
        </div>

        {/* Stats grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, padding: "20px 24px 24px" }}>
          <StatBlock label="Statut">
            <div style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              padding: "4px 10px", borderRadius: 7,
              background: cfg.bg, border: `1px solid ${cfg.border}`,
              fontSize: 11, fontWeight: 700, color: cfg.color, textAlign: "center",
              lineHeight: 1.3,
            }}>
              {cfg.label}
            </div>
          </StatBlock>

          <StatBlock label="Expiration">
            <span style={{ fontFamily: serif, fontSize: 15, color: T.ink, lineHeight: 1.3 }}>
              {fmtDate(progress?.expiry_date) ?? <span style={{ color: T.muted, fontSize: 13 }}>—</span>}
            </span>
          </StatBlock>

          <StatBlock label="Progression">
            <span style={{ fontFamily: serif, fontSize: 15, color: T.ink, lineHeight: 1.3 }}>
              {progress?.hours_count ?? 0}h
              <span style={{ fontSize: 12, color: T.muted }}> / {prog.hours}h requis</span>
            </span>
          </StatBlock>
        </div>

        {/* Progress bar */}
        {prog.hours > 0 && (
          <div style={{ padding: "0 24px 24px" }}>
            <div style={{ height: 6, borderRadius: 99, background: T.border, overflow: "hidden" }}>
              <div style={{
                height: "100%",
                width: `${Math.min(100, ((progress?.hours_count ?? 0) / prog.hours) * 100)}%`,
                background: cfg.color,
                borderRadius: 99,
                transition: "width 600ms ease",
              }} />
            </div>
            <div style={{ fontSize: 10, color: T.muted, marginTop: 4, textAlign: "right", fontFamily: mono }}>
              {Math.round(((progress?.hours_count ?? 0) / prog.hours) * 100)}%
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes panelFadeIn { from { opacity: 0; transform: translate(-50%, -48%); } to { opacity: 1; transform: translate(-50%, -50%); } }
      `}</style>
    </>
  );
};

const StatBlock: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.18em", color: T.muted }}>
      {label}
    </div>
    {children}
  </div>
);

// ─── main component ───────────────────────────────────────────────────────────

const ATEDashboard: React.FC = () => {
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<DetailTarget | null>(null);

  const { data: employees = [], isLoading: loadEmp } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: allPrograms = [], isLoading: loadProg } = useQuery({
    queryKey: ["recurring-programs"],
    queryFn: api.recurringPrograms.list,
  });

  const { data: allProgress = [], isLoading: loadProgress } = useQuery({
    queryKey: ["program-progress"],
    queryFn: api.programProgress.list,
  });

  // Only ATE target_group programs
  const programs = useMemo(
    () => allPrograms.filter((p) => p.target_group.toLowerCase() === "ate"),
    [allPrograms]
  );

  const ateEmployees = useMemo(
    () => employees.filter((e) => e.ate_status !== "none" && e.is_active),
    [employees]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return q ? ateEmployees.filter((e) => e.name.toLowerCase().includes(q)) : ateEmployees;
  }, [ateEmployees, search]);

  const progressMap = useMemo(() => {
    const map = new Map<string, ProgramProgress>();
    for (const p of allProgress) map.set(`${p.employee_id}-${p.program_id}`, p);
    return map;
  }, [allProgress]);

  const programStats = useMemo(() => {
    return programs.map((prog) => {
      let current = 0;
      for (const emp of ateEmployees) {
        const s = cellStatus(progressMap.get(`${emp.id}-${prog.id}`));
        if (s === "current" || s === "expiring") current++;
      }
      return { id: prog.id, current, total: ateEmployees.length };
    });
  }, [programs, ateEmployees, progressMap]);

  const summaryByStatus = useMemo(() => {
    const counts: Record<CellStatus, number> = { none: 0, not_started: 0, in_progress: 0, current: 0, expiring: 0, expired: 0 };
    for (const p of allProgress) counts[cellStatus(p)]++;
    return counts;
  }, [allProgress]);

  const isLoading = loadEmp || loadProg || loadProgress;

  if (isLoading) {
    return (
      <div style={{ height: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <Loader2 className="animate-spin" size={28} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.2em", color: T.muted }}>
          Chargement…
        </span>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* Header */}
      <div style={{ marginBottom: 36 }}>
        <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.24em", textTransform: "uppercase", color: T.muted, marginBottom: 12 }}>
          ATE · Dashboard
        </div>
        <h1 style={{ fontFamily: serif, fontSize: 56, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>
          Matrice de progression
        </h1>
        <p style={{ color: T.ink2, fontSize: 16, marginTop: 12, maxWidth: 560 }}>
          État des programmes récurrents par technicien.
        </p>
      </div>

      {/* Summary pills */}
      <div style={{ display: "flex", gap: 10, marginBottom: 28, flexWrap: "wrap" }}>
        <SummaryPill label="Techniciens ATE" value={ateEmployees.length} color={T.primary} />
        <SummaryPill label="Modules" value={programs.length} color="#6366f1" />
        <SummaryPill label="Valides" value={summaryByStatus.current} color="#16a34a" />
        <SummaryPill label="Expire bientôt" value={summaryByStatus.expiring} color="#d97706" />
        <SummaryPill label="Expirées" value={summaryByStatus.expired} color="#dc2626" />
        <SummaryPill label="En cours" value={summaryByStatus.in_progress} color="#3b82f6" />
        <SummaryPill label="Non renseigné" value={summaryByStatus.not_started} color="#9ca3af" />
      </div>

      {/* Search + legend row */}
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.muted }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer les techniciens…"
            style={{
              width: 260, padding: "9px 12px 9px 36px",
              borderRadius: 10, border: `1px solid ${T.border}`,
              background: T.surface, fontFamily: sans, fontSize: 13,
              color: T.ink, outline: "none",
            }}
          />
        </div>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {(["current", "expiring", "expired", "in_progress", "not_started"] as CellStatus[]).map((s) => {
            const cfg = STATUS[s];
            return (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{
                  width: 22, height: 16, borderRadius: 4,
                  background: cfg.bg, border: `1px solid ${cfg.border}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <span style={{ fontSize: 9, fontWeight: 800, color: cfg.color }}>{cfg.symbol}</span>
                </div>
                <span style={{ fontSize: 11, color: T.muted }}>{cfg.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Matrix */}
      {programs.length === 0 ? (
        <div style={{ padding: "60px 24px", textAlign: "center", border: `1px dashed ${T.border}`, borderRadius: 16 }}>
          <p style={{ fontFamily: serif, fontSize: 20, color: T.muted, margin: 0 }}>Aucun module ATE trouvé.</p>
        </div>
      ) : (
        <div style={{ overflowX: "auto", borderRadius: 16, border: `1px solid ${T.border}`, boxShadow: "0 4px 20px rgba(0,0,0,0.04)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "auto" }}>
            <thead>
              <tr style={{ background: "rgba(0,0,0,0.025)", borderBottom: `2px solid ${T.border}` }}>
                <th style={{
                  ...TH, position: "sticky", left: 0, zIndex: 2,
                  background: "rgba(245,245,245,0.98)",
                  borderRight: `1px solid ${T.border}`,
                  minWidth: 200,
                }}>
                  TECHNICIEN
                </th>
                {programs.map((prog) => {
                  const stats = programStats.find((s) => s.id === prog.id);
                  const pct = stats ? Math.round((stats.current / Math.max(stats.total, 1)) * 100) : 0;
                  return (
                    <th key={prog.id} style={{ ...TH, minWidth: 110, textAlign: "center" }}>
                      <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.06em", color: T.ink, textTransform: "uppercase", lineHeight: 1.3, marginBottom: 4 }}>
                        {prog.name}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 4, justifyContent: "center" }}>
                        <div style={{ flex: 1, height: 3, borderRadius: 99, background: T.border, overflow: "hidden", maxWidth: 60 }}>
                          <div style={{ height: "100%", width: `${pct}%`, background: pct > 70 ? "#16a34a" : pct > 40 ? "#d97706" : "#dc2626", borderRadius: 99 }} />
                        </div>
                        <span style={{ fontSize: 9, color: T.muted, fontFamily: mono }}>{pct}%</span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filtered.map((emp, idx) => (
                <tr
                  key={emp.id}
                  style={{ borderBottom: idx < filtered.length - 1 ? `1px solid ${T.border}` : "none" }}
                  className="matrix-row"
                >
                  <td style={{
                    padding: "10px 16px",
                    position: "sticky", left: 0, zIndex: 1,
                    background: idx % 2 === 0 ? "rgba(255,255,255,0.98)" : "rgba(249,249,249,0.98)",
                    borderRight: `1px solid ${T.border}`,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{
                        width: 30, height: 30, borderRadius: "50%", flexShrink: 0,
                        background: "rgba(228,36,28,0.1)", color: T.primary,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontWeight: 700, fontSize: 12,
                      }}>
                        {emp.name.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: T.ink, whiteSpace: "nowrap" }}>{emp.name}</div>
                        <div style={{ fontSize: 10, color: T.muted, fontFamily: mono }}>#{String(emp.id).padStart(4, "0")}</div>
                      </div>
                    </div>
                  </td>

                  {programs.map((prog) => {
                    const progress = progressMap.get(`${emp.id}-${prog.id}`);
                    const status = cellStatus(progress);
                    const cfg = STATUS[status];
                    const expiry = progress?.expiry_date ? fmtDate(progress.expiry_date) : null;
                    return (
                      <td key={prog.id} style={{ padding: "8px 10px", textAlign: "center" }}>
                        <button
                          onClick={() => setDetail({ employee: emp, program: prog, progress })}
                          style={{
                            display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                            minWidth: 52, padding: "4px 8px", borderRadius: 8,
                            background: cfg.bg, border: `1px solid ${cfg.border}`,
                            gap: 1, cursor: "pointer",
                            transition: "filter 150ms",
                          }}
                          className="cell-btn"
                        >
                          <span style={{ fontSize: 11, fontWeight: 800, color: cfg.color, lineHeight: 1 }}>
                            {cfg.symbol}
                          </span>
                          {expiry && (status === "current" || status === "expiring") && (
                            <span style={{ fontSize: 8, fontFamily: mono, color: cfg.color, opacity: 0.8, lineHeight: 1, whiteSpace: "nowrap" }}>
                              {expiry}
                            </span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={programs.length + 1} style={{ padding: "60px 24px", textAlign: "center", color: T.muted, fontFamily: serif, fontSize: 18 }}>
                    Aucun technicien trouvé.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {detail && (
        <DetailPanel target={detail} onClose={() => setDetail(null)} />
      )}

      <style>{`
        .matrix-row:hover td { background: rgba(228,36,28,0.025) !important; }
        .cell-btn:hover { filter: brightness(0.94); }
      `}</style>
    </div>
  );
};

export default ATEDashboard;

// ─── sub-components ───────────────────────────────────────────────────────────

const TH: React.CSSProperties = {
  padding: "12px 10px",
  fontSize: 9,
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.1em",
  color: T.muted,
  verticalAlign: "bottom",
};

const SummaryPill: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div style={{
    display: "flex", alignItems: "center", gap: 8,
    padding: "7px 13px", borderRadius: 10,
    background: T.surface, border: `1px solid ${T.border}`,
  }}>
    <span style={{ fontFamily: serif, fontSize: 20, fontWeight: 400, color, lineHeight: 1 }}>{value}</span>
    <span style={{ fontSize: 11, color: T.muted, lineHeight: 1.3, maxWidth: 80 }}>{label}</span>
  </div>
);
