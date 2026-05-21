import React, { useRef, useState } from "react";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Upload,
  Search,
  X,
  UserPlus,
} from "lucide-react";
import { Card } from "@hify/ui";
import { useTranslation } from "l_i18n";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import type { Employee, Department, Grade, AteStatus } from "@hify/shared";
import ReturnButton from "../ui/ReturnButton";
import CheckDrawButton from "../ui/CheckDrawButton";
import { useToast } from "../ui/toast-tsx";
import { parseTeachersExcel, type TeacherMapping } from "../../utils/excel";
import { api } from "../../lib/api";

type Stage = "idle" | "review" | "importing" | "done";

interface LinkRow {
  rowNum: number;
  name: string;
  employee: Employee | null;
  confidence: "exact" | "fuzzy" | "none";
  searchOpen: boolean;
  searchQuery: string;
}

interface ImportResult {
  linked: number;
  updated: number;
  skipped: number;
  errors: string[];
}

interface NewEmployeeForm {
  name: string;
  grade: Grade;
  speciality: string;
  department_id: string;
  sub_department: string;
  ate_status: AteStatus;
  start_date: string;
  birth_date: string;
  job_title: string;
  diploma: string;
}

const T = {
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  primary: "var(--primary)",
  border: "var(--border)",
  error: "#ef4444",
  success: "#22c55e",
  warning: "#f59e0b",
};

function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function autoMatch(
  name: string,
  employees: Employee[]
): { employee: Employee | null; confidence: "exact" | "fuzzy" | "none" } {
  const norm = normalizeForMatch(name);

  const exact = employees.find((e) => normalizeForMatch(e.name) === norm);
  if (exact) return { employee: exact, confidence: "exact" };

  const words = norm.split(" ").filter(Boolean);
  const fuzzy = employees.find((e) => {
    const en = normalizeForMatch(e.name);
    const eWords = en.split(" ").filter(Boolean);
    return (
      words.length > 0 &&
      (words.every((w) => en.includes(w)) || eWords.every((w) => norm.includes(w)))
    );
  });
  if (fuzzy) return { employee: fuzzy, confidence: "fuzzy" };

  return { employee: null, confidence: "none" };
}

// ── Main component ────────────────────────────────────────────────────────────

