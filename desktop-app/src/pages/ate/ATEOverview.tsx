import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
  Calendar
} from "lucide-react";
import * as XLSX from "xlsx";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/card";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import type { ProgramProgress } from "@hify/shared";
import { useTranslation } from "l_i18n";

// ── Status Logic ──────────────────────────────────────────────────────────────
type Status = "certified" | "expiring" | "overdue" | "norecord";

const MOCK_EMPLOYEES = [
  { id: 1, name: "Amine Benali", ate_status: "active", is_active: true },
  { id: 2, name: "Sarah Mansouri", ate_status: "active", is_active: true },
  { id: 3, name: "Ryad Mahrez", ate_status: "active", is_active: true },
  { id: 4, name: "Lina Kaci", ate_status: "active", is_active: true },
  { id: 5, name: "Kamel Ouali", ate_status: "active", is_active: true },
  { id: 6, name: "Yasmine Belkadi", ate_status: "active", is_active: true },
  { id: 7, name: "Omar Hamidi", ate_status: "active", is_active: true },
  { id: 8, name: "Zohra Drif", ate_status: "active", is_active: true },
  { id: 9, name: "Idriss Saadi", ate_status: "active", is_active: true },
  { id: 10, name: "Nadia Terki", ate_status: "active", is_active: true },
];

const MOCK_PROGRAMS = [
  { id: 101, name: "B737 Engine", hours: 40 },
  { id: 102, name: "Avionics S1", hours: 24 },
  { id: 103, name: "Hydraulics", hours: 16 },
  { id: 104, name: "Safety/HSE", hours: 8 },
  { id: 105, name: "Composite", hours: 32 },
  { id: 106, name: "Landing Gear", hours: 20 },
  { id: 107, name: "Fuel Systems", hours: 12 },
  { id: 108, name: "Pneumatics", hours: 14 },
  { id: 109, name: "Oxygen Sys", hours: 6 },
  { id: 110, name: "APU Tech", hours: 22 },
  { id: 111, name: "Cabin Int", hours: 10 },
  { id: 112, name: "IFE Sys", hours: 18 },
  { id: 113, name: "Navigation", hours: 30 },
  { id: 114, name: "Radar Tech", hours: 24 },
  { id: 115, name: "Sheet Metal", hours: 40 },
  { id: 116, name: "Painting", hours: 16 },
  { id: 117, name: "NDT Level 1", hours: 80 },
  { id: 118, name: "Logistics", hours: 8 },
  { id: 119, name: "Human Fact", hours: 4 },
  { id: 120, name: "EWIS G1/G2", hours: 12 },
  { id: 121, name: "FTS Level 2", hours: 6 },
  { id: 122, name: "CDCCL", hours: 4 },
  { id: 123, name: "Part 145", hours: 8 },
  { id: 124, name: "SMS Basic", hours: 10 },
  { id: 125, name: "First Aid", hours: 16 },
];

const MOCK_PROGRESS: any[] = [
  { employee_id: 1, program_id: 101, is_current: true, expiry_date: "2027-12-01" },
  { employee_id: 1, program_id: 102, is_current: true, expiry_date: "2026-08-15" },
  { employee_id: 1, program_id: 110, is_current: true, expiry_date: "2024-05-20" }, // Expiring
  { employee_id: 2, program_id: 101, is_current: true, expiry_date: "2024-06-10" }, // Expiring
  { employee_id: 2, program_id: 103, is_current: false, hours_count: 500 }, // Overdue
  { employee_id: 2, program_id: 120, is_current: true, expiry_date: "2025-01-20" },
  { employee_id: 3, program_id: 104, is_current: true, expiry_date: "2025-01-20" },
  { employee_id: 3, program_id: 115, is_current: true, expiry_date: "2023-11-15" }, // Overdue
  { employee_id: 4, program_id: 101, is_current: true, expiry_date: "2023-11-01" }, // Overdue
  { employee_id: 4, program_id: 125, is_current: true, expiry_date: "2028-02-14" },
  { employee_id: 5, program_id: 105, is_current: true, expiry_date: "2026-03-12" },
  { employee_id: 6, program_id: 117, is_current: true, expiry_date: "2027-10-10" },
  { employee_id: 7, program_id: 101, is_current: true, expiry_date: "2024-04-30" }, // Expiring
  { employee_id: 8, program_id: 122, is_current: true, expiry_date: "2024-07-15" }, // Expiring
];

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

