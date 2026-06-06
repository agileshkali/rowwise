use csv::{ReaderBuilder, WriterBuilder};
use std::collections::HashSet;
use std::fs::File;
use std::io::Cursor;
use super::csv_reader::CsvReader;
use super::file_decoder::FileDecoder;
use crate::utils::csv_utils::is_empty_record;

pub struct DedupeService;

impl DedupeService {
  pub fn deduplicate(file_path: &str) -> Result<(String, usize, usize, usize), String> {
    println!("DedupeService: deduplicating {}", file_path);

    // Detect delimiter
    let delimiter = CsvReader::detect_delimiter(file_path)?;

    // Create temp file path
    let temp_path = Self::create_temp_path()?;

    // Decode input file (handles encoding detection)
    let decoded = FileDecoder::decode(file_path)?;
    let bytes = decoded.content.into_bytes();
    let cursor = Cursor::new(bytes);

    // Open reader with detected delimiter
    let mut reader = ReaderBuilder::new()
      .delimiter(delimiter as u8)
      .flexible(true)
      .from_reader(cursor);

    // Create output file with same delimiter
    let output = File::create(&temp_path)
      .map_err(|e| format!("Failed to create temp file: {}", e))?;
    let mut writer = WriterBuilder::new()
      .delimiter(delimiter as u8)
      .from_writer(output);

    // Write headers
    let headers = reader
      .headers()
      .map_err(|e| format!("Failed to read headers: {}", e))?
      .clone();
    writer
      .write_record(&headers)
      .map_err(|e| format!("Failed to write headers: {}", e))?;

    let mut seen = HashSet::new();
    let mut original_rows = 0;
    let mut deduped_rows = 1; // Account for header
    let mut duplicates_removed = 0;

    // Process records
    for result in reader.records() {
      match result {
        Ok(record) => {
          original_rows += 1;

          // Skip empty rows from duplicate detection, but write them as-is
          // Empty rows are structural issues, not data duplicates
          if is_empty_record(&record) {
            writer
              .write_record(&record)
              .map_err(|e| format!("Failed to write record: {}", e))?;
            deduped_rows += 1;
            continue;
          }

          // Create a key from the record (entire row as string)
          let key = record.iter().collect::<Vec<_>>().join("\x1F");

          // If we haven't seen this row before, write it
          if seen.insert(key) {
            writer
              .write_record(&record)
              .map_err(|e| format!("Failed to write record: {}", e))?;
            deduped_rows += 1;
          } else {
            duplicates_removed += 1;
          }
        }
        Err(e) => {
          // Log malformed rows but continue
          println!("Warning: malformed row - {}", e);
          continue;
        }
      }
    }

    writer
      .flush()
      .map_err(|e| format!("Failed to flush writer: {}", e))?;

    println!(
      "DedupeService complete: {} original, {} deduped, {} removed",
      original_rows, deduped_rows - 1, duplicates_removed
    );

    Ok((temp_path, original_rows, deduped_rows - 1, duplicates_removed))
  }

  pub fn deduplicate_by_columns(
    file_path: &str,
    dedup_columns: Vec<String>,
  ) -> Result<(String, usize, usize, usize), String> {
    println!("DedupeService: deduplicating by columns {:?} from {}", dedup_columns, file_path);

    if dedup_columns.is_empty() {
      return Err("At least one column must be selected for deduplication".to_string());
    }

    // Detect delimiter
    let delimiter = CsvReader::detect_delimiter(file_path)?;

    // Create temp file path
    let temp_path = Self::create_temp_path()?;

    // Decode input file (handles encoding detection)
    let decoded = FileDecoder::decode(file_path)?;
    let bytes = decoded.content.into_bytes();
    let cursor = Cursor::new(bytes);

    // Open reader with detected delimiter
    let mut reader = ReaderBuilder::new()
      .delimiter(delimiter as u8)
      .flexible(true)
      .from_reader(cursor);

    // Read headers
    let headers = reader
      .headers()
      .map_err(|e| format!("Failed to read headers: {}", e))?
      .clone();

    // Find column indices for the dedup columns
    let column_indices: Result<Vec<usize>, String> = dedup_columns
      .iter()
      .map(|col_name| {
        headers
          .iter()
          .position(|h| h == col_name)
          .ok_or_else(|| format!("Column '{}' not found in CSV headers", col_name))
      })
      .collect();

    let column_indices = column_indices?;
    println!("Column indices for dedup: {:?}", column_indices);

    // Create output file with same delimiter
    let output = File::create(&temp_path)
      .map_err(|e| format!("Failed to create temp file: {}", e))?;
    let mut writer = WriterBuilder::new()
      .delimiter(delimiter as u8)
      .from_writer(output);

    // Write headers
    writer
      .write_record(&headers)
      .map_err(|e| format!("Failed to write headers: {}", e))?;

    let mut seen = HashSet::new();
    let mut original_rows = 0;
    let mut deduped_rows = 1; // Account for header
    let mut duplicates_removed = 0;

    // Process records
    for result in reader.records() {
      match result {
        Ok(record) => {
          original_rows += 1;

          // Skip empty rows from duplicate detection, but write them as-is
          // Empty rows are structural issues, not data duplicates
          if is_empty_record(&record) {
            writer
              .write_record(&record)
              .map_err(|e| format!("Failed to write record: {}", e))?;
            deduped_rows += 1;
            continue;
          }

          // Create a key from selected columns only
          let key = column_indices
            .iter()
            .filter_map(|&idx| record.get(idx))
            .collect::<Vec<_>>()
            .join("\x1F");

          // If we haven't seen this combination before, write it
          if seen.insert(key) {
            writer
              .write_record(&record)
              .map_err(|e| format!("Failed to write record: {}", e))?;
            deduped_rows += 1;
          } else {
            duplicates_removed += 1;
          }
        }
        Err(e) => {
          // Log malformed rows but continue
          println!("Warning: malformed row - {}", e);
          continue;
        }
      }
    }

    writer
      .flush()
      .map_err(|e| format!("Failed to flush writer: {}", e))?;

    println!(
      "DedupeService by columns complete: {} original, {} kept, {} removed",
      original_rows, deduped_rows - 1, duplicates_removed
    );

    Ok((temp_path, original_rows, deduped_rows - 1, duplicates_removed))
  }

  fn create_temp_path() -> Result<String, String> {
    let timestamp = std::time::SystemTime::now()
      .duration_since(std::time::UNIX_EPOCH)
      .map_err(|e| format!("Failed to get timestamp: {}", e))?
      .as_millis();

    let temp_dir = std::env::temp_dir();
    let temp_file = temp_dir.join(format!("rowwise-temp-{}.csv", timestamp));

    temp_file
      .to_str()
      .map(|s| s.to_string())
      .ok_or_else(|| "Invalid temp path".to_string())
  }
}
