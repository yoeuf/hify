import React, { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  GraduationCap, Search, RotateCcw, Loader2, X, Globe,
  Building2, Check, Trash2, CalendarDays, MapPin, Activity,
  Plus, ChevronDown,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import type {
  Training, TrainingAssignment, TrainingHistory,
  Employee, Department, Year, AssignmentStatus, Grade,
} from "@hify/shared";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import PlusRotateButton from "../../components/ui/PlusRotateButton";

// ─── domain constants ─────────────────────────────────────────────────────────

const STATUS_CFG: Record<AssignmentStatus, { label: string; color: string; bg: string }> = {
  pending:   { label: "En attente",  color: "#92400e", bg: "#fef3c7" },
  approved:  { label: "Approuvée",   color: "#1d4ed8", bg: "#dbeafe" },
  completed: { label: "Réalisée",    color: "#166534", bg: "#dcfce7" },
  rejected:  { label: "Rejetée",     color: "#991b1b", bg: "#fee2e2" },
  urgent:    { label: "Urgente",     color: "#9a3412", bg: "#ffedd5" },
  cancelled: { label: "Annulée",     color: "#374151", bg: "#f3f4f6" },
};
const ALL_STATUSES = Object.keys(STATUS_CFG) as AssignmentStatus[];

const GRADE_CFG: Record<Grade, { label: string; short: string; color: string; bg: string }> = {
  cadre:     { label: "Cadre",     short: "C", color: "#1d4ed8", bg: "#dbeafe" },
  maitrise:  { label: "Maîtrise",  short: "M", color: "#7c3aed", bg: "#ede9fe" },
  execution: { label: "Exécution", short: "E", color: "#166534", bg: "#dcfce7" },
};
const GRADES: Grade[] = ["cadre", "maitrise", "execution"];

const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n);

// ─── quota helpers ────────────────────────────────────────────────────────────

interface Quota { cadre: number; maitrise: number; execution: number }

function parseQuota(notes?: string | null): Quota {
  try { const o = JSON.parse(notes ?? "{}"); return { cadre: o.quota?.cadre ?? 0, maitrise: o.quota?.maitrise ?? 0, execution: o.quota?.execution ?? 0 }; }
  catch { return { cadre: 0, maitrise: 0, execution: 0 }; }
}
function encodeQuota(q: Quota): string { return JSON.stringify({ quota: q }); }
function qTotal(q: Quota) { return q.cadre + q.maitrise + q.execution; }

// ─── form types ───────────────────────────────────────────────────────────────

interface CatalogForm { title: string; location: string; category: "common" | "specific"; is_internal: boolean }
interface DeptEntry   { department_id: string; cadre: string; maitrise: string; execution: string; budget: string }
interface InstanceForm { training_id: string; year_id: string; duration_days: string; depts: DeptEntry[] }

const emptyCatalog  = (): CatalogForm  => ({ title: "", location: "", category: "common", is_internal: false });
const emptyDept     = (): DeptEntry    => ({ department_id: "", cadre: "0", maitrise: "0", execution: "0", budget: "" });
const emptyInstance = (): InstanceForm => ({ training_id: "", year_id: "", duration_days: "", depts: [emptyDept()] });

const catalogValid  = (f: CatalogForm) => f.title.trim().length > 0;
const instanceValid = (f: InstanceForm) =>
  f.training_id !== "" && f.year_id !== "" && parseInt(f.duration_days) > 0 &&
  f.depts.some(d => d.department_id !== "" && (parseInt(d.cadre) + parseInt(d.maitrise) + parseInt(d.execution)) > 0);

// ─── instance aggregate type ──────────────────────────────────────────────────

