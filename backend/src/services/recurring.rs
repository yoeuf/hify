use sqlx::SqlitePool;
use serde_json::json;
use crate::db::models::{RecurringProgram, ProgramProgress, Session, SessionAttendance, SessionProof, Teacher, TeacherProgram, LogType};
use crate::services::system::write_log;
use anyhow::{Result, anyhow};
use chrono::{NaiveDate, Months, Utc};

// RECURRING PROGRAMS
pub async fn list_recurring_programs(pool: &SqlitePool) -> Result<Vec<RecurringProgram>> {
    Ok(sqlx::query_as::<_, RecurringProgram>("SELECT * FROM recurring_programs").fetch_all(pool).await?)
}
pub async fn get_recurring_program(pool: &SqlitePool, id: i64) -> Result<RecurringProgram> {
    Ok(sqlx::query_as::<_, RecurringProgram>("SELECT * FROM recurring_programs WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_recurring_program(pool: &SqlitePool, rp: RecurringProgram) -> Result<RecurringProgram> {
    let res = sqlx::query("INSERT INTO recurring_programs (name, target_group, hours, recurrence_months) VALUES (?, ?, ?, ?)")
        .bind(&rp.name).bind(&rp.target_group).bind(rp.hours).bind(rp.recurrence_months)
        .execute(pool).await?;
    let created = RecurringProgram { id: Some(res.last_insert_rowid()), ..rp };
    write_log(pool, LogType::Audit, "RecurringProgram", created.id, "created", json!({"name": created.name})).await;
    Ok(created)
}
pub async fn update_recurring_program(pool: &SqlitePool, id: i64, rp: RecurringProgram) -> Result<RecurringProgram> {
    sqlx::query("UPDATE recurring_programs SET name = ?, target_group = ?, hours = ?, recurrence_months = ? WHERE id = ?")
        .bind(&rp.name).bind(&rp.target_group).bind(rp.hours).bind(rp.recurrence_months).bind(id)
        .execute(pool).await?;
    write_log(pool, LogType::Audit, "RecurringProgram", Some(id), "updated", json!({"name": rp.name})).await;
    Ok(RecurringProgram { id: Some(id), ..rp })
}
pub async fn delete_recurring_program(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM recurring_programs WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    write_log(pool, LogType::Audit, "RecurringProgram", Some(id), "deleted", json!({})).await;
    Ok(())
}

// PROGRAM PROGRESS
pub async fn list_program_progress(pool: &SqlitePool) -> Result<Vec<ProgramProgress>> {
    Ok(sqlx::query_as::<_, ProgramProgress>("SELECT * FROM program_progress").fetch_all(pool).await?)
}
pub async fn get_program_progress(pool: &SqlitePool, id: i64) -> Result<ProgramProgress> {
    Ok(sqlx::query_as::<_, ProgramProgress>("SELECT * FROM program_progress WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_program_progress(pool: &SqlitePool, pp: ProgramProgress) -> Result<ProgramProgress> {
    let res = sqlx::query("INSERT INTO program_progress (employee_id, program_id, is_current, expiry_date, hours_count) VALUES (?, ?, ?, ?, ?)")
        .bind(pp.employee_id).bind(pp.program_id).bind(pp.is_current).bind(&pp.expiry_date).bind(pp.hours_count)
        .execute(pool).await?;
    Ok(ProgramProgress { id: Some(res.last_insert_rowid()), ..pp })
}
pub async fn update_program_progress(pool: &SqlitePool, id: i64, pp: ProgramProgress) -> Result<ProgramProgress> {
    sqlx::query("UPDATE program_progress SET employee_id = ?, program_id = ?, is_current = ?, expiry_date = ?, hours_count = ? WHERE id = ?")
        .bind(pp.employee_id).bind(pp.program_id).bind(pp.is_current).bind(&pp.expiry_date).bind(pp.hours_count).bind(id)
        .execute(pool).await?;
    Ok(ProgramProgress { id: Some(id), ..pp })
}
pub async fn delete_program_progress(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM program_progress WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// SESSIONS
pub async fn list_sessions(pool: &SqlitePool) -> Result<Vec<Session>> {
    Ok(sqlx::query_as::<_, Session>("SELECT * FROM sessions").fetch_all(pool).await?)
}
pub async fn get_session(pool: &SqlitePool, id: i64) -> Result<Session> {
    Ok(sqlx::query_as::<_, Session>("SELECT * FROM sessions WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_session(pool: &SqlitePool, session: Session) -> Result<Session> {
    // Enforce: if a teacher is specified they must be assigned to this program.
    if let Some(tid) = session.teacher_id {
        let assigned: Option<(i64,)> = sqlx::query_as(
            "SELECT id FROM teacher_programs WHERE teacher_id = ? AND program_id = ?",
        )
        .bind(tid)
        .bind(session.program_id)
        .fetch_optional(pool)
        .await?;
        if assigned.is_none() {
            return Err(anyhow!(
                "Teacher {} is not assigned to program {}",
                tid, session.program_id
            ));
        }
    }
    let res = sqlx::query("INSERT INTO sessions (program_id, teacher_id, date, duration_minutes, status, session_order) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(session.program_id).bind(session.teacher_id).bind(&session.date).bind(session.duration_minutes).bind(&session.status).bind(session.session_order)
        .execute(pool).await?;
    let created = Session { id: Some(res.last_insert_rowid()), ..session };
    write_log(pool, LogType::Audit, "Session", created.id, "created", json!({"program_id": created.program_id, "date": created.date})).await;
    Ok(created)
}
pub async fn update_session(pool: &SqlitePool, id: i64, session: Session) -> Result<Session> {
    sqlx::query("UPDATE sessions SET program_id = ?, teacher_id = ?, date = ?, duration_minutes = ?, status = ?, session_order = ? WHERE id = ?")
        .bind(session.program_id).bind(session.teacher_id).bind(&session.date).bind(session.duration_minutes).bind(&session.status).bind(session.session_order).bind(id)
        .execute(pool).await?;
    write_log(pool, LogType::Audit, "Session", Some(id), "updated", json!({"date": session.date, "status": format!("{:?}", session.status)})).await;
    Ok(Session { id: Some(id), ..session })
}
pub async fn delete_session(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM session_attendances WHERE session_id = ?").bind(id).execute(pool).await?;
    sqlx::query("DELETE FROM session_proofs WHERE session_id = ?").bind(id).execute(pool).await?;
    sqlx::query("DELETE FROM sessions WHERE id = ?").bind(id).execute(pool).await?;
    write_log(pool, LogType::Audit, "Session", Some(id), "deleted", json!({})).await;
    Ok(())
}

// SESSION ATTENDANCES
pub async fn list_session_attendances(pool: &SqlitePool) -> Result<Vec<SessionAttendance>> {
    Ok(sqlx::query_as::<_, SessionAttendance>("SELECT * FROM session_attendances").fetch_all(pool).await?)
}
pub async fn get_session_attendance(pool: &SqlitePool, id: i64) -> Result<SessionAttendance> {
    Ok(sqlx::query_as::<_, SessionAttendance>("SELECT * FROM session_attendances WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_session_attendance(pool: &SqlitePool, sa: SessionAttendance) -> Result<SessionAttendance> {
    let res = sqlx::query("INSERT INTO session_attendances (session_id, employee_id, present) VALUES (?, ?, ?)")
        .bind(sa.session_id).bind(sa.employee_id).bind(sa.present)
        .execute(pool).await?;
    let created = SessionAttendance { id: Some(res.last_insert_rowid()), ..sa };
    if let Some(program_id) = program_id_of_session(pool, created.session_id).await? {
        recompute_employee_program(pool, created.employee_id, program_id).await?;
    }
    write_log(pool, LogType::Attendance, "SessionAttendance", created.id, "created",
        json!({"session_id": created.session_id, "employee_id": created.employee_id, "present": created.present})).await;
    Ok(created)
}
pub async fn update_session_attendance(pool: &SqlitePool, id: i64, sa: SessionAttendance) -> Result<SessionAttendance> {
    sqlx::query("UPDATE session_attendances SET session_id = ?, employee_id = ?, present = ? WHERE id = ?")
        .bind(sa.session_id).bind(sa.employee_id).bind(sa.present).bind(id)
        .execute(pool).await?;
    let updated = SessionAttendance { id: Some(id), ..sa };
    if let Some(program_id) = program_id_of_session(pool, updated.session_id).await? {
        recompute_employee_program(pool, updated.employee_id, program_id).await?;
    }
    write_log(pool, LogType::Attendance, "SessionAttendance", Some(id), "updated",
        json!({"session_id": updated.session_id, "employee_id": updated.employee_id, "present": updated.present})).await;
    Ok(updated)
}
pub async fn delete_session_attendance(pool: &SqlitePool, id: i64) -> Result<()> {
    let row: Option<(i64, i64)> = sqlx::query_as("SELECT session_id, employee_id FROM session_attendances WHERE id = ?")
        .bind(id).fetch_optional(pool).await?;
    sqlx::query("DELETE FROM session_attendances WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    if let Some((session_id, employee_id)) = row {
        if let Some(program_id) = program_id_of_session(pool, session_id).await? {
            recompute_employee_program(pool, employee_id, program_id).await?;
        }
        write_log(pool, LogType::Attendance, "SessionAttendance", Some(id), "deleted",
            json!({"session_id": session_id, "employee_id": employee_id})).await;
    }
    Ok(())
}

// TEACHERS
pub async fn list_teachers(pool: &SqlitePool) -> Result<Vec<Teacher>> {
    Ok(sqlx::query_as::<_, Teacher>("SELECT * FROM teachers").fetch_all(pool).await?)
}
pub async fn get_teacher(pool: &SqlitePool, id: i64) -> Result<Teacher> {
    Ok(sqlx::query_as::<_, Teacher>("SELECT * FROM teachers WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_teacher(pool: &SqlitePool, teacher: Teacher) -> Result<Teacher> {
    let created = if let Some(id) = teacher.id {
        sqlx::query("INSERT INTO teachers (id, name, email, phone, is_external, employee_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind(id).bind(&teacher.name).bind(&teacher.email).bind(&teacher.phone).bind(teacher.is_external).bind(teacher.employee_id).bind(teacher.is_active)
            .execute(pool).await?;
        teacher
    } else {
        let res = sqlx::query("INSERT INTO teachers (name, email, phone, is_external, employee_id, is_active) VALUES (?, ?, ?, ?, ?, ?)")
            .bind(&teacher.name).bind(&teacher.email).bind(&teacher.phone).bind(teacher.is_external).bind(teacher.employee_id).bind(teacher.is_active)
            .execute(pool).await?;
        Teacher { id: Some(res.last_insert_rowid()), ..teacher }
    };
    
    write_log(pool, LogType::Audit, "Teacher", created.id, "created", json!({"name": created.name})).await;
    Ok(created)
}
pub async fn update_teacher(pool: &SqlitePool, id: i64, teacher: Teacher) -> Result<Teacher> {
    sqlx::query("UPDATE teachers SET name = ?, email = ?, phone = ?, is_external = ?, employee_id = ?, is_active = ? WHERE id = ?")
        .bind(&teacher.name).bind(&teacher.email).bind(&teacher.phone).bind(teacher.is_external).bind(teacher.employee_id).bind(teacher.is_active).bind(id)
        .execute(pool).await?;
    write_log(pool, LogType::Audit, "Teacher", Some(id), "updated", json!({"name": teacher.name})).await;
    Ok(Teacher { id: Some(id), ..teacher })
}
pub async fn delete_teacher(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM teachers WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    write_log(pool, LogType::Audit, "Teacher", Some(id), "deleted", json!({})).await;
    Ok(())
}

// SESSION PROOFS
pub async fn list_session_proofs(pool: &SqlitePool) -> Result<Vec<SessionProof>> {
    Ok(sqlx::query_as::<_, SessionProof>("SELECT * FROM session_proofs").fetch_all(pool).await?)
}
pub async fn get_session_proof(pool: &SqlitePool, id: i64) -> Result<SessionProof> {
    Ok(sqlx::query_as::<_, SessionProof>("SELECT * FROM session_proofs WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_session_proof(pool: &SqlitePool, sp: SessionProof) -> Result<SessionProof> {
    let uploaded_at = if sp.uploaded_at.is_empty() {
        Utc::now().format("%Y-%m-%d").to_string()
    } else {
        sp.uploaded_at.clone()
    };
    let res = sqlx::query("INSERT INTO session_proofs (session_id, file_path, mime_type, uploaded_at) VALUES (?, ?, ?, ?)")
        .bind(sp.session_id).bind(&sp.file_path).bind(&sp.mime_type).bind(&uploaded_at)
        .execute(pool).await?;
    let created = SessionProof { id: Some(res.last_insert_rowid()), uploaded_at, ..sp };
    write_log(pool, LogType::Audit, "SessionProof", created.id, "created", json!({"session_id": created.session_id})).await;
    Ok(created)
}
pub async fn update_session_proof(pool: &SqlitePool, id: i64, sp: SessionProof) -> Result<SessionProof> {
    sqlx::query("UPDATE session_proofs SET session_id = ?, file_path = ?, mime_type = ?, uploaded_at = ? WHERE id = ?")
        .bind(sp.session_id).bind(&sp.file_path).bind(&sp.mime_type).bind(&sp.uploaded_at).bind(id)
        .execute(pool).await?;
    write_log(pool, LogType::Audit, "SessionProof", Some(id), "updated", json!({"session_id": sp.session_id})).await;
    Ok(SessionProof { id: Some(id), ..sp })
}
pub async fn delete_session_proof(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM session_proofs WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    write_log(pool, LogType::Audit, "SessionProof", Some(id), "deleted", json!({})).await;
    Ok(())
}

// ============================================================
// PROGRESS COMPUTATION
// ============================================================

async fn program_id_of_session(pool: &SqlitePool, session_id: i64) -> Result<Option<i64>> {
    let row: Option<(i64,)> = sqlx::query_as("SELECT program_id FROM sessions WHERE id = ?")
        .bind(session_id).fetch_optional(pool).await?;
    Ok(row.map(|r| r.0))
}

/// Replays all attended, completed sessions for (employee, program) in date order,
/// accumulating hours. Each time the running total reaches `program.hours`,
/// marks a completed cycle: is_current=true, expiry = session_date + recurrence_months,
/// resets hours_count to 0. Final state is upserted into program_progress.
pub async fn recompute_employee_program(pool: &SqlitePool, employee_id: i64, program_id: i64) -> Result<ProgramProgress> {
    let program: Option<RecurringProgram> = sqlx::query_as("SELECT * FROM recurring_programs WHERE id = ?")
        .bind(program_id).fetch_optional(pool).await?;
    let program = program.ok_or_else(|| anyhow!("program not found: {program_id}"))?;
    let threshold = program.hours as f64;
    let recurrence = program.recurrence_months;

    let rows: Vec<(String, i32)> = sqlx::query_as(
        "SELECT s.date, s.duration_minutes
         FROM session_attendances sa
         JOIN sessions s ON s.id = sa.session_id
         WHERE sa.employee_id = ? AND s.program_id = ?
           AND sa.present = 1 AND s.status = 'completed'
         ORDER BY s.date ASC, s.id ASC",
    )
    .bind(employee_id).bind(program_id)
    .fetch_all(pool).await?;

    let mut hours: f64 = 0.0;
    let mut is_current = false;
    let mut expiry: Option<String> = None;

    for (date_str, minutes) in rows {
        hours += (minutes as f64) / 60.0;
        if hours >= threshold && threshold > 0.0 {
            is_current = true;
            expiry = add_months(&date_str, recurrence);
            hours = 0.0;
        }
    }

    // Upsert
    sqlx::query(
        "INSERT INTO program_progress (employee_id, program_id, is_current, expiry_date, hours_count)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(employee_id, program_id) DO UPDATE SET
             is_current = excluded.is_current,
             expiry_date = excluded.expiry_date,
             hours_count = excluded.hours_count",
    )
    .bind(employee_id).bind(program_id).bind(is_current).bind(&expiry).bind(hours)
    .execute(pool).await?;

    let progress: ProgramProgress = sqlx::query_as(
        "SELECT * FROM program_progress WHERE employee_id = ? AND program_id = ?",
    )
    .bind(employee_id).bind(program_id)
    .fetch_one(pool).await?;

    Ok(progress)
}

/// Rebuild program_progress rows for every employee who has attendance in this program.
pub async fn recompute_program(pool: &SqlitePool, program_id: i64) -> Result<u64> {
    sqlx::query("DELETE FROM program_progress WHERE program_id = ?")
        .bind(program_id).execute(pool).await?;

    let employees: Vec<(i64,)> = sqlx::query_as(
        "SELECT DISTINCT sa.employee_id
         FROM session_attendances sa
         JOIN sessions s ON s.id = sa.session_id
         WHERE s.program_id = ?",
    )
    .bind(program_id).fetch_all(pool).await?;

    let mut count = 0u64;
    for (employee_id,) in employees {
        recompute_employee_program(pool, employee_id, program_id).await?;
        count += 1;
    }
    Ok(count)
}

// ATE PROGRESS SEEDING

/// Upsert a certified program_progress row (is_current=1, expiry=today+recurrence, hours_count=0)
/// for every ATE recurring program. Called when an employee is first converted to ATE.
/// Overwrites any existing placeholder rows.
pub async fn certify_employee_ate_progress(pool: &SqlitePool, employee_id: i64) -> Result<usize> {
    let programs: Vec<(i64, i32)> = sqlx::query_as(
        "SELECT id, recurrence_months FROM recurring_programs WHERE lower(target_group) = 'ate'",
    )
    .fetch_all(pool)
    .await?;

    let today = Utc::now().format("%Y-%m-%d").to_string();
    let mut seeded = 0usize;
    for (program_id, recurrence_months) in programs {
        let expiry = add_months(&today, recurrence_months);
        sqlx::query(
            "INSERT INTO program_progress (employee_id, program_id, is_current, expiry_date, hours_count)
             VALUES (?, ?, 1, ?, 0.0)
             ON CONFLICT(employee_id, program_id) DO UPDATE SET
               is_current  = 1,
               expiry_date = excluded.expiry_date,
               hours_count = 0.0",
        )
        .bind(employee_id)
        .bind(program_id)
        .bind(&expiry)
        .execute(pool)
        .await?;
        seeded += 1;
    }
    Ok(seeded)
}

/// Insert a program_progress row (is_current=false, expiry=start_date+recurrence, hours=0)
/// for every ATE recurring program this ATE employee doesn't have yet.
/// Returns the number of rows inserted.
pub async fn seed_employee_ate_progress(pool: &SqlitePool, employee_id: i64) -> Result<usize> {
    let row: Option<(String, Option<String>)> = sqlx::query_as(
        "SELECT ate_status, start_date FROM employees WHERE id = ?",
    )
    .bind(employee_id)
    .fetch_optional(pool)
    .await?;

    let (_ate_status, start_date) = match row {
        Some(r) if r.0 != "none" => r,
        _ => return Ok(0),
    };

    let start = match start_date {
        Some(s) if !s.is_empty() => s,
        _ => return Ok(0),
    };

    let programs: Vec<(i64, i32)> = sqlx::query_as(
        "SELECT id, recurrence_months FROM recurring_programs WHERE lower(target_group) = 'ate'",
    )
    .fetch_all(pool)
    .await?;

    let mut seeded = 0usize;
    for (program_id, recurrence_months) in programs {
        let expiry = add_months(&start, recurrence_months);
        let res = sqlx::query(
            "INSERT OR IGNORE INTO program_progress \
             (employee_id, program_id, is_current, expiry_date, hours_count) \
             VALUES (?, ?, 0, ?, 0.0)",
        )
        .bind(employee_id)
        .bind(program_id)
        .bind(&expiry)
        .execute(pool)
        .await?;
        if res.rows_affected() > 0 {
            seeded += 1;
        }
    }
    Ok(seeded)
}

/// Seed all ATE employees who are missing program_progress rows.
/// Returns total rows inserted across all employees.
pub async fn seed_all_ate_progress(pool: &SqlitePool) -> Result<usize> {
    let ids: Vec<(i64,)> =
        sqlx::query_as("SELECT id FROM employees WHERE ate_status != 'none'")
            .fetch_all(pool)
            .await?;

    let mut total = 0usize;
    for (id,) in ids {
        total += seed_employee_ate_progress(pool, id).await?;
    }
    Ok(total)
}

// TEACHER PROGRAMS
pub async fn list_teacher_programs(pool: &SqlitePool) -> Result<Vec<TeacherProgram>> {
    Ok(sqlx::query_as::<_, TeacherProgram>("SELECT * FROM teacher_programs").fetch_all(pool).await?)
}
pub async fn get_teacher_program(pool: &SqlitePool, id: i64) -> Result<TeacherProgram> {
    Ok(sqlx::query_as::<_, TeacherProgram>("SELECT * FROM teacher_programs WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_teacher_program(pool: &SqlitePool, tp: TeacherProgram) -> Result<TeacherProgram> {
    let res = sqlx::query(
        "INSERT OR IGNORE INTO teacher_programs (teacher_id, program_id) VALUES (?, ?)",
    )
    .bind(tp.teacher_id)
    .bind(tp.program_id)
    .execute(pool)
    .await?;
    let id = if res.rows_affected() > 0 {
        res.last_insert_rowid()
    } else {
        sqlx::query_scalar::<_, i64>(
            "SELECT id FROM teacher_programs WHERE teacher_id = ? AND program_id = ?",
        )
        .bind(tp.teacher_id)
        .bind(tp.program_id)
        .fetch_one(pool)
        .await?
    };
    let created = TeacherProgram { id: Some(id), ..tp };
    write_log(pool, LogType::Audit, "TeacherProgram", created.id, "created",
        json!({"teacher_id": created.teacher_id, "program_id": created.program_id})).await;
    Ok(created)
}
pub async fn delete_teacher_program(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM teacher_programs WHERE id = ?").bind(id).execute(pool).await?;
    write_log(pool, LogType::Audit, "TeacherProgram", Some(id), "deleted", json!({})).await;
    Ok(())
}

fn add_months(date_str: &str, months: i32) -> Option<String> {
    let d = NaiveDate::parse_from_str(date_str, "%Y-%m-%d").ok()?;
    let out = if months >= 0 {
        d.checked_add_months(Months::new(months as u32))
    } else {
        d.checked_sub_months(Months::new((-months) as u32))
    };
    out.map(|x| x.format("%Y-%m-%d").to_string())
}
