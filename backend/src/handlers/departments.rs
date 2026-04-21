use axum::{
    extract::{Path, State},
    Json,
    response::IntoResponse,
    http::StatusCode,
};
use crate::router::AppState;
use crate::services;
use serde::Deserialize;

pub async fn list(State(state): State<AppState>) -> impl IntoResponse {
    match services::departments::list(&state.pool).await {
        Ok(departments) => (StatusCode::OK, Json(departments)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

#[derive(Deserialize)]
pub struct CreateDepartmentRequest {
    pub name: String,
}

pub async fn create(
    State(state): State<AppState>,
    Json(payload): Json<CreateDepartmentRequest>,
) -> impl IntoResponse {
    match services::departments::create(&state.pool, &payload.name).await {
        Ok(department) => (StatusCode::CREATED, Json(department)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn get_one(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> impl IntoResponse {
    match services::departments::get_one(&state.pool, id).await {
        Ok(Some(department)) => (StatusCode::OK, Json(department)).into_response(),
        Ok(None) => StatusCode::NOT_FOUND.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

#[derive(Deserialize)]
pub struct UpdateDepartmentRequest {
    pub name: String,
}

pub async fn update(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(payload): Json<UpdateDepartmentRequest>,
) -> impl IntoResponse {
    match services::departments::update(&state.pool, id, &payload.name).await {
        Ok(department) => (StatusCode::OK, Json(department)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn delete(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> impl IntoResponse {
    match services::departments::delete(&state.pool, id).await {
        Ok(_) => StatusCode::NO_CONTENT.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
