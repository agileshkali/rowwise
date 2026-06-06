use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AnalysisResult {
    pub filename: String,
    pub file_size_bytes: u64,
    pub row_count: usize,
    pub column_count: usize,
    pub delimiter: String,
    pub encoding: String,
    pub encoding_confidence: f32,
    pub empty_row_count: usize,
    pub duplicate_estimate: usize,
    pub malformed_row_count: usize,
    pub rows_with_missing_columns: usize,
    pub rows_with_extra_columns: usize,
    pub whitespace_cell_count: usize,
    pub missing_value_count: usize,
    pub blank_header_count: usize,
    pub duplicate_header_count: usize,
    pub warnings: Vec<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct PreviewResult {
    pub headers: Vec<String>,
    pub rows: Vec<Vec<String>>,
    pub total_rows: usize,
    pub preview_row_count: usize,
    pub warnings: Vec<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct FilteredRowsResult {
    pub headers: Vec<String>,
    pub rows: Vec<Vec<String>>,
    pub total_matched: usize,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ExportResult {
    pub success: bool,
    pub filename: String,
    pub rows_exported: usize,
}
