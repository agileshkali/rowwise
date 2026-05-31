use std::fs;
use std::path::Path;
use csv::ReaderBuilder;
use std::fs::File;
use std::io::Cursor;
use super::file_decoder::FileDecoder;

pub struct FileAnalysisService;

impl FileAnalysisService {
  /// Analyze a CSV file and return metadata
  pub fn analyze(file_path: &str) -> Result<FileMetadata, String> {
    let path = Path::new(file_path);

    // Verify file exists
    if !path.exists() {
      return Err(format!("File not found: {}", file_path));
    }

    // Get file size
    let metadata = fs::metadata(path)
      .map_err(|e| format!("Cannot read file: {}", e))?;
    let file_size_bytes = metadata.len();

    // Decode file using shared decoder (handles encoding detection & conversion)
    let decoded = FileDecoder::decode(file_path)?;
    let content = decoded.content;
    let encoding = decoded.detected_encoding.clone();
    let confidence = decoded.confidence;

    // Detect delimiter from decoded content
    let delimiter = Self::detect_delimiter(&content);

    // Count rows and columns using decoded content (no file I/O needed)
    let (row_count, column_count, missing_cols, extra_cols) = Self::count_rows_and_columns(&content, delimiter)?;

    Ok(FileMetadata {
      filename: path.file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("unknown")
        .to_string(),
      file_size_bytes,
      row_count,
      column_count,
      delimiter,
      encoding,
      encoding_confidence: confidence,
      malformed_row_count: missing_cols + extra_cols,
      rows_with_missing_columns: missing_cols,
      rows_with_extra_columns: extra_cols,
    })
  }

  /// Detect the delimiter (comma, semicolon, tab, pipe)
  fn detect_delimiter(content: &str) -> char {
    let first_line = content.lines().next().unwrap_or("");

    // Count occurrences of each potential delimiter
    let comma_count = first_line.matches(',').count();
    let semicolon_count = first_line.matches(';').count();
    let tab_count = first_line.matches('\t').count();
    let pipe_count = first_line.matches('|').count();

    // Return the most common delimiter
    match [
      (comma_count, ','),
      (semicolon_count, ';'),
      (tab_count, '\t'),
      (pipe_count, '|'),
    ].iter().max_by_key(|(count, _)| count) {
      Some((count, delim)) if *count > 0 => *delim,
      _ => ',', // Default to comma
    }
  }

  /// Count rows and columns using proper CSV parsing to handle quoted fields
  fn count_rows_and_columns(content: &str, delimiter: char) -> Result<(usize, usize, usize, usize), String> {
    let bytes = content.as_bytes().to_vec();
    let cursor = Cursor::new(bytes);

    let mut reader = ReaderBuilder::new()
      .delimiter(delimiter as u8)
      .flexible(true)
      .from_reader(cursor);

    let mut missing_column_rows = 0;
    let mut extra_column_rows = 0;

    // Read headers
    let headers = reader
      .headers()
      .map_err(|e| format!("Failed to read headers: {}", e))?;
    let column_count = headers.len();
    let mut row_count = 1; // Count header

    // Read data rows
    for result in reader.records() {
      match result {
        Ok(record) => {
          row_count += 1;
          let col_count = record.len();
          println!("Row {}: {} columns", row_count, col_count);

          if col_count < column_count {
            missing_column_rows += 1;
          } else if col_count > column_count {
            extra_column_rows += 1;
          }
        }
        Err(e) => {
          println!("CSV parse error: {}", e);
          continue;
        }
      }
    }

    println!("Total rows read: {}, missing cols: {}, extra cols: {}", row_count, missing_column_rows, extra_column_rows);

    // Don't count the header in the data row count
    row_count -= 1;

    // Return: row_count (data only), column_count, missing_column_rows, extra_column_rows
    Ok((row_count, column_count, missing_column_rows, extra_column_rows))
  }

}

pub struct FileMetadata {
  pub filename: String,
  pub file_size_bytes: u64,
  pub row_count: usize,
  pub column_count: usize,
  pub delimiter: char,
  pub encoding: String,
  pub encoding_confidence: f32,
  pub malformed_row_count: usize,
  pub rows_with_missing_columns: usize,
  pub rows_with_extra_columns: usize,
}
