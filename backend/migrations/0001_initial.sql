-- 0001_initial.sql

-- CORE ORGANISATION
CREATE TABLE IF NOT EXISTS years (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    value INTEGER NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS budget_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    mission_fee REAL NOT NULL,
    transport_fee REAL NOT NULL,
    max_days INTEGER NOT NULL,
    mission_per_night BOOLEAN NOT NULL DEFAULT 0,
    transport_per_night BOOLEAN NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    speciality TEXT,
    grade TEXT NOT NULL, -- cadre, maitrise, execution
    department_id INTEGER,
    budget_profile_id INTEGER,
    ate_status TEXT NOT NULL DEFAULT 'none', -- none, active, inactive
    is_active BOOLEAN NOT NULL DEFAULT 1,
    start_date TEXT,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (budget_profile_id) REFERENCES budget_profiles(id)
);

-- TRAINING
CREATE TABLE IF NOT EXISTS trainings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    location TEXT,
    category TEXT NOT NULL, -- common, specific
    is_internal BOOLEAN NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS training_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    training_id INTEGER NOT NULL,
    department_id INTEGER NOT NULL,
    year_id INTEGER NOT NULL,
    duration_days INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected, completed, urgent, cancelled
    is_reallocated BOOLEAN NOT NULL DEFAULT 0,
    budget_override REAL,
    notes TEXT,
    FOREIGN KEY (training_id) REFERENCES trainings(id),
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (year_id) REFERENCES years(id)
);

CREATE TABLE IF NOT EXISTS training_histories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    assignment_id INTEGER NOT NULL,
    outcome TEXT NOT NULL, -- completed, absent, partial
    completion_date TEXT,
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    FOREIGN KEY (assignment_id) REFERENCES training_assignments(id)
);

-- RECURRING PROGRAMS
CREATE TABLE IF NOT EXISTS recurring_programs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    target_group TEXT NOT NULL, -- e.g. "ATE"
    hours INTEGER NOT NULL,
    recurrence_months INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS program_certifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    program_id INTEGER NOT NULL,
    last_completion_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT 1,
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    FOREIGN KEY (program_id) REFERENCES recurring_programs(id)
);

CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    program_id INTEGER NOT NULL,
    teacher_id INTEGER,
    date TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'scheduled', -- scheduled, completed, cancelled
    session_order INTEGER NOT NULL,
    FOREIGN KEY (program_id) REFERENCES recurring_programs(id),
    FOREIGN KEY (teacher_id) REFERENCES teachers(id)
);

CREATE TABLE IF NOT EXISTS session_attendances (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    employee_id INTEGER NOT NULL,
    present BOOLEAN NOT NULL DEFAULT 0,
    FOREIGN KEY (session_id) REFERENCES sessions(id),
    FOREIGN KEY (employee_id) REFERENCES employees(id)
);

CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    is_external BOOLEAN NOT NULL DEFAULT 1,
    employee_id INTEGER,
    is_active BOOLEAN NOT NULL DEFAULT 1,
    FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- UTILITY
CREATE TABLE IF NOT EXISTS system_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    log_type TEXT NOT NULL, -- import, audit, attendance, reallocation
    entity_type TEXT,
    entity_id INTEGER,
    action TEXT NOT NULL,
    payload TEXT NOT NULL, -- JSON
    timestamp TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS configurations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department_id);
CREATE INDEX IF NOT EXISTS idx_employees_budget ON employees(budget_profile_id);
CREATE INDEX IF NOT EXISTS idx_training_assignments_training ON training_assignments(training_id);
CREATE INDEX IF NOT EXISTS idx_training_assignments_dept ON training_assignments(department_id);
CREATE INDEX IF NOT EXISTS idx_training_assignments_year ON training_assignments(year_id);
CREATE INDEX IF NOT EXISTS idx_training_histories_employee ON training_histories(employee_id);
CREATE INDEX IF NOT EXISTS idx_training_histories_assignment ON training_histories(assignment_id);
CREATE INDEX IF NOT EXISTS idx_certifications_employee ON program_certifications(employee_id);
CREATE INDEX IF NOT EXISTS idx_sessions_program ON sessions(program_id);
CREATE INDEX IF NOT EXISTS idx_attendance_session ON session_attendances(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_employee ON session_attendances(employee_id);
