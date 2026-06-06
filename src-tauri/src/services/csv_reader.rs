use csv::ReaderBuilder;
use std::io::Cursor;
use super::delimiter_detector::detect_delimiter;
use super::file_decoder::FileDecoder;

pub struct CsvReader;

impl CsvReader {
  /// Decode file content (handles encoding detection)
  fn decode_file(file_path: &str) -> Result<String, String> {
    let decoded = FileDecoder::decode(file_path)?;
    Ok(decoded.content)
  }

  /// Create a CSV reader configured with auto-detected delimiter
  fn create_reader(file_path: &str) -> Result<(csv::Reader<Cursor<Vec<u8>>>, char), String> {
    // Decode file using shared decoder (handles all encoding issues)
    let content = Self::decode_file(file_path)?;

    // Detect delimiter from decoded content
    let delimiter = detect_delimiter(&content);
    println!("Detected delimiter: {:?}", delimiter);

    // Create reader with detected delimiter using content as bytes
    let bytes = content.into_bytes();
    let cursor = Cursor::new(bytes);
    let reader = ReaderBuilder::new()
      .delimiter(delimiter as u8)
      .flexible(true)
      .from_reader(cursor);

    Ok((reader, delimiter))
  }

  /// Open a CSV file and return (headers, total_rows, delimiter)
  pub fn open(file_path: &str) -> Result<(Vec<String>, usize, char), String> {
    let (mut reader, delimiter) = Self::create_reader(file_path)?;

    // Get headers
    let headers = reader
      .headers()
      .map_err(|e| format!("Failed to read headers: {}", e))?
      .iter()
      .map(|h| h.to_string())
      .collect::<Vec<_>>();

    // Count rows the csv reader sees (blank lines are skipped silently)
    let mut total_rows = 0;
    for _ in reader.records() {
      total_rows += 1;
    }

    // Add blank lines that the csv reader skipped
    let content = Self::decode_file(file_path)?;
    let blank_lines = content.lines().skip(1).filter(|l| l.trim().is_empty()).count();
    total_rows += blank_lines;

    Ok((headers, total_rows, delimiter))
  }

  /// Read first N rows from CSV file
  pub fn read_preview(file_path: &str, max_rows: usize) -> Result<Vec<Vec<String>>, String> {
    let content = Self::decode_file(file_path)?;
    let delimiter = detect_delimiter(&content);

    // Determine header column count so blank lines can be injected as
    // empty rows with the correct number of fields. The csv crate silently
    // skips blank lines — we replace them before parsing so users can see
    // where empty rows exist in the preview.
    let header_col_count = content
      .lines()
      .next()
      .map(|h| h.split(delimiter).count())
      .unwrap_or(1);
    let empty_row_repr = vec![""; header_col_count].join(&delimiter.to_string());

    // Replace blank data lines with empty CSV rows before parsing.
    // Only process header + first max_rows lines — no need to iterate the entire
    // file when the preview only shows max_rows rows.
    let processed: String = content
      .lines()
      .take(max_rows + 1)
      .enumerate()
      .map(|(i, line)| {
        if i > 0 && line.trim().is_empty() {
          empty_row_repr.clone()
        } else {
          line.to_string()
        }
      })
      .collect::<Vec<_>>()
      .join("\n");

    let bytes = processed.into_bytes();
    let cursor = Cursor::new(bytes);
    let mut reader = ReaderBuilder::new()
      .delimiter(delimiter as u8)
      .flexible(true)
      .from_reader(cursor);

    let mut rows = vec![];

    for result in reader.records() {
      if rows.len() >= max_rows {
        break;
      }
      match result {
        Ok(record) => {
          rows.push(record.iter().map(|f| f.to_string()).collect::<Vec<_>>());
        }
        Err(_) => continue,
      }
    }

    Ok(rows)
  }

  /// Get the detected delimiter for a file
  pub fn detect_delimiter(file_path: &str) -> Result<char, String> {
    let content = Self::decode_file(file_path)?;
    Ok(detect_delimiter(&content))
  }
}
