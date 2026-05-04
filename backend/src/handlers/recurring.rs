use axum::{extract::{Path, State, Multipart}, Json, response::IntoResponse, http::StatusCode};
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

/// Upload a file (PDF/image) for a session proof.
/// Expects multipart form with fields: `session_id` and `file`.
pub async fn upload_session_proof(
    State(state): State<AppState>,
    mut multipart: Multipart,
) -> impl IntoResponse {
    let mut session_id: Option<i64> = None;
    let mut file_data: Option<(String, Vec<u8>, String)> = None; // (filename, bytes, mime)

    while let Ok(Some(field)) = multipart.next_field().await {
        let name = field.name().unwrap_or("").to_string();
        match name.as_str() {
            "session_id" => {
                if let Ok(text) = field.text().await {
                    session_id = text.parse().ok();
                }
            }
            "file" => {
                let filename = field.file_name().unwrap_or("upload").to_string();
                let mime = field.content_type().unwrap_or("application/octet-stream").to_string();
                if let Ok(bytes) = field.bytes().await {
                    file_data = Some((filename, bytes.to_vec(), mime));
                }
            }
            _ => {}
        }
    }

    let session_id = match session_id {
        Some(id) => id,
        None => return (StatusCode::BAD_REQUEST, "Missing session_id").into_response(),
    };
    let (original_name, bytes, mime) = match file_data {
        Some(d) => d,
        None => return (StatusCode::BAD_REQUEST, "Missing file").into_response(),
    };

    // Determine extension from original filename
    let ext = original_name
        .rsplit('.')
        .next()
        .unwrap_or("bin")
        .to_lowercase();

    // Derive MIME from extension when the browser doesn't send Content-Type on the part
    let mime = if !mime.is_empty() && mime != "application/octet-stream" {
        mime
    } else {
        match ext.as_str() {
            "png"        => "image/png",
            "jpg"|"jpeg" => "image/jpeg",
            "gif"        => "image/gif",
            "webp"       => "image/webp",
            "pdf"        => "application/pdf",
            _            => "application/octet-stream",
        }.to_string()
    };

    let unique_name = format!("{}_{}.{}", session_id, uuid::Uuid::new_v4(), ext);
    let upload_dir = std::path::Path::new("uploads").join("proofs");

    // Ensure directory exists
    if let Err(e) = tokio::fs::create_dir_all(&upload_dir).await {
        return (StatusCode::INTERNAL_SERVER_ERROR, format!("Cannot create upload dir: {e}")).into_response();
    }

    let file_path = upload_dir.join(&unique_name);
    if let Err(e) = tokio::fs::write(&file_path, &bytes).await {
        return (StatusCode::INTERNAL_SERVER_ERROR, format!("Cannot write file: {e}")).into_response();
    }

    let path_str = file_path.to_string_lossy().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    let proof = SessionProof {
        id: None,
        session_id,
        file_path: path_str,
        mime_type: Some(mime),
        uploaded_at: now,
    };

    match services::recurring::create_session_proof(&state.pool, proof).await {
        Ok(created) => (StatusCode::CREATED, Json(created)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

