use std::fs::File;
use std::io::Cursor;
use csv::{ReaderBuilder, WriterBuilder};
use super::csv_reader::CsvReader;
use super::file_decoder::FileDecoder;
use std::env;

pub struct StructureRepairService;

#[derive(Debug, Clone, Copy)]
pub enum RepairStrategy {
  Normalize, // Pad missing columns and truncate extra columns
  Skip,      // Skip rows with mismatched column count
}

impl StructureRepairService {
  pub fn repair(
    file_path: &str,
    strategy: RepairStrategy,
  ) -> Result<(String, usize), String> {
    println!("StructureRepairService: repairing {} with strategy {:?}", file_path, strategy);

    // Detect delimiter
    let delimiter = CsvReader::detect_delimiter(file_path)?;
    println!("Detected delimiter: {:?}", delimiter as char);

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

    // Calculate expected column count once
    let expected_column_count = headers.len();
    println!("Expected column count (from header): {}", expected_column_count);

    // Create output file
    let output = File::create(&temp_path)
      .map_err(|e| format!("Failed to create temp file: {}", e))?;
    let mut writer = WriterBuilder::new()
      .delimiter(delimiter as u8)
      .from_writer(output);

    // Write headers
    writer
      .write_record(&headers)
      .map_err(|e| format!("Failed to write headers: {}", e))?;

    let mut rows_processed = 0;
    let mut rows_skipped = 0;

    // Process records based on strategy
    for result in reader.records() {
      match result {
        Ok(record) => {
          let mut record_vec: Vec<String> = record.iter().map(|s| s.to_string()).collect();
          let current_column_count = record_vec.len();

          // Apply strategy
          let should_write = match strategy {
            RepairStrategy::Normalize => {
              // Normalize all rows to match expected column count
              if current_column_count < expected_column_count {
                // Pad with empty strings for missing columns
                let missing = expected_column_count - current_column_count;
                for _ in 0..missing {
                  record_vec.push(String::new());
                }
              } else if current_column_count > expected_column_count {
                // Truncate extra columns
                record_vec.truncate(expected_column_count);
              }
              true  // Always write normalized rows
            }
            RepairStrategy::Skip => {
              // Only write if column count matches exactly
              current_column_count == expected_column_count
            }
          };

          if should_write {
            writer
              .write_record(&record_vec)
              .map_err(|e| format!("Failed to write record: {}", e))?;
            rows_processed += 1;
          } else {
            rows_skipped += 1;
          }
        }
        Err(e) => {
          println!("Warning: failed to parse record - {}", e);
          continue;
        }
      }
    }

    writer
      .flush()
      .map_err(|e| format!("Failed to flush writer: {}", e))?;

    println!(
      "Structure repair complete: {} rows processed, {} rows skipped",
      rows_processed, rows_skipped
    );

    Ok((temp_path, rows_processed))
  }

  fn create_temp_path() -> Result<String, String> {
    let timestamp = std::time::SystemTime::now()
      .duration_since(std::time::UNIX_EPOCH)
      .map_err(|e| format!("Failed to get timestamp: {}", e))?
      .as_millis();

    let temp_dir = env::temp_dir();
    let temp_file = temp_dir.join(format!("rowwise-temp-{}.csv", timestamp));

    temp_file
      .to_str()
      .map(|s| s.to_string())
      .ok_or_else(|| "Invalid temp path".to_string())
  }
}