# Hify — Presentation Script

**Audience:** Management / evaluators  
**Duration:** ~20 minutes  
**Narrative:** "Hify is the training management platform for a university computer science department. I'll walk you through a complete cycle — from planning to execution and compliance tracking."

---

## Before the Presentation

### Reset the database (do this fresh every time)

```
cd backend
cargo run --bin demo_seed -- "sqlite:C:\Users\youcef\AppData\Roaming\com.pfe.hify\hify.db"
```

To find the exact database path, start the desktop app once and look at the console:
```
🗄️ Database URL: sqlite:C:\Users\...\AppData\Roaming\com.pfe.hify\hify.db
```

Use that full path with the seed command.

### Credentials

| Access | Username | Password |
|---|---|---|
| Desktop app (admin) | admin | 1921 |
| Web portal — Maintenance Aéronautique | maintenance | maint2025 |
| Web portal — Exploitation Commerciale | commercial | comm2025 |

### What is pre-loaded

| Entity | Count |
|---|---|
| Departments | 6 (DG, Maintenance, Commercial, RH, Informatique, Sécurité) |
| Budget profiles | 4 (Cadre Supérieur, Cadre, Technicien, Agent) |
| Employees | 26 (mix of grades; 10 are ATE) |
| Training catalog | 10 (4 common, 6 specific) |
| Training assignments 2025 | 12 (5 completed, 3 ongoing, 4 planned) |
| Recurring programs | 25 CS university modules (all 36-month cycle) |
| Teachers | 4 (2 internal, 2 external) |
| Sessions | 23 across 5 programs (18 completed + 5 upcoming) |
| Web users | 3 (admin, maintenance, commercial) |

### Key demo state

- **Probability & Statistics** (36-month cycle): last certified **2023-05-04**, expired **2026-05-04** (16 days ago). Renewal session scheduled **2026-05-28** (8 days away) — this is the live attendance demo target.
- **Algorithms & Data Structures**: 3 employees current, 2 partial — healthy state to contrast.
- **Cybersecurity Fundamentals**: 4 employees fully certified until 2028.

### Live actions during the demo (3 moments)

1. **Add a new employee** — step 4
2. **Create a 2026 training assignment** — step 6
3. **Mark session attendance for Probability & Statistics** — step 7

---

## The Presentation Route

---

### Step 1 — Login (30 sec)

Open the desktop app. Enter **admin / 1921**.

> "This is the administrative panel — the central interface used by the HR and training team."

---

### Step 2 — Dashboard (2 min)

The dashboard opens with 4 live summary sections.

- **People**: 26 active employees across 6 departments
- **Training**: 12 assignments for 2025 — 5 completed, 3 ongoing, 4 planned
- **Sessions**: 5 upcoming sessions across the recurring programs
- **Recurring**: ATE compliance at a glance

> "Everything starts here. Four sections give instant visibility — headcount, the annual training plan, upcoming sessions, and ATE compliance status."

---

### Step 3 — Employees & Departments (3 min)

**Navigate to Employees.**

- Show the full list of 26 employees.
- Filter by department → select **Maintenance Aéronautique** (9 employees).
- Filter by ATE status → show the active ATE employees in that department.
- Open **Mohamed Zerrouk** (employee 4): show his profile — grade, sub-department ("Cellule Avions"), start date, speciality.
- Switch to his **Training History** tab: he completed A320 maintenance training in 2025.

> "Every employee has a complete profile with grade, department, ATE designation, and a full training history."

**Navigate to Departments** (briefly).

- Show 6 departments with employee counts.

---

### Step 4 — Add a New Employee ✏️ LIVE ACTION

Stay on the Employees page. Click **Nouveau**.

Fill in:
- Name: **Karima Bouguerba**
- Grade: Cadre
- Department: Maintenance Aéronautique
- Speciality: Génie des Matériaux
- ATE Status: Aucun
- Start date: today's date

Save.

> "The employee is immediately in the system — appears in the department list, the dashboard headcount updates."

Point out: "If she were ATE, the system would automatically create a compliance progress record for each of the 25 mandatory programs."

---

### Step 5 — Budget Profiles (1 min)

Navigate to **Budget Profiles**.

Show the 4 profiles: Cadre Supérieur (4 500 DA/jour mission + 2 000 DA transport), Cadre, Technicien, Agent.

> "Each employee is assigned a budget profile. When you add them to a training assignment, the system automatically calculates their estimated cost based on duration and per-diem rates."

---

### Step 6 — Training Plan & Budget (4 min)

**Navigate to Training Plan / Formations.**

Show the **training catalog** (10 entries — highlight: Maintenance A320 is external/Toulouse, Excel is internal/Alger).

Show the **2025 assignments list**:
- 5 green/completed rows: A320 Maintenance, Sécurité Incendie, Anglais, GRH, Excel
- 3 yellow/ongoing: Cybersécurité, Certification Sécurité, Management
- 4 grey/planned: Commercial, Habilitation, Sécurité Incendie SS, Anglais DI

Open **Assignment 1 — Maintenance A320 (completed)**:
- Show the budget bar: planned vs realized
- Realized costs: Frais de stage 1 200 000 DA, Frais de mission 115 000 DA, H&R 85 000 DA → **Total 1 400 000 DA**

Navigate to **Réalisations** (budget realization view):
- Switch between monthly / quarterly / annual filters
- Show the conformance indicator for the year

> "Once an assignment is completed, the team records the actual costs. The system computes the deviation and flags whether you are within budget, under, or over."

#### Create a 2026 Assignment ✏️ LIVE ACTION

Click **Nouvelle affectation**.

