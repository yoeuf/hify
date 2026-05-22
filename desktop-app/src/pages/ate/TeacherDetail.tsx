import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../../components/ui/toast-tsx";
import {
  Mail, Phone, CalendarDays, RefreshCw,
  Loader2, UserCheck, Edit2, X, UserMinus,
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
import {
  Table, TableHeader, TableBody,
  TableRow, TableHead, TableCell,
} from "../../components/ui/Table";
import TrashShakeButton from "../../components/ui/TrashShakeButton";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import ReturnButton from "../../components/ui/ReturnButton";
import type { RecurringProgram, TeacherProgram } from "@hify/shared";
import { useTranslation } from "l_i18n";

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmtDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${m > 0 ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}

function splitName(name: string): [string, string] {
  const parts = name.trim().split(" ");
  if (parts.length === 1) return [parts[0], ""];
  return [parts.slice(0, -1).join(" "), parts[parts.length - 1]];
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function TeacherProfile() {
  const { t, language } = useTranslation("ate");
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const teacherId = Number(id);

  const [editOpen, setEditOpen]         = useState(false);
  const [addModuleOpen, setAddModuleOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmRemoveTeacher, setConfirmRemoveTeacher] = useState(false);
  const [deleting, setDeleting]         = useState(false);

  const { data: teacher, isLoading, isError } = useQuery({
    queryKey: ["teacher", teacherId],
    queryFn: () => api.teachers.get(teacherId),
    enabled: !isNaN(teacherId),
  });

  const { data: sessions  = [] } = useQuery({ queryKey: ["sessions"],           queryFn: api.sessions.list });
  const { data: programs  = [] } = useQuery({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list });
  const { data: allAssignments = [] } = useQuery({ queryKey: ["teacher-programs"], queryFn: api.teacherPrograms.list });

  const programMap = useMemo(() => new Map(programs.map((p) => [p.id, p])), [programs]);

  const myAssignments = useMemo(
    () => allAssignments.filter((a) => a.teacher_id === teacherId),
    [allAssignments, teacherId]
  );

  const assignedPrograms = useMemo(
    () => myAssignments.map((a) => programMap.get(a.program_id)).filter(Boolean) as RecurringProgram[],
    [myAssignments, programMap]
  );

  const teacherSessions = useMemo(
    () => sessions
      .filter((s) => s.teacher_id === teacherId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [sessions, teacherId]
  );

  // ── loading / error states ─────────────────────────────────────────────────

  if (isNaN(teacherId)) {
    return (
      <PageWrapper locked={false}>
        <div className="py-20 text-center">
          <Heading level={2} className="text-[var(--accent-crimson)] mb-6">{t("messages.invalidId")}</Heading>
          <ReturnButton onClick={() => navigate("/ate/teachers")} label={t("actions.back")} />
        </div>
      </PageWrapper>
    );
  }

  if (isLoading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-[var(--accent-crimson)]" size={32} />
        <Text variant="small" weight={700} className="opacity-60 tracking-[0.2em]">{t("messages.loadingProfile")}</Text>
      </div>
    );
  }

  if (isError || !teacher) {
    return (
      <PageWrapper locked={false}>
        <div className="py-20 text-center">
          <Heading level={2} className="text-[var(--accent-crimson)] mb-6">{t("messages.teacherNotFound")}</Heading>
          <ReturnButton onClick={() => navigate("/ate/teachers")} label={t("actions.back")} />
        </div>
      </PageWrapper>
    );
  }

  const [firstName, lastName] = splitName(teacher.name);

  const statusBadgeVariant = teacher.is_active ? "success" : "outline";
  const typeBadgeVariant   = teacher.is_external ? "outline" : "default";

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">

        {/* ── Pinned header ───────────────────────────────────────────────── */}
        <header className="flex-none">
          <div className="mb-4">
            <ReturnButton onClick={() => navigate("/ate/teachers")} label={t("directoryTitle")} />
          </div>
          <Heading level={1}>
            {firstName}{lastName ? <> <span className="text-[var(--accent-crimson)]">{lastName}</span></> : null}
          </Heading>
        </header>

        {/* ── Split layout ────────────────────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-8 flex-1 overflow-hidden">

          {/* ── Primary — session history ──────────────────────────────── */}
          <div className="w-full lg:flex-[14] h-full overflow-y-auto pr-4 custom-scrollbar">
            <Stack gap={16}>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-4">
                <StatTile
                  icon={<RefreshCw size={14} />}
                  label={t("stats.assignedModules")}
                  value={assignedPrograms.length}
                />
                <StatTile
                  icon={<CalendarDays size={14} />}
                  label={t("stats.totalSessions")}
                  value={teacherSessions.length}
                />
                <StatTile
                  icon={<UserCheck size={14} />}
                  label={t("stats.status")}
                  value={teacher.is_active ? t("status.active") : t("status.inactive")} 
                  accent={teacher.is_active ? "var(--success)" : undefined}
                />
              </div>

              {/* Session history */}
              <Card variant="normal">
                <div className="p-5 border-b border-[var(--border)]">
                  <Heading level={3}>{t("labels.sessionHistory")}</Heading>
                </div>
                {teacherSessions.length === 0 ? (
                  <div className="p-10 flex flex-col items-center gap-4 text-center">
                    <CalendarDays size={32} className="opacity-10" />
                    <Text variant="muted">{t("labels.noSessionsRecorded")}</Text>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("labels.date")}</TableHead>
                        <TableHead>{t("labels.trainingModule")}</TableHead>
                        <TableHead>{t("labels.duration")}</TableHead>
                        <TableHead>{t("labels.sessionStatus")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {teacherSessions.map((s) => {
                        const prog = programMap.get(s.program_id);
                        const badgeVariant =
                          s.status === "completed" ? "success"
                          : s.status === "cancelled" ? "destructive"
                          : "outline";
                        const statusLabel =
                          s.status === "completed" ? t("status.completed")
                          : s.status === "cancelled" ? t("status.cancelled")
                          : t("status.scheduled");
                        return (
                          <TableRow key={s.id}>
                            <TableCell>
                              <Text weight={600} className="font-mono whitespace-nowrap">
                                {new Date(s.date).toLocaleDateString(
                                  language === "fr" ? "fr-FR" : "en-US",
                                  { day: "2-digit", month: "short", year: "numeric" }
                                )}
                              </Text>
                            </TableCell>
                            <TableCell>
                              <Text weight={600} className="truncate max-w-[220px]">
                                {prog?.name ?? <span className="opacity-60 italic">{t("messages.unknownProgram")}</span>}
                              </Text>
                            </TableCell>
                            <TableCell>
                              <Text variant="muted" className="font-mono whitespace-nowrap">
                                {fmtDuration(s.duration_minutes)}
                              </Text>
                            </TableCell>
                            <TableCell>
                              <Badge variant={badgeVariant}>{statusLabel}</Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </Card>

              {/* Assigned modules */}
              <Card variant="normal">
                <div className="p-5 border-b border-[var(--border)] flex items-center justify-between gap-4">
                  <Heading level={3}>{t("stats.assignedModules")}</Heading>
                  {!addModuleOpen && (
                    <PlusRotateButton
                      onClick={() => setAddModuleOpen(true)}
                      style={{ width: 30, height: 30 }}
                      ariaLabel={t("actions.assign")}
                    />
                  )}
                </div>

                <div className="p-5">
                  <Stack gap={10}>
                    {assignedPrograms.length === 0 && !addModuleOpen && (
                      <div className="py-8 flex flex-col items-center gap-3 text-center border border-dashed border-[var(--border)] rounded-[var(--radius-main)]">
                        <RefreshCw size={24} className="opacity-10" />
                        <Text variant="muted">{t("labels.noModulesAssigned")}</Text>
                      </div>
                    )}

                    {assignedPrograms.map((p) => {
                      const assignment = myAssignments.find((a) => a.program_id === p.id)!;
                      const sessionCount = teacherSessions.filter((s) => s.program_id === p.id).length;
                      return (
                        <div
                          key={p.id}
                          className="flex items-center gap-4 p-4 rounded-[var(--radius-main)] border border-[var(--border)] bg-[var(--bg-elevated)]"
                        >
                          <div className="w-9 h-9 rounded-xl bg-[var(--accent-crimson)]/10 text-[var(--accent-crimson)] flex items-center justify-center flex-shrink-0">
                            <RefreshCw size={15} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <Text weight={600} className="truncate leading-tight">{p.name}</Text>
                            <Text variant="muted" className="text-[11px] mt-0.5">
                              {sessionCount} session{sessionCount !== 1 ? "s" : ""} · {p.hours}h / {p.recurrence_months}m
                            </Text>
                          </div>
                          <Badge variant="outline">{p.target_group}</Badge>
                          <TrashShakeButton
                            compact
                            label=""
                            onClick={() => setConfirmDeleteId(assignment.id!)}
                            className="flex-shrink-0"
                          />
                        </div>
                      );
                    })}

                    {addModuleOpen && (
                      <AddModuleForm
                        programs={programs}
                        teacherId={teacherId}
                        assignedProgramIds={new Set(assignedPrograms.map((p) => p.id!))}
                        onDone={() => {
                          queryClient.invalidateQueries({ queryKey: ["teacher-programs"] });
                          setAddModuleOpen(false);
                        }}
                        onCancel={() => setAddModuleOpen(false)}
                      />
                    )}
                  </Stack>
                </div>
              </Card>

            </Stack>
          </div>

          {/* ── Tertiary — profile info & actions ───────────────────────── */}
          <div className="w-full lg:w-fit h-full overflow-y-auto custom-scrollbar">
            <Card variant="normal" className="w-full lg:w-[220px]">
              <div className="p-5 border-b border-[var(--border)]">
                {/* Avatar */}
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 rounded-[var(--radius-main)] bg-[var(--bg-elevated)] border border-[var(--border)] flex items-center justify-center text-3xl font-bold text-[var(--text-muted)]">
                    {teacher.name.charAt(0)}
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex gap-2 flex-wrap justify-center">
                      <Badge variant={typeBadgeVariant}>
                        {teacher.is_external ? t("status.external") : t("status.internal")}
                      </Badge>
                      <Badge variant={statusBadgeVariant}>
                        {teacher.is_active ? t("status.active") : t("status.inactive")}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-2">
                {/* Contact info */}
                {(teacher.email || teacher.phone) && (
                  <div className="px-3 pb-2">
                    <Stack gap={8}>
                      {teacher.email && (
                        <div className="flex items-center gap-2 text-[var(--text-muted)]">
                          <Mail size={12} className="flex-shrink-0" />
                          <Text variant="muted" className="text-[11px] truncate">{teacher.email}</Text>
                        </div>
                      )}
                      {teacher.phone && (
                        <div className="flex items-center gap-2 text-[var(--text-muted)]">
                          <Phone size={12} className="flex-shrink-0" />
                          <Text variant="muted" className="text-[11px]">{teacher.phone}</Text>
                        </div>
                      )}
                    </Stack>
                    <div className="h-px bg-[var(--border)] mt-3 mb-1" />
                  </div>
                )}

                {/* Actions */}
                <button
                  onClick={() => setEditOpen(true)}
                  className="flex items-center gap-4 w-full p-3 px-4 rounded-xl transition-all duration-200 hover:bg-[var(--bg-hover)] text-[var(--text-main)] whitespace-nowrap"
                >
                  <div className="w-5 shrink-0 flex items-center justify-center">
                    <Edit2 size={14} className="text-[var(--text-muted)]" />
                  </div>
                  <span className="font-bold text-[12px] flex-1 text-left leading-tight">{t("actions.editProfile")}</span>
                </button>

                <div className="h-px bg-[var(--border)] mx-3 my-1" />

                <button
                  onClick={() => setConfirmRemoveTeacher(true)}
                  className="flex items-center gap-4 w-full p-3 px-4 rounded-xl transition-all duration-200 hover:bg-[var(--danger)]/5 text-[var(--danger)] whitespace-nowrap"
                >
                  <div className="w-5 shrink-0 flex items-center justify-center">
                    <UserMinus size={14} />
                  </div>
                  <span className="font-bold text-[12px] flex-1 text-left leading-tight">{t("actions.removeTeacherStatus")}</span>
                </button>
              </div>
            </Card>
          </div>

        </div>
      </Stack>

      {/* ── Delete module confirm ───────────────────────────────────────────── */}
      <DeleteConfirmDialog
        open={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={async () => {
          if (confirmDeleteId === null) return;
          setDeleting(true);
          await api.teacherPrograms.delete(confirmDeleteId);
          queryClient.invalidateQueries({ queryKey: ["teacher-programs"] });
          setDeleting(false);
          setConfirmDeleteId(null);
        }}
        loading={deleting}
        title={t("messages.removeModuleTitle")}
        description={t("messages.removeModuleDesc")}
        confirmLabel={t("actions.remove")}
      />

      {/* ── Remove teacher status confirm ──────────────────────────────────── */}
      <DeleteConfirmDialog
        open={confirmRemoveTeacher}
        onClose={() => setConfirmRemoveTeacher(false)}
        onConfirm={async () => {
          setDeleting(true);
          try {
            await api.teachers.delete(teacherId);
            queryClient.invalidateQueries({ queryKey: ["teachers"] });
            navigate("/ate/teachers");
          } finally {
            setDeleting(false);
            setConfirmRemoveTeacher(false);
          }
        }}
        loading={deleting}
        title={t("messages.removeTeacherTitle")}
        description={t("messages.removeTeacherDesc")}
        confirmLabel={t("actions.removeTeacherStatus")}
      />

      {/* ── Edit panel ──────────────────────────────────────────────────────── */}
      {editOpen && (
        <EditPanel
          teacher={teacher}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            queryClient.invalidateQueries({ queryKey: ["teacher", teacherId] });
            queryClient.invalidateQueries({ queryKey: ["teachers"] });
            setEditOpen(false);
          }}
        />
      )}
    </PageWrapper>
  );
}

// ─── StatTile ─────────────────────────────────────────────────────────────────

function StatTile({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string | number; accent?: string }) {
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

// ─── AddModuleForm ────────────────────────────────────────────────────────────

function AddModuleForm({ programs, teacherId, assignedProgramIds, onDone, onCancel }: {
  programs: RecurringProgram[];
  teacherId: number;
  assignedProgramIds: Set<number>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation("ate");
  const unassigned = programs.filter((p) => !assignedProgramIds.has(p.id!));
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState<string | null>(null);

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function submit() {
    if (selected.size === 0) { setError(t("messages.selectProgram")); return; }
    setSaving(true);
    setError(null);
    try {
      await Promise.all(
        [...selected].map((programId) =>
          api.teacherPrograms.create({ teacher_id: teacherId, program_id: programId })
        )
      );
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("messages.errorSaving"));
      setSaving(false);
    }
  }

  return (
    <div className="p-4 rounded-[var(--radius-main)] border border-[var(--border)] bg-[var(--bg-elevated)]">
      <Stack gap={12}>
        <div className="flex items-center justify-between">
          <Text variant="small" weight={700} className="opacity-50 tracking-[0.15em]">{t("actions.assign")}</Text>
          {selected.size > 0 && (
            <Text variant="small" weight={700} className="text-[var(--accent-crimson)]">
              {t("labels.selectedCount", { count: selected.size })}
            </Text>
          )}
        </div>

        {unassigned.length === 0 ? (
          <Text variant="muted" className="italic">{t("messages.allProgramsAssigned")}</Text>
        ) : (
          <div className="flex flex-col gap-1.5 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
            {unassigned.map((p) => {
              const checked = selected.has(p.id!);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggle(p.id!)}
                  className="flex items-center gap-3 w-full p-3 rounded-xl border text-left transition-all duration-150"
                  style={{
                    borderColor: checked ? "var(--accent-crimson)" : "var(--border)",
                    background:  checked ? "color-mix(in srgb, var(--accent-crimson) 6%, transparent)" : "var(--bg-main)",
                  }}
                >
                  <div
                    className="w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-all duration-150"
                    style={{
                      borderColor: checked ? "var(--accent-crimson)" : "var(--border)",
                      background:  checked ? "var(--accent-crimson)" : "transparent",
                    }}
                  >
                    {checked && (
                      <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                        <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <Text weight={600} className="text-[13px] truncate leading-tight">{p.name}</Text>
                    <Text variant="muted" className="text-[11px] mt-0.5">{p.hours}h · /{p.recurrence_months}m</Text>
                  </div>
                  <Badge variant="outline" className="text-[9px] flex-shrink-0">{p.target_group}</Badge>
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <Text variant="muted" className="text-[var(--danger)] text-[12px]">{error}</Text>
        )}

        <div className="flex gap-2 justify-end pt-1">
          <Button variant="secondary" size="sm" onClick={onCancel}>{t("actions.cancel")}</Button>
          {unassigned.length > 0 && (
            <Button
              variant="primary"
              size="sm"
              onClick={submit}
              disabled={saving || selected.size === 0}
              leftIcon={saving ? <Loader2 size={12} className="animate-spin" /> : undefined}
            >
              {saving ? t("actions.processing") : t("actions.assign")}
            </Button>
          )}
        </div>
      </Stack>
    </div>
  );
}

// ─── EditPanel ────────────────────────────────────────────────────────────────

function EditPanel({ teacher, onClose, onSaved }: {
  teacher: { id?: number; name: string; email?: string; phone?: string; is_external: boolean; is_active: boolean };
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation("ate");
  const toast = useToast();
  const [name,       setName]       = useState(teacher.name);
  const [email,      setEmail]      = useState(teacher.email ?? "");
  const [phone,      setPhone]      = useState(teacher.phone ?? "");
  const [isExternal, setIsExternal] = useState(teacher.is_external);
  const [isActive,   setIsActive]   = useState(teacher.is_active);
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState<string | null>(null);

  async function save() {
    if (!name.trim()) { setError(t("messages.nameRequired")); return; }
    setSaving(true);
    setError(null);
    try {
      await api.teachers.update(teacher.id!, {
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        is_external: isExternal,
        is_active:   isActive,
      });
      toast.success(t("messages.profileUpdated"), {
        description: t("messages.profileUpdatedDesc", { name: name.trim() }),
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("messages.errorSaving"));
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
            <Text variant="small" weight={700} className="opacity-60 tracking-[0.15em] mb-1">{t("actions.editProfile")}</Text>
            <Heading level={3}>{teacher.name}</Heading>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X size={16} />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 p-8">
          <Stack gap={20}>
            <FormGroup label={`${t("labels.name")} *`}>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </FormGroup>

            <FormGroup label={t("labels.email")}>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("labels.emailExample")} />
            </FormGroup>

            <FormGroup label={t("labels.phone")}>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t("labels.phoneExample")} />
            </FormGroup>

            <div className="grid grid-cols-2 gap-3">
              <ToggleField
                label={t("status.external")}
                checked={isExternal}
                onChange={setIsExternal}
              />
              <ToggleField
                label={t("status.active")}
                checked={isActive}
                onChange={setIsActive}
                activeColor="var(--success)"
              />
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

// ─── ToggleField ──────────────────────────────────────────────────────────────

function ToggleField({ label, checked, onChange, activeColor = "var(--accent-crimson)" }: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  activeColor?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between p-3 px-4 rounded-[var(--radius-main)] border transition-all duration-200"
      style={{
        borderColor: checked ? activeColor + "40" : "var(--border)",
        background:  checked ? activeColor + "08" : "var(--bg-elevated)",
      }}
    >
      <Text weight={600} className="text-[12px] leading-tight" style={{ color: checked ? activeColor : "var(--text-muted)" }}>
        {label}
      </Text>
      <div
        className="relative ml-3 flex-shrink-0"
        style={{ width: 36, height: 20, borderRadius: 10, background: checked ? activeColor : "var(--border)", transition: "background 200ms" }}
      >
        <div
          className="absolute top-[3px] w-[14px] h-[14px] rounded-full bg-white shadow-sm"
          style={{ left: checked ? 19 : 3, transition: "left 200ms" }}
        />
      </div>
    </button>
  );
}
