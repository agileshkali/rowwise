use super::dedup::CleanupResult;
use crate::services::whitespace_service::WhitespaceService;

#[tauri::command]
pub async fn clean_whitespace(file_path: String) -> Result<CleanupResult, String> {
  println!("clean_whitespace command: file_path={}", file_path);

  let (temp_path, rows_processed) = WhitespaceService::clean(&file_path)?;

  Ok(CleanupResult {
    success: true,
    temp_file_path: temp_path,
    rows_processed,
  })
}
