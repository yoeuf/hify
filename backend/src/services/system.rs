use sqlx::SqlitePool;
use crate::db::models::SystemLog;
use anyhow::Result;

pub async fn list_logs(pool: &SqlitePool) -> Result<Vec<SystemLog>> {
    Ok(sqlx::query_as::<_, SystemLog>("SELECT * FROM system_logs").fetch_all(pool).await?)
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

pub async fn wipe_db(pool: &SqlitePool) -> Result<()> {
    let mut tx = pool.begin().await?;

    // Order matters for foreign keys if enforced, but DELETE FROM works fine in a txn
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
    sqlx::query("DELETE FROM budget_profiles").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM system_logs").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM configurations").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM web_users").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM departments").execute(&mut *tx).await?;
    sqlx::query("DELETE FROM years").execute(&mut *tx).await?;

    tx.commit().await?;
    Ok(())
}
