import React, { useMemo, useState, useEffect } from "react";
import { normalize } from "../../utils/normalize";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  CalendarDays,
  Clock,
  User,
  RefreshCw,
  X,
  ChevronRight,
  Activity,
  Download,
  Trash2,
  ChevronDown,
} from "lucide-react";
import * as XLSX from "xlsx";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { FormGroup } from "../../components/layout/FormGroup";
import { Heading, Text } from "../../components/ui/Typography";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { DateInput } from "../../components/ui/DateInput";
import { SearchableSelect } from "../../components/ui/SearchableSelect";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Select } from "../../components/ui/Select";
import { Card } from "../../components/ui/card";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import type { Session, RecurringProgram, Teacher, Employee } from "@hify/shared";

// ─── Statics & Logic ─────────────────────────────────────────────────────────

import { useTranslation } from "l_i18n";
import { useToast } from "../../components/ui/toast-tsx";

// ─── Statics & Logic ─────────────────────────────────────────────────────────

const fmtDuration = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h${m > 0 ? String(m).padStart(2, "0") : ""}` : `${m}min`;
};

const MAX_SESSION_MINUTES = 360;
const MAX_TEACHER_MONTHLY_MINUTES = 40 * 60;

const monthKey = (date: string) => date.slice(0, 7);

const getCurrentMonthBounds = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const monthMin = `${y}-${String(m + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(y, m + 1, 0).getDate();
  const monthMax = `${y}-${String(m + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { monthMin, monthMax };
};

const getNextMonthBounds = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = (now.getMonth() + 1) % 12;
  const nextY = now.getMonth() === 11 ? y + 1 : y;
  const monthMin = `${nextY}-${String(m + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(nextY, m + 1, 0).getDate();
  const monthMax = `${nextY}-${String(m + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { monthMin, monthMax };
};

const isInCurrentMonth = (date: string) => {
  const { monthMin, monthMax } = getCurrentMonthBounds();
  return date >= monthMin && date <= monthMax;
};

const isInNextMonth = (date: string) => {
  const { monthMin, monthMax } = getNextMonthBounds();
  return date >= monthMin && date <= monthMax;
};

const teacherMonthlyMinutes = (teacherId: number, month: string, sessions: Session[]) =>
  sessions
    .filter((s) => s.teacher_id === teacherId && s.date.startsWith(month))
    .reduce((sum, s) => sum + s.duration_minutes, 0);

const getProgramTheme = (name: string) => {
  const hues = [345, 200, 160, 45, 280, 25, 120, 220];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const hue = hues[Math.abs(hash) % hues.length];
  return { color: `oklch(65% 0.25 ${hue})`, theme: { L: 0.98, C: 0.01, H: hue } };
};

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ATESessions() {
  const { t, language } = useTranslation("ate");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [search, setSearch]           = useState("");
  const [programFilter, setProgramFilter] = useState<number | string>("ALL");
  const [teacherFilter, setTeacherFilter] = useState<number | string>("ALL");
  const [statusFilter, setStatusFilter]   = useState<string>("ALL");
  const [showCreate, setShowCreate]   = useState(false);

  const STATUS_CFG: Record<string, { label: string; color: string }> = useMemo(() => ({
    scheduled:  { label: t("status.scheduled"),  color: "var(--color-warn)" },
    completed:  { label: t("status.completed"),   color: "var(--success)" },
    cancelled:  { label: t("status.cancelled"),    color: "var(--danger)" },
  }), [t]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("create") === "true") {
      setShowCreate(true);
      navigate(window.location.pathname, { replace: true });
    }
  }, [navigate]);

  const { data: sessions = [], isLoading: l1 } = useQuery({ queryKey: ["sessions"], queryFn: api.sessions.list });
  const { data: programs = [], isLoading: l2 } = useQuery({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list });
  const { data: teachers = [], isLoading: l3 } = useQuery({ queryKey: ["teachers"], queryFn: api.teachers.list });

  const programMap = useMemo(() => new Map(programs.map((p) => [p.id, p])), [programs]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      const prog = programMap.get(s.program_id);
      const teacher = s.teacher_id ? teacherMap.get(s.teacher_id) : null;
      const q = normalize(search);
      const matchesSearch = !q || (prog ? normalize(prog.name).includes(q) : false) || (teacher ? normalize(teacher.name).includes(q) : false);
      const matchesStatus  = statusFilter  === "ALL" || s.status === statusFilter;
      const matchesProg    = programFilter === "ALL" || s.program_id === Number(programFilter);
      const matchesTeacher = teacherFilter === "ALL" || s.teacher_id === Number(teacherFilter);
      return matchesSearch && matchesStatus && matchesProg && matchesTeacher;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [sessions, search, statusFilter, programFilter, teacherFilter, programMap, teacherMap]);

  if (l1 || l2 || l3) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-6">
        <Activity className="animate-spin text-[var(--accent-crimson)]" size={48} strokeWidth={1.5} />
        <Text weight={700} className="text-[10px] uppercase tracking-[0.3em] opacity-60">{t("actions.loadingLedger")}</Text>
      </div>
    );
  }

  const stats = {
    total: sessions.length,
    realized: sessions.filter(s => s.status === "completed").length,
    pending: sessions.filter(s => s.status === "scheduled").length
  };

  function exportLedger() {
    const headers = [
      t("export.ledgerHeaders.order"),
      t("export.ledgerHeaders.program"),
      t("export.ledgerHeaders.instructor"),
      t("export.ledgerHeaders.date"),
      t("export.ledgerHeaders.duration"),
      t("export.ledgerHeaders.status"),
    ];
    const rows = filtered.map(s => {
      const prog = programMap.get(s.program_id);
      const teacher = s.teacher_id ? teacherMap.get(s.teacher_id) : null;
      return [
        s.session_order,
        prog?.name ?? "—",
        teacher?.name ?? "—",
        s.date ? new Date(s.date).toLocaleDateString("fr-DZ") : "—",
        s.duration_minutes,
        s.status,
      ];
    });
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws["!cols"] = [{ wch: 6 }, { wch: 36 }, { wch: 28 }, { wch: 14 }, { wch: 14 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, t("export.ledgerSheet"));
    XLSX.writeFile(wb, `grand_livre_ate_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success(t("actions.exportLedger"), { description: t("messages.exportLedgerDesc") });
  }

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* === Pinned Header === */}
        <header className="flex-none pt-2 flex items-end justify-between">
          <div className="flex-1">
            <Heading level={1}>
              {t("ledgerTitle")}
            </Heading>
          </div>
          
          <div className="flex gap-12 flex-shrink-0 mb-4 pr-6">
            <HeaderStat label={t("stats.total")} value={stats.total} />
            <HeaderStat label={t("stats.realized")} value={stats.realized} accent="var(--color-ok)" />
            <HeaderStat label={t("stats.pending")} value={stats.pending} accent="var(--color-warn)" />
          </div>
        </header>

        {/* === Ledger Content === */}
        <div className="flex-1 overflow-hidden flex flex-col gap-8">
          
          {/* High-Energy Toolbar */}
          <div className="flex items-center gap-4 sticky top-0 z-50 p-3 pr-5 relative isolate">
            <div className="absolute inset-0 -z-[1] bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] shadow-2xl shadow-black/5 overflow-hidden pointer-events-none" />
            <div className="relative flex-1 group">
              <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-crimson)] transition-all duration-300" />
              <Input 
                value={search} 
                onChange={e => setSearch(e.target.value)} 
                placeholder={t("filters.searchLedger")} 
                className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium placeholder:text-[var(--text-muted)] placeholder:opacity-50"
              />
              {search && <button onClick={() => setSearch("")} className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><X size={18} /></button>}
            </div>

            <ProgramFilterDropdown programs={programs} value={programFilter} onChange={setProgramFilter} />
            <div className="w-px h-8 bg-black/5 mx-1" />

            <TeacherFilterDropdown teachers={teachers} value={teacherFilter} onChange={setTeacherFilter} />
            <div className="w-px h-8 bg-black/5 mx-1" />

            <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
              {(["ALL", "scheduled", "completed", "cancelled"] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${statusFilter === s ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-[1.01]" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                >
                  {s === "ALL" ? t("filters.all") : STATUS_CFG[s].label}
                </button>
              ))}
            </div>

            {/*<div className="w-px h-8 bg-black/5 mx-1" />

            <Button
              variant="secondary"
              leftIcon={<Download size={14} />}
              onClick={exportLedger}
            >
              {t("actions.exportLedger")}
            </Button>*/}

            <div className="w-px h-8 bg-black/5 mx-1" />

            <PlusRotateButton primary="var(--accent-crimson)" style={{ width: 52, height: 52, borderRadius: 20 }} onClick={() => setShowCreate(true)} />
          </div>

          {/* Activity Ledger Grid */}
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-20">
            {filtered.length === 0 ? (
              <EmptyState icon={CalendarDays} title={t("labels.noHistoricalEntries")} />
            ) : (
              <div className="flex flex-col gap-4">
                {filtered.map((s, idx) => {
                  const prog = programMap.get(s.program_id);
                  const teacher = s.teacher_id ? teacherMap.get(s.teacher_id) : null;
                  const { theme } = getProgramTheme(prog?.name || "");
                  return (
                    <SessionRow 
                      key={s.id} 
                      session={s} 
                      program={prog} 
                      teacher={teacher} 
                      onClick={() => navigate(`/ate/sessions/${s.id}`)} 
                      STATUS_CFG={STATUS_CFG}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Stack>

      {/* Creation Modal */}
      {showCreate && (
        <CreateModal
          programs={programs}
          teachers={teachers}
          onClose={() => setShowCreate(false)}
          onSaved={() => { queryClient.invalidateQueries({ queryKey: ["sessions"] }); setShowCreate(false); }}
          STATUS_CFG={STATUS_CFG}
        />
      )}
    </PageWrapper>
  );
}

// ─── Filter Dropdowns ─────────────────────────────────────────────────────────

function ProgramFilterDropdown({ programs, value, onChange }: { programs: RecurringProgram[]; value: number | string; onChange: (v: number | string) => void }) {
  const { t } = useTranslation("ate");
  const [open, setOpen] = useState(false);
  const selected = programs.find(p => p.id === value);

  return (
    <div className="relative">
      <button 
        onClick={() => setOpen(!open)}
        className={`h-11 px-5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all flex items-center gap-3 border ${value !== "ALL" ? "bg-[rgba(227,18,30,0.06)] text-[var(--accent-crimson)] border-[var(--accent-crimson)]/30" : "bg-black/5 text-[var(--text-muted)] border-transparent"}`}
      >
        <Activity size={14} /> {value === "ALL" ? t("filters.allModules") : selected?.name}
        <ChevronDown size={12} className={`transition-transform duration-500 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[100]" onClick={() => setOpen(false)} />
          <div className="absolute top-[calc(100%+8px)] right-0 z-[110] bg-white border border-[rgba(0,0,0,0.08)] rounded-[24px] p-3 min-w-[280px] max-h-[320px] overflow-y-auto shadow-2xl animate-in fade-in slide-in-from-top-2">
            <button onClick={() => { onChange("ALL"); setOpen(false); }} className={`w-full p-3 mb-1 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] text-left transition-all ${value === "ALL" ? "bg-[rgba(227,18,30,0.06)] text-[var(--accent-crimson)]" : "hover:bg-black/5 text-[var(--text-muted)]"}`}>{t("filters.all")}</button>
            {programs.map(p => (
              <button key={p.id} onClick={() => { onChange(p.id!); setOpen(false); }} className={`w-full p-3 rounded-xl text-[10px] font-bold uppercase tracking-[0.05em] text-left transition-all ${value === p.id ? "bg-[rgba(227,18,30,0.06)] text-[var(--accent-crimson)]" : "hover:bg-black/5 text-[var(--text-muted)]"}`}>{p.name}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function TeacherFilterDropdown({ teachers, value, onChange }: { teachers: Teacher[]; value: number | string; onChange: (v: number | string) => void }) {
  const { t } = useTranslation("ate");
  const [open, setOpen] = useState(false);
  const selected = teachers.find(t => t.id === value);

  return (
    <div className="relative">
      <button 
        onClick={() => setOpen(!open)}
        className={`h-11 px-5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all flex items-center gap-3 border ${value !== "ALL" ? "bg-[rgba(227,18,30,0.06)] text-[var(--accent-crimson)] border-[var(--accent-crimson)]/30" : "bg-black/5 text-[var(--text-muted)] border-transparent"}`}
      >
        <User size={14} /> {value === "ALL" ? t("filters.allInstructors") : selected?.name}
        <ChevronDown size={12} className={`transition-transform duration-500 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[100]" onClick={() => setOpen(false)} />
          <div className="absolute top-[calc(100%+8px)] right-0 z-[110] bg-white border border-[rgba(0,0,0,0.08)] rounded-[24px] p-3 min-w-[240px] max-h-[320px] overflow-y-auto shadow-2xl animate-in fade-in slide-in-from-top-2">
            <button onClick={() => { onChange("ALL"); setOpen(false); }} className={`w-full p-3 mb-1 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] text-left transition-all ${value === "ALL" ? "bg-[rgba(227,18,30,0.06)] text-[var(--accent-crimson)]" : "hover:bg-black/5 text-[var(--text-muted)]"}`}>{t("filters.all")}</button>
            {teachers.map(tch => (
              <button key={tch.id} onClick={() => { onChange(tch.id!); setOpen(false); }} className={`w-full p-3 rounded-xl text-[10px] font-bold uppercase tracking-[0.05em] text-left transition-all ${value === tch.id ? "bg-[rgba(227,18,30,0.06)] text-[var(--accent-crimson)]" : "hover:bg-black/5 text-[var(--text-muted)]"}`}>{tch.name}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Micro-components ────────────────────────────────────────────────────────

const HeaderStat: React.FC<{ label: string; value: string | number; accent?: string }> = ({ label, value, accent }) => (
  <div className="text-center px-6">
    <Text variant="small" weight={700} className="mb-3 tracking-[0.2em] uppercase text-[var(--text-muted)] opacity-50">{label}</Text>
    <div className="font-serif text-5xl text-[var(--text-main)] leading-none tracking-tighter" style={{ color: accent }}>{value}</div>
  </div>
);

function SessionRow({ session: s, program: p, teacher: tch, onClick, STATUS_CFG }: { session: Session; program?: RecurringProgram; teacher?: Teacher | null; onClick: () => void; STATUS_CFG: any }) {
  const { t, language } = useTranslation("ate");
  const cfg = STATUS_CFG[s.status] || STATUS_CFG.scheduled;
  return (
    <div
      onClick={onClick}
      className="h-[100px] bg-white/70 rounded-2xl border border-black/5 cursor-pointer hover:border-black/10 hover:shadow-md transition-all duration-200 flex items-center"
    >
      <div className="flex items-center gap-8 px-10 w-full">
        <div className="flex flex-col items-center justify-center min-w-[70px] border-r border-black/[0.04] pr-8">
          <Text weight={700} className="text-lg font-mono leading-none">{new Date(s.date).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "short" })}</Text>
          <Text weight={700} className="text-[10px] opacity-55 uppercase mt-1">{new Date(s.date).getFullYear()}</Text>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <Text weight={700} className="text-[10px] opacity-55 tracking-widest uppercase font-mono">#{s.session_order}</Text>
            <Badge variant="outline" className="text-[7px] font-black uppercase px-2">{p?.target_group}</Badge>
          </div>
          <Heading level={3} className="truncate text-xl">{p?.name || t("labels.unknownModule")}</Heading>
        </div>

        <div className="flex gap-16 items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center font-bold text-[10px] text-black/40">
              {tch?.name.charAt(0)}
            </div>
            <div>
              <Text weight={700} className="text-sm">{tch?.name || "—"}</Text>
              <Text weight={700} className="text-[10px] opacity-55 uppercase tracking-widest">{t("labels.instructor")}</Text>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Clock size={16} className="opacity-40" />
            <div>
              <Text weight={700} className="text-sm font-mono">{fmtDuration(s.duration_minutes)}</Text>
              <Text weight={700} className="text-[10px] opacity-55 uppercase tracking-widest">{t("labels.duration")}</Text>
            </div>
          </div>

          <Badge variant={s.status === "completed" ? "success" : s.status === "cancelled" ? "destructive" : "outline"} className="text-[9px] font-black uppercase px-3 py-1">
            {cfg.label}
          </Badge>
        </div>

        <ChevronRight size={18} className="opacity-40 ml-4" />
      </div>
    </div>
  );
}

type AttendeeEntry = { employee_id: number; present: boolean };

function CreateModal({ programs, teachers, onClose, onSaved, STATUS_CFG }: { programs: RecurringProgram[]; teachers: Teacher[]; onClose: () => void; onSaved: () => void; STATUS_CFG: any }) {
  const { t } = useTranslation("ate");
  const toast = useToast();
  const { data: allSessions = [] } = useQuery({ queryKey: ["sessions"], queryFn: api.sessions.list });
  const [programId, setProgramId] = useState<string | number>("");
  const [teacherId, setTeacherId] = useState<string | number>("");
  const [date,      setDate]      = useState(new Date().toISOString().slice(0, 10));
  const [duration,  setDuration]  = useState("60");
  const [status,    setStatus]    = useState<string>("scheduled");

  const { monthMin, monthMax } = getCurrentMonthBounds();
  const today  = new Date().toISOString().slice(0, 10);
  const isPast = date < today;
  // Future/today → only "scheduled" makes sense; past → completed or cancelled only
  const availableStatuses = isPast
    ? Object.keys(STATUS_CFG).filter(s => s !== "scheduled")
    : ["scheduled"];
  const [saving,    setSaving]    = useState(false);

  const [attendees, setAttendees] = useState<AttendeeEntry[]>([]);

  const { data: teacherPrograms = [] } = useQuery({ queryKey: ["teacher-programs"], queryFn: api.teacherPrograms.list });
  const { data: employees       = [] } = useQuery({ queryKey: ["employees"],         queryFn: api.employees.list });
  const { data: programProgress = [] } = useQuery({ queryKey: ["program-progress"],  queryFn: api.programProgress.list });

  const eligibleTeachers = useMemo(() => {
    if (!programId) return [];
    const linked = new Set(teacherPrograms.filter(tp => tp.program_id === Number(programId)).map(tp => tp.teacher_id));
    return teachers.filter(t => linked.has(t.id!) && t.is_active);
  }, [programId, teacherPrograms, teachers]);

  const attendeeIds   = useMemo(() => new Set(attendees.map(a => a.employee_id)), [attendees]);
  const teacherEmpIds = useMemo(() => new Set(teachers.map(t => t.employee_id)), [teachers]);

  // All eligible employees (active ATE, not a teacher) sorted by soonest expiry first.
  // Includes already-selected employees so they stay visible when toggled on.
  const allEligibleEmps = useMemo(() => {
    const expiryFor = new Map<number, string>();
    if (programId) {
      for (const p of programProgress) {
        if (p.program_id === Number(programId)) expiryFor.set(p.employee_id, p.expiry_date ?? "");
      }
    }
    return employees
      .filter(e => e.ate_status === "active" && e.is_active && !teacherEmpIds.has(e.id!))
      .sort((a, b) => {
        const ea = expiryFor.get(a.id!) ?? "";
        const eb = expiryFor.get(b.id!) ?? "";
        if (!ea && !eb) return 0;
        if (!ea) return 1;
        if (!eb) return -1;
        return ea.localeCompare(eb);
      });
  }, [employees, teacherEmpIds, programProgress, programId]);

  function handleProgramChange(v: string | number) { setProgramId(v); setTeacherId(""); setAttendees([]); }

  function toggleAttendee(empId: number) {
    setAttendees(prev =>
      prev.some(a => a.employee_id === empId)
        ? prev.filter(a => a.employee_id !== empId)
        : [...prev, { employee_id: empId, present: false }]
    );
  }

  const employeeMap = useMemo(() => new Map(employees.map(e => [e.id!, e])), [employees]);

  const [lowAttendanceConfirm, setLowAttendanceConfirm] = useState(false);
  const [monthlyConfirmStep, setMonthlyConfirmStep] = useState<0 | 1 | 2>(0);

  const monthlyMinutes = useMemo(() => {
    if (!teacherId || !date) return 0;
    return teacherMonthlyMinutes(Number(teacherId), monthKey(date), allSessions);
  }, [teacherId, date, allSessions]);

  const proceedToSave = () => {
    if (attendees.length < 6) {
      setLowAttendanceConfirm(true);
      return;
    }
    doSave();
  };

  const doSave = async () => {
    setSaving(true);
    try {
      const created = await api.sessions.create({
        program_id:       Number(programId),
        teacher_id:       teacherId ? Number(teacherId) : undefined,
        date,
        duration_minutes: Number(duration),
        status:           status as any,
        session_order:    1,
      });
      if (attendees.length > 0 && created.id) {
        await Promise.all(attendees.map(a =>
          api.sessionAttendances.create({ session_id: created.id!, employee_id: a.employee_id, present: a.present })
        ));
      }
      onSaved();
    } finally { setSaving(false); }
  };

  const handleSave = () => {
    if (!programId || !date || !teacherId) return;

    if (!isInCurrentMonth(date) && !isInNextMonth(date)) {
      toast.error(t("errors.sessionMonthOnly"), { description: t("errors.sessionMonthOnlyDesc") });
      return;
    }

    if (isInNextMonth(date)) {
      toast.warning(t("errors.nextMonthCounterNotReset"), { description: t("errors.nextMonthCounterNotResetDesc") });
    }

    const durationNum = Number(duration);

    if (durationNum > MAX_SESSION_MINUTES) {
      toast.error(t("errors.sessionTooLong"), { description: t("errors.sessionTooLongDesc") });
      return;
    }

    if (teacherId) {
      const sameDayOthers = allSessions.filter(s => s.teacher_id === Number(teacherId) && s.date === date);
      const alreadyMinutes = sameDayOthers.reduce((sum, s) => sum + s.duration_minutes, 0);
      if (alreadyMinutes + durationNum > MAX_SESSION_MINUTES) {
        const remaining = MAX_SESSION_MINUTES - alreadyMinutes;
        toast.error(t("errors.teacherDailyLimit"), { description: t("errors.teacherDailyLimitDesc", { remaining: Math.floor(remaining / 60) + "h" + (remaining % 60 > 0 ? String(remaining % 60).padStart(2, "0") : "") }) });
        return;
      }

      const monthTotal = teacherMonthlyMinutes(Number(teacherId), monthKey(date), allSessions);
      if (monthTotal + durationNum > MAX_TEACHER_MONTHLY_MINUTES) {
        setMonthlyConfirmStep(1);
        return;
      }
    }

    proceedToSave();
  };

  const monthlyAfterMinutes = monthlyMinutes + (Number(duration) || 0);

  const SectionDivider = ({ label }: { label: string }) => (
    <div className="flex items-center gap-4">
      <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] opacity-50 whitespace-nowrap">{label}</span>
      <div className="flex-1 h-px bg-black/[0.06]" />
    </div>
  );

  return (
    <div className="fixed inset-0 z-[4000] flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-xl" />
      <Card
        width={580}
        height="90vh"
        theme="white"
        interactive={false}
        config={{ radius: 36 }}
        className="relative shadow-[0_60px_120px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300"
      >
        {/* Fixed header */}
        <div className="flex items-center justify-between px-9 py-6 border-b border-[var(--border)] bg-black/[0.01] flex-shrink-0">
          <div className="flex items-center gap-5">
            <div className="w-11 h-11 rounded-[16px] bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-lg shadow-[var(--accent-crimson)]/20">
              <CalendarDays size={22} strokeWidth={1.5} />
            </div>
            <div>
              <Heading level={2} className="text-xl tracking-tight">{t("actions.logSession")}</Heading>
              <Text variant="small" weight={700} className="uppercase tracking-[0.15em] opacity-35 mt-0.5">
                {programId ? (programs.find(p => p.id === Number(programId))?.name ?? "") : t("messages.selectProgram")}
              </Text>
            </div>
          </div>
          <Button variant="ghost" onClick={onClose} className="w-10 h-10">
            <X size={18} className="opacity-55" />
          </Button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
          <div className="px-9 py-7">
            <Stack gap={22}>

              <SectionDivider label={t("labels.trainingModule")} />
              <SearchableSelect
                value={programId}
                onChange={handleProgramChange}
                placeholder={t("messages.selectProgram")}
                options={programs.map(p => ({ value: p.id!, label: p.name }))}
                className="h-14 font-bold"
              />

              <SectionDivider label={t("labels.instructor")} />
              <SearchableSelect
                value={teacherId}
                onChange={setTeacherId}
                placeholder={programId ? t("messages.selectInstructor") : t("messages.selectProgram")}
                options={eligibleTeachers.map(tc => ({ value: tc.id!, label: tc.name }))}
                disabled={!programId}
              />
              {teacherId && (
                <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-black/[0.03] border border-black/[0.05]">
                  <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{
                    background: monthlyAfterMinutes > MAX_TEACHER_MONTHLY_MINUTES ? "var(--accent-crimson)" : "var(--color-ok)"
                  }} />
                  <Text weight={700} className={`text-[10px] ${monthlyAfterMinutes > MAX_TEACHER_MONTHLY_MINUTES ? "text-[var(--accent-crimson)]" : "opacity-50"}`}>
                    {t("labels.teacherMonthlyHours", { current: fmtDuration(monthlyMinutes), max: "40h" })}
                  </Text>
                </div>
              )}

              <SectionDivider label={`${t("labels.date")} · ${t("labels.duration")}`} />
              <div className="grid grid-cols-2 gap-4">
                <FormGroup label={t("labels.date")}>
                  <DateInput
                    value={date}
                    onChange={d => {
                      setDate(d);
                      if (d < today && status === "scheduled") setStatus("completed");
                      if (d >= today && status !== "scheduled") setStatus("scheduled");
                    }}
                  />
                </FormGroup>
                <FormGroup label={`${t("labels.duration")} (min)`}>
                  <Input
                    type="number"
                    value={duration}
                    onChange={e => setDuration(e.target.value)}
                    className="h-13 font-bold text-center"
                  />
                </FormGroup>
              </div>

              <FormGroup label={t("labels.sessionStatus")}>
                <Select
                  value={status}
                  onChange={setStatus}
                  options={availableStatuses.map(s => ({ value: s, label: STATUS_CFG[s].label }))}
                />
              </FormGroup>

              {/* Attendees — multi-select toggle */}
              <div className="flex items-center justify-between">
                <SectionDivider label={t("labels.attendance")} />
                {attendees.length > 0 && (
                  <span className="text-[9px] font-black font-mono ml-4 shrink-0 px-2 py-1 rounded-lg bg-[var(--accent-crimson)]/10 text-[var(--accent-crimson)]">
                    {attendees.length} ✓
                  </span>
                )}
              </div>

              {allEligibleEmps.length === 0 ? (
                <p className="text-[11px] italic opacity-30 text-center py-3">{t("messages.selectProgram")}</p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {allEligibleEmps.map(emp => {
                    const isSelected = attendeeIds.has(emp.id!);
                    const prog = programId
                      ? programProgress.find(p => p.program_id === Number(programId) && p.employee_id === emp.id!)
                      : undefined;
                    const expiry = prog?.expiry_date
                      ? new Date(prog.expiry_date).toLocaleDateString("fr-DZ", { day: "2-digit", month: "short", year: "2-digit" })
                      : null;
                    return (
                      <button
                        key={emp.id}
                        onClick={() => toggleAttendee(emp.id!)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl border-2 text-left transition-all duration-150
                          ${isSelected
                            ? "bg-white shadow-md border-[var(--accent-crimson)]"
                            : "border-black/[0.07] hover:border-black/[0.15] hover:bg-black/[0.02]"
                          }`}
                      >
                        <div className={`w-4 h-4 rounded-md flex-shrink-0 flex items-center justify-center border-2 transition-all
                          ${isSelected ? "bg-[var(--accent-crimson)] border-[var(--accent-crimson)]" : "border-black/20"}`}>
                          {isSelected && <X size={9} color="#fff" strokeWidth={3} />}
                        </div>
                        <span className={`flex-1 text-[13px] truncate ${isSelected ? "font-bold text-[var(--accent-crimson)]" : "font-medium"}`}>
                          {emp.name}
                        </span>
                        {expiry && (
                          <span className="text-[9px] font-mono opacity-35 shrink-0">{expiry}</span>
                        )}
                      </button>
                    );
                  })}
                  {attendees.length > 0 && attendees.length < 6 && (
                    <div className="flex items-center gap-2 mt-1 px-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-warn)]" />
                      <span className="text-[9px] font-bold text-[var(--color-warn)]">
                        {t("errors.lowAttendanceTitle")}
                      </span>
                    </div>
                  )}
                </div>
              )}

            </Stack>
          </div>
        </div>

        {/* Fixed footer */}
        <div className="flex-shrink-0 px-9 py-5 border-t border-[var(--border)] bg-black/[0.01]">
          <Button
            onClick={handleSave}
            disabled={saving || !programId || !date || !teacherId}
            variant="primary"
            isLoading={saving}
            className="w-full h-13 shadow-xl shadow-[var(--accent-crimson)]/20 font-black tracking-widest"
          >
            {t("actions.registerSession")}
          </Button>
        </div>
      </Card>

      {monthlyConfirmStep === 1 && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMonthlyConfirmStep(0)} />
          <div className="relative z-10 bg-white rounded-[28px] p-8 w-full max-w-[400px] shadow-2xl animate-in zoom-in-95 duration-200">
            <Text weight={700} className="text-[10px] uppercase tracking-[0.2em] opacity-50 mb-3">{t("errors.teacherMonthlyLimitTitle")}</Text>
            <p className="text-[15px] font-medium leading-relaxed text-[var(--text-main)] mb-8">
              {t("errors.teacherMonthlyLimitDesc", { total: fmtDuration(monthlyMinutes), after: fmtDuration(monthlyAfterMinutes) })}
            </p>
            <div className="flex gap-3">
              <Button variant="ghost" className="flex-1 h-12" onClick={() => setMonthlyConfirmStep(0)}>
                {t("actions.cancel")}
              </Button>
              <Button variant="primary" className="flex-[2] h-12" onClick={() => setMonthlyConfirmStep(2)}>
                {t("errors.teacherMonthlyLimitConfirm")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {monthlyConfirmStep === 2 && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMonthlyConfirmStep(0)} />
          <div className="relative z-10 bg-white rounded-[28px] p-8 w-full max-w-[400px] shadow-2xl animate-in zoom-in-95 duration-200">
            <Text weight={700} className="text-[10px] uppercase tracking-[0.2em] text-[var(--accent-crimson)] mb-3">{t("errors.teacherMonthlyLimitFinalTitle")}</Text>
            <p className="text-[15px] font-medium leading-relaxed text-[var(--text-main)] mb-8">
              {t("errors.teacherMonthlyLimitFinalDesc")}
            </p>
            <div className="flex gap-3">
              <Button variant="ghost" className="flex-1 h-12" onClick={() => setMonthlyConfirmStep(0)}>
                {t("actions.cancel")}
              </Button>
              <Button variant="primary" className="flex-[2] h-12" onClick={() => { setMonthlyConfirmStep(0); proceedToSave(); }}>
                {t("actions.registerSession")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {lowAttendanceConfirm && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setLowAttendanceConfirm(false)} />
          <div className="relative z-10 bg-white rounded-[28px] p-8 w-full max-w-[400px] shadow-2xl animate-in zoom-in-95 duration-200">
            <Text weight={700} className="text-[10px] uppercase tracking-[0.2em] opacity-50 mb-3">{t("errors.lowAttendanceTitle")}</Text>
            <p className="text-[15px] font-medium leading-relaxed text-[var(--text-main)] mb-8">
              {t("errors.lowAttendanceConfirmDesc", { count: String(attendees.length) })}
            </p>
            <div className="flex gap-3">
              <Button variant="ghost" className="flex-1 h-12" onClick={() => setLowAttendanceConfirm(false)}>
                {t("actions.cancel")}
              </Button>
              <Button variant="primary" className="flex-[2] h-12" onClick={() => { setLowAttendanceConfirm(false); doSave(); }}>
                {t("actions.registerSession")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
