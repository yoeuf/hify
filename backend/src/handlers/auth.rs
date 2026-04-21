use axum::response::IntoResponse;

pub async fn login() -> impl IntoResponse {
    "login"
}

pub async fn me() -> impl IntoResponse {
    "me"
}
