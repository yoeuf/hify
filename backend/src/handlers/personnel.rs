use axum::response::IntoResponse;

pub async fn list() -> impl IntoResponse { "list personnel" }
pub async fn create() -> impl IntoResponse { "create personnel" }
