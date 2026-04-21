// backend/src/router.rs
use axum::{routing::{get, post, put, delete}, Router};
use sqlx::SqlitePool;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;
use http::HeaderValue;

use crate::handlers;

#[derive(Clone)]
pub struct AppState {
    pub pool: SqlitePool,
    pub jwt_secret: String,
}

/// Shared read-only routes used by both public and admin routers.
fn read_routes() -> Router<AppState> {
    Router::new()
        .route("/api/auth/login", post(handlers::auth::login))
        .route("/api/auth/me",    get(handlers::auth::me))
        .route("/api/departments",      get(handlers::departments::list))
        .route("/api/departments/:id",  get(handlers::departments::get_one))
        .route("/api/formations",       get(handlers::formations::list))
        .route("/api/personnel",        get(handlers::personnel::list))
        .route("/api/ate/modules",      get(handlers::ate::list_modules))
        .route("/api/ate/sessions",     get(handlers::ate::list_sessions))
}

/// Write routes only available on the admin interface.
fn write_routes() -> Router<AppState> {
    Router::new()
        .route("/api/departments",      post(handlers::departments::create))
        .route("/api/departments/:id",  put(handlers::departments::update))
        .route("/api/departments/:id",  delete(handlers::departments::delete))
        .route("/api/formations",       post(handlers::formations::create))
        .route("/api/personnel",        post(handlers::personnel::create))
}

// Public router: read-only endpoints for browser clients over LAN
pub fn create_public_router(state: AppState) -> Router {
    let allowed_origin = std::env::var("PUBLIC_CORS_ORIGIN")
        .unwrap_or_else(|_| "http://localhost:5173".to_string());

    let cors = CorsLayer::new()
        .allow_origin(
            allowed_origin
                .parse::<HeaderValue>()
                .expect("Invalid PUBLIC_CORS_ORIGIN value"),
        )
        .allow_methods([http::Method::GET, http::Method::POST])
        .allow_headers(Any);

    read_routes()
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

// Admin router: full CRUD, only exposed to localhost (Tauri)
pub fn create_admin_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    read_routes()
        .merge(write_routes())
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
