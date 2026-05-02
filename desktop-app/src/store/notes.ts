import { create } from "zustand";
import { persist } from "zustand/middleware";

export type NoteType      = "note" | "reminder";
export type PopupTrigger  = "on_open" | "datetime";

export const NOTE_COLORS = [
  { id: "white",  bg: "#ffffff",  border: "#e5e7eb" },
  { id: "yellow", bg: "#fefce8",  border: "#fde047" },
  { id: "mint",   bg: "#f0fdf4",  border: "#86efac" },
  { id: "blue",   bg: "#eff6ff",  border: "#93c5fd" },
  { id: "pink",   bg: "#fdf2f8",  border: "#f0abfc" },
  { id: "peach",  bg: "#fff7ed",  border: "#fdba74" },
];

export interface Note {
  id: string;
  type: NoteType;
  title: string;
  content: string;
  color: string;        // color id from NOTE_COLORS
  createdAt: string;    // ISO
  // Reminder only
  popupTrigger?: PopupTrigger;
  popupAt?: string;     // ISO datetime — for "datetime" trigger
  dismissed: boolean;   // permanently dismissed
  lastShownDate?: string; // YYYY-MM-DD — last date shown (on_open throttle)
}

interface NotesState {
  notes: Note[];
  add:       (note: Omit<Note, "id" | "createdAt" | "dismissed">) => void;
  update:    (id: string, patch: Partial<Note>) => void;
  remove:    (id: string) => void;
  dismiss:   (id: string) => void;
  markShown: (id: string) => void;
}

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const useNotesStore = create<NotesState>()(
  persist(
    (set) => ({
      notes: [],
      add: (note) =>
        set((s) => ({
          notes: [
            ...s.notes,
            { ...note, id: makeId(), createdAt: new Date().toISOString(), dismissed: false },
          ],
        })),
      update: (id, patch) =>
        set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) })),
      remove: (id) =>
        set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
      dismiss: (id) =>
        set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, dismissed: true } : n)) })),
      markShown: (id) =>
        set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, lastShownDate: new Date().toISOString().slice(0, 10) } : n)) })),
    }),
    { name: "hify-notes" }
  )
);
