use std::fs;
use std::io::Write;
use csv::ReaderBuilder;
use rowwise::services::header_repair_service::HeaderRepairService;

fn write_temp_csv(label: &str, content: &str) -> String {
    use std::sync::atomic::{AtomicU64, Ordering};
    static COUNTER: AtomicU64 = AtomicU64::new(0);
    let id = COUNTER.fetch_add(1, Ordering::Relaxed);
    let path = std::env::temp_dir().join(format!("rowwise-hr-{}-{}.csv", label, id));
    let path_str = path.to_str().unwrap().to_string();
    let mut file = fs::File::create(&path_str).expect("create temp");
    file.write_all(content.as_bytes()).expect("write temp");
    path_str
}

fn read_headers(path: &str) -> Vec<String> {
    let file = fs::File::open(path).expect("open");
    let mut reader = ReaderBuilder::new().flexible(true).from_reader(file);
    reader.headers().expect("headers").iter().map(|s| s.to_string()).collect()
}

fn read_data_rows(path: &str) -> Vec<Vec<String>> {
    let file = fs::File::open(path).expect("open");
    let mut reader = ReaderBuilder::new().flexible(true).from_reader(file);
    reader.records()
        .filter_map(|r| r.ok())
        .map(|r| r.iter().map(|f| f.to_string()).collect())
        .collect()
}

#[test]
fn blank_headers_named_by_position() {
    // Columns 2 and 4 are blank → Column_2 and Column_4
    let csv = "name,,email,\nJohn,data,john@test.com,extra\n";
    let path = write_temp_csv("blank-pos", csv);

    let outcome = HeaderRepairService::repair(&path).expect("repair");
    let headers = read_headers(&outcome.temp_path);

    assert_eq!(headers, vec!["name", "Column_2", "email", "Column_4"]);
    assert_eq!(outcome.blank_headers_fixed, 2);
    assert_eq!(outcome.duplicate_headers_fixed, 0);
}

#[test]
fn duplicate_headers_get_numeric_suffix() {
    let csv = "email,name,email\njohn@test.com,John,john2@test.com\n";
    let path = write_temp_csv("dup-suffix", csv);

    let outcome = HeaderRepairService::repair(&path).expect("repair");
    let headers = read_headers(&outcome.temp_path);

    assert_eq!(headers, vec!["email", "name", "email_2"]);
    assert_eq!(outcome.blank_headers_fixed, 0);
    assert_eq!(outcome.duplicate_headers_fixed, 1);
}

#[test]
fn case_insensitive_dedup_preserves_casing() {
    // Name/name/NAME are the same key lowercased
    let csv = "Name,name,NAME\n1,2,3\n";
    let path = write_temp_csv("case-dedup", csv);

    let outcome = HeaderRepairService::repair(&path).expect("repair");
    let headers = read_headers(&outcome.temp_path);

    assert_eq!(headers, vec!["Name", "name_2", "NAME_3"]);
    assert_eq!(outcome.duplicate_headers_fixed, 2);
}

#[test]
fn mixed_blank_and_duplicate_in_same_file() {
    // header-issues.csv pattern: name,email,,email
    // Col 3 blank → Column_3; second email → email_2
    let csv = "name,email,,email\nJohn,john@test.com,data,john@test.com\n";
    let path = write_temp_csv("mixed", csv);

    let outcome = HeaderRepairService::repair(&path).expect("repair");
    let headers = read_headers(&outcome.temp_path);

    assert_eq!(headers, vec!["name", "email", "Column_3", "email_2"]);
    assert_eq!(outcome.blank_headers_fixed, 1);
    assert_eq!(outcome.duplicate_headers_fixed, 1);
}

#[test]
fn data_rows_pass_through_unchanged() {
    let csv = "a,b,a\n1,2,3\n4,5,6\n";
    let path = write_temp_csv("data-passthrough", csv);

    let outcome = HeaderRepairService::repair(&path).expect("repair");

    // Headers fixed
    let headers = read_headers(&outcome.temp_path);
    assert_eq!(headers, vec!["a", "b", "a_2"]);

    // Data rows identical
    let rows = read_data_rows(&outcome.temp_path);
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[0], vec!["1", "2", "3"]);
    assert_eq!(rows[1], vec!["4", "5", "6"]);
}