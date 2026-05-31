use std::fs;
use std::path::Path;
use super::file_decoder::FileDecoder;

pub struct ExportService;

impl ExportService {
  pub fn export(source_path: &str, dest_path: &str) -> Result<(String, usize), String> {
    println!("ExportService: exporting {} to {}", source_path, dest_path);

    // Verify source exists
    if !Path::new(source_path).exists() {
      return Err(format!("Source file not found: {}", source_path));
    }

    // Decode source file (handles encoding detection & conversion)
    let decoded = FileDecoder::decode(source_path)?;
    let content = decoded.content;

    // Count rows (excluding header)
    let row_count = content.lines().count().saturating_sub(1);

    // Write to destination as UTF-8 with BOM (Excel compatibility)
    let bom = b"\xEF\xBB\xBF";
    let mut output = Vec::new();
    output.extend_from_slice(bom);
    output.extend_from_slice(content.as_bytes());
    fs::write(dest_path, output)
      .map_err(|e| format!("Failed to write to destination: {}", e))?;

    println!("ExportService: exported {} rows to {}", row_count, dest_path);

    Ok((dest_path.to_string(), row_count))
  }
}
