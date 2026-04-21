use axum::response::IntoResponse;

pub async fn list() -> impl IntoResponse { "list departments" }
pub async fn create() -> impl IntoResponse { "create department" }
pub async fn get_one() -> impl IntoResponse { "get department" }
pub async fn update() -> impl IntoResponse { "update department" }
pub async fn delete() -> impl IntoResponse { "delete department" }
