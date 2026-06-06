use crate::types::{PreviewResult, FilteredRowsResult};
use crate::services::preview_service::PreviewService;
use crate::services::filtered_rows_service::FilteredRowsService;

#[tauri::command]
pub async fn get_preview(file_path: String, limit: Option<usize>) -> Result<PreviewResult, String> {
  println!("get_preview command: file_path={}, limit={:?}", file_path, limit);
  PreviewService::extract(&file_path, limit)
}

#[tauri::command]
pub async fn get_filtered_rows(
  file_path: String,
  filter_type: String,
  limit: Option<usize>,
) -> Result<FilteredRowsResult, String> {
  let row_limit = limit.unwrap_or(200);
  println!("get_filtered_rows: filter={}, limit={}", filter_type, row_limit);

  let (headers, rows, total_matched) =
    FilteredRowsService::scan(&file_path, &filter_type, row_limit)?;

  Ok(FilteredRowsResult { headers, rows, total_matched })
}
