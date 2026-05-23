use aes_gcm::{Aes256Gcm, Key, Nonce, aead::{Aead, KeyInit}};
use rand::{RngCore, rngs::OsRng};
use sqlx::{SqlitePool, Acquire};
use serde_json::Value;
use crate::db::models::{
    SystemLog, LogType, DbBackup, WebUserBackup,
    Year, Department, BudgetProfile, Configuration,
    Employee, Training, RecurringProgram, Teacher, TeacherProgram,
    TrainingAssignment, TrainingHistory,
    Session, SessionProof, SessionAttendance, ProgramProgress,
};
use anyhow::Result;
use chrono::Utc;

const MAGIC: &[u8] = b"HIFY";

pub fn encrypt_backup(json_bytes: &[u8], passphrase: &str) -> anyhow::Result<Vec<u8>> {
    let mut salt = [0u8; 16];
    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut salt);
    OsRng.fill_bytes(&mut nonce_bytes);

    let mut key = [0u8; 32];
    argon2::Argon2::default()
        .hash_password_into(passphrase.as_bytes(), &salt, &mut key)
        .map_err(|e| anyhow::anyhow!("Key derivation failed: {}", e))?;

    let cipher = Aes256Gcm::new(Key::<Aes256Gcm>::from_slice(&key));
    let ciphertext = cipher
        .encrypt(Nonce::from_slice(&nonce_bytes), json_bytes)
        .map_err(|_| anyhow::anyhow!("Encryption failed"))?;

    let mut out = Vec::with_capacity(4 + 1 + 16 + 12 + ciphertext.len());
    out.extend_from_slice(MAGIC);
    out.push(1u8);
    out.extend_from_slice(&salt);
    out.extend_from_slice(&nonce_bytes);
    out.extend_from_slice(&ciphertext);
    Ok(out)
}

pub fn decrypt_backup(data: &[u8], passphrase: &str) -> anyhow::Result<Vec<u8>> {
    if data.len() < 33 || &data[..4] != MAGIC {
        return Err(anyhow::anyhow!("Not a valid Hify backup file"));
    }
    let salt = &data[5..21];
    let nonce_bytes = &data[21..33];
    let ciphertext = &data[33..];

    let mut key = [0u8; 32];
    argon2::Argon2::default()
        .hash_password_into(passphrase.as_bytes(), salt, &mut key)
        .map_err(|e| anyhow::anyhow!("Key derivation failed: {}", e))?;

    let cipher = Aes256Gcm::new(Key::<Aes256Gcm>::from_slice(&key));
    cipher
        .decrypt(Nonce::from_slice(nonce_bytes), ciphertext)
        .map_err(|_| anyhow::anyhow!("Wrong passphrase or corrupted file"))
}

pub async fn list_logs(pool: &SqlitePool) -> Result<Vec<SystemLog>> {
    Ok(sqlx::query_as::<_, SystemLog>("SELECT * FROM system_logs ORDER BY id DESC").fetch_all(pool).await?)
}
pub async fn get_log(pool: &SqlitePool, id: i64) -> Result<SystemLog> {
    Ok(sqlx::query_as::<_, SystemLog>("SELECT * FROM system_logs WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_log(pool: &SqlitePool, log: SystemLog) -> Result<SystemLog> {
    let res = sqlx::query("INSERT INTO system_logs (log_type, entity_type, entity_id, action, payload, timestamp) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(&log.log_type).bind(&log.entity_type).bind(log.entity_id).bind(&log.action).bind(&log.payload).bind(&log.timestamp)
        .execute(pool).await?;
    Ok(SystemLog { id: Some(res.last_insert_rowid()), ..log })
}
pub async fn delete_log(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM system_logs WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

/// Fire-and-forget audit helper — errors are swallowed so logging never breaks CRUD.
pub async fn write_log(pool: &SqlitePool, log_type: LogType, entity_type: &str, entity_id: Option<i64>, action: &str, payload: Value) {
    let log = SystemLog {
        id: None,
        log_type,
        entity_type: Some(entity_type.to_string()),
        entity_id,
        action: action.to_string(),
        payload: payload.to_string(),
        timestamp: Utc::now().format("%Y-%m-%dT%H:%M:%SZ").to_string(),
    };
    let _ = create_log(pool, log).await;
}

pub async fn wipe_db(pool: &SqlitePool) -> Result<()> {
    // Acquire a single connection so the PRAGMA and transaction run on the same connection.
    // SQLite ignores PRAGMA foreign_keys changes inside a transaction, so we set it before
    // beginning and restore it after committing.
    let mut conn = pool.acquire().await?;

    sqlx::query("PRAGMA foreign_keys = OFF").execute(&mut *conn).await?;

    // Kept: web_users (auth accounts), budget_profiles (per-diem templates), configurations (app settings)
    let mut tx = conn.begin().await?;
    sqlx::query("DELETE FROM training_histories").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM session_attendances").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM session_proofs").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM program_progress").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM teacher_programs").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM sessions").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM training_assignments").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM recurring_programs").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM trainings").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM teachers").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM employees").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM system_logs").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM departments").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM years").execute(&mut *tx).await?;
    tx.commit().await?;

    sqlx::query("PRAGMA foreign_keys = ON").execute(&mut *conn).await?;
    Ok(())
}

