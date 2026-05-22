import * as XLSX from "xlsx";

/**
 * Canonical normalisation for all fuzzy matching:
 *  - lowercase
 *  - NFD decomposition → strip combining diacritics (é→e, î→i, etc.)
 *  - œ / Œ → oe
 *  - underscores and spaces stripped entirely (C_O2 == CO2 == "C O 2")
 */
export function normalizeStr(s: string): string {
  return String(s)
    .replace(/[\u0152\u0153]/g, "oe") // Œ / œ → oe
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")  // strip combining marks
    .toLowerCase()
    .replace(/[_\s]+/g, "");          // underscores & spaces → nothing
}

// Strips accents and non-letter characters for loose location comparison.
function normLoc(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/gi, "").toLowerCase();
}

// All 58 Algerian wilayas (including 2019–2021 additions) plus common aliases.
const _ALGERIAN_WILAYAS: readonly string[] = [
  "Adrar", "Chlef", "Laghouat", "Oum el Bouaghi", "Batna",
  "Bejaia", "Biskra", "Bechar", "Blida", "Bouira",
  "Tamanrasset", "Tebessa", "Tlemcen", "Tiaret", "Tizi Ouzou",
  "Alger", "Djelfa", "Jijel", "Setif", "Saida",
  "Skikda", "Sidi Bel Abbes", "Annaba", "Guelma", "Constantine",
  "Medea", "Mostaganem", "Msila", "Mascara", "Ouargla",
  "Oran", "El Bayadh", "Illizi", "Bordj Bou Arreridj", "Boumerdes",
  "El Tarf", "Tindouf", "Tissemsilt", "El Oued", "Khenchela",
  "Souk Ahras", "Tipaza", "Mila", "Ain Defla", "Naama",
  "Ain Temouchent", "Ghardaia", "Relizane",
  "Timimoun", "Bordj Badji Mokhtar", "Ouled Djellal", "Beni Abbes",
  "In Salah", "In Guezzam", "Touggourt", "Djanet", "El Mghaier", "El Meniaa",
  "Algiers", "Algeria", "Algerie",
];
const _WILAYAS_N = new Set(_ALGERIAN_WILAYAS.map(normLoc));

export function isAlgerianLocation(location: string | undefined | null): boolean {
  if (!location) return false;
  const n = normLoc(location);
  if (_WILAYAS_N.has(n)) return true;
  return Array.from(_WILAYAS_N).some(w => n.includes(w));
}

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

function stripSousDirection(s: string): string {
  // Match any word after "sous" so typos like "Directoin" are still stripped
  return s.replace(/^sous[\s\-]+\S+[\s\-]*/i, "").trim();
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
  id?: number; // from the "ID" column — used for matching/creating with a specific PK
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
  const s = normalizeStr(String(raw ?? ""));
  if (s === "c" || s === "cadre") return "cadre";
  if (s === "m" || s === "maitrise") return "maitrise";
  if (s === "e" || s === "execution") return "execution";
  return "execution";
}

function parseYesNo(raw: unknown): boolean | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const s = normalizeStr(String(raw));
  if (["yes", "y", "oui", "true", "1"].includes(s)) return true;
  if (["no", "n", "non", "false", "0"].includes(s)) return false;
  return null;
}

