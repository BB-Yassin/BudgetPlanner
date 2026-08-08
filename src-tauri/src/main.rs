#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use std::sync::Mutex;

use tauri::{Manager, RunEvent};
use tauri_plugin_shell::process::CommandChild;
use tauri_plugin_shell::ShellExt;

struct Backend(Mutex<Option<CommandChild>>);

fn tmp_dir() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|exe| exe.parent().map(|p| p.to_path_buf()))
        .unwrap_or_else(std::env::temp_dir)
}

// If a data file was previously stored in the platform app-data location
// (C:\Users\...\AppData on this machine), carry it over to the new exe-relative
// location so no user data is lost when moving between installs.
fn migrate_data_dir(new_dir: &std::path::Path) {
    let old_dir = std::env::var("APPDATA")
        .map(|d| std::path::PathBuf::from(d).join("com.local.budgetplanner"))
        .unwrap_or_default();
    if !old_dir.exists() {
        return;
    }
    for name in ["budget.db"] {
        let src = old_dir.join(name);
        let dst = new_dir.join(name);
        if src.exists() && !dst.exists() {
            let _ = std::fs::copy(&src, &dst);
        }
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            // The C:\ system drive is chronically near-full on this machine, so
            // store the SQLite data (and PyInstaller's startup unpack) next to
            // the app's executable on the roomy install drive.
            let data_dir = tmp_dir().join("budget-planner-data");
            std::fs::create_dir_all(&data_dir)?;

            migrate_data_dir(&data_dir);

            // PyInstaller one-file binaries unpack to $TEMP at runtime.
            let tmp = tmp_dir();
            let tmp_str = tmp.to_string_lossy().to_string();
            let sidecar = app
                .shell()
                .sidecar("budget-backend")
                .expect("sidecar not configured")
                .env("BUDGET_DATA_DIR", data_dir.to_string_lossy().to_string())
                .env("TEMP", &tmp_str)
                .env("TMP", &tmp_str);

            let child = sidecar.spawn().expect("failed to spawn backend sidecar");

            app.manage(Backend(Mutex::new(Some(child.1))));
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app_handle, event| {
            if let RunEvent::Exit = event {
                if let Some(backend) = app_handle.try_state::<Backend>() {
                    if let Some(child) = backend.0.lock().unwrap().take() {
                        let _ = child.kill();
                    }
                }
            }
        });
}