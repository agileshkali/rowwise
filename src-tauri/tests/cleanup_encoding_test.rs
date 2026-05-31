use std::fs;
use std::path::Path;
use std::io::Cursor;
use csv::{ReaderBuilder, WriterBuilder};

#[test]
fn test_whitespace_cleanup_preserves_utf8() {
    let test_file = "C:/Users/agiag/Desktop/diagnostic-latin1.csv";

    println!("\n=== Whitespace Cleanup with UTF-8 Test ===\n");

    // Step 1: Read and decode Latin-1 to UTF-8 (simulating FileDecoder)
    let bytes = fs::read(test_file).expect("Failed to read file");
    let content_utf8 = bytes.iter()
        .map(|&b| char::from_u32(b as u32).unwrap_or('\u{FFFD}'))
        .collect::<String>();

    println!("Step 1: Decoded content (first 3 lines):");
    for (i, line) in content_utf8.lines().enumerate().take(3) {
        println!("  {}", line);
    }

    // Step 2: Simulate whitespace cleaning (like WhitespaceService does)
    println!("\nStep 2: Apply whitespace cleaning");
    let bytes_for_reader = content_utf8.into_bytes();
    let cursor = Cursor::new(bytes_for_reader);

    let mut reader = ReaderBuilder::new()
        .has_headers(true)
        .from_reader(cursor);

    // Read headers
    let headers = reader.headers().expect("Failed to read headers").clone();
    let trimmed_headers: Vec<String> = headers
        .iter()
        .map(|h| h.trim().to_string())
        .collect();

    println!("  Headers: {:?}", trimmed_headers);

    // Process records with whitespace trimming
    let mut cleaned_rows = vec![];
    for result in reader.records() {
        if let Ok(record) = result {
            let trimmed_record: Vec<String> = record
                .iter()
                .map(|field| field.trim().to_string())
                .collect();
            cleaned_rows.push(trimmed_record);
        }
    }

    println!("  Cleaned {} rows", cleaned_rows.len());

    // Step 3: Verify accented characters are still there
    println!("\nStep 3: Verify cleaned data preserves accented characters");

    let mut found_chars = vec![];
    for row in &cleaned_rows {
        let row_str = row.join(",");
        if row_str.contains("Zöe") { found_chars.push("Zöe"); }
        if row_str.contains("José") { found_chars.push("José"); }
        if row_str.contains("São") { found_chars.push("São"); }
        if row_str.contains("Müller") { found_chars.push("Müller"); }
        if row_str.contains("Chloé") { found_chars.push("Chloé"); }
    }

    println!("  Found accented characters: {:?}", found_chars);
    assert_eq!(found_chars.len(), 5, "Should find all 5 accented character instances");

    // Step 4: Export with BOM (like ExportService does)
    println!("\nStep 4: Export with UTF-8 BOM");

    let temp_path = "C:/Users/agiag/Desktop/test-after-cleanup.csv";
    let output = fs::File::create(&temp_path).expect("Failed to create temp file");
    let mut writer = WriterBuilder::new()
        .has_headers(true)
        .from_writer(output);

    writer.write_record(&trimmed_headers).expect("Failed to write headers");
    for row in &cleaned_rows {
        writer.write_record(row).expect("Failed to write record");
    }
    writer.flush().expect("Failed to flush");

    // Now add BOM by reading and rewriting
    let content = fs::read_to_string(&temp_path).expect("Failed to read temp file");
    let bom = b"\xEF\xBB\xBF";
    let mut output_with_bom = Vec::new();
    output_with_bom.extend_from_slice(bom);
    output_with_bom.extend_from_slice(content.as_bytes());
    fs::write(&temp_path, output_with_bom).expect("Failed to write final file");

    println!("  Exported to: {}", temp_path);

    // Step 5: Verify the exported file
    println!("\nStep 5: Verify exported file");
    let exported_bytes = fs::read(&temp_path).expect("Failed to read exported file");
    assert!(exported_bytes.starts_with(bom), "Should have UTF-8 BOM");

    let exported_content = String::from_utf8(exported_bytes[3..].to_vec())
        .expect("Should be valid UTF-8");

    assert!(exported_content.contains("Zöe"), "Should contain 'Zöe'");
    assert!(exported_content.contains("José"), "Should contain 'José'");
    assert!(exported_content.contains("São"), "Should contain 'São'");
    assert!(exported_content.contains("Müller"), "Should contain 'Müller'");
    assert!(exported_content.contains("Chloé"), "Should contain 'Chloé'");

    println!("  ✓ All accented characters preserved after whitespace cleanup and export");
    println!("\n=== Cleanup Test PASSED ===\n");
}