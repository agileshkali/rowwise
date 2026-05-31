use super::dedup::CleanupResult;
use crate::services::normalize_service::NormalizeService;

#[tauri::command]
pub async fn normalize_delimiter(file_path: String) -> Result<CleanupResult, String> {
  println!("normalize_delimiter command: file_path={}", file_path);

  let (temp_path, rows_processed) = NormalizeService::to_standard_csv(&file_path)?;

  Ok(CleanupResult {
    success: true,
    temp_file_path: temp_path,
    rows_processed,
  })
}
