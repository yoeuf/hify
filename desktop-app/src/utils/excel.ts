import * as XLSX from "xlsx";

export interface ParsedRow {
  [key: string]: unknown;
}

export function parseExcelFile(file: File): Promise<ParsedRow[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array", cellDates: true });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<ParsedRow>(sheet, { defval: null, raw: false });
        resolve(rows);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsArrayBuffer(file);
  });
}

// Title-case a free-form direction name, keeping short number-suffixed tokens
// uppercase (e.g. "co2" -> "CO2", "saf" -> "SAF").
function prettifyDirectionName(s: string): string {
  return s
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((w) => {
      if (!w) return w;
      if (/^[a-z]{2,4}\d+$/i.test(w) || /^[a-z]{2,4}$/i.test(w) && w === w.toUpperCase()) {
        return w.toUpperCase();
      }
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(" ");
}

export interface EmployeeRow {
  row: number;
  name: string;
  speciality?: string;
  grade: "cadre" | "maitrise" | "execution";
  department_id?: number;
  direction_raw?: string;
  sub_department?: string;
  ate_status: "none" | "active" | "inactive";
  is_active: boolean;
  start_date?: string; // YYYY-MM-DD
  metadata?: {
    job_title?: string;
    birth_date?: string;
    diploma?: string;
    diploma_date?: string;
  };
  errors: string[];
}

export interface EmployeesPlan {
  rows: EmployeeRow[];
  totalRows: number;
}

function parseEmployeeGrade(raw: unknown): "cadre" | "maitrise" | "execution" {
  const s = String(raw ?? "").trim().toLowerCase();
  if (s === "c" || s === "cadre") return "cadre";
  if (s === "m" || s === "maitrise" || s === "maîtrise") return "maitrise";
  if (s === "e" || s === "execution" || s === "exécution") return "execution";
  return "execution";
}

function parseYesNo(raw: unknown): boolean | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const s = String(raw).trim().toLowerCase();
  if (["yes", "y", "oui", "true", "1"].includes(s)) return true;
  if (["no", "n", "non", "false", "0"].includes(s)) return false;
  return null;
}

function parseDateFlexible(raw: unknown): string | undefined {
  if (raw === null || raw === undefined || raw === "") return undefined;
  const s = String(raw).trim();
  // DD/MM/YYYY or DD-MM-YYYY
  const m1 = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m1) {
    const [, d, m, y] = m1;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  // YYYY-MM-DD already
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const date = new Date(s);
  if (!isNaN(date.getTime())) {
    return date.toISOString().slice(0, 10);
  }
  return undefined;
}

// Parses a "Personnel" workbook (e.g. personnel_360_updated.xlsx) with columns:
//   A Nom Complet | B Spécialité | C Rang (M/E/C) | D ID Direction |
//   E ATE (yes/—) | F Actif (yes/—) | G Date d'Entrée (DD/MM/YYYY) |
//   H Poste de Travail | I Date de Naissance | J ID Département |
//   K Diplôme | L Date du Diplôme
// Returns one EmployeeRow per data line with per-row validation errors.
export function parseEmployeesExcel(file: File): Promise<EmployeesPlan> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array", cellDates: true });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const ref = sheet["!ref"];
        if (!ref) {
          resolve({ rows: [], totalRows: 0 });
          return;
        }
        const range = XLSX.utils.decode_range(ref);

        const cellText = (addr: string): string | null => {
          const c = (sheet as Record<string, XLSX.CellObject>)[addr];
          if (!c) return null;
          const v = c.w ?? (c.v !== undefined && c.v !== null ? String(c.v) : null);
          return v ? String(v).trim() : null;
        };

        // Locate header row (first row where col A is a text cell).
        let headerRow = range.s.r;
        for (let r = range.s.r; r <= range.e.r; r++) {
          const a = cellText(`A${r + 1}`);
          if (a && (/nom/i.test(a) || /prénom/i.test(a))) {
            headerRow = r;
            break;
          }
        }

        const rows: EmployeeRow[] = [];

        for (let r = headerRow + 1; r <= range.e.r; r++) {
          const rowNum = r + 1;
          const nameRaw = cellText(`A${rowNum}`);
          if (!nameRaw) continue;

          const errors: string[] = [];
          const name = nameRaw.trim();
          if (!name) {
            continue;
          }

          const speciality = cellText(`B${rowNum}`) || undefined;
          const grade = parseEmployeeGrade(cellText(`C${rowNum}`));

          const deptRaw = cellText(`D${rowNum}`);
          let department_id: number | undefined;
          let direction_raw: string | undefined;
          if (deptRaw) {
            const n = Number(deptRaw);
            if (Number.isFinite(n) && n > 0) {
              department_id = n;
            } else {
              direction_raw = deptRaw;
            }
          }

          const ateBool = parseYesNo(cellText(`E${rowNum}`));
          const ate_status: "none" | "active" | "inactive" =
            ateBool === true ? (department_id ? "inactive" : "active") : "none";

          const activeBool = parseYesNo(cellText(`F${rowNum}`));
          const is_active = activeBool ?? true;

          const start_date = parseDateFlexible(cellText(`G${rowNum}`));
          
          const sub_department = cellText(`J${rowNum}`) || undefined;

          const metadata = {
            job_title: cellText(`H${rowNum}`) || undefined,
            birth_date: parseDateFlexible(cellText(`I${rowNum}`)),
            diploma: cellText(`K${rowNum}`) || undefined,
            diploma_date: parseDateFlexible(cellText(`L${rowNum}`)),
          };

          rows.push({
            row: rowNum,
            name,
            speciality,
            grade,
            department_id,
            direction_raw,
            sub_department,
            ate_status,
            is_active,
            start_date,
            metadata,
            errors,
          });
        }

        resolve({ rows, totalRows: rows.length });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsArrayBuffer(file);
  });
}

