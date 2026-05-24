// backend/src/lib.rs
use anyhow::Result;
use dotenvy::dotenv;
use std::env;
use std::sync::Arc;
use std::sync::atomic::AtomicBool;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

pub mod db;
pub mod errors;
pub mod handlers;
pub mod middleware;
pub mod router;
pub mod services;

pub async fn start_server(
    custom_db_url: Option<String>,
    custom_frontend_path: Option<String>
) -> Result<()> {
    dotenv().ok();

    // Check if a global tracing subscriber has already been set (e.g. by Tauri)
    let _ = tracing_subscriber::registry()
        .with(tracing_subscriber::fmt::layer())
        .try_init();

    // DB - Use provided URL or environment variable or default
    let database_url = custom_db_url
        .or_else(|| env::var("DATABASE_URL").ok())
        .unwrap_or_else(|| "sqlite:hify.db".to_string());
    
    tracing::info!("🗄️ Using database at: {}", database_url);
    let pool = db::init::create_pool(&database_url).await?;
    db::init::run_migrations(&pool).await?;

    // Seed any ATE employee × ATE program pairs missing from program_progress.
    // INSERT OR IGNORE makes this idempotent — safe to run on every startup.
    match services::recurring::seed_all_ate_progress(&pool).await {
        Ok(n) if n > 0 => tracing::info!("🌱 Seeded {} ATE program-progress row(s)", n),
        Ok(_) => {}
        Err(e) => tracing::warn!("⚠️  ATE progress seed failed: {}", e),
    }

    // State
    let jwt_secret = env::var("JWT_SECRET")
        .unwrap_or_else(|_| "dev_secret".to_string());
    let state = router::AppState {
        pool,
        jwt_secret,
        web_app_active: Arc::new(AtomicBool::new(custom_frontend_path.is_some())),
        frontend_path: custom_frontend_path,
    };

    // Routers
    let public_app = router::create_public_router(state.clone());
    let admin_app = router::create_admin_router(state);

    // 🌐 BIND PUBLIC SERVER
    let public_port = env::var("SERVER_PORT").unwrap_or_else(|_| "3010".to_string());
    let public_addr = format!("0.0.0.0:{}", public_port);

    // 🔐 BIND ADMIN SERVER (Restricted to localhost for security)
    let admin_port = env::var("ADMIN_PORT").unwrap_or_else(|_| "3011".to_string());
    let admin_addr = format!("0.0.0.0:{}", admin_port);

    tracing::info!("🌐 Public server running on http://{}", public_addr);
    let public_listener = tokio::net::TcpListener::bind(&public_addr).await?;

    tracing::info!("🔐 Admin server running on http://{}", admin_addr);
    let admin_listener = tokio::net::TcpListener::bind(&admin_addr).await?;

    // Spawn both listeners concurrently in separate tasks
    let public_handle = tokio::spawn(async move {
        if let Err(e) = axum::serve(public_listener, public_app).await {
            tracing::error!("🌐 Public server error: {}", e);
        }
    });

    let admin_handle = tokio::spawn(async move {
        if let Err(e) = axum::serve(admin_listener, admin_app).await {
            tracing::error!("🔐 Admin server error: {}", e);
        }
    });

    // Keep the main server function alive
    tokio::select! {
        _ = public_handle => {},
        _ = admin_handle => {},
    }

    Ok(())
}
