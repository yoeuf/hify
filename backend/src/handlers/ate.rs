use axum::response::IntoResponse;

pub async fn list_modules() -> impl IntoResponse { "list ate modules" }
pub async fn list_sessions() -> impl IntoResponse { "list ate sessions" }
