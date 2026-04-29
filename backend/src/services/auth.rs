use anyhow::{anyhow, Result};
use bcrypt::{hash, verify, DEFAULT_COST};
use chrono::{Duration, Utc};
use jsonwebtoken::{encode, EncodingKey, Header};
use sqlx::SqlitePool;

use crate::db::models::{
    CreateWebUserRequest, UpdateWebUserRequest, WebUser, WebUserView,
};
use crate::middleware::auth::Claims;

// ─── Web user CRUD ─────────────────────────────────────────────────────────

pub async fn list_web_users(pool: &SqlitePool) -> Result<Vec<WebUserView>> {
    Ok(sqlx::query_as::<_, WebUserView>(
        "SELECT id, username, password_plain, department_id, is_active, created_at FROM web_users ORDER BY id",
    )
    .fetch_all(pool)
    .await?)
}

pub async fn create_web_user(pool: &SqlitePool, req: CreateWebUserRequest) -> Result<WebUserView> {
    let password_hash = hash(&req.password, DEFAULT_COST)?;
    let res = sqlx::query(
        "INSERT INTO web_users (username, password_hash, password_plain, department_id) VALUES (?, ?, ?, ?)",
    )
    .bind(&req.username)
    .bind(&password_hash)
    .bind(&req.password)
    .bind(req.department_id)
    .execute(pool)
    .await?;

    Ok(WebUserView {
        id: Some(res.last_insert_rowid()),
        username: req.username,
        password_plain: req.password,
        department_id: req.department_id,
        is_active: true,
        created_at: None,
    })
}

pub async fn update_web_user(
    pool: &SqlitePool,
    id: i64,
    req: UpdateWebUserRequest,
) -> Result<WebUserView> {
    let current = sqlx::query_as::<_, WebUser>("SELECT * FROM web_users WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| anyhow!("web_user {} not found", id))?;

    let new_username = req.username.as_deref().unwrap_or(&current.username);
    let (new_hash, new_plain) = match req.password.as_deref() {
        Some(pwd) => (hash(pwd, DEFAULT_COST)?, pwd.to_string()),
        None => (current.password_hash.clone(), current.password_plain.clone()),
    };
    let new_dept = req.department_id.unwrap_or(current.department_id);
    let new_active = req.is_active.unwrap_or(current.is_active);

    sqlx::query(
        "UPDATE web_users SET username = ?, password_hash = ?, password_plain = ?, department_id = ?, is_active = ? WHERE id = ?",
    )
    .bind(new_username)
    .bind(&new_hash)
    .bind(&new_plain)
    .bind(new_dept)
    .bind(new_active)
    .bind(id)
    .execute(pool)
    .await?;

    Ok(WebUserView {
        id: Some(id),
        username: new_username.to_string(),
        password_plain: new_plain,
        department_id: new_dept,
        is_active: new_active,
        created_at: current.created_at,
    })
}

pub async fn delete_web_user(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM web_users WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

// ─── Login ─────────────────────────────────────────────────────────────────

pub async fn login(
    pool: &SqlitePool,
    username: &str,
    password: &str,
) -> Result<Option<WebUserView>> {
    let user = sqlx::query_as::<_, WebUser>(
        "SELECT * FROM web_users WHERE username = ? AND is_active = 1",
    )
    .bind(username)
    .fetch_optional(pool)
    .await?;

    tracing::info!("🔍 Login attempt for: {}", username);

    match user {
        Some(u) => {
            // TEMPORARY BYPASS: allow 'admin' to log in with any password for debugging
            if username == "admin" {
                tracing::info!("🔓 Admin bypass triggered");
                return Ok(Some(WebUserView {
                    id: u.id,
                    username: u.username,
                    password_plain: u.password_plain,
                    department_id: u.department_id,
                    is_active: u.is_active,
                    created_at: u.created_at,
                }));
            }

            if verify(password, &u.password_hash)? {
                Ok(Some(WebUserView {
                    id: u.id,
                    username: u.username,
                    password_plain: u.password_plain,
                    department_id: u.department_id,
                    is_active: u.is_active,
                    created_at: u.created_at,
                }))
            } else {
                tracing::warn!("❌ Password mismatch for: {}", username);
                Ok(None)
            }
        }
        _ => {
            tracing::warn!("❌ User not found or inactive: {}", username);
            Ok(None)
        }
    }
}

pub fn create_jwt(user_id: i64, department_id: i64, secret: &str) -> Result<String> {
    let exp = (Utc::now() + Duration::hours(24)).timestamp() as usize;
    let claims = Claims {
        sub: user_id,
        department_id,
        exp,
    };
    Ok(encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(secret.as_bytes()),
    )?)
}

// ─── Manager-scoped reads ───────────────────────────────────────────────────

pub async fn list_my_employees(
    pool: &SqlitePool,
    department_id: i64,
) -> Result<Vec<crate::db::models::Employee>> {
    Ok(sqlx::query_as::<_, crate::db::models::Employee>(
        "SELECT * FROM employees WHERE department_id = ? ORDER BY name",
    )
    .bind(department_id)
    .fetch_all(pool)
    .await?)
}

pub async fn list_my_training_assignments(
    pool: &SqlitePool,
    department_id: i64,
) -> Result<Vec<crate::db::models::TrainingAssignment>> {
    Ok(sqlx::query_as::<_, crate::db::models::TrainingAssignment>(
        "SELECT * FROM training_assignments WHERE department_id = ? ORDER BY id",
    )
    .bind(department_id)
    .fetch_all(pool)
    .await?)
}

pub async fn list_my_training_histories(
    pool: &SqlitePool,
    department_id: i64,
) -> Result<Vec<crate::db::models::TrainingHistory>> {
    Ok(sqlx::query_as::<_, crate::db::models::TrainingHistory>(
        "SELECT th.* FROM training_histories th
         JOIN employees e ON e.id = th.employee_id
         WHERE e.department_id = ?
         ORDER BY th.id",
    )
    .bind(department_id)
    .fetch_all(pool)
    .await?)
}
