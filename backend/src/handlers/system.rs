use axum::{extract::{Path, State}, Json, response::IntoResponse, http::StatusCode};
use base64::{Engine as _, engine::general_purpose::STANDARD as B64};
use crate::router::AppState;
use crate::services;
use crate::db::models::SystemLog;

#[derive(serde::Deserialize)]
pub struct ExportRequest { pub passphrase: String }

#[derive(serde::Serialize)]
pub struct ExportResponse { pub data: String }

#[derive(serde::Deserialize)]
pub struct ImportRequest { pub passphrase: String, pub data: String }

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

pub async fn export_db(State(state): State<AppState>, Json(req): Json<ExportRequest>) -> impl IntoResponse {
    let backup = match services::system::export_db(&state.pool).await {
        Ok(b) => b,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    };
    let json_bytes = match serde_json::to_vec(&backup) {
        Ok(b) => b,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    };
    let passphrase = req.passphrase.clone();
    let encrypted = match tokio::task::spawn_blocking(move || {
        services::system::encrypt_backup(&json_bytes, &passphrase)
    }).await {
        Ok(Ok(b)) => b,
        Ok(Err(e)) => return (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    };
    (StatusCode::OK, Json(ExportResponse { data: B64.encode(&encrypted) })).into_response()
}

pub async fn import_db(State(state): State<AppState>, Json(req): Json<ImportRequest>) -> impl IntoResponse {
    let encrypted = match B64.decode(&req.data) {
        Ok(b) => b,
        Err(e) => return (StatusCode::BAD_REQUEST, format!("Invalid data: {}", e)).into_response(),
    };
    let passphrase = req.passphrase.clone();
    let json_bytes = match tokio::task::spawn_blocking(move || {
        services::system::decrypt_backup(&encrypted, &passphrase)
    }).await {
        Ok(Ok(b)) => b,
        Ok(Err(e)) => return (StatusCode::BAD_REQUEST, e.to_string()).into_response(),
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    };
    let backup = match serde_json::from_slice(&json_bytes) {
        Ok(b) => b,
        Err(e) => return (StatusCode::BAD_REQUEST, format!("Invalid backup: {}", e)).into_response(),
    };
    match services::system::import_db(&state.pool, backup).await {
        Ok(_) => StatusCode::NO_CONTENT.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
