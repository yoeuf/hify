use axum::{extract::{Path, State}, Json, response::IntoResponse, http::StatusCode};
use crate::router::AppState;
use crate::services;
use crate::db::models::{Year, Department, BudgetProfile, Employee, Configuration};

macro_rules! crud_handlers {
    ($name:ident, $model:ty, $list_fn:ident, $get_fn:ident, $create_fn:ident, $update_fn:ident, $delete_fn:ident) => {
        pub async fn $list_fn(State(state): State<AppState>) -> impl IntoResponse {
            match services::core::$list_fn(&state.pool).await {
                Ok(items) => (StatusCode::OK, Json(items)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        pub async fn $get_fn(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
            match services::core::$get_fn(&state.pool, id).await {
                Ok(item) => (StatusCode::OK, Json(item)).into_response(),
                Err(e) => (StatusCode::NOT_FOUND, e.to_string()).into_response(),
            }
        }
        pub async fn $create_fn(State(state): State<AppState>, Json(payload): Json<$model>) -> impl IntoResponse {
            match services::core::$create_fn(&state.pool, payload).await {
                Ok(item) => (StatusCode::CREATED, Json(item)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        pub async fn $update_fn(State(state): State<AppState>, Path(id): Path<i64>, Json(payload): Json<$model>) -> impl IntoResponse {
            match services::core::$update_fn(&state.pool, id, payload).await {
                Ok(item) => (StatusCode::OK, Json(item)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        pub async fn $delete_fn(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
            match services::core::$delete_fn(&state.pool, id).await {
                Ok(_) => StatusCode::NO_CONTENT.into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
    };
}

crud_handlers!(Year, Year, list_years, get_year, create_year, update_year, delete_year);
crud_handlers!(Department, Department, list_departments, get_department, create_department, update_department, delete_department);
crud_handlers!(BudgetProfile, BudgetProfile, list_budget_profiles, get_budget_profile, create_budget_profile, update_budget_profile, delete_budget_profile);
crud_handlers!(Employee, Employee, list_employees, get_employee, create_employee, update_employee, delete_employee);
crud_handlers!(Configuration, Configuration, list_configurations, get_configuration, create_configuration, update_configuration, delete_configuration);
