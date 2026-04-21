use sqlx::SqlitePool;
use anyhow::Result;

pub async fn list_departments(_pool: &SqlitePool) -> Result<Vec<()>> {
    // TODO: query departments from db
    Ok(vec![])
}

pub async fn get_department(_pool: &SqlitePool, _id: i64) -> Result<Option<()>> {
    // TODO: query single department from db
    Ok(None)
}

pub async fn create_department(_pool: &SqlitePool) -> Result<()> {
    // TODO: insert department into db
    Ok(())
}

pub async fn update_department(_pool: &SqlitePool, _id: i64) -> Result<()> {
    // TODO: update department in db
    Ok(())
}

pub async fn delete_department(_pool: &SqlitePool, _id: i64) -> Result<()> {
    // TODO: delete department from db
    Ok(())
}
