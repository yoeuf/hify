# Excel Import Guide — Hify

Use the **Dashboard → Data Import** page to bulk-load data from `.xlsx` or `.xls` files.
Download a template directly from the importer card for any entity, fill it in, then drop it back.

> Columns marked **\*** are required. All other columns are optional.
> IDs (e.g. `department_id`) must reference records that already exist in the database.
> **Import order matters**: foundation data must be imported before records that reference it.

---

## Recommended Import Order

```
1. Years
2. Departments
3. Budget Profiles
4. Employees / Teachers
5. Trainings
6. Training Assignments  (needs training_id, department_id, year_id)
7. Training Histories    (needs employee_id, assignment_id)
8. Recurring Programs
9. Sessions              (needs program_id, teacher_id)
```

---

## 1. Departments

| Column | Required | Type   | Description                  |
|--------|----------|--------|------------------------------|
| `name` | **\***   | text   | Unique name of the sub-department |

**Example**

| name        |
|-------------|
| Maintenance |
| Operations  |

---

## 2. Budget Profiles

Budget profiles define the per-diem cost rates used to calculate training costs for employees.

| Column               | Required | Type    | Description                                              |
|----------------------|----------|---------|----------------------------------------------------------|
| `name`               | **\***   | text    | Profile name (e.g. "Cadre Standard")                    |
| `mission_fee`        | **\***   | number  | Daily mission allowance (flat amount in DZD)            |
| `transport_fee`      | **\***   | number  | Daily transport allowance (flat amount in DZD)          |
| `max_days`           | **\***   | number  | Maximum billable days per training                       |
| `mission_per_night`  | **\***   | boolean | `true` = fee multiplied per night; `false` = flat total |
| `transport_per_night`| **\***   | boolean | `true` = fee multiplied per night; `false` = flat total |

**Boolean values accepted:** `true`, `false`, `1`, `0`, `yes`, `no`, `oui`, `non`

**Example**

| name           | mission_fee | transport_fee | max_days | mission_per_night | transport_per_night |
|----------------|-------------|---------------|----------|-------------------|---------------------|
| Cadre Standard | 3500        | 1200          | 30       | true              | false               |
| Maitrise       | 2800        | 1000          | 30       | true              | false               |

---

## 3. Years

| Column  | Required | Type   | Description                  |
|---------|----------|--------|------------------------------|
| `value` | **\***   | number | Fiscal year (e.g. `2025`)    |

**Example**

| value |
|-------|
| 2024  |
| 2025  |

---

## 4. Employees

| Column             | Required | Type    | Allowed values                            | Description                                |
|--------------------|----------|---------|-------------------------------------------|--------------------------------------------|
| `name`             | **\***   | text    | —                                         | Full name                                  |
| `grade`            | **\***   | enum    | `cadre` / `maitrise` / `execution`        | Hierarchical grade                         |
| `ate_status`       | **\***   | enum    | `none` / `active` / `inactive`            | ATE certification status                   |
| `is_active`        | **\***   | boolean | `true` / `false`                          | Whether the employee is currently active   |
| `speciality`       | —        | text    | —                                         | Job speciality / domain                    |
| `department_id`    | —        | number  | existing department ID                    | Sub-department the employee belongs to     |
| `budget_profile_id`| —        | number  | existing budget profile ID                | Cost profile used for training calculation |
| `start_date`       | —        | date    | `YYYY-MM-DD`                              | Employment start date                      |

**ATE Status meanings:**
- `none` — not an ATE
- `active` — ATE working in dispatch
- `inactive` — ATE embedded in a sub-department

**Example**

| name           | grade    | ate_status | is_active | speciality   | department_id | budget_profile_id | start_date |
|----------------|----------|------------|-----------|--------------|---------------|-------------------|------------|
| Ahmed Benali   | cadre    | none       | true      | Avionics     | 1             | 1                 | 2018-03-01 |
| Sara Khaldi    | maitrise | active     | true      |              | 2             | 2                 | 2020-07-15 |

---

## 5. Teachers

| Column       | Required | Type    | Description                                          |
|--------------|----------|---------|------------------------------------------------------|
| `name`       | **\***   | text    | Full name                                            |
| `is_external`| **\***   | boolean | `true` = external contractor; `false` = internal     |
| `is_active`  | **\***   | boolean | Whether the teacher is currently active              |
| `email`      | —        | text    | Contact email                                        |
| `phone`      | —        | text    | Contact phone                                        |
| `employee_id`| —        | number  | Link to employee record (only for internal teachers) |

**Example**

| name           | is_external | is_active | email                    | phone      | employee_id |
|----------------|-------------|-----------|--------------------------|------------|-------------|
| Karim Ouali    | false       | true      | k.ouali@company.dz       | 0550123456 | 5           |
| Dr. Leroux     | true        | true      | leroux@aviation-inst.fr  | +33612345  |             |

---

## 6. Trainings

| Column       | Required | Type    | Allowed values             | Description                              |
|--------------|----------|---------|----------------------------|------------------------------------------|
| `title`      | **\***   | text    | —                          | Name / title of the training course      |
| `category`   | **\***   | enum    | `common` / `specific`      | Common = multi-dept; Specific = one dept |
| `is_internal`| **\***   | boolean | `true` / `false`           | Internal (in-house) vs external provider |
| `location`   | —        | text    | —                          | City or venue                            |

