use axum::{extract::{Path, State}, Json, response::IntoResponse, http::StatusCode};
use crate::router::AppState;
use crate::services;
use crate::db::models::{SystemLog, DbBackup};

pub async fn list_logs(State(state): State<AppState>) -> impl IntoResponse {
    match services::system::list_logs(&state.pool).await {
        Ok(items) => (StatusCode::OK, Json(items)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
pub async fn get_log(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
    match services::system::get_log(&state.pool, id).await {
        Ok(item) => (StatusCode::OK, Json(item)).into_response(),
        Err(e) => (StatusCode::NOT_FOUND, e.to_string()).into_response(),
    }
}
pub async fn create_log(State(state): State<AppState>, Json(payload): Json<SystemLog>) -> impl IntoResponse {
    match services::system::create_log(&state.pool, payload).await {
        Ok(item) => (StatusCode::CREATED, Json(item)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
pub async fn delete_log(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
    match services::system::delete_log(&state.pool, id).await {
        Ok(_) => StatusCode::NO_CONTENT.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
pub async fn wipe_db(State(state): State<AppState>) -> impl IntoResponse {
    match services::system::wipe_db(&state.pool).await {
        Ok(_) => StatusCode::NO_CONTENT.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn export_db(State(state): State<AppState>) -> impl IntoResponse {
    match services::system::export_db(&state.pool).await {
        Ok(backup) => (StatusCode::OK, Json(backup)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn import_db(State(state): State<AppState>, Json(backup): Json<DbBackup>) -> impl IntoResponse {
    match services::system::import_db(&state.pool, backup).await {
        Ok(_) => StatusCode::NO_CONTENT.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
