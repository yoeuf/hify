import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Mail, Phone, RefreshCw, CalendarDays,
  Loader2, UserCheck, Edit2, X, Check, Plus,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import type { Session, RecurringProgram, TeacherProgram } from "@hify/shared";

// ─── constants ───────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  scheduled:  { label: "Planifiée",  color: "#f59e0b", bg: "#fffbeb", border: "#fcd34d" },
  completed:  { label: "Terminée",   color: "#22c55e", bg: "#f0fdf4", border: "#bbf7d0" },
  cancelled:  { label: "Annulée",    color: "#ef4444", bg: "#fef2f2", border: "#fecaca" },
};

// ─── helpers ─────────────────────────────────────────────────────────────────

function fmtDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${m > 0 ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function TeacherProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const teacherId = Number(id);

  const [editOpen, setEditOpen] = useState(false);
  const [addModuleOpen, setAddModuleOpen] = useState(false);

  const { data: teacher, isLoading, isError } = useQuery({
    queryKey: ["teacher", teacherId],
    queryFn: () => api.teachers.get(teacherId),
    enabled: !isNaN(teacherId),
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ["sessions"],
    queryFn: api.sessions.list,
  });

  const { data: programs = [] } = useQuery({
    queryKey: ["recurring-programs"],
    queryFn: api.recurringPrograms.list,
  });

  const { data: allAssignments = [] } = useQuery({
    queryKey: ["teacher-programs"],
    queryFn: api.teacherPrograms.list,
  });

  const programMap = useMemo(
    () => new Map(programs.map((p) => [p.id, p])),
    [programs]
  );

  // Assignments that belong to this teacher (from the junction table)
  const myAssignments = useMemo(
    () => allAssignments.filter((a) => a.teacher_id === teacherId),
    [allAssignments, teacherId]
  );

  const assignedPrograms = useMemo(
    () =>
      myAssignments
        .map((a) => programMap.get(a.program_id))
        .filter(Boolean) as RecurringProgram[],
    [myAssignments, programMap]
  );

  const teacherSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.teacher_id === teacherId)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [sessions, teacherId]
  );

  const recentSessions = teacherSessions.slice(0, 10);

  // ── loading / error states ────────────────────────────────────────────────

  if (isNaN(teacherId)) {
    return <ErrorPage msg="Identifiant invalide." onBack={() => navigate("/ate/teachers")} />;
  }

  if (isLoading) {
    return (
      <div style={{ height: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <Loader2 className="animate-spin" size={28} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.2em", color: T.muted }}>
          Chargement du profil…
        </span>
      </div>
    );
  }

  if (isError || !teacher) {
    return <ErrorPage msg="Formateur introuvable." onBack={() => navigate("/ate/teachers")} />;
  }

  const isExt = teacher.is_external;
  const typeColor  = isExt ? "#f59e0b" : "#3b82f6";
  const typeAvatar = isExt ? "#fef3c7" : "#dbeafe";
  const typeBorder = isExt ? "#fcd34d" : "#93c5fd";
  const typeLabel  = isExt ? "Externe" : "Interne";

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* Back */}
      <button
        onClick={() => navigate("/ate/teachers")}
        style={{
          display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 28,
          background: "none", border: "none", cursor: "pointer",
          fontFamily: mono, fontSize: 10, fontWeight: 700,
          textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted, padding: 0,
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = T.ink)}
        onMouseLeave={(e) => (e.currentTarget.style.color = T.muted)}
      >
        <ArrowLeft size={13} /> Formateurs
      </button>

      {/* ── Hero card ─────────────────────────────────────────────────────── */}
      <div style={{
        background: T.surface, border: `1px solid ${T.border}`,
        borderRadius: 24, overflow: "hidden", marginBottom: 20,
        boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
      }}>
        <div style={{ height: 4, background: typeColor }} />
        <div style={{ padding: "36px 40px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 32 }}>
          {/* Left */}
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <div style={{
              width: 88, height: 88, borderRadius: 24, flexShrink: 0,
              background: typeAvatar, color: typeColor,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 34, fontWeight: 800, fontFamily: serif,
              border: `2px solid ${typeBorder}`,
            }}>
              {teacher.name.charAt(0)}
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span style={{
                  padding: "3px 10px", borderRadius: 6,
                  background: typeAvatar, color: typeColor, border: `1px solid ${typeBorder}`,
                  fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", fontFamily: mono,
                }}>
                  {typeLabel}
                </span>
                <span style={{
                  padding: "3px 10px", borderRadius: 6,
                  background: teacher.is_active ? "#f0fdf4" : "#f9fafb",
                  color: teacher.is_active ? "#22c55e" : T.muted,
                  border: `1px solid ${teacher.is_active ? "#bbf7d0" : T.border}`,
                  fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", fontFamily: mono,
                }}>
                  {teacher.is_active ? "Actif" : "Inactif"}
                </span>
              </div>

              <h1 style={{ fontFamily: serif, fontSize: 52, fontWeight: 400, margin: "0 0 8px", lineHeight: 0.95, color: T.ink }}>
                {teacher.name}
              </h1>

              <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
                {teacher.email && (
                  <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 14, color: T.ink2 }}>
                    <Mail size={13} style={{ color: T.muted }} /> {teacher.email}
                  </div>
                )}
                {teacher.phone && (
                  <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 14, color: T.ink2 }}>
                    <Phone size={13} style={{ color: T.muted }} /> {teacher.phone}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right — actions */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 }}>
            <div style={{ fontFamily: mono, fontSize: 11, color: T.muted, letterSpacing: "0.2em", textTransform: "uppercase", padding: "8px 16px", background: "rgba(0,0,0,0.02)", borderRadius: 8, border: `1px solid ${T.border}` }}>
              TCH-{String(teacher.id).padStart(4, "0")}
            </div>
            <button
              onClick={() => setEditOpen(true)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "10px 20px", borderRadius: 12,
                background: T.ink, color: "#fff",
                border: "none", cursor: "pointer",
                fontFamily: mono, fontSize: 10, fontWeight: 700,
                textTransform: "uppercase", letterSpacing: "0.1em",
              }}
            >
              <Edit2 size={13} /> Modifier le profil
            </button>
          </div>
        </div>
      </div>

      {/* ── Stats row ─────────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 32 }}>
        <StatTile icon={<RefreshCw size={14} />} label="Modules assignés" value={String(assignedPrograms.length)} accent={T.primary} />
        <StatTile icon={<CalendarDays size={14} />} label="Sessions totales" value={String(teacherSessions.length)} accent={typeColor} />
        <StatTile icon={<UserCheck size={14} />} label="Statut" value={teacher.is_active ? "Actif" : "Inactif"} accent={teacher.is_active ? "#22c55e" : T.muted} />
      </div>

      {/* ── Content grid ──────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 28 }}>

        {/* Modules section */}
        <div>
          <SectionTitle icon={<RefreshCw size={16} />} title="Modules assignés" />

          {assignedPrograms.length === 0 && !addModuleOpen ? (
            <div style={{ padding: "40px 20px", textAlign: "center", border: `1px dashed ${T.border}`, borderRadius: 14, marginBottom: 16 }}>
              <RefreshCw size={28} style={{ color: T.muted, opacity: 0.2, margin: "0 auto 12px" }} />
              <p style={{ fontFamily: serif, fontSize: 16, color: T.muted, margin: 0 }}>Aucun module assigné</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
              {assignedPrograms.map((p) => {
                const assignment = myAssignments.find((a) => a.program_id === p.id)!;
                return (
                  <ProgramRow
                    key={p.id}
                    program={p}
                    sessionCount={teacherSessions.filter((s) => s.program_id === p.id).length}
                    onRemove={async () => {
                      await api.teacherPrograms.delete(assignment.id!);
                      queryClient.invalidateQueries({ queryKey: ["teacher-programs"] });
                    }}
                  />
                );
              })}
            </div>
          )}

          {addModuleOpen ? (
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
          ) : (
            <button
              onClick={() => setAddModuleOpen(true)}
              style={{
                display: "flex", alignItems: "center", gap: 8, width: "100%",
                padding: "11px 16px", borderRadius: 12,
                border: `1.5px dashed ${T.border}`, background: "transparent",
                cursor: "pointer", color: T.muted, fontSize: 13, fontWeight: 500,
                transition: "border-color 150ms, color 150ms",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = T.primary; e.currentTarget.style.color = T.primary; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.muted; }}
            >
              <Plus size={14} /> Assigner un module
            </button>
          )}
        </div>

        {/* Sessions section */}
        <div>
          <SectionTitle icon={<CalendarDays size={16} />} title="Sessions récentes" />

          {recentSessions.length === 0 ? (
            <div style={{ padding: "40px 20px", textAlign: "center", border: `1px dashed ${T.border}`, borderRadius: 14 }}>
              <CalendarDays size={28} style={{ color: T.muted, opacity: 0.2, margin: "0 auto 12px" }} />
              <p style={{ fontFamily: serif, fontSize: 16, color: T.muted, margin: 0 }}>Aucune session enregistrée</p>
            </div>
          ) : (
            <div style={{ border: `1px solid ${T.border}`, borderRadius: 16, overflow: "hidden" }}>
              {recentSessions.map((s, i) => {
                const prog = programMap.get(s.program_id);
                const cfg = STATUS_CFG[s.status] ?? STATUS_CFG["scheduled"];
                return (
                  <div
                    key={s.id}
                    style={{
                      display: "flex", alignItems: "center", gap: 14, padding: "14px 18px",
                      borderBottom: i < recentSessions.length - 1 ? `1px solid ${T.border}` : "none",
                      background: i % 2 === 0 ? "transparent" : "rgba(0,0,0,0.01)",
                    }}
                  >
                    <div style={{ flexShrink: 0, textAlign: "center", minWidth: 48 }}>
                      <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: T.ink }}>
                        {new Date(s.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}
                      </div>
                      <div style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>
                        {new Date(s.date).getFullYear()}
                      </div>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {prog?.name ?? <span style={{ color: T.muted, fontStyle: "italic" }}>Programme inconnu</span>}
                      </div>
                      <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>
                        {fmtDuration(s.duration_minutes)} · Session #{s.session_order}
                      </div>
                    </div>

                    <span style={{
                      fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em",
                      padding: "3px 9px", borderRadius: 6,
                      background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
                    }}>
                      {cfg.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Edit panel ────────────────────────────────────────────────────── */}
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

      <style>{`
        @keyframes panelSlideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes panelBackdropIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}

// ─── add module form ─────────────────────────────────────────────────────────

const AddModuleForm: React.FC<{
  programs: RecurringProgram[];
  teacherId: number;
  assignedProgramIds: Set<number>;
  onDone: () => void;
  onCancel: () => void;
}> = ({ programs, teacherId, assignedProgramIds, onDone, onCancel }) => {
  const unassigned = programs.filter((p) => !assignedProgramIds.has(p.id!));
  const [programId, setProgramId] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!programId) { setError("Sélectionnez un programme."); return; }
    setSaving(true);
    setError(null);
    try {
      await api.teacherPrograms.create({
        teacher_id: teacherId,
        program_id: Number(programId),
      });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de l'assignation.");
      setSaving(false);
    }
  }

  return (
    <div style={{ padding: 20, borderRadius: 14, border: `1px solid ${T.border}`, background: T.surface }}>
      <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 14 }}>
        Assigner un module
      </div>

      {unassigned.length === 0 ? (
        <p style={{ fontSize: 13, color: T.muted, margin: "0 0 12px", fontStyle: "italic" }}>
          Tous les programmes sont déjà assignés à ce formateur.
        </p>
      ) : (
        <label style={{ display: "block", fontSize: 12, color: T.muted, fontWeight: 600, marginBottom: 14 }}>
          Programme
          <select
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
            style={{ display: "block", marginTop: 4, width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontFamily: sans, fontSize: 13, color: T.ink, background: "#fff", outline: "none" }}
          >
            <option value="">— Choisir un programme —</option>
            {unassigned.map((p) => (
              <option key={p.id} value={String(p.id)}>{p.name}</option>
            ))}
          </select>
        </label>
      )}

      {error && <div style={{ fontSize: 12, color: "#ef4444", marginBottom: 12 }}>{error}</div>}

      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button onClick={onCancel} style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${T.border}`, background: "transparent", cursor: "pointer", fontSize: 12, color: T.muted }}>
          Annuler
        </button>
        {unassigned.length > 0 && (
          <button
            onClick={submit}
            disabled={saving}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "8px 16px", borderRadius: 8,
              background: T.ink, color: "#fff", border: "none",
              cursor: saving ? "not-allowed" : "pointer",
              fontSize: 12, fontWeight: 600, opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
            Assigner
          </button>
        )}
      </div>
    </div>
  );
};

// ─── edit panel ───────────────────────────────────────────────────────────────

const EditPanel: React.FC<{
  teacher: { id?: number; name: string; email?: string; phone?: string; is_external: boolean; is_active: boolean };
  onClose: () => void;
  onSaved: () => void;
}> = ({ teacher, onClose, onSaved }) => {
  const [name, setName] = useState(teacher.name);
  const [email, setEmail] = useState(teacher.email ?? "");
  const [phone, setPhone] = useState(teacher.phone ?? "");
  const [isExternal, setIsExternal] = useState(teacher.is_external);
  const [isActive, setIsActive] = useState(teacher.is_active);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!name.trim()) { setError("Le nom est requis."); return; }
    setSaving(true);
    setError(null);
    try {
      await api.teachers.update(teacher.id!, {
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        is_external: isExternal,
        is_active: isActive,
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de la sauvegarde.");
      setSaving(false);
    }
  }

  return (
    <>
      <div
        onClick={onClose}
        style={{ position: "fixed", inset: 0, zIndex: 40, background: "rgba(0,0,0,0.25)", backdropFilter: "blur(2px)", animation: "panelBackdropIn 200ms ease-out" }}
      />
      <div style={{
        position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 50,
        width: "min(480px, 92vw)", background: T.bg,
        borderLeft: `1px solid ${T.border}`,
        boxShadow: "-16px 0 64px rgba(0,0,0,0.12)",
        overflowY: "auto", animation: "panelSlideIn 280ms cubic-bezier(0.22,1,0.36,1)",
        display: "flex", flexDirection: "column",
      }}>
        {/* Panel header */}
        <div style={{ padding: "28px 32px 24px", borderBottom: `1px solid ${T.border}`, position: "sticky", top: 0, zIndex: 1, background: T.bg }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>
                Modifier le profil
              </div>
              <h3 style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, margin: 0, color: T.ink }}>
                {teacher.name}
              </h3>
            </div>
            <button onClick={onClose} style={{ width: 36, height: 36, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 20, flex: 1 }}>
          <Field label="Nom complet *">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={inputStyle}
            />
          </Field>

          <Field label="Adresse e-mail">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="exemple@mail.com"
              style={inputStyle}
            />
          </Field>

          <Field label="Téléphone">
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+213 …"
              style={inputStyle}
            />
          </Field>

          {/* Toggle row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <ToggleField
              label="Formateur externe"
              checked={isExternal}
              onChange={setIsExternal}
              onColor="#f59e0b"
            />
            <ToggleField
              label="Actif"
              checked={isActive}
              onChange={setIsActive}
              onColor="#22c55e"
            />
          </div>

          {error && (
            <div style={{ fontSize: 12, color: "#ef4444", padding: "10px 14px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca" }}>
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: "20px 32px", borderTop: `1px solid ${T.border}`, display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ padding: "10px 20px", borderRadius: 10, border: `1px solid ${T.border}`, background: "transparent", cursor: "pointer", fontSize: 13, color: T.muted }}>
            Annuler
          </button>
          <button
            onClick={save}
            disabled={saving}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "10px 24px", borderRadius: 10,
              background: T.ink, color: "#fff", border: "none",
              cursor: saving ? "not-allowed" : "pointer",
              fontSize: 13, fontWeight: 600, opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            Sauvegarder
          </button>
        </div>
      </div>
    </>
  );
};

// ─── tiny sub-components ──────────────────────────────────────────────────────

const SectionTitle: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
    <span style={{ color: T.primary }}>{icon}</span>
    <span style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, color: T.ink }}>{title}</span>
    <div style={{ flex: 1, height: 1, background: T.border, marginLeft: 8 }} />
  </div>
);

const StatTile: React.FC<{ icon: React.ReactNode; label: string; value: string; accent?: string }> = ({ icon, label, value, accent }) => (
  <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16, padding: "20px 24px", boxShadow: "0 2px 8px rgba(0,0,0,0.02)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10, color: accent || T.muted }}>
      {icon}
      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: T.muted }}>{label}</span>
    </div>
    <div style={{ fontFamily: serif, fontSize: 26, lineHeight: 1, color: accent || T.ink }}>{value}</div>
  </div>
);

const ProgramRow: React.FC<{ program: RecurringProgram; sessionCount: number; onRemove: () => void }> = ({ program: p, sessionCount, onRemove }) => {
  const [removing, setRemoving] = useState(false);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", borderRadius: 12, border: `1px solid ${T.border}`, background: T.surface }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(228,36,28,0.07)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <RefreshCw size={16} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
        <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{sessionCount} session{sessionCount !== 1 ? "s" : ""} · {p.hours}h / {p.recurrence_months} mois</div>
      </div>
      <span style={{ fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em", padding: "3px 8px", borderRadius: 6, background: "rgba(59,130,246,0.1)", color: "#3b82f6" }}>
        {p.target_group}
      </span>
      <button
        onClick={async () => { setRemoving(true); await onRemove(); }}
        disabled={removing}
        title="Retirer ce module"
        style={{ width: 28, height: 28, borderRadius: 7, border: `1px solid ${T.border}`, background: removing ? "#fef2f2" : "transparent", cursor: removing ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: removing ? "#ef4444" : T.muted, flexShrink: 0 }}
      >
        {removing ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />}
      </button>
    </div>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted }}>{label}</span>
    {children}
  </label>
);

const ToggleField: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void; onColor: string }> = ({ label, checked, onChange, onColor }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "12px 14px", borderRadius: 12,
      border: `1px solid ${checked ? onColor + "40" : T.border}`,
      background: checked ? onColor + "08" : T.surface,
      cursor: "pointer", textAlign: "left",
    }}
  >
    <span style={{ fontSize: 12, fontWeight: 600, color: checked ? onColor : T.muted }}>{label}</span>
    <div style={{
      width: 36, height: 20, borderRadius: 10, position: "relative",
      background: checked ? onColor : T.border, transition: "background 200ms",
    }}>
      <div style={{
        width: 14, height: 14, borderRadius: "50%", background: "#fff",
        position: "absolute", top: 3, transition: "left 200ms",
        left: checked ? 18 : 3,
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
      }} />
    </div>
  </button>
);

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "10px 12px", borderRadius: 10,
  border: `1px solid ${T.border}`, fontFamily: sans,
  fontSize: 14, color: T.ink, background: "#fff", outline: "none",
  boxSizing: "border-box",
};

const ErrorPage: React.FC<{ msg: string; onBack: () => void }> = ({ msg, onBack }) => (
  <div style={{ padding: "80px 40px", textAlign: "center" }}>
    <h2 style={{ fontFamily: serif, fontSize: 32, color: T.primary, margin: "0 0 16px" }}>{msg}</h2>
    <button onClick={onBack} style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", fontFamily: mono, fontSize: 11, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>
      <ArrowLeft size={13} /> Retour
    </button>
  </div>
);
