use crate::types::ExportResult;
use crate::services::export_service::ExportService;
use std::path::Path;

#[tauri::command]
pub async fn export_file(
  source_path: String,
  dest_path: String,
) -> Result<ExportResult, String> {
  println!("export_file command: source={}, dest={}", source_path, dest_path);

  let (final_path, rows_exported) = ExportService::export(&source_path, &dest_path)?;

  // Extract filename from path
  let filename = Path::new(&final_path)
    .file_name()
    .and_then(|n| n.to_str())
    .unwrap_or("output.csv")
    .to_string();

  Ok(ExportResult {
    success: true,
    filename,
    rows_exported,
  })
}
