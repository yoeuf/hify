# Hify — Application Capabilities

## Overview

Hify is a training management system designed for Algerian public-sector organisations. It tracks employees, training plans, budgets, recurring compliance programs, and session attendance. It ships as a desktop application (Tauri + React frontend, Rust backend) with an optional read-only web portal for department managers.

---

## Functional Capabilities

### 1. Employee Management
- Create, update, deactivate, and delete employees.
- Classify employees by grade: **Cadre**, **Maîtrise**, **Exécution**.
- Assign employees to a **department** and optionally a **sub-department**.
- Track ATE (Agents Techniques d'Exploitation) status: `none`, `active`, `inactive`.
- Store extended metadata per employee (job title, birth date, diploma, diploma date).
- Bulk import from Excel using configurable column mapping.

### 2. Department Management
- Create and manage organisational departments.
- Departments are the primary grouping unit for training assignments, budget profiles, and web portal access.
- Add sub-departments as free-text fields on employees.

### 3. Training Plan (Budget)
- Maintain a **training catalog** (title, location, category, internal/external flag).
- Training categories: **Common** (shared across departments) and **Specific** (single department).
- Assign trainings to departments per fiscal year with:
  - Planned duration (days)
  - Planned start month
  - Status lifecycle: `pending → approved → urgent → completed / rejected / cancelled`
  - Optional budget override
  - Notes
  - Reallocation flag
- Bulk import formation plans from Excel.

### 4. Budget Tracking
- Define **budget profiles** with per-diem rates:
  - Mission fee (per day or per night)
  - Transport fee (per day or per night)
  - Maximum reimbursable days
- Assign a budget profile to each employee.
- Automatically compute estimated training cost per assignment based on enrolled employees.
- Record **realized (actual) costs** when an assignment is completed, broken into the four standard Algerian training cost categories:
  | Field | Label |
  |---|---|
  | `realized_cout_stage` | Frais de stage |
  | `realized_frais_mission` | Frais de mission |
  | `realized_frais_hebt_rest` | Hébergement & restauration |
  | `realized_frais_formation` | Total formation |
- Visual budget bar showing planned vs realized consumption.
- Realisation view with period filters: monthly, quarterly, semi-annual, annual, custom.
- Budget conformance indicator (deviation percentage with status labels: Conforme / Bien en dessous / Dépassement).

### 5. Training History
- Record per-employee outcomes for each training assignment:
  - `completed`, `absent`, `partial`
- Store completion date per record.
- Cross-reference employees to assignments to build a full training history per person.

### 6. Recurring Programs (ATE Compliance)
- Define mandatory recurring programs (e.g., safety training) with:
  - Target group (e.g., "ATE")
  - Total required hours
  - Recurrence period (months)
- Automatically seed a `program_progress` record for every ATE employee × ATE program pair on server startup.
- Track hours accumulated per employee per program.
- Compute expiry dates from employee start date + recurrence period.
- Mark progress as `current` or expired.
- Trigger a full recompute of a program's progress on demand.

### 7. Session Management
- Schedule sessions under a recurring program with:
  - Date, duration (minutes), session order
  - Assigned teacher
  - Status: `scheduled`, `completed`, `cancelled`
- Record per-session attendance for each employee (present / absent).
- Upload and store session proof documents (file path + MIME type).

### 8. Teacher Management
- Maintain a roster of instructors (internal employees or external contractors).
- Link internal teachers to their employee record.
- Assign teachers to specific recurring programs they are authorised to deliver.

### 9. Data Import
- Four independent Excel importers with persistent, user-configurable column mapping:
  | Importer | Mapped Fields |
  |---|---|
  | Formation Plan | Title, location, duration, quota by grade, budget |
  | Personnel | Name, speciality, grade, department, ATE status, active flag, start date, sub-department, job title, birth date, diploma |
  | Teachers | Name, email, phone |
  | Recurring Programs | Name, target group, hours, recurrence months |
- Column mapping is validated before import and rejected rows are reported.

### 10. Database Export & Import
- Full JSON backup (`DbBackup`) covering every table in the database.
- Export includes a timestamp and schema version.
- Import performs an atomic wipe-then-restore (single SQLite transaction) preserving original primary keys.
- Accessible via the Settings page in the desktop app.

### 11. Web Portal Management
- Start and stop a public read-only web server from the desktop app.
- Create department-level web user accounts (username + hashed password).
- Web users authenticate via JWT and access only:
  - Their department's employees
  - Their department's training assignments and histories
- Admin can list, create, update, and deactivate web users.

### 12. System Audit Log
- Every significant operation is logged with:
  - Log type: `import`, `audit`, `attendance`, `reallocation`
  - Entity type and ID
  - Action description
  - JSON payload
  - UTC timestamp
- Logs are included in database exports and can be cleared individually.

### 13. Configuration Store
- Key-value store for application-wide settings persisted in the database.
- Accessible via the admin API.

### 14. Dashboard
- Live summary dashboard with four sections:
  - **People** — employee headcount by status
  - **Training** — assignment counts by status
  - **Sessions** — upcoming/recent session overview
  - **Recurring** — ATE program compliance at a glance
- Navigation hub for all major sections of the app.

### 15. Localisation
- UI supports multiple languages via an i18n translation layer.
- Current translation files: French (primary), Lithuanian.

---

## Non-Functional Capabilities

### Database

| Property | Detail |
|---|---|
| Engine | SQLite (single-file, embedded) |
| ORM / Query layer | SQLx 0.7 (async, compile-time checked queries) |
| File location | Configurable via `DATABASE_URL` env var, defaults to `hify.db` |
| Migrations | 11 incremental SQL migration files applied automatically on startup |
| Transactions | All multi-table writes (import, wipe, restore) execute inside a single atomic transaction |
| Foreign keys | Declared in schema; all junction tables carry `ON DELETE CASCADE` or `RESTRICT` |
| Indexes | 17 explicit indexes covering all FK columns and high-cardinality lookup paths |
| JSON columns | `employees.metadata` stores extended fields as a SQLite TEXT column parsed as JSON by SQLx |
| Unique constraints | `years.value`, `departments.name`, `budget_profiles.name`, `web_users.username`, `program_progress(employee_id, program_id)`, `teacher_programs(teacher_id, program_id)` |
| Backup format | Versioned JSON snapshot (`version: "1"`) with ISO-8601 export timestamp |

#### Entity-Relationship Summary

```
years
  └─ training_assignments (year_id)

departments
  ├─ employees (department_id)
  ├─ training_assignments (department_id)
  └─ web_users (department_id)

budget_profiles
  └─ employees (budget_profile_id)

employees
  ├─ training_histories (employee_id)
  ├─ session_attendances (employee_id)
  ├─ program_progress (employee_id)
  └─ teachers (employee_id)  [optional link]

trainings
  └─ training_assignments (training_id)

training_assignments
  └─ training_histories (assignment_id)

recurring_programs
  ├─ sessions (program_id)
  ├─ program_progress (program_id)
  └─ teacher_programs (program_id)

sessions
  ├─ session_attendances (session_id)
  └─ session_proofs (session_id)

teachers
  └─ teacher_programs (teacher_id)
```

#### Database Tables Reference

| Table | Rows represent | Key columns |
|---|---|---|
| `years` | Fiscal training years | `value` (unique integer) |
| `departments` | Org units | `name` |
| `budget_profiles` | Per-diem rate templates | `mission_fee`, `transport_fee`, `max_days`, `*_per_night` flags |
| `employees` | Staff members | `grade`, `ate_status`, `is_active`, `sub_department`, `metadata` (JSON) |
| `trainings` | Training catalog entries | `category` (common/specific), `is_internal` |
| `training_assignments` | Dept × training × year plans | `status`, `duration_days`, `start_month`, `end_date`, `realized_*` cost fields, `budget_override` |
| `training_histories` | Per-employee training outcomes | `outcome` (completed/absent/partial), `completion_date` |
| `recurring_programs` | Mandatory recurring programs | `target_group`, `hours`, `recurrence_months` |
| `program_progress` | Employee compliance progress | `hours_count`, `is_current`, `expiry_date` — unique per (employee, program) |
| `sessions` | Individual training sessions | `date`, `duration_minutes`, `status`, `session_order` |
| `session_attendances` | Per-session employee presence | `present` boolean |
| `session_proofs` | Session document attachments | `file_path`, `mime_type`, `uploaded_at` |
| `teachers` | Instructors | `is_external`, `employee_id` (optional) |
| `teacher_programs` | Teacher–program authorisations | unique per (teacher, program) |
| `web_users` | Department portal accounts | `password_hash`, `password_plain`, `is_active` |
| `system_logs` | Audit trail | `log_type`, `entity_type`, `entity_id`, `payload` (JSON) |
| `configurations` | App-wide key-value settings | `key` (unique) |

### Architecture

| Concern | Detail |
|---|---|
| Backend language | Rust (edition 2024) |
| HTTP framework | Axum 0.7 |
| Async runtime | Tokio (full features) |
| Frontend | React + TypeScript (Vite, Tauri for desktop packaging) |
| State management | Zustand (auth, settings, notes) + TanStack Query (server state) |
| Server topology | Two concurrent TCP listeners: **public** (port 3000, GET only) and **admin** (port 3001, full CRUD) |
| Authentication | JWT (HS256) via `jsonwebtoken`; passwords stored as bcrypt hashes |
| CORS | Public server: open (`Any`); Admin server: permissive (localhost-intended) |
| Observability | `tracing` + `tracing-subscriber` structured logging |

### Security

- Passwords are hashed with bcrypt before storage; plain-text copy retained separately for admin display only.
- JWT tokens carry `sub` (user id), `department_id`, and `exp` claims; validated on every protected request via an Axum extractor.
- Web users are scoped to their department — they cannot read other departments' data.
- Admin API is intended to bind to localhost only (enforced by deployment convention, not at the code level).
- Database wipe and import operations are admin-only (write routes).

### Performance

- SQLite WAL mode is not explicitly set; defaults apply.
- All FK-traversed columns are indexed (17 indexes total).
- TanStack Query caches server state in the frontend, reducing redundant API calls.
- Tokio spawns the public and admin servers in separate tasks for non-blocking concurrency.

### Data Integrity

- Foreign key declarations exist in the schema; SQLite FK enforcement must be enabled per-connection (managed by SQLx).
- Unique constraints prevent duplicate years, departments, budget profiles, and web usernames.
- `program_progress` has a composite unique constraint preventing duplicate (employee, program) rows.
- Import operations run inside a single transaction: either all rows commit or none do.
- Startup seeding of ATE progress uses `INSERT OR IGNORE` making it safe to run repeatedly.
