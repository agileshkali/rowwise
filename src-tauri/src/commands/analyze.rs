use crate::types::AnalysisResult;
use crate::services::file_analysis::FileAnalysisService;

#[tauri::command]
pub async fn analyze_file(file_path: String) -> Result<AnalysisResult, String> {
  println!("analyze_file called");
  println!("file_path = {}", file_path);

  // Analyze the file
  let metadata = FileAnalysisService::analyze(&file_path)?;
  println!("[analyze_file] Analysis complete: {} rows, {} columns", metadata.row_count, metadata.column_count);

  // Build warnings
  let mut warnings = vec![];
  if metadata.malformed_row_count > 0 {
    warnings.push(format!("{} inconsistent rows detected", metadata.malformed_row_count));
    if metadata.rows_with_missing_columns > 0 {
      warnings.push(format!("  {} rows have missing columns", metadata.rows_with_missing_columns));
    }
    if metadata.rows_with_extra_columns > 0 {
      warnings.push(format!("  {} rows have extra columns", metadata.rows_with_extra_columns));
    }
  }

  Ok(AnalysisResult {
    filename: metadata.filename,
    file_size_bytes: metadata.file_size_bytes,
    row_count: metadata.row_count,
    column_count: metadata.column_count,
    delimiter: metadata.delimiter.to_string(),
    encoding: metadata.encoding,
    encoding_confidence: metadata.encoding_confidence,
    empty_row_count: metadata.empty_row_count,
    duplicate_estimate: metadata.duplicate_count,
    malformed_row_count: metadata.malformed_row_count,
    rows_with_missing_columns: metadata.rows_with_missing_columns,
    rows_with_extra_columns: metadata.rows_with_extra_columns,
    whitespace_cell_count: metadata.whitespace_cell_count,
    missing_value_count: metadata.missing_value_count,
    blank_header_count: metadata.blank_header_count,
    duplicate_header_count: metadata.duplicate_header_count,
    warnings,
  })
}
