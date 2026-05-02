import React, { useEffect, useState } from "react";
import { Bell, X, BellOff } from "lucide-react";
import { useNotesStore, NOTE_COLORS, type Note } from "../../store/notes";
import { T, serif, sans, mono } from "../../lib/tokens";

// Tracks which reminders have already been shown this session (in-memory only)
const sessionSeen = new Set<string>();

const TODAY = new Date().toISOString().slice(0, 10);

function isDue(note: Note): boolean {
  if (note.dismissed) return false;
  if (note.type !== "reminder") return false;
  if (note.popupTrigger === "on_open") {
    // Only fire on the first opening of the day after creation
    const createdDay = note.createdAt.slice(0, 10);
    if (createdDay >= TODAY) return false;           // created today → wait until tomorrow
    if (note.lastShownDate === TODAY) return false;  // already shown today
    return true;
  }
  if (note.popupTrigger === "datetime" && note.popupAt) {
    return new Date(note.popupAt) <= new Date();
  }
  return false;
}

export function ReminderPopup() {
  const { notes, dismiss, markShown } = useNotesStore();
  const [queue, setQueue] = useState<Note[]>([]);
  const [current, setCurrent] = useState<Note | null>(null);

  // On mount: collect all due reminders not yet shown this session
  useEffect(() => {
    const due = notes.filter((n) => isDue(n) && !sessionSeen.has(n.id));
    due.forEach((n) => sessionSeen.add(n.id));
    setQueue(due);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pop next from queue; mark as shown when displaying
  useEffect(() => {
    if (current) return;
    if (queue.length === 0) return;
    const [next, ...rest] = queue;
    setCurrent(next);
    setQueue(rest);
    if (next.popupTrigger === "on_open") markShown(next.id);
  }, [queue, current, markShown]);

  const closeSession = () => setCurrent(null);

  const closePermanent = () => {
    if (current) dismiss(current.id);
    setCurrent(null);
  };

  if (!current) return null;

  const colorDef = NOTE_COLORS.find((c) => c.id === current.color) ?? NOTE_COLORS[0];
  const remaining = queue.length;

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 900,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24,
    }}>
      {/* Backdrop */}
      <div
        onClick={closeSession}
        style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)", backdropFilter: "blur(6px)" }}
      />

      {/* Card */}
      <div style={{
        position: "relative",
        width: "100%", maxWidth: 480,
        background: colorDef.bg,
        border: `2px solid ${colorDef.border}`,
        borderRadius: 24,
        boxShadow: "0 32px 80px rgba(0,0,0,0.18), 0 4px 16px rgba(0,0,0,0.08)",
        overflow: "hidden",
        animation: "notePopIn 320ms cubic-bezier(0.34,1.56,0.64,1)",
      }}>
        <style>{`
          @keyframes notePopIn {
            from { opacity: 0; transform: scale(0.88) translateY(20px); }
            to   { opacity: 1; transform: scale(1)    translateY(0);     }
          }
        `}</style>

        {/* Header */}
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          padding: "20px 24px 16px",
          borderBottom: `1px solid ${colorDef.border}`,
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: "rgba(0,0,0,0.06)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Bell size={18} style={{ color: T.ink2 }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.16em", color: T.muted, marginBottom: 2 }}>
              Rappel
            </div>
            <div style={{ fontFamily: serif, fontSize: 20, fontWeight: 400, color: T.ink }}>
              {current.title || "Sans titre"}
            </div>
          </div>
          <button
            onClick={closeSession}
            style={{ width: 32, height: 32, borderRadius: 8, border: "none", background: "rgba(0,0,0,0.06)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, flexShrink: 0 }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Content */}
        {current.content && (
          <div style={{ padding: "16px 24px", fontFamily: sans, fontSize: 14, color: T.ink2, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
            {current.content}
          </div>
        )}

        {/* Footer */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "12px 24px 20px", gap: 12,
        }}>
          {remaining > 0 ? (
            <span style={{ fontFamily: sans, fontSize: 11, color: T.muted }}>
              +{remaining} autre{remaining > 1 ? "s" : ""} rappel{remaining > 1 ? "s" : ""}
            </span>
          ) : <span />}

          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={closePermanent}
              style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "8px 14px", borderRadius: 10,
                border: "1px solid rgba(0,0,0,0.12)", background: "rgba(0,0,0,0.05)",
                cursor: "pointer", fontFamily: sans, fontSize: 12, fontWeight: 600, color: T.muted,
              }}
            >
              <BellOff size={12} /> Ne plus afficher
            </button>
            <button
              onClick={closeSession}
              style={{
                padding: "8px 18px", borderRadius: 10,
                border: "none", background: T.primary,
                cursor: "pointer", fontFamily: sans, fontSize: 12, fontWeight: 700, color: "#fff",
              }}
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
