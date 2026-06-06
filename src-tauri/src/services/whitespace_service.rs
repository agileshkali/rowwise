use csv::{ReaderBuilder, WriterBuilder};
use std::fs::File;
use std::io::Cursor;
use super::csv_reader::CsvReader;
use super::file_decoder::FileDecoder;

pub struct WhitespaceService;

impl WhitespaceService {
  /// Clean whitespace from all cells in a CSV file
  pub fn clean(file_path: &str) -> Result<(String, usize), String> {
    println!("WhitespaceService: cleaning whitespace from {}", file_path);

    // Detect delimiter
    let delimiter = CsvReader::detect_delimiter(file_path)?;
    println!("Detected delimiter: {:?}", delimiter);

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

    // Write headers with trimmed whitespace
    let headers = reader
      .headers()
      .map_err(|e| format!("Failed to read headers: {}", e))?
      .clone();

    let trimmed_headers: Vec<String> = headers
      .iter()
      .map(|h| h.trim().to_string())
      .collect();

    writer
      .write_record(&trimmed_headers)
      .map_err(|e| format!("Failed to write headers: {}", e))?;

    let mut row_count = 0;
    let mut cells_trimmed = 0;

    // Process records - trim all fields
    for result in reader.records() {
      match result {
        Ok(record) => {
          // Count cells that actually changed before trimming
          cells_trimmed += record.iter().filter(|f| *f != f.trim()).count();

          let trimmed_record: Vec<String> = record
            .iter()
            .map(|field| field.trim().to_string())
            .collect();

          writer
            .write_record(&trimmed_record)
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

    println!("WhitespaceService: cleaned {} rows, trimmed {} cells", row_count, cells_trimmed);

    Ok((temp_path, cells_trimmed))
  }

  fn create_temp_path() -> Result<String, String> {
    let timestamp = std::time::SystemTime::now()
      .duration_since(std::time::UNIX_EPOCH)
      .map_err(|e| format!("Failed to get timestamp: {}", e))?
      .as_millis();

    let temp_dir = std::env::temp_dir();
    let temp_file = temp_dir.join(format!("rowwise-cleaned-{}.csv", timestamp));

    temp_file
      .to_str()
      .map(|s| s.to_string())
      .ok_or_else(|| "Invalid temp path".to_string())
  }
}
