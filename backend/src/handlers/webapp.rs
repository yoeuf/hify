use axum::{response::IntoResponse, http::StatusCode, Json};
use serde_json::json;
use std::process::Stdio;
use tokio::net::TcpStream;
use tokio::process::Command;

pub async fn status() -> impl IntoResponse {
    let online = TcpStream::connect("127.0.0.1:5173").await.is_ok();
    (StatusCode::OK, Json(json!({ "online": online })))
}

pub async fn start() -> impl IntoResponse {
    if TcpStream::connect("127.0.0.1:5173").await.is_ok() {
        return (StatusCode::OK, Json(json!({ "started": false, "reason": "already running" }))).into_response();
    }

    let frontend_dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap_or(std::path::Path::new("."))
        .join("frontend-browser");

    match Command::new("npm")
        .args(["run", "dev"])
        .current_dir(&frontend_dir)
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
    {
        Ok(_) => (StatusCode::OK, Json(json!({ "started": true }))).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    }
}
