use axum::{extract::{Path, State}, Json, response::IntoResponse, http::StatusCode};
use crate::router::AppState;
use crate::services;
use crate::db::models::{Training, TrainingAssignment, TrainingHistory};

macro_rules! crud_handlers {
    ($name:ident, $model:ty, $list_fn:ident, $get_fn:ident, $create_fn:ident, $update_fn:ident, $delete_fn:ident) => {
        pub async fn $list_fn(State(state): State<AppState>) -> impl IntoResponse {
            match services::training::$list_fn(&state.pool).await {
                Ok(items) => (StatusCode::OK, Json(items)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        pub async fn $get_fn(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
            match services::training::$get_fn(&state.pool, id).await {
                Ok(item) => (StatusCode::OK, Json(item)).into_response(),
                Err(e) => (StatusCode::NOT_FOUND, e.to_string()).into_response(),
            }
        }
        pub async fn $create_fn(State(state): State<AppState>, Json(payload): Json<$model>) -> impl IntoResponse {
            match services::training::$create_fn(&state.pool, payload).await {
                Ok(item) => (StatusCode::CREATED, Json(item)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        pub async fn $update_fn(State(state): State<AppState>, Path(id): Path<i64>, Json(payload): Json<$model>) -> impl IntoResponse {
            match services::training::$update_fn(&state.pool, id, payload).await {
                Ok(item) => (StatusCode::OK, Json(item)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        pub async fn $delete_fn(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
            match services::training::$delete_fn(&state.pool, id).await {
                Ok(_) => StatusCode::NO_CONTENT.into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
    };
}

crud_handlers!(Training, Training, list_trainings, get_training, create_training, update_training, delete_training);
crud_handlers!(TrainingAssignment, TrainingAssignment, list_training_assignments, get_training_assignment, create_training_assignment, update_training_assignment, delete_training_assignment);
crud_handlers!(TrainingHistory, TrainingHistory, list_training_histories, get_training_history, create_training_history, update_training_history, delete_training_history);
