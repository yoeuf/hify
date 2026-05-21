import React, { useRef, useState } from "react";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Badge, Card } from "@hify/ui";
import { useTranslation } from "l_i18n";
import { useQueryClient } from "@tanstack/react-query";

import ReturnButton from "../ui/ReturnButton";
import CheckDrawButton from "../ui/CheckDrawButton";
import { useToast } from "../ui/toast-tsx";
import {
  parseRecurringProgramsExcel,
  normalizeStr,
  type RecurringProgramsPlan,
  type RecurringMapping,
} from "../../utils/excel";
import { api } from "../../lib/api";

type Stage = "idle" | "preview" | "importing" | "done";

interface ImportResult {
  programsCreated: number;
  programsUpdated: number;
  errors: string[];
}

const T = {
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  primary: "var(--primary)",
  border: "var(--border)",
  error: "#ef4444",
  success: "#22c55e",
};

const RecurringProgramsImporter: React.FC<{
  onComplete?: () => void;
  columnMapping?: Partial<RecurringMapping>;
}> = ({ onComplete, columnMapping }) => {
  const { t } = useTranslation("dataImport");
  const qc = useQueryClient();
  const [stage, setStage] = useState<Stage>("idle");
  const toast = useToast();
  const [plan, setPlan] = useState<RecurringProgramsPlan | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setParseError(null);
    try {
      const parsed = await parseRecurringProgramsExcel(file, columnMapping);
      if (parsed.rows.length === 0) {
        setParseError(
          t("noDataDetected").replace("{type}", t("recurringPrograms").toLowerCase())
        );
        return;
      }
      setPlan(parsed);
      setStage("preview");
    } catch (err) {
      setParseError(
        `${t("fileReadError")} : ${
          err instanceof Error ? err.message : String(err)
        }`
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
    if (!plan) return;
    setStage("importing");
    setProgress(0);
    const errors: string[] = [];

    try {
      let created = 0;
      let updated = 0;

      const existingPrograms = await api.recurringPrograms.list();
      const existingMap = new Map(
        existingPrograms.map((p) => [normalizeStr(p.name), p])
      );

      for (let i = 0; i < plan.rows.length; i++) {
        const row = plan.rows[i];
        const key = normalizeStr(row.name);
        setProgressLabel(t("importingLabel").replace("{name}", row.name));

        try {
          const existing = existingMap.get(key);
          if (existing) {
            await api.recurringPrograms.update(existing.id!, {
              ...existing,
              hours: row.hours || existing.hours,
              recurrence_months: row.recurrence_months || existing.recurrence_months,
              target_group: row.target_group || existing.target_group,
            });
            updated++;
          } else {
            await api.recurringPrograms.create({
              name: row.name,
              hours: row.hours,
              recurrence_months: row.recurrence_months,
              target_group: row.target_group,
            });
            created++;
          }
        } catch (err) {
          errors.push(
            `Ligne ${row.row} (${row.name}) : ${
              err instanceof Error ? err.message : "Erreur"
            }`
          );
        }
        setProgress(Math.round(((i + 1) / plan.rows.length) * 100));
      }

      setResult({
        programsCreated: created,
        programsUpdated: updated,
        errors,
      });
      setStage("done");
      await qc.invalidateQueries({ queryKey: ["recurring-programs"] });
      toast.success(t("importComplete"), {
        description: t("addedCount").replace("{count}", String(created)),
      });
      onComplete?.();
    } catch (err) {
      setParseError(
        `${t("criticalError")} : ${
          err instanceof Error ? err.message : String(err)
        }`
      );
      setStage("idle");
    }
  }

  function reset() {
    setStage("idle");
    setPlan(null);
    setParseError(null);
    setProgress(0);
    setResult(null);
  }

  return (
    <Card style={{ padding: 0, overflow: "hidden", border: `1px solid ${T.border}` }}>
      {/* Header */}
      <div style={{ padding: "24px 32px", borderBottom: `1px solid ${T.border}`, background: "rgba(24,22,15,0.02)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(24,22,15,0.05)", display: "flex", alignItems: "center", justifyContent: "center", color: T.primary }}>
            <RefreshCw size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontFamily: "Instrument Serif", fontSize: 24, fontWeight: 400 }}>{t("importRecurring")}</h3>
            <p style={{ margin: 0, fontSize: 13, color: T.muted }}>{t("updateDatabaseDesc")}</p>
          </div>
        </div>
      </div>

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
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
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
                {t("dragDropFile")}
              </h4>
              <p style={{ margin: "0 0 24px", fontSize: 14, color: T.muted }}>
                {t("fileSupportDesc")}
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 12, color: T.muted, width: "100%", marginBottom: 8 }}>
                  Colonnes attendues :
                </div>
                <Badge variant="secondary">Nom</Badge>
                <Badge variant="secondary">Heures</Badge>
                <Badge variant="secondary">Récurrence (mois)</Badge>
                <Badge variant="secondary">Groupe Cible</Badge>
              </div>
            </div>
            <p style={{ margin: "16px 0 0", fontSize: 12, color: T.muted, textAlign: "center" }}>
              La colonne <code>Groupe Cible</code> est facultative — elle prend la valeur{" "}
              <strong>ate</strong> par défaut.
            </p>

            {parseError && (
              <div style={{ marginTop: 16, color: T.error, fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}>
                <AlertCircle size={16} /> {parseError}
              </div>
            )}
          </>
        )}

        {stage === "preview" && plan && (
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {/* Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
              <StatBox label="Programmes détectés" value={plan.rows.length} />
              <StatBox
                label="Groupe ATE"
                value={plan.rows.filter((r) => r.target_group === "ate").length}
                color={T.primary}
              />
              <StatBox
                label="Avec erreurs"
                value={plan.rows.filter((r) => r.errors.length > 0).length}
                color={T.error}
              />
            </div>

            {/* Preview table */}
            <div style={{ border: `1px solid ${T.border}`, borderRadius: 12, overflow: "hidden" }}>
              <div style={{ maxHeight: 320, overflowY: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead style={{ background: "rgba(0,0,0,0.02)", position: "sticky", top: 0 }}>
                    <tr>
                      {["Nom", "Heures", "Récurrence (mois)", "Groupe"].map((h) => (
                        <th
                          key={h}
                          style={{
                            textAlign: "left", padding: "10px 16px",
                            borderBottom: `1px solid ${T.border}`,
                            color: T.muted, fontSize: 11,
                            textTransform: "uppercase", letterSpacing: "0.1em",
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {plan.rows.map((r, i) => (
                      <tr
                        key={i}
                        style={{
                          borderBottom: i < plan.rows.length - 1 ? `1px solid ${T.border}` : "none",
                          background: r.errors.length > 0 ? "rgba(239,68,68,0.03)" : undefined,
                        }}
                      >
                        <td style={{ padding: "10px 16px", fontWeight: 500 }}>
                          {r.name}
                          {r.errors.length > 0 && (
                            <span style={{ marginLeft: 8, fontSize: 11, color: T.error }}>
                              ⚠ {r.errors.join(", ")}
                            </span>
                          )}
                        </td>
                        <td style={{ padding: "10px 16px", color: T.ink2 }}>{r.hours}</td>
                        <td style={{ padding: "10px 16px", color: T.ink2 }}>{r.recurrence_months}</td>
                        <td style={{ padding: "10px 16px" }}>
                          <span style={{
                            display: "inline-block",
                            padding: "2px 8px", borderRadius: 6,
                            background: r.target_group === "ate" ? "rgba(59,130,246,0.1)" : "rgba(0,0,0,0.05)",
                            color: r.target_group === "ate" ? "#3b82f6" : T.muted,
                            fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em",
                          }}>
                            {r.target_group}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
              <ReturnButton onClick={reset} label="Annuler" />
              <CheckDrawButton onClick={runImport} label="Lancer l'importation" />
            </div>
          </div>
        )}

        {stage === "importing" && (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <Loader2 className="animate-spin" size={40} style={{ color: T.primary, margin: "0 auto 16px" }} />
            <p style={{ color: T.ink2, marginBottom: 12 }}>{progressLabel}</p>
            <div style={{ maxWidth: 300, margin: "0 auto" }}>
              <div style={{ height: 6, width: "100%", background: "rgba(0,0,0,0.05)", borderRadius: 3, overflow: "hidden", marginBottom: 8 }}>
                <div style={{ height: "100%", width: `${progress}%`, background: T.primary, transition: "width 0.2s" }} />
              </div>
              <div style={{ fontSize: 12, color: T.muted }}>{progress}% complété</div>
            </div>
          </div>
        )}

        {stage === "done" && result && (
          <div style={{ textAlign: "center" }}>
            <div style={{
              width: 64, height: 64, borderRadius: "50%",
              background: result.errors.length === 0 ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
              display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px",
            }}>
              <CheckCircle2 size={32} style={{ color: result.errors.length === 0 ? T.success : T.error }} />
            </div>
            <h4 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 20px" }}>Importation terminée</h4>

            <div style={{ display: "flex", justifyContent: "center", gap: 32, marginBottom: 24 }}>
              <div>
                <div style={{ fontSize: 28, fontWeight: 700, color: T.success }}>{result.programsCreated}</div>
                <div style={{ fontSize: 12, color: T.muted }}>Créés</div>
              </div>
              <div>
                <div style={{ fontSize: 28, fontWeight: 700, color: T.muted }}>{result.programsUpdated}</div>
                <div style={{ fontSize: 12, color: T.muted }}>Ignorés</div>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div style={{
                textAlign: "left", background: "rgba(239,68,68,0.05)",
                padding: 16, borderRadius: 12, marginBottom: 24,
                maxHeight: 160, overflowY: "auto",
              }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: T.error, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                  Erreurs
                </div>
                {result.errors.map((err, i) => (
                  <div key={i} style={{ fontSize: 12, color: T.error, marginBottom: 4 }}>• {err}</div>
                ))}
              </div>
            )}

            <ReturnButton onClick={reset} label={t("importAnotherFile")} />
          </div>
        )}
      </div>
    </Card>
  );
};

const StatBox: React.FC<{ label: string; value: number; color?: string }> = ({ label, value, color }) => (
  <div style={{ padding: 16, border: `1px solid ${T.border}`, borderRadius: 12 }}>
    <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", fontWeight: 700, marginBottom: 4 }}>
      {label}
    </div>
    <div style={{ fontSize: 22, fontWeight: 700, color: color ?? T.ink }}>{value}</div>
  </div>
);

export default RecurringProgramsImporter;
