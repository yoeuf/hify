import React, { useState, useMemo, useRef, useEffect } from "react";
import { normalize } from "../../utils/normalize";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  GraduationCap, Search, Loader2, X, Globe,
  Building2, Check, Trash2, MapPin, Plus,
  ChevronDown, LayoutGrid, List, ChevronRight, Shuffle,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import type {
  Training, TrainingAssignment, TrainingHistory,
  Employee, Department, Year, AssignmentStatus, Grade,
} from "@hify/shared";

import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { Select } from "../../components/ui/Select";

import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";
import { EmptyState } from "../../components/ui/EmptyState";

import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import TrashShakeButton from "../../components/ui/TrashShakeButton";

import {
  fmt, parseQuota, qTotal, emptyTrainingForm, emptyAssignmentForm, emptyDeptData,
  trainingFormValid, assignmentFormValid, allQuotasValid, computeBarSegments
} from "./components/budget/budgetUtils";
import type { TrainingForm, AssignmentForm, Instance, BarSegment } from "./components/budget/budgetUtils";
import { useTranslation } from "l_i18n";

import { BudgetBar } from "./components/budget/BudgetBar";
import { DeptMultiSelect } from "./components/budget/DeptMultiSelect";
import { InstCard, InstRow } from "./components/budget/InstanceViews";
import { AssignSection } from "./components/budget/AssignSection";
import { StatTile } from "./components/budget/StatTile";
import { DetailPanel } from "./components/budget/DetailPanel";
import { CreateModal } from "./components/budget/CreateModal";
import ReallocationModal from "./ReallocationPage";
// ─── Main Budget Component ───────────────────────────────────────────────────

const CURRENT_YEAR = new Date().getFullYear();

