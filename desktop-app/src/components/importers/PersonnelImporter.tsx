import React, { useRef, useState } from "react";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Users,
  UserPlus,
} from "lucide-react";
import { Badge, Card } from "@hify/ui";
import { useTranslation } from "l_i18n";
import { useQueryClient } from "@tanstack/react-query";

import ReturnButton from "../ui/ReturnButton";
import CheckDrawButton from "../ui/CheckDrawButton";
import { useToast } from "../ui/toast-tsx";
import { parseEmployeesExcel, type EmployeesPlan, type EmployeeMapping } from "../../utils/excel";
import { api } from "../../lib/api";

type Stage = "idle" | "preview" | "importing" | "done";

function normalizeName(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

interface ImportResult {
  employeesCreated: number;
  employeesUpdated: number;
  employeesSkipped: number;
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

const PersonnelImporter: React.FC<{ onComplete?: () => void; columnMapping?: Partial<EmployeeMapping> }> = ({ onComplete, columnMapping }) => {
  const { t } = useTranslation("dataImport");
  const queryClient = useQueryClient();
  const [stage, setStage] = useState<Stage>("idle");
  const toast = useToast();
  const [plan, setPlan] = useState<EmployeesPlan | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setParseError(null);
    try {
      const parsed = await parseEmployeesExcel(file, columnMapping);
      if (parsed.rows.length === 0) {
        setParseError(t("noDataDetected").replace("{type}", t("personnel").toLowerCase()));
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
      let skipped = 0;

      const existingEmployees = await api.employees.list();
      const existingById  = new Map(existingEmployees.map(e => [e.id!, e]));
      const existingByName = new Map(existingEmployees.map(e => [e.name.toLowerCase().trim(), e]));

      const departments = await api.departments.list();
      departments.sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));
      const deptNameMap = new Map(departments.map(d => [d.name.toLowerCase().trim(), d.id]));
      const deptIdSet = new Set(departments.map(d => Number(d.id)));
      const deptByIndex = new Map(departments.map((d, i) => [i + 1, Number(d.id)]));

      for (let i = 0; i < plan.rows.length; i++) {
        const row = plan.rows[i];
        setProgressLabel(t("importingLabel").replace("{name}", row.name));

        try {
          // Match by ID first, then by name
          const existing = (row.id ? existingById.get(row.id) : undefined)
            ?? existingByName.get(row.name.toLowerCase().trim());

          let resolvedDeptId: number | undefined;
          if (row.department_id !== undefined && row.department_id !== null && String(row.department_id) !== "") {
            const numId = Number(row.department_id);
            if (!isNaN(numId)) {
              resolvedDeptId = deptIdSet.has(numId) ? numId : deptByIndex.get(numId);
            }
          }
          if (!resolvedDeptId) {
            const lookup = (row.direction_raw || String(row.department_id || "")).toLowerCase().trim();
            if (lookup) {
              const match = deptNameMap.get(lookup);
              if (match) {
                resolvedDeptId = Number(match);
              } else {
                // Department doesn't exist — create it and cache for subsequent rows
                const created = await api.departments.create({ name: row.direction_raw || String(row.department_id) });
                resolvedDeptId = Number(created.id);
                deptNameMap.set(lookup, created.id);
              }
            }
          }

          if (existing) {
            await api.employees.update(existing.id!, {
              ...existing,
              name: row.name,
              speciality: row.speciality ?? existing.speciality,
              grade: row.grade,
              department_id: resolvedDeptId ?? existing.department_id,
              sub_department: row.sub_department ?? existing.sub_department,
              ate_status: row.ate_status,
              is_active: row.is_active,
              start_date: row.start_date ?? existing.start_date,
              metadata: {
                ...existing.metadata,
                ...row.metadata,
              },
            });
            updated++;
          } else {
            await api.employees.create({
              ...(row.id ? { id: row.id } : {}),
              name: row.name,
              speciality: row.speciality,
              grade: row.grade,
              department_id: resolvedDeptId,
              sub_department: row.sub_department,
              ate_status: row.ate_status,
              is_active: row.is_active,
              start_date: row.start_date,
              metadata: row.metadata,
            } as any);
            created++;
          }
        } catch (err) {
          errors.push(`Ligne ${row.row} (${row.name}) : ${err instanceof Error ? err.message : "Erreur"}`);
        }
        setProgress(Math.round(((i + 1) / plan.rows.length) * 100));
      }

      setResult({
        employeesCreated: created,
        employeesUpdated: updated,
        employeesSkipped: skipped,
        errors,
      });
      setStage("done");
      await queryClient.invalidateQueries({ queryKey: ["employees"] });
      await queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success(t("importComplete"), { description: t("addedCount").replace("{count}", String(created)) + ", " + t("skippedCount").replace("{count}", String(skipped)) });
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
      <div
        style={{
          padding: "24px 32px",
          borderBottom: `1px solid ${T.border}`,
          background: "rgba(24,22,15,0.02)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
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
            <Users size={20} />
          </div>
          <div>
            <h3
              style={{
                margin: 0,
                fontFamily: "Instrument Serif",
                fontSize: 24,
                fontWeight: 400,
              }}
            >
              {t("importPersonnel")}
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: T.muted }}>
              {t("updateDatabaseDesc")}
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
                <UserPlus size={32} />
              </div>
              <h4 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>
                {t("dragDropFile")}
              </h4>
              <p style={{ margin: 0, fontSize: 14, color: T.muted }}>
                {t("fileSupportDesc")}
              </p>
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
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div style={{ padding: 16, border: `1px solid ${T.border}`, borderRadius: 12 }}>
                <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", fontWeight: 700 }}>{t("totalRows")}</div>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{plan.rows.length}</div>
              </div>
              <div style={{ padding: 16, border: `1px solid ${T.border}`, borderRadius: 12 }}>
                <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", fontWeight: 700 }}>{t("validRows").replace("{type}", t("personnel"))}</div>
                <div style={{ fontSize: 20, fontWeight: 600, color: T.success }}>
                  {plan.rows.filter(r => r.errors.length === 0).length}
                </div>
              </div>
              <div style={{ padding: 16, border: `1px solid ${T.border}`, borderRadius: 12 }}>
                <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", fontWeight: 700 }}>{t("detectedErrors")}</div>
                <div style={{ fontSize: 20, fontWeight: 600, color: T.error }}>
                  {plan.rows.filter(r => r.errors.length > 0).length}
                </div>
              </div>
            </div>

            <div style={{ maxHeight: 300, overflow: "auto", border: `1px solid ${T.border}`, borderRadius: 12 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead style={{ background: "rgba(0,0,0,0.02)", position: "sticky", top: 0 }}>
                  <tr>
                    <th style={{ textAlign: "left", padding: 12, borderBottom: `1px solid ${T.border}`, color: T.muted, fontSize: 11 }}>{t("idField")}</th>
                    <th style={{ textAlign: "left", padding: 12, borderBottom: `1px solid ${T.border}` }}>{t("nameField")}</th>
                    <th style={{ textAlign: "left", padding: 12, borderBottom: `1px solid ${T.border}` }}>{t("gradeField")}</th>
                    <th style={{ textAlign: "left", padding: 12, borderBottom: `1px solid ${T.border}` }}>{t("departmentIdField")}</th>
                    <th style={{ textAlign: "left", padding: 12, borderBottom: `1px solid ${T.border}` }}>{t("jobTitleField")}</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.rows.slice(0, 10).map((r, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${T.border}` }}>
                      <td style={{ padding: 12, color: T.muted, fontFamily: "monospace", fontSize: 12 }}>{r.id ?? "—"}</td>
                      <td style={{ padding: 12 }}>{r.name}</td>
                      <td style={{ padding: 12 }}><Badge variant="secondary">{r.grade}</Badge></td>
                      <td style={{ padding: 12, color: T.muted }}>{r.department_id ?? r.direction_raw ?? r.sub_department ?? "—"}</td>
                      <td style={{ padding: 12, color: T.muted }}>{r.metadata?.job_title || "—"}</td>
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
            <CheckCircle2 size={48} style={{ color: T.success, margin: "0 auto 16px" }} />
            <h4 style={{ fontSize: 20, fontWeight: 600 }}>{t("importComplete")}</h4>
            <div style={{ marginTop: 24, display: "flex", justifyContent: "center", gap: 32 }}>
              <div>
                <div style={{ fontSize: 24, fontWeight: 700, color: T.success }}>{result.employeesCreated}</div>
                <div style={{ fontSize: 12, color: T.muted }}>{t("created")}</div>
              </div>
              <div>
                <div style={{ fontSize: 24, fontWeight: 700, color: T.primary }}>{result.employeesUpdated}</div>
                <div style={{ fontSize: 12, color: T.muted }}>{t("updatedCount").split(" ")[1]}</div>
              </div>
              {result.employeesSkipped > 0 && (
                <div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: T.muted }}>{result.employeesSkipped}</div>
                  <div style={{ fontSize: 12, color: T.muted }}>{t("skippedCount").split(" ")[1]}</div>
                </div>
              )}
            </div>

            {result.errors.length > 0 && (
              <div style={{ marginTop: 32, textAlign: "left" }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: T.error, textTransform: "uppercase", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                  <AlertCircle size={14} /> {t("errorsCount").replace("{count}", String(result.errors.length))}
                </div>
                <div style={{ maxHeight: 150, overflowY: "auto", background: "rgba(239,68,68,0.05)", borderRadius: 12, padding: 16, fontSize: 12, color: T.error, border: `1px solid rgba(239,68,68,0.1)` }}>
                  {result.errors.map((err, i) => (
                    <div key={i} style={{ marginBottom: 4 }}>• {err}</div>
                  ))}
                </div>
              </div>
            )}
            <ReturnButton onClick={reset} label={t("finish")} style={{ marginTop: 32 }} />
          </div>
        )}
      </div>
    </Card>
  );
};

export default PersonnelImporter;
