import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { normalize } from "../../utils/normalize";
import { useSettingsStore } from "../../store/settings";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../../components/ui/toast-tsx";
import { 
  Users, 
  Activity, 
  AlertCircle, 
  ShieldAlert, 
  BookOpen, 
  Search, 
  RefreshCw, 
  X, 
  Download, 
  Loader2,
  CheckCircle2,
  Calendar,
  Maximize2,
  Minimize2
} from "lucide-react";
import * as XLSX from "xlsx";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { EmptyState } from "../../components/ui/EmptyState";
import { Card } from "../../components/ui/card";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { DateInput } from "../../components/ui/DateInput";
import { Button } from "../../components/ui/Button";
import type { ProgramProgress } from "@hify/shared";
import { useTranslation } from "l_i18n";

// ── Status Logic ──────────────────────────────────────────────────────────────
type Status = "certified" | "expiring" | "overdue" | "norecord";


function getStatus(progress: ProgramProgress | undefined): Status {
  if (!progress) return "norecord";

  // If we have an expiry date, evaluate it!
  if (progress.expiry_date) {
    const daysLeft = (new Date(progress.expiry_date).getTime() - Date.now()) / 86_400_000;
    if (daysLeft < 0) return "overdue";
    if (daysLeft < 180) return "expiring";
    return "certified";
  }

  // If no expiry date, but is current, it's certified (ongoing)
  if (progress.is_current) return "certified";

  // If no expiry date, not current, but has hours, it's overdue (lapsed)
  if (progress.hours_count > 0) return "overdue";

  // No expiry date, not current, no hours -> seeded placeholder
  return "norecord";
}

