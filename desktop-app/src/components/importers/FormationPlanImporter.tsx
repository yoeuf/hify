import React, { useRef, useState } from "react";
import {
  FileSpreadsheet, Upload, Download, Loader2, CheckCircle2, AlertCircle,
  Building2, CalendarDays, BookOpen, X, Plus, Circle,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/card";
import { useTranslation } from "l_i18n";
import { PlaneFlybyButton } from "../ui/CollectionButtons";
import CheckDrawButton from "../ui/CheckDrawButton";
import ReturnButton from "../ui/ReturnButton";
import { parseFormationPlan, normalizeStr, isAlgerianLocation, type PlanFormation, type FormationMapping } from "../../utils/excel";
import { api } from "../../lib/api";

type Stage = "idle" | "queue" | "importing" | "done";
type FileStatus = "parsing" | "ready" | "error" | "pending" | "importing" | "done" | "fatal";

interface ImportResult {
  department: { id: number; name: string; created: boolean };
  year: { id: number; value: number; created: boolean };
  trainingsCreated: number;
  trainingsReused: number;
  assignmentsCreated: number;
  assignmentsSkipped: number;
  errors: string[];
}

interface QueuedPlan {
  id: string;
  fileName: string;
  plan?: PlanFormation;
  parseError?: string;
}

interface FileResult {
  fileName: string;
  result?: ImportResult;
  fatalError?: string;
}

const T = {
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  primary: "var(--primary)",
  border: "var(--border)",
  error: "var(--error, #ef4444)",
  success: "var(--success, #22c55e)",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const QueueCard: React.FC<{ q: QueuedPlan; onRemove: () => void }> = ({ q, onRemove }) => {
  const { t } = useTranslation("dataImport");
  const isParsing = q.plan === undefined && q.parseError === undefined;
  const isError = q.parseError !== undefined;

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12, padding: "12px 16px",
      border: `1px solid ${isError ? T.error + "44" : T.border}`,
      borderRadius: 12, background: isError ? T.error + "08" : "rgba(24,22,15,0.015)",
    }}>
      {isParsing && <Loader2 size={16} style={{ color: T.muted, flexShrink: 0 }} className="animate-spin" />}
      {!isParsing && !isError && <CheckCircle2 size={16} style={{ color: T.success, flexShrink: 0 }} />}
      {isError && <AlertCircle size={16} style={{ color: T.error, flexShrink: 0 }} />}

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {q.fileName}
        </div>
        {isParsing && <div style={{ fontSize: 12, color: T.muted }}>{t("parsing")}</div>}
        {q.plan && (
          <div style={{ fontSize: 12, color: T.muted }}>
            {q.plan.departmentName} · {q.plan.year} · {q.plan.formations.length} formation{q.plan.formations.length !== 1 ? "s" : ""}
            {q.plan.warnings.length > 0 && <span style={{ color: T.error }}> · {q.plan.warnings.length} avert.</span>}
          </div>
        )}
        {isError && <div style={{ fontSize: 12, color: T.error }}>{q.parseError}</div>}
      </div>

      {!isParsing && (
        <button
          onClick={onRemove}
          style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, padding: 4, borderRadius: 6, display: "flex", flexShrink: 0 }}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};

