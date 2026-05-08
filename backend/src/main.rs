#[tokio::main]
async fn main() -> anyhow::Result<()> {
    hify_core::start_server(None, None).await
}
