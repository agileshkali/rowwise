use crate::services::dedupe_service::DedupeService;

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanupResult {
  pub success: bool,
  pub temp_file_path: String,
  pub rows_processed: usize,
}

#[tauri::command]
pub async fn remove_duplicates(file_path: String) -> Result<CleanupResult, String> {
  println!("remove_duplicates command: file_path={}", file_path);

  let (temp_path, _, deduplicated_rows, _) = DedupeService::deduplicate(&file_path)?;

  Ok(CleanupResult {
    success: true,
    temp_file_path: temp_path,
    rows_processed: deduplicated_rows,
  })
}

#[tauri::command]
pub async fn deduplicate_by_columns(file_path: String, columns: Vec<String>) -> Result<CleanupResult, String> {
  println!("deduplicate_by_columns command: file_path={}, columns={:?}", file_path, columns);

  let (temp_path, _, kept_rows, _) = DedupeService::deduplicate_by_columns(&file_path, columns)?;

  Ok(CleanupResult {
    success: true,
    temp_file_path: temp_path,
    rows_processed: kept_rows,
  })
}