interface Instance {
  key: string;
  training: Training;
  year: Year;
  assignments: TrainingAssignment[];
  totalBudget: number;
  totalQuota: number;
  totalAssigned: number;
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function Budget() {
  const qc = useQueryClient();

  const [search,         setSearch]         = useState("");
  const [filterCategory, setFilterCategory] = useState<"all"|"common"|"specific">("all");
  const [filterType,     setFilterType]     = useState<"all"|"internal"|"external">("all");
  const [lastRefreshed,  setLastRefreshed]  = useState(new Date().toLocaleTimeString());
  const [expandedKeys,   setExpandedKeys]   = useState<Set<string>>(new Set());

  const [createOpen,   setCreateOpen]   = useState(false);
  const [modalCard,    setModalCard]    = useState<"catalog"|"instance">("catalog");
  const [catalogForm,  setCatalogForm]  = useState<CatalogForm>(emptyCatalog());
  const [instanceForm, setInstanceForm] = useState<InstanceForm>(emptyInstance());
  const [savingC, setSavingC] = useState(false);
  const [savingI, setSavingI] = useState(false);

  const [delInstance, setDelInstance] = useState<Instance | null>(null);
  const [deletingInst, setDeletingInst] = useState(false);
  const [delAssign,   setDelAssign]   = useState<TrainingAssignment | null>(null);
  const [deletingA,   setDeletingA]   = useState(false);

  // ── queries ────────────────────────────────────────────────────────────────
  const { data: trainings   = [], isLoading: lT } = useQuery({ queryKey: ["trainings"],           queryFn: api.trainings.list });
  const { data: assignments = [], isLoading: lA } = useQuery({ queryKey: ["trainingAssignments"], queryFn: api.trainingAssignments.list });
  const { data: histories   = [], isLoading: lH } = useQuery({ queryKey: ["trainingHistories"],   queryFn: api.trainingHistories.list });
  const { data: employees   = [], isLoading: lE } = useQuery({ queryKey: ["employees"],           queryFn: api.employees.list });
  const { data: departments = [], isLoading: lD } = useQuery({ queryKey: ["departments"],         queryFn: api.departments.list });
  const { data: years       = [], isLoading: lY } = useQuery({ queryKey: ["years"],               queryFn: api.years.list });

  // ── derived ────────────────────────────────────────────────────────────────
  const trainingMap = useMemo(() => new Map(trainings.map(t => [t.id, t])),     [trainings]);
  const yearMap     = useMemo(() => new Map(years.map(y => [y.id, y])),         [years]);
  const deptMap     = useMemo(() => new Map(departments.map(d => [d.id, d])),   [departments]);

  // group assignments → instances (training + year)
  const instances = useMemo<Instance[]>(() => {
    const map = new Map<string, TrainingAssignment[]>();
    assignments.forEach(a => {
      const key = `${a.training_id}-${a.year_id}`;
      const list = map.get(key) ?? [];
      list.push(a);
      map.set(key, list);
    });

    const result: Instance[] = [];
    map.forEach((asgns, key) => {
      const training = trainingMap.get(asgns[0].training_id);
      const year     = yearMap.get(asgns[0].year_id);
      if (!training || !year) return;
      const totalBudget   = asgns.reduce((s, a) => s + (a.budget_override ?? 0), 0);
      const totalQuota    = asgns.reduce((s, a) => s + qTotal(parseQuota(a.notes)), 0);
      const totalAssigned = asgns.reduce((s, a) => s + histories.filter(h => h.assignment_id === a.id).length, 0);
      result.push({ key, training, year, assignments: asgns, totalBudget, totalQuota, totalAssigned });
    });

    return result.sort((a, b) => b.year.value - a.year.value);
  }, [assignments, histories, trainingMap, yearMap]);

  const filtered = useMemo(() => instances.filter(inst => {
    if (search && !inst.training.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterCategory !== "all" && inst.training.category !== filterCategory) return false;
    if (filterType === "internal" && !inst.training.is_internal) return false;
    if (filterType === "external" &&  inst.training.is_internal) return false;
    return true;
  }), [instances, search, filterCategory, filterType]);

  const totalBudgetAll  = useMemo(() => instances.reduce((s, i) => s + i.totalBudget, 0), [instances]);
  const totalPlannedAll = useMemo(() => instances.reduce((s, i) => s + i.totalQuota, 0),  [instances]);

  // ── handlers ───────────────────────────────────────────────────────────────
  const handleRefresh = async () => {
    await qc.invalidateQueries();
    setLastRefreshed(new Date().toLocaleTimeString());
  };

  const toggleExpand = (key: string) => setExpandedKeys(prev => {
    const next = new Set(prev);
    next.has(key) ? next.delete(key) : next.add(key);
    return next;
  });

  const handleCreateCatalog = async () => {
    if (!catalogValid(catalogForm)) return;
    setSavingC(true);
    try {
      await api.trainings.create({ title: catalogForm.title.trim(), location: catalogForm.location.trim() || undefined, category: catalogForm.category, is_internal: catalogForm.is_internal });
      await qc.invalidateQueries({ queryKey: ["trainings"] });
      setCreateOpen(false); setCatalogForm(emptyCatalog());
    } finally { setSavingC(false); }
  };

  const handleCreateInstance = async () => {
    if (!instanceValid(instanceForm)) return;
    setSavingI(true);
    try {
      for (const d of instanceForm.depts) {
        if (!d.department_id) continue;
        const quota: Quota = { cadre: parseInt(d.cadre)||0, maitrise: parseInt(d.maitrise)||0, execution: parseInt(d.execution)||0 };
        if (qTotal(quota) === 0) continue;
        await api.trainingAssignments.create({
          training_id:    parseInt(instanceForm.training_id),
          department_id:  parseInt(d.department_id),
          year_id:        parseInt(instanceForm.year_id),
          duration_days:  parseInt(instanceForm.duration_days) || 1,
          status:         "pending",
          is_reallocated: false,
          budget_override: parseFloat(d.budget) || undefined,
          notes:          encodeQuota(quota),
        });
      }
      await qc.invalidateQueries({ queryKey: ["trainingAssignments"] });
      setCreateOpen(false); setInstanceForm(emptyInstance());
    } finally { setSavingI(false); }
  };

  const handleDeleteInstance = async () => {
    if (!delInstance) return;
    setDeletingInst(true);
    try {
      for (const a of delInstance.assignments) {
        if (a.id) await api.trainingAssignments.delete(a.id);
      }
      await qc.invalidateQueries({ queryKey: ["trainingAssignments"] });
      await qc.invalidateQueries({ queryKey: ["trainingHistories"] });
      setDelInstance(null);
      setExpandedKeys(prev => { const n = new Set(prev); n.delete(delInstance.key); return n; });
    } finally { setDeletingInst(false); }
  };

  const handleDeleteAssign = async () => {
    if (!delAssign?.id) return;
    setDeletingA(true);
    try {
      await api.trainingAssignments.delete(delAssign.id);
      await qc.invalidateQueries({ queryKey: ["trainingAssignments"] });
      await qc.invalidateQueries({ queryKey: ["trainingHistories"] });
      setDelAssign(null);
    } finally { setDeletingA(false); }
  };

  if (lT || lA || lH || lE || lD || lY) {
    return (
      <div style={{ height: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <Loader2 className="animate-spin" size={32} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>Chargement…</span>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 100 }}>
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 48, gap: 32 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", color: T.muted }}>Hify · Finance</span>
            <div style={{ height: 1, width: 20, background: T.border }} />
            <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.primary, display: "flex", alignItems: "center", gap: 4 }}>
              <Activity size={12} /> Plan de formation
            </span>
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 72, lineHeight: 0.95, letterSpacing: "-0.02em", margin: 0, fontWeight: 400, color: T.ink }}>
            Formations <span style={{ fontStyle: "italic", color: T.primary }}>& instances</span>
          </h1>
          <p style={{ color: T.ink2, fontSize: 16, marginTop: 16, maxWidth: 600, lineHeight: 1.6 }}>
            Instances de formation par exercice — cliquez sur une ligne pour voir les sous-directions et affecter les employés.
          </p>
        </div>
        <div style={{ display: "flex", gap: 16, flexShrink: 0 }}>
          <StatTile label="Instances"     value={instances.length} />
          <StatTile label="Places prévues" value={totalPlannedAll} />
          <StatTile label="Assignés"       value={histories.length} />
        </div>
      </div>

      {/* ── Budget strip ──────────────────────────────────────────────────── */}
      {instances.length > 0 && (
        <div style={{ padding: "18px 24px", marginBottom: 24, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 18, display: "flex", alignItems: "center", gap: 40 }}>
          <div>
            <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.16em", marginBottom: 4 }}>Budget total engagé</div>
            <div style={{ fontFamily: mono, fontSize: 20, fontWeight: 700, color: T.ink }}>{fmt(totalBudgetAll)} <span style={{ fontSize: 11, color: T.muted }}>DA</span></div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, fontWeight: 700 }}>Taux d'affectation</span>
              <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, color: T.primary }}>
                {totalPlannedAll > 0 ? Math.round((histories.length / totalPlannedAll) * 100) : 0}%
              </span>
            </div>
            <div style={{ height: 6, background: "rgba(0,0,0,0.05)", borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${totalPlannedAll > 0 ? (histories.length / totalPlannedAll) * 100 : 0}%`, background: T.primary, borderRadius: 3, transition: "width 800ms cubic-bezier(0.34,1.56,0.64,1)" }} />
            </div>
          </div>
          <div style={{ fontFamily: mono, fontSize: 11, color: T.muted }}>{trainings.length} formation{trainings.length !== 1 ? "s" : ""} au catalogue</div>
        </div>
      )}

      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 12px", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20, boxShadow: "0 2px 10px rgba(0,0,0,0.03)", marginBottom: 24, position: "sticky", top: 24, zIndex: 10 }}>
        <Search size={16} style={{ color: T.muted, opacity: 0.5, flexShrink: 0, marginLeft: 4 }} />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher une formation…"
          style={{ flex: 1, height: 44, border: "none", background: "transparent", fontFamily: sans, fontSize: 14, color: T.ink, outline: "none" }} />
        {search && <button onClick={() => setSearch("")} style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, display: "flex" }}><X size={14} /></button>}
        <div style={{ width: 1, height: 28, background: T.border }} />
        <FPills options={[{ v: "all", l: "Toutes" }, { v: "common", l: "Communes" }, { v: "specific", l: "Spécifiques" }]} value={filterCategory} onChange={v => setFilterCategory(v as typeof filterCategory)} />
        <FPills options={[{ v: "all", l: "Tous" }, { v: "internal", l: "Internes" }, { v: "external", l: "Externes" }]} value={filterType} onChange={v => setFilterType(v as typeof filterType)} />
        <div style={{ width: 1, height: 28, background: T.border }} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", padding: "0 8px" }}>
          <span style={{ fontSize: 9, fontWeight: 800, color: T.muted, textTransform: "uppercase" }}>Mis à jour</span>
          <span style={{ fontSize: 11, fontWeight: 600, color: T.ink2, fontFamily: mono }}>{lastRefreshed}</span>
        </div>
        <button onClick={handleRefresh} style={{ background: T.elevated, border: `1px solid ${T.border}`, cursor: "pointer", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 12 }}>
          <RotateCcw size={16} />
        </button>
        <PlusRotateButton onClick={() => setCreateOpen(true)} style={{ width: 44, height: 44, borderRadius: 14 }} />
      </div>

      {/* ── Column headers ────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 72px 72px 72px 140px 120px 40px", padding: "8px 24px", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted }}>
        <div>Formation</div>
        <div style={{ textAlign: "center" }}>Année</div>
        <div style={{ textAlign: "center" }}>Depts</div>
        <div style={{ textAlign: "center" }}>Places</div>
        <div>Budget</div>
        <div>Assignés</div>
        <div />
      </div>

      {/* ── Instance list ─────────────────────────────────────────────────── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {filtered.map(inst => (
          <InstanceRow
            key={inst.key}
            instance={inst}
            expanded={expandedKeys.has(inst.key)}
            onToggle={() => toggleExpand(inst.key)}
            employees={employees}
            histories={histories}
            deptMap={deptMap}
            onDeleteInstance={() => setDelInstance(inst)}
            onDeleteAssign={a => setDelAssign(a)}
            qc={qc}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div style={{ padding: "80px 20px", textAlign: "center" }}>
          <GraduationCap size={48} style={{ color: T.muted, opacity: 0.1, margin: "0 auto 20px", display: "block" }} />
          <h3 style={{ fontFamily: serif, fontSize: 28, color: T.ink, fontStyle: "italic", margin: "0 0 12px" }}>
            {search || filterCategory !== "all" || filterType !== "all" ? "Aucun résultat." : "Aucune instance de formation."}
          </h3>
          {!search && filterCategory === "all" && filterType === "all" && (
            <button onClick={() => setCreateOpen(true)} style={{ background: T.primary, color: "#fff", border: "none", padding: "10px 24px", borderRadius: 10, cursor: "pointer", fontFamily: sans, fontSize: 13, fontWeight: 600 }}>
              Créer la première instance
            </button>
          )}
        </div>
      )}

      {/* ── Create modal ─────────────────────────────────────────────────── */}
      {createOpen && (
        <CreateModal
          card={modalCard} onCardChange={setModalCard}
          catalogForm={catalogForm} setCatalogForm={setCatalogForm}
          instanceForm={instanceForm} setInstanceForm={setInstanceForm}
          trainings={trainings} departments={departments} years={years}
          savingC={savingC} savingI={savingI}
          onSaveCatalog={handleCreateCatalog} onSaveInstance={handleCreateInstance}
          onClose={() => { setCreateOpen(false); setCatalogForm(emptyCatalog()); setInstanceForm(emptyInstance()); }}
        />
      )}

      {/* ── Delete dialogs ────────────────────────────────────────────────── */}
      <DeleteConfirmDialog
        open={delInstance != null} onClose={() => setDelInstance(null)} onConfirm={handleDeleteInstance} loading={deletingInst}
        title="Supprimer l'instance" confirmLabel="Supprimer"
        description={`L'instance « ${delInstance?.training.title} » (${delInstance?.year.value}) et toutes ses affectations de départements seront supprimées.`}
      />
      <DeleteConfirmDialog
        open={delAssign != null} onClose={() => setDelAssign(null)} onConfirm={handleDeleteAssign} loading={deletingA}
        title="Supprimer la sous-direction" confirmLabel="Supprimer"
        description={`Cette affectation de sous-direction et ses employés assignés seront supprimés.`}
      />

      <style>{`
        @keyframes modalFadeIn { from { opacity:0; transform: scale(0.96) translateY(8px); } to { opacity:1; transform: scale(1) translateY(0); } }
        .i-row-hd:hover { background: rgba(0,0,0,0.01); }
        .emp-chip { transition: all 150ms; }
        .emp-chip:not(:disabled):hover { opacity: 0.75; }
        select:focus, input:focus { border-color: ${T.primary} !important; outline: none; }
      `}</style>
    </div>
  );
}

