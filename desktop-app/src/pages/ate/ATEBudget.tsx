import React, { useMemo, useState } from "react";
import { normalize } from "../../utils/normalize";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Clock,
  Search,
  X,
  CalendarDays,
  RefreshCw,
  Download,
  Activity,
  ChevronRight,
  TrendingUp,
  LayoutGrid,
  List,
  Repeat,
  Pencil,
} from "lucide-react";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import type { RecurringProgram, Session, Teacher, TeacherProgram } from "@hify/shared";
import { useTranslation } from "l_i18n";

// ─── Statics & Logic ─────────────────────────────────────────────────────────


// ─── Main Page ───────────────────────────────────────────────────────────────
export default function ATEBudget() {
  const { t } = useTranslation("ate");
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<RecurringProgram | null>(null);
  const [viewMode, setViewMode] = useState<"row" | "card">("card");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringProgram | null>(null);

  const STATUS_CFG: Record<string, { label: string; color: string }> = useMemo(() => ({
    planned:   { label: t("status.planned"),   color: "var(--color-warn)" },
    completed: { label: t("status.completed"), color: "var(--success)" },
    cancelled: { label: t("status.cancelled"), color: "var(--danger)" },
  }), [t]);

  const { data: programs = [], isLoading: loadingPrograms } = useQuery({
    queryKey: ["recurring-programs"],
    queryFn: api.recurringPrograms.list,
  });

  const { data: sessions = [], isLoading: loadingSessions } = useQuery({
    queryKey: ["sessions"],
    queryFn: api.sessions.list,
  });

  const { data: teachers = [], isLoading: loadingTeachers } = useQuery({
    queryKey: ["teachers"],
    queryFn: api.teachers.list,
  });

  const { data: teacherPrograms = [] } = useQuery({
    queryKey: ["teacher-programs"],
    queryFn: api.teacherPrograms.list,
  });

  const filtered = useMemo(() =>
    programs.filter((p) => !search || normalize(p.name).includes(normalize(search))),
    [programs, search]
  );

  const isLoading = loadingPrograms || loadingSessions || loadingTeachers;

  if (isLoading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-6">
        <Activity className="animate-spin text-[var(--accent-crimson)]" size={48} strokeWidth={1.5} />
        <Text weight={700} className="text-[10px] uppercase tracking-[0.3em] opacity-60">{t("actions.analyzingBudget")}</Text>
      </div>
    );
  }

  return ( 
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* Header */}
        <header className="flex-none pt-2 flex items-end justify-between">
          <div className="flex-1">
            <Heading level={1}>
              {t("budgetTitle")}
            </Heading>
          </div>
          <div className="flex gap-12 flex-shrink-0 mb-4 pr-6">
            <StatTile label={t("stats.programs")} value={programs.length} />
            <StatTile label={t("stats.sessions")} value={sessions.length} />
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-hidden flex flex-col gap-8">
          {/* Toolbar */}
          <div className="flex items-center gap-4 sticky top-0 z-50 p-3 pr-5 relative isolate">
            <div className="absolute inset-0 -z-[1] bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] shadow-2xl shadow-black/5 overflow-hidden pointer-events-none" />
            <div className="relative flex-1 group">
              <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-crimson)] transition-all duration-300" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t("filters.searchPrograms")}
                className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium placeholder:text-[var(--text-muted)] placeholder:opacity-50"
              />
              {search && <button onClick={() => setSearch("")} className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><X size={18} /></button>}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
              {(["row", "card"] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${viewMode === mode ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-[1.01]" : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5"}`}
                >
                  {mode === "row" ? <List size={22} /> : <LayoutGrid size={22} />}
                </button>
              ))}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <PlusRotateButton primary="var(--accent-crimson)" onClick={() => setCreateOpen(true)} style={{ width: 52, height: 52, borderRadius: 20 }} />
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-20">
            {filtered.length === 0 ? (
              <EmptyState
                icon={Repeat}
                title={t("labels.noBudgetModules")}
                action={!search
                  ? { label: t("actions.newModule"), onClick: () => setCreateOpen(true) }
                  : undefined}
              />
            ) : (
              <div className={viewMode === "row" ? "flex flex-col gap-4" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8"}>
                {filtered.map((p, idx) => (
                  viewMode === "row" ? (
                    <ProgramRow
                      key={p.id}
                      program={p}
                      sessionCount={sessions.filter((s) => s.program_id === p.id).length}
                      onClick={() => setSelected(p)}
                      onEdit={() => setEditing(p)}
                    />
                  ) : (
                    <ProgramCard
                      key={p.id}
                      index={idx}
                      program={p}
                      sessionCount={sessions.filter((s) => s.program_id === p.id).length}
                      onClick={() => setSelected(p)}
                      onEdit={() => setEditing(p)}
                    />
                  )
                ))}
              </div>
            )}
          </div>
        </div>
      </Stack>

      {(createOpen || editing) && (
        <ModuleModal
          program={editing}
          onClose={() => { setCreateOpen(false); setEditing(null); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["recurring-programs"] });
            setCreateOpen(false);
            setEditing(null);
          }}
        />
      )}

      {selected && (
        <DetailModal
          program={selected}
          sessions={sessions.filter((s) => s.program_id === selected.id)}
          teachers={teachers}
          teacherPrograms={teacherPrograms.filter((tp) => tp.program_id === selected.id)}
          onClose={() => setSelected(null)}
          onEdit={() => { setEditing(selected); setSelected(null); }}
          STATUS_CFG={STATUS_CFG}
        />
      )}
    </PageWrapper>
  );
}

// ─── Internal Components ──────────────────────────────────────────────────────

function StatTile({ label, value, color = "text-[var(--text-main)]" }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="text-center px-6">
      <Text variant="small" weight={700} className="mb-3 tracking-[0.2em] uppercase text-[var(--text-muted)] opacity-50">{label}</Text>
      <div className={`font-serif text-5xl leading-none tracking-tighter ${color}`}>{value}</div>
    </div>
  );
}

function ModuleModal({ program, onClose, onSaved }: { program?: RecurringProgram | null; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation("ate");
  const isEdit = !!program;
  const [form, setForm] = useState({
    name: program?.name ?? "",
    hours: program ? String(program.hours) : "",
    recurrence: program ? String(program.recurrence_months) : "36",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError(t("messages.nameRequired")); return; }
    const hours = parseFloat(form.hours);
    if (!hours || hours <= 0) { setError(t("labels.hoursPositive")); return; }
    const recurrence = parseInt(form.recurrence, 10);
    if (!recurrence || recurrence <= 0) { setError(t("labels.hoursPositive")); return; }
    setSaving(true);
    setError("");
    try {
      if (isEdit && program?.id) {
        await api.recurringPrograms.update(program.id, {
          ...program,
          name: form.name.trim(),
          hours,
          recurrence_months: recurrence,
        });
      } else {
        await api.recurringPrograms.create({ name: form.name.trim(), target_group: "ATE", hours, recurrence_months: recurrence });
      }
      onSaved();
    } catch {
      setError(t("actions.saveError"));
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative w-[440px] bg-white rounded-[32px] shadow-2xl border border-black/5 overflow-hidden animate-in zoom-in-95 duration-300">
        <form onSubmit={handleSubmit} className="p-10">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[var(--accent-crimson)] flex items-center justify-center text-white">
                {isEdit ? <Pencil size={20} /> : <Repeat size={22} />}
              </div>
              <Heading level={2} className="text-xl">{isEdit ? t("labels.editModuleTitle") : t("labels.newModuleTitle")}</Heading>
            </div>
            <button type="button" onClick={onClose} className="text-black/20 hover:text-black transition-colors"><X size={20} /></button>
          </div>

          <Stack gap={16}>
            <Field label={t("labels.moduleName")} required>
              <Input value={form.name} onChange={set("name")} placeholder={t("labels.moduleNameExample")} className="h-12" />
            </Field>
            <Field label={t("labels.hours")} required>
              <Input type="number" min="1" step="0.5" value={form.hours} onChange={set("hours")} placeholder={t("labels.hoursExample")} className="h-12" />
            </Field>
            <Field label={t("labels.recurrenceMonths")} required>
              <Input type="number" min="1" step="1" value={form.recurrence} onChange={set("recurrence")} className="h-12" />
            </Field>

            {error && <Text variant="small" className="text-[var(--danger)]">{error}</Text>}

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="flex-1 h-12 rounded-2xl border border-black/10 text-[11px] font-black uppercase tracking-[0.15em] text-black/40 hover:bg-black/5 transition-all">
                {t("actions.cancel")}
              </button>
              <button type="submit" disabled={saving} className="flex-1 h-12 rounded-2xl bg-[var(--accent-crimson)] text-white text-[11px] font-black uppercase tracking-[0.15em] hover:opacity-90 disabled:opacity-50 transition-all">
                {saving ? t("actions.processing") : isEdit ? t("actions.save") : t("actions.createModule")}
              </button>
            </div>
          </Stack>
        </form>
      </div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Text variant="small" weight={700} className="text-[10px] uppercase tracking-widest opacity-50">
        {label}{required && " *"}
      </Text>
      {children}
    </div>
  );
}

function ProgramCard({ program: p, sessionCount, onClick, onEdit, index }: { program: RecurringProgram; sessionCount: number; onClick: () => void; onEdit: () => void; index: number }) {
  const { t } = useTranslation("ate");
  return (
    <Card
      width="100%"
      height={260}
      onClick={onClick}
      className="group cursor-pointer relative"
    >
      <button
        onClick={(e) => { e.stopPropagation(); onEdit(); }}
        title={t("labels.editModuleTitle")}
        className="absolute top-5 right-5 z-10 w-9 h-9 rounded-xl flex items-center justify-center bg-black/5 text-black/40 opacity-0 group-hover:opacity-100 hover:bg-[var(--accent-crimson)] hover:text-white transition-all"
      >
        <Pencil size={15} />
      </button>
      <div className="flex flex-col h-full p-8">
        <div className="flex items-start gap-5 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-black/5 flex items-center justify-center text-[var(--accent-crimson)] group-hover:scale-110 transition-transform">
            <TrendingUp size={24} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <Badge variant="outline" className="text-[8px] px-2 py-0.5 border-black/10 text-black/40">{p.target_group}</Badge>
            </div>
            <Heading level={3} className="truncate text-lg">{p.name}</Heading>
          </div>
        </div>

        <div className="flex gap-10 mb-8 border-t border-black/[0.04] pt-6">
          <div>
            <div className="flex items-center gap-2 mb-1 text-black/60">
              <Clock size={14} className="opacity-60" />
              <Text weight={700} className="font-mono text-lg">{p.hours}h</Text>
            </div>
            <Text weight={700} className="text-[9px] uppercase tracking-widest opacity-55">{t("stats.volume")}</Text>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1 text-black/60">
              <RefreshCw size={14} className="opacity-60" />
              <Text weight={700} className="font-mono text-lg">{p.recurrence_months}m</Text>
            </div>
            <Text weight={700} className="text-[9px] uppercase tracking-widest opacity-55">{t("stats.period")}</Text>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1 text-black/60">
              <CalendarDays size={14} className="opacity-60" />
              <Text weight={700} className="font-mono text-lg">{sessionCount}</Text>
            </div>
            <Text weight={700} className="text-[9px] uppercase tracking-widest opacity-55">{t("stats.sessions")}</Text>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
          <Text weight={700} className="text-[10px] text-[var(--accent-crimson)] uppercase tracking-widest">{t("actions.analysisDetail")}</Text>
          <ChevronRight size={16} className="text-[var(--accent-crimson)]" />
        </div>
      </div>
    </Card>
  );
}

function ProgramRow({ program: p, sessionCount, onClick, onEdit }: { program: RecurringProgram; sessionCount: number; onClick: () => void; onEdit: () => void }) {
  const { t } = useTranslation("ate");
  return (
    <Row height={84} onClick={onClick}>
      <div className="flex items-center gap-8 h-full px-8">
        <div className="w-12 h-12 rounded-2xl bg-black/5 flex items-center justify-center text-[var(--accent-crimson)]">
          <TrendingUp size={24} strokeWidth={1.5} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <Text weight={700} className="text-[10px] opacity-55 tracking-widest uppercase">ID-{String(p.id).padStart(3, "0")}</Text>
            <Badge variant="outline" className="text-[8px] px-2 py-0.5 border-black/10 text-black/40">{p.target_group}</Badge>
          </div>
          <Heading level={3} className="truncate text-lg">{p.name}</Heading>
        </div>

        <div className="flex gap-12 items-center shrink-0">
          <div className="min-w-[100px]">
            <Text weight={700} className="text-[9px] uppercase tracking-widest opacity-55 mb-1">{t("stats.volume")}</Text>
            <div className="flex items-center gap-2 text-black/60">
              <Clock size={14} className="opacity-60" />
              <Text weight={700} className="font-mono text-sm">{p.hours}h</Text>
            </div>
          </div>

          <div className="min-w-[100px]">
            <Text weight={700} className="text-[9px] uppercase tracking-widest opacity-55 mb-1">{t("stats.period")}</Text>
            <div className="flex items-center gap-2 text-black/60">
              <RefreshCw size={14} className="opacity-60" />
              <Text weight={700} className="font-mono text-sm">{p.recurrence_months}m</Text>
            </div>
          </div>

          <div className="min-w-[100px]">
            <Text weight={700} className="text-[9px] uppercase tracking-widest opacity-55 mb-1">{t("stats.sessions")}</Text>
            <div className="flex items-center gap-2 text-black/60">
              <CalendarDays size={14} className="opacity-60" />
              <Text weight={700} className="font-mono text-sm">{sessionCount}</Text>
            </div>
          </div>
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); onEdit(); }}
          title={t("labels.editModuleTitle")}
          className="w-9 h-9 rounded-xl flex items-center justify-center bg-black/5 text-black/40 ml-4 shrink-0 hover:bg-[var(--accent-crimson)] hover:text-white transition-all"
        >
          <Pencil size={15} />
        </button>

        <ChevronRight size={18} className="opacity-40 ml-2 shrink-0" />
      </div>
    </Row>
  );
}

function DetailModal({ program, sessions, teachers, teacherPrograms, onClose, onEdit, STATUS_CFG }: { program: RecurringProgram; sessions: Session[]; teachers: Teacher[]; teacherPrograms: TeacherProgram[]; onClose: () => void; onEdit: () => void; STATUS_CFG: any }) {
  const { t, language } = useTranslation("ate");
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);

  const programTeachers = useMemo(() => {
    const ids = new Set<number>();
    teacherPrograms.forEach((tp) => ids.add(tp.teacher_id));
    sessions.forEach((s) => { if (s.teacher_id != null) ids.add(s.teacher_id); });
    return [...ids].map((id) => teacherMap.get(id)).filter(Boolean) as Teacher[];
  }, [sessions, teacherPrograms, teacherMap]);

  const recentSessions = useMemo(() =>
    [...sessions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 8),
    [sessions]
  );

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <div className="relative w-[560px] max-h-[85vh] bg-white rounded-[40px] shadow-2xl border border-black/5 flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-10 flex-1 overflow-y-auto custom-scrollbar">
          <div className="flex justify-between items-start mb-10">
            <div className="flex items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-lg">
                <Repeat size={28} />
              </div>
              <div>
                <Text weight={700} className="text-black/30 tracking-[0.2em] mb-1 uppercase text-[10px]">{t("labels.budgetAnalysis")}</Text>
                <Heading level={2} className="text-2xl">{program.name}</Heading>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" onClick={onEdit} title={t("labels.editModuleTitle")} className="text-black/30 hover:text-[var(--accent-crimson)] transition-colors"><Pencil size={20} /></Button>
              <Button variant="ghost" onClick={onClose} className="text-black/20 hover:text-black transition-colors"><X size={24} /></Button>
            </div>
          </div>

          <Stack gap={32}>
            <div className="grid grid-cols-2 gap-4">
              <DataTile icon={<Clock size={16} />} label={t("stats.volume")} value={`${program.hours}h`} />
              <DataTile icon={<RefreshCw size={16} />} label={t("labels.recurrence")} value={`/${program.recurrence_months}m`} />
            </div>

            <section>
              <Text weight={700} className="text-[10px] uppercase tracking-widest mb-6 opacity-60">{t("labels.activeInstructors")}</Text>
              <Stack gap={10}>
                {programTeachers.map(teacher => (
                  <div key={teacher.id} className="flex items-center gap-4 p-4 rounded-2xl border border-black/5 bg-gray-50/50">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${teacher.is_external ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600"}`}>
                      {teacher.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Text weight={700} className="text-sm truncate">{teacher.name}</Text>
                      <Text variant="small" className="opacity-60">{teacher.email || t("labels.contactInfoNone")}</Text>
                    </div>
                    <Badge variant="outline" className={`text-[8px] uppercase font-black ${teacher.is_external ? "border-amber-200 text-amber-600" : "border-blue-200 text-blue-600"}`}>
                      {teacher.is_external ? "Ext" : "Int"}
                    </Badge>
                  </div>
                ))}
              </Stack>
            </section>

            <section>
              <Text weight={700} className="text-[10px] uppercase tracking-widest mb-6 opacity-60">{t("labels.sessionHistory")}</Text>
              <div className="rounded-2xl border border-black/5 overflow-hidden">
                {recentSessions.map((s, i) => {
                  const teacher = s.teacher_id != null ? teacherMap.get(s.teacher_id) : undefined;
                  const cfg = STATUS_CFG[s.status] || STATUS_CFG.planned;
                  return (
                    <div key={s.id} className={`flex items-center gap-4 p-5 ${i < recentSessions.length - 1 ? "border-b border-black/5" : ""}`}>
                      <div className="text-center min-w-[50px]">
                        <Text weight={700} className="text-xs font-mono">{new Date(s.date).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "short" })}</Text>
                        <Text weight={700} className="text-[9px] opacity-55 uppercase">{new Date(s.date).getFullYear()}</Text>
                      </div>
                      <div className="flex-1">
                        <Text weight={700} className="text-sm">{teacher?.name || "Unknown"}</Text>
                        <Text variant="small" className="opacity-60">{program.hours}h</Text>
                      </div>
                      <Badge variant={s.status === "completed" ? "success" : s.status === "cancelled" ? "destructive" : "outline"} className="text-[8px] font-black uppercase">
                        {cfg.label}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </section>
          </Stack>
        </div>
      </div>
    </div>
  );
}

function DataTile({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="p-6 rounded-2xl border border-black/5 bg-gray-50/50">
      <div className="flex items-center gap-2 mb-3 opacity-55">
        {icon}
        <Text weight={700} className="text-[9px] uppercase tracking-widest">{label}</Text>
      </div>
      <Text weight={700} className="text-xl font-mono">{value}</Text>
    </div>
  );
}
