import React, { useRef, useState } from "react";
import {
  FileSpreadsheet,
  Upload,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Info,
  Building2,
  CalendarDays,
  BookOpen,
} from "lucide-react";
import { Button, Badge, Card } from "@hify/ui";
import { ImportButton, PlaneFlybyButton } from "../ui/CollectionButtons";
import CheckDrawButton from "../ui/CheckDrawButton";
import ReturnButton from "../ui/ReturnButton";
import { parseFormationPlan, type PlanFormation, type PlanFormationRow } from "../../utils/excel";
import { api } from "../../lib/api";

type Stage = "idle" | "preview" | "importing" | "done";

interface ImportResult {
  department: { id: number; name: string; created: boolean };
  year: { id: number; value: number; created: boolean };
  trainingsCreated: number;
  trainingsReused: number;
  assignmentsCreated: number;
  assignmentsSkipped: number;
  errors: string[];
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

const FormationPlanImporter: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [stage, setStage] = useState<Stage>("idle");
  const [plan, setPlan] = useState<PlanFormation | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setParseError(null);
    try {
      const parsed = await parseFormationPlan(file);
      if (!parsed.departmentName) {
        setParseError(
          "Nom de la sous-direction introuvable (cherché dans une ligne « DIRECTION CONCERNEE : … »)."
        );
        return;
      }
      if (!parsed.year) {
        setParseError(
          "Exercice budgétaire introuvable (cherché dans une ligne « EXERCICE YYYY »)."
        );
        return;
      }
      if (parsed.formations.length === 0) {
        setParseError("Aucune formation détectée dans le fichier.");
        return;
      }
      setPlan(parsed);
      setStage("preview");
    } catch (err) {
      setParseError(
        `Échec de la lecture du fichier : ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }

  async function runImport() {
    if (!plan || !plan.departmentName || !plan.year) return;
    setStage("importing");
    setProgress(0);
    const errors: string[] = [];

    try {
      // 1. Upsert department
      setProgressLabel("Sous-direction…");
      const existingDepts = await api.departments.list();
      let department = existingDepts.find(
        (d) => d.name.toLowerCase().trim() === plan.departmentName!.toLowerCase().trim()
      );
      let departmentCreated = false;
      if (!department) {
        department = await api.departments.create({ name: plan.departmentName });
        departmentCreated = true;
      }
      setProgress(10);

      // 2. Upsert year
      setProgressLabel("Exercice budgétaire…");
      const existingYears = await api.years.list();
      let year = existingYears.find((y) => y.value === plan.year);
      let yearCreated = false;
      if (!year) {
        year = await api.years.create({ value: plan.year });
        yearCreated = true;
      }
      setProgress(20);

      // 3. Upsert trainings + create assignments
      setProgressLabel("Formations et affectations…");
      const existingTrainings = await api.trainings.list();
      const trainingIndex = new Map<string, (typeof existingTrainings)[number]>();
      for (const t of existingTrainings) {
        trainingIndex.set(t.title.toLowerCase().trim(), t);
      }

      const existingAssignments = await api.trainingAssignments.list();

      let trainingsCreated = 0;
      let trainingsReused = 0;
      let assignmentsCreated = 0;
      let assignmentsSkipped = 0;

      for (let i = 0; i < plan.formations.length; i++) {
        const f = plan.formations[i];
        const key = f.title.toLowerCase().trim();
        try {
          let training = trainingIndex.get(key);
          if (!training) {
            training = await api.trainings.create({
              title: f.title,
              category: f.category,
              is_internal: false,
              location: f.location,
            });
            trainingIndex.set(key, training);
            trainingsCreated++;
          } else {
            trainingsReused++;
            // Warn if the spreadsheet's section disagrees with the catalog
            if (training.category !== f.category) {
              errors.push(
                `Ligne ${f.row} (${f.title}) : catégorie ignorée (« ${f.category} » dans le fichier, « ${training.category} » dans le catalogue).`
              );
            }
          }

          // Assignments already persisted for this (training, year)
          const sameInstance = existingAssignments.filter(
            (a) => a.training_id === training!.id && a.year_id === year!.id
          );

          // Idempotent: exact (training, year, department) already exists.
          if (sameInstance.some((a) => a.department_id === department!.id)) {
            assignmentsSkipped++;
            setProgress(20 + Math.round(((i + 1) / plan.formations.length) * 80));
            continue;
          }


          const created = await api.trainingAssignments.create({
            training_id: training.id!,
            department_id: department.id!,
            year_id: year.id!,
            duration_days: f.duration_days,
            status: "pending",
            is_reallocated: false,
            budget_override: f.budget_da,
            notes: JSON.stringify({ quota: { cadre: f.quota_cadre, maitrise: f.quota_maitrise, execution: f.quota_execution } }),
          });
          existingAssignments.push(created);
          assignmentsCreated++;
        } catch (err) {
          errors.push(
            `Ligne ${f.row} (${f.title}) : ${err instanceof Error ? err.message : "erreur inconnue"}`
          );
        }
        setProgress(20 + Math.round(((i + 1) / plan.formations.length) * 80));
      }

      setResult({
        department: { id: department.id!, name: department.name, created: departmentCreated },
        year: { id: year.id!, value: year.value, created: yearCreated },
        trainingsCreated,
        trainingsReused,
        assignmentsCreated,
        assignmentsSkipped,
        errors,
      });
      setStage("done");
      onComplete?.();
    } catch (err) {
      errors.push(
        `Erreur bloquante : ${err instanceof Error ? err.message : String(err)}`
      );
      setResult({
        department: { id: 0, name: plan.departmentName, created: false },
        year: { id: 0, value: plan.year, created: false },
        trainingsCreated: 0,
        trainingsReused: 0,
        assignmentsCreated: 0,
        assignmentsSkipped: 0,
        errors,
      });
      setStage("done");
    }
  }

  function reset() {
    setStage("idle");
    setPlan(null);
    setParseError(null);
    setProgress(0);
    setProgressLabel("");
    setResult(null);
  }

  function downloadExampleTemplate() {
    // Light placeholder — downloads the guide rather than a binary template.
    const a = document.createElement("a");
    a.href = "/EXCEL_IMPORT_GUIDE.md";
    a.download = "Guide_Plan_Formation.md";
    a.click();
  }

  const specific = plan?.formations.filter((f) => f.category === "specific") ?? [];
  const common = plan?.formations.filter((f) => f.category === "common") ?? [];

  return (
    <Card style={{ padding: 0, overflow: "hidden", border: `1px solid ${T.border}` }}>
      {/* Header */}
      <div
        style={{
          padding: "24px 32px",
          borderBottom: `1px solid ${T.border}`,
          background: "rgba(24,22,15,0.02)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "rgba(24,22,15,0.05)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: T.primary,
              }}
            >
              <FileSpreadsheet size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h3
                style={{
                  margin: 0,
                  fontFamily: "Instrument Serif",
                  fontSize: 24,
                  fontWeight: 400,
                }}
              >
                Import Plan de Formation
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: T.muted }}>
                Un seul fichier Excel&nbsp;: sous-direction, exercice, catalogue & affectations.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={downloadExampleTemplate}
            leftIcon={<Download size={14} />}
          >
            Guide
          </Button>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: 32 }}>
        {stage === "idle" && (
          <>
            <div
              style={{
                border: `2px dashed ${dragOver ? T.primary : T.border}`,
                borderRadius: 16,
                padding: "60px 40px",
                textAlign: "center",
                cursor: "pointer",
                transition: "all 0.2s",
                background: dragOver ? "rgba(24,22,15,0.02)" : "transparent",
              }}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls"
                style={{ display: "none" }}
                onChange={onFileChange}
              />
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  background: "rgba(24,22,15,0.03)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 20px",
                  color: T.muted,
                }}
              >
                <Upload size={32} />
              </div>
              <h4 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>
                Cliquez ou glissez un fichier
              </h4>
              <p style={{ margin: 0, fontSize: 14, color: T.muted }}>
                Format « Budget Annuel de Formation » (.xlsx / .xls)
              </p>
              <div
                style={{
                  marginTop: 24,
                  display: "flex",
                  justifyContent: "center",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <Badge variant="secondary">Sous-direction</Badge>
                <Badge variant="secondary">Exercice</Badge>
                <Badge variant="secondary">Formations</Badge>
                <Badge variant="secondary">Affectations</Badge>
              </div>
            </div>

            {parseError && (
              <div
                style={{
                  marginTop: 16,
                  padding: "12px 16px",
                  borderRadius: 12,
                  background: "rgba(239, 68, 68, 0.08)",
                  color: T.error,
                  fontSize: 13,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <AlertCircle size={16} /> {parseError}
              </div>
            )}
          </>
        )}

        {stage === "preview" && plan && (
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {/* Summary chips */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 12,
              }}
            >
              <SummaryTile
                icon={<Building2 size={18} />}
                label="Sous-direction"
                value={plan.departmentName ?? "—"}
              />
              <SummaryTile
                icon={<CalendarDays size={18} />}
                label="Exercice"
                value={plan.year ? String(plan.year) : "—"}
              />
              <SummaryTile
                icon={<BookOpen size={18} />}
                label="Formations détectées"
                value={`${plan.formations.length}`}
                hint={`${specific.length} spécifique · ${common.length} commune`}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", gap: 12 }}>
                <Badge style={{ background: T.success + "20", color: T.success }}>
                  {plan.formations.length} formations prêtes
                </Badge>
                {plan.warnings.length > 0 && (
                  <Badge style={{ background: T.error + "20", color: T.error }}>
                    {plan.warnings.length} avertissements
                  </Badge>
                )}
              </div>
              <div style={{ display: "flex", gap: 12 }}>
                <ReturnButton onClick={reset} label="Annuler" />
                <CheckDrawButton onClick={runImport} label="Démarrer l'importation" />
              </div>
            </div>

            {plan.warnings.length > 0 && (
              <div
                style={{
                  background: "rgba(239, 68, 68, 0.05)",
                  border: `1px solid ${T.error}22`,
                  borderRadius: 12,
                  padding: 16,
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: T.error,
                    marginBottom: 8,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                  }}
                >
                  Avertissements
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: T.error }}>
                  {plan.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <FormationSection
              label="Formations spécifiques"
              rows={specific}
              category="specific"
            />
            <FormationSection label="Formations communes" rows={common} category="common" />
          </div>
        )}

        {stage === "importing" && (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <Loader2
              className="animate-spin"
              size={48}
              style={{ color: T.primary, margin: "0 auto 24px" }}
            />
            <h4 style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
              Importation en cours…
            </h4>
            {progressLabel && (
              <p style={{ fontSize: 13, color: T.muted, margin: "0 0 12px" }}>{progressLabel}</p>
            )}
            <div style={{ maxWidth: 300, margin: "0 auto" }}>
              <div
                style={{
                  height: 8,
                  width: "100%",
                  background: "rgba(24,22,15,0.05)",
                  borderRadius: 4,
                  overflow: "hidden",
                  marginBottom: 8,
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${progress}%`,
                    background: T.primary,
                    transition: "width 0.3s",
                  }}
                />
              </div>
              <div style={{ fontSize: 12, color: T.muted }}>{progress}% complété</div>
            </div>
          </div>
        )}

        {stage === "done" && result && (
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                background:
                  result.errors.length === 0
                    ? "rgba(34, 197, 94, 0.1)"
                    : "rgba(239, 68, 68, 0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 24px",
              }}
            >
              {result.errors.length === 0 ? (
                <CheckCircle2 size={32} style={{ color: T.success }} />
              ) : (
                <Info size={32} style={{ color: T.primary }} />
              )}
            </div>
            <h4 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 600 }}>
              Importation Terminée
            </h4>
            <div
              style={{
                margin: "0 auto 24px",
                maxWidth: 480,
                color: T.ink2,
                fontSize: 14,
                lineHeight: 1.7,
              }}
            >
              <div>
                Sous-direction&nbsp;: <strong>{result.department.name}</strong>{" "}
                {result.department.created ? (
                  <Badge style={{ background: T.success + "20", color: T.success }}>
                    créée
                  </Badge>
                ) : (
                  <Badge variant="secondary">existante</Badge>
                )}
              </div>
              <div>
                Exercice&nbsp;: <strong>{result.year.value}</strong>{" "}
                {result.year.created ? (
                  <Badge style={{ background: T.success + "20", color: T.success }}>
                    créé
                  </Badge>
                ) : (
                  <Badge variant="secondary">existant</Badge>
                )}
              </div>
              <div style={{ marginTop: 8 }}>
                {result.trainingsCreated} formation{result.trainingsCreated > 1 ? "s" : ""}{" "}
                ajoutée{result.trainingsCreated > 1 ? "s" : ""} au catalogue
                {result.trainingsReused > 0 && (
                  <>, {result.trainingsReused} réutilisée{result.trainingsReused > 1 ? "s" : ""}</>
                )}
                .
              </div>
              <div>
                {result.assignmentsCreated} affectation{result.assignmentsCreated > 1 ? "s" : ""}{" "}
                créée{result.assignmentsCreated > 1 ? "s" : ""} pour cette sous-direction
                {result.assignmentsSkipped > 0 && (
                  <>, {result.assignmentsSkipped} déjà existante{result.assignmentsSkipped > 1 ? "s" : ""} ignorée{result.assignmentsSkipped > 1 ? "s" : ""}</>
                )}
                .
              </div>
            </div>

            {result.errors.length > 0 && (
              <div
                style={{
                  textAlign: "left",
                  background: "rgba(239, 68, 68, 0.05)",
                  padding: 16,
                  borderRadius: 12,
                  marginBottom: 24,
                  maxHeight: 200,
                  overflow: "auto",
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: T.error,
                    marginBottom: 8,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                  }}
                >
                  Erreurs d'importation
                </div>
                {result.errors.map((err, i) => (
                  <div key={i} style={{ fontSize: 12, color: T.error, marginBottom: 4 }}>
                    • {err}
                  </div>
                ))}
              </div>
            )}

            <PlaneFlybyButton onClick={reset} label="Importer un autre fichier" />
          </div>
        )}
      </div>
    </Card>
  );
};

