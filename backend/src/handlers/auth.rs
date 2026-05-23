use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use serde::{Deserialize, Serialize};

use crate::{
    db::models::{CreateWebUserRequest, UpdateWebUserRequest},
    middleware::auth::AuthUser,
    router::AppState,
    services,
};

// ─── Auth ──────────────────────────────────────────────────────────────────

#[derive(Deserialize)]
pub struct LoginRequest {
    pub username: String,
    pub password: String,
}

#[derive(Serialize)]
pub struct LoginResponse {
    pub token: String,
}

pub async fn login(
    State(state): State<AppState>,
    Json(body): Json<LoginRequest>,
) -> impl IntoResponse {
    match services::auth::login(&state.pool, &body.username, &body.password).await {
        Ok(Some(user)) => {
            let user_id = user.id.unwrap_or(0);
            match services::auth::create_jwt(user_id, user.department_id, &state.jwt_secret) {
                Ok(token) => (StatusCode::OK, Json(LoginResponse { token })).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        Ok(None) => (StatusCode::UNAUTHORIZED, "Invalid credentials").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn me(
    State(state): State<AppState>,
    auth: AuthUser,
) -> impl IntoResponse {
    match services::auth::get_web_user(&state.pool, auth.id).await {
        Ok(Some(user)) => (StatusCode::OK, Json(user)).into_response(),
        Ok(None) => (StatusCode::NOT_FOUND, "User not found").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

// ─── Manager-scoped reads (public server, require auth) ────────────────────

pub async fn my_employees(
    State(state): State<AppState>,
    auth: AuthUser,
) -> impl IntoResponse {
    match services::auth::list_my_employees(&state.pool, auth.department_id).await {
        Ok(items) => (StatusCode::OK, Json(items)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn my_training_assignments(
    State(state): State<AppState>,
    auth: AuthUser,
) -> impl IntoResponse {
    match services::auth::list_my_training_assignments(&state.pool, auth.department_id).await {
        Ok(items) => (StatusCode::OK, Json(items)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn my_training_histories(
    State(state): State<AppState>,
    auth: AuthUser,
) -> impl IntoResponse {
    match services::auth::list_my_training_histories(&state.pool, auth.department_id).await {
        Ok(items) => (StatusCode::OK, Json(items)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

// ─── Desktop auto-login (admin server only, no password required) ─────────
// Reachable only on 127.0.0.1:3001, so localhost access is the auth factor.

pub async fn desktop_token(State(state): State<AppState>) -> impl IntoResponse {
    match services::auth::desktop_admin(&state.pool).await {
        Ok(Some(user)) => {
            let user_id = user.id.unwrap_or(0);
            match services::auth::create_jwt(user_id, user.department_id, &state.jwt_secret) {
                Ok(token) => (StatusCode::OK, Json(LoginResponse { token })).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        Ok(None) => (StatusCode::NOT_FOUND, "No admin user found").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

// ─── Verify admin password ────────────────────────────────────────────────

#[derive(Deserialize)]
pub struct VerifyPasswordRequest { pub password: String }

pub async fn verify_admin_password(
    State(state): State<AppState>,
    Json(body): Json<VerifyPasswordRequest>,
) -> impl IntoResponse {
    match services::auth::verify_admin_password(&state.pool, &body.password).await {
        Ok(true)  => StatusCode::NO_CONTENT.into_response(),
        Ok(false) => (StatusCode::UNAUTHORIZED, "Incorrect password").into_response(),
        Err(e)    => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

// ─── Change admin password ─────────────────────────────────────────────────

#[derive(Deserialize)]
pub struct ChangePasswordRequest {
    pub current_password: String,
    pub new_password: String,
}

pub async fn change_admin_password(
    State(state): State<AppState>,
    Json(body): Json<ChangePasswordRequest>,
) -> impl IntoResponse {
    match services::auth::change_admin_password(&state.pool, &body.current_password, &body.new_password).await {
        Ok(true)  => StatusCode::NO_CONTENT.into_response(),
        Ok(false) => (StatusCode::UNAUTHORIZED, "Current password is incorrect").into_response(),
        Err(e)    => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

// ─── Web user management (admin server only) ───────────────────────────────

pub async fn list_web_users(State(state): State<AppState>) -> impl IntoResponse {
    match services::auth::list_web_users(&state.pool).await {
        Ok(users) => (StatusCode::OK, Json(users)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn create_web_user(
    State(state): State<AppState>,
    Json(body): Json<CreateWebUserRequest>,
) -> impl IntoResponse {
    match services::auth::create_web_user(&state.pool, body).await {
        Ok(user) => (StatusCode::CREATED, Json(user)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn update_web_user(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(body): Json<UpdateWebUserRequest>,
) -> impl IntoResponse {
    match services::auth::update_web_user(&state.pool, id, body).await {
        Ok(user) => (StatusCode::OK, Json(user)).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

pub async fn delete_web_user(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> impl IntoResponse {
    match services::auth::delete_web_user(&state.pool, id).await {
        Ok(_) => StatusCode::NO_CONTENT.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}