Fill in:
- Training: **Cybersécurité & RGPD**
- Department: Direction Informatique
- Year: 2026
- Duration: 4 days
- Start month: Mars
- Status: Planifié

Save.

> "The 2026 plan is already taking shape. This will drive the headcount, budget estimates, and employee enrollment for next year."

---

### Step 7 — Recurring Programs & Sessions (3 min)

**Navigate to Programmes Récurrents.**

Show the list of 25 CS modules — all on a 36-month cycle.

Highlight three programs to tell the compliance story:

| Program | Status | Detail |
|---|---|---|
| Algorithms & Data Structures | Healthy | 3 employees current, 2 partial |
| Cybersecurity Fundamentals | Healthy | 4 employees certified until 2028 |
| **Probability & Statistics** | **EXPIRED** | All certified employees expired 2026-05-04 (16 days ago) |

Open **Probability & Statistics**.

Show the sessions list:
- Session 1: 2023-02-10, completed
- Session 2: 2023-07-15, completed
- Session 3: 2024-01-20, completed
- Session 4: **2026-05-28, scheduled** ← upcoming in 8 days

> "The Probability & Statistics certification expired for everyone 16 days ago because the 36-month cycle lapsed since the last session in May 2023. There is a renewal session scheduled in 8 days. Let me open it and record attendance."

Open **Session 4 (2026-05-28)**.

Show the attendance sheet: all ATE employees listed, no boxes ticked yet.

#### Mark Attendance ✏️ LIVE ACTION

Tick **present** for 7 employees (Mohamed Zerrouk and colleagues).

Save attendance.

Navigate back to **Probability & Statistics progress**.

> "Watch — the 7 employees who attended now have their hours logged. Once the session date passes, the system will mark their certification as current for the next 36 months."

---

### Step 8 — Teachers (1 min)

Navigate to **Formateurs**.

Show the 4 teachers:
- Amar Benali (internal) → teaches Algorithms, Database Management, Web Development
- Leila Amrani (internal) → teaches Probability & Statistics, Machine Learning, Artificial Intelligence
- Jean-Pierre Rouquier (external, France) → teaches Cybersecurity, Computer Networks, Cloud Computing
- Zahia Messaoudi (external) → teaches Linear Algebra, Discrete Mathematics, Numerical Analysis

> "Internal teachers are linked to their employee record. External contractors are managed separately."

---

### Step 9 — Web Portal (2 min)

**Navigate to Settings.**

Click **Démarrer le serveur web**.

Open a browser (or second screen) at **http://localhost:3010**.

Login with **maintenance / maint2025**.

Show:
- Only the **Maintenance Aéronautique** employees are visible.
- Only that department's training assignments appear.
- No edit buttons — read-only.

> "Department managers get a read-only web portal scoped to their department. They can track their team's training status without accessing the admin panel."

---

### Step 10 — Excel Import (1 min)

**Navigate to Import.**

Show the 4 import tabs: Personnel, Plan de Formation, Formateurs, Programmes Récurrents.

Open **Personnel** import and show the column mapping interface.

> "The system accepts Excel files with any column layout. You configure the mapping once — the app remembers it. It validates every row before inserting and reports any rejected lines."

*(No need to actually run an import — just show the mapping UI.)*

---

### Step 11 — Backup & Restore (30 sec)

Navigate to **Settings**.

Click **Exporter la base de données**.

A JSON file downloads automatically.

> "A full snapshot of every table — employees, assignments, histories, sessions, configurations — in a single portable file. Restoring replaces everything atomically in one transaction."

---

### Step 12 — Audit Log (1 min)

Navigate to **Journal d'audit**.

Show the pre-loaded entries:
- Import of 26 employees from Excel (2025-01-15)
- A320 training completed (2025-03-25)
- Anglais training completed (2025-01-31)
- Web users created (2025-01-16)
- Reallocation: Certification Sécurité Q1 → Q2 (2025-04-02)

Plus the entries generated by the 3 live actions just performed.

> "Every significant operation — imports, status changes, reallocations, attendance — leaves a timestamped entry with a full JSON payload."

---

### Step 13 — Back to Dashboard (30 sec)

Navigate back to **Dashboard**.

Show updated KPIs:
- Employee count is now **27** (Karima Bouguerba was added)
- 2025 training assignments still show the same breakdown
- Sessions: the Probability & Statistics session now has attendance recorded

> "The dashboard reflects every change in real time. This is the view the training manager opens every morning."

---

## Talking Points

- **All data stays local** — SQLite database on the machine, no internet dependency.
- **Two servers, one binary** — the admin panel (port 3011) and the read-only web portal (port 3010) run concurrently from the same Rust process.
- **Budget calculation is automatic** — once employees are enrolled and budget profiles assigned, the estimated cost requires no manual computation.
- **ATE compliance is continuous** — the system seeds a progress row for every ATE employee × program pair on startup. Compliance gaps are visible immediately across all 25 programs.
- **Full import/export** — the JSON backup can restore the entire database on a new machine in one click.

---

## Possible Questions & Answers

**Q: Can multiple departments share the same training?**  
A: Yes — common trainings appear in the catalog and can be assigned to any number of departments independently.

**Q: What happens if a training is cancelled?**  
A: The assignment status can be set to cancelled. It stays in the plan for audit trail purposes but does not count towards budget consumption.

**Q: Can you export a report for a specific department?**  
A: The current version exports the full database. Department-level reports are on the roadmap.

**Q: How is the web portal secured?**  
A: JWT tokens scoped to a department ID. A manager can only query endpoints for their own department — the server enforces this on every request.

**Q: Why 36-month cycles for all programs?**  
A: University modules are recertified on a 3-year cycle aligned with curriculum review periods. The system supports any cycle length — monthly safety checks through multi-year certifications.
