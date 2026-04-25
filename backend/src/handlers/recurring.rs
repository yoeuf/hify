use axum::{extract::{Path, State}, Json, response::IntoResponse, http::StatusCode};
use crate::router::AppState;
use crate::services;
use crate::db::models::{RecurringProgram, ProgramProgress, Session, SessionAttendance, SessionProof, Teacher, TeacherProgram};

macro_rules! crud_handlers {
    ($name:ident, $model:ty, $list_fn:ident, $get_fn:ident, $create_fn:ident, $update_fn:ident, $delete_fn:ident) => {
        pub async fn $list_fn(State(state): State<AppState>) -> impl IntoResponse {
            match services::recurring::$list_fn(&state.pool).await {
                Ok(items) => (StatusCode::OK, Json(items)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        pub async fn $get_fn(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
            match services::recurring::$get_fn(&state.pool, id).await {
                Ok(item) => (StatusCode::OK, Json(item)).into_response(),
                Err(e) => (StatusCode::NOT_FOUND, e.to_string()).into_response(),
            }
        }
        pub async fn $create_fn(State(state): State<AppState>, Json(payload): Json<$model>) -> impl IntoResponse {
            match services::recurring::$create_fn(&state.pool, payload).await {
                Ok(item) => (StatusCode::CREATED, Json(item)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        pub async fn $update_fn(State(state): State<AppState>, Path(id): Path<i64>, Json(payload): Json<$model>) -> impl IntoResponse {
            match services::recurring::$update_fn(&state.pool, id, payload).await {
                Ok(item) => (StatusCode::OK, Json(item)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        pub async fn $delete_fn(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
            match services::recurring::$delete_fn(&state.pool, id).await {
                Ok(_) => StatusCode::NO_CONTENT.into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
    };
}

crud_handlers!(RecurringProgram, RecurringProgram, list_recurring_programs, get_recurring_program, create_recurring_program, update_recurring_program, delete_recurring_program);
crud_handlers!(ProgramProgress, ProgramProgress, list_program_progress, get_program_progress, create_program_progress, update_program_progress, delete_program_progress);
crud_handlers!(Session, Session, list_sessions, get_session, create_session, update_session, delete_session);
crud_handlers!(SessionAttendance, SessionAttendance, list_session_attendances, get_session_attendance, create_session_attendance, update_session_attendance, delete_session_attendance);
crud_handlers!(Teacher, Teacher, list_teachers, get_teacher, create_teacher, update_teacher, delete_teacher);
crud_handlers!(SessionProof, SessionProof, list_session_proofs, get_session_proof, create_session_proof, update_session_proof, delete_session_proof);

// TEACHER PROGRAMS (list, get, create, delete — no update)
pub async fn list_teacher_programs(State(state): State<AppState>) -> impl IntoResponse {
    match services::recurring::list_teacher_programs(&state.pool).await {
        Ok(items) => (StatusCode::OK, Json(items)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
pub async fn get_teacher_program(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
    match services::recurring::get_teacher_program(&state.pool, id).await {
        Ok(item) => (StatusCode::OK, Json(item)).into_response(),
        Err(e) => (StatusCode::NOT_FOUND, e.to_string()).into_response(),
    }
}
pub async fn create_teacher_program(State(state): State<AppState>, Json(payload): Json<TeacherProgram>) -> impl IntoResponse {
    match services::recurring::create_teacher_program(&state.pool, payload).await {
        Ok(item) => (StatusCode::CREATED, Json(item)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
pub async fn delete_teacher_program(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
    match services::recurring::delete_teacher_program(&state.pool, id).await {
        Ok(_) => StatusCode::NO_CONTENT.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn seed_all_ate_progress(State(state): State<AppState>) -> impl IntoResponse {
    match services::recurring::seed_all_ate_progress(&state.pool).await {
        Ok(n) => (StatusCode::OK, Json(serde_json::json!({ "seeded": n }))).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn recompute_program(State(state): State<AppState>, Path(id): Path<i64>) -> impl IntoResponse {
    match services::recurring::recompute_program(&state.pool, id).await {
        Ok(count) => (StatusCode::OK, Json(serde_json::json!({ "recomputed_employees": count }))).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