const SummaryTile: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}> = ({ icon, label, value, hint }) => (
  <div
    style={{
      border: `1px solid ${T.border}`,
      borderRadius: 12,
      padding: "14px 16px",
      display: "flex",
      flexDirection: "column",
      gap: 4,
      background: "rgba(24,22,15,0.015)",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 8, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>
      {icon}
      {label}
    </div>
    <div style={{ fontSize: 16, fontWeight: 600, color: T.ink, fontFamily: "Instrument Serif" }}>
      {value}
    </div>
    {hint && <div style={{ fontSize: 12, color: T.muted }}>{hint}</div>}
  </div>
);

const FormationSection: React.FC<{
  label: string;
  rows: PlanFormationRow[];
  category: "specific" | "common";
}> = ({ label, rows, category }) => {
  if (rows.length === 0) return null;
  const categoryColor = category === "specific" ? "#b45309" : "#0369a1";
  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 10,
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: categoryColor,
          }}
        />
        <h5 style={{ margin: 0, fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.ink2 }}>
          {label}
        </h5>
        <Badge variant="secondary">{rows.length}</Badge>
      </div>
      <div
        style={{
          border: `1px solid ${T.border}`,
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead style={{ background: "rgba(24,22,15,0.02)" }}>
            <tr>
              <th style={{ textAlign: "left", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>Ligne</th>
              <th style={{ textAlign: "left", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>Formation</th>
              <th style={{ textAlign: "left", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>Lieu</th>
              <th style={{ textAlign: "right", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: "#1d4ed8", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>C</th>
              <th style={{ textAlign: "right", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: "#7c3aed", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>M</th>
              <th style={{ textAlign: "right", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: "#166534", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>E</th>
              <th style={{ textAlign: "right", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>Durée</th>
              <th style={{ textAlign: "right", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>Budget DA</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} style={{ borderBottom: i === rows.length - 1 ? "none" : `1px solid ${T.border}` }}>
                <td style={{ padding: "10px 16px", color: T.muted }}>{r.row}</td>
                <td style={{ padding: "10px 16px", fontWeight: 500 }}>{r.title}</td>
                <td style={{ padding: "10px 16px" }}>{r.location ?? "—"}</td>
                <td style={{ padding: "10px 16px", textAlign: "right", color: "#1d4ed8", fontWeight: 700 }}>{r.quota_cadre || "—"}</td>
                <td style={{ padding: "10px 16px", textAlign: "right", color: "#7c3aed", fontWeight: 700 }}>{r.quota_maitrise || "—"}</td>
                <td style={{ padding: "10px 16px", textAlign: "right", color: "#166534", fontWeight: 700 }}>{r.quota_execution || "—"}</td>
                <td style={{ padding: "10px 16px", textAlign: "right" }}>{r.duration_days} j</td>
                <td style={{ padding: "10px 16px", textAlign: "right", color: T.muted }}>{r.budget_da ? new Intl.NumberFormat("fr-DZ").format(r.budget_da) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FormationPlanImporter;
