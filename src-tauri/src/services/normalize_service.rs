use csv::{ReaderBuilder, WriterBuilder};
use std::fs::File;
use std::io::Cursor;
use super::csv_reader::CsvReader;
use super::file_decoder::FileDecoder;

pub struct NormalizeService;

impl NormalizeService {
  /// Convert a CSV file to standard comma-delimited format
  pub fn to_standard_csv(file_path: &str) -> Result<(String, usize), String> {
    println!("NormalizeService: converting {} to standard CSV", file_path);

    // Detect original delimiter
    let original_delimiter = CsvReader::detect_delimiter(file_path)?;
    println!("Original delimiter: {:?}", original_delimiter);

    // Create temp file path
    let temp_path = Self::create_temp_path()?;

    // Decode input file (handles encoding detection)
    let decoded = FileDecoder::decode(file_path)?;
    let bytes = decoded.content.into_bytes();
    let cursor = Cursor::new(bytes);

    // Open reader with detected delimiter
    let mut reader = ReaderBuilder::new()
      .delimiter(original_delimiter as u8)
      .flexible(true)
      .from_reader(cursor);

    // Create output file with comma delimiter
    let output = File::create(&temp_path)
      .map_err(|e| format!("Failed to create temp file: {}", e))?;
    let mut writer = WriterBuilder::new()
      .delimiter(b',')
      .from_writer(output);

    // Write headers
    let headers = reader
      .headers()
      .map_err(|e| format!("Failed to read headers: {}", e))?
      .clone();
    writer
      .write_record(&headers)
      .map_err(|e| format!("Failed to write headers: {}", e))?;

    let mut row_count = 0;

    // Process records
    for result in reader.records() {
      match result {
        Ok(record) => {
          writer
            .write_record(&record)
            .map_err(|e| format!("Failed to write record: {}", e))?;
          row_count += 1;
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

    println!(
      "NormalizeService: converted {} rows to standard CSV",
      row_count
    );

    Ok((temp_path, row_count))
  }

  fn create_temp_path() -> Result<String, String> {
    let timestamp = std::time::SystemTime::now()
      .duration_since(std::time::UNIX_EPOCH)
      .map_err(|e| format!("Failed to get timestamp: {}", e))?
      .as_millis();

    let temp_dir = std::env::temp_dir();
    let temp_file = temp_dir.join(format!("rowwise-normalized-{}.csv", timestamp));

    temp_file
      .to_str()
      .map(|s| s.to_string())
      .ok_or_else(|| "Invalid temp path".to_string())
  }
}
