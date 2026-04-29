import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Clock,
  RefreshCw,
  Search,
  Users,
  X,
  CalendarDays,
  UserCheck,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import type { RecurringProgram, Session, Teacher, TeacherProgram } from "@hify/shared";

// ─── helpers ────────────────────────────────────────────────────────────────

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function fmtDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${m > 0 ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  planned:   { label: "Planifiée",  color: "#f59e0b", bg: "#fffbeb" },
  completed: { label: "Terminée",   color: "#22c55e", bg: "#f0fdf4" },
  cancelled: { label: "Annulée",    color: "#ef4444", bg: "#fef2f2" },
};

// ─── main page ───────────────────────────────────────────────────────────────

export default function ATEBudget() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<RecurringProgram | null>(null);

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

  const filtered = useMemo(
    () =>
      programs.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase())
      ),
    [programs, search]
  );

  const isLoading = loadingPrograms || loadingSessions || loadingTeachers;

  if (isLoading) {
    return (
      <div style={{ height: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <Loader2 className="animate-spin" size={32} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>
          Chargement…
        </span>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 40, gap: 24 }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.24em", textTransform: "uppercase", color: T.muted, marginBottom: 12 }}>
            ATE · Formation
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 56, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>
            Programmes Récurrents
          </h1>
          <p style={{ color: T.ink2, fontSize: 16, marginTop: 12, maxWidth: 520 }}>
            Modules de formation périodiques du groupe ATE. Cliquez sur un programme pour consulter ses formateurs et ses dernières sessions.
          </p>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          <Stat label="Total" value={programs.length} />
          <Stat label="Sessions" value={sessions.length} />
          <Stat label="Formateurs" value={teachers.length} />
        </div>
      </div>

      {/* Search bar */}
      <div style={{
        display: "flex", alignItems: "center", gap: 12, marginBottom: 28,
        padding: "10px 16px", background: T.surface,
        border: `1px solid ${T.border}`, borderRadius: 14,
        boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
      }}>
        <Search size={16} style={{ color: T.muted, flexShrink: 0 }} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un programme…"
          style={{
            flex: 1, border: "none", background: "transparent",
            fontFamily: sans, fontSize: 14, color: T.ink, outline: "none",
          }}
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, display: "flex" }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div style={{ padding: "80px 0", textAlign: "center" }}>
          <RefreshCw size={48} style={{ color: T.muted, opacity: 0.15, margin: "0 auto 16px" }} />
          <p style={{ fontFamily: serif, fontSize: 22, color: T.muted, margin: 0 }}>Aucun programme trouvé</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
          {filtered.map((p) => (
            <ProgramCard
              key={p.id}
              program={p}
              sessionCount={sessions.filter((s) => s.program_id === p.id).length}
              onClick={() => setSelected(p)}
            />
          ))}
        </div>
      )}

      {/* Detail panel */}
      {selected && (
        <DetailPanel
          program={selected}
          sessions={sessions.filter((s) => s.program_id === selected.id)}
          teachers={teachers}
          teacherPrograms={teacherPrograms.filter((tp) => tp.program_id === selected.id)}
          onClose={() => setSelected(null)}
        />
      )}

      <style>{`
        .prog-card { transition: box-shadow 220ms, transform 220ms; }
        .prog-card:hover { box-shadow: 0 12px 32px rgba(0,0,0,0.10) !important; transform: translateY(-2px); }
        .prog-card:hover .prog-cta { opacity: 1 !important; }
      `}</style>
    </div>
  );
}

// ─── program card ────────────────────────────────────────────────────────────

