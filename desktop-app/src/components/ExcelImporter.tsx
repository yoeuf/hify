import React, { useState, useRef } from "react";
import { parseExcelFile, downloadTemplate, type ParsedRow } from "../utils/excel";

export interface ColumnDef {
  key: string;
  header: string;
  required?: boolean;
  type: "text" | "number" | "boolean" | "date" | "enum";
  enumValues?: string[];
}

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

interface ExcelImporterProps {
  entityName: string;
  icon: string;
  columns: ColumnDef[];
  createFn: (data: Record<string, unknown>) => Promise<unknown>;
  onSuccess?: () => void;
}

type Stage = "idle" | "preview" | "importing" | "done";

interface ValidatedRow {
  data: Record<string, unknown>;
  errors: string[];
}

function castValue(raw: unknown, col: ColumnDef): unknown {
  if (raw === null || raw === undefined || raw === "") return undefined;
  const str = String(raw).trim();
  switch (col.type) {
    case "number": {
      const n = Number(str);
      return isNaN(n) ? undefined : n;
    }
    case "boolean":
      return ["true", "1", "yes", "oui"].includes(str.toLowerCase());
    case "enum":
      return str.toLowerCase();
    default:
      return str;
  }
}

function validateRows(rows: ParsedRow[], columns: ColumnDef[]): ValidatedRow[] {
  const headerMap: Record<string, ColumnDef> = {};
  for (const col of columns) {
    headerMap[col.header.toLowerCase()] = col;
  }

  return rows.map((row, i) => {
    const data: Record<string, unknown> = {};
    const errors: string[] = [];

    for (const col of columns) {
      const rawKey = Object.keys(row).find(
        (k) => k.trim().toLowerCase() === col.header.toLowerCase()
      );
      const raw = rawKey ? row[rawKey] : undefined;
      const value = castValue(raw, col);

      if (col.required && (value === undefined || value === null || value === "")) {
        errors.push(`Row ${i + 2}: "${col.header}" is required`);
        continue;
      }

      if (col.type === "enum" && col.enumValues && value !== undefined) {
        if (!col.enumValues.includes(value as string)) {
          errors.push(
            `Row ${i + 2}: "${col.header}" must be one of: ${col.enumValues.join(", ")}`
          );
          continue;
        }
      }

      if (value !== undefined) data[col.key] = value;
    }

    return { data, errors };
  });
}

