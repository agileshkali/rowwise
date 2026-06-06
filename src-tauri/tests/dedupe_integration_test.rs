use std::fs;
use std::io::Write;
use csv::ReaderBuilder;
use rowwise::services::dedupe_service::DedupeService;

/// Create a uniquely-named temp file. Uses both a label and a counter to
/// avoid collisions when tests run in parallel within the same millisecond.
fn write_temp_csv(label: &str, content: &str) -> String {
    use std::sync::atomic::{AtomicU64, Ordering};
    static COUNTER: AtomicU64 = AtomicU64::new(0);
    let id = COUNTER.fetch_add(1, Ordering::Relaxed);

    let temp_dir = std::env::temp_dir();
    let path = temp_dir.join(format!("rowwise-{}-{}.csv", label, id));
    let path_str = path.to_str().unwrap().to_string();

    let mut file = fs::File::create(&path_str).expect("Failed to create temp CSV");
    file.write_all(content.as_bytes()).expect("Failed to write CSV content");
    path_str
}

/// Read all data rows from a CSV file (excludes header).
fn read_data_rows(path: &str) -> Vec<Vec<String>> {
    let file = fs::File::open(path).expect("Failed to open output CSV");
    let mut reader = ReaderBuilder::new().flexible(true).from_reader(file);
    reader
        .records()
        .filter_map(|r| r.ok())
        .map(|r| r.iter().map(|f| f.to_string()).collect())
        .collect()
}

// ─── Test 1: duplicates are removed, unique rows are preserved ──────────────

#[test]
fn test_dedupe_removes_exact_duplicates() {
    let input = "name,email\n\
                 Alice,alice@test.com\n\
                 Bob,bob@test.com\n\
                 Alice,alice@test.com\n\
                 Charlie,charlie@test.com\n\
                 Bob,bob@test.com\n";

    let input_path = write_temp_csv("dedup-input", input);
    let (output_path, _original, _kept, removed) =
        DedupeService::deduplicate(&input_path).expect("DedupeService::deduplicate failed");

    // Exactly 2 duplicates removed (second Alice, second Bob)
    assert_eq!(removed, 2, "Two duplicate rows should be removed");

    let rows = read_data_rows(&output_path);
    assert_eq!(rows.len(), 3, "Output should have 3 unique data rows");

    let names: Vec<&str> = rows.iter().map(|r| r[0].as_str()).collect();
    assert!(names.contains(&"Alice"),   "Alice should be present");
    assert!(names.contains(&"Bob"),     "Bob should be present");
    assert!(names.contains(&"Charlie"), "Charlie should be present");

    let _ = fs::remove_file(&input_path);
    let _ = fs::remove_file(&output_path);
}

// ─── Test 2: CSV empty records (,,) are preserved during dedup ───────────────

#[test]
fn test_dedupe_preserves_csv_empty_records() {
    // Blank lines are silently skipped by the CSV reader (expected behaviour).
    // Records where all fields are empty (,,) ARE visible to the reader and
    // must not be treated as duplicates of each other.
    // Use single-comma empty records (2 fields) to match the 2-column header.
    // ",," would be 3 fields — malformed for this header — and is a separate edge case.
    let input = "name,email\n\
                 Alice,alice@test.com\n\
                 Bob,bob@test.com\n\
                 ,\n\
                 Alice,alice@test.com\n\
                 ,\n";

    let input_path = write_temp_csv("dedup-empty-records", input);
    let (output_path, _original, _kept, removed) =
        DedupeService::deduplicate(&input_path).expect("DedupeService::deduplicate failed");

    // Only the duplicate Alice is removed; the two empty records survive
    assert_eq!(removed, 1, "Only the duplicate Alice should be removed");

    let rows = read_data_rows(&output_path);

    let empty_rows = rows.iter().filter(|r| r.iter().all(|f| f.trim().is_empty())).count();
    assert_eq!(empty_rows, 2, "Both empty records should be preserved");

    let data_rows: Vec<&Vec<String>> = rows.iter().filter(|r| !r.iter().all(|f| f.trim().is_empty())).collect();
    assert_eq!(data_rows.len(), 2, "Two non-empty data rows should remain (Alice, Bob)");

    let _ = fs::remove_file(&input_path);
    let _ = fs::remove_file(&output_path);
}

// ─── Test 3: file with no duplicates is unchanged ───────────────────────────

#[test]
fn test_dedupe_no_change_on_clean_file() {
    let input = "name,email\n\
                 Alice,alice@test.com\n\
                 Bob,bob@test.com\n\
                 Charlie,charlie@test.com\n";

    let input_path = write_temp_csv("dedup-clean", input);
    let (output_path, _original, _kept, removed) =
        DedupeService::deduplicate(&input_path).expect("DedupeService::deduplicate failed");

    assert_eq!(removed, 0, "No rows should be removed from a clean file");

    let rows = read_data_rows(&output_path);
    assert_eq!(rows.len(), 3, "All 3 rows should be present in output");

    let _ = fs::remove_file(&input_path);
    let _ = fs::remove_file(&output_path);
}