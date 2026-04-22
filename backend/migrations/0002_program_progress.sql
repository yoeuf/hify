-- 0002_program_progress.sql
-- Replace program_certifications with program_progress (hours-based tracking)

DROP INDEX IF EXISTS idx_certifications_employee;
DROP TABLE IF EXISTS program_certifications;

CREATE TABLE IF NOT EXISTS program_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    program_id INTEGER NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT 0,
    expiry_date TEXT,
    hours_count REAL NOT NULL DEFAULT 0,
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    FOREIGN KEY (program_id) REFERENCES recurring_programs(id),
    UNIQUE(employee_id, program_id)
);

CREATE INDEX IF NOT EXISTS idx_progress_employee ON program_progress(employee_id);
CREATE INDEX IF NOT EXISTS idx_progress_program  ON program_progress(program_id);

CREATE TABLE IF NOT EXISTS session_proofs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    file_path TEXT NOT NULL,
    mime_type TEXT,
    uploaded_at TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_proofs_session ON session_proofs(session_id);
