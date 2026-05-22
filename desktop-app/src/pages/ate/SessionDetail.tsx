import React, { useMemo, useState } from "react";
import { normalize } from "../../utils/normalize";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays, Clock, RefreshCw,
  Loader2, Edit2, X, Users, Check,
  CheckCircle2, Upload, FileText, Eye, Trash2,
} from "lucide-react";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { FormGroup } from "../../components/layout/FormGroup";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { SearchableSelect } from "../../components/ui/SearchableSelect";
import { DateInput } from "../../components/ui/DateInput";
import ReturnButton from "../../components/ui/ReturnButton";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import { useToast } from "../../components/ui/toast-tsx";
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

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [searchAte, setSearchAte] = useState("");
  const [savingIds, setSavingIds] = useState<Set<number>>(new Set());
  const [isUploading, setIsUploading] = useState(false);
  const [viewingProof, setViewingProof] = useState<{ url: string; mime: string; name: string } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const { data: session, isLoading, isError } = useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => api.sessions.get(sessionId),
    enabled: !isNaN(sessionId),
  });

  const { data: programs    = [] } = useQuery({ queryKey: ["recurring-programs"],    queryFn: api.recurringPrograms.list });
  const { data: teachers    = [] } = useQuery({ queryKey: ["teachers"],               queryFn: api.teachers.list });
  const { data: employees   = [] } = useQuery({ queryKey: ["employees"],              queryFn: api.employees.list });
  const { data: attendances = [] } = useQuery({ queryKey: ["session-attendances"],    queryFn: api.sessionAttendances.list });
  const { data: allProofs   = [] } = useQuery({ queryKey: ["session-proofs"],         queryFn: api.sessionProofs.list });

  const sessionProofs = useMemo(() => allProofs.filter(p => p.session_id === sessionId), [allProofs, sessionId]);

  const program = useMemo(() => programs.find((p) => p.id === session?.program_id), [programs, session]);
  const teacher = useMemo(() => teachers.find((tc) => tc.id === session?.teacher_id), [teachers, session]);

  const sessionAttendances = useMemo(
    () => attendances.filter((a) => a.session_id === sessionId),
    [attendances, sessionId]
  );

  // Map: employee_id → attendance record
  const attendanceMap = useMemo(
    () => new Map(sessionAttendances.map((a) => [a.employee_id, a])),
    [sessionAttendances]
  );

  // Only ATEs enrolled in this session
  const ateEmployees = useMemo(
    () => employees.filter((e) => e.ate_status !== "none" && e.is_active && attendanceMap.has(e.id!)),
    [employees, attendanceMap]
  );

  const atePresent = ateEmployees.filter((e) => attendanceMap.get(e.id!)?.present === true);
  const ateAbsent  = ateEmployees.filter((e) => attendanceMap.get(e.id!)?.present === false);

  // Filter ATEs by search
  const filteredAtes = useMemo(() => {
    const q = normalize(searchAte);
    return ateEmployees.filter((e) =>
      !q || normalize(e.name).includes(q) || String(e.id).includes(q)
    );
  }, [ateEmployees, searchAte]);

  // ── toggle handlers ───────────────────────────────────────────────────────

  async function handleToggle(empId: number) {
    setSavingIds((prev) => new Set(prev).add(empId));
    try {
      const existing = attendanceMap.get(empId);
      if (!existing) {
        // none → present
        await api.sessionAttendances.create({ session_id: sessionId, employee_id: empId, present: true });
      } else if (existing.present) {
        // present → absent
        await api.sessionAttendances.update(existing.id!, { present: false } as any);
      } else {
        // absent → none
        await api.sessionAttendances.delete(existing.id!);
      }
      queryClient.invalidateQueries({ queryKey: ["session-attendances"] });
    } finally {
      setSavingIds((prev) => { const n = new Set(prev); n.delete(empId); return n; });
    }
  }

  async function handleSelectAll() {
    const toAdd    = filteredAtes.filter((e) => !attendanceMap.has(e.id!));
    const toUpdate = filteredAtes.filter((e) => attendanceMap.get(e.id!)?.present === false);
    if (toAdd.length === 0 && toUpdate.length === 0) return;
    const ids = new Set([...toAdd.map((e) => e.id!), ...toUpdate.map((e) => e.id!)]);
    setSavingIds((prev) => new Set([...prev, ...ids]));
    try {
      await Promise.all([
        ...toAdd.map((e) =>
          api.sessionAttendances.create({ session_id: sessionId, employee_id: e.id!, present: true })
        ),
        ...toUpdate.map((e) => {
          const att = attendanceMap.get(e.id!);
          return api.sessionAttendances.update(att!.id!, { present: true } as any);
        }),
      ]);
      queryClient.invalidateQueries({ queryKey: ["session-attendances"] });
    } finally {
      setSavingIds(new Set());
    }
  }

  async function handleDeselectAll() {
    const toRemove = filteredAtes.filter((e) => attendanceMap.has(e.id!));
    if (toRemove.length === 0) return;
    const ids = new Set(toRemove.map((e) => e.id!));
    setSavingIds((prev) => new Set([...prev, ...ids]));
    try {
      await Promise.all(toRemove.map((e) => {
        const existing = attendanceMap.get(e.id!);
        return api.sessionAttendances.delete(existing!.id!);
      }));
      queryClient.invalidateQueries({ queryKey: ["session-attendances"] });
    } finally {
      setSavingIds(new Set());
    }
  }

  async function handleMarkCompleted() {
    if (!session) return;
    await api.sessions.update(session.id!, {
      program_id: session.program_id,
      duration_minutes: session.duration_minutes,
      date: session.date,
      session_order: session.session_order,
      status: "completed"
    });
    queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
    queryClient.invalidateQueries({ queryKey: ["sessions"] });
  }

  async function handleDelete() {
    await api.sessions.delete(sessionId);
    queryClient.invalidateQueries({ queryKey: ["sessions"] });
    navigate("/ate/sessions");
  }

  async function handleUploadProof(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      await api.sessionProofs.upload(sessionId, file);
      queryClient.invalidateQueries({ queryKey: ["session-proofs"] });
    } catch (err) {
      console.error("Upload failed", err);
      alert(t("actions.saveError"));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDeleteProof(proofId: number) {
    await api.sessionProofs.delete(proofId);
    queryClient.invalidateQueries({ queryKey: ["session-proofs"] });
  }

  function openProof(proof: { file_path: string; mime_type?: string | null }) {
    const url = `http://localhost:3011/${proof.file_path.replace(/\\/g, "/")}`;
    const mime = proof.mime_type ?? "application/octet-stream";
    const name = proof.file_path.split("/").pop() ?? "document";
    setViewingProof({ url, mime, name });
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
        <Text variant="small" weight={700} className="opacity-60 tracking-[0.2em]">{t("actions.loading")}</Text>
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

  const allChecked = filteredAtes.length > 0 && filteredAtes.every((e) => attendanceMap.get(e.id!)?.present === true);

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

          {/* ── Primary — stats + ATE roster ────────────────────────────── */}
          <div className="w-full lg:flex-[14] h-full overflow-y-auto pr-4 custom-scrollbar">
            <Stack gap={16}>

              {/* Stats row */}
              <div className="grid grid-cols-4 gap-4">
                <StatTile icon={<Clock size={14} />}  label={t("labels.duration")}  value={fmtDuration(session.duration_minutes)} />
                <StatTile icon={<Users size={14} />}  label={t("labels.present")}   value={String(atePresent.length)}   accent="var(--success)" />
                <StatTile icon={<Users size={14} />}  label={t("labels.absent")}    value={String(ateAbsent.length)}    accent="var(--danger)" />
                <StatTile icon={<Users size={14} />}  label={t("labels.ates")}    value={String(ateEmployees.length)} accent="var(--accent-crimson)" />
              </div>

              {/* ATE Roster */}
              <Card theme="white" interactive={false} width="100%" height="fit-content">
                <div className="p-5 border-b border-[var(--border)] flex items-center justify-between gap-4">
                  <Heading level={3}>{t("labels.ateRoster")}</Heading>
                  <div className="flex items-center gap-3">
                    {ateEmployees.length > 0 && (
                      <Text variant="muted" className="font-mono text-[11px]">
                        {atePresent.length} {t("labels.present").toLowerCase()} · {ateAbsent.length} {t("labels.absent").toLowerCase()}
                      </Text>
                    )}
                    {filteredAtes.length > 0 && session.status !== "completed" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={allChecked ? handleDeselectAll : handleSelectAll}
                      >
                        {allChecked ? t("labels.deselectAll") : t("labels.selectAll")}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Search */}
                {ateEmployees.length > 4 && (
                  <div className="px-5 pt-4">
                    <Input
                      value={searchAte}
                      onChange={(e) => setSearchAte(e.target.value)}
                      placeholder={t("filters.searchTechnician")}
                      className="h-9 text-sm"
                    />
                  </div>
                )}

                {ateEmployees.length === 0 ? (
                  <div className="p-10 flex flex-col items-center gap-4 text-center">
                    <Users size={32} className="opacity-10" />
                    <Text variant="muted">{t("messages.noAtes")}</Text>
                  </div>
                ) : (
                  <div className="p-3 flex flex-wrap gap-2">
                    {filteredAtes.map((emp) => {
                      const att      = attendanceMap.get(emp.id!);
                      const ateState = !att ? "none" : att.present ? "present" : "absent";
                      const isSaving = savingIds.has(emp.id!);
                      const isLocked = session.status === "completed";

                      return (
                        <button
                          key={emp.id}
                          onClick={() => handleToggle(emp.id!)}
                          disabled={isSaving || isLocked}
                          className={`
                            flex items-center gap-2 px-3 py-2 rounded-lg
                            transition-all duration-200 text-left
                            ${ateState === "present" ? "bg-[var(--success)]/10 border border-[var(--success)]/25 hover:bg-[var(--success)]/15 cursor-pointer" : ""}
                            ${ateState === "absent"  ? "bg-[var(--danger)]/10  border border-[var(--danger)]/25  hover:bg-[var(--danger)]/15  cursor-pointer" : ""}
                            ${ateState === "none"    ? "bg-[var(--bg-elevated)] border border-[var(--border)] hover:bg-[var(--bg-hover)] cursor-pointer" : ""}
                            ${(isSaving || isLocked) ? "opacity-50 pointer-events-none" : ""}
                          `}
                        >
                          <div className={`
                            w-4 h-4 rounded flex items-center justify-center flex-shrink-0
                            transition-all duration-200 border
                            ${ateState === "present" ? "bg-[var(--success)] border-[var(--success)] text-white" : ""}
                            ${ateState === "absent"  ? "bg-[var(--danger)]  border-[var(--danger)]  text-white" : ""}
                            ${ateState === "none"    ? "bg-transparent border-[var(--border)]" : ""}
                          `}>
                            {isSaving ? (
                              <Loader2 size={10} className="animate-spin" />
                            ) : ateState === "present" ? (
                              <Check size={11} strokeWidth={3} />
                            ) : ateState === "absent" ? (
                              <X size={11} strokeWidth={3} />
                            ) : null}
                          </div>

                          <Text weight={600} className="text-[13px] leading-tight whitespace-nowrap">{emp.name}</Text>
                        </button>
                      );
                    })}

                    {filteredAtes.length === 0 && searchAte && (
                      <div className="py-8 text-center">
                        <Text variant="muted">{t("labels.noMatchesFound")}</Text>
                      </div>
                    )}
                  </div>
                )}
              </Card>

              {/* ── Proofs ──────────────────────────────────────────────── */}
              <Card theme="white" interactive={false} width="100%" height="fit-content">
                <div className="p-5 border-b border-[var(--border)] flex items-center justify-between gap-4">
                  <Heading level={3}>{t("labels.proofsDocuments")}</Heading>
                  <div className="flex items-center gap-3">
                    {sessionProofs.length > 0 && (
                      <Text variant="muted" className="font-mono text-[11px]">{t("labels.proofCount", { count: sessionProofs.length })}</Text>
                    )}
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/*,.pdf"
                      onChange={handleUploadProof}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={isUploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {isUploading ? t("actions.processing") : t("actions.upload")}
                    </Button>
                  </div>
                </div>

                {sessionProofs.length === 0 ? (
                  <div className="p-8 flex flex-col items-center gap-3 text-center">
                    <FileText size={28} className="opacity-10" />
                    <Text variant="muted" className="text-sm">{t("labels.noProofs")}</Text>
                  </div>
                ) : (
                  <div className="p-3 flex flex-col gap-2">
                    {sessionProofs.map((proof) => {
                      const filename = proof.file_path.split("/").pop() ?? "document";
                      const fileExt = filename.split(".").pop()?.toLowerCase() ?? "";
                      const isImage = proof.mime_type?.startsWith("image/") || ["png","jpg","jpeg","gif","webp","bmp"].includes(fileExt);
                      return (
                        <div key={proof.id} className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]">
                          <div className="w-8 h-8 rounded-lg bg-[var(--accent-crimson)]/10 text-[var(--accent-crimson)] flex items-center justify-center flex-shrink-0">
                            {isImage ? <Eye size={15} /> : <FileText size={15} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <Text weight={600} className="text-sm truncate">{filename}</Text>
                            <Text variant="muted" className="text-[10px] font-mono">{fmtDate(proof.uploaded_at, locale)}</Text>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => openProof(proof)} className="text-[var(--text-muted)] hover:text-[var(--accent-crimson)]">
                            <Eye size={14} />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDeleteProof(proof.id!)} className="text-[var(--text-muted)] hover:text-[var(--danger)]">
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

            </Stack>
          </div>

          {/* ── Secondary — session metadata ─────────────────────────────── */}
          <div className="w-full lg:flex-[5] h-full overflow-y-auto pr-2 custom-scrollbar">
            <Card theme="white" interactive={false} width="100%" height="fit-content">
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
                        {program?.name ?? <span className="opacity-60 italic">{t("messages.unknownProgram")}</span>}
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
            <Card theme="white" interactive={false} width="100%" height="fit-content" className="w-full lg:w-[200px]">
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

                {session.status !== "completed" && session.date < new Date().toISOString().slice(0, 10) && (
                  <button
                    onClick={handleMarkCompleted}
                    className="flex items-center gap-4 w-full p-3 px-4 rounded-xl transition-all duration-200 hover:bg-[var(--success)]/10 text-[var(--success)] whitespace-nowrap mt-2"
                  >
                    <div className="w-5 shrink-0 flex items-center justify-center">
                      <CheckCircle2 size={14} />
                    </div>
                    <span className="font-bold text-[12px] flex-1 text-left leading-tight">{t("actions.markAsDone")}</span>
                  </button>
                )}

                <button
                  onClick={() => setDeleteOpen(true)}
                  className="flex items-center gap-4 w-full p-3 px-4 rounded-xl transition-all duration-200 hover:bg-[var(--danger)]/10 text-[var(--danger)] whitespace-nowrap mt-2"
                >
                  <div className="w-5 shrink-0 flex items-center justify-center">
                    <Trash2 size={14} />
                  </div>
                  <span className="font-bold text-[12px] flex-1 text-left leading-tight">{t("actions.remove")}</span>
                </button>
              </div>
            </Card>
          </div>

        </div>
      </Stack>

      <DeleteConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title={t("messages.deleteSessionTitle")}
        description={t("messages.deleteSessionDesc")}
      />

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

      {/* ── Proof viewer ────────────────────────────────────────────────────── */}
      {viewingProof && (
        <ProofViewer proof={viewingProof} onClose={() => setViewingProof(null)} />
      )}
    </PageWrapper>
  );
}

