use axum::response::IntoResponse;

pub async fn list() -> impl IntoResponse { "list formations" }
pub async fn create() -> impl IntoResponse { "create formation" }
