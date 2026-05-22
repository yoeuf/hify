use axum::{extract::{Path, State}, Json, response::IntoResponse, http::StatusCode};
use crate::router::AppState;
use crate::services;
use crate::db::models::{Year, Department, BudgetProfile, Employee, Configuration, AteStatus};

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
// Employee CRUD — written manually so create/update can seed ATE progress
pub async fn list_employees(State(state): State<AppState>) -> impl IntoResponse {
    match services::core::list_employees(&state.pool).await {
        Ok(items) => (StatusCode::OK, Json(items)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
pub async fn list_sub_departments(State(state): State<AppState>) -> impl IntoResponse {
    match services::core::list_sub_departments(&state.pool).await {
        Ok(items) => (StatusCode::OK, Json(items)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
pub async fn get_employee(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
    match services::core::get_employee(&state.pool, id).await {
        Ok(item) => (StatusCode::OK, Json(item)).into_response(),
        Err(e) => (StatusCode::NOT_FOUND, e.to_string()).into_response(),
    }
}
pub async fn create_employee(State(state): State<AppState>, Json(payload): Json<Employee>) -> impl IntoResponse {
    match services::core::create_employee(&state.pool, payload).await {
        Ok(emp) => {
            if emp.ate_status != AteStatus::None {
                let _ = services::recurring::certify_employee_ate_progress(&state.pool, emp.id.unwrap()).await;
            }
            (StatusCode::CREATED, Json(emp)).into_response()
        }
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
pub async fn update_employee(State(state): State<AppState>, Path(id): Path<i64>, Json(payload): Json<Employee>) -> impl IntoResponse {
    let prev_status = services::core::get_employee(&state.pool, id).await
        .map(|e| e.ate_status)
        .unwrap_or(AteStatus::None);
    match services::core::update_employee(&state.pool, id, payload).await {
        Ok(emp) => {
            if prev_status == AteStatus::None && emp.ate_status != AteStatus::None {
                let _ = services::recurring::certify_employee_ate_progress(&state.pool, id).await;
            } else if emp.ate_status != AteStatus::None {
                let _ = services::recurring::seed_employee_ate_progress(&state.pool, id).await;
            }
            (StatusCode::OK, Json(emp)).into_response()
        }
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
pub async fn delete_employee(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
    match services::core::delete_employee(&state.pool, id).await {
        Ok(_) => StatusCode::NO_CONTENT.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
crud_handlers!(Configuration, Configuration, list_configurations, get_configuration, create_configuration, update_configuration, delete_configuration);
