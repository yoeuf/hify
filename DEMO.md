# Hify — Demo Scenario (15 min)

## Overview
The presentation follows a natural flow: authenticate → explore the structure → manage the training plan → track execution → dive into ATE → show the web app for managers. Most data must already be loaded before you start.

---

## Pre-loaded Data Checklist
Everything below must be in the DB before the demo. Import a backup file at the start if needed.

### Reference data
| Entity | Suggested content |
|---|---|
| **Year** | 2025 |
| **Departments** | Direction Générale, Maintenance, Opérations, RH & Formation, Logistique, ATE |
| **Budget profiles** | Cadre (higher mission/transport rates), Maîtrise, Exécution |
| **Employees** | ~15 employees spread across departments — mix of cadres, maîtrises, exécutions — 5 of them with `ate_status = active` |
| **Recurring programs** | 6 ATE programs: B737 Engine, Avionics S1, Safety/HSE, NDT Level 1, Part 145, First Aid |
| **Teachers** | 3 teachers — 1 internal (linked to an employee), 2 external |

### Training plan data
| Entity | Suggested content |
|---|---|
| **Trainings** | 6 trainings — 2 internal/specific, 2 external/specific, 2 common (e.g. First Aid, Excel) |
| **Assignments** | 8 assignments across departments and the 2025 year — statuses spread: 2× `pending`, 2× `on_going`, 2× `completed`, 1× `urgent`, 1× `cancelled` — some with `realized_budget` filled |
| **Training histories** | 3 completed outcome records (linked to completed assignments) |

### ATE data
| Entity | Suggested content |
|---|---|
| **Program progress** | Records for all 5 ATE employees × 6 programs — mix of `certified`, 2–3 `expiring` (expiry within 180 days), 1–2 `overdue` |
| **Sessions** | 4 sessions — 2× `completed`, 2× `scheduled` — spread across 2 programs |
| **Session attendances** | Attendances for the completed sessions |

---

## Presentation Flow

### 1 — Login (1 min)
- Open the app → login screen appears
- Enter `admin` / `1921`
- **Point out:** authentication is required, role is admin

---

### 2 — Navigation Hub (1 min)
- Hub loads as the landing page
- Walk through the card layout: Plan de formation, Réalisation, Rapports, ATE, Settings
- **Point out:** everything is reachable from here, the app is organized around the training lifecycle

---

### 3 — Dashboard (1.5 min)
- Open Dashboard from the hub
- Show each section tile: People (employees by grade), Trainings (assignments by status), Sessions (upcoming/completed), Recurring
- **Point out:** it is a real-time snapshot — no hardcoded numbers

---

### 4 — Departments & Employees (1.5 min)
- Open a department — show the department detail with its employee list
- Click an employee — show grade, ATE status, budget profile, start date
- **Point out:** budget profiles drive the per-diem and mission cost calculations used throughout the plan

---

### 5 — Plan de Formation / Budget (3 min)
This is the core of the app.

- Open Budget page
- Show the training list (card view) — filtering by category (specific / common) and type (internal / external)
- Click a training → detail panel opens on the right — assignments per department, quota bars, status badges
- **Live action:** change one assignment status from `pending` → `on_going` — show the bar update
- **Live action:** create one new training assignment for a department — fill in the form, save
- **Point out:** the budget bar shows consumed vs allocated, quotas are per grade (cadre / maîtrise / exécution)

---

### 6 — Réalisation (1.5 min)
- Open Réalisation
- Switch period from Année to Trimestre — show the breakdown per quarter
- Expand one department row — show cost breakdown: frais de stage, frais de mission, frais d'hébergement
- **Point out:** realized budget is entered on completed assignments and flows here automatically

---

### 7 — Rapports (1 min)
- Open Reports
- Select year 2025 and a department filter
- Click Export PDF → file downloads
- **Point out:** the report compares current year vs previous year per training line with trend arrows

---

### 8 — ATE Matrix (2 min)
- Open ATE → Matrix tab
- Walk across the grid: rows = ATE employees, columns = recurring programs
- Point to a green cell (certified), an orange cell (expiring), a red cell (overdue)
- Click a cell → detail panel shows expiry date, hours count
- Use the filter bar (OVERDUE / EXPIRING) to focus
- **Point out:** the matrix is live — any session attendance recorded feeds directly into these statuses

---

### 9 — ATE Sessions & Teachers (1 min)
- Open ATE Sessions — show the session list with status and teacher
- Click a completed session → show attendances (present / absent)
- Open ATE Teachers — show internal vs external, their linked programs
- **Point out:** teachers can be internal employees or external contractors

---

### 10 — Web App for Managers (1 min)
- Open Settings → Manage Web App
- Show the embedded web app control: Start / Stop the server
- Create a manager account linked to a department
- Open a browser and navigate to the web app URL
- Log in as the manager — they see only their department's employees and assignments
- **Point out:** read-only view for department heads, no admin access

---

### 11 — Settings & Data Integrity (1 min)
- Open Settings
- Show language toggle (FR / EN) — switch and come back
- Show Export Backup → downloads a JSON snapshot of the full DB
- Mention the wipe feature exists (for demo resets) but do not trigger it live
- **Point out:** the backup/restore cycle means the demo state can always be recovered

---

## Tips
- Keep the backend running before you open the app — the status pill in the top bar turns green when connected.
- If any page shows empty after a reload, the QueryClient auto-refetches — wait 2 seconds.
- To reset to the clean demo state between runs: Settings → Import Backup → select the saved snapshot.
- Do not trigger Wipe live unless you have the backup file ready to reimport immediately after.
