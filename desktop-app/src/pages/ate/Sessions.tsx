import React, { useMemo, useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search, CalendarDays, Clock, User, RefreshCw,
  Loader2, Plus, X, Check, ChevronRight, ArrowUpDown,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import type { Session, RecurringProgram, Teacher } from "@hify/shared";

// ─── constants ────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  scheduled:  { label: "Planifiée",  color: "#f59e0b", bg: "#fffbeb", border: "#fcd34d" },
  completed:  { label: "Terminée",   color: "#22c55e", bg: "#f0fdf4", border: "#bbf7d0" },
  cancelled:  { label: "Annulée",    color: "#ef4444", bg: "#fef2f2", border: "#fecaca" },
};

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h${m > 0 ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}

// ─── main page ────────────────────────────────────────────────────────────────

type SortKey = "date" | "program" | "teacher" | "status";

export default function ATESessions() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch]           = useState("");
  const [programFilter, setProgramFilter] = useState<number | "ALL">("ALL");
  const [teacherFilter, setTeacherFilter] = useState<number | "ALL">("ALL");
  const [statusFilter, setStatusFilter]   = useState<"ALL" | "scheduled" | "completed" | "cancelled">("ALL");
  const [sortKey, setSortKey]         = useState<SortKey>("date");
  const [sortAsc, setSortAsc]         = useState(false);
  const [showCreate, setShowCreate]   = useState(false);

  // Handle ?create=true from nav dropdown
  const [searchParams, setSearchParams] = useMemo(() => {
    const sp = new URLSearchParams(window.location.search);
    return [sp, (newSp: URLSearchParams) => navigate(`${window.location.pathname}?${newSp.toString()}`, { replace: true })];
  }, [navigate]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("create") === "true") {
      setShowCreate(true);
      const newParams = new URLSearchParams(window.location.search);
      newParams.delete("create");
      navigate(`${window.location.pathname}${newParams.toString() ? "?" + newParams.toString() : ""}`, { replace: true });
    }
  }, [navigate]);

  const { data: sessions = [], isLoading: l1 } = useQuery({ queryKey: ["sessions"], queryFn: api.sessions.list });
  const { data: programs = [], isLoading: l2 } = useQuery({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list });
  const { data: teachers = [], isLoading: l3 } = useQuery({ queryKey: ["teachers"], queryFn: api.teachers.list });

  const programMap = useMemo(() => new Map(programs.map((p) => [p.id, p])), [programs]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);

  const filtered = useMemo(() => {
    let list = sessions.filter((s) => {
      const prog = programMap.get(s.program_id);
      const teacher = s.teacher_id ? teacherMap.get(s.teacher_id) : null;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        prog?.name.toLowerCase().includes(q) ||
        (teacher?.name.toLowerCase().includes(q) ?? false);
      const matchesProg    = programFilter === "ALL" || s.program_id === programFilter;
      const matchesTeacher = teacherFilter === "ALL" || s.teacher_id === teacherFilter;
      const matchesStatus  = statusFilter  === "ALL" || s.status === statusFilter;
      return matchesSearch && matchesProg && matchesTeacher && matchesStatus;
    });

    list = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "date")    cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
      if (sortKey === "program") cmp = (programMap.get(a.program_id)?.name ?? "").localeCompare(programMap.get(b.program_id)?.name ?? "");
      if (sortKey === "teacher") cmp = (teacherMap.get(a.teacher_id ?? 0)?.name ?? "").localeCompare(teacherMap.get(b.teacher_id ?? 0)?.name ?? "");
      if (sortKey === "status")  cmp = a.status.localeCompare(b.status);
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [sessions, search, programFilter, teacherFilter, statusFilter, sortKey, sortAsc, programMap, teacherMap]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((a) => !a);
    else { setSortKey(key); setSortAsc(true); }
  };

  const stats = useMemo(() => ({
    total:     sessions.length,
    scheduled: sessions.filter((s) => s.status === "scheduled").length,
    completed: sessions.filter((s) => s.status === "completed").length,
    cancelled: sessions.filter((s) => s.status === "cancelled").length,
  }), [sessions]);

  if (l1 || l2 || l3) {
    return (
      <div style={{ height: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <Loader2 className="animate-spin" size={28} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.2em", color: T.muted }}>Chargement…</span>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 40, gap: 24 }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.24em", textTransform: "uppercase", color: T.muted, marginBottom: 12 }}>
            ATE · Sessions
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 56, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>
            Sessions
          </h1>
          <p style={{ color: T.ink2, fontSize: 16, marginTop: 12, maxWidth: 520 }}>
            Toutes les sessions de formation ATE — créez, filtrez et consultez le détail.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 20 }}>
          <div style={{ display: "flex", gap: 16 }}>
            <Stat label="Total"     value={stats.total}     />
            <Stat label="Planifiées" value={stats.scheduled} />
            <Stat label="Terminées" value={stats.completed} />
          </div>
          <button
            onClick={() => setShowCreate(true)}
            style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "12px 20px", borderRadius: 14,
              background: T.primary, color: "#fff", border: "none",
              cursor: "pointer", fontFamily: mono, fontSize: 10,
              fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em",
              boxShadow: "0 4px 14px rgba(228,36,28,0.3)",
              transition: "opacity 150ms",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.88")}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
          >
            <Plus size={14} /> Nouvelle session
          </button>
        </div>
      </div>

      {/* ── Toolbar ───────────────────────────────────────────────────────── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 10, marginBottom: 24,
        padding: "10px 14px", background: T.surface,
        border: `1px solid ${T.border}`, borderRadius: 16,
        flexWrap: "wrap",
      }}>
        {/* Search */}
        <div style={{ position: "relative", flex: "1 1 200px", minWidth: 180 }}>
          <Search size={14} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: T.muted }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par module ou formateur…"
            style={{
              width: "100%", padding: "8px 10px 8px 34px",
              borderRadius: 9, border: `1px solid ${T.border}`,
              background: T.bg, fontFamily: sans, fontSize: 13,
              color: T.ink, outline: "none", boxSizing: "border-box",
            }}
          />
          {search && (
            <button onClick={() => setSearch("")} style={{ position: "absolute", right: 9, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: T.muted, display: "flex" }}>
              <X size={12} />
            </button>
          )}
        </div>

        {/* Program filter */}
        <Select
          value={String(programFilter)}
          onChange={(v) => setProgramFilter(v === "ALL" ? "ALL" : Number(v))}
          icon={<RefreshCw size={12} />}
        >
          <option value="ALL">Tous les modules</option>
          {programs.map((p) => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
        </Select>

        {/* Teacher filter */}
        <Select
          value={String(teacherFilter)}
          onChange={(v) => setTeacherFilter(v === "ALL" ? "ALL" : Number(v))}
          icon={<User size={12} />}
        >
          <option value="ALL">Tous les formateurs</option>
          {teachers.map((t) => <option key={t.id} value={String(t.id)}>{t.name}</option>)}
        </Select>

        {/* Status filter */}
        <div style={{ display: "flex", background: "rgba(0,0,0,0.03)", padding: 3, borderRadius: 10, gap: 2, flexShrink: 0 }}>
          {(["ALL", "scheduled", "completed", "cancelled"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              style={{
                padding: "5px 11px", borderRadius: 7, border: "none",
                cursor: "pointer", fontSize: 10, fontWeight: 800,
                letterSpacing: "0.04em",
                background: statusFilter === s ? "#fff" : "transparent",
                color: statusFilter === s ? (s === "ALL" ? T.primary : STATUS_CFG[s]?.color ?? T.primary) : T.muted,
                boxShadow: statusFilter === s ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
                transition: "all 180ms",
              }}
            >
              {s === "ALL" ? "Tous" : STATUS_CFG[s].label}
            </button>
          ))}
        </div>

        <div style={{ marginLeft: "auto", fontFamily: mono, fontSize: 10, color: T.muted }}>
          {filtered.length} / {sessions.length}
        </div>
      </div>

      {/* ── Table ─────────────────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <EmptyState />
      ) : (
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 18, overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.04)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "rgba(0,0,0,0.02)", borderBottom: `1px solid ${T.border}` }}>
                <SortTh label="Date"      k="date"    current={sortKey} asc={sortAsc} onSort={toggleSort} style={{ minWidth: 120 }} />
                <SortTh label="Module"    k="program" current={sortKey} asc={sortAsc} onSort={toggleSort} style={{ minWidth: 200 }} />
                <SortTh label="Formateur" k="teacher" current={sortKey} asc={sortAsc} onSort={toggleSort} style={{ minWidth: 160 }} />
                <th style={TH}>Durée</th>
                <th style={TH}>Ordre</th>
                <SortTh label="Statut" k="status" current={sortKey} asc={sortAsc} onSort={toggleSort} style={{ minWidth: 120 }} />
                <th style={{ ...TH, width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, idx) => {
                const prog    = programMap.get(s.program_id);
                const teacher = s.teacher_id ? teacherMap.get(s.teacher_id) : null;
                const cfg     = STATUS_CFG[s.status] ?? STATUS_CFG["scheduled"];
                return (
                  <tr
                    key={s.id}
                    onClick={() => navigate(`/ate/sessions/${s.id}`)}
                    className="session-row"
                    style={{
                      borderBottom: idx < filtered.length - 1 ? `1px solid ${T.border}` : "none",
                      cursor: "pointer", transition: "background 140ms",
                    }}
                  >
                    <td style={{ padding: "14px 20px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(228,36,28,0.06)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <CalendarDays size={14} />
                        </div>
                        <div>
                          <div style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color: T.ink }}>{fmtDate(s.date)}</div>
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: "14px 20px" }}>
                      {prog ? (
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: T.ink }}>{prog.name}</div>
                          <div style={{ fontSize: 10, fontFamily: mono, color: T.muted, marginTop: 2 }}>{prog.target_group}</div>
                        </div>
                      ) : (
                        <span style={{ color: T.muted, fontSize: 13 }}>—</span>
                      )}
                    </td>

                    <td style={{ padding: "14px 20px" }}>
                      {teacher ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{
                            width: 26, height: 26, borderRadius: "50%", flexShrink: 0,
                            background: teacher.is_external ? "#fffbeb" : "#eff6ff",
                            color: teacher.is_external ? "#f59e0b" : "#3b82f6",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontWeight: 700, fontSize: 11,
                          }}>
                            {teacher.name.charAt(0)}
                          </div>
                          <span style={{ fontSize: 13, color: T.ink }}>{teacher.name}</span>
                        </div>
                      ) : (
                        <span style={{ color: T.muted, fontSize: 13 }}>—</span>
                      )}
                    </td>

                    <td style={{ padding: "14px 20px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 13, color: T.ink2 }}>
                        <Clock size={12} style={{ color: T.muted }} />
                        {fmtDuration(s.duration_minutes)}
                      </div>
                    </td>

                    <td style={{ padding: "14px 20px" }}>
                      <span style={{ fontFamily: mono, fontSize: 12, color: T.muted }}>#{s.session_order}</span>
                    </td>

                    <td style={{ padding: "14px 20px" }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center",
                        padding: "3px 10px", borderRadius: 7,
                        background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
                        fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em",
                      }}>
                        {cfg.label}
                      </span>
                    </td>

                    <td style={{ padding: "14px 12px" }}>
                      <ChevronRight size={14} style={{ color: T.muted }} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Create panel ──────────────────────────────────────────────────── */}
      {showCreate && (
        <CreatePanel
          programs={programs}
          teachers={teachers}
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            queryClient.invalidateQueries({ queryKey: ["sessions"] });
            setShowCreate(false);
          }}
        />
      )}

      <style>{`
        .session-row:hover { background: rgba(228,36,28,0.025) !important; }
        @keyframes panelSlideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes panelBackdropIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}

// ─── create panel ─────────────────────────────────────────────────────────────

const CreatePanel: React.FC<{
  programs: RecurringProgram[];
  teachers: Teacher[];
  onClose: () => void;
  onSaved: () => void;
}> = ({ programs, teachers, onClose, onSaved }) => {
  const [programId, setProgramId]     = useState("");
  const [teacherId, setTeacherId]     = useState("");
  const [date, setDate]               = useState(new Date().toISOString().slice(0, 10));
  const [duration, setDuration]       = useState("60");
  const [status, setStatus]           = useState<"scheduled" | "completed" | "cancelled">("scheduled");
  const [order, setOrder]             = useState("1");
  const { data: assignments = [] } = useQuery({ queryKey: ["teacher-programs"], queryFn: api.teacherPrograms.list });
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState<string | null>(null);

  const eligibleTeachers = useMemo(() => {
    if (!programId) return [];
    const validTeacherIds = new Set(assignments.filter(a => a.program_id === Number(programId)).map(a => a.teacher_id));
    return teachers.filter(t => t.is_active && validTeacherIds.has(t.id!));
  }, [programId, teachers, assignments]);

  // Reset teacher if it's no longer eligible
  useEffect(() => {
    if (teacherId && !eligibleTeachers.some(t => String(t.id) === teacherId)) {
      setTeacherId("");
    }
  }, [programId, eligibleTeachers, teacherId]);

  async function save() {
    if (!programId) { setError("Sélectionnez un module."); return; }
    if (!date)      { setError("La date est requise."); return; }
    if (eligibleTeachers.length > 0 && !teacherId) { setError("Veuillez sélectionner un formateur."); return; }
    setSaving(true);
    setError(null);
    try {
      await api.sessions.create({
        program_id:       Number(programId),
        teacher_id:       teacherId ? Number(teacherId) : undefined,
        date,
        duration_minutes: Number(duration) || 60,
        status,
        session_order:    Number(order) || 1,
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de la création.");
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
        {/* Header */}
        <div style={{ padding: "28px 32px 24px", borderBottom: `1px solid ${T.border}`, position: "sticky", top: 0, zIndex: 1, background: T.bg }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>
                Nouvelle session
              </div>
              <h3 style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, margin: 0, color: T.ink }}>
                Créer une session
              </h3>
            </div>
            <button onClick={onClose} style={{ width: 36, height: 36, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Fields */}
        <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 24, flex: 1 }}>
          <FancySelect
            label="Module *"
            value={programId}
            onChange={setProgramId}
            placeholder="— Choisir un module —"
            icon={<RefreshCw size={14} />}
            options={programs.map(p => ({ value: String(p.id), label: p.name, sub: p.target_group }))}
          />

          <FancySelect
            label="Formateur"
            value={teacherId}
            onChange={setTeacherId}
            placeholder={programId ? (eligibleTeachers.length > 0 ? "— Aucun formateur —" : "Aucun formateur pour ce module") : "Sélectionnez d'abord un module"}
            disabled={!programId || eligibleTeachers.length === 0}
            icon={<User size={14} />}
            options={eligibleTeachers.map(t => ({ value: String(t.id), label: t.name, sub: t.is_external ? "Externe" : "Interne" }))}
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <FieldLabel label="Date *">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
            </FieldLabel>
            <FieldLabel label="Durée (min)">
              <input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} min={1} style={inputStyle} />
            </FieldLabel>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <FieldLabel label="Statut">
              <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} style={selectStyle}>
                <option value="scheduled">Planifiée</option>
                <option value="completed">Terminée</option>
                <option value="cancelled">Annulée</option>
              </select>
            </FieldLabel>
            <FieldLabel label="N° de session">
              <input type="number" value={order} onChange={(e) => setOrder(e.target.value)} min={1} style={inputStyle} />
            </FieldLabel>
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
              background: T.primary, color: "#fff", border: "none",
              cursor: saving ? "not-allowed" : "pointer",
              fontSize: 13, fontWeight: 600, opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            Créer
          </button>
        </div>
      </div>
    </>
  );
};

// ─── sub-components ───────────────────────────────────────────────────────────

const TH: React.CSSProperties = {
  padding: "12px 20px",
  fontSize: 10,
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.12em",
  color: T.muted,
  textAlign: "left",
};

const SortTh: React.FC<{
  label: string;
  k: SortKey;
  current: SortKey;
  asc: boolean;
  onSort: (k: SortKey) => void;
  style?: React.CSSProperties;
}> = ({ label, k, current, asc, onSort, style: extraStyle }) => (
  <th style={{ ...TH, ...extraStyle }}>
    <button
      onClick={() => onSort(k)}
      style={{
        background: "none", border: "none", cursor: "pointer",
        display: "flex", alignItems: "center", gap: 5,
        fontSize: 10, fontWeight: 800, textTransform: "uppercase",
        letterSpacing: "0.12em", color: current === k ? T.primary : T.muted,
        padding: 0, fontFamily: mono,
      }}
    >
      {label}
      <ArrowUpDown size={10} style={{ opacity: current === k ? 1 : 0.4, transform: current === k && !asc ? "scaleY(-1)" : "none" }} />
    </button>
  </th>
);

const Select: React.FC<{
  value: string;
  onChange: (v: string) => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}> = ({ value, onChange, icon, children }) => (
  <div style={{ position: "relative", flexShrink: 0 }}>
    <span style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: T.muted, pointerEvents: "none" }}>
      {icon}
    </span>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        padding: "8px 10px 8px 28px",
        borderRadius: 9, border: `1px solid ${T.border}`,
        background: T.bg, fontFamily: sans, fontSize: 12,
        color: T.ink, outline: "none", cursor: "pointer",
        appearance: "none",
      }}
    >
      {children}
    </select>
  </div>
);

const Stat: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div style={{ textAlign: "right" }}>
    <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontFamily: serif, fontSize: 32, color: T.ink, lineHeight: 1 }}>{value}</div>
  </div>
);

const FieldLabel: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted }}>{label}</span>
    {children}
  </label>
);

const EmptyState: React.FC = () => (
  <div style={{ padding: "80px 20px", textAlign: "center" }}>
    <CalendarDays size={48} style={{ color: T.muted, opacity: 0.15, margin: "0 auto 16px" }} />
    <h3 style={{ fontFamily: serif, fontSize: 24, color: T.muted, margin: 0 }}>Aucune session trouvée</h3>
    <p style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>Ajustez vos filtres ou créez une nouvelle session.</p>
  </div>
);

// ─── custom dropdown ────────────────────────────────────────────────────────
const FancySelect: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; sub?: string }[];
  placeholder?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}> = ({ label, value, onChange, options, placeholder = "Choisir...", icon, disabled }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const selected = options.find(o => o.value === value);

  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", click);
    return () => window.removeEventListener("mousedown", click);
  }, []);

  return (
    <div ref={containerRef} style={{ display: "flex", flexDirection: "column", gap: 6, position: "relative", opacity: disabled ? 0.5 : 1 }}>
      <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted }}>{label}</span>
      
      <button
        type="button"
        onClick={() => !disabled && setOpen(!open)}
        style={{
          width: "100%", padding: "10px 14px", borderRadius: 10,
          border: `1px solid ${disabled ? T.border : (open ? T.primary : T.border)}`,
          background: disabled ? T.surface : "#fff", display: "flex", alignItems: "center",
          justifyContent: "space-between", cursor: disabled ? "not-allowed" : "pointer",
          transition: "all 150ms",
          boxShadow: open && !disabled ? "0 0 0 3px rgba(228,36,28,0.1)" : "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, overflow: "hidden" }}>
          {icon && <span style={{ color: T.muted, display: "flex" }}>{icon}</span>}
          <span style={{ 
            fontSize: 14, color: selected ? T.ink : T.muted, 
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" 
          }}>
            {selected ? selected.label : placeholder}
          </span>
        </div>
        <ArrowUpDown size={12} style={{ color: T.muted, flexShrink: 0, opacity: 0.5 }} />
      </button>

      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0,
          background: "#fff", border: `1px solid ${T.border}`, borderRadius: 12,
          boxShadow: "0 12px 32px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.06)",
          zIndex: 100, maxHeight: 240, overflowY: "auto", padding: 5,
        }}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => { onChange(o.value); setOpen(false); }}
              style={{
                width: "100%", padding: "8px 12px", borderRadius: 8, border: "none",
                background: o.value === value ? "rgba(228,36,28,0.08)" : "transparent",
                color: o.value === value ? T.primary : T.ink,
                textAlign: "left", cursor: "pointer", display: "flex",
                flexDirection: "column", gap: 2, transition: "background 150ms",
              }}
              onMouseEnter={(e) => { if (o.value !== value) e.currentTarget.style.background = "rgba(0,0,0,0.03)"; }}
              onMouseLeave={(e) => { if (o.value !== value) e.currentTarget.style.background = "transparent"; }}
            >
              <span style={{ fontSize: 13, fontWeight: o.value === value ? 700 : 500 }}>{o.label}</span>
              {o.sub && <span style={{ fontSize: 9, fontFamily: mono, color: T.muted, textTransform: "uppercase" }}>{o.sub}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "10px 12px", borderRadius: 10,
  border: `1px solid ${T.border}`, fontFamily: sans,
  fontSize: 14, color: T.ink, background: "#fff", outline: "none",
  boxSizing: "border-box",
};

const selectStyle: React.CSSProperties = {
  ...inputStyle,
  cursor: "pointer", appearance: "none",
};
