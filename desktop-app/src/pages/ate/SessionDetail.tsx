import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays, Clock, User, RefreshCw,
  Loader2, Edit2, X, Users, UserPlus, Trash2,
} from "lucide-react";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { FormGroup } from "../../components/layout/FormGroup";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/StandardCard";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { DateInput } from "../../components/ui/DateInput";
import {
  Table, TableHeader, TableBody,
  TableRow, TableHead, TableCell,
} from "../../components/ui/Table";
import ReturnButton from "../../components/ui/ReturnButton";
import { useTranslation } from "l_i18n";

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string, locale: string = "fr-FR") {
  return new Date(iso).toLocaleDateString(locale, {
    weekday: "long", day: "2-digit", month: "long", year: "numeric",
  });
}

function fmtDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h${m > 0 ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function SessionDetail() {
  const { t, language } = useTranslation("ate");
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sessionId = Number(id);

  const [editOpen,       setEditOpen]       = useState(false);
  const [addingAttendee, setAddingAttendee] = useState(false);
  const [addEmpId,       setAddEmpId]       = useState<string | number>("");
  const [addPresent,     setAddPresent]     = useState(true);
  const [savingAtt,      setSavingAtt]      = useState(false);

  const { data: session, isLoading, isError } = useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => api.sessions.get(sessionId),
    enabled: !isNaN(sessionId),
  });

  const { data: programs    = [] } = useQuery({ queryKey: ["recurring-programs"],    queryFn: api.recurringPrograms.list });
  const { data: teachers    = [] } = useQuery({ queryKey: ["teachers"],               queryFn: api.teachers.list });
  const { data: employees   = [] } = useQuery({ queryKey: ["employees"],              queryFn: api.employees.list });
  const { data: attendances = [] } = useQuery({ queryKey: ["session-attendances"],    queryFn: api.sessionAttendances.list });

  const program = useMemo(() => programs.find((p) => p.id === session?.program_id), [programs, session]);
  const teacher = useMemo(() => teachers.find((tc) => tc.id === session?.teacher_id), [teachers, session]);

  const sessionAttendances = useMemo(
    () => attendances.filter((a) => a.session_id === sessionId),
    [attendances, sessionId]
  );

  const employeeMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const present = sessionAttendances.filter((a) =>  a.present);
  const absent  = sessionAttendances.filter((a) => !a.present);

  const attendingIds  = useMemo(() => new Set(sessionAttendances.map((a) => a.employee_id)), [sessionAttendances]);
  const notAttending  = useMemo(() => employees.filter((e) => !attendingIds.has(e.id!)), [employees, attendingIds]);

  async function handleAddAttendee() {
    if (!addEmpId) return;
    setSavingAtt(true);
    try {
      await api.sessionAttendances.create({ session_id: sessionId, employee_id: Number(addEmpId), present: addPresent });
      queryClient.invalidateQueries({ queryKey: ["session-attendances"] });
      setAddEmpId("");
      setAddPresent(true);
      setAddingAttendee(false);
    } finally { setSavingAtt(false); }
  }

  async function handleTogglePresence(id: number, current: boolean) {
    await api.sessionAttendances.update(id, { present: !current } as any);
    queryClient.invalidateQueries({ queryKey: ["session-attendances"] });
  }

  async function handleRemoveAttendee(id: number) {
    await api.sessionAttendances.delete(id);
    queryClient.invalidateQueries({ queryKey: ["session-attendances"] });
  }

  // ── loading / error states ─────────────────────────────────────────────────

  if (isNaN(sessionId)) {
    return (
      <PageWrapper locked={false}>
        <div className="py-20 text-center">
          <Heading level={2} className="text-[var(--accent-crimson)] mb-6">{t("messages.invalidId")}</Heading>
          <ReturnButton onClick={() => navigate("/ate/sessions")} label={t("ledgerTitle")} />
        </div>
      </PageWrapper>
    );
  }

  if (isLoading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-[var(--accent-crimson)]" size={32} />
        <Text variant="small" weight={700} className="opacity-40 tracking-[0.2em]">{t("actions.loading")}</Text>
      </div>
    );
  }

  if (isError || !session) {
    return (
      <PageWrapper locked={false}>
        <div className="py-20 text-center">
          <Heading level={2} className="text-[var(--accent-crimson)] mb-6">{t("messages.sessionNotFound")}</Heading>
          <ReturnButton onClick={() => navigate("/ate/sessions")} label={t("ledgerTitle")} />
        </div>
      </PageWrapper>
    );
  }

  const statusBadgeVariant =
    session.status === "completed" ? "success"
    : session.status === "cancelled" ? "destructive"
    : "outline";

  const statusLabel =
    session.status === "completed" ? t("status.completed")
    : session.status === "cancelled" ? t("status.cancelled")
    : t("status.scheduled");

  const locale = language === "fr" ? "fr-FR" : "en-US";
  const dateParts = fmtDate(session.date, locale).split(" ");
  const dateHead  = dateParts.slice(0, -1).join(" ");
  const dateYear  = dateParts[dateParts.length - 1];

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">

        {/* ── Pinned header ───────────────────────────────────────────────── */}
        <header className="flex-none">
          <div className="mb-4">
            <ReturnButton onClick={() => navigate("/ate/sessions")} label={t("ledgerTitle")} />
          </div>
          <Heading level={1}>
            {dateHead} <span className="text-[var(--accent-crimson)]">{dateYear}</span>
          </Heading>
        </header>

        {/* ── Split layout ────────────────────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-8 flex-1 overflow-hidden">

          {/* ── Primary — stats + attendance ────────────────────────────── */}
          <div className="w-full lg:flex-[14] h-full overflow-y-auto pr-4 custom-scrollbar">
            <Stack gap={16}>

              {/* Stats row */}
              <div className="grid grid-cols-4 gap-4">
                <StatTile icon={<Clock size={14} />}  label={t("labels.duration")}   value={fmtDuration(session.duration_minutes)} />
                <StatTile icon={<User size={14} />}   label={t("labels.instructor")} value={teacher?.name ?? "—"} />
                <StatTile icon={<Users size={14} />}  label={t("labels.present")}    value={String(present.length)} accent="var(--success)" />
                <StatTile icon={<Users size={14} />}  label={t("labels.absent")}     value={String(absent.length)}  accent="var(--danger)" />
              </div>

              {/* Attendance table */}
              <Card variant="normal">
                <div className="p-5 border-b border-[var(--border)] flex items-center justify-between gap-4">
                  <Heading level={3}>{t("labels.attendance")}</Heading>
                  <div className="flex items-center gap-3">
                    {sessionAttendances.length > 0 && (
                      <Text variant="muted" className="font-mono text-[11px]">
                        {present.length} {t("labels.present").toLowerCase()} · {absent.length} {t("labels.absent").toLowerCase()}
                      </Text>
                    )}
                    {!addingAttendee && notAttending.length > 0 && (
                      <Button variant="secondary" size="sm" leftIcon={<UserPlus size={13} />} onClick={() => setAddingAttendee(true)}>
                        {t("labels.addAttendee")}
                      </Button>
                    )}
                  </div>
                </div>

                {sessionAttendances.length === 0 && !addingAttendee ? (
                  <div className="p-10 flex flex-col items-center gap-4 text-center">
                    <Users size={32} className="opacity-10" />
                    <Text variant="muted">{t("labels.noAttendance")}</Text>
                    {notAttending.length > 0 && (
                      <Button variant="secondary" size="sm" leftIcon={<UserPlus size={13} />} onClick={() => setAddingAttendee(true)}>
                        {t("labels.addAttendee")}
                      </Button>
                    )}
                  </div>
                ) : (
                  <>
                    {sessionAttendances.length > 0 && (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t("labels.employee")}</TableHead>
                            <TableHead>{t("labels.status")}</TableHead>
                            <TableHead />
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sessionAttendances.map((a) => {
                            const emp = employeeMap.get(a.employee_id);
                            return (
                              <TableRow key={a.id}>
                                <TableCell>
                                  {emp ? (
                                    <div className="flex items-center gap-3">
                                      <div className="w-7 h-7 rounded-full bg-[var(--accent-crimson)]/8 text-[var(--accent-crimson)] flex items-center justify-center font-bold text-[11px] flex-shrink-0">
                                        {emp.name.charAt(0)}
                                      </div>
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <Text weight={600} className="leading-tight">{emp.name}</Text>
                                          {emp.ate_status === "active"   && <Badge variant="success"     className="text-[9px] px-1.5 py-0">ATE</Badge>}
                                          {emp.ate_status === "inactive" && <Badge variant="outline"     className="text-[9px] px-1.5 py-0 opacity-50">ATE</Badge>}
                                        </div>
                                        <Text variant="muted" className="font-mono text-[10px]">#{String(emp.id).padStart(4, "0")}</Text>
                                      </div>
                                    </div>
                                  ) : (
                                    <Text variant="muted" className="font-mono">Emp. #{a.employee_id}</Text>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <button
                                    onClick={() => handleTogglePresence(a.id!, a.present)}
                                    className="cursor-pointer"
                                    title={a.present ? t("labels.absent") : t("labels.present")}
                                  >
                                    <Badge variant={a.present ? "success" : "destructive"}>
                                      {a.present ? t("labels.present") : t("labels.absent")}
                                    </Badge>
                                  </button>
                                </TableCell>
                                <TableCell>
                                  <Button variant="ghost" size="sm" onClick={() => handleRemoveAttendee(a.id!)} className="text-[var(--text-muted)] hover:text-[var(--danger)]">
                                    <Trash2 size={13} />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}

                    {addingAttendee && (
                      <div className="p-5 border-t border-[var(--border)] flex items-end gap-3">
                        <div className="flex-1">
                          <FormGroup label={t("labels.employee")}>
                            <Select
                              value={addEmpId}
                              onChange={setAddEmpId}
                              placeholder={t("messages.selectEmployee")}
                              options={notAttending.map((e) => ({
                                value: e.id!,
                                label: e.ate_status === "active"
                                  ? `${e.name} ★ ATE`
                                  : e.name,
                              }))}
                            />
                          </FormGroup>
                        </div>
                        <div className="flex-shrink-0">
                          <FormGroup label={t("labels.status")}>
                            <Select
                              value={addPresent ? "present" : "absent"}
                              onChange={(v) => setAddPresent(v === "present")}
                              options={[
                                { value: "present", label: t("labels.present") },
                                { value: "absent",  label: t("labels.absent")  },
                              ]}
                            />
                          </FormGroup>
                        </div>
                        <Button variant="primary" size="sm" onClick={handleAddAttendee} disabled={!addEmpId || savingAtt}
                          leftIcon={savingAtt ? <Loader2 size={12} className="animate-spin" /> : undefined}>
                          {t("actions.assign")}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => { setAddingAttendee(false); setAddEmpId(""); setAddPresent(true); }}>
                          <X size={14} />
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </Card>

            </Stack>
          </div>

          {/* ── Secondary — session metadata ─────────────────────────────── */}
          <div className="w-full lg:flex-[5] h-full overflow-y-auto pr-2 custom-scrollbar">
            <Card variant="normal">
              <div className="p-5 border-b border-[var(--border)]">
                <Heading level={3}>{t("labels.session")} #{session.session_order}</Heading>
              </div>
              <div className="p-5">
                <Stack gap={16}>
                  <MetaRow label={t("labels.status")}>
                    <Badge variant={statusBadgeVariant}>{statusLabel}</Badge>
                  </MetaRow>
                  <MetaRow label={t("labels.trainingModule")}>
                    <div className="flex items-center gap-2">
                      <RefreshCw size={12} className="text-[var(--text-muted)] flex-shrink-0" />
                      <Text weight={600} className="leading-tight">
                        {program?.name ?? <span className="opacity-40 italic">{t("messages.unknownProgram")}</span>}
                      </Text>
                    </div>
                  </MetaRow>
                  <MetaRow label={t("labels.date")}>
                    <Text weight={600} className="capitalize">{fmtDate(session.date, locale)}</Text>
                  </MetaRow>
                  <MetaRow label={t("labels.instructor")}>
                    <Text weight={600}>{teacher?.name ?? "—"}</Text>
                  </MetaRow>
                  <MetaRow label={t("labels.duration")}>
                    <Text weight={600} className="font-mono">{fmtDuration(session.duration_minutes)}</Text>
                  </MetaRow>
                  <MetaRow label={t("labels.order")}>
                    <Text weight={600} className="font-mono">#{session.session_order}</Text>
                  </MetaRow>
                </Stack>
              </div>
            </Card>
          </div>

          {/* ── Tertiary — actions ───────────────────────────────────────── */}
          <div className="w-full lg:w-fit h-full overflow-y-auto custom-scrollbar">
            <Card variant="normal" className="w-full lg:w-[200px]">
              <div className="p-5 border-b border-[var(--border)]">
                <div className="w-14 h-14 rounded-[var(--radius-main)] bg-[var(--accent-crimson)]/8 text-[var(--accent-crimson)] flex items-center justify-center mx-auto">
                  <CalendarDays size={24} />
                </div>
              </div>
              <div className="p-2">
                <button
                  onClick={() => setEditOpen(true)}
                  className="flex items-center gap-4 w-full p-3 px-4 rounded-xl transition-all duration-200 hover:bg-[var(--bg-hover)] text-[var(--text-main)] whitespace-nowrap"
                >
                  <div className="w-5 shrink-0 flex items-center justify-center">
                    <Edit2 size={14} className="text-[var(--text-muted)]" />
                  </div>
                  <span className="font-bold text-[12px] flex-1 text-left leading-tight">{t("actions.modify")}</span>
                </button>
              </div>
            </Card>
          </div>

        </div>
      </Stack>

      {/* ── Edit panel ──────────────────────────────────────────────────────── */}
      {editOpen && (
        <EditPanel
          session={session}
          programs={programs}
          teachers={teachers}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
            queryClient.invalidateQueries({ queryKey: ["sessions"] });
            setEditOpen(false);
          }}
        />
      )}
    </PageWrapper>
  );
}

// ─── StatTile ─────────────────────────────────────────────────────────────────

function StatTile({ icon, label, value, accent }: {
  icon: React.ReactNode; label: string; value: string; accent?: string;
}) {
  return (
    <Card variant="normal">
      <div className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <span style={{ color: accent ?? "var(--text-muted)" }}>{icon}</span>
          <Text variant="small" weight={700} className="opacity-50 tracking-[0.15em]">{label}</Text>
        </div>
        <div className="font-serif text-4xl leading-none" style={{ color: accent ?? "var(--text-main)" }}>
          {value}
        </div>
      </div>
    </Card>
  );
}

// ─── MetaRow ──────────────────────────────────────────────────────────────────

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Text variant="small" weight={700} className="opacity-40 tracking-[0.12em]">{label}</Text>
      <div>{children}</div>
    </div>
  );
}

// ─── EditPanel ────────────────────────────────────────────────────────────────

function EditPanel({ session, programs, teachers, onClose, onSaved }: {
  session: { id?: number; program_id: number; teacher_id?: number; date: string; duration_minutes: number; status: string; session_order: number };
  programs: { id?: number; name: string }[];
  teachers: { id?: number; name: string; is_active: boolean }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation("ate");
  const [programId, setProgramId] = useState<string | number>(session.program_id);
  const [teacherId, setTeacherId] = useState<string | number>(session.teacher_id ?? "");
  const [date,      setDate]      = useState(session.date);
  const [duration,  setDuration]  = useState(String(session.duration_minutes));
  const [status,    setStatus]    = useState<string | number>(session.status);
  const [order,     setOrder]     = useState(String(session.session_order));
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api.sessions.update(session.id!, {
        program_id:       Number(programId),
        teacher_id:       teacherId ? Number(teacherId) : undefined,
        date,
        duration_minutes: Number(duration) || 60,
        status:           status as "scheduled" | "completed" | "cancelled",
        session_order:    Number(order) || 1,
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("actions.saveError"));
      setSaving(false);
    }
  }

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/25 backdrop-blur-sm"
        style={{ animation: "panelBackdropIn 200ms ease-out" }}
      />
      <div
        className="fixed top-0 right-0 bottom-0 z-50 flex flex-col bg-[var(--bg-main)] border-l border-[var(--border)] overflow-y-auto"
        style={{ width: "min(480px, 92vw)", boxShadow: "-16px 0 64px rgba(0,0,0,0.12)", animation: "panelSlideIn 280ms cubic-bezier(0.22,1,0.36,1)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-8 pb-6 border-b border-[var(--border)] sticky top-0 bg-[var(--bg-main)] z-10">
          <div>
            <Text variant="small" weight={700} className="opacity-40 tracking-[0.15em] mb-1">{t("actions.modify")}</Text>
            <Heading level={3}>{t("labels.session")} #{session.session_order}</Heading>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}><X size={16} /></Button>
        </div>

        {/* Body */}
        <div className="flex-1 p-8">
          <Stack gap={20}>
            <FormGroup label={`${t("labels.trainingModule")} *`}>
              <Select
                value={programId}
                onChange={setProgramId}
                options={programs.map((p) => ({ value: p.id!, label: p.name }))}
              />
            </FormGroup>

            <FormGroup label={t("labels.instructor")}>
              <Select
                value={teacherId}
                onChange={setTeacherId}
                placeholder={`— ${t("labels.none")} —`}
                options={teachers.map((tc) => ({ value: tc.id!, label: tc.name }))}
              />
            </FormGroup>

            <div className="grid grid-cols-2 gap-4">
              <FormGroup label={t("labels.date")}>
                <DateInput value={date} onChange={setDate} />
              </FormGroup>
              <FormGroup label={`${t("labels.duration")} (min)`}>
                <Input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} min={1} />
              </FormGroup>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormGroup label={t("labels.sessionStatus")}>
                <Select
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: "scheduled", label: t("status.scheduled") },
                    { value: "completed", label: t("status.completed") },
                    { value: "cancelled", label: t("status.cancelled") },
                  ]}
                />
              </FormGroup>
              <FormGroup label={t("labels.order")}>
                <Input type="number" value={order} onChange={(e) => setOrder(e.target.value)} min={1} />
              </FormGroup>
            </div>

            {error && (
              <div className="text-[12px] text-[var(--danger)] px-4 py-3 rounded-[var(--radius-main)] bg-[var(--danger)]/5 border border-[var(--danger)]/20">
                {error}
              </div>
            )}
          </Stack>
        </div>

        {/* Footer */}
        <div className="p-8 pt-6 border-t border-[var(--border)] flex gap-3 justify-end">
          <Button variant="secondary" onClick={onClose}>{t("actions.cancel")}</Button>
          <Button
            variant="primary"
            onClick={save}
            disabled={saving}
            leftIcon={saving ? <Loader2 size={13} className="animate-spin" /> : undefined}
          >
            {saving ? t("actions.processing") : t("actions.save")}
          </Button>
        </div>
      </div>

      <style>{`
        @keyframes panelSlideIn    { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes panelBackdropIn { from { opacity: 0; }                 to { opacity: 1; }                }
      `}</style>
    </>
  );
}