export interface PlanFormationRow {
  title: string;
  location?: string;
  duration_days: number;
  category: "specific" | "common";
  row: number; // 1-indexed source row for error reporting
  quota_cadre: number;
  quota_maitrise: number;
  quota_execution: number;
  budget_da?: number; // total cost in DA (column O of the template)
}

export interface PlanFormation {
  departmentName: string | null;
  year: number | null;
  formations: PlanFormationRow[];
  warnings: string[];
}

// Parses a "Budget Annuel de Formation" workbook (e.g.
// Dir1_Sous-Direction_Gestion_Carburant_CO2.xlsx). Extracts:
//  - the sous-direction name (from the `DIRECTION CONCERNEE : …` row)
//  - the fiscal year (from `EXERCICE YYYY`)
//  - each training line grouped by section ("FORMATION SPECIFIQUE" vs
//    "FORMATION COMMUNE"), with title / location / duration.
export function parseFormationPlan(file: File): Promise<PlanFormation> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array", cellDates: true });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const ref = sheet["!ref"];
        if (!ref) {
          resolve({ departmentName: null, year: null, formations: [], warnings: ["Feuille vide."] });
          return;
        }
        const range = XLSX.utils.decode_range(ref);

        const cellText = (addr: string): string | null => {
          const c = (sheet as Record<string, XLSX.CellObject>)[addr];
          if (!c) return null;
          const v = c.w ?? (c.v !== undefined && c.v !== null ? String(c.v) : null);
          return v ? String(v).trim() : null;
        };
        const cellNumber = (addr: string): number | null => {
          const c = (sheet as Record<string, XLSX.CellObject>)[addr];
          if (!c || c.v === undefined || c.v === null || c.v === "") return null;
          const n = typeof c.v === "number" ? c.v : Number(String(c.v).replace(/\s/g, "").replace(",", "."));
          return Number.isFinite(n) ? n : null;
        };

        let departmentName: string | null = null;
        let year: number | null = null;
        let currentCategory: "specific" | "common" | null = null;
        const formations: PlanFormationRow[] = [];
        const warnings: string[] = [];

        const skipTitles = new Set([
          "nature & spécialité",
          "nature et spécialité",
          "total",
          "effectif",
          "lieu",
          "durée",
          "durée jrs",
        ]);

        for (let r = range.s.r; r <= range.e.r; r++) {
          const rowNum = r + 1;

          // Scan every cell in this row for headline patterns
          for (let c = range.s.c; c <= range.e.c; c++) {
            const addr = XLSX.utils.encode_cell({ r, c });
            const txt = cellText(addr);
            if (!txt) continue;
            const flat = txt.replace(/\s+/g, " ").trim();

            const deptMatch = flat.match(/DIRECTION\s+CONCERN[ÉE]E\s*:\s*(.+)/i);
            if (deptMatch) {
              const name = prettifyDirectionName(deptMatch[1].trim());
              if (name) departmentName = name;
            }

            const yearMatch = flat.match(/EXERCICE\s+(\d{4})/i);
            if (yearMatch) year = Number(yearMatch[1]);

            if (/FORMATION\s+SPECIFIQUE/i.test(flat) || /^SPECIFIQUE$/i.test(flat)) {
              currentCategory = "specific";
            }
            if (/FORMATION\s+COMMUNE/i.test(flat) || /^COMMUNE$/i.test(flat)) {
              currentCategory = "common";
            }
          }

          // Data rows follow the template layout: B=title, C=location, D=duration
          const title = cellText(`B${rowNum}`);
          if (!title) continue;
          const normalized = title.toLowerCase().replace(/\s+/g, " ");
          if (skipTitles.has(normalized)) continue;
          if (/^direction\b/i.test(title)) continue;
          if (/^budget\b/i.test(title)) continue;
          if (/nature\s*&\s*sp[ée]cialit[ée]/i.test(title)) continue;

          const duration = cellNumber(`D${rowNum}`);
          if (duration === null || duration <= 0) continue;

          const location = cellText(`C${rowNum}`) || undefined;
          const quota_cadre    = Math.round(cellNumber(`E${rowNum}`) ?? 0);
          const quota_maitrise = Math.round(cellNumber(`F${rowNum}`) ?? 0);
          const quota_execution= Math.round(cellNumber(`G${rowNum}`) ?? 0);
          const budgetRaw      = cellNumber(`O${rowNum}`);
          const budget_da      = budgetRaw != null && budgetRaw > 0 ? Math.round(budgetRaw) : undefined;

          if (!currentCategory) {
            warnings.push(
              `Ligne ${rowNum} : "${title}" ignorée (aucune section FORMATION SPECIFIQUE/COMMUNE détectée avant).`
            );
            continue;
          }

          formations.push({
            title,
            location,
            duration_days: Math.round(duration),
            category: currentCategory,
            row: rowNum,
            quota_cadre,
            quota_maitrise,
            quota_execution,
            budget_da,
          });
        }

        resolve({ departmentName, year, formations, warnings });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsArrayBuffer(file);
  });
}


