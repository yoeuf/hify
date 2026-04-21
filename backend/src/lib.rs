// backend/src/lib.rs
use anyhow::Result;
use dotenvy::dotenv;
use std::env;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

pub mod db;
pub mod errors;
pub mod handlers;
pub mod middleware;
pub mod models;
pub mod router;
pub mod services;

pub async fn start_server() -> Result<()> {
    dotenv().ok();

    // Check if a global tracing subscriber has already been set (e.g. by Tauri)
    let _ = tracing_subscriber::registry()
        .with(tracing_subscriber::fmt::layer())
        .try_init();

    // DB
    let database_url = env::var("DATABASE_URL")
        .unwrap_or_else(|_| "sqlite:./hify.db".to_string());
    let pool = db::init::create_pool(&database_url).await?;
    db::init::run_migrations(&pool).await?;

    // State
    let jwt_secret = env::var("JWT_SECRET")
        .unwrap_or_else(|_| "dev_secret".to_string());
    let state = router::AppState {
        pool,
        jwt_secret,
    };

    // Routers
    let public_app = router::create_public_router(state.clone());
    let admin_app = router::create_admin_router(state);

    // 🌐 BIND PUBLIC SERVER (Listens on all network interfaces)
    // Used by Sub-department managers accessing via browser over the LAN
    let public_port = env::var("SERVER_PORT").unwrap_or_else(|_| "3000".to_string());
    let public_addr = format!("0.0.0.0:{}", public_port);
    tracing::info!("🌐 Public server running on http://{}", public_addr);
    let public_listener = tokio::net::TcpListener::bind(&public_addr).await?;

    // 🔐 BIND ADMIN SERVER (Listens strictly on localhost)
    // Used EXCLUSIVELY by the Admin via the local Tauri desktop app
    let admin_port = env::var("ADMIN_PORT").unwrap_or_else(|_| "3001".to_string());
    let admin_addr = format!("127.0.0.1:{}", admin_port);
    tracing::info!("🔐 Admin server running on http://{}", admin_addr);
    let admin_listener = tokio::net::TcpListener::bind(&admin_addr).await?;

    // Spawn both listeners concurrently
    tokio::try_join!(
        async {
            axum::serve(public_listener, public_app).await.map_err(anyhow::Error::from)
        },
        async {
            axum::serve(admin_listener, admin_app).await.map_err(anyhow::Error::from)
        }
    )?;

    Ok(())
}
