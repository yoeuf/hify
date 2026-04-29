import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Users, Activity, AlertCircle, ShieldAlert, BookOpen, Search, RefreshCw, X, Download, Loader2 } from "lucide-react";
import * as XLSX from "xlsx";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import type { Employee, RecurringProgram, ProgramProgress } from "@hify/shared";

// ── Status ────────────────────────────────────────────────────────────────────
type Status = "certified" | "expiring" | "overdue" | "norecord";

function getStatus(progress: ProgramProgress | undefined): Status {
  if (!progress) return "norecord";
  if (!progress.is_current) {
    if (progress.hours_count > 0) return "overdue";
    if (progress.expiry_date) {
      const daysLeft = (new Date(progress.expiry_date).getTime() - Date.now()) / 86_400_000;
      return daysLeft < 0 ? "overdue" : "norecord";
    }
    return "norecord";
  }
  if (!progress.expiry_date) return "certified";
  const daysLeft = (new Date(progress.expiry_date).getTime() - Date.now()) / 86_400_000;
  if (daysLeft < 0) return "overdue";
  if (daysLeft < 180) return "expiring";
  return "certified";
}

const STATUS: Record<Status, { bg: string; fg: string; label: string }> = {
  certified: { bg: "#10B981", fg: "#fff",     label: "Certifié" },
  expiring:  { bg: "#FBBF24", fg: "#1a1a1a",  label: "Expiration proche" },
  overdue:   { bg: "#EF4444", fg: "#fff",     label: "Échu" },
  norecord:  { bg: "#F3F4F6", fg: "#9CA3AF",  label: "Non renseigné" },
};

// ── Detail modal ──────────────────────────────────────────────────────────────
type CellInfo = {
  employeeName: string;
  moduleName: string;
  status: Status;
  expiryDate?: string;
  hoursCount?: number;
  requiredHours?: number;
};

function DetailModal({ cell, onClose }: { cell: CellInfo; onClose: () => void }) {
  const cfg = STATUS[cell.status];
  const expiry = cell.expiryDate
    ? new Date(cell.expiryDate).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })
    : null;
  const hours = cell.hoursCount !== undefined
    ? `${Math.round(cell.hoursCount / 60)}h / ${cell.requiredHours}h requis`
    : null;

  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
      onClick={onClose}
    >
      <div
        style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 24, padding: 32, width: 420, boxShadow: "0 32px 96px rgba(0,0,0,0.18)" }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, marginBottom: 8, textTransform: "uppercase" }}>
              ATE · Détail module
            </div>
            <h2 style={{ fontFamily: serif, fontSize: 26, margin: 0, color: T.ink, lineHeight: 1.2 }}>{cell.employeeName}</h2>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, padding: 4, marginTop: -4 }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "14px 16px", background: cfg.bg + "18", borderRadius: 12, marginBottom: 20, borderLeft: `3px solid ${cfg.bg}` }}>
          <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: cfg.bg, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {cell.moduleName}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 10 }}>
          <ModalStat label="Statut" value={cfg.label} color={cfg.bg} />
          {expiry && <ModalStat label="Expiration" value={expiry} />}
          {hours && <ModalStat label="Progression" value={hours} />}
        </div>
      </div>
    </div>
  );
}

function ModalStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ padding: "12px 14px", background: T.bg, borderRadius: 10, border: `1px solid ${T.border}` }}>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: color || T.ink }}>{value}</div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ATE() {
  const queryClient = useQueryClient();
  const [search, setSearch]       = useState("");
  const [filter, setFilter]       = useState<"ALL" | "OVERDUE" | "EXPIRING" | "CERTIFIED">("ALL");
  const [selected, setSelected]   = useState<CellInfo | null>(null);
  const [syncing, setSyncing]     = useState(false);
  const [syncMsg, setSyncMsg]     = useState<string | null>(null);

  async function syncAteProgress() {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await api.seedAteProgress();
      setSyncMsg(`${res.seeded} enregistrement${res.seeded !== 1 ? "s" : ""} initialisé${res.seeded !== 1 ? "s" : ""}.`);
      queryClient.invalidateQueries({ queryKey: ["program-progress"] });
    } catch {
      setSyncMsg("Erreur lors de la synchronisation.");
    } finally {
      setSyncing(false);
    }
  }

  // Auto-seed missing progress records on first mount
  const hasSynced = useRef(false);
  useEffect(() => {
    if (hasSynced.current) return;
    hasSynced.current = true;
    api.seedAteProgress()
      .then(res => { if (res.seeded > 0) queryClient.invalidateQueries({ queryKey: ["program-progress"] }); })
      .catch(() => { /* silent — user can retry manually */ });
  }, []);

  const { data: allEmployees, isLoading: l1, refetch } = useQuery({ queryKey: ["employees"],         queryFn: api.employees.list });
  const { data: programs,     isLoading: l2 }           = useQuery({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list });
  const { data: allProgress,  isLoading: l3 }           = useQuery({ queryKey: ["program-progress"],   queryFn: api.programProgress.list });

  const loading = l1 || l2 || l3;

  const ateEmployees = useMemo(
    () => (allEmployees || []).filter(e => e.ate_status !== "none" && e.is_active),
    [allEmployees]
  );

  // progressMap[employee_id][program_id] = ProgramProgress
  const progressMap = useMemo(() => {
    const map = new Map<number, Map<number, ProgramProgress>>();
    (allProgress || []).forEach(p => {
      if (!map.has(p.employee_id)) map.set(p.employee_id, new Map());
      map.get(p.employee_id)!.set(p.program_id, p);
    });
    return map;
  }, [allProgress]);

  const kpis = useMemo(() => {
    if (!ateEmployees.length || !programs?.length) return null;
    const statuses = ateEmployees.flatMap(emp =>
      (programs || []).map(prog => getStatus(progressMap.get(emp.id!)?.get(prog.id!)))
    );
    const total = statuses.length;
    const certified = statuses.filter(s => s === "certified").length;
    return {
      ates:     ateEmployees.length,
      compPct:  total > 0 ? Math.round((certified / total) * 100) : 0,
      expiring: statuses.filter(s => s === "expiring").length,
      overdue:  statuses.filter(s => s === "overdue").length,
      modules:  programs.length,
    };
  }, [ateEmployees, programs, progressMap]);

  const filteredRows = useMemo(() => ateEmployees.filter(emp => {
    if (!emp.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "ALL") return true;
    const statuses = (programs || []).map(prog => getStatus(progressMap.get(emp.id!)?.get(prog.id!)));
    if (filter === "OVERDUE")   return statuses.includes("overdue");
    if (filter === "EXPIRING")  return statuses.includes("expiring");
    if (filter === "CERTIFIED") return statuses.every(s => s === "certified");
    return true;
  }), [ateEmployees, programs, progressMap, search, filter]);

  const exportToExcel = useCallback(() => {
    if (!filteredRows.length || !programs?.length) return;
    const headers = ["Technicien", "ID", ...programs.map(p => p.name)];
    const rows = filteredRows.map(emp => {
      const cells: (string | number)[] = [emp.name, `#${String(emp.id).padStart(4, "0")}`];
      programs.forEach(prog => {
        const p = progressMap.get(emp.id!)?.get(prog.id!);
        const status = getStatus(p);
        if (status === "norecord") { cells.push("—"); return; }
        cells.push(
          p?.expiry_date
            ? new Date(p.expiry_date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })
            : "—"
        );
      });
      return cells;
    });
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws["!cols"] = [{ wch: 28 }, { wch: 10 }, ...programs.map(() => ({ wch: 14 }))];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Matrice ATE");
    XLSX.writeFile(wb, `Matrice_ATE_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }, [filteredRows, programs, progressMap]);

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ height: "60vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
        <div className="ate-spinner" />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>
          Chargement de la matrice...
        </span>
        <style>{`
          .ate-spinner {
            width: 36px; height: 36px;
            border: 3px solid var(--border);
            border-top-color: var(--primary);
            border-radius: 50%;
            animation: ate-spin 0.8s linear infinite;
          }
          @keyframes ate-spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  const KPI_ITEMS = [
    { label: "Techniciens",  value: kpis?.ates     ?? 0,      icon: Users,       color: "#3B82F6" },
    { label: "Conformité",   value: `${kpis?.compPct ?? 0}%`, icon: Activity,    color: "#10B981" },
    { label: "Expirations",  value: kpis?.expiring  ?? 0,     icon: AlertCircle, color: "#F59E0B" },
    { label: "Échus",        value: kpis?.overdue   ?? 0,     icon: ShieldAlert, color: "#EF4444" },
    { label: "Modules ATE",  value: kpis?.modules   ?? 0,     icon: BookOpen,    color: "#8B5CF6" },
  ];

  const colCount = programs?.length ?? 0;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "24px 0 56px", gap: 32 }}>
        <div>
          <h1 style={{ fontFamily: serif, fontSize: 84, lineHeight: 0.9, letterSpacing: "-0.03em", margin: 0, fontWeight: 400, color: T.ink }}>
            Compliance <em>Matrix</em>
          </h1>
          <p style={{ color: T.ink2, fontSize: 15, marginTop: 10, maxWidth: 560 }}>
            Autorisation de Travail sur Équipement — vue globale de la conformité par technicien et par module.
          </p>
        </div>
      </div>

      {/* KPI strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14, marginBottom: 40 }}>
        {KPI_ITEMS.map((k, i) => (
          <div key={i} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20, padding: "22px 20px", boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: k.color + "15", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <k.icon size={16} style={{ color: k.color }} />
              </div>
            </div>
            <div style={{ fontFamily: serif, fontSize: 36, color: T.ink, lineHeight: 1, marginBottom: 6 }}>{k.value}</div>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Matrix panel */}
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 24, overflow: "hidden", boxShadow: "0 4px 24px rgba(0,0,0,0.04)" }}>

        {/* Toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px", borderBottom: `1px solid ${T.border}` }}>
          <div style={{ position: "relative", flex: 1, maxWidth: 320 }}>
            <Search size={13} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.muted }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher un technicien..."
              style={{ width: "100%", padding: "9px 12px 9px 34px", borderRadius: 10, border: `1px solid ${T.border}`, background: T.bg, fontFamily: sans, fontSize: 13, outline: "none", color: T.ink, boxSizing: "border-box" }}
            />
          </div>

          <div style={{ display: "flex", background: "rgba(0,0,0,0.03)", padding: 3, borderRadius: 10 }}>
            {(["ALL", "OVERDUE", "EXPIRING", "CERTIFIED"] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{ padding: "6px 11px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 10, fontWeight: 800, letterSpacing: "0.04em", background: filter === f ? "#fff" : "transparent", color: filter === f ? T.primary : T.muted, boxShadow: filter === f ? "0 2px 6px rgba(0,0,0,0.06)" : "none", transition: "all 180ms" }}
              >
                {f === "ALL" ? "Tous" : f === "OVERDUE" ? "Échus" : f === "EXPIRING" ? "Expirant" : "Certifiés"}
              </button>
            ))}
          </div>

          <button
            onClick={() => refetch()}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 13px", background: "none", border: `1px solid ${T.border}`, borderRadius: 10, cursor: "pointer", fontSize: 11, fontWeight: 700, color: T.muted, fontFamily: sans }}
          >
            <RefreshCw size={12} /> Actualiser
          </button>

          <button
            onClick={exportToExcel}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 13px", background: "none", border: `1px solid ${T.border}`, borderRadius: 10, cursor: "pointer", fontSize: 11, fontWeight: 700, color: T.muted, fontFamily: sans }}
          >
            <Download size={12} /> Exporter
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              onClick={syncAteProgress}
              disabled={syncing}
              title="Initialise les suivis ATE manquants pour tous les agents (start_date + récurrence)"
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 13px", background: syncing ? "rgba(228,36,28,0.06)" : "none", border: `1px solid ${syncing ? T.primary : T.border}`, borderRadius: 10, cursor: syncing ? "not-allowed" : "pointer", fontSize: 11, fontWeight: 700, color: syncing ? T.primary : T.muted, fontFamily: sans, transition: "all 180ms" }}
            >
              {syncing ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              Synchroniser suivi
            </button>
            {syncMsg && (
              <span style={{ fontSize: 11, color: syncMsg.startsWith("Erreur") ? "#ef4444" : "#22c55e", fontFamily: mono, fontWeight: 700 }}>
                {syncMsg}
              </span>
            )}
          </div>
        </div>

        {/* Matrix */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: `${220 + colCount * 92}px` }}>
            <thead>
              <tr style={{ background: "rgba(0,0,0,0.015)", borderBottom: `1px solid ${T.border}` }}>
                <th style={{ ...TH, minWidth: 220, position: "sticky", left: 0, background: T.surface, zIndex: 3, borderRight: `1px solid ${T.border}` }}>
                  Technicien
                </th>
                {(programs || []).map(mod => (
                  <th key={mod.id} style={{ ...TH, minWidth: 90, textAlign: "center" }}>
                    {mod.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((emp, rowIdx) => (
                <tr key={emp.id} style={{ borderBottom: rowIdx === filteredRows.length - 1 ? "none" : `1px solid ${T.border}` }}>
                  <td style={{ padding: "10px 20px", whiteSpace: "nowrap", position: "sticky", left: 0, background: T.surface, zIndex: 2, borderRight: `1px solid ${T.border}` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#f3f4f6", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                        {emp.name.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13, color: T.ink }}>{emp.name}</div>
                        <div style={{ fontSize: 11, color: T.muted }}>#{String(emp.id).padStart(4, "0")}</div>
                      </div>
                    </div>
                  </td>
                  {(programs || []).map(prog => {
                    const p = progressMap.get(emp.id!)?.get(prog.id!);
                    const status = getStatus(p);
                    const cfg = STATUS[status];
                    const label = p?.expiry_date
                      ? new Date(p.expiry_date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })
                      : "—";
                    return (
                      <td key={prog.id} style={{ padding: "6px 6px", textAlign: "center" }}>
                        <button
                          onClick={() => setSelected({ employeeName: emp.name, moduleName: prog.name, status, expiryDate: p?.expiry_date, hoursCount: p?.hours_count, requiredHours: prog.hours })}
                          title={`${emp.name} — ${prog.name} : ${cfg.label}`}
                          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 68, height: 30, borderRadius: 8, background: cfg.bg, color: cfg.fg, fontSize: 10, fontWeight: 700, border: "none", cursor: "pointer", fontFamily: mono, transition: "opacity 150ms" }}
                          onMouseEnter={e => (e.currentTarget.style.opacity = "0.8")}
                          onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                        >
                          {label}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={colCount + 1} style={{ padding: "72px 20px", textAlign: "center" }}>
                    <div style={{ fontFamily: serif, fontSize: 22, color: T.muted }}>Aucun technicien trouvé</div>
                    <div style={{ fontSize: 13, color: T.muted, marginTop: 8 }}>Ajustez vos filtres ou votre recherche.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Legend footer */}
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 16, padding: "12px 20px", borderTop: `1px solid ${T.border}`, background: "rgba(0,0,0,0.01)" }}>
          {(Object.entries(STATUS) as [Status, typeof STATUS[Status]][]).map(([s, cfg]) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: 3, background: cfg.bg }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: T.muted }}>{cfg.label}</span>
            </div>
          ))}
          <div style={{ marginLeft: "auto", fontSize: 11, color: T.muted, fontFamily: mono }}>
            {filteredRows.length} technicien{filteredRows.length !== 1 ? "s" : ""} · {colCount} module{colCount !== 1 ? "s" : ""}
          </div>
        </div>
      </div>

      {selected && <DetailModal cell={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

const TH: React.CSSProperties = {
  padding: "12px 16px",
  textAlign: "left",
  fontSize: 10,
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.12em",
  color: "var(--text-muted)",
  whiteSpace: "nowrap",
};
