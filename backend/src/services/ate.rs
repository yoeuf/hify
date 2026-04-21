use sqlx::SqlitePool;
use anyhow::Result;

pub async fn list_modules(_pool: &SqlitePool) -> Result<Vec<()>> {
    // TODO: query ATE modules from db
    Ok(vec![])
}

pub async fn list_sessions(_pool: &SqlitePool) -> Result<Vec<()>> {
    // TODO: query ATE sessions from db
    Ok(vec![])
}
