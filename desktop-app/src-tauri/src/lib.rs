#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      
      // Start the shared Axum backend
      tauri::async_runtime::spawn(async {
        match hify_core::start_server().await {
            Ok(_) => println!("✅ Axum server started successfully"),
            Err(e) => {
                eprintln!("❌ Failed to start Axum server: {}", e);
                log::error!("Failed to start Axum server: {}", e);
            }
        }
      });

      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
