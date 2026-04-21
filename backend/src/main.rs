// backend/src/main.rs
use anyhow::Result;
use dotenvy::dotenv;
use std::env;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

mod db;
mod errors;
mod handlers;
mod middleware;
mod models;
mod router;

#[tokio::main]
async fn main() -> Result<()> {
    dotenv().ok();

    // Logging
    tracing_subscriber::registry()
        .with(tracing_subscriber::fmt::layer())
        .init();

    // DB
    let database_url = env::var("DATABASE_URL")
        .unwrap_or_else(|_| "sqlite:./hify.db".to_string());
    let pool = db::init::create_pool(&database_url).await?;
    db::init::run_migrations(&pool).await?;

    // Router
    let app = router::create_router(pool);

    // Server
    let host = env::var("SERVER_HOST").unwrap_or_else(|_| "0.0.0.0".to_string());
    let port = env::var("SERVER_PORT").unwrap_or_else(|_| "3000".to_string());
    let addr = format!("{}:{}", host, port);

    tracing::info!("Hify server running on http://{}", addr);
    let listener = tokio::net::TcpListener::bind(&addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}