pub async fn export_db(pool: &SqlitePool) -> Result<DbBackup> {
    Ok(DbBackup {
        exported_at: Utc::now().format("%Y-%m-%dT%H:%M:%SZ").to_string(),
        version: "1".to_string(),
        years:               sqlx::query_as::<_, Year>              ("SELECT * FROM years")               .fetch_all(pool).await?,
        departments:         sqlx::query_as::<_, Department>        ("SELECT * FROM departments")          .fetch_all(pool).await?,
        budget_profiles:     sqlx::query_as::<_, BudgetProfile>     ("SELECT * FROM budget_profiles")      .fetch_all(pool).await?,
        configurations:      sqlx::query_as::<_, Configuration>     ("SELECT * FROM configurations")       .fetch_all(pool).await?,
        web_users:           sqlx::query_as::<_, WebUserBackup>     ("SELECT id, username, password_hash, password_plain, department_id, is_active, created_at FROM web_users") .fetch_all(pool).await?,
        employees:           sqlx::query_as::<_, Employee>          ("SELECT * FROM employees")            .fetch_all(pool).await?,
        trainings:           sqlx::query_as::<_, Training>          ("SELECT * FROM trainings")            .fetch_all(pool).await?,
        recurring_programs:  sqlx::query_as::<_, RecurringProgram>  ("SELECT * FROM recurring_programs")   .fetch_all(pool).await?,
        teachers:            sqlx::query_as::<_, Teacher>           ("SELECT * FROM teachers")             .fetch_all(pool).await?,
        teacher_programs:    sqlx::query_as::<_, TeacherProgram>    ("SELECT * FROM teacher_programs")     .fetch_all(pool).await?,
        training_assignments:sqlx::query_as::<_, TrainingAssignment>("SELECT id, training_id, department_id, year_id, duration_days, status, is_reallocated, budget_override, notes, start_month, end_date, realized_budget, realized_cout_stage, realized_frais_mission, realized_frais_hebt_rest, realized_frais_formation FROM training_assignments").fetch_all(pool).await?,
        training_histories:  sqlx::query_as::<_, TrainingHistory>   ("SELECT * FROM training_histories")   .fetch_all(pool).await?,
        sessions:            sqlx::query_as::<_, Session>           ("SELECT * FROM sessions")             .fetch_all(pool).await?,
        session_proofs:      sqlx::query_as::<_, SessionProof>      ("SELECT * FROM session_proofs")       .fetch_all(pool).await?,
        session_attendances: sqlx::query_as::<_, SessionAttendance> ("SELECT * FROM session_attendances")  .fetch_all(pool).await?,
        program_progress:    sqlx::query_as::<_, ProgramProgress>   ("SELECT * FROM program_progress")     .fetch_all(pool).await?,
        system_logs:         sqlx::query_as::<_, SystemLog>         ("SELECT * FROM system_logs")          .fetch_all(pool).await?,
    })
}

