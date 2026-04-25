CREATE TABLE IF NOT EXISTS teacher_programs (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    program_id INTEGER NOT NULL,
    UNIQUE(teacher_id, program_id),
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
    FOREIGN KEY (program_id) REFERENCES recurring_programs(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_teacher_programs_teacher ON teacher_programs(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_programs_program ON teacher_programs(program_id);
