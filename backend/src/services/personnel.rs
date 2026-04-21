use sqlx::SqlitePool;
use anyhow::Result;

pub async fn list_personnel(_pool: &SqlitePool) -> Result<Vec<()>> {
    // TODO: query personnel from db
    Ok(vec![])
}

pub async fn create_personnel(_pool: &SqlitePool) -> Result<()> {
    // TODO: insert personnel into db
    Ok(())
}