// ─── StatTile ─────────────────────────────────────────────────────────────────

function StatTile({ icon, label, value, accent }: {
  icon: React.ReactNode; label: string; value: string; accent?: string;
}) {
  return (
    <Card theme="white" interactive={false} width="100%" height="fit-content">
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
      <Text variant="small" weight={700} className="opacity-60 tracking-[0.12em]">{label}</Text>
      <div>{children}</div>
    </div>
  );
}

// ─── ProofViewer ──────────────────────────────────────────────────────────────

function ProofViewer({ proof, onClose }: {
  proof: { url: string; mime: string; name: string };
  onClose: () => void;
}) {
  const { t } = useTranslation("ate");
  const ext     = proof.name.split(".").pop()?.toLowerCase() ?? "";
  const isImage = proof.mime.startsWith("image/") || ["png","jpg","jpeg","gif","webp","bmp"].includes(ext);
  const isPdf   = proof.mime === "application/pdf" || ext === "pdf";

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        style={{ animation: "panelBackdropIn 200ms ease-out" }}
      />
      <div
        className="fixed inset-0 z-50 flex flex-col"
        style={{ margin: "32px", animation: "proofViewerIn 260ms cubic-bezier(0.22,1,0.36,1)" }}
      >
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3 bg-[var(--bg-main)] border border-[var(--border)] rounded-t-2xl">
          <Text weight={600} className="text-sm truncate max-w-[60%]">{proof.name}</Text>
          <div className="flex items-center gap-2">
            <a
              href={proof.url}
              download={proof.name}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] font-bold bg-[var(--bg-elevated)] border border-[var(--border)] hover:bg-[var(--bg-hover)] transition-colors"
            >
              <Upload size={12} className="rotate-180" /> {t("actions.download")}
            </a>
            <Button variant="ghost" size="sm" onClick={onClose}><X size={16} /></Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 bg-[var(--bg-elevated)] border-x border-b border-[var(--border)] rounded-b-2xl overflow-hidden flex items-center justify-center">
          {isImage && (
            <img
              src={proof.url}
              alt={proof.name}
              className="max-w-full max-h-full object-contain"
            />
          )}
          {isPdf && (
            <iframe
              src={proof.url}
              title={proof.name}
              className="w-full h-full border-0"
            />
          )}
          {!isImage && !isPdf && (
            <div className="flex flex-col items-center gap-4 text-center p-10">
              <FileText size={48} className="opacity-40" />
              <Text variant="muted">{t("labels.previewUnavailable")}</Text>
              <a
                href={proof.url}
                download={proof.name}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-bold bg-[var(--accent-crimson)] text-white hover:opacity-90 transition-opacity"
              >
                <Upload size={14} className="rotate-180" /> {t("actions.downloadFile")}
              </a>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes proofViewerIn { from { opacity: 0; transform: scale(0.97); } to { opacity: 1; transform: scale(1); } }
      `}</style>
    </>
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
  const toast = useToast();
  const { data: allSessions = [] } = useQuery({ queryKey: ["sessions"], queryFn: api.sessions.list });
  const [programId, setProgramId] = useState<string | number>(session.program_id);
  const [teacherId, setTeacherId] = useState<string | number>(session.teacher_id ?? "");
  const [date,      setDate]      = useState(session.date);
  const [duration,  setDuration]  = useState(String(session.duration_minutes));
  const [status,    setStatus]    = useState<string | number>(session.status);
  const [order,     setOrder]     = useState(String(session.session_order));
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const isPast = date < today;
  const statusOptions = isPast
    ? [
        { value: "completed", label: t("status.completed") },
        { value: "cancelled", label: t("status.cancelled") },
      ]
    : [{ value: "scheduled", label: t("status.scheduled") }];

  function handleDateChange(d: string) {
    setDate(d);
    const nowPast = d < today;
    if (nowPast && status === "scheduled") setStatus("completed");
    if (!nowPast && status !== "scheduled") setStatus("scheduled");
  }

  async function save() {
    const durationNum = Number(duration) || 60;
    const MAX = 360;

    if (durationNum > MAX) {
      toast.error(t("errors.sessionTooLong"), { description: t("errors.sessionTooLongDesc") });
      return;
    }

    if (teacherId) {
      const sameDayOthers = allSessions.filter(s => s.teacher_id === Number(teacherId) && s.date === date && s.id !== session.id);
      const alreadyMinutes = sameDayOthers.reduce((sum, s) => sum + s.duration_minutes, 0);
      if (alreadyMinutes + durationNum > MAX) {
        const remaining = MAX - alreadyMinutes;
        toast.error(t("errors.teacherDailyLimit"), { description: t("errors.teacherDailyLimitDesc", { remaining: Math.floor(remaining / 60) + "h" + (remaining % 60 > 0 ? String(remaining % 60).padStart(2, "0") : "") }) });
        return;
      }
    }

    setSaving(true);
    setError(null);
    try {
      await api.sessions.update(session.id!, {
        program_id:       Number(programId),
        teacher_id:       teacherId ? Number(teacherId) : undefined,
        date,
        duration_minutes: durationNum,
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
            <Text variant="small" weight={700} className="opacity-60 tracking-[0.15em] mb-1">{t("actions.modify")}</Text>
            <Heading level={3}>{t("labels.session")} #{session.session_order}</Heading>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}><X size={16} /></Button>
        </div>

        {/* Body */}
        <div className="flex-1 p-8">
          <Stack gap={20}>
            <FormGroup label={`${t("labels.trainingModule")} *`}>
              <SearchableSelect
                value={programId}
                onChange={setProgramId}
                options={programs.map((p) => ({ value: p.id!, label: p.name }))}
              />
            </FormGroup>

            <FormGroup label={t("labels.instructor")}>
              <SearchableSelect
                value={teacherId}
                onChange={setTeacherId}
                placeholder={`— ${t("labels.none")} —`}
                options={teachers.map((tc) => ({ value: tc.id!, label: tc.name }))}
              />
            </FormGroup>

            <div className="grid grid-cols-2 gap-4">
              <FormGroup label={t("labels.date")}>
                <DateInput value={date} onChange={handleDateChange} />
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
                  options={statusOptions}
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
