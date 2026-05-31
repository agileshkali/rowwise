use crate::services::structure_repair_service::{StructureRepairService, RepairStrategy};
use crate::services::encoding_repair_service::{EncodingRepairService, EncodingStrategy};
use crate::commands::dedup::CleanupResult;

#[tauri::command]
pub async fn repair_structure(
  file_path: String,
  strategy: String,
) -> Result<CleanupResult, String> {
  println!("repair_structure command: file_path={}, strategy={}", file_path, strategy);

  let repair_strategy = match strategy.as_str() {
    "normalize" => RepairStrategy::Normalize,
    "skip" => RepairStrategy::Skip,
    _ => return Err(format!("Unknown strategy: {}", strategy)),
  };

  let (temp_path, rows_processed) = StructureRepairService::repair(&file_path, repair_strategy)?;

  Ok(CleanupResult {
    success: true,
    temp_file_path: temp_path,
    rows_processed,
  })
}

#[tauri::command]
pub async fn repair_encoding(
  file_path: String,
  strategy: String,
) -> Result<CleanupResult, String> {
  println!("repair_encoding command: file_path={}, strategy={}", file_path, strategy);

  let encoding_strategy = match strategy.as_str() {
    "convert" => EncodingStrategy::ConvertToUtf8,
    "ignore-errors" => EncodingStrategy::IgnoreErrors,
    _ => return Err(format!("Unknown encoding strategy: {}", strategy)),
  };

  let (temp_path, bytes_written) = EncodingRepairService::repair(&file_path, encoding_strategy)?;

  Ok(CleanupResult {
    success: true,
    temp_file_path: temp_path,
    rows_processed: bytes_written,
  })
}