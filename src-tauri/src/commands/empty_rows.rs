use super::dedup::CleanupResult;
use crate::services::empty_rows_service::EmptyRowsService;

#[tauri::command]
pub async fn remove_empty_rows(file_path: String) -> Result<CleanupResult, String> {
  println!("remove_empty_rows command: file_path={}", file_path);

  let (temp_path, _, _, removed_rows) = EmptyRowsService::remove(&file_path)?;

  Ok(CleanupResult {
    success: true,
    temp_file_path: temp_path,
    rows_processed: removed_rows,
  })
}
