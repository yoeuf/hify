use axum::{routing::{get, post, put, delete}, Router, http::StatusCode, response::IntoResponse, middleware};
use tower_http::cors::{Any, CorsLayer};
use tower_http::services::{ServeDir, ServeFile};
use tower_http::trace::TraceLayer;
use sqlx::SqlitePool;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

use crate::handlers;

#[derive(Clone)]
pub struct AppState {
    pub pool: SqlitePool,
    pub jwt_secret: String,
    pub frontend_path: Option<String>,
    pub web_app_active: Arc<AtomicBool>,
}

/// Routes available to everyone (public server + admin server).
/// Auth-required manager routes are included here — the AuthUser extractor
/// enforces the JWT check on those specific handlers.
fn read_routes() -> Router<AppState> {
    Router::new()
        // Auth
        .route("/api/auth/login", post(handlers::auth::login))
        .route("/api/auth/me",    get(handlers::auth::me))
        // Manager-scoped reads (JWT required)
        .route("/api/my/employees",           get(handlers::auth::my_employees))
        .route("/api/my/training-assignments",get(handlers::auth::my_training_assignments))
        .route("/api/my/training-histories",  get(handlers::auth::my_training_histories))
        // CORE
        .route("/api/years",           get(handlers::core::list_years))
        .route("/api/years/:id",       get(handlers::core::get_year))
        .route("/api/departments",     get(handlers::core::list_departments))
        .route("/api/departments/:id", get(handlers::core::get_department))
        .route("/api/budget-profiles", get(handlers::core::list_budget_profiles))
        .route("/api/budget-profiles/:id", get(handlers::core::get_budget_profile))
        .route("/api/employees",       get(handlers::core::list_employees))
        .route("/api/employees/:id",   get(handlers::core::get_employee))
        .route("/api/sub-departments", get(handlers::core::list_sub_departments))
        .route("/api/configurations",  get(handlers::core::list_configurations))
        .route("/api/configurations/:id", get(handlers::core::get_configuration))
        // TRAINING
        .route("/api/trainings",            get(handlers::training::list_trainings))
        .route("/api/trainings/:id",        get(handlers::training::get_training))
        .route("/api/training-assignments", get(handlers::training::list_training_assignments))
        .route("/api/training-assignments/:id", get(handlers::training::get_training_assignment))
        .route("/api/training-histories",   get(handlers::training::list_training_histories))
        .route("/api/training-histories/:id", get(handlers::training::get_training_history))
        // RECURRING
        .route("/api/recurring-programs",  get(handlers::recurring::list_recurring_programs))
        .route("/api/recurring-programs/:id", get(handlers::recurring::get_recurring_program))
        .route("/api/program-progress",    get(handlers::recurring::list_program_progress))
        .route("/api/program-progress/:id",get(handlers::recurring::get_program_progress))
        .route("/api/sessions",            get(handlers::recurring::list_sessions))
        .route("/api/sessions/:id",        get(handlers::recurring::get_session))
        .route("/api/session-attendances", get(handlers::recurring::list_session_attendances))
        .route("/api/session-attendances/:id", get(handlers::recurring::get_session_attendance))
        .route("/api/session-proofs",      get(handlers::recurring::list_session_proofs))
        .route("/api/session-proofs/:id",  get(handlers::recurring::get_session_proof))
        .route("/api/teachers",             get(handlers::recurring::list_teachers))
        .route("/api/teachers/:id",         get(handlers::recurring::get_teacher))
        .route("/api/teacher-programs",     get(handlers::recurring::list_teacher_programs))
        .route("/api/teacher-programs/:id", get(handlers::recurring::get_teacher_program))
        // SYSTEM
        .route("/api/system-logs", get(handlers::system::list_logs))
}

