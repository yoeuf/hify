use sqlx::sqlite::SqlitePoolOptions;
use bcrypt::{hash, DEFAULT_COST};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let database_url = std::env::args().nth(1).unwrap_or_else(|| {
        std::env::var("DATABASE_URL")
            .unwrap_or_else(|_| "sqlite:../desktop-app/src-tauri/hify.db".to_string())
    });
    let pool = SqlitePoolOptions::new().connect(&database_url).await?;

    println!("Ensuring department 1 exists...");
    sqlx::query("INSERT OR IGNORE INTO departments (id, name) VALUES (1, 'Direction Générale')")
        .execute(&pool)
        .await?;

    println!("Seeding admin user...");
    let hash = hash("1921", DEFAULT_COST)?;
    sqlx::query(
        "INSERT INTO web_users (username, password_hash, password_plain, department_id, is_active)
         VALUES ('admin', ?, '1921', 1, 1)
         ON CONFLICT(username) DO UPDATE SET
           password_hash  = excluded.password_hash,
           password_plain = excluded.password_plain,
           is_active = 1",
    )
    .bind(&hash)
    .execute(&pool)
    .await?;

    println!("✅ Done. Admin: admin / 1921");
    Ok(())
}
