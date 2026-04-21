// backend/src/router.rs
use axum::{routing::{get, post, put, delete}, Router};
use sqlx::SqlitePool;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;

use crate::handlers;

#[derive(Clone)]
pub struct AppState {
    pub pool: SqlitePool,
    pub jwt_secret: String,
}

// 🌐 PUBLIC ROUTER: Read-only or limited endpoints for browser clients (sub-departments)
pub fn create_public_router(pool: SqlitePool) -> Router {
    let jwt_secret = std::env::var("JWT_SECRET")
        .unwrap_or_else(|_| "dev_secret".to_string());

    let state = AppState { pool, jwt_secret };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    Router::new()
        .route("/api/auth/login", post(handlers::auth::login))
        .route("/api/auth/me",    get(handlers::auth::me))
        
        // Public/Sub-department Endpoints (Notice how destructive methods are missing)
        .route("/api/departments",      get(handlers::departments::list))
        .route("/api/departments/:id",  get(handlers::departments::get_one))
        .route("/api/formations",       get(handlers::formations::list))
        .route("/api/personnel",        get(handlers::personnel::list))
        .route("/api/ate/modules",      get(handlers::ate::list_modules))
        .route("/api/ate/sessions",     get(handlers::ate::list_sessions))
        
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

// 🔐 ADMIN ROUTER: Full CRUD capabilities, only exposed to localhost (Tauri)
pub fn create_admin_router(pool: SqlitePool) -> Router {
    let jwt_secret = std::env::var("JWT_SECRET")
        .unwrap_or_else(|_| "dev_secret".to_string());

    let state = AppState { pool, jwt_secret };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    Router::new()
        // Admin Endpoints (Full access)
        .route("/api/departments",      get(handlers::departments::list))
        .route("/api/departments",      post(handlers::departments::create))
        .route("/api/departments/:id",  get(handlers::departments::get_one))
        .route("/api/departments/:id",  put(handlers::departments::update))
        .route("/api/departments/:id",  delete(handlers::departments::delete))
        
        .route("/api/formations",       get(handlers::formations::list))
        .route("/api/formations",       post(handlers::formations::create))
        
        .route("/api/personnel",        get(handlers::personnel::list))
        .route("/api/personnel",        post(handlers::personnel::create))
        
        .route("/api/ate/modules",      get(handlers::ate::list_modules))
        .route("/api/ate/sessions",     get(handlers::ate::list_sessions))

        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