fn write_routes() -> Router<AppState> {
    Router::new()
        // CORE
        .route("/api/years",                  post(handlers::core::create_year))
        .route("/api/years/:id",              put(handlers::core::update_year))
        .route("/api/years/:id",              delete(handlers::core::delete_year))
        .route("/api/departments",            post(handlers::core::create_department))
        .route("/api/departments/:id",        put(handlers::core::update_department))
        .route("/api/departments/:id",        delete(handlers::core::delete_department))
        .route("/api/budget-profiles",        post(handlers::core::create_budget_profile))
        .route("/api/budget-profiles/:id",    put(handlers::core::update_budget_profile))
        .route("/api/budget-profiles/:id",    delete(handlers::core::delete_budget_profile))
        .route("/api/employees",              post(handlers::core::create_employee))
        .route("/api/employees/:id",          put(handlers::core::update_employee))
        .route("/api/employees/:id",          delete(handlers::core::delete_employee))
        .route("/api/configurations",         post(handlers::core::create_configuration))
        .route("/api/configurations/:id",     put(handlers::core::update_configuration))
        .route("/api/configurations/:id",     delete(handlers::core::delete_configuration))
        // TRAINING
        .route("/api/trainings",                    post(handlers::training::create_training))
        .route("/api/trainings/:id",                put(handlers::training::update_training))
        .route("/api/trainings/:id",                delete(handlers::training::delete_training))
        .route("/api/training-assignments",         post(handlers::training::create_training_assignment))
        .route("/api/training-assignments/:id",     put(handlers::training::update_training_assignment))
        .route("/api/training-assignments/:id",     delete(handlers::training::delete_training_assignment))
        .route("/api/training-histories",           post(handlers::training::create_training_history))
        .route("/api/training-histories/:id",       put(handlers::training::update_training_history))
        .route("/api/training-histories/:id",       delete(handlers::training::delete_training_history))
        // RECURRING
        .route("/api/recurring-programs",              post(handlers::recurring::create_recurring_program))
        .route("/api/recurring-programs/:id",          put(handlers::recurring::update_recurring_program))
        .route("/api/recurring-programs/:id",          delete(handlers::recurring::delete_recurring_program))
        .route("/api/recurring-programs/:id/recompute",post(handlers::recurring::recompute_program))
        .route("/api/program-progress/seed-ate",       post(handlers::recurring::seed_all_ate_progress))
        .route("/api/program-progress",                post(handlers::recurring::create_program_progress))
        .route("/api/program-progress/:id",            put(handlers::recurring::update_program_progress))
        .route("/api/program-progress/:id",            delete(handlers::recurring::delete_program_progress))
        .route("/api/session-proofs",                  post(handlers::recurring::create_session_proof))
        .route("/api/session-proofs/upload",           post(handlers::recurring::upload_session_proof))
        .route("/api/session-proofs/:id",              put(handlers::recurring::update_session_proof))
        .route("/api/session-proofs/:id",              delete(handlers::recurring::delete_session_proof))
        .route("/api/sessions",                        post(handlers::recurring::create_session))
        .route("/api/sessions/:id",                    put(handlers::recurring::update_session))
        .route("/api/sessions/:id",                    delete(handlers::recurring::delete_session))
        .route("/api/session-attendances",             post(handlers::recurring::create_session_attendance))
        .route("/api/session-attendances/:id",         put(handlers::recurring::update_session_attendance))
        .route("/api/session-attendances/:id",         delete(handlers::recurring::delete_session_attendance))
        .route("/api/teachers",                        post(handlers::recurring::create_teacher))
        .route("/api/teachers/:id",                    put(handlers::recurring::update_teacher))
        .route("/api/teachers/:id",                    delete(handlers::recurring::delete_teacher))
        .route("/api/teacher-programs",                post(handlers::recurring::create_teacher_program))
        .route("/api/teacher-programs/:id",            delete(handlers::recurring::delete_teacher_program))
        // SYSTEM
        .route("/api/system-logs",     post(handlers::system::create_log))
        .route("/api/system-logs/:id", delete(handlers::system::delete_log))
        .route("/api/system/wipe",     post(handlers::system::wipe_db))
        .route("/api/system/export",   post(handlers::system::export_db))
        .route("/api/system/import",   post(handlers::system::import_db))
        // WEBAPP
        .route("/api/webapp/status", get(handlers::webapp::status))
        .route("/api/webapp/start",  post(handlers::webapp::start))
        .route("/api/webapp/stop",   post(handlers::webapp::stop))
        // DESKTOP AUTO-LOGIN (admin server only, no password)
        .route("/api/auth/desktop-token",      post(handlers::auth::desktop_token))
        // ADMIN PASSWORD CHANGE
        .route("/api/auth/verify-password",     post(handlers::auth::verify_admin_password))
        .route("/api/auth/change-password",    post(handlers::auth::change_admin_password))
        // WEB USER MANAGEMENT (admin only)
        .route("/api/web-users",     get(handlers::auth::list_web_users))
        .route("/api/web-users",     post(handlers::auth::create_web_user))
        .route("/api/web-users/:id", put(handlers::auth::update_web_user))
        .route("/api/web-users/:id", delete(handlers::auth::delete_web_user))
}

pub fn create_public_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods([http::Method::GET, http::Method::POST])
        .allow_headers(Any);

    let mut router = read_routes();

    if let Some(ref path) = state.frontend_path {
        let index = ServeFile::new(format!("{}/index.html", path));
        router = router.fallback_service(ServeDir::new(path).not_found_service(index));
    }

    let active = Arc::clone(&state.web_app_active);
    router
        .layer(middleware::from_fn(move |req: axum::extract::Request, next: middleware::Next| {
            let active = Arc::clone(&active);
            async move {
                if req.uri().path().starts_with("/api") || active.load(Ordering::Relaxed) {
                    next.run(req).await
                } else {
                    StatusCode::SERVICE_UNAVAILABLE.into_response()
                }
            }
        }))
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

pub fn create_admin_router(state: AppState) -> Router {
    let cors = CorsLayer::permissive();

    read_routes()
        .merge(write_routes())
        .nest_service("/uploads", ServeDir::new("uploads"))
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