pub async fn import_db(pool: &SqlitePool, backup: DbBackup) -> Result<()> {
    wipe_db(pool).await?;

    // Use a single connection with FK constraints off for the entire import,
    // mirroring wipe_db. This prevents FK violations from connection-state
    // bleed-through and lets us delete the tables wipe_db intentionally kept.
    let mut conn = pool.acquire().await?;
    sqlx::query("PRAGMA foreign_keys = OFF").execute(&mut *conn).await?;
    let mut tx = conn.begin().await?;

    sqlx::query("DELETE FROM budget_profiles").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM configurations").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM web_users").execute(&mut *tx).await?;

    for r in &backup.years {
        sqlx::query("INSERT INTO years (id, value) VALUES (?, ?)")
            .bind(r.id).bind(r.value).execute(&mut *tx).await?;
    }
    for r in &backup.departments {
        sqlx::query("INSERT INTO departments (id, name) VALUES (?, ?)")
            .bind(r.id).bind(&r.name).execute(&mut *tx).await?;
    }
    for r in &backup.budget_profiles {
        sqlx::query("INSERT INTO budget_profiles (id, name, mission_fee, transport_fee, max_days, mission_per_night, transport_per_night) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind(r.id).bind(&r.name).bind(r.mission_fee).bind(r.transport_fee).bind(r.max_days).bind(r.mission_per_night).bind(r.transport_per_night)
            .execute(&mut *tx).await?;
    }
    for r in &backup.configurations {
        sqlx::query("INSERT INTO configurations (id, key, value) VALUES (?, ?, ?)")
            .bind(r.id).bind(&r.key).bind(&r.value).execute(&mut *tx).await?;
    }
    for r in &backup.web_users {
        sqlx::query("INSERT INTO web_users (id, username, password_hash, password_plain, department_id, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind(r.id).bind(&r.username).bind(&r.password_hash).bind(&r.password_plain).bind(r.department_id).bind(r.is_active).bind(&r.created_at)
            .execute(&mut *tx).await?;
    }
    for r in &backup.employees {
        sqlx::query("INSERT INTO employees (id, name, speciality, grade, department_id, budget_profile_id, ate_status, is_active, start_date, sub_department, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(r.id).bind(&r.name).bind(&r.speciality).bind(&r.grade).bind(r.department_id).bind(r.budget_profile_id).bind(&r.ate_status).bind(r.is_active).bind(&r.start_date).bind(&r.sub_department).bind(&r.metadata)
            .execute(&mut *tx).await?;
    }
    for r in &backup.trainings {
        sqlx::query("INSERT INTO trainings (id, title, location, category, is_internal) VALUES (?, ?, ?, ?, ?)")
            .bind(r.id).bind(&r.title).bind(&r.location).bind(&r.category).bind(r.is_internal)
            .execute(&mut *tx).await?;
    }
    for r in &backup.recurring_programs {
        sqlx::query("INSERT INTO recurring_programs (id, name, target_group, hours, recurrence_months) VALUES (?, ?, ?, ?, ?)")
            .bind(r.id).bind(&r.name).bind(&r.target_group).bind(r.hours).bind(r.recurrence_months)
            .execute(&mut *tx).await?;
    }
    for r in &backup.teachers {
        sqlx::query("INSERT INTO teachers (id, name, email, phone, is_external, employee_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind(r.id).bind(&r.name).bind(&r.email).bind(&r.phone).bind(r.is_external).bind(r.employee_id).bind(r.is_active)
            .execute(&mut *tx).await?;
    }
    for r in &backup.teacher_programs {
        sqlx::query("INSERT INTO teacher_programs (id, teacher_id, program_id) VALUES (?, ?, ?)")
            .bind(r.id).bind(r.teacher_id).bind(r.program_id).execute(&mut *tx).await?;
    }
    for r in &backup.training_assignments {
        sqlx::query("INSERT INTO training_assignments (id, training_id, department_id, year_id, duration_days, status, is_reallocated, budget_override, notes, start_month, end_date, realized_budget, realized_cout_stage, realized_frais_mission, realized_frais_hebt_rest, realized_frais_formation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(r.id).bind(r.training_id).bind(r.department_id).bind(r.year_id).bind(r.duration_days).bind(&r.status).bind(r.is_reallocated).bind(r.budget_override).bind(&r.notes).bind(r.start_month).bind(&r.end_date).bind(r.realized_budget).bind(r.realized_cout_stage).bind(r.realized_frais_mission).bind(r.realized_frais_hebt_rest).bind(r.realized_frais_formation)
            .execute(&mut *tx).await?;
    }
    for r in &backup.training_histories {
        sqlx::query("INSERT INTO training_histories (id, employee_id, assignment_id, outcome, completion_date) VALUES (?, ?, ?, ?, ?)")
            .bind(r.id).bind(r.employee_id).bind(r.assignment_id).bind(&r.outcome).bind(&r.completion_date)
            .execute(&mut *tx).await?;
    }
    for r in &backup.sessions {
        sqlx::query("INSERT INTO sessions (id, program_id, teacher_id, date, duration_minutes, status, session_order) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind(r.id).bind(r.program_id).bind(r.teacher_id).bind(&r.date).bind(r.duration_minutes).bind(&r.status).bind(r.session_order)
            .execute(&mut *tx).await?;
    }
    for r in &backup.session_proofs {
        sqlx::query("INSERT INTO session_proofs (id, session_id, file_path, mime_type, uploaded_at) VALUES (?, ?, ?, ?, ?)")
            .bind(r.id).bind(r.session_id).bind(&r.file_path).bind(&r.mime_type).bind(&r.uploaded_at)
            .execute(&mut *tx).await?;
    }
    for r in &backup.session_attendances {
        sqlx::query("INSERT INTO session_attendances (id, session_id, employee_id, present) VALUES (?, ?, ?, ?)")
            .bind(r.id).bind(r.session_id).bind(r.employee_id).bind(r.present)
            .execute(&mut *tx).await?;
    }
    for r in &backup.program_progress {
        sqlx::query("INSERT INTO program_progress (id, employee_id, program_id, is_current, expiry_date, hours_count) VALUES (?, ?, ?, ?, ?, ?)")
            .bind(r.id).bind(r.employee_id).bind(r.program_id).bind(r.is_current).bind(&r.expiry_date).bind(r.hours_count)
            .execute(&mut *tx).await?;
    }
    for r in &backup.system_logs {
        sqlx::query("INSERT INTO system_logs (id, log_type, entity_type, entity_id, action, payload, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind(r.id).bind(&r.log_type).bind(&r.entity_type).bind(r.entity_id).bind(&r.action).bind(&r.payload).bind(&r.timestamp)
            .execute(&mut *tx).await?;
    }

    tx.commit().await?;
    sqlx::query("PRAGMA foreign_keys = ON").execute(&mut *conn).await?;
    Ok(())
}
