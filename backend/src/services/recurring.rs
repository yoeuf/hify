use sqlx::SqlitePool;
use crate::db::models::{RecurringProgram, ProgramCertification, Session, SessionAttendance, Teacher};
use anyhow::Result;

// RECURRING PROGRAMS
pub async fn list_recurring_programs(pool: &SqlitePool) -> Result<Vec<RecurringProgram>> {
    Ok(sqlx::query_as::<_, RecurringProgram>("SELECT * FROM recurring_programs").fetch_all(pool).await?)
}
pub async fn create_recurring_program(pool: &SqlitePool, rp: RecurringProgram) -> Result<RecurringProgram> {
    let res = sqlx::query("INSERT INTO recurring_programs (name, target_group, hours, recurrence_months) VALUES (?, ?, ?, ?)")
        .bind(&rp.name).bind(&rp.target_group).bind(rp.hours).bind(rp.recurrence_months)
        .execute(pool).await?;
    Ok(RecurringProgram { id: Some(res.last_insert_rowid()), ..rp })
}
pub async fn update_recurring_program(pool: &SqlitePool, id: i64, rp: RecurringProgram) -> Result<RecurringProgram> {
    sqlx::query("UPDATE recurring_programs SET name = ?, target_group = ?, hours = ?, recurrence_months = ? WHERE id = ?")
        .bind(&rp.name).bind(&rp.target_group).bind(rp.hours).bind(rp.recurrence_months).bind(id)
        .execute(pool).await?;
    Ok(RecurringProgram { id: Some(id), ..rp })
}
pub async fn delete_recurring_program(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM recurring_programs WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// PROGRAM CERTIFICATIONS
pub async fn list_program_certifications(pool: &SqlitePool) -> Result<Vec<ProgramCertification>> {
    Ok(sqlx::query_as::<_, ProgramCertification>("SELECT * FROM program_certifications").fetch_all(pool).await?)
}
pub async fn create_program_certification(pool: &SqlitePool, pc: ProgramCertification) -> Result<ProgramCertification> {
    let res = sqlx::query("INSERT INTO program_certifications (employee_id, program_id, last_completion_date, expiry_date, is_current) VALUES (?, ?, ?, ?, ?)")
        .bind(pc.employee_id).bind(pc.program_id).bind(&pc.last_completion_date).bind(&pc.expiry_date).bind(pc.is_current)
        .execute(pool).await?;
    Ok(ProgramCertification { id: Some(res.last_insert_rowid()), ..pc })
}
pub async fn update_program_certification(pool: &SqlitePool, id: i64, pc: ProgramCertification) -> Result<ProgramCertification> {
    sqlx::query("UPDATE program_certifications SET employee_id = ?, program_id = ?, last_completion_date = ?, expiry_date = ?, is_current = ? WHERE id = ?")
        .bind(pc.employee_id).bind(pc.program_id).bind(&pc.last_completion_date).bind(&pc.expiry_date).bind(pc.is_current).bind(id)
        .execute(pool).await?;
    Ok(ProgramCertification { id: Some(id), ..pc })
}
pub async fn delete_program_certification(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM program_certifications WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// SESSIONS
pub async fn list_sessions(pool: &SqlitePool) -> Result<Vec<Session>> {
    Ok(sqlx::query_as::<_, Session>("SELECT * FROM sessions").fetch_all(pool).await?)
}
pub async fn create_session(pool: &SqlitePool, session: Session) -> Result<Session> {
    let res = sqlx::query("INSERT INTO sessions (program_id, teacher_id, date, duration_minutes, status, session_order) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(session.program_id).bind(session.teacher_id).bind(&session.date).bind(session.duration_minutes).bind(&session.status).bind(session.session_order)
        .execute(pool).await?;
    Ok(Session { id: Some(res.last_insert_rowid()), ..session })
}
pub async fn update_session(pool: &SqlitePool, id: i64, session: Session) -> Result<Session> {
    sqlx::query("UPDATE sessions SET program_id = ?, teacher_id = ?, date = ?, duration_minutes = ?, status = ?, session_order = ? WHERE id = ?")
        .bind(session.program_id).bind(session.teacher_id).bind(&session.date).bind(session.duration_minutes).bind(&session.status).bind(session.session_order).bind(id)
        .execute(pool).await?;
    Ok(Session { id: Some(id), ..session })
}
pub async fn delete_session(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM sessions WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// SESSION ATTENDANCES
pub async fn list_session_attendances(pool: &SqlitePool) -> Result<Vec<SessionAttendance>> {
    Ok(sqlx::query_as::<_, SessionAttendance>("SELECT * FROM session_attendances").fetch_all(pool).await?)
}
pub async fn create_session_attendance(pool: &SqlitePool, sa: SessionAttendance) -> Result<SessionAttendance> {
    let res = sqlx::query("INSERT INTO session_attendances (session_id, employee_id, present) VALUES (?, ?, ?)")
        .bind(sa.session_id).bind(sa.employee_id).bind(sa.present)
        .execute(pool).await?;
    Ok(SessionAttendance { id: Some(res.last_insert_rowid()), ..sa })
}
pub async fn update_session_attendance(pool: &SqlitePool, id: i64, sa: SessionAttendance) -> Result<SessionAttendance> {
    sqlx::query("UPDATE session_attendances SET session_id = ?, employee_id = ?, present = ? WHERE id = ?")
        .bind(sa.session_id).bind(sa.employee_id).bind(sa.present).bind(id)
        .execute(pool).await?;
    Ok(SessionAttendance { id: Some(id), ..sa })
}
pub async fn delete_session_attendance(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM session_attendances WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// TEACHERS
pub async fn list_teachers(pool: &SqlitePool) -> Result<Vec<Teacher>> {
    Ok(sqlx::query_as::<_, Teacher>("SELECT * FROM teachers").fetch_all(pool).await?)
}
pub async fn create_teacher(pool: &SqlitePool, teacher: Teacher) -> Result<Teacher> {
    let res = sqlx::query("INSERT INTO teachers (name, email, phone, is_external, employee_id, is_active) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(&teacher.name).bind(&teacher.email).bind(&teacher.phone).bind(teacher.is_external).bind(teacher.employee_id).bind(teacher.is_active)
        .execute(pool).await?;
    Ok(Teacher { id: Some(res.last_insert_rowid()), ..teacher })
}
pub async fn update_teacher(pool: &SqlitePool, id: i64, teacher: Teacher) -> Result<Teacher> {
    sqlx::query("UPDATE teachers SET name = ?, email = ?, phone = ?, is_external = ?, employee_id = ?, is_active = ? WHERE id = ?")
        .bind(&teacher.name).bind(&teacher.email).bind(&teacher.phone).bind(teacher.is_external).bind(teacher.employee_id).bind(teacher.is_active).bind(id)
        .execute(pool).await?;
    Ok(Teacher { id: Some(id), ..teacher })
}
pub async fn delete_teacher(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM teachers WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}
