-- Simplify the recurring-program session model.
--
-- A session is now a single "refresh" event that carries the program's full
-- hours (a recurring program is 1–6h), so per-session duration and ordering no
-- longer make sense. Drop `duration_minutes` and `session_order`.
--
-- SQLite can't drop columns cleanly on older versions, and per the redesign the
-- existing session data is wiped, so we recreate the table. Attendances and
-- proofs reference sessions, so they are cleared first to avoid dangling rows.

DELETE FROM session_attendances;
DELETE FROM session_proofs;
DROP TABLE IF EXISTS sessions;

CREATE TABLE sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    program_id INTEGER NOT NULL,
    teacher_id INTEGER,
    date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'scheduled', -- scheduled, completed, cancelled
    FOREIGN KEY (program_id) REFERENCES recurring_programs(id),
    FOREIGN KEY (teacher_id) REFERENCES teachers(id)
);
