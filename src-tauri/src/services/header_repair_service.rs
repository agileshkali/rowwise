use std::collections::HashMap;
use std::fs::File;
use std::io::Cursor;
use csv::{ReaderBuilder, WriterBuilder};
use super::file_decoder::FileDecoder;
use super::delimiter_detector::detect_delimiter;
use std::env;

pub struct HeaderRepairService;

pub struct HeaderRepairOutcome {
    pub temp_path: String,
    pub blank_headers_fixed: usize,
    pub duplicate_headers_fixed: usize,
}

impl HeaderRepairService {
    pub fn repair(file_path: &str) -> Result<HeaderRepairOutcome, String> {
        let decoded = FileDecoder::decode(file_path)?;
        let content = decoded.content;
        let delimiter = detect_delimiter(&content);

        let cursor = Cursor::new(content.as_bytes());
        let mut reader = ReaderBuilder::new()
            .delimiter(delimiter as u8)
            .flexible(true)
            .from_reader(cursor);

        let raw_headers = reader
            .headers()
            .map_err(|e| format!("Failed to read headers: {}", e))?
            .clone();

        let (fixed_headers, blank_fixed, dup_fixed) = Self::fix_headers(&raw_headers);

        let temp_path = Self::temp_path()?;
        let output = File::create(&temp_path)
            .map_err(|e| format!("Failed to create temp file: {}", e))?;
        let mut writer = WriterBuilder::new()
            .delimiter(delimiter as u8)
            .from_writer(output);

        writer
            .write_record(&fixed_headers)
            .map_err(|e| format!("Failed to write headers: {}", e))?;

        for result in reader.records() {
            let record = result.map_err(|e| format!("CSV parse error: {}", e))?;
            writer
                .write_record(&record)
                .map_err(|e| format!("Failed to write record: {}", e))?;
        }

        writer.flush().map_err(|e| format!("Failed to flush: {}", e))?;

        println!(
            "HeaderRepairService: blank_fixed={}, dup_fixed={}",
            blank_fixed, dup_fixed
        );

        Ok(HeaderRepairOutcome {
            temp_path,
            blank_headers_fixed: blank_fixed,
            duplicate_headers_fixed: dup_fixed,
        })
    }

    /// Resolves blank headers (position-based name) then deduplicates (case-insensitive,
    /// preserving original casing). Returns (fixed_headers, blank_count, dup_count).
    pub fn fix_headers(headers: &csv::StringRecord) -> (Vec<String>, usize, usize) {
        let mut result: Vec<String> = Vec::with_capacity(headers.len());
        // lowercase key → how many times this name has been seen so far
        let mut seen: HashMap<String, usize> = HashMap::new();
        let mut blank_fixed = 0usize;
        let mut dup_fixed = 0usize;

        for (i, raw) in headers.iter().enumerate() {
            let trimmed = raw.trim();

            // Step 1: give blank headers a position-based name
            let candidate = if trimmed.is_empty() {
                blank_fixed += 1;
                format!("Column_{}", i + 1)
            } else {
                trimmed.to_string()
            };

            // Step 2: deduplicate case-insensitively, preserve casing of output
            let key = candidate.to_lowercase();
            let count = seen.entry(key).or_insert(0);
            *count += 1;

            let final_name = if *count == 1 {
                candidate
            } else {
                dup_fixed += 1;
                format!("{}_{}", candidate, count)
            };

            result.push(final_name);
        }

        (result, blank_fixed, dup_fixed)
    }

    fn temp_path() -> Result<String, String> {
        use std::sync::atomic::{AtomicU64, Ordering};
        static COUNTER: AtomicU64 = AtomicU64::new(0);
        let id = COUNTER.fetch_add(1, Ordering::Relaxed);
        let ts = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map_err(|e| format!("time error: {}", e))?
            .as_millis();
        let path = env::temp_dir().join(format!("rowwise-headers-{}-{}.csv", ts, id));
        path.to_str()
            .map(|s| s.to_string())
            .ok_or_else(|| "Invalid temp path".to_string())
    }
}