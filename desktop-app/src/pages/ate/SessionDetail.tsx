import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, CalendarDays, Clock, User, RefreshCw,
  Loader2, Edit2, X, Check, Users,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";

import { useTranslation } from "l_i18n";

// ─── constants ────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  scheduled:  { label: "Planifiée",  color: "#f59e0b", bg: "#fffbeb", border: "#fcd34d" },
  completed:  { label: "Terminée",   color: "#22c55e", bg: "#f0fdf4", border: "#bbf7d0" },
  cancelled:  { label: "Annulée",    color: "#ef4444", bg: "#fef2f2", border: "#fecaca" },
};

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string, locale: string = "fr-FR") {
  return new Date(iso).toLocaleDateString(locale, { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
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

  const { data: session, isLoading, isError } = useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => api.sessions.get(sessionId),
    enabled: !isNaN(sessionId),
  });

  const { data: programs = [] } = useQuery({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list });
  const { data: teachers = [] }  = useQuery({ queryKey: ["teachers"],           queryFn: api.teachers.list });
  const { data: employees = [] } = useQuery({ queryKey: ["employees"],           queryFn: api.employees.list });
  const { data: attendances = [] } = useQuery({ queryKey: ["session-attendances"], queryFn: api.sessionAttendances.list });

  const program = useMemo(() => programs.find((p) => p.id === session?.program_id), [programs, session]);
  const teacher = useMemo(() => teachers.find((t) => t.id === session?.teacher_id), [teachers, session]);

  const sessionAttendances = useMemo(
    () => attendances.filter((a) => a.session_id === sessionId),
    [attendances, sessionId]
  );

  const employeeMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const present  = sessionAttendances.filter((a) => a.present);
  const absent   = sessionAttendances.filter((a) => !a.present);

  if (isNaN(sessionId)) {
    return <ErrorView msg={t("messages.invalidId")} onBack={() => navigate("/ate/sessions")} />;
  }

  if (isLoading) {
    return (
      <div style={{ height: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <Loader2 className="animate-spin" size={28} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.2em", color: T.muted }}>{t("actions.loading")}</span>
      </div>
    );
  }

  if (isError || !session) {
    return <ErrorView msg={t("messages.sessionNotFound")} onBack={() => navigate("/ate/sessions")} />;
  }

  const LOC_STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
    scheduled:  { ...STATUS_CFG.scheduled, label: t("status.scheduled") },
    completed:  { ...STATUS_CFG.completed, label: t("status.completed") },
    cancelled:  { ...STATUS_CFG.cancelled, label: t("status.cancelled") },
  };

  const cfg = LOC_STATUS_CFG[session.status] ?? LOC_STATUS_CFG["scheduled"];

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* Back */}
      <button
        onClick={() => navigate("/ate/sessions")}
        style={{
          display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 28,
          background: "none", border: "none", cursor: "pointer",
          fontFamily: mono, fontSize: 10, fontWeight: 700,
          textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted, padding: 0,
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = T.ink)}
        onMouseLeave={(e) => (e.currentTarget.style.color = T.muted)}
      >
        <ArrowLeft size={13} /> {t("ledgerTitle")}
      </button>

      {/* ── Hero card ─────────────────────────────────────────────────────── */}
      <div style={{
        background: T.surface, border: `1px solid ${T.border}`,
        borderRadius: 24, overflow: "hidden", marginBottom: 20,
        boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
      }}>
        <div style={{ height: 4, background: cfg.color }} />
        <div style={{ padding: "36px 40px", display: "flex", alignItems: "flex-start", justifyBetween: "space-between", gap: 32 }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 24 }}>
            {/* Icon */}
            <div style={{
              width: 80, height: 80, borderRadius: 22, flexShrink: 0,
              background: "rgba(228,36,28,0.07)", color: T.primary,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <CalendarDays size={34} />
            </div>

            <div>
              {/* Status + order */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span style={{
                  padding: "3px 10px", borderRadius: 6,
                  background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
                  fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", fontFamily: mono,
                }}>
                  {cfg.label}
                </span>
                <span style={{
                  padding: "3px 10px", borderRadius: 6,
                  background: "rgba(0,0,0,0.04)", color: T.muted,
                  border: `1px solid ${T.border}`,
                  fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", fontFamily: mono,
                }}>
                  {t("labels.session")} #{session.session_order}
                </span>
              </div>

              {/* Date */}
              <h1 style={{ fontFamily: serif, fontSize: 44, fontWeight: 400, margin: "0 0 10px", lineHeight: 1, color: T.ink }}>
                {fmtDate(session.date, language === "fr" ? "fr-FR" : "en-US")}
              </h1>

              {/* Module */}
              {program && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15, color: T.ink2 }}>
                  <RefreshCw size={14} style={{ color: T.muted }} />
                  {program.name}
                </div>
              )}
            </div>
          </div>

          {/* Right — edit */}
          <button
            onClick={() => setEditOpen(true)}
            style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "10px 20px", borderRadius: 12,
              background: T.ink, color: "#fff",
              border: "none", cursor: "pointer",
              fontFamily: mono, fontSize: 10, fontWeight: 700,
              textTransform: "uppercase", letterSpacing: "0.1em", flexShrink: 0,
            }}
          >
            <Edit2 size={13} /> {t("actions.modify")}
          </button>
        </div>
      </div>

      {/* ── Stats row ─────────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 32 }}>
        <StatTile icon={<Clock size={14} />}       label={t("labels.duration")}        value={fmtDuration(session.duration_minutes)} accent={T.primary} />
        <StatTile icon={<User size={14} />}         label={t("labels.instructor")}    value={teacher?.name ?? "—"}                   accent="#3b82f6"  />
        <StatTile icon={<Users size={14} />}        label={t("labels.present")}     value={String(present.length)}                  accent="#22c55e"  />
        <StatTile icon={<Users size={14} />}        label={t("labels.absent")}      value={String(absent.length)}                   accent="#ef4444"  />
      </div>

      {/* ── Attendance ────────────────────────────────────────────────────── */}
      {sessionAttendances.length > 0 && (
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20, overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}>
          <div style={{ padding: "20px 24px", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 10 }}>
            <Users size={16} style={{ color: T.primary }} />
            <span style={{ fontFamily: serif, fontSize: 18, color: T.ink }}>{t("labels.attendance")}</span>
            <span style={{ marginLeft: "auto", fontFamily: mono, fontSize: 10, color: T.muted }}>
              {present.length} {t("labels.present").toLowerCase()}{present.length !== 1 ? (language === "fr" ? "s" : "s") : ""} · {absent.length} {t("labels.absent").toLowerCase()}{absent.length !== 1 ? (language === "fr" ? "s" : "s") : ""}
            </span>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "rgba(0,0,0,0.015)", borderBottom: `1px solid ${T.border}` }}>
                <th style={TH}>{t("labels.employee")}</th>
                <th style={TH}>{t("labels.status")}</th>
              </tr>
            </thead>
            <tbody>
              {sessionAttendances.map((a, idx) => {
                const emp = employeeMap.get(a.employee_id);
                return (
                  <tr key={a.id} style={{ borderBottom: idx < sessionAttendances.length - 1 ? `1px solid ${T.border}` : "none" }}>
                    <td style={{ padding: "12px 20px" }}>
                      {emp ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(228,36,28,0.08)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 11, flexShrink: 0 }}>
                            {emp.name.charAt(0)}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: T.ink }}>{emp.name}</div>
                            <div style={{ fontSize: 10, fontFamily: mono, color: T.muted }}>#{String(emp.id).padStart(4, "0")}</div>
                          </div>
                        </div>
                      ) : (
                        <span style={{ fontSize: 13, color: T.muted, fontFamily: mono }}>Emp. #{a.employee_id}</span>
                      )}
                    </td>
                    <td style={{ padding: "12px 20px" }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center",
                        padding: "3px 10px", borderRadius: 7,
                        background: a.present ? "#f0fdf4" : "#fef2f2",
                        color: a.present ? "#22c55e" : "#ef4444",
                        border: `1px solid ${a.present ? "#bbf7d0" : "#fecaca"}`,
                        fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em",
                      }}>
                        {a.present ? t("labels.present") : t("labels.absent")}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Edit panel ────────────────────────────────────────────────────── */}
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

      <style>{`
        @keyframes panelSlideIn    { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes panelBackdropIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}

// ─── edit panel ───────────────────────────────────────────────────────────────

const EditPanel: React.FC<{
  session: { id?: number; program_id: number; teacher_id?: number; date: string; duration_minutes: number; status: string; session_order: number };
  programs: { id?: number; name: string }[];
  teachers: { id?: number; name: string; is_active: boolean }[];
  onClose: () => void;
  onSaved: () => void;
}> = ({ session, programs, teachers, onClose, onSaved }) => {
  const { t } = useTranslation("ate");
  const [programId, setProgramId] = useState(String(session.program_id));
  const [teacherId, setTeacherId] = useState(session.teacher_id ? String(session.teacher_id) : "");
  const [date, setDate]           = useState(session.date);
  const [duration, setDuration]   = useState(String(session.duration_minutes));
  const [status, setStatus]       = useState(session.status);
  const [order, setOrder]         = useState(String(session.session_order));
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState<string | null>(null);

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
      setError(e instanceof Error ? e.message : t("messages.saveError"));
      setSaving(false);
    }
  }

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 40, background: "rgba(0,0,0,0.25)", backdropFilter: "blur(2px)", animation: "panelBackdropIn 200ms ease-out" }} />
      <div style={{
        position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 50,
        width: "min(480px, 92vw)", background: T.bg,
        borderLeft: `1px solid ${T.border}`,
        boxShadow: "-16px 0 64px rgba(0,0,0,0.12)",
        overflowY: "auto",
        animation: "panelSlideIn 280ms cubic-bezier(0.22,1,0.36,1)",
        display: "flex", flexDirection: "column",
      }}>
        <div style={{ padding: "28px 32px 24px", borderBottom: `1px solid ${T.border}`, position: "sticky", top: 0, zIndex: 1, background: T.bg }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>{t("actions.modify")}</div>
              <h3 style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, margin: 0, color: T.ink }}>{t("labels.session")} #{session.session_order}</h3>
            </div>
            <button onClick={onClose} style={{ width: 36, height: 36, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 20, flex: 1 }}>
          <FieldLabel label={`${t("labels.trainingModule")} *`}>
            <select value={programId} onChange={(e) => setProgramId(e.target.value)} style={selectStyle}>
              {programs.map((p) => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
            </select>
          </FieldLabel>

          <FieldLabel label={t("labels.instructor")}>
            <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} style={selectStyle}>
              <option value="">— {t("labels.none")} —</option>
              {teachers.map((t) => <option key={t.id} value={String(t.id)}>{t.name}</option>)}
            </select>
          </FieldLabel>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <FieldLabel label={t("labels.date")}>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
            </FieldLabel>
            <FieldLabel label={`${t("labels.duration")} (min)`}>
              <input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} min={1} style={inputStyle} />
            </FieldLabel>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <FieldLabel label={t("labels.status")}>
              <select value={status} onChange={(e) => setStatus(e.target.value)} style={selectStyle}>
                <option value="scheduled">{t("status.scheduled")}</option>
                <option value="completed">{t("status.completed")}</option>
                <option value="cancelled">{t("status.cancelled")}</option>
              </select>
            </FieldLabel>
            <FieldLabel label={t("labels.order")}>
              <input type="number" value={order} onChange={(e) => setOrder(e.target.value)} min={1} style={inputStyle} />
            </FieldLabel>
          </div>

          {error && (
            <div style={{ fontSize: 12, color: "#ef4444", padding: "10px 14px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca" }}>{error}</div>
          )}
        </div>

        <div style={{ padding: "20px 32px", borderTop: `1px solid ${T.border}`, display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ padding: "10px 20px", borderRadius: 10, border: `1px solid ${T.border}`, background: "transparent", cursor: "pointer", fontSize: 13, color: T.muted }}>{t("actions.cancel")}</button>
          <button onClick={save} disabled={saving} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 24px", borderRadius: 10, background: T.ink, color: "#fff", border: "none", cursor: saving ? "not-allowed" : "pointer", fontSize: 13, fontWeight: 600, opacity: saving ? 0.7 : 1 }}>
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            {t("actions.save")}
          </button>
        </div>
      </div>
    </>
  );
};

// ─── sub-components ───────────────────────────────────────────────────────────

const TH: React.CSSProperties = {
  padding: "11px 20px",
  fontSize: 10, fontWeight: 800, textTransform: "uppercase",
  letterSpacing: "0.12em", color: T.muted, textAlign: "left",
};

const StatTile: React.FC<{ icon: React.ReactNode; label: string; value: string; accent?: string }> = ({ icon, label, value, accent }) => (
  <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16, padding: "20px 24px", boxShadow: "0 2px 8px rgba(0,0,0,0.02)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10, color: accent || T.muted }}>
      {icon}
      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: T.muted }}>{label}</span>
    </div>
    <div style={{ fontFamily: serif, fontSize: 22, lineHeight: 1, color: accent || T.ink }}>{value}</div>
  </div>
);

const FieldLabel: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted }}>{label}</span>
    {children}
  </label>
);

const ErrorView: React.FC<{ msg: string; onBack: () => void }> = ({ msg, onBack }) => {
  const { t } = useTranslation("ate");
  return (
    <div style={{ padding: "80px 40px", textAlign: "center" }}>
      <h2 style={{ fontFamily: serif, fontSize: 32, color: T.primary, margin: "0 0 16px" }}>{msg}</h2>
      <button onClick={onBack} style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", fontFamily: mono, fontSize: 11, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>
        <ArrowLeft size={13} /> {t("actions.back")}
      </button>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "10px 12px", borderRadius: 10,
  border: `1px solid ${T.border}`, fontFamily: sans,
  fontSize: 14, color: T.ink, background: "#fff", outline: "none",
  boxSizing: "border-box",
};

const selectStyle: React.CSSProperties = { ...inputStyle, cursor: "pointer", appearance: "none" };
