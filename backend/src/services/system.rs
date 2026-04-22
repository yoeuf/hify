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
