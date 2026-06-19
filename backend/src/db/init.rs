// backend/src/db/init.rs
use anyhow::Result;
use chrono::{Datelike, Utc};
use sqlx::{sqlite::{SqliteConnectOptions, SqlitePoolOptions}, SqlitePool};
use std::str::FromStr;
use bcrypt;

pub async fn create_pool(database_url: &str) -> Result<SqlitePool> {
    let options = SqliteConnectOptions::from_str(database_url)?
        .create_if_missing(true);

    let pool = SqlitePoolOptions::new()
        .max_connections(50) // Increased pool size to prevent exhaustion
        .connect_with(options)
        .await?;
    Ok(pool)
}

pub async fn run_migrations(pool: &SqlitePool) -> Result<()> {
    // Performance pragmas
    sqlx::query("PRAGMA journal_mode = WAL;").execute(pool).await?;
    sqlx::query("PRAGMA synchronous = NORMAL;").execute(pool).await?;
    sqlx::query("PRAGMA busy_timeout = 10000;").execute(pool).await?; // Increased timeout
    sqlx::query("PRAGMA foreign_keys = ON;").execute(pool).await?;
    sqlx::query("PRAGMA cache_size = -20000;").execute(pool).await?;

    // Run schema
    sqlx::migrate!("./migrations").run(pool).await?;

    // First launch: create the current fiscal year so the dashboard has something to show
    let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM years").fetch_one(pool).await?;
    if count.0 == 0 {
        let current_year = Utc::now().year();
        sqlx::query("INSERT INTO years (value) VALUES (?)")
            .bind(current_year)
            .execute(pool)
            .await?;
        tracing::info!("🗓️ Created fiscal year {} (first launch)", current_year);
    }

    // Ensure a root department exists so the manager FK is satisfied (idempotent)
    sqlx::query("INSERT OR IGNORE INTO departments (id, name) VALUES (100, 'Unassigned')")
        .execute(pool)
        .await?;

    // Seed admin user only if it doesn't exist yet — never overwrite on startup
    // so that password changes made via the UI are preserved across restarts.
    let exists: bool = sqlx::query_scalar("SELECT COUNT(*) FROM web_users WHERE username = 'admin'")
        .fetch_one(pool)
        .await
        .unwrap_or(0i64) > 0;

    if !exists {
        let hash = tokio::task::spawn_blocking(|| {
            bcrypt::hash("1921", 10)
        }).await.map_err(|e| anyhow::anyhow!("Bcrypt panic: {}", e))??;

        sqlx::query(
            "INSERT INTO web_users (username, password_hash, password_plain, department_id)
             VALUES ('admin', ?, '1921', 100)",
        )
        .bind(&hash)
        .execute(pool)
        .await?;
        tracing::info!("🔑 Admin user created with default password");
    }

    Ok(())
}