const getShortcut = (name: string) => {
  const words = name.split(/[ /]/);
  if (words.length > 1) return (words[0].charAt(0) + words[1].charAt(0) + (words[2]?.charAt(0) || "")).toUpperCase();
  return name.substring(0, 3).toUpperCase();
};

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ATE() {
  const { t, language } = useTranslation("ate");
  const queryClient = useQueryClient();
  const toast = useToast();
  const autoRefresh = useSettingsStore((s) => s.autoRefresh);
  const [search, setSearch]       = useState("");
  const [filter, setFilter]       = useState<"ALL" | "OVERDUE" | "EXPIRING" | "CERTIFIED">("ALL");
  const [selected, setSelected]   = useState<CellInfo | null>(null);
  const [syncing, setSyncing]     = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFullscreen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const STATUS_CFG: Record<Status, { color: string; cellBg: string; cellText: string; theme: any; label: string }> = useMemo(() => ({
    certified: { color: "var(--color-ok)",   cellBg: "#33a866", cellText: "#ffffff", theme: { L: 0.98, C: 0.02, H: 160 }, label: t("status.certified") },
    expiring:  { color: "var(--color-warn)", cellBg: "#e8a23d", cellText: "#ffffff", theme: { L: 0.98, C: 0.02, H: 45  }, label: t("status.expiring") },
    overdue:   { color: "var(--danger)",     cellBg: "#df5b4f", cellText: "#ffffff", theme: { L: 0.98, C: 0.02, H: 15  }, label: t("status.overdue") },
    norecord:  { color: "var(--text-muted)", cellBg: "rgba(0,0,0,0.04)", cellText: "rgba(0,0,0,0.32)", theme: { L: 0.98, C: 0.01, H: 0 }, label: t("status.norecord") },
  }), [t]);

  // Data Loading
  const { data: _employees } = useQuery({ queryKey: ["employees"],          queryFn: api.employees.list });
  const { data: _programs }  = useQuery({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list });
  const { data: _teachers }  = useQuery({ queryKey: ["teachers"],           queryFn: api.teachers.list });
  const { data: _progress }  = useQuery({
    queryKey: ["program-progress"],
    queryFn: api.programProgress.list,
    refetchInterval: autoRefresh ? 30_000 : false,
  });

  // Background Sync on Mount
  useEffect(() => {
    const sync = async () => {
      try {
        setSyncing(true);
        await queryClient.invalidateQueries({ queryKey: ["employees"] });
        await queryClient.invalidateQueries({ queryKey: ["program-progress"] });
      } finally {
        setSyncing(false);
      }
    };
    sync();
  }, [queryClient]);

  const allEmployees = _employees ?? [];
  const programs     = _programs  ?? [];
  const allProgress  = _progress  ?? [];

  // Employee IDs that are registered as teachers — excluded from the matrix
  const teacherEmpIds = useMemo(
    () => new Set((_teachers ?? []).map(t => t.employee_id)),
    [_teachers]
  );

  const loading = false;

  const ateEmployees = useMemo(
    () => (allEmployees as any[]).filter(e => e.ate_status !== "none" && e.is_active && !teacherEmpIds.has(e.id!)),
    [allEmployees, teacherEmpIds]
  );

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
    };
  }, [ateEmployees, programs, progressMap]);

  function exportMatrix() {
    const fmtExpiry = (dateStr: string) => {
      const d = new Date(dateStr);
      return `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
    };

    const cellValue = (status: Status, expiry?: string): string => {
      if (status === "norecord")  return "";
      if (status === "overdue")   return expiry ? `ÉCHU (${fmtExpiry(expiry)})` : "ÉCHU";
      if (status === "expiring")  return expiry ? `! ${fmtExpiry(expiry)}` : "! —";
      // certified
      return expiry ? fmtExpiry(expiry) : "OK";
    };

    const headers = [t("export.technician"), ...programs.map(p => p.name)];
    const dataRows = ateEmployees.map(emp => {
      const row: string[] = [emp.name];
      programs.forEach(prog => {
        const p = progressMap.get(emp.id!)?.get(prog.id!);
        row.push(cellValue(getStatus(p), p?.expiry_date ?? undefined));
      });
      return row;
    });

    const ws = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    ws["!cols"] = [{ wch: 30 }, ...programs.map(() => ({ wch: 14 }))];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, t("export.matrixSheet"));

    // Legend sheet
    const legend = XLSX.utils.aoa_to_sheet([
      [t("export.legendFormat"), t("export.legendMeaning")],
      ["MM/YYYY",        t("export.legendCertified")],
      ["! MM/YYYY",      t("export.legendExpiring")],
      ["ÉCHU (MM/YYYY)", t("export.legendOverdue")],
      ["(vide)",         t("export.legendMissing")],
    ]);
    legend["!cols"] = [{ wch: 22 }, { wch: 38 }];
    XLSX.utils.book_append_sheet(wb, legend, t("export.legendSheet"));

    XLSX.writeFile(wb, `matrice_ate_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success(t("actions.exportMatrix"), { description: t("messages.exportMatrixDesc") });
  }

  const filteredRows = useMemo(() =>
    ateEmployees.filter(emp => normalize(emp.name).includes(normalize(search))),
    [ateEmployees, search]
  );

  const isCellVisible = useCallback((status: Status): boolean => {
    if (filter === "ALL") return true;
    if (filter === "OVERDUE")   return status === "overdue";
    if (filter === "EXPIRING")  return status === "expiring";
    if (filter === "CERTIFIED") return status === "certified";
    return true;
  }, [filter]);

  if (loading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-6">
        <div className="relative">
          <Loader2 className="animate-spin text-[var(--accent-crimson)]" size={48} strokeWidth={1.5} />
          <div className="absolute inset-0 bg-[var(--accent-crimson)] opacity-20 blur-xl animate-pulse" />
        </div>
        <Text variant="small" weight={700} className="tracking-[0.3em] uppercase text-[var(--text-muted)]">{t("actions.scanning")}</Text>
      </div>
    );
  }

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* === Pinned Header === */}
          <div className="flex-none pt-2 flex items-end justify-between">
            <Heading level={1}>
              {t("title")}
            </Heading>

            <div className="flex items-center gap-10 mb-4 pr-6">
              <div className="flex gap-12 items-center">
                <StatTile label={t("stats.technicians")} value={kpis?.ates || 0} />
                <StatTile label={t("stats.compliance")} value={`${kpis?.compPct || 0}%`} color="text-[var(--color-ok)]" />
                <StatTile label={t("stats.overdue")} value={kpis?.overdue || 0} color="text-[var(--danger)]" />
              </div>
            </div>
          </div>

        {/* === Scrollable Content Area === */}
        <div className="flex-1 overflow-hidden flex flex-col gap-8">
          
          {/* Intelligence & Actions Toolbar */}
          <div className="flex-none flex items-center gap-4 py-3 bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] p-3 pr-5 shadow-2xl shadow-black/5 overflow-hidden">
            <div className="relative flex-1 group">
              <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-crimson)] transition-all duration-300" />
              <Input 
                value={search} 
                onChange={e => setSearch(e.target.value)} 
                placeholder={t("filters.searchTechnician")} 
                className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium"
              />
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
              {(["ALL", "OVERDUE", "EXPIRING", "CERTIFIED"] as const).map(f => (
                <button 
                  key={f} 
                  onClick={() => setFilter(f)}
                  className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${filter === f ? "bg-white text-[var(--text-main)] shadow-lg shadow-black/5 scale-105" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                >
                  {f === "ALL" ? t("filters.all") : f === "OVERDUE" ? t("stats.overdue") : f === "EXPIRING" ? t("status.expiring") : t("status.certified") + "s"}
                </button>
              ))}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <Button
              variant="secondary"
              leftIcon={<Maximize2 size={14} />}
              onClick={() => setFullscreen(true)}
            >
              {t("actions.fullscreen")}
            </Button>
          </div>

          {/* Cinematic Matrix Grid */}
          <div className={
            fullscreen
              ? "fixed inset-0 z-[200] overflow-hidden border-0 bg-white"
              : "flex-1 overflow-hidden relative rounded-[32px] border border-black/5 bg-white/50 backdrop-blur-sm shadow-xl shadow-black/[0.02]"
          }>
            {fullscreen && (
              <button
                onClick={() => setFullscreen(false)}
                title={t("actions.exitFullscreen")}
                className="absolute top-5 right-5 z-[120] flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/90 backdrop-blur-xl border border-black/10 shadow-lg text-[var(--text-main)] hover:bg-white transition-colors"
              >
                <Minimize2 size={16} />
                <span className="text-[10px] font-black uppercase tracking-[0.15em]">{t("actions.exitFullscreen")}</span>
              </button>
            )}
            <div className="h-full overflow-auto custom-scrollbar">
              <table className="min-w-full border-separate border-spacing-0 table-fixed">
                <thead className="sticky top-0 z-[40]">
                  <tr className="h-[60px]">
                    <th className="sticky left-0 top-0 z-[50] bg-white/95 backdrop-blur-xl px-4 py-2 text-left border-b border-r border-black/5 w-[220px] min-w-[220px] align-bottom">
                      <Text variant="small" weight={700} className="text-[9px] tracking-[0.2em] opacity-60 uppercase">{t("labels.technician")}</Text>
                    </th>
                    {(programs || []).map(mod => (
                      <th key={mod.id} className="bg-white/95 backdrop-blur-xl border-b border-black/5 relative align-bottom p-0 overflow-visible w-[56px] min-w-[56px]">
                        <div className="absolute bottom-0 left-1/2 w-[60px] text-left origin-bottom-left -rotate-45 mb-2 -ml-1">
                          <Text weight={700} className="text-[10px] tracking-[0.05em] font-mono uppercase opacity-80 whitespace-nowrap">{getShortcut(mod.name)}</Text>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {filteredRows.map((emp) => (
                    <tr key={emp.id} className="group hover:bg-[rgba(228,36,28,0.01)] transition-colors">
                      <td className="sticky left-0 z-[30] bg-white group-hover:bg-[#fff9f9] px-4 py-2 border-r border-black/5 transition-colors w-[220px] min-w-[220px]">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-black/5 text-[var(--accent-crimson)] flex items-center justify-center font-serif text-[10px] border border-black/5 shrink-0">
                            {emp.name.charAt(0)}
                          </div>
                          <div>
                            <Heading level={4} className="text-[10px] whitespace-normal break-words leading-snug mb-0">{emp.name}</Heading>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <Text variant="small" weight={700} className="text-[7px] opacity-40 tracking-widest uppercase leading-none">ID-{emp.id}</Text>
                              {(emp as any).ate_status === "inactive" && (
                                <span className="inline-flex items-center px-1.5 py-px rounded text-[6px] font-black uppercase tracking-widest bg-amber-50 text-amber-500 border border-amber-200 leading-none">
                                  {t("status.inactive")}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      {(programs || []).map(prog => {
                        const p = progressMap.get(emp.id!)?.get(prog.id!);
                        const status = getStatus(p);
                        const cfg = STATUS_CFG[status];
                        const visible = isCellVisible(status);

                        const expiryDate = p?.expiry_date ? new Date(p.expiry_date) : null;
                        const dateDayMonth = expiryDate
                          ? `${String(expiryDate.getDate()).padStart(2, "0")} ${expiryDate.toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { month: "short" })}`
                          : "—";
                        const dateYear = expiryDate ? `'${String(expiryDate.getFullYear()).slice(-2)}` : "";

                        return (
                          <td key={prog.id} className="p-[3px] text-center align-middle">
                            <button
                              onClick={() => visible && setSelected({ employeeName: emp.name, moduleName: prog.name, status, expiryDate: p?.expiry_date, hoursCount: p?.hours_count, requiredHours: prog.hours, progress: p, employeeId: emp.id!, programId: prog.id!, recurrenceMonths: prog.recurrence_months })}
                              className="relative w-full h-[42px] rounded-md hover:brightness-[0.97] active:brightness-95 flex items-center justify-center transition-[filter]"
                              title={`${emp.name} — ${prog.name}`}
                              style={
                                !visible
                                  ? { background: "transparent", border: "none", pointerEvents: "none" }
                                  : { background: cfg.cellBg }
                              }
                            >
                              {visible && (
                                <>
                                  <Text weight={800} className="text-[10px] leading-none tracking-tight tabular-nums" style={{ color: cfg.cellText }}>{dateDayMonth}</Text>
                                  {dateYear && (
                                    <span className="absolute bottom-[2px] right-[4px] text-[7px] font-bold tabular-nums leading-none" style={{ color: cfg.cellText, opacity: 0.6 }}>{dateYear}</span>
                                  )}
                                </>
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredRows.length === 0 && (
                <EmptyState
                  icon={Activity}
                  title={t("labels.noMatchesFound")}
                  action={{ label: t("actions.resetFilter"), onClick: () => setSearch("") }}
                />
              )}
            </div>

            {/* Legend Overlay */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-6 px-8 py-3 bg-white/80 backdrop-blur-2xl border border-black/10 rounded-full shadow-2xl z-[100] overflow-hidden">
              {(Object.entries(STATUS_CFG) as [Status, typeof STATUS_CFG[Status]][]).map(([s, cfg]) => (
                <div key={s} className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_currentcolor]" style={{ color: cfg.color, backgroundColor: cfg.color }} />
                  <Text variant="small" weight={700} className="opacity-60 uppercase tracking-widest">{cfg.label}</Text>
                </div>
              ))}
            </div>
          </div>
        </div>

        {selected && <DetailModal cell={selected} onClose={() => setSelected(null)} STATUS_CFG={STATUS_CFG} />}
      </Stack>
    </PageWrapper>
  );
}

// ── Internal Components ───────────────────────────────────────────────────────

function StatTile({ label, value, color = "text-[var(--text-main)]" }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="text-center px-6">
      <Text variant="small" weight={700} className="mb-3 tracking-[0.2em] uppercase text-[var(--text-muted)] opacity-50">{label}</Text>
      <div className={`font-serif text-5xl leading-none tracking-tighter ${color}`}>{value}</div>
    </div>
  );
}

type CellInfo = {
  employeeName: string;
  moduleName: string;
  status: Status;
  expiryDate?: string;
  hoursCount?: number;
  requiredHours?: number;
  // for editing
  progress: ProgramProgress | undefined;
  employeeId: number;
  programId: number;
  recurrenceMonths: number;
};

function DetailModal({ cell, onClose, STATUS_CFG }: { cell: CellInfo; onClose: () => void; STATUS_CFG: any }) {
  const { t, language } = useTranslation("ate");
  const queryClient = useQueryClient();
  const cfg = STATUS_CFG[cell.status];

  const [editingExpiry, setEditingExpiry] = useState(false);
  const [expiryInput,   setExpiryInput]   = useState(cell.expiryDate ? cell.expiryDate.slice(0, 10) : "");
  const [saving,        setSaving]        = useState(false);

  const expiry = cell.expiryDate
    ? new Date(cell.expiryDate).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "long", year: "numeric" })
    : null;
  const hours = cell.hoursCount !== undefined
    ? `${Math.round(cell.hoursCount / 60)}h / ${cell.requiredHours}h ${t("time.requis")}`
    : null;

  const handleSaveExpiry = async () => {
    if (!expiryInput) return;
    setSaving(true);
    try {
      const newExpiry = new Date(expiryInput).toISOString();
      if (cell.progress?.id) {
        await api.programProgress.update(cell.progress.id, {
          ...cell.progress,
          is_current: true,
          expiry_date: newExpiry,
        });
      } else {
        await api.programProgress.create({
          employee_id: cell.employeeId,
          program_id:  cell.programId,
          is_current:  true,
          expiry_date: newExpiry,
          hours_count: 0,
        });
      }
      await queryClient.invalidateQueries({ queryKey: ["program-progress"] });
      setEditingExpiry(false);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <Card
        theme="white"
        interactive={false}
        width={480}
        height="fit-content"
        config={{ radius: 24 }}
        className="relative shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-black/5 overflow-hidden animate-in zoom-in-95 duration-300"
      >
        <div className="p-10">
          <div className="flex justify-between items-start mb-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-inner" style={{ backgroundColor: cfg.color }}>
                <Activity size={24} />
              </div>
              <div>
                <Text variant="small" weight={700} className="text-black/30 tracking-[0.1em] mb-1 uppercase">{t("labels.moduleAnalysis")}</Text>
                <Heading level={3} className="text-black">{cell.employeeName}</Heading>
              </div>
            </div>
            <Button variant="ghost" onClick={onClose} className="text-black/20 hover:text-black/60 transition-colors"><X size={24} /></Button>
          </div>

          <div className="py-6 px-8 rounded-2xl bg-gray-50 border border-black/[0.03] mb-8">
            <Text weight={700} className="text-[10px] uppercase tracking-widest mb-1 text-black/40">{t("labels.technicalSubject")}</Text>
            <Heading level={4} className="text-black">{cell.moduleName}</Heading>
          </div>

          <Stack gap={10}>
            <div className="flex items-center justify-between p-5 rounded-xl border border-black/5">
              <Text variant="small" weight={700} className="text-black/40 uppercase tracking-widest">{t("labels.status")}</Text>
              <Badge variant={cell.status === "certified" ? "success" : cell.status === "overdue" ? "destructive" : "default"}>{cfg.label}</Badge>
            </div>

            {/* Expiry row — view or edit */}
            <div className="p-5 rounded-xl border border-black/5">
              {editingExpiry ? (
                <div className="flex flex-col gap-3">
                  <Text variant="small" weight={700} className="text-black/40 uppercase tracking-widest">{t("labels.expiration")}</Text>
                  <div className="flex items-center gap-3">
                    <DateInput
                      value={expiryInput}
                      onChange={setExpiryInput}
                      className="flex-1"
                      autoFocus
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleSaveExpiry}
                      disabled={!expiryInput || saving}
                      leftIcon={saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                    >
                      {saving ? t("actions.processing") : t("actions.save")}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditingExpiry(false)}><X size={14} /></Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <Text variant="small" weight={700} className="text-black/40 uppercase tracking-widest">{t("labels.expiration")}</Text>
                  <div className="flex items-center gap-3">
                    <Text weight={700} className="text-sm text-black">{expiry ?? "—"}</Text>
                    <button
                      onClick={() => setEditingExpiry(true)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase tracking-wider text-black/30 border border-black/8 hover:border-[var(--accent-crimson)]/30 hover:text-[var(--accent-crimson)] transition-all"
                    >
                      <Calendar size={10} /> {t("actions.modify")}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {hours && (
              <div className="flex items-center justify-between p-5 rounded-xl border border-black/5">
                <Text variant="small" weight={700} className="text-black/40 uppercase tracking-widest">{t("labels.progress")}</Text>
                <Text weight={700} className="text-sm text-black">{hours}</Text>
              </div>
            )}
          </Stack>
        </div>
      </Card>
    </div>
  );
}

function ModalStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="p-5 rounded-[20px] bg-black/[0.02] border border-black/5">
      <Text variant="small" weight={700} className="text-[var(--text-muted)] opacity-50 uppercase tracking-[0.15em] mb-2">{label}</Text>
      <Text weight={700} className="text-sm font-mono" style={{ color: color || "var(--text-main)" }}>{value}</Text>
    </div>
  );
}
