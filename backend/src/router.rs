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

pub fn create_router(pool: SqlitePool) -> Router {
    let jwt_secret = std::env::var("JWT_SECRET")
        .unwrap_or_else(|_| "dev_secret".to_string());

    let state = AppState { pool, jwt_secret };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    Router::new()
        // Auth
        .route("/api/auth/login", post(handlers::auth::login))
        .route("/api/auth/me",    get(handlers::auth::me))
        // Departments
        .route("/api/departments",      get(handlers::departments::list))
        .route("/api/departments",      post(handlers::departments::create))
        .route("/api/departments/:id",  get(handlers::departments::get_one))
        .route("/api/departments/:id",  put(handlers::departments::update))
        .route("/api/departments/:id",  delete(handlers::departments::delete))
        // Formations (add more as you build)
        .route("/api/formations",       get(handlers::formations::list))
        .route("/api/formations",       post(handlers::formations::create))
        // Personnel
        .route("/api/personnel",        get(handlers::personnel::list))
        .route("/api/personnel",        post(handlers::personnel::create))
        // ATE
        .route("/api/ate/modules",      get(handlers::ate::list_modules))
        .route("/api/ate/sessions",     get(handlers::ate::list_sessions))
        // Serve React frontend (add after building frontend)
        // .nest_service("/", ServeDir::new("../frontend/dist"))
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
