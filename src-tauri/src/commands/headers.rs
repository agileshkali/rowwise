use crate::services::header_repair_service::HeaderRepairService;

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HeaderRepairResult {
    pub success: bool,
    pub temp_file_path: String,
    pub blank_headers_fixed: usize,
    pub duplicate_headers_fixed: usize,
}

#[tauri::command]
pub async fn repair_headers(file_path: String) -> Result<HeaderRepairResult, String> {
    println!("repair_headers command: file_path={}", file_path);

    let outcome = HeaderRepairService::repair(&file_path)?;

    Ok(HeaderRepairResult {
        success: true,
        temp_file_path: outcome.temp_path,
        blank_headers_fixed: outcome.blank_headers_fixed,
        duplicate_headers_fixed: outcome.duplicate_headers_fixed,
    })
}