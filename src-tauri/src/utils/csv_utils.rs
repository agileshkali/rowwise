use csv::StringRecord;

/// A row is considered empty when every field, after trimming whitespace, is empty.
///
/// This is the single source of truth for empty row detection across all services.
///
/// Examples:
/// - `["", "", ""]` → `true` (all fields empty)
/// - `[" ", "\t", "\n"]` → `true` (all fields are whitespace)
/// - `["Alice", ""]` → `false` (at least one non-empty field)
/// - `["", "alice@example.com"]` → `false` (at least one non-empty field)
///
/// Note: Uses Rust's standard `trim()` which handles both ASCII and Unicode whitespace.
pub fn is_empty_record(record: &StringRecord) -> bool {
    record.iter().all(|field| field.trim().is_empty())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_all_empty_fields() {
        let record = StringRecord::from(vec!["", "", ""]);
        assert!(is_empty_record(&record));
    }

    #[test]
    fn test_all_whitespace_fields() {
        let record = StringRecord::from(vec![" ", "\t", "\n"]);
        assert!(is_empty_record(&record));
    }

    #[test]
    fn test_mixed_whitespace() {
        let record = StringRecord::from(vec!["  ", "\t\n  ", " "]);
        assert!(is_empty_record(&record));
    }

    #[test]
    fn test_unicode_whitespace() {
        // Non-breaking space (U+00A0)
        let record = StringRecord::from(vec!["\u{00A0}", "\u{00A0}"]);
        assert!(is_empty_record(&record));
    }

    #[test]
    fn test_one_non_empty_field() {
        let record = StringRecord::from(vec!["Alice", ""]);
        assert!(!is_empty_record(&record));
    }

    #[test]
    fn test_single_field_with_data() {
        let record = StringRecord::from(vec!["Alice"]);
        assert!(!is_empty_record(&record));
    }

    #[test]
    fn test_field_with_spaces_and_data() {
        let record = StringRecord::from(vec![" Alice "]);
        assert!(!is_empty_record(&record));
    }

    #[test]
    fn test_empty_record() {
        let record = StringRecord::from(Vec::<&str>::new());
        assert!(is_empty_record(&record));
    }
}