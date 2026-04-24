use std::process::{Command, Child};
use std::sync::Mutex;
use tauri::State;

struct AppProcess(Mutex<Option<Child>>);

#[tauri::command]
async fn toggle_web_app(state: State<'_, AppProcess>, active: bool) -> Result<String, String> {
    let mut lock = state.0.lock().unwrap();
    
    if active {
        if lock.is_some() {
            return Ok("Web app is already running".to_string());
        }
        
        println!("🚀 Starting browser app in ../../frontend-browser...");
        
        let child = Command::new("npm")
            .args(["run", "dev"])
            .current_dir("../../frontend-browser")
            .spawn()
            .map_err(|e| format!("Failed to start web app: {}", e))?;
            
        *lock = Some(child);
        Ok("Web app started successfully".to_string())
    } else {
        if let Some(mut child) = lock.take() {
            println!("🛑 Stopping browser app...");
            let _ = child.kill();
            Ok("Web app stopped".to_string())
        } else {
            Ok("Web app was not running".to_string())
        }
    }
}

#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    open::that(&url).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .manage(AppProcess(Mutex::new(None)))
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
    .invoke_handler(tauri::generate_handler![toggle_web_app, open_url])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
