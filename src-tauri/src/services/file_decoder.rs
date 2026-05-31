use std::fs;

#[derive(Clone, Debug)]
pub struct DecodedFile {
    pub content: String,
    pub detected_encoding: String,
    pub confidence: f32,
    pub was_lossy: bool,
}

pub struct FileDecoder;

impl FileDecoder {
    /// Decode a file to UTF-8, handling non-UTF-8 encodings gracefully
    ///
    /// Strategy:
    /// 1. Try UTF-8 validation (no conversion needed)
    /// 2. If not UTF-8, try detected encoding decode
    /// 3. If that fails, use lossy UTF-8 fallback
    pub fn decode(file_path: &str) -> Result<DecodedFile, String> {
        let file_bytes = fs::read(file_path)
            .map_err(|e| format!("Failed to read file: {}", e))?;

        // Step 1: Try UTF-8 validation first (no lossy needed)
        if let Ok(content) = std::str::from_utf8(&file_bytes) {
            println!("File is valid UTF-8");
            return Ok(DecodedFile {
                content: content.to_string(),
                detected_encoding: "UTF-8".to_string(),
                confidence: 1.0,
                was_lossy: false,
            });
        }

        // Step 2: Detect encoding and try to decode
        let (detected_encoding, confidence) = Self::detect_encoding(&file_bytes);
        println!(
            "File is not UTF-8, detected: {} (confidence: {:.2})",
            detected_encoding, confidence
        );

        // Try to decode using detected encoding
        if detected_encoding == "ISO-8859-1" {
            // ISO-8859-1 (Latin-1) can decode any byte sequence
            let decoded = Self::decode_latin1(&file_bytes);
            return Ok(DecodedFile {
                content: decoded,
                detected_encoding,
                confidence,
                was_lossy: false, // Latin-1 can represent all byte values
            });
        }

        // Step 3: Fallback to lossy UTF-8 conversion
        println!("Falling back to lossy UTF-8 conversion");
        let content = String::from_utf8_lossy(&file_bytes).into_owned();
        Ok(DecodedFile {
            content,
            detected_encoding,
            confidence,
            was_lossy: true,
        })
    }

    /// Detect encoding based on file content
    /// Returns (encoding_name, confidence)
    fn detect_encoding(file_bytes: &[u8]) -> (String, f32) {
        let sample_size = std::cmp::min(16384, file_bytes.len());
        let sample = &file_bytes[..sample_size];

        // Check for high-bit characters that suggest non-UTF-8
        let has_high_bit = sample.iter().any(|&b| b >= 0x80);

        if !has_high_bit {
            // All bytes are ASCII
            return ("UTF-8".to_string(), 1.0);
        }

        // Has high-bit bytes - assume Latin-1 compatible
        // In V1, we don't try to distinguish between Windows-1252, ISO-8859-1, etc.
        ("ISO-8859-1".to_string(), 0.85)
    }

    /// Decode Latin-1 (ISO-8859-1) to UTF-8
    /// Latin-1 is a direct mapping: each byte 0x00-0xFF maps to Unicode U+0000-U+00FF
    fn decode_latin1(bytes: &[u8]) -> String {
        bytes
            .iter()
            .map(|&b| char::from_u32(b as u32).unwrap_or('\u{FFFD}'))
            .collect()
    }
}