const ExcelImporter: React.FC<ExcelImporterProps> = ({
  entityName,
  icon,
  columns,
  createFn,
  onSuccess,
}) => {
  const [stage, setStage] = useState<Stage>("idle");
  const [validated, setValidated] = useState<ValidatedRow[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const templateHeaders = columns.map((c) => c.header);

  async function handleFile(file: File) {
    setParseError(null);
    try {
      const rows = await parseExcelFile(file);
      if (rows.length === 0) {
        setParseError("The file is empty — no data rows found.");
        return;
      }
      const vRows = validateRows(rows, columns);
      setValidated(vRows);
      setStage("preview");
    } catch (err) {
      setParseError(`Failed to parse file: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  async function runImport() {
    const valid = validated.filter((r) => r.errors.length === 0);
    setStage("importing");
    setProgress(0);
    const errors: string[] = [];
    let success = 0;

    for (let i = 0; i < valid.length; i++) {
      try {
        await createFn(valid[i].data);
        success++;
      } catch (err) {
        errors.push(`Row ${i + 1}: ${err instanceof Error ? err.message : "Unknown error"}`);
      }
      setProgress(Math.round(((i + 1) / valid.length) * 100));
    }

    setResult({ success, failed: errors.length, errors });
    setStage("done");
    if (success > 0) onSuccess?.();
  }

  function reset() {
    setStage("idle");
    setValidated([]);
    setResult(null);
    setProgress(0);
    setParseError(null);
  }

  const validCount = validated.filter((r) => r.errors.length === 0).length;
  const invalidCount = validated.filter((r) => r.errors.length > 0).length;
  const allErrors = validated.flatMap((r) => r.errors);

  return (
    <div className="excel-importer">
      <div className="importer-header">
        <span className="importer-icon">{icon}</span>
        <div>
          <div className="importer-title">Import {entityName}</div>
          <div className="importer-subtitle">.xlsx / .xls files</div>
        </div>
        <button
          className="btn-secondary"
          style={{ marginLeft: "auto" }}
          onClick={() => downloadTemplate(`${entityName.toLowerCase()}_template.xlsx`, templateHeaders)}
        >
          ⬇ Template
        </button>
      </div>

      {stage === "idle" && (
        <>
          <div
            className={`drop-zone${dragOver ? " drag-over" : ""}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            <div className="drop-zone-icon">📂</div>
            <div className="drop-zone-text">Drop your Excel file here or click to browse</div>
            <div className="drop-zone-hint">Supports .xlsx and .xls</div>
          </div>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={onFileChange} />
          {parseError && <div className="import-error">{parseError}</div>}
          <div className="importer-columns">
            <div className="importer-columns-label">Expected columns:</div>
            <div className="importer-columns-list">
              {columns.map((c) => (
                <span key={c.key} className={`col-badge${c.required ? " required" : ""}`}>
                  {c.header}
                  {c.required && <span className="col-required">*</span>}
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      {stage === "preview" && (
        <div className="import-preview">
          <div className="preview-summary">
            <span className="summary-valid">✓ {validCount} valid</span>
            {invalidCount > 0 && <span className="summary-invalid">✗ {invalidCount} invalid</span>}
          </div>
          {allErrors.length > 0 && (
            <div className="preview-errors">
              <div className="preview-errors-title">Validation issues (these rows will be skipped):</div>
              <ul className="preview-errors-list">
                {allErrors.slice(0, 10).map((e, i) => <li key={i}>{e}</li>)}
                {allErrors.length > 10 && <li>… and {allErrors.length - 10} more</li>}
              </ul>
            </div>
          )}
          <div className="preview-table-wrap">
            <table className="data-table preview-table">
              <thead>
                <tr>
                  <th>#</th>
                  {columns.map((c) => <th key={c.key}>{c.header}</th>)}
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {validated.slice(0, 8).map((row, i) => (
                  <tr key={i} className={row.errors.length > 0 ? "row-invalid" : ""}>
                    <td>{i + 1}</td>
                    {columns.map((c) => (
                      <td key={c.key}>{String(row.data[c.key] ?? "—")}</td>
                    ))}
                    <td>
                      {row.errors.length === 0
                        ? <span className="status-ok">✓</span>
                        : <span className="status-err" title={row.errors.join("\n")}>✗</span>}
                    </td>
                  </tr>
                ))}
                {validated.length > 8 && (
                  <tr><td colSpan={columns.length + 2} style={{ textAlign: "center", color: "var(--text-muted)" }}>
                    … {validated.length - 8} more rows
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="preview-actions">
            <button className="btn-secondary" onClick={reset}>Cancel</button>
            <button className="btn-primary" onClick={runImport} disabled={validCount === 0}>
              Import {validCount} records
            </button>
          </div>
        </div>
      )}

      {stage === "importing" && (
        <div className="import-progress">
          <div className="progress-label">Importing… {progress}%</div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {stage === "done" && result && (
        <div className="import-done">
          <div className="done-stats">
            <span className="done-success">✓ {result.success} imported</span>
            {result.failed > 0 && <span className="done-failed">✗ {result.failed} failed</span>}
          </div>
          {result.errors.length > 0 && (
            <div className="preview-errors">
              <div className="preview-errors-title">Import errors:</div>
              <ul className="preview-errors-list">
                {result.errors.slice(0, 8).map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            </div>
          )}
          <button className="btn-secondary" onClick={reset} style={{ marginTop: 12 }}>
            Import another file
          </button>
        </div>
      )}
    </div>
  );
};

export default ExcelImporter;
