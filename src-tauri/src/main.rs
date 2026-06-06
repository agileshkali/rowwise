#![cfg_attr(all(not(debug_assertions), target_os = "windows"), windows_subsystem = "windows")]

mod commands;
mod types;
mod services;
mod utils;

fn main() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .invoke_handler(tauri::generate_handler![
      commands::analyze::analyze_file,
      commands::preview::get_preview,
      commands::preview::get_filtered_rows,
      commands::dedup::remove_duplicates,
      commands::dedup::deduplicate_by_columns,
      commands::normalize::normalize_delimiter,
      commands::whitespace::clean_whitespace,
      commands::empty_rows::remove_empty_rows,
      commands::repair::repair_structure,
      commands::repair::repair_encoding,
      commands::headers::repair_headers,
      commands::export::export_file,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