const TeachersImporter: React.FC<{
  onComplete?: () => void;
  columnMapping?: Partial<TeacherMapping>;
}> = ({ onComplete, columnMapping }) => {
  const { t } = useTranslation("dataImport");
  const qc = useQueryClient();
  const toast = useToast();

  const [stage, setStage] = useState<Stage>("idle");
  const [rows, setRows] = useState<LinkRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [createModalIdx, setCreateModalIdx] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: employees = [], isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  async function handleFile(file: File) {
    setParseError(null);
    try {
      const parsed = await parseTeachersExcel(file, columnMapping);
      if (parsed.rows.length === 0) {
        setParseError(
          t("noDataDetected").replace("{type}", t("teachers").toLowerCase())
        );
        return;
      }

      const ateEmployees = employees.filter(e => e.ate_status !== "none");
      const linkRows: LinkRow[] = parsed.rows.map((r) => {
        const { employee, confidence } = autoMatch(r.name, ateEmployees);
        return {
          rowNum: r.row,
          name: r.name,
          employee,
          confidence,
          searchOpen: false,
          searchQuery: "",
        };
      });

      setRows(linkRows);
      setStage("review");

      // auto-open form for the first unmatched row
      const firstUnmatched = linkRows.findIndex((r) => r.employee === null);
      if (firstUnmatched !== -1) setCreateModalIdx(firstUnmatched);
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

  function updateRow(idx: number, patch: Partial<LinkRow>) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function selectEmployee(idx: number, emp: Employee) {
    updateRow(idx, { employee: emp, searchOpen: false, searchQuery: "" });
  }

  function openSearch(idx: number) {
    updateRow(idx, { searchOpen: true, searchQuery: rows[idx].name });
  }

  async function handleEmployeeCreated(emp: Employee) {
    if (createModalIdx === null) return;
    const updatedRows = rows.map((r, i) =>
      i === createModalIdx ? { ...r, employee: emp, confidence: "exact" as const } : r
    );
    setRows(updatedRows);
    await qc.invalidateQueries({ queryKey: ["employees"] });

    // auto-advance to the next unmatched row
    const next = updatedRows.findIndex((r, i) => i > createModalIdx && r.employee === null);
    setCreateModalIdx(next !== -1 ? next : null);
  }

  async function runImport() {
    setStage("importing");
    setProgress(0);
    const errors: string[] = [];
    let linked = 0;
    let updated = 0;
    let skipped = 0;

    try {
      const existingTeachers = await api.teachers.list();
      const byEmployeeId = new Map(
        existingTeachers.filter((t) => t.employee_id).map((t) => [t.employee_id!, t])
      );

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        setProgressLabel(row.name);

        if (!row.employee) {
          skipped++;
          setProgress(Math.round(((i + 1) / rows.length) * 100));
          continue;
        }

        try {
          const existing = byEmployeeId.get(row.employee.id!);
          if (existing) {
            await api.teachers.update(existing.id!, {
              ...existing,
              name: row.employee.name,
              employee_id: row.employee.id,
              is_external: false,
            });
            updated++;
          } else {
            await api.teachers.create({
              name: row.employee.name,
              employee_id: row.employee.id,
              is_external: false,
              is_active: true,
            });
            linked++;
          }
        } catch (err) {
          errors.push(
            `${row.name} : ${err instanceof Error ? err.message : "Erreur"}`
          );
        }

        setProgress(Math.round(((i + 1) / rows.length) * 100));
      }

      setResult({ linked, updated, skipped, errors });
      setStage("done");
      await qc.invalidateQueries({ queryKey: ["teachers"] });
      toast.success(t("importComplete"), {
        description: `${linked} créés, ${updated} mis à jour${skipped ? `, ${skipped} ignorés` : ""}`,
      });
      onComplete?.();
    } catch (err) {
      setParseError(
        `${t("criticalError")} : ${err instanceof Error ? err.message : String(err)}`
      );
      setStage("idle");
    }
  }

  function reset() {
    setStage("idle");
    setRows([]);
    setParseError(null);
    setProgress(0);
    setResult(null);
  }

  const linkedCount = rows.filter((r) => r.employee !== null).length;
  const unmatchedCount = rows.filter((r) => r.employee === null).length;
  const exactCount = rows.filter((r) => r.confidence === "exact" && r.employee).length;

  return (
    <>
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
              <UserCheck size={20} />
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
                {t("importTeachers")}
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: T.muted }}>
                Liez chaque formateur à son dossier employé
              </p>
            </div>
          </div>
        </div>

        <div style={{ padding: 32 }}>
          {/* ── IDLE ── */}
          {stage === "idle" && (
            <>
              <div
                style={{
                  border: `2px dashed ${dragOver ? T.primary : T.border}`,
                  borderRadius: 16,
                  padding: "60px 40px",
                  textAlign: "center",
                  cursor: loadingEmployees ? "not-allowed" : "pointer",
                  transition: "all 0.2s",
                  background: dragOver ? "rgba(24,22,15,0.02)" : "transparent",
                  opacity: loadingEmployees ? 0.6 : 1,
                }}
                onClick={() => !loadingEmployees && fileRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!loadingEmployees) setDragOver(true);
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
                  {loadingEmployees ? (
                    <Loader2 size={32} className="animate-spin" />
                  ) : (
                    <Upload size={32} />
                  )}
                </div>
                <h4 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>
                  {loadingEmployees ? "Chargement des employés…" : t("dragDropFile")}
                </h4>
                <p style={{ margin: "0 0 20px", fontSize: 14, color: T.muted }}>
                  {loadingEmployees
                    ? "Veuillez patienter"
                    : "Fichier Excel avec une colonne « Nom »"}
                </p>
                {!loadingEmployees && (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 12px",
                      borderRadius: 20,
                      background: "rgba(24,22,15,0.04)",
                      fontSize: 12,
                      color: T.muted,
                    }}
                  >
                    <UserCheck size={13} />
                    {employees.length} employés disponibles pour la liaison
                  </div>
                )}
              </div>
              {parseError && (
                <div
                  style={{
                    marginTop: 16,
                    color: T.error,
                    fontSize: 13,
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <AlertCircle size={16} /> {parseError}
                </div>
              )}
            </>
          )}

          {/* ── REVIEW ── */}
          {stage === "review" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                <StatBox label="Total" value={rows.length} />
                <StatBox label="Liés" value={linkedCount} color={T.success} />
                <StatBox
                  label="Non trouvés"
                  value={unmatchedCount}
                  color={unmatchedCount > 0 ? T.warning : T.muted}
                />
              </div>

              {unmatchedCount > 0 && (
                <div
                  style={{
                    padding: "10px 14px",
                    background: "rgba(245,158,11,0.08)",
                    border: `1px solid rgba(245,158,11,0.25)`,
                    borderRadius: 10,
                    fontSize: 13,
                    color: T.warning,
                    display: "flex",
                    gap: 8,
                    alignItems: "flex-start",
                  }}
                >
                  <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    {unmatchedCount} formateur{unmatchedCount > 1 ? "s" : ""} sans
                    correspondance — liez-les manuellement ou créez leur fiche employé.
                    Les non liés seront ignorés à l'importation.
                  </span>
                </div>
              )}

              <div
                style={{
                  border: `1px solid ${T.border}`,
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              >
                <div style={{ maxHeight: 420, overflowY: "auto" }}>
                  <table
                    style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}
                  >
                    <thead
                      style={{
                        background: "rgba(0,0,0,0.02)",
                        position: "sticky",
                        top: 0,
                        zIndex: 1,
                      }}
                    >
                      <tr>
                        {["Nom dans le fichier", "Employé lié", "Statut", ""].map((h) => (
                          <th
                            key={h}
                            style={{
                              textAlign: "left",
                              padding: "10px 14px",
                              borderBottom: `1px solid ${T.border}`,
                              color: T.muted,
                              fontSize: 11,
                              textTransform: "uppercase",
                              letterSpacing: "0.08em",
                              fontWeight: 700,
                            }}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, idx) => (
                        <LinkRowUI
                          key={idx}
                          row={row}
                          employees={employees}
                          onSelectEmployee={(emp) => selectEmployee(idx, emp)}
                          onOpenSearch={() => openSearch(idx)}
                          onSearchChange={(q) => updateRow(idx, { searchQuery: q })}
                          onCloseSearch={() =>
                            updateRow(idx, { searchOpen: false, searchQuery: "" })
                          }
                          onOpenCreateModal={() => setCreateModalIdx(idx)}
                          isLast={idx === rows.length - 1}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
                <ReturnButton onClick={reset} label={t("cancel")} />
                <CheckDrawButton
                  onClick={runImport}
                  label={
                    unmatchedCount > 0
                      ? `Importer (${unmatchedCount} ignoré${unmatchedCount > 1 ? "s" : ""})`
                      : "Lancer l'importation"
                  }
                />
              </div>
            </div>
          )}

          {/* ── IMPORTING ── */}
          {stage === "importing" && (
            <div style={{ textAlign: "center", padding: "40px 0" }}>
              <Loader2
                className="animate-spin"
                size={40}
                style={{ color: T.primary, margin: "0 auto 16px" }}
              />
              <p style={{ color: T.ink2, marginBottom: 12 }}>{progressLabel}</p>
              <div style={{ maxWidth: 300, margin: "0 auto" }}>
                <div
                  style={{
                    height: 6,
                    width: "100%",
                    background: "rgba(0,0,0,0.05)",
                    borderRadius: 3,
                    overflow: "hidden",
                    marginBottom: 8,
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${progress}%`,
                      background: T.primary,
                      transition: "width 0.2s",
                    }}
                  />
                </div>
                <div style={{ fontSize: 12, color: T.muted }}>{progress}% complété</div>
              </div>
            </div>
          )}

          {/* ── DONE ── */}
          {stage === "done" && result && (
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  background:
                    result.errors.length === 0
                      ? "rgba(34,197,94,0.1)"
                      : "rgba(239,68,68,0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 24px",
                }}
              >
                <CheckCircle2
                  size={32}
                  style={{ color: result.errors.length === 0 ? T.success : T.error }}
                />
              </div>
              <h4 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 20px" }}>
                Importation terminée
              </h4>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 32,
                  marginBottom: 24,
                }}
              >
                <div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: T.success }}>
                    {result.linked}
                  </div>
                  <div style={{ fontSize: 12, color: T.muted }}>Créés</div>
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: T.ink2 }}>
                    {result.updated}
                  </div>
                  <div style={{ fontSize: 12, color: T.muted }}>Mis à jour</div>
                </div>
                {result.skipped > 0 && (
                  <div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: T.warning }}>
                      {result.skipped}
                    </div>
                    <div style={{ fontSize: 12, color: T.muted }}>Ignorés</div>
                  </div>
                )}
              </div>

              {result.errors.length > 0 && (
                <div
                  style={{
                    textAlign: "left",
                    background: "rgba(239,68,68,0.05)",
                    padding: 16,
                    borderRadius: 12,
                    marginBottom: 24,
                    maxHeight: 160,
                    overflowY: "auto",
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
                    Erreurs
                  </div>
                  {result.errors.map((err, i) => (
                    <div key={i} style={{ fontSize: 12, color: T.error, marginBottom: 4 }}>
                      • {err}
                    </div>
                  ))}
                </div>
              )}

              <ReturnButton onClick={reset} label={t("importAnotherFile")} />
            </div>
          )}
        </div>
      </Card>

      {/* ── Employee creation modal ── */}
      {createModalIdx !== null && (
        <NewEmployeeModal
          initialName={rows[createModalIdx]?.name ?? ""}
          onCancel={() => setCreateModalIdx(null)}
          onCreated={handleEmployeeCreated}
        />
      )}
    </>
  );
};

// ── NewEmployeeModal ──────────────────────────────────────────────────────────

const NewEmployeeModal: React.FC<{
  initialName: string;
  onCancel: () => void;
  onCreated: (emp: Employee) => void;
}> = ({ initialName, onCancel, onCreated }) => {
  const [form, setForm] = useState<NewEmployeeForm>({
    name: initialName,
    grade: "cadre",
    speciality: "",
    department_id: "",
    sub_department: "",
    ate_status: "none",
    start_date: "",
    birth_date: "",
    job_title: "",
    diploma: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const set = (k: keyof NewEmployeeForm, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  async function handleSave() {
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const payload: Omit<Employee, "id"> = {
        name: form.name.trim(),
        grade: form.grade,
        ate_status: form.ate_status,
        is_active: true,
        speciality: form.speciality.trim() || undefined,
        department_id: form.department_id ? Number(form.department_id) : undefined,
        sub_department: form.sub_department.trim() || undefined,
        start_date: form.start_date || undefined,
        metadata: {
          birth_date: form.birth_date || undefined,
          job_title: form.job_title.trim() || undefined,
          diploma: form.diploma.trim() || undefined,
        },
      };
      const created = await api.employees.create(payload);
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
      setSaving(false);
    }
  }

  const labelStyle: React.CSSProperties = {
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: T.muted,
    marginBottom: 6,
    display: "block",
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "8px 12px",
    border: `1px solid ${T.border}`,
    borderRadius: 8,
    fontSize: 14,
    outline: "none",
    background: "transparent",
    color: T.ink,
    boxSizing: "border-box",
  };

  const selectStyle: React.CSSProperties = { ...inputStyle, cursor: "pointer" };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      {/* Backdrop */}
      <div
        onClick={onCancel}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.45)",
          backdropFilter: "blur(6px)",
        }}
      />

      {/* Panel */}
      <div
        style={{
          position: "relative",
          background: "var(--bg-card, #fff)",
          borderRadius: 20,
          boxShadow: "0 40px 80px rgba(0,0,0,0.25)",
          width: "100%",
          maxWidth: 560,
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: `1px solid ${T.border}`,
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: `${T.success}18`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: T.success,
            }}
          >
            <UserPlus size={18} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Nouvelle fiche employé</div>
            <div style={{ fontSize: 12, color: T.muted }}>
              Complétez les informations avant de créer le dossier
            </div>
          </div>
          <button
            onClick={onCancel}
            style={{
              border: "none",
              background: "none",
              cursor: "pointer",
              color: T.muted,
              padding: 4,
              display: "flex",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: 24, overflowY: "auto", flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Name */}
            <div>
              <label style={labelStyle}>Nom complet *</label>
              <input
                style={inputStyle}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                autoFocus
              />
            </div>

            {/* Grade + Job title */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={labelStyle}>Grade *</label>
                <select
                  style={selectStyle}
                  value={form.grade}
                  onChange={(e) => set("grade", e.target.value)}
                >
                  <option value="cadre">Cadre</option>
                  <option value="maitrise">Maîtrise</option>
                  <option value="execution">Exécution</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Poste de travail</label>
                <input
                  style={inputStyle}
                  value={form.job_title}
                  onChange={(e) => set("job_title", e.target.value)}
                  placeholder="Ex : Technicien aviation"
                />
              </div>
            </div>

            {/* Speciality */}
            <div>
              <label style={labelStyle}>Spécialité</label>
              <input
                style={inputStyle}
                value={form.speciality}
                onChange={(e) => set("speciality", e.target.value)}
                placeholder="Ex : Maintenance aéronef"
              />
            </div>

            {/* Department + Sub-department */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={labelStyle}>Direction</label>
                <select
                  style={selectStyle}
                  value={form.department_id}
                  onChange={(e) => set("department_id", e.target.value)}
                >
                  <option value="">— Aucune —</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Département</label>
                <input
                  style={inputStyle}
                  value={form.sub_department}
                  onChange={(e) => set("sub_department", e.target.value)}
                  placeholder="Ex : Maintenance"
                />
              </div>
            </div>

            {/* Dates */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={labelStyle}>Date d'entrée</label>
                <input
                  type="date"
                  style={inputStyle}
                  value={form.start_date}
                  onChange={(e) => set("start_date", e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Date de naissance</label>
                <input
                  type="date"
                  style={inputStyle}
                  value={form.birth_date}
                  onChange={(e) => set("birth_date", e.target.value)}
                />
              </div>
            </div>

            {/* ATE status */}
            <div>
              <label style={labelStyle}>Statut ATE</label>
              <select
                style={selectStyle}
                value={form.ate_status}
                onChange={(e) => set("ate_status", e.target.value as AteStatus)}
              >
                <option value="none">Aucun</option>
                <option value="active">Actif</option>
                <option value="inactive">Inactif</option>
              </select>
            </div>

            {/* Diploma */}
            <div>
              <label style={labelStyle}>Diplôme</label>
              <input
                style={inputStyle}
                value={form.diploma}
                onChange={(e) => set("diploma", e.target.value)}
                placeholder="Ex : Licence en aéronautique"
              />
            </div>

            {error && (
              <div
                style={{
                  color: T.error,
                  fontSize: 13,
                  display: "flex",
                  gap: 6,
                  alignItems: "center",
                }}
              >
                <AlertCircle size={14} /> {error}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "16px 24px",
            borderTop: `1px solid ${T.border}`,
            display: "flex",
            gap: 10,
            justifyContent: "flex-end",
            flexShrink: 0,
          }}
        >
          <button
            onClick={onCancel}
            style={{
              padding: "8px 20px",
              borderRadius: 8,
              border: `1px solid ${T.border}`,
              background: "none",
              fontSize: 13,
              cursor: "pointer",
              color: T.ink2,
            }}
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !form.name.trim()}
            style={{
              padding: "8px 20px",
              borderRadius: 8,
              border: "none",
              background: saving || !form.name.trim() ? "rgba(0,0,0,0.1)" : T.success,
              color: saving || !form.name.trim() ? T.muted : "#fff",
              fontSize: 13,
              fontWeight: 600,
              cursor: saving || !form.name.trim() ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Créer et lier
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Shared sub-components ─────────────────────────────────────────────────────

const StatBox: React.FC<{ label: string; value: number; color?: string }> = ({
  label,
  value,
  color,
}) => (
  <div
    style={{
      padding: "12px 14px",
      border: `1px solid ${T.border}`,
      borderRadius: 10,
    }}
  >
    <div
      style={{
        fontSize: 10,
        color: T.muted,
        textTransform: "uppercase",
        fontWeight: 700,
        marginBottom: 4,
        letterSpacing: "0.08em",
      }}
    >
      {label}
    </div>
    <div style={{ fontSize: 20, fontWeight: 700, color: color ?? T.ink }}>{value}</div>
  </div>
);

interface LinkRowUIProps {
  row: LinkRow;
  employees: Employee[];
  onSelectEmployee: (emp: Employee) => void;
  onOpenSearch: () => void;
  onSearchChange: (q: string) => void;
  onCloseSearch: () => void;
  onOpenCreateModal: () => void;
  isLast: boolean;
}

const LinkRowUI: React.FC<LinkRowUIProps> = ({
  row,
  employees,
  onSelectEmployee,
  onOpenSearch,
  onSearchChange,
  onCloseSearch,
  onOpenCreateModal,
  isLast,
}) => {
  const filtered = row.searchOpen
    ? employees
        .filter((e) =>
          e.ate_status !== "none" &&
          normalizeForMatch(e.name).includes(normalizeForMatch(row.searchQuery))
        )
        .slice(0, 8)
    : [];

  const statusBadge = () => {
    if (!row.employee) {
      return (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            padding: "2px 8px",
            borderRadius: 6,
            background: "rgba(245,158,11,0.1)",
            color: T.warning,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          <AlertCircle size={11} /> Non trouvé
        </span>
      );
    }
    if (row.confidence === "exact") {
      return (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            padding: "2px 8px",
            borderRadius: 6,
            background: "rgba(34,197,94,0.1)",
            color: T.success,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          <CheckCircle2 size={11} /> Exact
        </span>
      );
    }
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          padding: "2px 8px",
          borderRadius: 6,
          background: "rgba(59,130,246,0.1)",
          color: "#3b82f6",
          fontSize: 11,
          fontWeight: 700,
        }}
      >
        <CheckCircle2 size={11} /> Lié
      </span>
    );
  };

  return (
    <tr style={{ borderBottom: isLast ? "none" : `1px solid ${T.border}` }}>
      <td style={{ padding: "10px 14px", fontWeight: 500 }}>{row.name}</td>

      <td style={{ padding: "10px 14px", position: "relative", minWidth: 220 }}>
        {row.searchOpen ? (
          <div style={{ position: "relative" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                border: `1px solid ${T.primary}`,
                borderRadius: 8,
                padding: "4px 8px",
              }}
            >
              <Search size={13} style={{ color: T.muted, flexShrink: 0 }} />
              <input
                autoFocus
                value={row.searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Rechercher un employé…"
                style={{
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  fontSize: 13,
                  flex: 1,
                  color: T.ink,
                }}
              />
              <button
                onClick={onCloseSearch}
                style={{
                  border: "none",
                  background: "none",
                  cursor: "pointer",
                  color: T.muted,
                  padding: 0,
                  display: "flex",
                }}
              >
                <X size={13} />
              </button>
            </div>
            {filtered.length > 0 && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 4px)",
                  left: 0,
                  right: 0,
                  background: "var(--bg-card, #fff)",
                  border: `1px solid ${T.border}`,
                  borderRadius: 8,
                  boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
                  zIndex: 20,
                  overflow: "hidden",
                }}
              >
                {filtered.map((emp) => (
                  <button
                    key={emp.id}
                    onClick={() => onSelectEmployee(emp)}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "8px 12px",
                      background: "none",
                      border: "none",
                      borderBottom: `1px solid ${T.border}`,
                      cursor: "pointer",
                      fontSize: 13,
                      color: T.ink,
                    }}
                    onMouseEnter={(e) =>
                      ((e.currentTarget as HTMLElement).style.background =
                        "rgba(0,0,0,0.03)")
                    }
                    onMouseLeave={(e) =>
                      ((e.currentTarget as HTMLElement).style.background = "none")
                    }
                  >
                    <span style={{ fontWeight: 500 }}>{emp.name}</span>
                    {emp.grade && (
                      <span style={{ marginLeft: 8, fontSize: 11, color: T.muted }}>
                        {emp.grade}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
            {filtered.length === 0 && row.searchQuery.length > 1 && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 4px)",
                  left: 0,
                  right: 0,
                  background: "var(--bg-card, #fff)",
                  border: `1px solid ${T.border}`,
                  borderRadius: 8,
                  padding: "10px 12px",
                  fontSize: 12,
                  color: T.muted,
                  zIndex: 20,
                }}
              >
                Aucun employé trouvé
              </div>
            )}
          </div>
        ) : row.employee ? (
          <span style={{ fontWeight: 500 }}>{row.employee.name}</span>
        ) : (
          <span style={{ color: T.muted, fontStyle: "italic", fontSize: 13 }}>
            Non lié
          </span>
        )}
      </td>

      <td style={{ padding: "10px 14px" }}>{statusBadge()}</td>

      <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>
        {!row.searchOpen && (
          <div style={{ display: "flex", gap: 6 }}>
            <ActionBtn
              icon={<Search size={11} />}
              label={row.employee ? "Changer" : "Rechercher"}
              onClick={onOpenSearch}
              color={T.primary}
            />
            {!row.employee && (
              <ActionBtn
                icon={<UserPlus size={11} />}
                label="Créer l'employé"
                onClick={onOpenCreateModal}
                color={T.success}
              />
            )}
          </div>
        )}
      </td>
    </tr>
  );
};

const ActionBtn: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  color: string;
}> = ({ icon, label, onClick, color }) => (
  <button
    onClick={onClick}
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
      padding: "3px 8px",
      borderRadius: 6,
      border: `1px solid ${color}33`,
      background: `${color}0d`,
      color,
      fontSize: 11,
      fontWeight: 600,
      cursor: "pointer",
    }}
  >
    {icon}
    {label}
  </button>
);

export default TeachersImporter;
