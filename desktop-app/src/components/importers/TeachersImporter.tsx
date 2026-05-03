import React, { useRef, useState } from "react";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Mail,
  Phone,
} from "lucide-react";
import { Badge, Card } from "@hify/ui";
import { PlaneFlybyButton } from "../ui/CollectionButtons";
import ReturnButton from "../ui/ReturnButton";
import CheckDrawButton from "../ui/CheckDrawButton";
import { parseTeachersExcel, type TeachersPlan, type TeacherMapping } from "../../utils/excel";
import { api } from "../../lib/api";

type Stage = "idle" | "preview" | "importing" | "done";

interface ImportResult {
  created: number;
  skipped: number;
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
  const [stage, setStage] = useState<Stage>("idle");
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
        setParseError("Aucun formateur détecté dans le fichier.");
        return;
      }
      setPlan(parsed);
      setStage("preview");
    } catch (err) {
      setParseError(
        `Échec de la lecture : ${err instanceof Error ? err.message : String(err)}`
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
    let created = 0;
    let skipped = 0;

    try {
      const existing = await api.teachers.list();
      const existingNames = new Set(existing.map((t) => t.name.toLowerCase().trim()));

      for (let i = 0; i < plan.rows.length; i++) {
        const row = plan.rows[i];
        setProgressLabel(`Traitement de ${row.name}…`);
        try {
          if (existingNames.has(row.name.toLowerCase().trim())) {
            skipped++;
          } else {
            await api.teachers.create({
              name: row.name,
              email: row.email,
              phone: row.phone,
              is_external: true,
              is_active: true,
            });
            existingNames.add(row.name.toLowerCase().trim());
            created++;
          }
        } catch (err) {
          errors.push(`Ligne ${row.row} (${row.name}) : ${err instanceof Error ? err.message : "Erreur"}`);
        }
        setProgress(Math.round(((i + 1) / plan.rows.length) * 100));
      }

      setResult({ created, skipped, errors });
      setStage("done");
      onComplete?.();
    } catch (err) {
      setParseError(`Erreur critique : ${err instanceof Error ? err.message : String(err)}`);
      setStage("idle");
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

  return (
    <Card style={{ padding: 0, overflow: "hidden", border: `1px solid ${T.border}` }}>
      {/* Header */}
      <div style={{ padding: "24px 32px", borderBottom: `1px solid ${T.border}`, background: "rgba(24,22,15,0.02)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: "rgba(24,22,15,0.05)", display: "flex",
            alignItems: "center", justifyContent: "center", color: T.primary,
          }}>
            <UserCheck size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontFamily: "Instrument Serif", fontSize: 24, fontWeight: 400 }}>
              Importation des Formateurs
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: T.muted }}>
              Ajoutez vos formateurs externes depuis un fichier Excel (nom, e-mail, téléphone).
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: 32 }}>
        {stage === "idle" && (
          <>
            <div
              style={{
                border: `2px dashed ${dragOver ? T.primary : T.border}`,
                borderRadius: 16, padding: "60px 40px", textAlign: "center",
                cursor: "pointer", transition: "all 0.2s",
                background: dragOver ? "rgba(228,36,28,0.02)" : "transparent",
              }}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={onFileChange} />
              <div style={{
                width: 64, height: 64, borderRadius: "50%",
                background: "rgba(24,22,15,0.03)", display: "flex",
                alignItems: "center", justifyContent: "center",
                margin: "0 auto 20px", color: T.muted,
              }}>
                <UserCheck size={32} />
              </div>
              <h4 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>
                Glissez votre fichier formateurs
              </h4>
              <p style={{ margin: 0, fontSize: 14, color: T.muted }}>
                Format attendu : colonnes <code>name</code>, <code>email</code>, <code>phone</code>
              </p>
              <div style={{ marginTop: 20, display: "flex", justifyContent: "center", gap: 8 }}>
                <Badge variant="secondary">name</Badge>
                <Badge variant="secondary">email</Badge>
                <Badge variant="secondary">phone</Badge>
              </div>
            </div>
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
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div style={{ padding: 16, border: `1px solid ${T.border}`, borderRadius: 12 }}>
                <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", fontWeight: 700, marginBottom: 4 }}>
                  Formateurs détectés
                </div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>{plan.rows.length}</div>
              </div>
              <div style={{ padding: 16, border: `1px solid ${T.border}`, borderRadius: 12 }}>
                <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", fontWeight: 700, marginBottom: 4 }}>
                  Avec e-mail
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: T.success }}>
                  {plan.rows.filter((r) => r.email).length}
                </div>
              </div>
            </div>

            {/* Preview table */}
            <div style={{ border: `1px solid ${T.border}`, borderRadius: 12, overflow: "hidden" }}>
              <div style={{ maxHeight: 320, overflowY: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead style={{ background: "rgba(0,0,0,0.02)", position: "sticky", top: 0 }}>
                    <tr>
                      <th style={{ textAlign: "left", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>Nom</th>
                      <th style={{ textAlign: "left", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Mail size={11} /> E-mail</span>
                      </th>
                      <th style={{ textAlign: "left", padding: "10px 16px", borderBottom: `1px solid ${T.border}`, color: T.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Phone size={11} /> Téléphone</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.rows.map((r, i) => (
                      <tr key={i} style={{ borderBottom: i < plan.rows.length - 1 ? `1px solid ${T.border}` : "none" }}>
                        <td style={{ padding: "10px 16px", fontWeight: 500 }}>{r.name}</td>
                        <td style={{ padding: "10px 16px", color: r.email ? T.ink2 : T.muted, fontStyle: r.email ? "normal" : "italic" }}>
                          {r.email ?? "—"}
                        </td>
                        <td style={{ padding: "10px 16px", color: r.phone ? T.ink2 : T.muted, fontStyle: r.phone ? "normal" : "italic" }}>
                          {r.phone ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
              <ReturnButton onClick={reset} label="Annuler" />
              <CheckDrawButton onClick={runImport} label="Démarrer l'importation" />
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
                <div style={{ fontSize: 28, fontWeight: 700, color: T.success }}>{result.created}</div>
                <div style={{ fontSize: 12, color: T.muted }}>Créés</div>
              </div>
              <div>
                <div style={{ fontSize: 28, fontWeight: 700, color: T.muted }}>{result.skipped}</div>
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

            <PlaneFlybyButton onClick={reset} label="Importer un autre fichier" />
          </div>
        )}
      </div>
    </Card>
  );
};

export default TeachersImporter;
