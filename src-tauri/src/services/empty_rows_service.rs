use csv::{ReaderBuilder, WriterBuilder};
use std::fs::File;
use super::csv_reader::CsvReader;
use super::file_decoder::FileDecoder;

pub struct EmptyRowsService;

impl EmptyRowsService {
  /// Remove completely empty rows from a CSV file
  /// Handles both: blank lines in source and rows with all empty fields
  pub fn remove(file_path: &str) -> Result<(String, usize, usize, usize), String> {
    println!("EmptyRowsService: removing empty rows from {}", file_path);

    // First, decode file and remove blank lines (handles encoding detection)
    let decoded = FileDecoder::decode(file_path)?;
    let content = decoded.content;

    // Remove completely blank lines (lines with only whitespace)
    let filtered_content: String = content
      .lines()
      .filter(|line| !line.trim().is_empty())
      .map(|line| format!("{}\n", line))
      .collect();

    // Create a temporary intermediate file with blank lines removed
    let intermediate_path = Self::create_temp_path()?;
    std::fs::write(&intermediate_path, &filtered_content)
      .map_err(|e| format!("Failed to write intermediate file: {}", e))?;

    // Detect delimiter
    let delimiter = CsvReader::detect_delimiter(&intermediate_path)?;
    println!("Detected delimiter: {:?}", delimiter);

    // Create final temp file path
    let temp_path = Self::create_temp_path()?;

    // Open intermediate file with detected delimiter
    let input = File::open(&intermediate_path)
      .map_err(|e| format!("Failed to open intermediate file: {}", e))?;
    let mut reader = ReaderBuilder::new()
      .delimiter(delimiter as u8)
      .flexible(true)
      .from_reader(input);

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

    let mut original_rows = 0;
    let mut kept_rows = 0;
    let mut removed_rows = 0;

    // Process records - skip rows with all empty fields
    for result in reader.records() {
      match result {
        Ok(record) => {
          original_rows += 1;

          // Check if row is completely empty (all fields are empty/whitespace)
          let is_empty = record.iter().all(|field| field.trim().is_empty());

          if !is_empty {
            writer
              .write_record(&record)
              .map_err(|e| format!("Failed to write record: {}", e))?;
            kept_rows += 1;
          } else {
            removed_rows += 1;
            println!("Skipping empty row");
          }
        }
        Err(e) => {
          println!("Warning: skipping malformed row - {}", e);
          continue;
        }
      }
    }

    writer
      .flush()
      .map_err(|e| format!("Failed to flush writer: {}", e))?;

    // Clean up intermediate file
    let _ = std::fs::remove_file(&intermediate_path);

    println!(
      "EmptyRowsService: removed {} empty rows, kept {} rows",
      removed_rows, kept_rows
    );

    Ok((temp_path, original_rows, kept_rows, removed_rows))
  }

  fn create_temp_path() -> Result<String, String> {
    let timestamp = std::time::SystemTime::now()
      .duration_since(std::time::UNIX_EPOCH)
      .map_err(|e| format!("Failed to get timestamp: {}", e))?
      .as_millis();

    let temp_dir = std::env::temp_dir();
    let temp_file = temp_dir.join(format!("rowwise-cleaned-rows-{}.csv", timestamp));

    temp_file
      .to_str()
      .map(|s| s.to_string())
      .ok_or_else(|| "Invalid temp path".to_string())
  }
}