// ─── instance row (accordion) ─────────────────────────────────────────────────

interface InstanceRowProps {
  instance: Instance;
  expanded: boolean;
  onToggle: () => void;
  employees: Employee[];
  histories: TrainingHistory[];
  deptMap: Map<number | undefined, Department>;
  onDeleteInstance: () => void;
  onDeleteAssign: (a: TrainingAssignment) => void;
  qc: ReturnType<typeof useQueryClient>;
}

const InstanceRow: React.FC<InstanceRowProps> = ({ instance: inst, expanded, onToggle, employees, histories, deptMap, onDeleteInstance, onDeleteAssign, qc }) => {
  const t   = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const [assignTarget, setAssignTarget] = useState<TrainingAssignment | null>(null);

  return (
    <div style={{ background: T.surface, border: `1px solid ${expanded ? T.primary : T.border}`, borderRadius: 18, overflow: "hidden", transition: "border-color 180ms", boxShadow: "0 2px 4px rgba(0,0,0,0.01)" }}>
      {/* ── summary row ── */}
      <div
        className="i-row-hd"
        onClick={onToggle}
        style={{ display: "grid", gridTemplateColumns: "2fr 72px 72px 72px 140px 120px 40px", alignItems: "center", padding: "20px 24px", cursor: "pointer", transition: "background 150ms" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 11, flexShrink: 0, background: "rgba(211,30,40,0.07)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <GraduationCap size={20} />
          </div>
          <div>
            <h3 style={{ fontFamily: serif, fontSize: 18, fontWeight: 400, margin: "0 0 5px", color: T.ink, lineHeight: 1.1 }}>{t.title}</h3>
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
              <Bdg label={t.category === "common" ? "Commune" : "Spécifique"} color={t.category === "common" ? "#1d4ed8" : "#7c3aed"} bg={t.category === "common" ? "#dbeafe" : "#ede9fe"} />
              <Bdg label={t.is_internal ? "Interne" : "Externe"} color={t.is_internal ? "#166534" : "#92400e"} bg={t.is_internal ? "#dcfce7" : "#fef3c7"} icon={t.is_internal ? <Building2 size={9}/> : <Globe size={9}/>} />
              {t.location && <Bdg label={t.location} color={T.muted} bg="rgba(0,0,0,0.04)" icon={<MapPin size={9}/>} />}
            </div>
          </div>
        </div>
        <div style={{ textAlign: "center", fontFamily: mono, fontSize: 14, fontWeight: 700, color: T.ink }}>{inst.year.value}</div>
        <div style={{ textAlign: "center", fontFamily: mono, fontSize: 16, fontWeight: 700, color: T.ink }}>{inst.assignments.length}</div>
        <div style={{ textAlign: "center", fontFamily: mono, fontSize: 16, fontWeight: 700, color: T.ink }}>{inst.totalQuota}</div>
        <div>
          {inst.totalBudget > 0
            ? <><span style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: T.ink }}>{fmt(inst.totalBudget)}</span>{" "}<span style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>DA</span></>
            : <span style={{ fontFamily: mono, fontSize: 12, color: T.muted }}>—</span>}
        </div>
        <div>
          <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: T.ink, marginBottom: 5 }}>
            {inst.totalAssigned}<span style={{ color: T.muted, fontSize: 11 }}>/{inst.totalQuota}</span>
          </div>
          <div style={{ height: 4, background: "rgba(0,0,0,0.05)", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: T.primary, borderRadius: 2, transition: "width 600ms cubic-bezier(0.34,1.56,0.64,1)" }} />
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", color: T.muted, transition: "transform 220ms", transform: expanded ? "rotate(180deg)" : "none" }}>
          <ChevronDown size={18} />
        </div>
      </div>

      {/* ── expanded: dept card grid ── */}
      {expanded && (
        <div style={{ borderTop: `1px solid ${T.border}`, background: "rgba(0,0,0,0.01)", padding: "20px 24px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.16em", color: T.muted }}>
              Sous-directions — cliquez pour affecter les employés
            </span>
            <button
              onClick={e => { e.stopPropagation(); onDeleteInstance(); }}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 9, border: "1px solid rgba(239,68,68,0.25)", background: "rgba(239,68,68,0.06)", cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", color: "#ef4444" }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(239,68,68,0.1)"; e.currentTarget.style.borderColor = "#ef4444"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(239,68,68,0.06)"; e.currentTarget.style.borderColor = "rgba(239,68,68,0.25)"; }}
            >
              <Trash2 size={12} /> Supprimer l'instance
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
            {inst.assignments.map(a => (
              <DeptCard
                key={a.id}
                assignment={a}
                dept={deptMap.get(a.department_id)}
                histories={histories.filter(h => h.assignment_id === a.id)}
                employees={employees.filter(e => e.department_id === a.department_id && e.is_active)}
                onClick={() => setAssignTarget(a)}
                onDelete={() => onDeleteAssign(a)}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── assignment modal ── */}
      {assignTarget && (
        <AssignModal
          assignment={assignTarget}
          dept={deptMap.get(assignTarget.department_id)}
          training={inst.training}
          year={inst.year}
          employees={employees.filter(e => e.department_id === assignTarget.department_id && e.is_active)}
          histories={histories.filter(h => h.assignment_id === assignTarget.id)}
          onClose={() => setAssignTarget(null)}
          qc={qc}
        />
      )}
    </div>
  );
};

// ─── dept card ────────────────────────────────────────────────────────────────

const DeptCard: React.FC<{
  assignment: TrainingAssignment;
  dept?: Department;
  histories: TrainingHistory[];
  employees: Employee[];
  onClick: () => void;
  onDelete: () => void;
}> = ({ assignment: a, dept, histories, employees, onClick, onDelete }) => {
  const quota = parseQuota(a.notes);
  const total = qTotal(quota);
  const assigned = histories.length;
  const pct = total > 0 ? Math.round((assigned / total) * 100) : 0;
  const cfg = STATUS_CFG[a.status];
  const complete = assigned >= total && total > 0;

  return (
    <div
      className="dept-card"
      onClick={onClick}
      style={{ background: T.bg, border: `1.5px solid ${T.border}`, borderRadius: 16, padding: "18px 18px 16px", cursor: "pointer", display: "flex", flexDirection: "column", gap: 12, position: "relative", transition: "border-color 180ms, box-shadow 180ms, transform 180ms" }}
    >
      {/* delete btn */}
      <button
        onClick={e => { e.stopPropagation(); onDelete(); }}
        style={{ position: "absolute", top: 12, right: 12, width: 26, height: 26, borderRadius: 7, border: "1px solid rgba(239,68,68,0.2)", background: "rgba(239,68,68,0.05)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#ef4444", opacity: 0.7 }}
        onMouseEnter={e => e.currentTarget.style.opacity = "1"}
        onMouseLeave={e => e.currentTarget.style.opacity = "0.7"}
      >
        <Trash2 size={11} />
      </button>

      {/* icon + name */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(211,30,40,0.08)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Building2 size={17} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 700, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", paddingRight: 28 }}>
            {dept?.name ?? `Dept #${a.department_id}`}
          </div>
          <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: T.muted, textTransform: "uppercase", marginTop: 2 }}>
            {a.duration_days} jour{a.duration_days !== 1 ? "s" : ""}
            {a.budget_override ? ` · ${fmt(a.budget_override)} DA` : ""}
          </div>
        </div>
      </div>

      {/* quota pills */}
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        {GRADES.map(g => {
          const cap = quota[g];
          if (cap === 0) return null;
          const gc  = GRADE_CFG[g];
          const cnt = histories.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
          const full = cnt >= cap;
          return (
            <span key={g} style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 6, background: full ? gc.bg : "rgba(0,0,0,0.04)", color: full ? gc.color : T.muted, border: `1px solid ${full ? gc.color + "44" : "transparent"}` }}>
              {gc.short} {cnt}/{cap}
            </span>
          );
        })}
      </div>

      {/* progress + status */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.muted }}>{assigned}/{total} affectés</span>
          <span style={{ fontSize: 9, fontWeight: 800, textTransform: "uppercase", padding: "2px 7px", borderRadius: 5, background: cfg.bg, color: cfg.color, fontFamily: mono }}>
            {cfg.label}
          </span>
        </div>
        <div style={{ height: 5, background: "rgba(0,0,0,0.05)", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: complete ? "#22c55e" : T.primary, borderRadius: 3, transition: "width 500ms cubic-bezier(0.34,1.56,0.64,1)" }} />
        </div>
      </div>
    </div>
  );
};

