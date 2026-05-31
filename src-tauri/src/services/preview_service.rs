use crate::types::PreviewResult;
use super::csv_reader::CsvReader;

pub struct PreviewService;

impl PreviewService {
  pub fn extract(file_path: &str, limit: Option<usize>) -> Result<PreviewResult, String> {
    let max_rows = limit.unwrap_or(20);

    println!("PreviewService: extracting {} rows from {}", max_rows, file_path);

    // Get headers, total row count, and detected delimiter
    let (headers, total_rows, delimiter) = CsvReader::open(file_path)?;
    println!("PreviewService: detected delimiter: {:?}", delimiter);

    // Read preview rows
    let rows = CsvReader::read_preview(file_path, max_rows)?;
    let preview_row_count = rows.len();

    println!("PreviewService: extracted {} rows of {}", preview_row_count, total_rows);

    Ok(PreviewResult {
      headers,
      rows,
      total_rows,
      preview_row_count,
      warnings: vec![],
    })
  }
}
