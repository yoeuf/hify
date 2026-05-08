import React, { useRef, useState } from "react";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Upload,
} from "lucide-react";
import { Badge, Card } from "@hify/ui";
import { useTranslation } from "l_i18n";
import ReturnButton from "../ui/ReturnButton";
import CheckDrawButton from "../ui/CheckDrawButton";
import { useToast } from "../ui/toast-tsx";
import { parseTeachersExcel, type TeachersPlan, type TeacherMapping } from "../../utils/excel";
import { api } from "../../lib/api";

type Stage = "idle" | "preview" | "importing" | "done";

interface ImportResult {
  teachersCreated: number;
  teachersUpdated: number;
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

const TeachersImporter: React.FC<{ onComplete?: () => void; columnMapping?: Partial<TeacherMapping> }> = ({ onComplete, columnMapping }) => {
  const { t } = useTranslation("dataImport");
  const [stage, setStage] = useState<Stage>("idle");
  const toast = useToast();
  const [plan, setPlan] = useState<TeachersPlan | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setParseError(null);
    try {
      const parsed = await parseTeachersExcel(file, columnMapping);
      if (parsed.rows.length === 0) {
        setParseError(t("noDataDetected").replace("{type}", t("teachers").toLowerCase()));
        return;
      }
      setPlan(parsed);
      setStage("preview");
    } catch (err) {
      setParseError(
        `${t("fileReadError")} : ${err instanceof Error ? err.message : String(err)}`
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

      const existingTeachers = await api.teachers.list();
      const existingMap = new Map(existingTeachers.map(t => [t.name.toLowerCase().trim(), t]));

      for (let i = 0; i < plan.rows.length; i++) {
        const row = plan.rows[i];
        const key = row.name.toLowerCase().trim();
        setProgressLabel(t("importingLabel").replace("{name}", row.name));

        try {
          const existing = existingMap.get(key);
          if (existing) {
            await api.teachers.update(existing.id!, {
              ...existing,
              email: row.email || existing.email,
              phone: row.phone || existing.phone,
            });
            updated++;
          } else {
            await api.teachers.create({
              name: row.name,
              email: row.email,
              phone: row.phone,
              is_active: true,
              is_external: false
            });
            created++;
          }
        } catch (err) {
          errors.push(`Ligne ${row.row} (${row.name}) : ${err instanceof Error ? err.message : "Erreur"}`);
        }
        setProgress(Math.round(((i + 1) / plan.rows.length) * 100));
      }

      setResult({
        teachersCreated: created,
        teachersUpdated: updated,
        errors,
      });
      setStage("done");
      toast.success(t("importComplete"), { description: t("addedCount").replace("{count}", String(created)) });
      onComplete?.();
    } catch (err) {
      setParseError(`${t("criticalError")} : ${err instanceof Error ? err.message : String(err)}`);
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
            <UserCheck size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontFamily: "Instrument Serif", fontSize: 24, fontWeight: 400 }}>{t("importTeachers")}</h3>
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
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={onFileChange} />
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(24,22,15,0.03)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", color: T.muted }}>
                <Upload size={32} />
              </div>
              <h4 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>{t("dragDropFile")}</h4>
              <p style={{ margin: 0, fontSize: 14, color: T.muted }}>{t("fileSupportDesc")}</p>
            </div>
            {parseError && (
              <div style={{ marginTop: 16, color: T.error, fontSize: 13, display: "flex", gap: 8 }}>
                <AlertCircle size={16} /> {parseError}
              </div>
            )}
          </>
        )}

        {stage === "preview" && plan && (
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div style={{ padding: 16, border: `1px solid ${T.border}`, borderRadius: 12 }}>
                <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", fontWeight: 700 }}>{t("totalRows")}</div>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{plan.rows.length}</div>
              </div>
              <div style={{ padding: 16, border: `1px solid ${T.border}`, borderRadius: 12 }}>
                <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", fontWeight: 700 }}>{t("validRows").replace("{type}", t("teachers"))}</div>
                <div style={{ fontSize: 20, fontWeight: 600, color: T.success }}>
                  {plan.rows.filter(r => r.errors.length === 0).length}
                </div>
              </div>
            </div>

            <div style={{ maxHeight: 300, overflow: "auto", border: `1px solid ${T.border}`, borderRadius: 12 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead style={{ background: "rgba(0,0,0,0.02)", position: "sticky", top: 0 }}>
                  <tr>
                    <th style={{ textAlign: "left", padding: 12, borderBottom: `1px solid ${T.border}` }}>{t("nameField")}</th>
                    <th style={{ textAlign: "left", padding: 12, borderBottom: `1px solid ${T.border}` }}>{t("emailField")}</th>
                    <th style={{ textAlign: "left", padding: 12, borderBottom: `1px solid ${T.border}` }}>{t("phoneField")}</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.rows.slice(0, 10).map((r, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${T.border}` }}>
                      <td style={{ padding: 12 }}>{r.name}</td>
                      <td style={{ padding: 12, color: T.muted }}>{r.email || "—"}</td>
                      <td style={{ padding: 12, color: T.muted }}>{r.phone || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {plan.rows.length > 10 && (
                <div style={{ padding: 12, textAlign: "center", fontSize: 12, color: T.muted }}>
                  {t("othersRows").replace("{count}", String(plan.rows.length - 10))}
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
              <ReturnButton onClick={reset} label={t("cancel")} />
              <CheckDrawButton onClick={runImport} label={t("startImport")} />
            </div>
          </div>
        )}

        {stage === "importing" && (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <Loader2 className="animate-spin" size={40} style={{ color: T.primary, margin: "0 auto 16px" }} />
            <p>{progressLabel}</p>
            <div style={{ width: "100%", height: 6, background: "rgba(0,0,0,0.05)", borderRadius: 3, marginTop: 12 }}>
              <div style={{ width: `${progress}%`, height: "100%", background: T.primary, borderRadius: 3, transition: "width 0.2s" }} />
            </div>
          </div>
        )}

        {stage === "done" && result && (
          <div style={{ textAlign: "center" }}>
            <h4 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 20px" }}>
              {t("importComplete")}
            </h4>

            <div style={{ display: "flex", justifyContent: "center", gap: 32, marginBottom: 24 }}>
              <div>
                <div style={{ fontSize: 28, fontWeight: 700, color: T.success }}>{result.teachersCreated}</div>
                <div style={{ fontSize: 12, color: T.muted }}>{t("created")}</div>
              </div>
              <div>
                <div style={{ fontSize: 28, fontWeight: 700, color: T.muted }}>{result.teachersUpdated}</div>
                <div style={{ fontSize: 12, color: T.muted }}>{t("updated")}</div>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div style={{
                textAlign: "left", background: "rgba(239,68,68,0.05)",
                padding: 16, borderRadius: 12, marginBottom: 24,
                maxHeight: 160, overflowY: "auto",
              }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: T.error, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                  {t("errors")}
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

export default TeachersImporter;
