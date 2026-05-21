import React, { useEffect, useRef, useState } from "react";
import {
  StickyNote, Plus, Trash2, Bell, BellOff, ChevronLeft, AlarmClock, X,
} from "lucide-react";
import { useNotesStore, NOTE_COLORS, type Note, type NoteType, type PopupTrigger } from "../../store/notes";
import { T, serif, sans, mono } from "../../lib/tokens";

type Panel = "list" | "create" | "read";

const MONTHS_FR = ["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"];

function fmtDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_FR[d.getMonth()]} ${d.getFullYear()}`;
}

function fmtDatetime(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_FR[d.getMonth()]} à ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
}

export function NotesFab() {
  const { notes, add, remove, dismiss } = useNotesStore();
  const [open, setOpen]       = useState(false);
  const [panel, setPanel]     = useState<Panel>("list");
  const [reading, setReading] = useState<Note | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  // Reset to list on close
  useEffect(() => { if (!open) { setPanel("list"); setReading(null); } }, [open]);

  const openNote = (n: Note) => { setReading(n); setPanel("read"); };

  const pendingReminders = notes.filter(
    (n) => n.type === "reminder" && !n.dismissed
  ).length;

  return (
    <>
      {/* ── FAB button ────────────────────────────────────────────────── */}
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          position: "fixed", bottom: 28, right: 28, zIndex: 500,
          width: 48, height: 48, borderRadius: 16,
          background: open
            ? "linear-gradient(135deg, var(--primary), var(--primary-dark))"
            : "rgba(255,255,255,0.85)",
          backdropFilter: "blur(12px)",
          overflow: "hidden",
          border: `1px solid ${open ? "transparent" : T.border}`,
          boxShadow: open
            ? "0 8px 32px var(--primary-glow)"
            : "0 4px 24px rgba(0,0,0,0.12)",
          cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: open ? "#fff" : T.ink2,
          transition: "all 250ms cubic-bezier(0.34,1.56,0.64,1)",
          transform: open ? "rotate(45deg)" : "rotate(0deg)",
        }}
        title="Notes & Rappels"
      >
        {open ? <X size={20} /> : <StickyNote size={20} />}

        {/* Badge for pending reminders */}
        {!open && pendingReminders > 0 && (
          <span style={{
            position: "absolute", top: -6, right: -6,
            width: 18, height: 18, borderRadius: "50%",
            background: T.primary, color: "#fff",
            fontFamily: mono, fontSize: 9, fontWeight: 800,
            display: "flex", alignItems: "center", justifyContent: "center",
            border: "2px solid white",
          }}>
            {pendingReminders > 9 ? "9+" : pendingReminders}
          </span>
        )}
      </button>

      {/* ── Panel ─────────────────────────────────────────────────────── */}
      {open && (
        <div
          ref={panelRef}
          style={{
            position: "fixed", bottom: 88, right: 28, zIndex: 499,
            width: 340,
            background: "rgba(255,255,255,0.96)",
            backdropFilter: "blur(24px) saturate(180%)",
            border: `1px solid ${T.border}`,
            borderRadius: 20,
            boxShadow: "0 24px 64px rgba(0,0,0,0.14), 0 4px 16px rgba(0,0,0,0.06)",
            overflow: "hidden",
            animation: "notePanelIn 220ms cubic-bezier(0.34,1.56,0.64,1)",
          }}
        >
          <style>{`
            @keyframes notePanelIn {
              from { opacity: 0; transform: translateY(12px) scale(0.97); }
              to   { opacity: 1; transform: translateY(0)    scale(1);    }
            }
          `}</style>

          {panel === "list"   && <ListView   notes={notes} onNew={() => setPanel("create")} onOpen={openNote} onRemove={remove} onDismiss={dismiss} />}
          {panel === "create" && <CreateView onBack={() => setPanel("list")} onCreate={(n) => { add(n); setPanel("list"); }} />}
          {panel === "read"   && reading && <ReadView note={reading} onBack={() => setPanel("list")} onRemove={(id) => { remove(id); setPanel("list"); }} onDismiss={(id) => { dismiss(id); setPanel("list"); }} />}
        </div>
      )}
    </>
  );
}

// ─── List view ────────────────────────────────────────────────────────────────

function ListView({ notes, onNew, onOpen, onRemove, onDismiss }: {
  notes: Note[];
  onNew: () => void;
  onOpen: (n: Note) => void;
  onRemove: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  const reminders = notes.filter((n) => n.type === "reminder");
  const plain     = notes.filter((n) => n.type === "note");

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 18px 12px" }}>
        <div style={{ fontFamily: serif, fontSize: 18, fontWeight: 400, color: T.ink }}>
          Notes & Rappels
        </div>
        <button
          onClick={onNew}
          style={{
            display: "flex", alignItems: "center", gap: 5,
            padding: "6px 12px", borderRadius: 10,
            border: "none", background: T.primary, color: "#fff",
            cursor: "pointer", fontFamily: sans, fontSize: 12, fontWeight: 700,
          }}
        >
          <Plus size={13} /> Nouveau
        </button>
      </div>

      <div style={{ maxHeight: 420, overflowY: "auto" }}>
        {notes.length === 0 && (
          <div style={{ padding: "32px 18px", textAlign: "center" }}>
            <StickyNote size={28} style={{ color: T.muted, margin: "0 auto 10px", display: "block" }} />
            <p style={{ fontFamily: sans, fontSize: 13, color: T.muted, margin: 0 }}>Aucune note pour l'instant</p>
          </div>
        )}

        {/* Reminders section */}
        {reminders.length > 0 && (
          <>
            <SectionLabel label="Rappels" count={reminders.length} />
            {reminders.map((n) => <NoteRow key={n.id} note={n} onOpen={onOpen} onRemove={onRemove} onDismiss={onDismiss} />)}
          </>
        )}

        {/* Notes section */}
        {plain.length > 0 && (
          <>
            <SectionLabel label="Notes" count={plain.length} />
            {plain.map((n) => <NoteRow key={n.id} note={n} onOpen={onOpen} onRemove={onRemove} onDismiss={onDismiss} />)}
          </>
        )}
      </div>
    </div>
  );
}

function SectionLabel({ label, count }: { label: string; count: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 18px 4px" }}>
      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted }}>{label}</span>
      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: T.primary, background: `${T.primary}12`, padding: "1px 5px", borderRadius: 4 }}>{count}</span>
    </div>
  );
}

function NoteRow({ note, onOpen, onRemove, onDismiss }: {
  note: Note;
  onOpen: (n: Note) => void;
  onRemove: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  const colorDef = NOTE_COLORS.find((c) => c.id === note.color) ?? NOTE_COLORS[0];
  const [hover, setHover] = useState(false);

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "9px 18px",
        background: hover ? "rgba(0,0,0,0.025)" : "transparent",
        cursor: "pointer", transition: "background 120ms",
        borderLeft: `3px solid ${colorDef.border}`,
        marginLeft: 6,
      }}
    >
      {/* Color dot */}
      <div style={{ width: 8, height: 8, borderRadius: "50%", background: colorDef.border, flexShrink: 0 }} />

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }} onClick={() => onOpen(note)}>
        <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: note.dismissed ? T.muted : T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: note.dismissed ? "line-through" : "none" }}>
          {note.title || "Sans titre"}
        </div>
        <div style={{ fontFamily: sans, fontSize: 10, color: T.muted, marginTop: 1 }}>
          {note.type === "reminder" && (
            <>
              {note.dismissed
                ? <BellOff size={9} style={{ display: "inline", marginRight: 3 }} />
                : <Bell size={9} style={{ display: "inline", marginRight: 3 }} />
              }
              {note.popupTrigger === "on_open" ? "À l'ouverture" : note.popupAt ? fmtDatetime(note.popupAt) : "—"}
              {" · "}
            </>
          )}
          {fmtDate(note.createdAt)}
        </div>
      </div>

      {/* Actions (shown on hover) */}
      {hover && (
        <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
          {note.type === "reminder" && !note.dismissed && (
            <IconBtn icon={<BellOff size={13} />} title="Désactiver" onClick={(e) => { e.stopPropagation(); onDismiss(note.id); }} />
          )}
          <IconBtn icon={<Trash2 size={13} />} title="Supprimer" danger onClick={(e) => { e.stopPropagation(); onRemove(note.id); }} />
        </div>
      )}
    </div>
  );
}

// ─── Read view ────────────────────────────────────────────────────────────────

function ReadView({ note, onBack, onRemove, onDismiss }: {
  note: Note;
  onBack: () => void;
  onRemove: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  const colorDef = NOTE_COLORS.find((c) => c.id === note.color) ?? NOTE_COLORS[0];

  return (
    <div style={{ background: colorDef.bg }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 16px", borderBottom: `1px solid ${colorDef.border}` }}>
        <IconBtn icon={<ChevronLeft size={15} />} title="Retour" onClick={onBack} />
        <div style={{ flex: 1, fontFamily: serif, fontSize: 16, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {note.title || "Sans titre"}
        </div>
        {note.type === "reminder" && !note.dismissed && (
          <IconBtn icon={<BellOff size={13} />} title="Désactiver rappel" onClick={() => onDismiss(note.id)} />
        )}
        <IconBtn icon={<Trash2 size={13} />} title="Supprimer" danger onClick={() => onRemove(note.id)} />
      </div>

      <div style={{ padding: "16px 18px", minHeight: 80 }}>
        {note.content ? (
          <p style={{ fontFamily: sans, fontSize: 13, color: T.ink2, lineHeight: 1.65, margin: 0, whiteSpace: "pre-wrap" }}>{note.content}</p>
        ) : (
          <p style={{ fontFamily: sans, fontSize: 13, color: T.muted, fontStyle: "italic", margin: 0 }}>Aucun contenu</p>
        )}
      </div>

      <div style={{ padding: "8px 18px 14px", display: "flex", gap: 10, flexWrap: "wrap" }}>
        {note.type === "reminder" && (
          <Tag icon={<Bell size={10} />} color="#f59e0b">
            {note.popupTrigger === "on_open" ? "À l'ouverture" : note.popupAt ? fmtDatetime(note.popupAt) : "—"}
          </Tag>
        )}
        <Tag icon={null} color={T.muted}>{fmtDate(note.createdAt)}</Tag>
        {note.dismissed && <Tag icon={<BellOff size={10} />} color={T.muted}>Rappel désactivé</Tag>}
      </div>
    </div>
  );
}

// ─── Create view ──────────────────────────────────────────────────────────────

function CreateView({ onBack, onCreate }: {
  onBack: () => void;
  onCreate: (note: Omit<Note, "id" | "createdAt" | "dismissed">) => void;
}) {
  const [type, setType]         = useState<NoteType>("note");
  const [title, setTitle]       = useState("");
  const [content, setContent]   = useState("");
  const [color, setColor]       = useState("white");
  const [trigger, setTrigger]   = useState<PopupTrigger>("on_open");
  const [popupAt, setPopupAt]   = useState("");

  const canSave = title.trim().length > 0 || content.trim().length > 0;

  const save = () => {
    if (!canSave) return;
    onCreate({
      type,
      title:   title.trim(),
      content: content.trim(),
      color,
      ...(type === "reminder"
        ? { popupTrigger: trigger, popupAt: trigger === "datetime" ? popupAt || undefined : undefined }
        : {}),
    });
  };

  const colorDef = NOTE_COLORS.find((c) => c.id === color) ?? NOTE_COLORS[0];

  return (
    <div style={{ background: colorDef.bg }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 16px", borderBottom: `1px solid ${colorDef.border}` }}>
        <IconBtn icon={<ChevronLeft size={15} />} title="Annuler" onClick={onBack} />
        <span style={{ fontFamily: serif, fontSize: 16, color: T.ink, flex: 1 }}>Nouvelle note</span>
        <button
          onClick={save}
          disabled={!canSave}
          style={{
            padding: "6px 14px", borderRadius: 10, border: "none",
            background: canSave ? T.primary : T.border,
            color: canSave ? "#fff" : T.muted,
            cursor: canSave ? "pointer" : "default",
            fontFamily: sans, fontSize: 12, fontWeight: 700,
            transition: "all 150ms",
          }}
        >
          Enregistrer
        </button>
      </div>

      <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
        {/* Type toggle */}
        <div style={{ display: "flex", gap: 0, borderRadius: 10, overflow: "hidden", border: `1px solid ${colorDef.border}`, alignSelf: "flex-start" }}>
          {(["note", "reminder"] as NoteType[]).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "7px 14px", border: "none", cursor: "pointer",
                fontFamily: sans, fontSize: 11, fontWeight: 700,
                background: type === t ? T.primary : "transparent",
                color: type === t ? "#fff" : T.muted,
                transition: "all 150ms",
              }}
            >
              {t === "note" ? <StickyNote size={12} /> : <Bell size={12} />}
              {t === "note" ? "Note" : "Rappel"}
            </button>
          ))}
        </div>

        {/* Title */}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titre…"
          style={{
            fontFamily: serif, fontSize: 16, fontWeight: 400,
            border: "none", borderBottom: `1px solid ${colorDef.border}`,
            background: "transparent", outline: "none", color: T.ink,
            padding: "4px 0", width: "100%",
          }}
        />

        {/* Content */}
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Contenu de la note…"
          rows={4}
          style={{
            fontFamily: sans, fontSize: 13, color: T.ink2, lineHeight: 1.6,
            border: "none", background: "transparent", outline: "none",
            resize: "none", width: "100%", padding: 0,
          }}
        />

        {/* Color picker */}
        <div>
          <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted, marginBottom: 8 }}>Couleur</div>
          <div style={{ display: "flex", gap: 8 }}>
            {NOTE_COLORS.map((c) => (
              <button
                key={c.id}
                onClick={() => setColor(c.id)}
                style={{
                  width: 24, height: 24, borderRadius: "50%",
                  background: c.bg, border: `2px solid ${color === c.id ? T.primary : c.border}`,
                  cursor: "pointer", padding: 0,
                  transform: color === c.id ? "scale(1.25)" : "scale(1)",
                  transition: "all 150ms",
                  boxShadow: color === c.id ? `0 0 0 2px #fff, 0 0 0 4px ${T.primary}` : "none",
                }}
              />
            ))}
          </div>
        </div>

        {/* Reminder options */}
        {type === "reminder" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "10px 12px", borderRadius: 12, background: "rgba(0,0,0,0.04)", border: `1px solid ${colorDef.border}` }}>
            <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted }}>
              Apparition
            </div>

            {/* Trigger type */}
            <div style={{ display: "flex", gap: 0, borderRadius: 8, overflow: "hidden", border: `1px solid ${colorDef.border}`, alignSelf: "flex-start" }}>
              {([
                { v: "on_open", label: "À l'ouverture", icon: <StickyNote size={11} /> },
                { v: "datetime", label: "Date précise",  icon: <AlarmClock size={11} /> },
              ] as { v: PopupTrigger; label: string; icon: React.ReactNode }[]).map(({ v, label, icon }) => (
                <button
                  key={v}
                  onClick={() => setTrigger(v)}
                  style={{
                    display: "flex", alignItems: "center", gap: 5,
                    padding: "6px 12px", border: "none", cursor: "pointer",
                    fontFamily: sans, fontSize: 11, fontWeight: 600,
                    background: trigger === v ? T.primary : "transparent",
                    color: trigger === v ? "#fff" : T.muted,
                    transition: "all 150ms",
                  }}
                >
                  {icon} {label}
                </button>
              ))}
            </div>

            {/* Datetime picker */}
            {trigger === "datetime" && (
              <input
                type="datetime-local"
                value={popupAt}
                onChange={(e) => setPopupAt(e.target.value)}
                style={{
                  padding: "6px 10px", borderRadius: 8, border: `1px solid ${colorDef.border}`,
                  fontFamily: mono, fontSize: 12, background: "rgba(255,255,255,0.7)",
                  outline: "none", color: T.ink,
                }}
              />
            )}

            <p style={{ fontFamily: sans, fontSize: 10, color: T.muted, margin: 0, lineHeight: 1.5 }}>
              {trigger === "on_open"
                ? "Ce rappel s'affichera à chaque ouverture de l'application jusqu'à désactivation."
                : "Ce rappel s'affichera une seule fois à la date et l'heure choisies."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Shared micro components ──────────────────────────────────────────────────

function IconBtn({ icon, title, onClick, danger }: { icon: React.ReactNode; title: string; onClick: (e: React.MouseEvent) => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: 28, height: 28, borderRadius: 7, border: "none",
        background: "transparent", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: danger ? "#ef4444" : T.muted,
        transition: "background 120ms",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = danger ? "rgba(239,68,68,0.1)" : "rgba(0,0,0,0.06)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
    >
      {icon}
    </button>
  );
}

function Tag({ icon, color, children }: { icon: React.ReactNode; color: string; children: React.ReactNode }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontFamily: mono, fontSize: 9, fontWeight: 700, color, padding: "2px 7px", borderRadius: 6, background: `${color}18` }}>
      {icon} {children}
    </span>
  );
}