function parseAteStatus(raw: unknown): "none" | "active" | "inactive" {
  const s = normalizeStr(String(raw ?? ""));
  if (s === "active" || s === "actif") return "active";
  if (s === "inactive" || s === "inactif") return "inactive";
  if (["yes", "y", "oui", "true", "1"].includes(s)) return "active";
  return "none";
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

export interface EmployeeMapping {
  id: string;
  name: string;
  speciality: string;
  grade: string;
  department_id: string;
  ate_status: string;
  is_active: string;
  start_date: string;
  sub_department: string;
  job_title: string;
  birth_date: string;
  diploma: string;
  diploma_date: string;
}

const DEFAULT_EMPLOYEE_MAPPING: EmployeeMapping = {
  id: "ID",
  name: "Nom",
  speciality: "Spécialité",
  grade: "Grade",
  department_id: "Département",
  ate_status: "Statut ATE",
  is_active: "Actif",
  start_date: "Date d'Entrée",
  sub_department: "Sous-Département",
  job_title: "Poste de Travail",
  birth_date: "Date de Naissance",
  diploma: "Diplôme",
  diploma_date: "Date du Diplôme",
};

// Normalised key lookup — tries exact key first, then normalized match.
// Usage: getField(row, m.name, "Nom", "Nom Complet") instead of r[m.name] ?? r["Nom"] ?? r["Nom Complet"]
function getField(row: Record<string, unknown>, ...keys: string[]): unknown {
  for (const k of keys) {
    if (k in row) return row[k];
  }
  const rowKeys = Object.keys(row);
  for (const k of keys) {
    const kn = normalizeStr(k);
    const hit = rowKeys.find(rk => normalizeStr(rk) === kn);
    if (hit !== undefined) return row[hit];
  }
  return undefined;
}

// Parses a "Personnel" workbook (e.g. personnel_360_updated.xlsx)
export function parseEmployeesExcel(file: File, mapping: Partial<EmployeeMapping> = {}): Promise<EmployeesPlan> {
  const m = { ...DEFAULT_EMPLOYEE_MAPPING, ...mapping };
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array", cellDates: true });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null, raw: false });

        const rows: EmployeeRow[] = [];

        raw.forEach((r, i) => {
          const nameRaw = getField(r, m.name, "Nom", "Nom Complet", "Nom et Prénom", "Nom et Prenom");
          if (!nameRaw) return;

          const errors: string[] = [];
          const name = String(nameRaw).trim();

          const idRaw = getField(r, m.id, "ID", "Id", "id");
          const id = idRaw !== undefined && idRaw !== null && String(idRaw).trim() !== ""
            ? Number(String(idRaw).trim())
            : undefined;

          const specRaw = getField(r, m.speciality, "Spécialité", "Specialite", "Specialité", "Spécialite");
          const speciality = specRaw ? String(specRaw) : undefined;
          
          const gradeRaw = getField(r, m.grade, "Grade", "Rang");
          const grade = parseEmployeeGrade(gradeRaw);

          const deptRaw = getField(r, m.department_id, "Département", "Departement", "Direction ID", "ID Direction");
          let department_id: number | undefined;
          let direction_raw: string | undefined;
          if (deptRaw) {
            const n = Number(deptRaw);
            if (Number.isFinite(n) && n > 0) {
              department_id = n;
            } else {
              direction_raw = stripSousDirection(String(deptRaw));
            }
          }

          const ateRaw = getField(r, m.ate_status, "Statut ATE", "ATE");
          const ate_status = parseAteStatus(ateRaw);

          const activeRaw = getField(r, m.is_active, "is_active", "Actif");
          const activeBool = parseYesNo(activeRaw);
          const is_active = activeBool ?? true;

          const startRaw = getField(r, m.start_date, "Date Entrée", "Date d'Entrée", "Date d'entree", "Date Entree");
          const start_date = parseDateFlexible(startRaw);

          const subDeptRaw = getField(r, m.sub_department, "Sous-Département", "Sous-Departement", "ID Département", "ID Departement");
          const sub_department = subDeptRaw ? String(subDeptRaw) : undefined;

          const metadata = {
            job_title: getField(r, m.job_title) ? String(getField(r, m.job_title)) : undefined,
            birth_date: parseDateFlexible(getField(r, m.birth_date)),
            diploma: getField(r, m.diploma) ? String(getField(r, m.diploma)) : undefined,
            diploma_date: parseDateFlexible(getField(r, m.diploma_date)),
          };

          rows.push({
            row: i + 2,
            id: Number.isFinite(id) ? id : undefined,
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
        });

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

export interface FormationMapping {
  title: string;
  location: string;
  duration: string;
  quota_cadre: string;
  quota_maitrise: string;
  quota_execution: string;
  budget: string;
}

const DEFAULT_FORMATION_MAPPING: FormationMapping = {
  title: "Nature & Spécialité",
  location: "Lieu",
  duration: "Durée Jrs",
  quota_cadre: "Cadre",
  quota_maitrise: "Maitrise",
  quota_execution: "Execution",
  budget: "Budget DA",
};

// Parses a "Budget Annuel de Formation" workbook.
export function parseFormationPlan(file: File, mapping: Partial<FormationMapping> = {}): Promise<PlanFormation> {
  const m = { ...DEFAULT_FORMATION_MAPPING, ...mapping };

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

        // Find column indices for mapping
        const headerRow = 0; // Assume first row or find it
        const colIndices: Record<string, number> = {};
        for (let c = range.s.c; c <= range.e.c; c++) {
          const addr = XLSX.utils.encode_cell({ r: headerRow, c });
          const txt = cellText(addr);
          if (!txt) continue;
          
          Object.entries(m).forEach(([key, label]) => {
            if (txt.toLowerCase().includes(String(label).toLowerCase())) {
              colIndices[key] = c;
            }
          });
        }

        // Fallback to defaults if mapping fails
        const getCol = (key: keyof FormationMapping, fallback: string): string => {
          const idx = colIndices[key];
          return idx !== undefined ? XLSX.utils.encode_col(idx) : fallback;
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
        ].map(normalizeStr));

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
              const name = prettifyDirectionName(stripSousDirection(deptMatch[1].trim()));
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

          // Data rows follow the template layout or mapping
          const title = cellText(`${getCol("title", "B")}${rowNum}`);
          if (!title) continue;
          if (skipTitles.has(normalizeStr(title))) continue;
          if (/^direction\b/i.test(title)) continue;
          if (/^budget\b/i.test(title)) continue;
          if (/nature\s*&\s*sp[ée]cialit[ée]/i.test(title)) continue;

          const duration = cellNumber(`${getCol("duration", "D")}${rowNum}`);
          if (duration === null || duration <= 0) continue;

          const location = cellText(`${getCol("location", "C")}${rowNum}`) || undefined;
          const quota_cadre    = Math.round(cellNumber(`${getCol("quota_cadre", "E")}${rowNum}`) ?? 0);
          const quota_maitrise = Math.round(cellNumber(`${getCol("quota_maitrise", "F")}${rowNum}`) ?? 0);
          const quota_execution= Math.round(cellNumber(`${getCol("quota_execution", "G")}${rowNum}`) ?? 0);
          const budgetRaw      = cellNumber(`${getCol("budget", "O")}${rowNum}`);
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

export interface TeacherMapping {
  name: string;
  email: string;
  phone: string;
}

const DEFAULT_TEACHER_MAPPING: TeacherMapping = {
  name: "Nom",
  email: "Email",
  phone: "Téléphone",
};

export function parseTeachersExcel(file: File, mapping: Partial<TeacherMapping> = {}): Promise<TeachersPlan> {
  const m = { ...DEFAULT_TEACHER_MAPPING, ...mapping };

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
          const name = String(r[m.name] ?? r["name"] ?? r["Nom"] ?? "").trim();
          const email = String(r[m.email] ?? r["email"] ?? "").trim() || undefined;
          const phone = String(r[m.phone] ?? r["phone"] ?? "").trim() || undefined;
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

export interface RecurringMapping {
  name: string;
  hours: string;
  recurrence: string;
  target_group: string;
}

const DEFAULT_RECURRING_MAPPING: RecurringMapping = {
  name: "Nom",
  hours: "Heures",
  recurrence: "Récurrence (mois)",
  target_group: "Groupe Cible",
};

// Returns the value for the first key in `row` that fuzzy-matches any candidate.
// Matching order: exact → normalised exact → normalised substring.
function fuzzyGet(row: Record<string, unknown>, candidates: string[]): unknown {
  const keys = Object.keys(row);
  for (const c of candidates) {
    if (c in row) return row[c];
  }
  for (const c of candidates) {
    const cn = normalizeStr(c);
    const hit = keys.find(k => normalizeStr(k) === cn);
    if (hit) return row[hit];
  }
  for (const c of candidates) {
    const cn = normalizeStr(c);
    const hit = keys.find(k => {
      const kn = normalizeStr(k);
      return cn.includes(kn) || kn.includes(cn);
    });
    if (hit) return row[hit];
  }
  return undefined;
}

export function parseRecurringProgramsExcel(file: File, mapping: Partial<RecurringMapping> = {}): Promise<RecurringProgramsPlan> {
  const m = { ...DEFAULT_RECURRING_MAPPING, ...mapping };

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });

        // Find the first sheet that isn't the instructions sheet and has data rows
        const dataSheet = workbook.SheetNames
          .filter(n => !/^instructions$/i.test(n.trim()))
          .map(n => workbook.Sheets[n])
          .find(s => s) ?? workbook.Sheets[workbook.SheetNames[0]];

        const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(dataSheet, {
          defval: "",
          raw: false,
        });

        const rows: RecurringProgramRow[] = raw.map((r, i) => {
          const errors: string[] = [];

          const name = String(fuzzyGet(r, [m.name, "name", "nom"]) ?? "").trim();
          if (!name) errors.push("Nom manquant");

          const rawHours = fuzzyGet(r, [m.hours, "hours", "heures"]) ?? "";
          const hours = Number(String(rawHours).replace(",", ".").trim());
          if (!Number.isFinite(hours) || hours <= 0) errors.push("Heures invalides");

          const rawMonths = fuzzyGet(r, [m.recurrence, "recurrence", "récurrence"]) ?? "";
          const recurrence_months = Number(String(rawMonths).replace(",", ".").trim());
          if (!Number.isFinite(recurrence_months) || recurrence_months <= 0)
            errors.push("Récurrence invalide");

          const target_group = String(fuzzyGet(r, [m.target_group, "target_group", "groupe"]) ?? "").trim() || "ate";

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

