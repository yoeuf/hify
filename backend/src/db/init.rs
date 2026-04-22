// backend/src/db/init.rs
use anyhow::Result;
use sqlx::{sqlite::{SqliteConnectOptions, SqlitePoolOptions}, SqlitePool};
use std::str::FromStr;
use bcrypt;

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
        sqlx::query("INSERT INTO employees (name, speciality, grade, department_id, budget_profile_id) VALUES
            ('John Doe', 'Software Engineer', 'cadre', 1, 2),
            ('Alice Chen', 'DevOps', 'cadre', 1, 2),
            ('Bob Martinez', 'QA Engineer', 'maitrise', 1, 1),
            ('Jane Smith', 'HR Manager', 'cadre', 2, 1),
            ('David Kim', 'Recruiter', 'maitrise', 2, 1)
        ").execute(pool).await?;
        
        tracing::info!("✅ Seeding complete");
    }

    // Seed web users (idempotent — check by username)
    let (manager_count,): (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM web_users WHERE username = 'manager'",
    ).fetch_one(pool).await?;
    if manager_count == 0 {
        let hash = bcrypt::hash("manager123", bcrypt::DEFAULT_COST)?;
        sqlx::query(
            "INSERT INTO web_users (username, password_hash, department_id) VALUES ('manager', ?, 1)",
        )
        .bind(&hash)
        .execute(pool)
        .await?;
        tracing::info!("🔑 Web user: manager / manager123 (Engineering)");
    }

    let (hr_count,): (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM web_users WHERE username = 'hr_manager'",
    ).fetch_one(pool).await?;
    if hr_count == 0 {
        let hash = bcrypt::hash("hr123", bcrypt::DEFAULT_COST)?;
        sqlx::query(
            "INSERT INTO web_users (username, password_hash, department_id) VALUES ('hr_manager', ?, 2)",
        )
        .bind(&hash)
        .execute(pool)
        .await?;
        tracing::info!("🔑 Web user: hr_manager / hr123 (HR)");
    }

    Ok(())
}