const ProgramCard: React.FC<{
  program: RecurringProgram;
  sessionCount: number;
  onClick: () => void;
}> = ({ program: p, sessionCount, onClick }) => (
  <button
    className="prog-card"
    onClick={onClick}
    style={{
      textAlign: "left", cursor: "pointer",
      background: T.surface, border: `1px solid ${T.border}`,
      borderRadius: 20, padding: "24px 24px 20px",
      boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
      display: "flex", flexDirection: "column", gap: 0,
    }}
  >
    {/* Icon + name */}
    <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 18 }}>
      <div style={{
        width: 44, height: 44, borderRadius: 14, flexShrink: 0,
        background: "rgba(228,36,28,0.07)", color: T.primary,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <RefreshCw size={20} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: serif, fontSize: 16, color: T.ink, lineHeight: 1.25, marginBottom: 4, fontWeight: 400 }}>
          {p.name}
        </div>
        <span style={{
          display: "inline-block", padding: "2px 8px", borderRadius: 6,
          background: "rgba(59,130,246,0.1)", color: "#3b82f6",
          fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em",
        }}>
          {p.target_group}
        </span>
      </div>
    </div>

    {/* Meta row */}
    <div style={{ display: "flex", gap: 16, borderTop: `1px solid ${T.border}`, paddingTop: 16 }}>
      <MetaChip icon={<Clock size={12} />} label={`${p.hours}h`} />
      <MetaChip icon={<RefreshCw size={12} />} label={`/${p.recurrence_months} mois`} />
      <MetaChip icon={<CalendarDays size={12} />} label={`${sessionCount} session${sessionCount !== 1 ? "s" : ""}`} />
    </div>

    {/* CTA */}
    <div className="prog-cta" style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: T.primary, opacity: 0, transition: "opacity 200ms" }}>
      Voir le détail <ChevronRight size={13} />
    </div>
  </button>
);

const MetaChip: React.FC<{ icon: React.ReactNode; label: string }> = ({ icon, label }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: T.ink2 }}>
    <span style={{ color: T.muted }}>{icon}</span>
    {label}
  </div>
);

// ─── detail panel ────────────────────────────────────────────────────────────

