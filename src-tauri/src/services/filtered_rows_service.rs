use csv::ReaderBuilder;
use std::io::Cursor;
use super::file_decoder::FileDecoder;
use super::delimiter_detector::detect_delimiter;

pub struct FilteredRowsService;

impl FilteredRowsService {
    /// Scan the full file and return rows matching the given filter type.
    ///
    /// Returns up to `limit` matching rows plus the total count of all
    /// matching rows in the file (which may exceed `limit`).
    ///
    /// Supported filter_type values:
    ///   "missing-values" — non-empty rows that have at least one blank cell
    ///   "empty-rows"     — rows where every field is blank after trimming
    ///   "whitespace"     — rows that have at least one cell with leading/trailing whitespace
    pub fn scan(
        file_path: &str,
        filter_type: &str,
        limit: usize,
    ) -> Result<(Vec<String>, Vec<Vec<String>>, usize), String> {
        let content = FileDecoder::decode(file_path)
            .map_err(|e| format!("Failed to decode file: {}", e))?
            .content;

        let delimiter = detect_delimiter(&content);
        let cursor = Cursor::new(content.as_bytes());

        let mut reader = ReaderBuilder::new()
            .delimiter(delimiter as u8)
            .flexible(true)
            .from_reader(cursor);

        let headers: Vec<String> = reader
            .headers()
            .map_err(|e| format!("Failed to read headers: {}", e))?
            .iter()
            .map(|h| h.to_string())
            .collect();

        let mut matched_rows: Vec<Vec<String>> = Vec::new();
        let mut total_matched: usize = 0;

        for result in reader.records() {
            let record = match result {
                Ok(r) => r,
                Err(_) => continue,
            };

            let row: Vec<String> = record.iter().map(|f| f.to_string()).collect();
            let is_empty_row = row.iter().all(|f| f.trim().is_empty());

            let matches = match filter_type {
                "missing-values" => {
                    !is_empty_row && row.iter().any(|f| f.trim().is_empty())
                }
                "empty-rows" => is_empty_row,
                "whitespace" => {
                    row.iter().any(|f| f.as_str() != f.trim())
                }
                _ => return Err(format!("Unknown filter_type: {}", filter_type)),
            };

            if matches {
                total_matched += 1;
                if matched_rows.len() < limit {
                    matched_rows.push(row);
                }
            }
        }

        println!(
            "FilteredRowsService: filter={} matched={} returned={}",
            filter_type, total_matched, matched_rows.len()
        );

        Ok((headers, matched_rows, total_matched))
    }
}