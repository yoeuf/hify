use sqlx::SqlitePool;
use crate::db::models::Department;
use anyhow::Result;

pub async fn list(pool: &SqlitePool) -> Result<Vec<Department>> {
    let departments = sqlx::query_as::<_, Department>("SELECT * FROM departments")
        .fetch_all(pool)
        .await?;
    Ok(departments)
}

pub async fn create(pool: &SqlitePool, name: &str) -> Result<Department> {
    let id = sqlx::query("INSERT INTO departments (name) VALUES (?)")
        .bind(name)
        .execute(pool)
        .await?
        .last_insert_rowid();
    
    Ok(Department {
        id: Some(id),
        name: name.to_string(),
    })
}

pub async fn get_one(pool: &SqlitePool, id: i64) -> Result<Option<Department>> {
    let department = sqlx::query_as::<_, Department>("SELECT * FROM departments WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?;
    Ok(department)
}

pub async fn update(pool: &SqlitePool, id: i64, name: &str) -> Result<Department> {
    sqlx::query("UPDATE departments SET name = ? WHERE id = ?")
        .bind(name)
        .bind(id)
        .execute(pool)
        .await?;
    
    Ok(Department {
        id: Some(id),
        name: name.to_string(),
    })
}

pub async fn delete(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM departments WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}