// ── Teachers parser ──────────────────────────────────────────────────────────
// Reads a workbook whose first sheet has a header row: name | email | phone
export interface TeacherRow {
  row: number;
  name: string;
  email?: string;
  phone?: string;
  errors: string[];
}

export interface TeachersPlan {
  rows: TeacherRow[];
}

export function parseTeachersExcel(file: File): Promise<TeachersPlan> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
          defval: "",
          raw: false,
        });

        const rows: TeacherRow[] = raw.map((r, i) => {
          const name = String(r["name"] ?? r["Nom"] ?? r["NAME"] ?? "").trim();
          const email = String(r["email"] ?? r["Email"] ?? r["EMAIL"] ?? "").trim() || undefined;
          const phone = String(r["phone"] ?? r["Phone"] ?? r["téléphone"] ?? "").trim() || undefined;
          const errors: string[] = [];
          if (!name) errors.push("Nom manquant");
          return { row: i + 2, name, email, phone, errors };
        });

        resolve({ rows: rows.filter((r) => r.name) });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsArrayBuffer(file);
  });
}

// ── Recurring Programs parser ────────────────────────────────────────────────
// Expects columns: name | hours | recurrence_months | target_group (optional, default "ate")
export interface RecurringProgramRow {
  row: number;
  name: string;
  hours: number;
  recurrence_months: number;
  target_group: string;
  errors: string[];
}

export interface RecurringProgramsPlan {
  rows: RecurringProgramRow[];
}

export function parseRecurringProgramsExcel(file: File): Promise<RecurringProgramsPlan> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
          defval: "",
          raw: false,
        });

        const rows: RecurringProgramRow[] = raw.map((r, i) => {
          const errors: string[] = [];

          const name = String(
            r["name"] ?? r["Name"] ?? r["Nom"] ?? r["nom"] ?? ""
          ).trim();
          if (!name) errors.push("Nom manquant");

          const rawHours = r["hours"] ?? r["Hours"] ?? r["heures"] ?? r["Heures"] ?? "";
          const hours = Number(String(rawHours).replace(",", ".").trim());
          if (!Number.isFinite(hours) || hours <= 0) errors.push("Heures invalides");

          const rawMonths =
            r["recurrence_months"] ?? r["Recurrence_months"] ?? r["recurrence"] ?? r["Recurrence"] ?? r["mois"] ?? r["Mois"] ?? "";
          const recurrence_months = Number(String(rawMonths).replace(",", ".").trim());
          if (!Number.isFinite(recurrence_months) || recurrence_months <= 0)
            errors.push("Récurrence invalide");

          const target_group =
            String(
              r["target_group"] ?? r["Target_group"] ?? r["groupe"] ?? r["Groupe"] ?? ""
            ).trim() || "ate";

          return { row: i + 2, name, hours, recurrence_months, target_group, errors };
        });

        resolve({ rows: rows.filter((r) => r.name) });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsArrayBuffer(file);
  });
}

export function downloadTemplate(filename: string, headers: string[]): void {
  const ws = XLSX.utils.aoa_to_sheet([headers]);
  // Auto-size columns
  ws["!cols"] = headers.map((h) => ({ wch: Math.max(h.length + 4, 16) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.writeFile(wb, filename);
}
