import React, { useEffect, useMemo, useState } from "react";
import { CalendarClock, Clock, User2, Calendar } from "lucide-react";
import { api } from "../../../lib/api";
import { T, serif, sans, mono } from "../../../lib/tokens";
import type { Session, RecurringProgram, Teacher } from "@hify/shared";
import { Section } from "./TrainingSection";

const TODAY = new Date().toISOString().slice(0, 10);

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  scheduled: { bg: "rgba(59,130,246,0.1)", color: "#3b82f6", label: "Planifiée" },
  completed: { bg: "rgba(34,197,94,0.1)", color: "#22c55e", label: "Complétée" },
  cancelled: { bg: "rgba(107,114,128,0.1)", color: "#6b7280", label: "Annulée" },
};

const MONTHS_FR = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"];

function formatDate(d: string) {
  const dt = new Date(d);
  return { day: dt.getDate(), month: MONTHS_FR[dt.getMonth()], year: dt.getFullYear() };
}

export function SessionsSection() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [programs, setPrograms] = useState<RecurringProgram[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.sessions.list(),
      api.recurringPrograms.list(),
      api.teachers.list(),
    ]).then(([sess, progs, tchs]) => {
      setSessions(sess);
      setPrograms(progs);
      setTeachers(tchs);
    }).finally(() => setLoading(false));
  }, []);

  const progMap = useMemo(() => new Map(programs.map((p) => [p.id!, p])), [programs]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id!, t])), [teachers]);

  const upcoming = useMemo(
    () => sessions
      .filter((s) => s.date >= TODAY && s.status === "scheduled")
      .sort((a, b) => a.date.localeCompare(b.date)),
    [sessions]
  );

  return (
    <Section icon={<CalendarClock size={18} />} title="Séances planifiées" subtitle="Prochaines sessions, les plus proches en premier">
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[1, 2, 3].map((i) => <div key={i} style={{ height: 64, borderRadius: 12, background: "rgba(0,0,0,0.05)" }} />)}
        </div>
      ) : upcoming.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 0" }}>
          <CalendarClock size={40} style={{ color: T.muted, margin: "0 auto 12px", display: "block" }} />
          <div style={{ fontFamily: serif, fontSize: 20, color: T.ink2, marginBottom: 6 }}>Aucune séance planifiée</div>
          <div style={{ fontFamily: sans, fontSize: 13, color: T.muted }}>
            Les séances programmées apparaîtront ici une fois créées.
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {upcoming.map((s) => {
            const prog = progMap.get(s.program_id);
            const teacher = s.teacher_id ? teacherMap.get(s.teacher_id) : null;
            const { day, month, year } = formatDate(s.date);
            const st = STATUS_STYLE[s.status] ?? STATUS_STYLE.scheduled;
            const durationH = Math.floor(s.duration_minutes / 60);
            const durationM = s.duration_minutes % 60;

            return (
              <div key={s.id} style={{
                display: "flex", gap: 16, alignItems: "center",
                padding: "14px 18px", borderRadius: 14,
                border: `1px solid ${T.border}`,
                background: "#fff",
                transition: "box-shadow 150ms",
              }}>
                {/* Date badge */}
                <div style={{
                  display: "flex", flexDirection: "column", alignItems: "center",
                  width: 48, flexShrink: 0,
                  padding: "8px 0", borderRadius: 10,
                  background: `${T.primary}08`, border: `1px solid ${T.primary}20`,
                }}>
                  <span style={{ fontFamily: mono, fontSize: 18, fontWeight: 700, color: T.primary, lineHeight: 1 }}>{day}</span>
                  <span style={{ fontFamily: sans, fontSize: 9, fontWeight: 700, textTransform: "uppercase", color: T.primary, letterSpacing: "0.1em" }}>{month}</span>
                  <span style={{ fontFamily: sans, fontSize: 9, color: T.muted }}>{year}</span>
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: sans, fontSize: 14, fontWeight: 600, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {prog?.name ?? `Session #${s.id}`}
                  </div>
                  <div style={{ display: "flex", gap: 12, marginTop: 4, flexWrap: "wrap" }}>
                    {teacher && (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: sans, fontSize: 11, color: T.muted }}>
                        <User2 size={10} /> {teacher.name}
                      </span>
                    )}
                    <span style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: sans, fontSize: 11, color: T.muted }}>
                      <Clock size={10} />
                      {durationH > 0 ? `${durationH}h` : ""}{durationM > 0 ? `${durationM}min` : ""}
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: sans, fontSize: 11, color: T.muted }}>
                      <Calendar size={10} /> Séance {s.session_order}
                    </span>
                  </div>
                </div>

                {/* Status */}
                <span style={{
                  fontFamily: sans, fontSize: 11, fontWeight: 700,
                  padding: "4px 10px", borderRadius: 99,
                  background: st.bg, color: st.color,
                  textTransform: "uppercase", letterSpacing: "0.06em", flexShrink: 0,
                }}>
                  {st.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Section>
  );
}
