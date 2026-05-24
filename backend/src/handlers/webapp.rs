use axum::{extract::State, response::IntoResponse, http::StatusCode, Json};
use serde_json::json;
use std::process::Stdio;
use std::sync::atomic::Ordering;
use tokio::net::TcpStream;
use tokio::process::Command;

use crate::router::AppState;

pub async fn status(State(state): State<AppState>) -> impl IntoResponse {
    if state.frontend_path.is_some() {
        let online = state.web_app_active.load(Ordering::Relaxed);
        return (StatusCode::OK, Json(json!({ "online": online }))).into_response();
    }

    let online = TcpStream::connect("localhost:5173").await.is_ok();
    (StatusCode::OK, Json(json!({ "online": online }))).into_response()
}

pub async fn start(State(state): State<AppState>) -> impl IntoResponse {
    if state.frontend_path.is_some() {
        state.web_app_active.store(true, Ordering::Relaxed);
        return (StatusCode::OK, Json(json!({ "started": true }))).into_response();
    }

    if TcpStream::connect("localhost:5173").await.is_ok() {
        return (StatusCode::OK, Json(json!({ "started": false, "reason": "already running" }))).into_response();
    }

    let frontend_dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap_or(std::path::Path::new("."))
        .join("frontend-browser");

    tracing::info!("🚀 Starting web app in: {:?}", frontend_dir);

    let mut cmd = if cfg!(target_os = "windows") {
        let mut c = Command::new("cmd");
        c.args(["/C", "npm", "run", "dev"]);
        #[cfg(target_os = "windows")]
            {
                c.creation_flags(0x08000000);
            }
        c
    } else {
        let mut c = Command::new("npm");
        c.args(["run", "dev"]);
        c
    };

    match cmd
        .current_dir(&frontend_dir)
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
    {
        Ok(_) => {
            tracing::info!("✅ Web app process spawned");
            (StatusCode::OK, Json(json!({ "started": true }))).into_response()
        },
        Err(e) => {
            tracing::error!("❌ Failed to spawn web app: {}", e);
            (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response()
        },
    }
}

pub async fn stop(State(state): State<AppState>) -> impl IntoResponse {
    if state.frontend_path.is_some() {
        state.web_app_active.store(false, Ordering::Relaxed);
        return (StatusCode::OK, Json(json!({ "stopped": true }))).into_response();
    }

    if TcpStream::connect("localhost:5173").await.is_err() {
        return (StatusCode::OK, Json(json!({ "stopped": false, "reason": "not running" }))).into_response();
    }

    let result = if cfg!(target_os = "windows") {
        Command::new("powershell")
            .args(["-Command", "Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }"])
            .status()
            .await
    } else {
        Command::new("sh")
            .args(["-c", "fuser -k 5173/tcp 2>/dev/null || lsof -ti:5173 | xargs -r kill -TERM"])
            .status()
            .await
    };

    match result {
        Ok(_) => (StatusCode::OK, Json(json!({ "stopped": true }))).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    }
}