export default function Budget() {
  const { t } = useTranslation("finance");
  const qc = useQueryClient();
  const [reallocOpen, setReallocOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<"all" | "common" | "specific">("all");
  const [filterType, setFilterType] = useState<"all" | "internal" | "external">("all");
  const [filterDepts, setFilterDepts] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<"row" | "card">("card");

  const [createOpen, setCreateOpen] = useState(false);
  const [modalCard, setModalCard] = useState<"TrainingAssignment" | "Training">("TrainingAssignment");
  const [trainingForm, setTrainingForm] = useState(emptyTrainingForm());
  const [assignmentForm, setAssignmentForm] = useState(emptyAssignmentForm());
  const [savingT, setSavingT] = useState(false);
  const [savingA, setSavingA] = useState(false);

  const [selectedInst, setSelectedInst] = useState<Instance | null>(null);
  const [delInstance, setDelInstance] = useState<Instance | null>(null);
  const [deletingInst, setDeletingInst] = useState(false);
  const [delAssign, setDelAssign] = useState<TrainingAssignment | null>(null);
  const [deletingA, setDeletingA] = useState(false);

  const { data: trainings = [], isLoading: lT } = useQuery({ queryKey: ["trainings"], queryFn: api.trainings.list });
  const { data: assignments = [], isLoading: lA } = useQuery({ queryKey: ["trainingAssignments"], queryFn: api.trainingAssignments.list });
  const { data: histories = [], isLoading: lH } = useQuery({ queryKey: ["trainingHistories"], queryFn: api.trainingHistories.list });
  const { data: employees = [], isLoading: lE } = useQuery({ queryKey: ["employees"], queryFn: api.employees.list });
  const { data: departments = [], isLoading: lD } = useQuery({ queryKey: ["departments"], queryFn: api.departments.list });
  const { data: years = [], isLoading: lY } = useQuery({ queryKey: ["years"], queryFn: api.years.list });
  const { data: budgetProfiles = [] } = useQuery({ queryKey: ["budget-profiles"], queryFn: api.budgetProfiles.list });
  const { data: configurations = [] } = useQuery({ queryKey: ["configurations"], queryFn: api.configurations.list });
  const defaultBudgetProfileId = useMemo(() => {
    const cfg = configurations.find(c => c.key === "default_budget_profile_id");
    return cfg ? Number(cfg.value) : null;
  }, [configurations]);

  const trainingMap = useMemo(() => new Map(trainings.map(t => [t.id!, t])), [trainings]);
  const yearMap     = useMemo(() => new Map(years.map(y => [y.id!, y])), [years]);
  const deptMap     = useMemo(() => new Map(departments.map(d => [d.id!, d])), [departments]);

  const instances = useMemo(() => {
    const map = new Map<string, TrainingAssignment[]>();
    for (const a of assignments) {
      const k = `${a.training_id}-${a.year_id}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(a);
    }
    const result: Instance[] = [];
    map.forEach((asgns, key) => {
      const training = trainingMap.get(asgns[0].training_id), year = yearMap.get(asgns[0].year_id);
      if (!training || !year) return;
      if (year.value !== CURRENT_YEAR) return;
      result.push({
        key, training, year, assignments: asgns,
        totalBudget: asgns.reduce((s, a) => s + (a.budget_override ?? 0), 0),
        totalQuota: asgns.reduce((s, a) => s + qTotal(parseQuota(a.notes)), 0),
        totalAssigned: asgns.reduce((s, a) => s + histories.filter(h => h.assignment_id === a.id).length, 0)
      });
    });
    return result.sort((a, b) => b.year.value - a.year.value);
  }, [assignments, histories, trainingMap, yearMap]);

  // Always derive the open panel's data from the live instances array so status
  // changes reflect immediately after query invalidation without a page reload.
  const liveSelectedInst = useMemo(
    () => selectedInst ? (instances.find(i => i.key === selectedInst.key) ?? selectedInst) : null,
    [instances, selectedInst]
  );

  const filtered = useMemo(() => instances.filter(inst => {
    if (search && !normalize(inst.training.title).includes(normalize(search))) return false;
    if (filterCategory !== "all" && inst.training.category !== filterCategory) return false;
    if (filterType === "internal" && !inst.training.is_internal) return false;
    if (filterType === "external" && inst.training.is_internal) return false;
    if (filterDepts.length > 0 && !inst.assignments.some(a => filterDepts.includes(a.department_id as number))) return false;
    return true;
  }), [instances, search, filterCategory, filterType, filterDepts]);

  // Bar uses category + type + dept filters but NOT the text search, so the stats
  // represent the selected scope rather than a transient keyword search result.
  const barInstances = useMemo(() => instances.filter(inst => {
    if (filterCategory !== "all" && inst.training.category !== filterCategory) return false;
    if (filterType === "internal" && !inst.training.is_internal) return false;
    if (filterType === "external" && inst.training.is_internal) return false;
    if (filterDepts.length > 0 && !inst.assignments.some(a => filterDepts.includes(a.department_id as number))) return false;
    return true;
  }), [instances, filterCategory, filterType, filterDepts]);

  const barSegments = useMemo(() => {
    const raw = computeBarSegments(barInstances, filterCategory, filterType);
    return raw.map(s => {
      let label = s.label;
      if (s.key === "all") label = t("actions.all");
      else if (s.key === "common") label = t("actions.common");
      else if (s.key === "specific") label = t("actions.specific");
      else if (s.key === "internal") label = t("actions.internal");
      else if (s.key === "external") label = t("actions.external");
      else if (s.key === "ci") label = `${t("actions.common")}·${t("actions.internal")}`;
      else if (s.key === "ce") label = `${t("actions.common")}·${t("actions.external")}`;
      else if (s.key === "si") label = `${t("actions.specific")}·${t("actions.internal")}`;
      else if (s.key === "se") label = `${t("actions.specific")}·${t("actions.external")}`;
      return { ...s, label };
    });
  }, [barInstances, filterCategory, filterType, t]);
  const totalBudgetAll = useMemo(() => barInstances.reduce((s, i) => s + i.totalBudget, 0), [barInstances]);
  const totalAssignedAll = useMemo(() => barInstances.reduce((s, i) => s + i.totalAssigned, 0), [barInstances]);
  const totalQuotaAll = useMemo(() => barInstances.reduce((s, i) => s + i.totalQuota, 0), [barInstances]);

  const handleCreateTraining = async () => {
    if (!trainingFormValid(trainingForm)) return;
    setSavingT(true);
    try { 
      await api.trainings.create({ 
        title: trainingForm.title.trim(), 
        location: trainingForm.location.trim() || undefined, 
        category: trainingForm.category, 
        is_internal: trainingForm.is_internal 
      }); 
      await qc.invalidateQueries({ queryKey: ["trainings"] }); 
      setCreateOpen(false); 
      setTrainingForm(emptyTrainingForm()); 
    }
    finally { setSavingT(false); }
  };

  const handleCreateAssignment = async () => {
    if (!assignmentFormValid(assignmentForm) || !allQuotasValid(assignmentForm)) return;
    setSavingA(true);
    try {
      for (const deptId of assignmentForm.department_ids) {
        const data = assignmentForm.deptData[deptId] || emptyDeptData();
        const quota = {
          cadre: parseInt(data?.quota_cadre ?? "") || 0,
          maitrise: parseInt(data?.quota_maitrise ?? "") || 0,
          execution: parseInt(data?.quota_execution ?? "") || 0,
        };
        const noteText = data?.notes?.trim();
        const notesPayload = JSON.stringify(noteText ? { quota, note: noteText } : { quota });
        const notifiedTotal =
          (parseFloat(data?.realized_frais_mission ?? "") || 0) +
          (parseFloat(data?.realized_frais_hebt_rest ?? "") || 0) +
          (parseFloat(data?.realized_frais_formation ?? "") || 0);
        const budgetOverride = data?.is_reallocated
          ? 0
          : notifiedTotal > 0
            ? notifiedTotal
            : (parseFloat(data?.budget_override ?? "") || undefined);
        await api.trainingAssignments.create({
          training_id: parseInt(assignmentForm.training_id),
          department_id: deptId,
          year_id: parseInt(assignmentForm.year_id),
          duration_days: parseInt(assignmentForm.duration_days) || 1,
          status: "planned",
          is_reallocated: data?.is_reallocated ?? false,
          budget_override: budgetOverride,
          notes: notesPayload,
          realized_cout_stage: parseFloat(data?.realized_cout_stage ?? "") || undefined,
          realized_frais_mission: parseFloat(data?.realized_frais_mission ?? "") || undefined,
          realized_frais_hebt_rest: parseFloat(data?.realized_frais_hebt_rest ?? "") || undefined,
          realized_frais_formation: parseFloat(data?.realized_frais_formation ?? "") || undefined,
        });
      }
      await qc.invalidateQueries({ queryKey: ["trainingAssignments"] });
      setCreateOpen(false);
      setAssignmentForm(emptyAssignmentForm());
    } finally { setSavingA(false); }
  };

  const handleDeleteInstance = async () => {
    if (!delInstance) return;
    setDeletingInst(true);
    try {
      const assignIds = new Set(delInstance.assignments.map(a => a.id).filter(Boolean));
      // FK: training_histories.assignment_id → training_assignments.id (no CASCADE) — delete children first
      for (const h of histories.filter(h => assignIds.has(h.assignment_id))) {
        if (h.id) await api.trainingHistories.delete(h.id);
      }
      for (const a of delInstance.assignments) {
        if (a.id) await api.trainingAssignments.delete(a.id);
      }
      await qc.invalidateQueries({ queryKey: ["trainingAssignments"] });
      await qc.invalidateQueries({ queryKey: ["trainingHistories"] });
      setDelInstance(null);
      if (selectedInst?.key === delInstance.key) setSelectedInst(null);
    } finally { setDeletingInst(false); }
  };

  const handleDeleteAssign = async () => {
    if (!delAssign?.id) return;
    setDeletingA(true);
    try {
      // FK: same constraint — delete histories for this assignment before the assignment itself
      for (const h of histories.filter(h => h.assignment_id === delAssign.id)) {
        if (h.id) await api.trainingHistories.delete(h.id);
      }
      await api.trainingAssignments.delete(delAssign.id);
      await qc.invalidateQueries({ queryKey: ["trainingAssignments"] });
      await qc.invalidateQueries({ queryKey: ["trainingHistories"] });
      setDelAssign(null);
    } finally { setDeletingA(false); }
  };

  if (lT || lA || lH || lE || lD || lY) return (
    <div className="h-[70vh] flex flex-col items-center justify-center gap-8">
      <div className="relative">
        <Loader2 className="animate-spin text-[var(--accent-crimson)]" size={48} />
        <div className="absolute inset-0 bg-[var(--accent-crimson)] opacity-20 blur-xl animate-pulse" />
      </div>
      <Text variant="small" weight={700} className="tracking-[0.3em] uppercase text-[var(--text-muted)]">{t("actions.consolidating")}</Text>
    </div>
  );

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* === Pinned Header (Strict Design Standard) === */}
        <header className="flex-none pt-2 flex items-end justify-between">
          <div className="flex-1">
            <Heading level={1}>
              {t("title")} <span className="text-[var(--accent-crimson)]">{t("overview")}</span>
            </Heading>
          </div>
          <div className="flex items-end gap-8 flex-shrink-0 mb-4 pr-6">
            <StatTile label={t("stats.instances")} value={instances.length} />
            <StatTile label={t("stats.quotas")} value={totalQuotaAll} />
            <StatTile label={t("stats.assigned")} value={totalAssignedAll} />
            <button
              onClick={() => setReallocOpen(true)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                height: 40, paddingInline: 18, borderRadius: 12,
                background: "var(--elevated)", border: "1px solid var(--border)",
                cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 700,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--text-muted)", transition: "all 220ms", whiteSpace: "nowrap",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = "var(--primary)";
                e.currentTarget.style.borderColor = "var(--primary)";
                e.currentTarget.style.color = "white";
                e.currentTarget.style.boxShadow = "0 4px 16px var(--primary)50";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = "var(--elevated)";
                e.currentTarget.style.borderColor = "var(--border)";
                e.currentTarget.style.color = "var(--text-muted)";
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              <Shuffle size={13} />
              Réaffecter
            </button>
          </div>
        </header>

        {/* === Scrollable Content Area === */}
        <div className="flex-1 overflow-y-auto pr-6 custom-scrollbar pb-20">
          <Stack gap={32}>
            <Stack gap={0}>
              {/* Cinematic Budget Analytics */}
              {instances.length > 0 && (
                <BudgetBar segments={barSegments} totalBudget={totalBudgetAll} totalAssigned={totalAssignedAll} totalQuota={totalQuotaAll} />
              )}

              {/* High-Energy Toolbar */}
              <div className="flex items-center gap-4 sticky top-0 z-50 p-3 pr-5 relative isolate">
                <div className="absolute inset-0 -z-[1] bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] shadow-2xl shadow-black/5 overflow-hidden pointer-events-none" />
                <div className="relative flex-1 group">
                  <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-crimson)] transition-all duration-300" />
                  <Input 
                    value={search} 
                    onChange={e => setSearch(e.target.value)} 
                    placeholder={t("actions.searchCampaign")} 
                    className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium placeholder:text-[var(--text-muted)] placeholder:opacity-50"
                  />
                  {search && <button onClick={() => setSearch("")} className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><X size={18} /></button>}
                </div>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
                  {([{ v: "all", l: t("actions.all") }, { v: "common", l: t("actions.common") }, { v: "specific", l: t("actions.specific") }] as const).map(o => (
                    <button 
                      key={o.v} 
                      onClick={() => setFilterCategory(o.v)}
                      className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${filterCategory === o.v ? "bg-white text-[var(--text-main)] shadow-lg shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                    >
                      {o.l}
                    </button>
                  ))}
                </div>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
                  {([{ v: "all", l: t("actions.all") }, { v: "internal", l: t("actions.internal") }, { v: "external", l: t("actions.external") }] as const).map(o => (
                    <button 
                      key={o.v} 
                      onClick={() => setFilterType(o.v)}
                      className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${filterType === o.v ? "bg-white text-[var(--text-main)] shadow-lg shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                    >
                      {o.l}
                    </button>
                  ))}
                </div>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <DeptMultiSelect departments={departments} value={filterDepts} onChange={setFilterDepts} />

                <div className="w-px h-8 bg-black/5 mx-1" />

                <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
                  {(["row", "card"] as const).map(mode => (
                    <button 
                      key={mode} 
                      onClick={() => setViewMode(mode)} 
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${viewMode === mode ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-[1.01]" : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5"}`}
                    >
                      {mode === "row" ? <List size={22} /> : <LayoutGrid size={22} />}
                    </button>
                  ))}
                </div>

                <PlusRotateButton primary="var(--accent-crimson)" onClick={() => setCreateOpen(true)} style={{ width: 52, height: 52, borderRadius: 20 }} />
              </div>
            </Stack>

            {/* Cinematic Content View */}
            <div className={viewMode === "row" ? "flex flex-col gap-4" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8"}>
              {filtered.map(inst => (
                viewMode === "row" 
                  ? <InstRow key={inst.key} instance={inst} onClick={() => setSelectedInst(inst)} />
                  : <InstCard key={inst.key} instance={inst} onClick={() => setSelectedInst(inst)} />
              ))}
            </div>

            {filtered.length === 0 && (
              <EmptyState
                icon={GraduationCap}
                title={search || filterCategory !== "all" || filterType !== "all" || filterDepts.length > 0 ? t("messages.noRecords") : t("messages.emptyCanvas")}
                action={!search && filterCategory === "all" && filterType === "all" && filterDepts.length === 0
                  ? { label: t("actions.initializeFirstInstance"), onClick: () => setCreateOpen(true) }
                  : undefined}
              />
            )}
          </Stack>
        </div>

        {/* Cinematic Detail Panel */}
        {liveSelectedInst && (
          <DetailPanel
            instance={liveSelectedInst}
            employees={employees}
            histories={histories}
            allAssignments={assignments}
            deptMap={deptMap as Map<number | undefined, Department>}
            onClose={() => setSelectedInst(null)}
            qc={qc}
            onDeleteInstance={() => { setDelInstance(liveSelectedInst); setSelectedInst(null); }}
            onDeleteAssign={a => setDelAssign(a)}
          />
        )}

        {/* Management Modals */}
        {createOpen && (
          <CreateModal
            card={modalCard}
            onCardChange={setModalCard}
            trainingForm={trainingForm}
            setTrainingForm={setTrainingForm}
            assignmentForm={assignmentForm}
            setAssignmentForm={setAssignmentForm}
            trainings={trainings}
            departments={departments}
            years={years}
            employees={employees}
            budgetProfiles={budgetProfiles}
            defaultBudgetProfileId={defaultBudgetProfileId}
            savingT={savingT}
            savingA={savingA}
            onSaveTraining={handleCreateTraining}
            onSaveAssignment={handleCreateAssignment}
            onAddYear={async (value) => {
              const created = await api.years.create({ value });
              await qc.invalidateQueries({ queryKey: ["years"] });
              return created;
            }}
            onClose={() => { setCreateOpen(false); setTrainingForm(emptyTrainingForm()); setAssignmentForm(emptyAssignmentForm()); }}
          />
        )}

        <DeleteConfirmDialog
          open={delInstance != null}
          onClose={() => setDelInstance(null)}
          onConfirm={handleDeleteInstance}
          loading={deletingInst}
          requirePassword={false}
          title={t("actions.archiveInstance")}
          confirmLabel={t("actions.purgeRecords")}
          description={t("messages.archiveWarning", { title: delInstance?.training.title })}
        />

        <DeleteConfirmDialog
          open={delAssign != null}
          onClose={() => setDelAssign(null)}
          onConfirm={handleDeleteAssign}
          loading={deletingA}
          requirePassword={false}
          title={t("actions.removeDepartment")}
          confirmLabel={t("actions.remove")}
          description={t("messages.removeDeptWarning")}
        />

      </Stack>

      <ReallocationModal open={reallocOpen} onClose={() => setReallocOpen(false)} />
    </PageWrapper>
  );
}

