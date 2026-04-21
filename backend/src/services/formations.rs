use sqlx::SqlitePool;
use anyhow::Result;

pub async fn list_formations(_pool: &SqlitePool) -> Result<Vec<()>> {
    // TODO: query formations from db
    Ok(vec![])
}

pub async fn create_formation(_pool: &SqlitePool) -> Result<()> {
    // TODO: insert formation into db
    Ok(())
}