const ImportStatusRow: React.FC<{ fileName: string; status: FileStatus; isCurrent: boolean; fileProgress: number; label: string }> = ({
  fileName, status, isCurrent, fileProgress, label,
}) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      {status === "pending"   && <Circle size={16} style={{ color: T.border, flexShrink: 0 }} />}
      {status === "importing" && <Loader2 size={16} style={{ color: T.primary, flexShrink: 0 }} className="animate-spin" />}
      {status === "done"      && <CheckCircle2 size={16} style={{ color: T.success, flexShrink: 0 }} />}
      {status === "fatal"     && <AlertCircle size={16} style={{ color: T.error, flexShrink: 0 }} />}
      <span style={{ fontSize: 13, fontWeight: isCurrent ? 600 : 400, color: isCurrent ? T.ink : T.ink2, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {fileName}
      </span>
      {isCurrent && label && (
        <span style={{ fontSize: 11, color: T.muted, flexShrink: 0 }}>{label}</span>
      )}
    </div>
    {isCurrent && (
      <div style={{ paddingLeft: 26 }}>
        <div style={{ height: 4, background: "rgba(24,22,15,0.06)", borderRadius: 2, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${fileProgress}%`, background: T.primary, transition: "width 0.3s" }} />
        </div>
      </div>
    )}
  </div>
);

const ResultCard: React.FC<{ fr: FileResult }> = ({ fr }) => {
  const { t } = useTranslation("dataImport");
  const r = fr.result;
  if (!r) {
    return (
      <div style={{ padding: "12px 16px", border: `1px solid ${T.error}44`, borderRadius: 12, background: T.error + "08" }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.error, marginBottom: 4 }}>{fr.fileName}</div>
        <div style={{ fontSize: 12, color: T.error }}>{t("criticalError")} : {fr.fatalError}</div>
      </div>
    );
  }
  const ok = r.errors.length === 0;
  return (
    <div style={{ padding: "14px 16px", border: `1px solid ${ok ? T.border : T.error + "44"}`, borderRadius: 12, background: ok ? "rgba(24,22,15,0.015)" : T.error + "08" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        {ok ? <CheckCircle2 size={14} style={{ color: T.success }} /> : <AlertCircle size={14} style={{ color: T.error }} />}
        <span style={{ fontSize: 13, fontWeight: 600, color: T.ink, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fr.fileName}</span>
      </div>
      <div style={{ fontSize: 12, color: T.ink2, lineHeight: 1.7, paddingLeft: 22 }}>
        <span style={{ fontWeight: 600 }}>{r.department.name}</span> · {r.year.value}
        {" · "}{r.trainingsCreated} {t("created").toLowerCase()}{r.trainingsCreated !== 1 ? "s" : ""} / {r.trainingsReused} {t("reused").toLowerCase()}{r.trainingsReused !== 1 ? "s" : ""}
        {" · "}{r.assignmentsCreated} {t("assignments").toLowerCase()} {t("created").toLowerCase()}{r.assignmentsCreated !== 1 ? "s" : ""}
        {r.assignmentsSkipped > 0 && <>, {r.assignmentsSkipped} {t("skippedCount").toLowerCase().split(" ")[1]}{r.assignmentsSkipped !== 1 ? "s" : ""}</>}
      </div>
      {r.errors.length > 0 && (
        <div style={{ marginTop: 8, paddingLeft: 22, fontSize: 11, color: T.error }}>
          {r.errors.slice(0, 3).map((e, i) => <div key={i}>• {e}</div>)}
          {r.errors.length > 3 && <div>… {t("othersRows").replace("{count}", String(r.errors.length - 3)).toLowerCase()}</div>}
        </div>
      )}
    </div>
  );
};

const SummaryTile: React.FC<{ icon: React.ReactNode; label: string; value: string; hint?: string }> = ({ icon, label, value, hint }) => (
  <div style={{ border: `1px solid ${T.border}`, borderRadius: 12, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 4, background: "rgba(24,22,15,0.015)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>{icon}{label}</div>
    <div style={{ fontSize: 16, fontWeight: 600, color: T.ink, fontFamily: "Instrument Serif" }}>{value}</div>
    {hint && <div style={{ fontSize: 12, color: T.muted }}>{hint}</div>}
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────

const FormationPlanImporter: React.FC<{ onComplete?: () => void; columnMapping?: Partial<FormationMapping> }> = ({ onComplete, columnMapping }) => {
  const { t } = useTranslation("dataImport");
  const [stage, setStage] = useState<Stage>("idle");
  const [queued, setQueued] = useState<QueuedPlan[]>([]);
  const [dragOver, setDragOver] = useState(false);

  // Import tracking
  const [importQueue, setImportQueue] = useState<QueuedPlan[]>([]);
  const [fileStatuses, setFileStatuses] = useState<FileStatus[]>([]);
  const [importingIndex, setImportingIndex] = useState(0);
  const [fileProgress, setFileProgress] = useState(0);
  const [fileProgressLabel, setFileProgressLabel] = useState("");
  const [results, setResults] = useState<FileResult[]>([]);

  const fileRef = useRef<HTMLInputElement>(null);

  async function processFiles(files: File[]) {
    const xls = files.filter(f => /\.(xlsx|xls)$/i.test(f.name));
    if (xls.length === 0) return;

    const entries: QueuedPlan[] = xls.map(f => ({
      id: Math.random().toString(36).slice(2),
      fileName: f.name,
    }));

    setQueued(prev => [...prev, ...entries]);
    setStage("queue");

    for (let i = 0; i < xls.length; i++) {
      const id = entries[i].id;
      try {
        const parsed = await parseFormationPlan(xls[i], columnMapping);
        let parseError: string | undefined;
        if (!parsed.departmentName) parseError = t("noDataDetected").replace("{type}", t("department").toLowerCase());
        else if (!parsed.year) parseError = t("noDataDetected").replace("{type}", t("budget").toLowerCase());
        else if (parsed.formations.length === 0) parseError = t("noDataDetected").replace("{type}", t("formationPlan").toLowerCase());

        setQueued(prev => prev.map(q => q.id === id
          ? { ...q, plan: parseError ? undefined : parsed, parseError }
          : q
        ));
      } catch (err) {
        setQueued(prev => prev.map(q => q.id === id
          ? { ...q, parseError: `${t("fileReadError")} : ${err instanceof Error ? err.message : String(err)}` }
          : q
        ));
      }
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) processFiles(files);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    processFiles(Array.from(e.dataTransfer.files));
  }

  function removeFromQueue(id: string) {
    setQueued(prev => {
      const next = prev.filter(q => q.id !== id);
      if (next.length === 0) setStage("idle");
      return next;
    });
  }

  async function importOnePlan(plan: PlanFormation, onProgress: (p: number, label: string) => void): Promise<ImportResult> {
    const errors: string[] = [];

    onProgress(0, t("department") + "…");
    const existingDepts = await api.departments.list();
    let department = existingDepts.find(d => normalizeStr(d.name) === normalizeStr(plan.departmentName!));
    const departmentCreated = !department;
    if (!department) department = await api.departments.create({ name: plan.departmentName! });
    onProgress(10, t("budget") + "…");

    const existingYears = await api.years.list();
    let year = existingYears.find(y => y.value === plan.year);
    const yearCreated = !year;
    if (!year) year = await api.years.create({ value: plan.year! });
    onProgress(20, t("formationPlan") + "…");

    const existingTrainings = await api.trainings.list();
    const trainingIndex = new Map(existingTrainings.map(t => [normalizeStr(t.title), t]));
    const existingAssignments = await api.trainingAssignments.list();

    let trainingsCreated = 0, trainingsReused = 0, assignmentsCreated = 0, assignmentsSkipped = 0;

    for (let i = 0; i < plan.formations.length; i++) {
      const f = plan.formations[i];
      const key = normalizeStr(f.title);
      try {
        let training = trainingIndex.get(key);
        if (!training) {
          training = await api.trainings.create({ title: f.title, category: f.category, is_internal: isAlgerianLocation(f.location), location: f.location });
          trainingIndex.set(key, training);
          trainingsCreated++;
        } else {
          trainingsReused++;
          if (training.category !== f.category) {
            errors.push(`Ligne ${f.row} (${f.title}) : catégorie ignorée.`);
          }
        }

        const same = existingAssignments.filter(a => a.training_id === training!.id && a.year_id === year!.id);
        if (same.some(a => a.department_id === department!.id)) {
          assignmentsSkipped++;
        } else {
          const created = await api.trainingAssignments.create({
            training_id: training.id!, department_id: department.id!, year_id: year.id!,
            duration_days: f.duration_days, status: "planned", is_reallocated: false,
            budget_override: f.budget_da,
            notes: JSON.stringify({ quota: { cadre: f.quota_cadre, maitrise: f.quota_maitrise, execution: f.quota_execution } }),
          });
          existingAssignments.push(created);
          assignmentsCreated++;
        }
      } catch (err) {
        errors.push(`Ligne ${f.row} (${f.title}) : ${err instanceof Error ? err.message : "erreur inconnue"}`);
      }
      onProgress(20 + Math.round(((i + 1) / plan.formations.length) * 80), t("formationPlan") + "…");
    }

    return {
      department: { id: department.id!, name: department.name, created: departmentCreated },
      year: { id: year.id!, value: year.value, created: yearCreated },
      trainingsCreated, trainingsReused, assignmentsCreated, assignmentsSkipped, errors,
    };
  }

  async function runImport() {
    const valid = queued.filter(q => q.plan != null);
    if (valid.length === 0) return;

    setImportQueue(valid);
    const statuses: FileStatus[] = valid.map(() => "pending");
    setFileStatuses([...statuses]);
    setStage("importing");

    const fileResults: FileResult[] = [];

    for (let i = 0; i < valid.length; i++) {
      statuses[i] = "importing";
      setFileStatuses([...statuses]);
      setImportingIndex(i);
      setFileProgress(0);
      setFileProgressLabel("");

      try {
        const result = await importOnePlan(valid[i].plan!, (p, label) => {
          setFileProgress(p);
          setFileProgressLabel(label);
        });
        fileResults.push({ fileName: valid[i].fileName, result });
        statuses[i] = "done";
      } catch (err) {
        fileResults.push({ fileName: valid[i].fileName, fatalError: err instanceof Error ? err.message : String(err) });
        statuses[i] = "fatal";
      }
      setFileStatuses([...statuses]);
    }

    setResults(fileResults);
    setStage("done");
    onComplete?.();
  }

  function reset() {
    setStage("idle");
    setQueued([]);
    setImportQueue([]);
    setFileStatuses([]);
    setImportingIndex(0);
    setFileProgress(0);
    setFileProgressLabel("");
    setResults([]);
  }

  const validCount = queued.filter(q => q.plan != null).length;
  const parsingCount = queued.filter(q => !q.plan && !q.parseError).length;

  const DropZone: React.FC<{ compact?: boolean }> = ({ compact }) => (
    <div
      style={{
        border: `${compact ? 1 : 2}px dashed ${dragOver ? T.primary : T.border}`,
        borderRadius: compact ? 12 : 16,
        padding: compact ? "14px 20px" : "60px 40px",
        textAlign: "center", cursor: "pointer", transition: "all 0.2s",
        background: dragOver ? "rgba(24,22,15,0.02)" : "transparent",
        display: compact ? "flex" : undefined,
        alignItems: compact ? "center" : undefined,
        justifyContent: compact ? "center" : undefined,
        gap: compact ? 8 : undefined,
      }}
      onClick={() => fileRef.current?.click()}
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      {compact ? (
        <>
          <Plus size={14} style={{ color: T.muted }} />
          <span style={{ fontSize: 13, color: T.muted, fontWeight: 500 }}>{t("addMoreFiles")}</span>
        </>
      ) : (
        <>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(24,22,15,0.03)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", color: T.muted }}>
            <Upload size={32} />
          </div>
          <h4 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>{t("clickOrDrag")}</h4>
          <p style={{ margin: 0, fontSize: 14, color: T.muted }}>{t("planSupportDesc")}</p>
          <div style={{ marginTop: 24, display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
            <Badge variant="outline">{t("department")}</Badge>
            <Badge variant="outline">{t("budget")}</Badge>
            <Badge variant="outline">{t("formationPlan")}</Badge>
            <Badge variant="outline">Multi-fichiers</Badge>
          </div>
        </>
      )}
    </div>
  );

  // Aggregate totals for done screen
  const totals = results.reduce(
    (acc, fr) => ({
      files: acc.files + 1,
      formations: acc.formations + (fr.result?.trainingsCreated ?? 0),
      assignments: acc.assignments + (fr.result?.assignmentsCreated ?? 0),
      errors: acc.errors + (fr.result?.errors.length ?? 0) + (fr.fatalError ? 1 : 0),
    }),
    { files: 0, formations: 0, assignments: 0, errors: 0 }
  );

  return (
    <Card theme="white" interactive={false} width="100%" height="auto" style={{ padding: 0 }}>
      {/* Header */}
      <div style={{ padding: "24px 32px", borderBottom: `1px solid ${T.border}`, background: "rgba(24,22,15,0.02)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(24,22,15,0.05)", display: "flex", alignItems: "center", justifyContent: "center", color: T.primary }}>
              <FileSpreadsheet size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 style={{ margin: 0, fontFamily: "Instrument Serif", fontSize: 24, fontWeight: 400 }}>{t("importFormation")}</h3>
              <p style={{ margin: 0, fontSize: 13, color: T.muted }}>
                {stage === "queue"
                  ? `${queued.length} fichier${queued.length !== 1 ? "s" : ""} en file${parsingCount > 0 ? ` · ${parsingCount} ${t("parsing").toLowerCase()}` : ""}`
                  : t("updatePlanDesc")}
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => { const a = document.createElement("a"); a.href = "/EXCEL_IMPORT_GUIDE.md"; a.download = "Guide_Plan_Formation.md"; a.click(); }} leftIcon={<Download size={14} />}>
            {t("guide")}
          </Button>
        </div>
      </div>

      {/* Hidden input — always present */}
      <input ref={fileRef} type="file" accept=".xlsx,.xls" multiple style={{ display: "none" }} onChange={onFileChange} />

      {/* Content */}
      <div style={{ padding: 32 }}>

        {/* ── IDLE ── */}
        {stage === "idle" && <DropZone />}

        {/* ── QUEUE ── */}
        {stage === "queue" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {queued.map(q => <QueueCard key={q.id} q={q} onRemove={() => removeFromQueue(q.id)} />)}

            <DropZone compact />

            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 12, paddingTop: 8 }}>
              <ReturnButton onClick={reset} label={t("cancel")} />
              <CheckDrawButton
                onClick={() => { if (validCount > 0 && parsingCount === 0) runImport(); }}
                label={parsingCount > 0 ? t("parsing") : t(validCount === 1 ? "importFile" : "importFiles").replace("{count}", String(validCount))}
              />
            </div>

            {queued.some(q => q.parseError) && (
              <p style={{ margin: 0, fontSize: 12, color: T.error, textAlign: "center" }}>
                {queued.filter(q => q.parseError).length} fichier{queued.filter(q => q.parseError).length > 1 ? "s" : ""} en erreur — retirez-les ou corrigez-les avant d'importer.
              </p>
            )}
          </div>
        )}

        {/* ── IMPORTING ── */}
        {stage === "importing" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ textAlign: "center", marginBottom: 8 }}>
              <Loader2 size={40} style={{ color: T.primary, margin: "0 auto 16px" }} className="animate-spin" />
              <h4 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 600 }}>{t("importingTitle")}</h4>
              <p style={{ margin: 0, fontSize: 13, color: T.muted }}>
                {t("fileCount").replace("{index}", String(importingIndex + 1)).replace("{total}", String(importQueue.length))}
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "20px 0", borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
              {importQueue.map((q, i) => (
                <ImportStatusRow
                  key={q.id}
                  fileName={q.fileName}
                  status={fileStatuses[i] ?? "pending"}
                  isCurrent={i === importingIndex}
                  fileProgress={fileProgress}
                  label={fileProgressLabel}
                />
              ))}
            </div>

            <div style={{ textAlign: "center", fontSize: 12, color: T.muted }}>{fileProgress}% {t("parsing").split(" ")[0].toLowerCase()}</div>
          </div>
        )}

        {/* ── DONE ── */}
        {stage === "done" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: totals.errors === 0 ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                {totals.errors === 0
                  ? <CheckCircle2 size={32} style={{ color: T.success }} />
                  : <AlertCircle size={32} style={{ color: T.error }} />}
              </div>
              <h4 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 600 }}>{t("importComplete")}</h4>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
              <SummaryTile icon={<FileSpreadsheet size={16} />} label={t("filesProcessed")} value={String(totals.files)} />
              <SummaryTile icon={<BookOpen size={16} />} label={t("formationsCreated")} value={String(totals.formations)} />
              <SummaryTile icon={<Building2 size={16} />} label={t("assignmentsCreated")} value={String(totals.assignments)} />
              {totals.errors > 0 && <SummaryTile icon={<AlertCircle size={16} />} label={t("errorsCount").split(" ")[0]} value={String(totals.errors)} />}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {results.map((fr, i) => <ResultCard key={i} fr={fr} />)}
            </div>

            <div style={{ textAlign: "center", paddingTop: 8 }}>
              <PlaneFlybyButton onClick={reset} label={t("importMoreFiles")} />
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default FormationPlanImporter;
