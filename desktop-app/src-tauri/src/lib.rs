use std::process::{Command, Child};
use std::fs;

use std::sync::Mutex;
use tauri::{State, Manager};
use tauri::path::BaseDirectory;

struct AppProcess(Mutex<Option<Child>>);

#[tauri::command]
async fn toggle_web_app(app: tauri::AppHandle, state: State<'_, AppProcess>, active: bool) -> Result<String, String> {
    let mut lock = state.0.lock().unwrap();
    
    if active {
        if lock.is_some() {
            return Ok("Web app is already running".to_string());
        }
        
        // In production, the web app is served by the Axum backend.
        // In dev, we might still want to launch it if we are using npm run dev.
        // But for MSI bundle, it should be served.
        
        if cfg!(debug_assertions) {
            println!("🚀 Starting browser app in dev mode...");
            let mut cmd = if cfg!(target_os = "windows") {
                let mut c = Command::new("cmd");
                c.args(["/C", "npm", "run", "dev"]);
                #[cfg(target_os = "windows")]
                {
                    use std::os::windows::process::CommandExt;
                    c.creation_flags(0x08000000);
                }
                c
            } else {
                let mut c = Command::new("npm");
                c.args(["run", "dev"]);
                c
            };

            let child = cmd.current_dir("../../frontend-browser")
                .spawn()
                .map_err(|e| format!("Failed to start web app: {}", e))?;
                
            *lock = Some(child);
            Ok("Web app started in dev mode".to_string())
        } else {
            Ok("Web app is served by the backend in production".to_string())
        }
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

#[tauri::command]
fn open_docs(app: tauri::AppHandle) -> Result<(), String> {
    let path = if cfg!(debug_assertions) {
        std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../docs/hify.html")
    } else {
        app.path()
            .resolve("_up_/_up_/docs/hify.html", BaseDirectory::Resource)
            .map_err(|e| e.to_string())?
    };
    open::that(&path).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .manage(AppProcess(Mutex::new(None)))
    .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
      if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_focus();
      }
    }))
    .on_window_event(|_window, event| {
      if let tauri::WindowEvent::CloseRequested { .. } = event {
        std::process::exit(0);
      }
    })
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      
      let handle = app.handle().clone();
      
      // Start the shared Axum backend
      tauri::async_runtime::spawn(async move {
        // 1. Resolve AppData path (Writable)
        let app_data_db_path = handle.path().resolve("hify.db", BaseDirectory::AppData)
            .expect("Failed to resolve AppData path");
            
        // 2. Ensure AppData directory exists
        if let Some(parent) = app_data_db_path.parent() {
            let _ = fs::create_dir_all(parent);
        }

        // 3. If DB doesn't exist in AppData, try to copy it from Resource
        if !app_data_db_path.exists() {
            if let Ok(resource_db_path) = handle.path().resolve("hify.db", BaseDirectory::Resource) {
                if resource_db_path.exists() {
                    println!("🚚 Copying bundled database to AppData: {:?}", resource_db_path);
                    if let Err(e) = fs::copy(&resource_db_path, &app_data_db_path) {
                        eprintln!("❌ Failed to copy database: {}", e);
                    }
                }
            }
        }

        let db_url = Some(format!("sqlite:{}", app_data_db_path.to_string_lossy()));
            
        let frontend_path = handle.path().resolve("_up_/_up_/frontend-browser/dist", BaseDirectory::Resource)
            .ok()
            .map(|p| p.to_string_lossy().into_owned());

        println!("🗄️ Database URL: {:?}", db_url);
        println!("🌐 Bundle Frontend Path: {:?}", frontend_path);

        match hify_core::start_server(db_url, frontend_path).await {
            Ok(_) => println!("✅ Axum server started successfully"),
            Err(e) => {
                eprintln!("❌ Failed to start Axum server: {}", e);
                let msg = format!(
                    "Failed to start the backend server:\n{}\n\nClose any other running instances of Hify and try again.",
                    e
                );
                tauri::async_runtime::spawn_blocking(move || {
                    rfd::MessageDialog::new()
                        .set_title("Hify — Startup Error")
                        .set_description(&msg)
                        .set_level(rfd::MessageLevel::Error)
                        .show();
                }).await.ok();
                std::process::exit(1);
            }
        }
      });

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![toggle_web_app, open_url, open_docs])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