const DetailPanel: React.FC<{
  program: RecurringProgram;
  sessions: Session[];
  teachers: Teacher[];
  teacherPrograms: TeacherProgram[];
  onClose: () => void;
}> = ({ program, sessions, teachers, teacherPrograms, onClose }) => {
  const teacherMap = useMemo(
    () => new Map(teachers.map((t) => [t.id, t])),
    [teachers]
  );

  // Union of teachers assigned via junction table AND those who have held a session
  const programTeachers = useMemo(() => {
    const ids = new Set<number>();
    teacherPrograms.forEach((tp) => ids.add(tp.teacher_id));
    sessions.forEach((s) => { if (s.teacher_id != null) ids.add(s.teacher_id); });
    return [...ids].map((id) => teacherMap.get(id)).filter(Boolean) as Teacher[];
  }, [sessions, teacherPrograms, teacherMap]);

  const recentSessions = useMemo(
    () => [...sessions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10),
    [sessions]
  );

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 40,
          background: "rgba(0,0,0,0.25)",
          backdropFilter: "blur(2px)",
          animation: "panelBackdropIn 200ms ease-out",
        }}
      />

      {/* Panel */}
      <div style={{
        position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 50,
        width: "min(560px, 92vw)",
        background: T.bg,
        borderLeft: `1px solid ${T.border}`,
        boxShadow: "-16px 0 64px rgba(0,0,0,0.12)",
        overflowY: "auto",
        animation: "panelSlideIn 280ms cubic-bezier(0.22,1,0.36,1)",
        display: "flex", flexDirection: "column",
      }}>
        {/* Panel header */}
        <div style={{
          padding: "28px 32px 24px",
          borderBottom: `1px solid ${T.border}`,
          position: "sticky", top: 0, zIndex: 1,
          background: T.bg,
        }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
              <div style={{
                width: 52, height: 52, borderRadius: 16, flexShrink: 0,
                background: "rgba(228,36,28,0.08)", color: T.primary,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <RefreshCw size={24} />
              </div>
              <div>
                <h2 style={{ fontFamily: serif, fontSize: 26, fontWeight: 400, margin: "0 0 6px", lineHeight: 1.2, color: T.ink }}>
                  {program.name}
                </h2>
                <span style={{
                  display: "inline-block", padding: "3px 10px", borderRadius: 7,
                  background: "rgba(59,130,246,0.1)", color: "#3b82f6",
                  fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em",
                }}>
                  {program.target_group}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                width: 36, height: 36, borderRadius: 10, border: `1px solid ${T.border}`,
                background: T.surface, cursor: "pointer", flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: T.muted,
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 32 }}>
          {/* Program data */}
          <section>
            <SectionLabel>Détails du programme</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <DataTile icon={<Clock size={16} />} label="Volume horaire" value={`${program.hours} heures`} />
              <DataTile icon={<RefreshCw size={16} />} label="Récurrence" value={`Tous les ${program.recurrence_months} mois`} />
              <DataTile icon={<CalendarDays size={16} />} label="Sessions totales" value={String(sessions.length)} />
              <DataTile icon={<Users size={16} />} label="Formateurs actifs" value={String(programTeachers.length)} />
            </div>
          </section>

          {/* Teachers */}
          <section>
            <SectionLabel>Formateurs</SectionLabel>
            {programTeachers.length === 0 ? (
              <EmptyMsg icon={<UserCheck size={20} />} msg="Aucun formateur associé pour ce programme." />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {programTeachers.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: "flex", alignItems: "center", gap: 14,
                      padding: "12px 16px", borderRadius: 14,
                      border: `1px solid ${T.border}`, background: T.surface,
                    }}
                  >
                    <div style={{
                      width: 38, height: 38, borderRadius: "50%", flexShrink: 0,
                      background: t.is_external ? "#fffbeb" : "#eff6ff",
                      color: t.is_external ? "#f59e0b" : "#3b82f6",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 700, fontSize: 14,
                    }}>
                      {t.name.charAt(0)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: T.ink }}>{t.name}</div>
                      {t.email && <div style={{ fontSize: 12, color: T.muted, marginTop: 1 }}>{t.email}</div>}
                    </div>
                    <span style={{
                      fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em",
                      padding: "3px 8px", borderRadius: 6,
                      background: t.is_external ? "#fef3c7" : "#dbeafe",
                      color: t.is_external ? "#f59e0b" : "#3b82f6",
                    }}>
                      {t.is_external ? "Externe" : "Interne"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent sessions */}
          <section>
            <SectionLabel>Sessions récentes</SectionLabel>
            {recentSessions.length === 0 ? (
              <EmptyMsg icon={<CalendarDays size={20} />} msg="Aucune session enregistrée pour ce programme." />
            ) : (
              <div style={{ border: `1px solid ${T.border}`, borderRadius: 14, overflow: "hidden" }}>
                {recentSessions.map((s, i) => {
                  const teacher = s.teacher_id != null ? teacherMap.get(s.teacher_id) : undefined;
                  const cfg = STATUS_CFG[s.status] ?? STATUS_CFG["planned"];
                  return (
                    <div
                      key={s.id}
                      style={{
                        display: "flex", alignItems: "center", gap: 14,
                        padding: "14px 18px",
                        borderBottom: i < recentSessions.length - 1 ? `1px solid ${T.border}` : "none",
                        background: i % 2 === 0 ? "transparent" : "rgba(0,0,0,0.01)",
                      }}
                    >
                      {/* date */}
                      <div style={{ flexShrink: 0, textAlign: "center", minWidth: 48 }}>
                        <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: T.ink }}>
                          {new Date(s.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}
                        </div>
                        <div style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>
                          {new Date(s.date).getFullYear()}
                        </div>
                      </div>

                      {/* info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, color: T.ink }}>
                          {teacher?.name ?? <span style={{ color: T.muted, fontStyle: "italic" }}>Formateur inconnu</span>}
                        </div>
                        <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>
                          {fmtDuration(s.duration_minutes)} · Session #{s.session_order}
                        </div>
                      </div>

                      {/* status */}
                      <span style={{
                        fontSize: 10, fontWeight: 800, textTransform: "uppercase",
                        letterSpacing: "0.06em", padding: "3px 9px", borderRadius: 6,
                        background: cfg.bg, color: cfg.color,
                      }}>
                        {cfg.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      <style>{`
        @keyframes panelSlideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes panelBackdropIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </>
  );
};

// ─── tiny helpers ─────────────────────────────────────────────────────────────

const Stat: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div style={{ textAlign: "right" }}>
    <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontFamily: serif, fontSize: 32, color: T.ink, lineHeight: 1 }}>{value}</div>
  </div>
);

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.18em", color: T.muted, marginBottom: 14 }}>
    {children}
  </div>
);

const DataTile: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div style={{ padding: "14px 16px", borderRadius: 12, border: `1px solid ${T.border}`, background: T.surface }}>
    <div style={{ display: "flex", alignItems: "center", gap: 7, color: T.muted, marginBottom: 8 }}>
      {icon}
      <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>{label}</span>
    </div>
    <div style={{ fontSize: 18, fontWeight: 700, color: T.ink }}>{value}</div>
  </div>
);

const EmptyMsg: React.FC<{ icon: React.ReactNode; msg: string }> = ({ icon, msg }) => (
  <div style={{ padding: "32px 0", textAlign: "center", color: T.muted, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
    <span style={{ opacity: 0.3 }}>{icon}</span>
    <span style={{ fontSize: 13 }}>{msg}</span>
  </div>
);
