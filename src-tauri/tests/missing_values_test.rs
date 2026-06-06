use std::fs;
use std::io::Write;
use rowwise::services::filtered_rows_service::FilteredRowsService;
use rowwise::services::file_analysis::FileAnalysisService;

fn write_temp_csv(label: &str, content: &str) -> String {
    use std::sync::atomic::{AtomicU64, Ordering};
    static COUNTER: AtomicU64 = AtomicU64::new(0);
    let id = COUNTER.fetch_add(1, Ordering::Relaxed);
    let path = std::env::temp_dir().join(format!("rowwise-mv-{}-{}.csv", label, id));
    let path_str = path.to_str().unwrap().to_string();
    let mut file = fs::File::create(&path_str).expect("create temp");
    file.write_all(content.as_bytes()).expect("write temp");
    path_str
}

#[test]
fn filter_returns_only_rows_with_at_least_one_empty_cell() {
    let csv = "name,email,phone\nJohn,,555-0101\nJane,jane@test.com,\nBob,,\nAlice,alice@test.com,555-0104\n";
    let path = write_temp_csv("filter-basic", csv);

    let (headers, rows, total) = FilteredRowsService::scan(&path, "missing-values", 100)
        .expect("scan should succeed");

    assert_eq!(headers, vec!["name", "email", "phone"]);
    // John (missing email), Jane (missing phone), Bob (missing email+phone)
    assert_eq!(total, 3, "expected 3 rows with missing values");
    assert_eq!(rows.len(), 3);
    // Alice is complete — must not appear
    assert!(!rows.iter().any(|r| r[0] == "Alice"), "Alice should not appear");
}

#[test]
fn filter_excludes_fully_empty_rows() {
    // Empty rows are not "missing values" — they are a separate issue
    let csv = "name,email,phone\n,,,\nJohn,,555-0101\n";
    let path = write_temp_csv("filter-empty-excl", csv);

    let (_headers, rows, total) = FilteredRowsService::scan(&path, "missing-values", 100)
        .expect("scan should succeed");

    // Only John should appear (has a missing email). The blank row is excluded.
    assert_eq!(total, 1);
    assert_eq!(rows[0][0], "John");
}

#[test]
fn filter_respects_limit() {
    let csv = "a,b\n1,\n2,\n3,\n4,\n5,\n";
    let path = write_temp_csv("filter-limit", csv);

    let (_headers, rows, total) = FilteredRowsService::scan(&path, "missing-values", 2)
        .expect("scan should succeed");

    assert_eq!(total, 5, "total_matched should be 5 regardless of limit");
    assert_eq!(rows.len(), 2, "rows returned capped at limit");
}

#[test]
fn analysis_counts_missing_values_correctly() {
    // 3 data rows: John missing 1, Jane missing 1, Bob missing 2 → total 4 missing cells
    let csv = "name,email,phone\nJohn,,555-0101\nJane,jane@test.com,\nBob,,\nAlice,alice@test.com,555-0104\n";
    let path = write_temp_csv("analysis-mv", csv);

    let meta = FileAnalysisService::analyze(&path).expect("analyze should succeed");
    assert_eq!(meta.missing_value_count, 4, "expected 4 missing cells across 3 rows");
}

#[test]
fn analysis_does_not_count_empty_rows_as_missing_values() {
    // Empty row should NOT contribute to missing_value_count
    let csv = "name,email\n,\nAlice,alice@test.com\n";
    let path = write_temp_csv("analysis-no-empty-as-mv", csv);

    let meta = FileAnalysisService::analyze(&path).expect("analyze should succeed");
    assert_eq!(meta.empty_row_count, 1);
    assert_eq!(meta.missing_value_count, 0, "empty rows must not inflate missing_value_count");
}