use std::fs::File;
use std::io::Write;
use std::env;

pub struct EncodingRepairService;

#[derive(Debug, Clone, Copy)]
pub enum EncodingStrategy {
  ConvertToUtf8,  // Convert from detected encoding to UTF-8
  IgnoreErrors,   // Keep encoding but replace invalid chars with '?'
}

impl EncodingRepairService {
  pub fn repair(
    file_path: &str,
    strategy: EncodingStrategy,
  ) -> Result<(String, usize), String> {
    println!("EncodingRepairService: repairing {} with strategy {:?}", file_path, strategy);

    // Read the entire file as bytes
    let file_bytes = std::fs::read(file_path)
      .map_err(|e| format!("Failed to read file: {}", e))?;

    // Try to detect if it's valid UTF-8
    let is_utf8 = std::str::from_utf8(&file_bytes).is_ok();
    let detected_encoding_name = if is_utf8 { "UTF-8" } else { "ISO-8859-1" };
    println!("Detected original encoding: {}", detected_encoding_name);

    // Create temp file path
    let temp_path = Self::create_temp_path()?;

    // Process based on strategy
    let output_bytes = match strategy {
      EncodingStrategy::ConvertToUtf8 => {
        // Decode from detected encoding, encode as UTF-8
        if is_utf8 {
          // Already UTF-8, just return as-is
          file_bytes.clone()
        } else {
          // Assume Latin-1 (ISO-8859-1), decode properly
          // Each byte in Latin-1 maps directly to Unicode code points 0-255
          let decoded: String = file_bytes.iter()
            .map(|&b| char::from_u32(b as u32).unwrap_or('\u{FFFD}'))
            .collect();
          decoded.as_bytes().to_vec()
        }
      }
      EncodingStrategy::IgnoreErrors => {
        // Try to decode as UTF-8, replace invalid sequences with '?'
        let mut result = Vec::new();
        let mut i = 0;
        while i < file_bytes.len() {
          if file_bytes[i] < 0x80 {
            // ASCII byte
            result.push(file_bytes[i]);
            i += 1;
          } else if (file_bytes[i] & 0xE0) == 0xC0 && i + 1 < file_bytes.len() {
            // 2-byte UTF-8 sequence
            if (file_bytes[i + 1] & 0xC0) == 0x80 {
              result.push(file_bytes[i]);
              result.push(file_bytes[i + 1]);
              i += 2;
            } else {
              result.push(b'?');
              i += 1;
            }
          } else if (file_bytes[i] & 0xF0) == 0xE0 && i + 2 < file_bytes.len() {
            // 3-byte UTF-8 sequence
            if (file_bytes[i + 1] & 0xC0) == 0x80 && (file_bytes[i + 2] & 0xC0) == 0x80 {
              result.push(file_bytes[i]);
              result.push(file_bytes[i + 1]);
              result.push(file_bytes[i + 2]);
              i += 3;
            } else {
              result.push(b'?');
              i += 1;
            }
          } else if (file_bytes[i] & 0xF8) == 0xF0 && i + 3 < file_bytes.len() {
            // 4-byte UTF-8 sequence
            if (file_bytes[i + 1] & 0xC0) == 0x80 && (file_bytes[i + 2] & 0xC0) == 0x80 && (file_bytes[i + 3] & 0xC0) == 0x80 {
              result.push(file_bytes[i]);
              result.push(file_bytes[i + 1]);
              result.push(file_bytes[i + 2]);
              result.push(file_bytes[i + 3]);
              i += 4;
            } else {
              result.push(b'?');
              i += 1;
            }
          } else {
            result.push(b'?');
            i += 1;
          }
        }
        result
      }
    };

    // Write to temp file
    let mut output_file = File::create(&temp_path)
      .map_err(|e| format!("Failed to create temp file: {}", e))?;
    output_file
      .write_all(&output_bytes)
      .map_err(|e| format!("Failed to write temp file: {}", e))?;

    let bytes_written = output_bytes.len();
    println!("Encoding repair complete: wrote {} bytes", bytes_written);

    Ok((temp_path, bytes_written))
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