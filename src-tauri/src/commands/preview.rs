use crate::types::PreviewResult;
use crate::services::preview_service::PreviewService;

#[tauri::command]
pub async fn get_preview(file_path: String, limit: Option<usize>) -> Result<PreviewResult, String> {
  println!("get_preview command: file_path={}, limit={:?}", file_path, limit);
  PreviewService::extract(&file_path, limit)
}