// ─── assign modal (full-page overlay) ────────────────────────────────────────

const AssignModal: React.FC<{
  assignment: TrainingAssignment;
  dept?: Department;
  training: Training;
  year: Year;
  employees: Employee[];
  histories: TrainingHistory[];
  onClose: () => void;
  qc: ReturnType<typeof useQueryClient>;
}> = ({ assignment: a, dept, training, year, employees, histories, onClose, qc }) => {
  const [status, setStatus] = useState<AssignmentStatus>(a.status);
  const [updSt,  setUpdSt]  = useState(false);

  const quota      = parseQuota(a.notes);
  const assignedIds = useMemo(() => new Set(histories.map(h => h.employee_id)), [histories]);

  const handleStatus = async (s: AssignmentStatus) => {
    setStatus(s); setUpdSt(true);
    try { await api.trainingAssignments.update(a.id!, { status: s }); await qc.invalidateQueries({ queryKey: ["trainingAssignments"] }); }
    finally { setUpdSt(false); }
  };

  const toggleEmp = async (emp: Employee) => {
    const existing = histories.find(h => h.employee_id === emp.id);
    if (existing?.id) {
      await api.trainingHistories.delete(existing.id);
    } else {
      const alreadyCount = histories.filter(h => employees.find(e => e.id === h.employee_id)?.grade === emp.grade).length;
      if (alreadyCount >= quota[emp.grade]) return;
      await api.trainingHistories.create({ employee_id: emp.id!, assignment_id: a.id!, outcome: "partial" });
    }
    await qc.invalidateQueries({ queryKey: ["trainingHistories"] });
  };

  const cfg = STATUS_CFG[status];
  const totalAssigned = histories.length;
  const totalQuota = qTotal(quota);
  const allComplete = GRADES.every(g => quota[g] === 0 || histories.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length >= quota[g]);

  // close on Escape
  React.useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "32px 24px" }}>
      {/* backdrop */}
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(12,10,8,0.5)", backdropFilter: "blur(6px)", animation: "panelBackdropIn 200ms ease-out" }} />

      {/* modal page */}
      <div style={{
        position: "relative", width: "100%", maxWidth: 740,
        maxHeight: "88vh", background: T.bg,
        borderRadius: 28, border: `1px solid ${T.border}`,
        boxShadow: "0 48px 96px -24px rgba(0,0,0,0.35), 0 24px 48px -12px rgba(0,0,0,0.15)",
        overflow: "hidden", display: "flex", flexDirection: "column",
        animation: "assignModalIn 280ms cubic-bezier(0.22,1,0.36,1)",
      }}>
        {/* ── header ── */}
        <div style={{ padding: "28px 32px 24px", borderBottom: `1px solid ${T.border}`, background: T.bg, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 20, marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
              <div style={{ width: 52, height: 52, borderRadius: 15, flexShrink: 0, background: "rgba(211,30,40,0.08)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Building2 size={24} />
              </div>
              <div>
                <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.16em", marginBottom: 4 }}>
                  Affectation des employés
                </div>
                <h2 style={{ fontFamily: serif, fontSize: 26, fontWeight: 400, margin: "0 0 6px", color: T.ink, lineHeight: 1.1 }}>
                  {dept?.name ?? `Département #${a.department_id}`}
                </h2>
                <div style={{ fontFamily: sans, fontSize: 13, color: T.ink2 }}>
                  {training.title} · <span style={{ fontFamily: mono, fontWeight: 700 }}>{year.value}</span>
                  {a.budget_override ? <span style={{ color: T.muted }}> · {fmt(a.budget_override)} DA</span> : null}
                </div>
              </div>
            </div>
            <button onClick={onClose} style={{ width: 36, height: 36, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, flexShrink: 0 }}>
              <X size={15} />
            </button>
          </div>

          {/* status row + quota summary */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: T.muted, textTransform: "uppercase" }}>Statut</span>
              <select value={status} onChange={e => handleStatus(e.target.value as AssignmentStatus)} disabled={updSt}
                style={{ height: 30, padding: "0 26px 0 10px", borderRadius: 8, border: `1px solid ${cfg.color}44`, background: cfg.bg, color: cfg.color, fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", cursor: "pointer", appearance: "none", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 8px center" }}>
                {ALL_STATUSES.map(s => <option key={s} value={s}>{STATUS_CFG[s].label}</option>)}
              </select>
              {updSt && <Loader2 size={12} className="animate-spin" style={{ color: T.muted }} />}
            </div>
            <div style={{ height: 20, width: 1, background: T.border }} />
            {/* quota pills */}
            {GRADES.map(g => {
              const cap = quota[g]; if (cap === 0) return null;
              const gc  = GRADE_CFG[g];
              const cnt = histories.filter(h => employees.find(e => e.id === h.employee_id)?.grade === g).length;
              return (
                <span key={g} style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: mono, fontSize: 11, fontWeight: 800, padding: "3px 10px", borderRadius: 7, background: cnt >= cap ? gc.bg : "rgba(0,0,0,0.04)", color: cnt >= cap ? gc.color : T.muted, border: `1px solid ${cnt >= cap ? gc.color + "44" : "transparent"}` }}>
                  {cnt >= cap && <Check size={11} />}
                  {gc.label} {cnt}/{cap}
                </span>
              );
            })}
            <div style={{ marginLeft: "auto", fontFamily: mono, fontSize: 11, fontWeight: 700, color: allComplete ? "#166534" : T.muted, display: "flex", alignItems: "center", gap: 5 }}>
              {allComplete && <Check size={13} style={{ color: "#22c55e" }} />}
              {totalAssigned}/{totalQuota} affectés
            </div>
          </div>
        </div>

        {/* ── body: grade sections ── */}
        <div style={{ flex: 1, overflowY: "auto", padding: "28px 32px", display: "flex", flexDirection: "column", gap: 32 }}>
          {GRADES.map(grade => {
            const cap  = quota[grade];
            if (cap === 0) return null;
            const gc   = GRADE_CFG[grade];
            const emps = employees.filter(e => e.grade === grade);
            const assignedCount = histories.filter(h => emps.some(e => e.id === h.employee_id)).length;
            const full = assignedCount >= cap;

            return (
              <div key={grade}>
                {/* section header */}
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: gc.color }} />
                    <span style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, color: T.ink }}>{gc.label}</span>
                  </div>
                  <span style={{ fontFamily: mono, fontSize: 12, fontWeight: 800, color: full ? gc.color : T.muted }}>
                    {assignedCount}/{cap}
                  </span>
                  {full && (
                    <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 800, fontFamily: mono, textTransform: "uppercase", color: gc.color, background: gc.bg, padding: "2px 8px", borderRadius: 6 }}>
                      <Check size={11} /> Complet
                    </span>
                  )}
                  {!full && assignedCount > 0 && (
                    <span style={{ fontSize: 10, fontWeight: 800, fontFamily: mono, textTransform: "uppercase", color: "#92400e", background: "#fef3c7", padding: "2px 8px", borderRadius: 6 }}>
                      {cap - assignedCount} place{cap - assignedCount > 1 ? "s" : ""} restante{cap - assignedCount > 1 ? "s" : ""}
                    </span>
                  )}
                  <div style={{ flex: 1, height: 1, background: T.border }} />
                </div>

                {emps.length === 0 ? (
                  <p style={{ fontFamily: sans, fontSize: 13, color: T.muted, margin: 0, fontStyle: "italic" }}>
                    Aucun employé actif de grade {gc.label.toLowerCase()} dans cette sous-direction.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {emps.map(emp => {
                      const isAssigned = assignedIds.has(emp.id!);
                      const isDisabled = !isAssigned && full;
                      return (
                        <button
                          key={emp.id}
                          onClick={() => !isDisabled && toggleEmp(emp)}
                          disabled={isDisabled}
                          title={emp.speciality ?? undefined}
                          style={{
                            display: "flex", alignItems: "center", gap: 7,
                            padding: "8px 14px", borderRadius: 10,
                            cursor: isDisabled ? "not-allowed" : "pointer",
                            border: `1.5px solid ${isAssigned ? gc.color : T.border}`,
                            background: isAssigned ? gc.bg : T.surface,
                            color: isAssigned ? gc.color : isDisabled ? T.muted : T.ink,
                            fontFamily: sans, fontSize: 13, fontWeight: isAssigned ? 700 : 500,
                            opacity: isDisabled ? 0.3 : 1,
                            transition: "all 140ms",
                            boxShadow: isAssigned ? `0 0 0 3px ${gc.color}18` : "none",
                          }}
                        >
                          {isAssigned
                            ? <Check size={13} />
                            : <div style={{ width: 13, height: 13, borderRadius: "50%", border: `1.5px solid ${T.border}` }} />
                          }
                          {emp.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {!allComplete && totalAssigned > 0 && (
            <div style={{ padding: "12px 16px", borderRadius: 11, background: "#fffbeb", border: "1px solid #fde68a", fontFamily: sans, fontSize: 13, color: "#92400e" }}>
              Quota incomplet — certaines places restent à affecter dans cette sous-direction.
            </div>
          )}
          {allComplete && totalQuota > 0 && (
            <div style={{ padding: "12px 16px", borderRadius: 11, background: "#f0fdf4", border: "1px solid #bbf7d0", fontFamily: sans, fontSize: 13, color: "#166534", display: "flex", alignItems: "center", gap: 8 }}>
              <Check size={15} /> Tous les quotas sont atteints pour cette sous-direction.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── create modal ─────────────────────────────────────────────────────────────

interface CreateModalProps {
  card: "catalog" | "instance";
  onCardChange: (c: "catalog" | "instance") => void;
  catalogForm: CatalogForm;  setCatalogForm: React.Dispatch<React.SetStateAction<CatalogForm>>;
  instanceForm: InstanceForm; setInstanceForm: React.Dispatch<React.SetStateAction<InstanceForm>>;
  trainings: Training[]; departments: Department[]; years: Year[];
  savingC: boolean; savingI: boolean;
  onSaveCatalog: () => void; onSaveInstance: () => void; onClose: () => void;
}

const CreateModal: React.FC<CreateModalProps> = (p) => (
  <div style={{ position: "fixed", inset: 0, zIndex: 9000, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
    onKeyDown={e => e.key === "Escape" && p.onClose()}>
    <div onClick={p.onClose} style={{ position: "absolute", inset: 0, background: "rgba(16,14,12,0.35)", backdropFilter: "blur(6px)" }} />
    <div style={{ position: "relative", width: "100%", maxWidth: p.card === "instance" ? 580 : 480, background: "#fff", borderRadius: 24, border: "1px solid rgba(0,0,0,0.07)", boxShadow: "0 32px 64px -16px rgba(0,0,0,0.18)", animation: "modalFadeIn 250ms cubic-bezier(0.22,1,0.36,1)", maxHeight: "90vh", overflow: "hidden", display: "flex", flexDirection: "column" }}>
      {/* header */}
      <div style={{ padding: "22px 26px 18px", borderBottom: "1px solid rgba(0,0,0,0.06)", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(211,30,40,0.08)", color: T.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <GraduationCap size={17} />
          </div>
          <h2 style={{ fontFamily: serif, fontSize: 20, fontWeight: 400, margin: 0, color: T.ink }}>Nouvelle formation</h2>
        </div>
        <button onClick={p.onClose} style={{ width: 30, height: 30, borderRadius: 8, border: `1px solid ${T.border}`, background: T.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}>
          <X size={13} />
        </button>
      </div>

      {/* two-card switcher */}
      <div style={{ padding: "16px 26px 0", flexShrink: 0 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {(["catalog", "instance"] as const).map(card => (
            <button key={card} onClick={() => p.onCardChange(card)} style={{ padding: "12px", borderRadius: 12, cursor: "pointer", textAlign: "left", border: `2px solid ${p.card === card ? T.primary : T.border}`, background: p.card === card ? "rgba(211,30,40,0.04)" : T.surface, transition: "all 160ms" }}>
              <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", color: p.card === card ? T.primary : T.muted, marginBottom: 4 }}>
                {card === "catalog" ? "Catalogue" : "Instance"}
              </div>
              <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: p.card === card ? T.ink : T.ink2 }}>
                {card === "catalog" ? "Ajouter au catalogue" : "Créer une instance"}
              </div>
              <div style={{ fontFamily: sans, fontSize: 11, color: T.muted, marginTop: 2, lineHeight: 1.4 }}>
                {card === "catalog" ? "Nouveau titre de formation" : "Quotas et budgets par département"}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* form */}
      <div style={{ padding: "18px 26px 22px", overflowY: "auto", flex: 1 }}>
        {p.card === "catalog"
          ? <CatalogCard form={p.catalogForm} setForm={p.setCatalogForm} saving={p.savingC} onSave={p.onSaveCatalog} onClose={p.onClose} />
          : <InstanceCard form={p.instanceForm} setForm={p.setInstanceForm} trainings={p.trainings} departments={p.departments} years={p.years} saving={p.savingI} onSave={p.onSaveInstance} onClose={p.onClose} />
        }
      </div>
    </div>
  </div>
);

// ─── catalog card ─────────────────────────────────────────────────────────────

const CatalogCard: React.FC<{ form: CatalogForm; setForm: React.Dispatch<React.SetStateAction<CatalogForm>>; saving: boolean; onSave: () => void; onClose: () => void }> = ({ form, setForm, saving, onSave, onClose }) => {
  const set = <K extends keyof CatalogForm>(k: K, v: CatalogForm[K]) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
      <div><FL>Intitulé *</FL><input autoFocus value={form.title} onChange={e => set("title", e.target.value)} placeholder="ex. Sécurité incendie niveau 1" style={IS()} /></div>
      <div><FL>Lieu / organisme</FL><input value={form.location} onChange={e => set("location", e.target.value)} placeholder="ex. Centre de formation Alger" style={IS()} /></div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div>
          <FL>Catégorie</FL>
          <div style={{ display: "flex", gap: 5 }}>
            {(["common", "specific"] as const).map(cat => (
              <button key={cat} onClick={() => set("category", cat)} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: `1.5px solid ${form.category === cat ? "#1d4ed8" : T.border}`, background: form.category === cat ? "#dbeafe" : T.surface, color: form.category === cat ? "#1d4ed8" : T.ink2, cursor: "pointer", fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", transition: "all 140ms" }}>
                {cat === "common" ? "Commune" : "Spécifique"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <FL>Type</FL>
          <div style={{ display: "flex", gap: 5 }}>
            {([true, false] as const).map(internal => (
              <button key={String(internal)} onClick={() => set("is_internal", internal)} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: `1.5px solid ${form.is_internal === internal ? "#166534" : T.border}`, background: form.is_internal === internal ? "#dcfce7" : T.surface, color: form.is_internal === internal ? "#166534" : T.ink2, cursor: "pointer", fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", transition: "all 140ms" }}>
                {internal ? "Interne" : "Externe"}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
        <Gbtn onClick={onClose} disabled={saving}>Annuler</Gbtn>
        <Pbtn onClick={onSave} disabled={saving || !catalogValid(form)} loading={saving}>Ajouter au catalogue</Pbtn>
      </div>
    </div>
  );
};

// ─── instance card ────────────────────────────────────────────────────────────

const InstanceCard: React.FC<{ form: InstanceForm; setForm: React.Dispatch<React.SetStateAction<InstanceForm>>; trainings: Training[]; departments: Department[]; years: Year[]; saving: boolean; onSave: () => void; onClose: () => void }> = ({ form, setForm, trainings, departments, years, saving, onSave, onClose }) => {
  const set     = <K extends keyof InstanceForm>(k: K, v: InstanceForm[K]) => setForm(f => ({ ...f, [k]: v }));
  const setDept = (i: number, k: keyof DeptEntry, v: string) => setForm(f => { const d = [...f.depts]; d[i] = { ...d[i], [k]: v }; return { ...f, depts: d }; });
  const addDept    = () => setForm(f => ({ ...f, depts: [...f.depts, emptyDept()] }));
  const removeDept = (i: number) => setForm(f => ({ ...f, depts: f.depts.filter((_, j) => j !== i) }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 10 }}>
        <div>
          <FL>Formation *</FL>
          <select value={form.training_id} onChange={e => set("training_id", e.target.value)} style={SS()}>
            <option value="">Choisir…</option>
            {trainings.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </div>
        <div>
          <FL>Exercice *</FL>
          <select value={form.year_id} onChange={e => set("year_id", e.target.value)} style={SS()}>
            <option value="">Année…</option>
            {years.map(y => <option key={y.id} value={y.id}>{y.value}</option>)}
          </select>
        </div>
      </div>
      <div style={{ maxWidth: 200 }}>
        <FL>Durée (jours) *</FL>
        <input type="number" min={1} value={form.duration_days} onChange={e => set("duration_days", e.target.value)} placeholder="ex. 3" style={IS()} />
      </div>

      {/* dept rows */}
      <div>
        {/* column labels */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 44px 44px 44px 110px 26px", gap: 6, padding: "0 0 6px", fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted }}>
          <div>Sous-direction</div>
          <div style={{ textAlign: "center", color: GRADE_CFG.cadre.color }}>C</div>
          <div style={{ textAlign: "center", color: GRADE_CFG.maitrise.color }}>M</div>
          <div style={{ textAlign: "center", color: GRADE_CFG.execution.color }}>E</div>
          <div>Budget (DA)</div>
          <div />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          {form.depts.map((d, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 44px 44px 44px 110px 26px", gap: 6, alignItems: "center" }}>
              <select value={d.department_id} onChange={e => setDept(i, "department_id", e.target.value)} style={SS()}>
                <option value="">Département…</option>
                {departments.map(dep => <option key={dep.id} value={dep.id}>{dep.name}</option>)}
              </select>
              {(["cadre", "maitrise", "execution"] as const).map(grade => (
                <input key={grade} type="number" min={0} value={d[grade]} onChange={e => setDept(i, grade, e.target.value)}
                  style={{ ...IS(), padding: "0 4px", textAlign: "center", fontFamily: mono, fontWeight: 800, fontSize: 13, color: GRADE_CFG[grade].color, background: GRADE_CFG[grade].bg + "55" }} />
              ))}
              <input type="number" min={0} value={d.budget} onChange={e => setDept(i, "budget", e.target.value)} placeholder="Optionnel" style={IS()} />
              <button onClick={() => removeDept(i)} disabled={form.depts.length === 1}
                style={{ width: 26, height: 26, borderRadius: 6, border: `1px solid ${T.border}`, background: T.surface, cursor: form.depts.length === 1 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, opacity: form.depts.length === 1 ? 0.3 : 1 }}>
                <X size={11} />
              </button>
            </div>
          ))}
        </div>

        <button onClick={addDept} style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 5, padding: "7px 12px", borderRadius: 8, border: `1.5px dashed ${T.border}`, background: "transparent", cursor: "pointer", fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = T.primary; e.currentTarget.style.color = T.primary; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = T.border;   e.currentTarget.style.color = T.muted; }}>
          <Plus size={12} /> Ajouter une sous-direction
        </button>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
        <Gbtn onClick={onClose} disabled={saving}>Annuler</Gbtn>
        <Pbtn onClick={onSave} disabled={saving || !instanceValid(form)} loading={saving}>Créer l'instance</Pbtn>
      </div>
    </div>
  );
};

// ─── micro components ─────────────────────────────────────────────────────────

const StatTile: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div style={{ textAlign: "right" }}>
    <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontFamily: serif, fontSize: 36, color: T.ink, lineHeight: 1 }}>{value}</div>
  </div>
);

const Bdg: React.FC<{ label: string; color: string; bg: string; icon?: React.ReactNode }> = ({ label, color, bg, icon }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.07em", padding: "2px 7px", borderRadius: 5, background: bg, color }}>
    {icon}{label}
  </span>
);

const FPills: React.FC<{ options: { v: string; l: string }[]; value: string; onChange: (v: string) => void }> = ({ options, value, onChange }) => (
  <div style={{ display: "flex", gap: 2 }}>
    {options.map(o => (
      <button key={o.v} onClick={() => onChange(o.v)} style={{ padding: "6px 11px", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", background: value === o.v ? T.primary : "transparent", color: value === o.v ? "#fff" : T.muted, transition: "all 110ms" }}>
        {o.l}
      </button>
    ))}
  </div>
);

const FL: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.16em", color: T.muted, marginBottom: 6 }}>{children}</div>
);

const Gbtn: React.FC<{ onClick: () => void; disabled?: boolean; children: React.ReactNode }> = ({ onClick, disabled, children }) => (
  <button onClick={onClick} disabled={disabled} style={{ flex: 1, height: 40, borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, cursor: disabled ? "not-allowed" : "pointer", fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.ink2, opacity: disabled ? 0.5 : 1 }}>
    {children}
  </button>
);

const Pbtn: React.FC<{ onClick: () => void; disabled?: boolean; loading?: boolean; children: React.ReactNode }> = ({ onClick, disabled, loading, children }) => (
  <button onClick={onClick} disabled={disabled} style={{ flex: 1.5, height: 40, borderRadius: 10, border: "none", background: disabled ? "rgba(0,0,0,0.06)" : T.primary, color: disabled ? T.muted : "#fff", cursor: disabled ? "not-allowed" : "pointer", fontFamily: sans, fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transition: "background 180ms" }}>
    {loading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}{children}
  </button>
);

const IS = (): React.CSSProperties => ({ width: "100%", height: 36, padding: "0 10px", borderRadius: 8, border: `1.5px solid ${T.border}`, background: T.surface, fontFamily: sans, fontSize: 13, color: T.ink, outline: "none", boxSizing: "border-box" });
const SS = (): React.CSSProperties => ({ ...IS(), appearance: "none" as const, backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 8px center", paddingRight: 26, cursor: "pointer" });
