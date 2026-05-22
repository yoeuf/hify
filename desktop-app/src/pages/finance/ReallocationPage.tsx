import React, { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight, X, Plus, ChevronDown,
  CheckCircle2, Loader2, AlertCircle, Shuffle,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import type { TrainingAssignment, Training, Department } from "@hify/shared";
import { useTranslation } from "l_i18n";

// ─── helpers ─────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  n.toLocaleString("fr-DZ", { maximumFractionDigits: 0 }) + " DA";

// ─── types ───────────────────────────────────────────────────────────────────
interface Source {
  assignment: TrainingAssignment;
  training: Training;
  dept: Department;
}

// ─── component ───────────────────────────────────────────────────────────────
export default function ReallocationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation("finance");
  const qc = useQueryClient();

  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: api.departments.list });
  const { data: trainings = [] } = useQuery({ queryKey: ["trainings"], queryFn: api.trainings.list });
  const { data: assignments = [] } = useQuery({ queryKey: ["training-assignments"], queryFn: api.trainingAssignments.list });
  const { data: years = [] } = useQuery({ queryKey: ["years"], queryFn: api.years.list });

  const trainingMap = useMemo(() => new Map(trainings.map(t => [t.id!, t])), [trainings]);
  const deptMap = useMemo(() => new Map(departments.map(d => [d.id!, d])), [departments]);
  const currentYear = useMemo(() => years.find(y => y.value === 2025) ?? years[0], [years]);

  // ── Source state ──────────────────────────────────────────────────────────
  const [srcDeptId, setSrcDeptId] = useState<number | "">("");
  const [sources, setSources] = useState<Source[]>([]);
  const [pendingId, setPendingId] = useState<number | "">("");

  // ── Destination state ─────────────────────────────────────────────────────
  const [dstDeptId, setDstDeptId] = useState<number | "">("");
  const [dstAssignId, setDstAssignId] = useState<number | "">("");
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newLocation, setNewLocation] = useState("Alger");
  const [newCategory, setNewCategory] = useState<"common" | "specific">("specific");
  const [newInternal, setNewInternal] = useState(false);
  const [newDuration, setNewDuration] = useState("5");

  // ── Submission ────────────────────────────────────────────────────────────
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Derived ───────────────────────────────────────────────────────────────
  const totalBudget = useMemo(
    () => sources.reduce((s, x) => s + (x.assignment.budget_override ?? 0), 0),
    [sources],
  );
  const sourceIds = useMemo(() => new Set(sources.map(s => s.assignment.id!)), [sources]);

  const srcOptions = useMemo(() => {
    if (!srcDeptId) return [];
    return assignments.filter(
      a =>
        a.department_id === srcDeptId &&
        a.status !== "completed" &&
        a.status !== "reallocated" &&
        (a.budget_override ?? 0) > 0 &&
        !sourceIds.has(a.id!),
    );
  }, [srcDeptId, assignments, sourceIds]);

  const dstOptions = useMemo(() => {
    if (!dstDeptId) return [];
    return assignments.filter(
      a =>
        a.department_id === dstDeptId &&
        a.status !== "reallocated" &&
        !sourceIds.has(a.id!),
    );
  }, [dstDeptId, assignments, sourceIds]);

  const selectedDst = useMemo(
    () => assignments.find(a => a.id === dstAssignId) ?? null,
    [assignments, dstAssignId],
  );

  const canConfirm =
    sources.length > 0 &&
    totalBudget > 0 &&
    dstDeptId !== "" &&
    ((!creating && dstAssignId !== "") || (creating && newTitle.trim().length > 0));

  function resetState() {
    setSrcDeptId(""); setSources([]); setPendingId("");
    setDstDeptId(""); setDstAssignId(""); setCreating(false);
    setNewTitle(""); setNewLocation("Alger"); setNewCategory("specific");
    setNewInternal(false); setNewDuration("5");
    setSubmitting(false); setSuccess(false); setError(null);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  // ── Handlers ─────────────────────────────────────────────────────────────
  function addSource() {
    if (pendingId === "") return;
    const a = assignments.find(x => x.id === pendingId);
    if (!a) return;
    const training = trainingMap.get(a.training_id);
    const dept = deptMap.get(a.department_id);
    if (!training || !dept) return;
    setSources(prev => [...prev, { assignment: a, training, dept }]);
    setPendingId("");
  }

  function removeSource(id: number) {
    setSources(prev => prev.filter(s => s.assignment.id !== id));
  }

  async function handleConfirm() {
    if (!canConfirm) return;
    setSubmitting(true);
    setError(null);
    try {
      let destId: number;

      if (creating) {
        const newT = await api.trainings.create({
          title: newTitle.trim(),
          location: newLocation.trim() || undefined,
          category: newCategory,
          is_internal: newInternal,
        });
        const newA = await api.trainingAssignments.create({
          training_id: newT.id!,
          department_id: Number(dstDeptId),
          year_id: currentYear?.id ?? 1,
          duration_days: parseInt(newDuration) || 5,
          status: "planned",
          is_reallocated: true,
          budget_override: totalBudget,
        });
        destId = newA.id!;
      } else {
        const existing = assignments.find(a => a.id === dstAssignId)!;
        const updated = await api.trainingAssignments.update(Number(dstAssignId), {
          ...existing,
          is_reallocated: true,
          budget_override: (existing.budget_override ?? 0) + totalBudget,
        });
        destId = (updated as TrainingAssignment).id!;
      }

      for (const src of sources) {
        await api.trainingAssignments.update(src.assignment.id!, {
          ...src.assignment,
          status: "reallocated",
          budget_override: 0,
        });
      }

      await api.systemLogs.create({
        log_type: "reallocation",
        entity_type: "training_assignment",
        entity_id: destId,
        action: `Réaffectation : ${sources.length} formation(s) → ${fmt(totalBudget)}`,
        payload: JSON.stringify({
          sources: sources.map(s => ({ id: s.assignment.id, training: s.training.title, amount: s.assignment.budget_override })),
          destination: destId,
          total_amount: totalBudget,
        }),
        timestamp: new Date().toISOString(),
      });

      await qc.invalidateQueries({ queryKey: ["training-assignments"] });
      if (creating) await qc.invalidateQueries({ queryKey: ["trainings"] });

      setSuccess(true);
      setTimeout(() => { resetState(); onClose(); }, 2000);
    } catch (e: any) {
      setError(e?.message ?? t("reallocation.errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            style={{ position: "absolute", inset: 0, background: "rgba(16,14,12,0.45)", backdropFilter: "blur(8px)" }}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            style={{
              position: "relative", width: "100%", maxWidth: 1000,
              maxHeight: "90vh", overflowY: "auto",
              background: T.bg, borderRadius: 24,
              border: `1px solid ${T.border}`,
              boxShadow: "0 40px 80px -20px rgba(0,0,0,0.25), 0 16px 32px -8px rgba(0,0,0,0.12)",
              display: "flex", flexDirection: "column",
            }}
          >
            {/* ── Success overlay ─────────────────────────────────────────── */}
            {success && (
              <div style={{
                position: "absolute", inset: 0, borderRadius: 24,
                background: T.bg, zIndex: 10,
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: 16,
              }}>
                <div style={{
                  width: 64, height: 64, borderRadius: "50%",
                  background: "#10b98115", border: "2px solid #10b98140",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <CheckCircle2 size={32} style={{ color: "#10b981" }} />
                </div>
                <h2 style={{ fontFamily: serif, fontSize: 32, fontWeight: 400, color: T.ink, margin: 0 }}>
                  {t("reallocation.successTitle")}
                </h2>
                <p style={{ fontFamily: sans, fontSize: 13, color: T.muted, margin: 0 }}>
                  {t("reallocation.successBody", { amount: fmt(totalBudget) })}
                </p>
              </div>
            )}

            {/* ── Header ──────────────────────────────────────────────────── */}
            <div style={{
              padding: "28px 36px 20px",
              borderBottom: `1px solid ${T.border}`,
              display: "flex", alignItems: "center", justifyContent: "space-between",
              flexShrink: 0,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Shuffle size={16} style={{ color: "var(--primary)" }} />
                <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--primary)" }}>
                  {t("reallocation.title")}
                </span>
              </div>
              <button
                onClick={handleClose}
                style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: T.muted, padding: 8, borderRadius: 10,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all 150ms",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = T.elevated; e.currentTarget.style.color = T.ink; }}
                onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = T.muted; }}
              >
                <X size={18} />
              </button>
            </div>

            {/* ── Body ────────────────────────────────────────────────────── */}
            <div style={{ padding: "32px 36px 36px", flex: 1 }}>

              {/* Two-card layout */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "1fr 100px 1fr",
                alignItems: "start",
                gap: 0,
              }}>

                {/* ════ SOURCE CARD ════ */}
                <div style={{
                  background: T.surface, border: `1.5px solid ${T.border}`,
                  borderRadius: 18, padding: 28,
                  boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
                }}>
                  <div style={{ marginBottom: 22 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                      <div style={{ width: 5, height: 5, borderRadius: 99, background: "var(--accent-crimson, #dc2626)" }} />
                      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, letterSpacing: "0.25em", textTransform: "uppercase", color: "var(--accent-crimson, #dc2626)" }}>
                        {t("reallocation.sources")}
                      </span>
                    </div>
                    <h2 style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, color: T.ink, margin: 0, lineHeight: 1.1 }}>
                      {t("reallocation.sourcesTrainings")}
                    </h2>
                    <p style={{ fontFamily: sans, fontSize: 12, color: T.muted, margin: "6px 0 0" }}>
                      {t("reallocation.sourcesHint")}
                    </p>
                  </div>

                  {/* Direction dropdown */}
                  <div style={{ marginBottom: 16 }}>
                    <label style={labelSty}>{t("reallocation.sourceDept")}</label>
                    <div style={{ position: "relative" }}>
                      <select
                        value={srcDeptId}
                        onChange={e => {
                          setSrcDeptId(e.target.value ? Number(e.target.value) : "");
                          setPendingId("");
                          setSources([]);
                        }}
                        style={selSty}
                      >
                        <option value="">{t("reallocation.chooseDept")}</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                      <ChevronDown size={14} style={chevronSty} />
                    </div>
                  </div>

                  {/* Formation picker */}
                  {srcDeptId !== "" && (
                    <div style={{ marginBottom: 4 }}>
                      <label style={labelSty}>{t("reallocation.addTraining")}</label>
                      <div style={{ display: "flex", gap: 8 }}>
                        <div style={{ flex: 1, position: "relative" }}>
                          <select
                            value={pendingId}
                            onChange={e => setPendingId(e.target.value ? Number(e.target.value) : "")}
                            style={{ ...selSty, color: pendingId === "" ? T.muted : T.ink }}
                            disabled={srcOptions.length === 0}
                          >
                            <option value="">
                              {srcOptions.length === 0 ? t("reallocation.noEligibleTraining") : t("reallocation.chooseTraining")}
                            </option>
                            {srcOptions.map(a => {
                              const tr = trainingMap.get(a.training_id);
                              return (
                                <option key={a.id} value={a.id}>
                                  {tr?.title ?? "?"} — {fmt(a.budget_override ?? 0)}
                                </option>
                              );
                            })}
                          </select>
                          <ChevronDown size={14} style={chevronSty} />
                        </div>
                        <button
                          onClick={addSource}
                          disabled={pendingId === ""}
                          style={{
                            width: 42, height: 42, borderRadius: 11, border: "none",
                            flexShrink: 0, cursor: pendingId === "" ? "not-allowed" : "pointer",
                            background: pendingId === "" ? T.elevated : "var(--accent-crimson, #dc2626)",
                            color: pendingId === "" ? T.muted : "white",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            transition: "all 220ms",
                            boxShadow: pendingId !== "" ? "0 4px 12px #dc262640" : "none",
                          }}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Selected formations list */}
                  {sources.length > 0 && (
                    <div style={{ marginTop: 22 }}>
                      <div style={{ width: "100%", height: 1, background: T.border, marginBottom: 16 }} />
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {sources.map(src => (
                          <div
                            key={src.assignment.id}
                            style={{
                              display: "flex", alignItems: "center", justifyContent: "space-between",
                              background: "#dc262608", border: "1px solid #dc262622",
                              borderRadius: 12, padding: "12px 14px",
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{
                                fontFamily: sans, fontSize: 12, fontWeight: 600, color: T.ink,
                                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 200,
                              }}>
                                {src.training.title}
                              </div>
                              <div style={{ fontFamily: mono, fontSize: 11, color: "var(--accent-crimson, #dc2626)", marginTop: 2, fontWeight: 700 }}>
                                {fmt(src.assignment.budget_override ?? 0)}
                              </div>
                            </div>
                            <button
                              onClick={() => removeSource(src.assignment.id!)}
                              style={{
                                background: "none", border: "none", cursor: "pointer",
                                color: T.muted, padding: 4, borderRadius: 6, flexShrink: 0, transition: "all 150ms",
                              }}
                              onMouseEnter={e => (e.currentTarget.style.color = "var(--accent-crimson, #dc2626)")}
                              onMouseLeave={e => (e.currentTarget.style.color = T.muted)}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div style={{
                        marginTop: 16, paddingTop: 16,
                        borderTop: `1px solid ${T.border}`,
                        display: "flex", justifyContent: "space-between", alignItems: "baseline",
                      }}>
                        <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: T.muted }}>
                          {t("reallocation.totalTransferred")}
                        </span>
                        <span style={{ fontFamily: mono, fontSize: 20, fontWeight: 800, color: "var(--accent-crimson, #dc2626)", letterSpacing: "-0.02em" }}>
                          {fmt(totalBudget)}
                        </span>
                      </div>
                    </div>
                  )}

                  {srcDeptId !== "" && sources.length === 0 && (
                    <div style={{ marginTop: 20, padding: "16px 0", textAlign: "center" }}>
                      <p style={{ fontFamily: sans, fontSize: 12, color: T.muted, margin: 0 }}>
                        {t("reallocation.noTrainingSelected")}
                      </p>
                    </div>
                  )}
                </div>

                {/* ════ ARROW ════ */}
                <div style={{
                  display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center",
                  paddingTop: 120, gap: 8,
                }}>
                  {totalBudget > 0 && (
                    <span style={{
                      fontFamily: mono, fontSize: 9, fontWeight: 700,
                      color: "var(--accent-crimson, #dc2626)",
                      background: "#dc262610", border: "1px solid #dc262625",
                      borderRadius: 6, padding: "3px 8px",
                      textAlign: "center", maxWidth: 90, wordBreak: "break-all",
                    }}>
                      {fmt(totalBudget)}
                    </span>
                  )}
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <div style={{
                      width: 36, height: 2,
                      background: sources.length > 0 ? "var(--accent-crimson, #dc2626)" : T.border,
                      transition: "background 400ms", borderRadius: 2,
                    }} />
                    <ArrowRight size={18} style={{
                      color: sources.length > 0 ? "var(--accent-crimson, #dc2626)" : T.border,
                      transition: "color 400ms", marginLeft: -2,
                    }} />
                  </div>
                </div>

                {/* ════ DESTINATION CARD ════ */}
                <div style={{
                  background: T.surface, border: `1.5px solid ${T.border}`,
                  borderRadius: 18, padding: 28,
                  boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
                }}>
                  <div style={{ marginBottom: 22 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                      <div style={{ width: 5, height: 5, borderRadius: 99, background: "#10b981" }} />
                      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, letterSpacing: "0.25em", textTransform: "uppercase", color: "#10b981" }}>
                        {t("reallocation.destination")}
                      </span>
                    </div>
                    <h2 style={{ fontFamily: serif, fontSize: 22, fontWeight: 400, color: T.ink, margin: 0, lineHeight: 1.1 }}>
                      {t("reallocation.destinationTraining")}
                    </h2>
                    <p style={{ fontFamily: sans, fontSize: 12, color: T.muted, margin: "6px 0 0" }}>
                      {t("reallocation.destinationHint")}
                    </p>
                  </div>

                  {/* Direction dropdown */}
                  <div style={{ marginBottom: 16 }}>
                    <label style={labelSty}>{t("reallocation.destinationDept")}</label>
                    <div style={{ position: "relative" }}>
                      <select
                        value={dstDeptId}
                        onChange={e => {
                          setDstDeptId(e.target.value ? Number(e.target.value) : "");
                          setDstAssignId("");
                          setCreating(false);
                        }}
                        style={selSty}
                      >
                        <option value="">{t("reallocation.chooseDept")}</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                      <ChevronDown size={14} style={chevronSty} />
                    </div>
                  </div>

                  {/* Formation picker + create button */}
                  {dstDeptId !== "" && !creating && (
                    <div style={{ marginBottom: 16 }}>
                      <label style={labelSty}>{t("reallocation.destinationTraining")}</label>
                      <div style={{ display: "flex", gap: 8 }}>
                        <div style={{ flex: 1, position: "relative" }}>
                          <select
                            value={dstAssignId}
                            onChange={e => setDstAssignId(e.target.value ? Number(e.target.value) : "")}
                            style={{ ...selSty, color: dstAssignId === "" ? T.muted : T.ink }}
                          >
                            <option value="">{t("reallocation.chooseTraining")}</option>
                            {dstOptions.map(a => {
                              const tr = trainingMap.get(a.training_id);
                              return <option key={a.id} value={a.id}>{tr?.title ?? "?"}</option>;
                            })}
                          </select>
                          <ChevronDown size={14} style={chevronSty} />
                        </div>
                        <button
                          onClick={() => { setCreating(true); setDstAssignId(""); }}
                          title={t("reallocation.createNewTraining")}
                          style={{
                            width: 42, height: 42, borderRadius: 11,
                            border: `1.5px dashed ${T.border}`,
                            background: "none", cursor: "pointer", color: T.muted,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            flexShrink: 0, transition: "all 200ms",
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.borderColor = "#10b981";
                            e.currentTarget.style.color = "#10b981";
                            e.currentTarget.style.background = "#10b98110";
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.borderColor = T.border;
                            e.currentTarget.style.color = T.muted;
                            e.currentTarget.style.background = "none";
                          }}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline create form */}
                  {creating && dstDeptId !== "" && (
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <label style={{ ...labelSty, margin: 0 }}>{t("reallocation.newTraining")}</label>
                        <button
                          onClick={() => setCreating(false)}
                          style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, padding: 4, borderRadius: 6 }}
                        >
                          <X size={13} />
                        </button>
                      </div>
                      <div style={{
                        display: "flex", flexDirection: "column", gap: 10,
                        background: "#10b98108", border: "1.5px dashed #10b98135",
                        borderRadius: 14, padding: 16,
                      }}>
                        <input placeholder={t("reallocation.trainingTitlePlaceholder")} value={newTitle} onChange={e => setNewTitle(e.target.value)} style={inpSty} />
                        <input placeholder={t("reallocation.locationPlaceholder")} value={newLocation} onChange={e => setNewLocation(e.target.value)} style={inpSty} />
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                          <div style={{ position: "relative" }}>
                            <select value={newCategory} onChange={e => setNewCategory(e.target.value as "common" | "specific")} style={selSty}>
                              <option value="specific">{t("categories.specific")}</option>
                              <option value="common">{t("categories.common")}</option>
                            </select>
                            <ChevronDown size={14} style={chevronSty} />
                          </div>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: sans, fontSize: 12, color: T.ink, cursor: "pointer", paddingLeft: 4 }}>
                            <input type="checkbox" checked={newInternal} onChange={e => setNewInternal(e.target.checked)} style={{ accentColor: "#10b981", width: 14, height: 14 }} />
                            {t("categories.internal")}
                          </label>
                        </div>
                        <input placeholder={t("reallocation.durationDaysPlaceholder")} type="number" min={1} value={newDuration} onChange={e => setNewDuration(e.target.value)} style={inpSty} />
                      </div>
                    </div>
                  )}

                  {/* Budget received preview */}
                  {totalBudget > 0 && (dstAssignId !== "" || creating) && (
                    <div style={{
                      marginTop: 20, padding: "18px 20px",
                      background: "#10b98108", border: "1px solid #10b98130", borderRadius: 14,
                    }}>
                      <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, letterSpacing: "0.22em", textTransform: "uppercase", color: "#10b981", marginBottom: 8 }}>
                        {t("reallocation.budgetReceived")}
                      </div>
                      <div style={{ fontFamily: mono, fontSize: 26, fontWeight: 800, color: "#10b981", letterSpacing: "-0.02em" }}>
                        {fmt(totalBudget)}
                      </div>
                      {selectedDst && (selectedDst.budget_override ?? 0) > 0 && (
                        <div style={{ fontFamily: sans, fontSize: 11, color: T.muted, marginTop: 6 }}>
                          {t("reallocation.current")} <span style={{ fontWeight: 600, color: T.ink2 }}>{fmt(selectedDst.budget_override ?? 0)}</span>
                          {" "}→ <span style={{ fontWeight: 700, color: "#10b981" }}>{fmt((selectedDst.budget_override ?? 0) + totalBudget)}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* ── Confirm section ──────────────────────────────────────── */}
              <div style={{ marginTop: 32, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                {error && (
                  <div style={{
                    display: "flex", alignItems: "center", gap: 8,
                    color: "var(--accent-crimson, #dc2626)", fontFamily: sans, fontSize: 13,
                    background: "#dc262610", border: "1px solid #dc262625",
                    borderRadius: 10, padding: "10px 16px",
                  }}>
                    <AlertCircle size={14} />
                    {error}
                  </div>
                )}

                <button
                  onClick={handleConfirm}
                  disabled={!canConfirm || submitting}
                  style={{
                    height: 52, paddingInline: 44, borderRadius: 16,
                    background: canConfirm ? "var(--primary)" : T.elevated,
                    color: canConfirm ? "white" : T.muted,
                    border: "none",
                    cursor: canConfirm && !submitting ? "pointer" : "not-allowed",
                    fontFamily: mono, fontSize: 11, fontWeight: 800,
                    letterSpacing: "0.18em", textTransform: "uppercase",
                    display: "flex", alignItems: "center", gap: 10,
                    transition: "all 300ms",
                    boxShadow: canConfirm ? "0 6px 24px var(--primary, #dc2626)50" : "none",
                  }}
                >
                  {submitting
                    ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} />
                    : <Shuffle size={15} />
                  }
                  {submitting ? t("reallocation.confirming") : t("reallocation.confirm")}
                </button>

                <p style={{ fontFamily: sans, fontSize: 11, color: T.muted, margin: 0, textAlign: "center" }}>
                  {sources.length > 0
                    ? t("reallocation.footerSummary", { count: String(sources.length), amount: fmt(totalBudget) })
                    : t("reallocation.footerSelectSource")
                  }
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ─── shared micro-styles ─────────────────────────────────────────────────────
const selSty: React.CSSProperties = {
  width: "100%", height: 42,
  background: "var(--elevated)",
  border: "1px solid var(--border)",
  borderRadius: 11, padding: "0 36px 0 12px",
  fontFamily: "'Manrope', sans-serif", fontSize: 13,
  color: "var(--text-primary)", outline: "none",
  cursor: "pointer", appearance: "none", WebkitAppearance: "none",
};

const chevronSty: React.CSSProperties = {
  position: "absolute", right: 11, top: "50%",
  transform: "translateY(-50%)",
  color: "var(--text-muted)", pointerEvents: "none",
};

const labelSty: React.CSSProperties = {
  fontFamily: "'JetBrains Mono', monospace", fontSize: 9, fontWeight: 800,
  letterSpacing: "0.2em", textTransform: "uppercase",
  color: "var(--text-muted)", display: "block", marginBottom: 8,
};

const inpSty: React.CSSProperties = {
  width: "100%", height: 40, boxSizing: "border-box",
  background: "var(--surface)", border: "1px solid var(--border)",
  borderRadius: 9, padding: "0 12px",
  fontFamily: "'Manrope', sans-serif", fontSize: 13,
  color: "var(--text-primary)", outline: "none",
};
