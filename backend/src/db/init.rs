// backend/src/db/init.rs
use anyhow::Result;
use sqlx::{sqlite::{SqliteConnectOptions, SqlitePoolOptions}, SqlitePool};
use std::str::FromStr;

pub async fn create_pool(database_url: &str) -> Result<SqlitePool> {
    let options = SqliteConnectOptions::from_str(database_url)?
        .create_if_missing(true);

    let pool = SqlitePoolOptions::new()
        .max_connections(10)
        .connect_with(options)
        .await?;
    Ok(pool)
}

pub async fn run_migrations(pool: &SqlitePool) -> Result<()> {
    // Performance pragmas
    sqlx::query("PRAGMA journal_mode = WAL;").execute(pool).await?;
    sqlx::query("PRAGMA synchronous = NORMAL;").execute(pool).await?;
    sqlx::query("PRAGMA busy_timeout = 5000;").execute(pool).await?;
    sqlx::query("PRAGMA foreign_keys = ON;").execute(pool).await?;
    sqlx::query("PRAGMA cache_size = -20000;").execute(pool).await?;

    // Run schema
    sqlx::migrate!("./migrations").run(pool).await?;

    // Seed example data if empty
    let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM years").fetch_one(pool).await?;
    if count.0 == 0 {
        tracing::info!("🌱 Seeding example data...");
        
        // Years
        sqlx::query("INSERT INTO years (value) VALUES (2024), (2025), (2026)").execute(pool).await?;
        
        // Departments
        sqlx::query("INSERT INTO departments (name) VALUES ('Engineering'), ('HR'), ('Sales'), ('Marketing')").execute(pool).await?;
        
        // Budget Profiles
        sqlx::query("INSERT INTO budget_profiles (name, mission_fee, transport_fee, max_days) VALUES ('Standard', 50.0, 30.0, 10), ('Premium', 100.0, 60.0, 20)").execute(pool).await?;
        
        // Employees
        sqlx::query("INSERT INTO employees (name, speciality, grade, department_id, budget_profile_id) VALUES ('John Doe', 'Software Engineer', 'cadre', 1, 2), ('Jane Smith', 'HR Manager', 'maitrise', 2, 1)").execute(pool).await?;
        
        tracing::info!("✅ Seeding complete");
    }

    Ok(())
}
