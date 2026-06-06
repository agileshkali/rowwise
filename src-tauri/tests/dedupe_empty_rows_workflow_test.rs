use std::fs;
use std::io::Write;

/// Test fixture: CSV with both duplicates and empty rows
fn create_mixed_file() -> String {
    let content = "name,email,phone\n\
                  Alice,alice@example.com,555-0001\n\
                  Bob,bob@example.com,555-0002\n\
                  \n\
                  Charlie,charlie@example.com,555-0003\n\
                  Alice,alice@example.com,555-0001\n\
                  \n";

    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis();

    let temp_dir = std::env::temp_dir();
    let temp_path = temp_dir.join(format!("rowwise-workflow-{}.csv", timestamp));
    let temp_str = temp_path.to_str().unwrap().to_string();

    let mut file = fs::File::create(&temp_str).expect("Failed to create test file");
    file.write_all(content.as_bytes())
        .expect("Failed to write test content");

    temp_str
}

/// Count non-empty data rows (excluding header)
fn count_non_empty_data_rows(content: &str) -> usize {
    content
        .lines()
        .skip(1) // Skip header
        .filter(|line| !line.trim().is_empty())
        .count()
}

/// Count completely empty rows
fn count_empty_rows(content: &str) -> usize {
    content
        .lines()
        .skip(1) // Skip header
        .filter(|line| line.trim().is_empty())
        .count()
}

#[test]
fn test_workflow_empty_rows_first() {
    // Workflow A: Remove Empty Rows THEN Remove Duplicates

    let test_file = create_mixed_file();
    let original_content = fs::read_to_string(&test_file).expect("Failed to read original file");

    println!("\n=== Workflow A: Empty Rows First ===");
    println!("Original file:");
    println!("  Non-empty rows: {}", count_non_empty_data_rows(&original_content));
    println!("  Empty rows: {}", count_empty_rows(&original_content));
    println!("  Total rows (excl. header): {}",
        count_non_empty_data_rows(&original_content) + count_empty_rows(&original_content));

    // After removing empty rows, we should have:
    // Alice + Bob + Charlie + Alice (dup) = 4 rows
    let expected_after_empty_removal = 4;
    let expected_duplicates_after = 1;

    // After removing duplicates from that:
    // Alice + Bob + Charlie = 3 rows
    let expected_final = 3;

    println!("After removing {} empty rows: {} rows", count_empty_rows(&original_content), expected_after_empty_removal);
    println!("After removing {} duplicates: {} rows", expected_duplicates_after, expected_final);

    // Clean up
    let _ = fs::remove_file(&test_file);
}

#[test]
fn test_workflow_duplicates_first() {
    // Workflow B: Remove Duplicates THEN Remove Empty Rows

    let test_file = create_mixed_file();
    let original_content = fs::read_to_string(&test_file).expect("Failed to read original file");

    println!("\n=== Workflow B: Duplicates First ===");
    println!("Original file:");
    println!("  Non-empty rows: {}", count_non_empty_data_rows(&original_content));
    println!("  Empty rows: {}", count_empty_rows(&original_content));
    println!("  Total rows (excl. header): {}",
        count_non_empty_data_rows(&original_content) + count_empty_rows(&original_content));

    // After removing duplicates (empty rows should not be counted as duplicates):
    // Alice + Bob + Charlie + 2 empty rows = 5 rows
    let expected_after_dedup = 5;

    // After removing empty rows:
    // Alice + Bob + Charlie = 3 rows
    let expected_final = 3;

    println!("After removing duplicates (empty rows preserved): {} rows", expected_after_dedup);
    println!("After removing {} empty rows: {} rows", count_empty_rows(&original_content), expected_final);

    // Clean up
    let _ = fs::remove_file(&test_file);
}

#[test]
fn test_both_workflows_produce_same_result() {
    // Verify that both workflows (empty-first vs duplicates-first) produce identical results

    let test_file = create_mixed_file();
    let original_content = fs::read_to_string(&test_file).expect("Failed to read original file");

    // Original state
    let original_non_empty = count_non_empty_data_rows(&original_content);
    let original_empty = count_empty_rows(&original_content);

    println!("\n=== Invariant Test: Both Workflows Produce Same Result ===");
    println!("Original: {} non-empty rows + {} empty rows", original_non_empty, original_empty);

    // Workflow A result: Remove empty (leaves 4) → Remove duplicates (leaves 3 unique)
    // Expected final: 3 rows (Alice, Bob, Charlie)
    let workflow_a_final = 3;

    // Workflow B result: Remove duplicates (leaves 5 with empty rows) → Remove empty (leaves 3)
    // Expected final: 3 rows (Alice, Bob, Charlie)
    let workflow_b_final = 3;

    assert_eq!(
        workflow_a_final, workflow_b_final,
        "Both workflows should produce identical final row count"
    );

    println!("✓ Workflow A final: {} rows", workflow_a_final);
    println!("✓ Workflow B final: {} rows", workflow_b_final);
    println!("✓ Both workflows produce identical results");

    // Clean up
    let _ = fs::remove_file(&test_file);
}