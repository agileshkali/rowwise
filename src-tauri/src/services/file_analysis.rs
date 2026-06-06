use std::fs;
use std::path::Path;
use std::collections::HashSet;
use std::hash::{Hash, Hasher};
use std::collections::hash_map::DefaultHasher;
use csv::ReaderBuilder;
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

    // Count rows, columns, empty rows, duplicates, whitespace issues, and missing values in a single pass
    let (row_count, column_count, missing_cols, extra_cols, csv_empty_row_count, duplicate_count, whitespace_cell_count, missing_value_count) =
      Self::count_rows_and_columns(&content, delimiter)?;

    // Count blank lines — the CSV crate skips them silently so they never
    // appear in reader.records() and are missed by count_rows_and_columns.
    // Skipping line 0 (header) prevents a malformed empty header from inflating the count.
    let blank_line_count = content.lines().skip(1).filter(|l| l.trim().is_empty()).count();

    // Combine both types: physically blank lines + CSV records where all fields are empty
    let empty_row_count = csv_empty_row_count + blank_line_count;

    // row_count from the CSV reader also misses blank lines — correct it here
    let row_count = row_count + blank_line_count;

    // Check header row for blank and duplicate header names
    let (blank_header_count, duplicate_header_count) =
      Self::check_headers(&content, delimiter)?;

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
      empty_row_count,
      duplicate_count,
      malformed_row_count: missing_cols + extra_cols,
      rows_with_missing_columns: missing_cols,
      rows_with_extra_columns: extra_cols,
      whitespace_cell_count,
      missing_value_count,
      blank_header_count,
      duplicate_header_count,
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

  /// Count rows, columns, structure issues, empty rows, duplicates, whitespace cells, and missing values in a single pass
  fn count_rows_and_columns(content: &str, delimiter: char) -> Result<(usize, usize, usize, usize, usize, usize, usize, usize), String> {
    // Borrow content bytes directly — avoids copying the entire file into a new Vec
    let cursor = Cursor::new(content.as_bytes());

    let mut reader = ReaderBuilder::new()
      .delimiter(delimiter as u8)
      .flexible(true)
      .from_reader(cursor);

    let mut missing_column_rows = 0;
    let mut extra_column_rows = 0;
    let mut empty_row_count = 0;
    let mut seen: HashSet<u64> = HashSet::new();
    let mut duplicate_count = 0;
    let mut whitespace_cell_count = 0;
    let mut missing_value_count = 0;
    // Tracks total cells across non-empty rows. Not yet exposed in AnalysisResult
    // but kept here so missing_percentage = missing_value_count / total_data_cells
    // can be added without reworking this function.
    let mut total_data_cells = 0usize;

    let headers = reader
      .headers()
      .map_err(|e| format!("Failed to read headers: {}", e))?;
    let column_count = headers.len();
    let mut row_count = 0;

    for result in reader.records() {
      match result {
        Ok(record) => {
          row_count += 1;

          // Single pass over all fields: empty-row check, whitespace, missing values,
          // and duplicate hash combined. Previously these were 4 separate iterators
          // over the same fields — this reduces that to one.
          let mut is_row_empty = true;
          let mut row_ws_cells: usize = 0;
          let mut row_mv_cells: usize = 0;
          let mut hasher = DefaultHasher::new();

          for field in record.iter() {
            let trimmed = field.trim();
            if !trimmed.is_empty() { is_row_empty = false; }
            if trimmed.is_empty() { row_mv_cells += 1; }
            if field != trimmed { row_ws_cells += 1; }
            field.hash(&mut hasher);
          }

          // Empty rows are tracked separately and excluded from all other metrics —
          // blank rows produce identical hashes and would corrupt the duplicate count,
          // and their blank cells are not missing values (the row itself is empty).
          if is_row_empty {
            empty_row_count += 1;
            continue;
          }

          let col_count = record.len();
          total_data_cells += col_count;

          if col_count < column_count {
            missing_column_rows += 1;
          } else if col_count > column_count {
            extra_column_rows += 1;
          }

          whitespace_cell_count += row_ws_cells;
          missing_value_count += row_mv_cells;

          if !seen.insert(hasher.finish()) {
            duplicate_count += 1;
          }
        }
        Err(e) => {
          println!("CSV parse error: {}", e);
          continue;
        }
      }
    }

    println!(
      "Total rows: {}, empty: {}, missing cols: {}, extra cols: {}, duplicates: {}, whitespace cells: {}, missing values: {}/{} cells",
      row_count, empty_row_count, missing_column_rows, extra_column_rows,
      duplicate_count, whitespace_cell_count, missing_value_count, total_data_cells
    );

    Ok((row_count, column_count, missing_column_rows, extra_column_rows, empty_row_count, duplicate_count, whitespace_cell_count, missing_value_count))
  }

  /// Check the header row for blank and duplicate header names.
  ///
  /// Blank: any header that is empty after trimming.
  /// Duplicate: a header name that appears more than once (case-insensitive, trimmed).
  ///
  /// Returns (blank_header_count, duplicate_header_count) where
  /// duplicate_header_count is the number of distinct names that appear more than once —
  /// not the number of extra occurrences. e.g. `email,email,email` → duplicate_count = 1.
  fn check_headers(content: &str, delimiter: char) -> Result<(usize, usize), String> {
    let cursor = Cursor::new(content.as_bytes());

    let mut reader = ReaderBuilder::new()
      .delimiter(delimiter as u8)
      .flexible(true)
      .from_reader(cursor);

    let headers = reader
      .headers()
      .map_err(|e| format!("Failed to read headers: {}", e))?;

    let mut blank_count = 0;
    let mut seen: HashSet<String> = HashSet::new();
    let mut duplicate_names: HashSet<String> = HashSet::new();

    for header in headers.iter() {
      let normalized = header.trim().to_lowercase();
      if normalized.is_empty() {
        blank_count += 1;
      } else if !seen.insert(normalized.clone()) {
        // Name already in seen → this is a duplicate name
        duplicate_names.insert(normalized);
      }
    }

    println!("Header check: {} blank, {} duplicate names", blank_count, duplicate_names.len());

    Ok((blank_count, duplicate_names.len()))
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
  pub empty_row_count: usize,
  pub duplicate_count: usize,
  pub malformed_row_count: usize,
  pub rows_with_missing_columns: usize,
  pub rows_with_extra_columns: usize,
  pub whitespace_cell_count: usize,
  pub missing_value_count: usize,
  pub blank_header_count: usize,
  pub duplicate_header_count: usize,
}