const getShortcut = (name: string) => {
  const words = name.split(/[ /]/);
  if (words.length > 1) return (words[0].charAt(0) + words[1].charAt(0) + (words[2]?.charAt(0) || "")).toUpperCase();
  return name.substring(0, 3).toUpperCase();
};

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ATE() {
  const { t, language } = useTranslation("ate");
  const queryClient = useQueryClient();
  const [search, setSearch]       = useState("");
  const [filter, setFilter]       = useState<"ALL" | "OVERDUE" | "EXPIRING" | "CERTIFIED">("ALL");
  const [selected, setSelected]   = useState<CellInfo | null>(null);
  const [syncing, setSyncing]     = useState(false);

  const STATUS_CFG: Record<Status, { color: string; theme: any; label: string }> = useMemo(() => ({
    certified: { color: "var(--color-ok)",   theme: { L: 0.98, C: 0.02, H: 160 }, label: t("status.certified") },
    expiring:  { color: "var(--color-warn)", theme: { L: 0.98, C: 0.02, H: 45  }, label: t("status.expiring") },
    overdue:   { color: "var(--danger)",     theme: { L: 0.98, C: 0.02, H: 15  }, label: t("status.overdue") },
    norecord:  { color: "var(--text-muted)", theme: { L: 0.98, C: 0.01, H: 0   }, label: t("status.norecord") },
  }), [t]);

  // Data Loading (with robust mock fallbacks for demonstration)
  const { data: _employees } = useQuery({ queryKey: ["employees"], queryFn: api.employees.list });
  const { data: _programs }  = useQuery({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list });
  const { data: _progress }  = useQuery({ 
    queryKey: ["program-progress"], 
    queryFn: api.programProgress.list,
    refetchInterval: 60000 // Automatic 60s background refresh
  });

  // Background Sync on Mount
  useEffect(() => {
    const sync = async () => {
      try {
        setSyncing(true);
        // Assuming api.programProgress.reconcile or similar exists for background logic
        // For now we invalidate to trigger the React Query fetch
        await queryClient.invalidateQueries({ queryKey: ["program-progress"] });
      } finally {
        setSyncing(false);
      }
    };
    sync();
  }, [queryClient]);

  const allEmployees = (!_employees || _employees.length === 0) ? MOCK_EMPLOYEES : _employees;
  const programs     = (!_programs || _programs.length === 0)   ? MOCK_PROGRAMS  : _programs;
  const allProgress  = (!_progress || _progress.length === 0)   ? MOCK_PROGRESS  : _progress;

  const loading = false;

  const ateEmployees = useMemo(
    () => (allEmployees as any[]).filter(e => e.ate_status !== "none" && e.is_active),
    [allEmployees]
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

  const filteredRows = useMemo(() => ateEmployees.filter(emp => {
    if (!emp.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "ALL") return true;
    const statuses = (programs || []).map(prog => getStatus(progressMap.get(emp.id!)?.get(prog.id!)));
    if (filter === "OVERDUE")   return statuses.includes("overdue");
    if (filter === "EXPIRING")  return statuses.includes("expiring");
    if (filter === "CERTIFIED") return statuses.every(s => s === "certified");
    return true;
  }), [ateEmployees, programs, progressMap, search, filter]);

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
              {t("title").split(" ")[0]} <span className="text-[var(--accent-crimson)]">{t("matrixSubtitle")}</span>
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
          <div className="flex-none flex items-center gap-4 py-3 bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] p-3 pr-5 shadow-2xl shadow-black/5">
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
              variant="ghost"
              onClick={() => {/* Export Logic */}}
              className="group flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all hover:bg-black/[0.02]"
            >
              <div className="w-8 h-8 rounded-lg bg-black/5 flex items-center justify-center text-black/40 group-hover:text-[var(--accent-crimson)] group-hover:bg-[var(--accent-crimson)]/5 transition-all">
                <Download size={14} />
              </div>
              <Text weight={700} className="text-[9px] font-mono uppercase tracking-[0.2em] text-black/40 group-hover:text-black transition-colors">
                {t("actions.exportMatrix")}
              </Text>
            </Button>
          </div>

          {/* Cinematic Matrix Grid */}
          <div className="flex-1 overflow-hidden relative rounded-[32px] border border-black/5 bg-white/50 backdrop-blur-sm shadow-xl shadow-black/[0.02]">
            <div className="h-full overflow-y-auto overflow-x-hidden custom-scrollbar">
              <table className="w-full border-separate border-spacing-0 table-fixed">
                <thead className="sticky top-0 z-[40]">
                  <tr className="h-[60px]">
                    <th className="sticky left-0 top-0 z-[50] bg-white/95 backdrop-blur-xl px-4 py-2 text-left border-b border-r border-black/5 w-[140px] align-bottom">
                      <Text variant="small" weight={700} className="text-[9px] tracking-[0.2em] opacity-60 uppercase">{t("labels.technician")}</Text>
                    </th>
                    {(programs || []).map(mod => (
                      <th key={mod.id} className="bg-white/95 backdrop-blur-xl border-b border-black/5 relative align-bottom p-0 overflow-visible">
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
                      <td className="sticky left-0 z-[30] bg-white group-hover:bg-[#fff9f9] px-4 py-2 border-r border-black/5 transition-colors">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-black/5 text-[var(--accent-crimson)] flex items-center justify-center font-serif text-[10px] border border-black/5 shrink-0">
                            {emp.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <Heading level={4} className="text-[10px] truncate mb-0">{emp.name}</Heading>
                            <Text variant="small" weight={700} className="text-[7px] opacity-40 tracking-widest uppercase leading-none">ID-{emp.id}</Text>
                          </div>
                        </div>
                      </td>
                      {(programs || []).map(prog => {
                        const p = progressMap.get(emp.id!)?.get(prog.id!);
                        const status = getStatus(p);
                        const cfg = STATUS_CFG[status];
                        
                        const dateLabel = p?.expiry_date 
                          ? new Date(p.expiry_date).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { month: "2-digit", year: "2-digit" })
                          : "—";

                        return (
                          <td key={prog.id} className="p-0 text-center border-r border-black/[0.02]">
                            <button
                              onClick={() => setSelected({ employeeName: emp.name, moduleName: prog.name, status, expiryDate: p?.expiry_date, hoursCount: p?.hours_count, requiredHours: prog.hours })}
                              className="relative w-[90%] h-[24px] group/cell transition-all duration-300 hover:scale-[1.15] active:scale-95 flex items-center justify-center mx-auto rounded-md overflow-hidden border border-black/[0.03]"
                              title={`${emp.name} — ${prog.name}`}
                            >
                              <div className="absolute inset-0 opacity-[0.25] transition-opacity group-hover/cell:opacity-[0.4]" style={{ backgroundColor: cfg.color }} />
                              
                              <Text weight={700} className="relative z-10 text-[8px] font-mono leading-none tracking-tighter" style={{ color: status === "norecord" ? "rgba(0,0,0,0.4)" : "#fff", textShadow: "0 1px 2px rgba(0,0,0,0.2)" }}>
                                {dateLabel}
                              </Text>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredRows.length === 0 && (
                <div className="py-40 text-center animate-in fade-in zoom-in-95 duration-700">
                  <Stack gap={32}>
                    <div className="relative inline-block mx-auto mb-4">
                      <Activity size={84} className="text-[var(--accent-crimson)] opacity-5" />
                      <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(228,36,28,0.2)_0%,transparent_80%)] blur-3xl animate-pulse" />
                    </div>
                    <Heading level={2} italic className="opacity-80">{t("labels.noMatchesFound")}</Heading>
                    <button 
                      onClick={() => setSearch("")}
                      className="mx-auto h-14 px-10 rounded-[20px] bg-black/5 hover:bg-black/10 text-[10px] font-black uppercase tracking-[0.2em] transition-all"
                    >
                      {t("actions.resetFilter")}
                    </button>
                  </Stack>
                </div>
              )}
            </div>

            {/* Legend Overlay */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-6 px-8 py-3 bg-white/80 backdrop-blur-2xl border border-black/10 rounded-full shadow-2xl z-[100]">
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
};

function DetailModal({ cell, onClose, STATUS_CFG }: { cell: CellInfo; onClose: () => void; STATUS_CFG: any }) {
  const { t, language } = useTranslation("ate");
  const cfg = STATUS_CFG[cell.status];
  const expiry = cell.expiryDate
    ? new Date(cell.expiryDate).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "long", year: "numeric" })
    : null;
  const hours = cell.hoursCount !== undefined
    ? `${Math.round(cell.hoursCount / 60)}h / ${cell.requiredHours}h ${t("time.requis")}`
    : null;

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
            
            {expiry && (
              <div className="flex items-center justify-between p-5 rounded-xl border border-black/5">
                <Text variant="small" weight={700} className="text-black/40 uppercase tracking-widest">{t("labels.expiration")}</Text>
                <Text weight={700} className="text-sm text-black">{expiry}</Text>
              </div>
            )}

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
