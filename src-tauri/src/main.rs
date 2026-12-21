#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    fs,
    io::{ErrorKind, Write},
    path::PathBuf,
};
use tauri::Manager;

fn path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|dir| dir.join("planner.json"))
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn load(app: tauri::AppHandle) -> Result<Option<String>, String> {
    match fs::read_to_string(path(&app)?) {
        Ok(raw) => Ok(Some(raw)),
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

fn write_snapshot(target: PathBuf, data: &str) -> Result<(), String> {
    if data.len() > 5_400_000 {
        return Err("Encrypted planner too large".into());
    }
    let json: serde_json::Value = serde_json::from_str(data).map_err(|e| e.to_string())?;
    if json["vault"] != 1 || json.as_object().map(|o| o.len()) != Some(4)
        || !["salt","iv","payload"].iter().all(|k| json[*k].as_str().is_some_and(|s| !s.is_empty())) {
        return Err("Unknown planner format".into());
    }
    let dir = target.parent().ok_or("Missing parent")?;
    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let mut file = tempfile::NamedTempFile::new_in(dir).map_err(|e| e.to_string())?;
    file.write_all(data.as_bytes())
        .and_then(|_| file.as_file().sync_all())
        .map_err(|e| e.to_string())?;
    file.persist(target).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn save(app: tauri::AppHandle, data: String, previous: Option<String>) -> Result<(), String> {
    if load(app.clone())? != previous {return Err("Planner changed on disk. Reopen Dayfold.".into());}
    write_snapshot(path(&app)?, &data)
}

#[tauri::command]
async fn backup(data: String) -> Result<bool, String> {
    if let Some(file) = rfd::AsyncFileDialog::new()
        .set_file_name("Dayfold.json")
        .add_filter("JSON", &["json"])
        .save_file()
        .await
    {
        write_snapshot(file.path().to_owned(), &data)?;
        return Ok(true);
    }
    Ok(false)
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![load, save, backup])
        .run(tauri::generate_context!())
        .expect("Dayfold could not start");
}

#[test]
fn invalid_backup_preserves_previous_file() {
    let dir = tempfile::tempdir().unwrap();
    let target = dir.path().join("planner.json");
    let valid = r#"{"vault":1,"salt":"test","iv":"test","payload":"test"}"#;
    write_snapshot(target.clone(), valid).unwrap();
    assert!(write_snapshot(target.clone(), "{}").is_err());
    assert!(write_snapshot(target.clone(), r#"{"version":1,"items":[]}"#).is_err());
    assert_eq!(fs::read_to_string(target).unwrap(), valid);
}