**Category meanings:**
- `common` — multiple departments attend simultaneously; the total budget is the sum of each department's allocation
- `specific` — only one department runs this training

**Example**

| title                  | category | is_internal | location |
|------------------------|----------|-------------|----------|
| Fire Safety Refresher  | common   | true        | Algiers  |
| ATPL Ground School     | specific | false       | Oran     |

---

## 7. Training Assignments

A training assignment links a training course to a specific department and year.

| Column           | Required | Type    | Allowed values                                                  | Description                                              |
|------------------|----------|---------|-----------------------------------------------------------------|----------------------------------------------------------|
| `training_id`    | **\***   | number  | existing training ID                                            | Which training course                                    |
| `department_id`  | **\***   | number  | existing department ID                                          | Which department                                         |
| `year_id`        | **\***   | number  | existing year ID                                                | Which fiscal year                                        |
| `duration_days`  | **\***   | number  | positive integer                                                | Planned duration in days                                 |
| `status`         | **\***   | enum    | `pending` / `approved` / `rejected` / `completed` / `urgent` / `cancelled` | Approval/workflow status          |
| `is_reallocated` | **\***   | boolean | `true` / `false`                                                | Was budget reallocated from another department?          |
| `budget_override`| —        | number  | decimal                                                         | Manual budget override (overrides calculated cost)       |
| `notes`          | —        | text    | —                                                               | Free-text remarks                                        |

**Example**

| training_id | department_id | year_id | duration_days | status  | is_reallocated | budget_override | notes              |
|-------------|---------------|---------|---------------|---------|----------------|-----------------|--------------------|
| 1           | 2             | 1       | 5             | pending | false          |                 |                    |
| 2           | 3             | 1       | 10            | approved| false          | 150000          | Cost cap applied   |

---

## 8. Training Histories

Records whether an employee attended a specific training assignment.

| Column            | Required | Type   | Allowed values                          | Description                              |
|-------------------|----------|--------|-----------------------------------------|------------------------------------------|
| `employee_id`     | **\***   | number | existing employee ID                    | Which employee                           |
| `assignment_id`   | **\***   | number | existing training assignment ID         | Which training assignment                |
| `outcome`         | **\***   | enum   | `completed` / `absent` / `partial`      | Attendance result                        |
| `completion_date` | —        | date   | `YYYY-MM-DD`                            | Actual completion date                   |

**Example**

| employee_id | assignment_id | outcome   | completion_date |
|-------------|---------------|-----------|-----------------|
| 1           | 1             | completed | 2025-03-15      |
| 2           | 1             | absent    |                 |

---

## 9. Recurring Programs (ATE Modules)

Defines a certification module that requires periodic renewal.

| Column               | Required | Type   | Description                                                    |
|----------------------|----------|--------|----------------------------------------------------------------|
| `name`               | **\***   | text   | Module name (e.g. "ATE Module 1 — Aviation Law")               |
| `target_group`       | **\***   | text   | Who must complete this (e.g. `ATE`, `all`, `cadre`)            |
| `hours`              | **\***   | number | Total required training hours for a full certification cycle   |
| `recurrence_months`  | **\***   | number | How many months before certification must be renewed           |

**Example**

| name                      | target_group | hours | recurrence_months |
|---------------------------|--------------|-------|-------------------|
| ATE Module 1 — Aviation Law | ATE        | 40    | 36                |
| ATE Module 2 — Meteorology  | ATE        | 35    | 36                |
| Fire Safety                 | all        | 8     | 12                |

---

## 10. Sessions

A scheduled training session for a recurring program.

| Column              | Required | Type   | Allowed values                          | Description                                 |
|---------------------|----------|--------|-----------------------------------------|---------------------------------------------|
| `program_id`        | **\***   | number | existing recurring program ID           | Which module this session belongs to        |
| `date`              | **\***   | date   | `YYYY-MM-DD`                            | Scheduled or actual date                    |
| `duration_minutes`  | **\***   | number | positive integer                        | Duration of the session in minutes          |
| `session_order`     | **\***   | number | positive integer                        | Order within the module (1, 2, 3, …)        |
| `status`            | **\***   | enum   | `scheduled` / `completed` / `cancelled` | Current status                              |
| `teacher_id`        | —        | number | existing teacher ID                     | Assigned teacher (optional)                 |

**Example**

| program_id | date       | duration_minutes | session_order | status    | teacher_id |
|------------|------------|------------------|---------------|-----------|------------|
| 1          | 2025-04-10 | 180              | 1             | completed | 1          |
| 1          | 2025-04-17 | 180              | 2             | scheduled | 1          |

---

## Tips & Troubleshooting

- **Dates** should be formatted as `YYYY-MM-DD`. Excel date cells are also accepted.
- **Booleans**: `true`, `1`, `yes`, `oui` → `true`; anything else → `false`.
- **Enum values** are case-insensitive (e.g. `Cadre`, `CADRE`, `cadre` are all valid).
- If a row has validation errors it is **skipped** — the rest of the valid rows are still imported.
- After importing foundation data (departments, budgets, years), refresh the relevant pages to get the new IDs before importing relational data.
- The importer shows a live progress bar and a summary (success / failure count) when done.
