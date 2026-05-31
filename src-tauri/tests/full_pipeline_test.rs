use std::fs;
use std::path::Path;

#[test]
fn test_full_encoding_pipeline_simulation() {
    println!("\n=== Full Pipeline Test (Upload → Analyze → Preview → Export) ===\n");

    let input_file = "C:/Users/agiag/Desktop/diagnostic-latin1.csv";
    let expected_row_count = 4; // Header + 4 data rows

    // STEP 1: Upload (FileDecoder would read and detect encoding)
    println!("STEP 1: Upload & Encoding Detection");
    let bytes = fs::read(input_file).expect("Failed to read input file");

    // Simulate FileDecoder::decode() - checks for UTF-8, detects Latin-1
    let utf8_result = std::str::from_utf8(&bytes);
    let (detected_encoding, content_utf8) = if utf8_result.is_ok() {
        ("UTF-8".to_string(), utf8_result.unwrap().to_string())
    } else {
        // Try Latin-1 (ISO-8859-1) detection
        let has_high_bytes = bytes.iter().any(|&b| b > 127);
        if has_high_bytes {
            let decoded = bytes.iter()
                .map(|&b| char::from_u32(b as u32).unwrap_or('\u{FFFD}'))
                .collect::<String>();
            ("Latin-1 (ISO-8859-1)".to_string(), decoded)
        } else {
            ("Unknown".to_string(), String::from_utf8_lossy(&bytes).to_string())
        }
    };

    println!("  ✓ Encoding detected: {}", detected_encoding);
    println!("  ✓ Content decoded to UTF-8");

    // Verify no mojibake - should have proper accented characters
    assert!(
        content_utf8.contains("Zöe") &&
        content_utf8.contains("José") &&
        content_utf8.contains("São") &&
        content_utf8.contains("Müller"),
        "Should have all accented characters"
    );
    println!("  ✓ Accented characters verified: Zöe, José, São, Müller");

    // STEP 2: Analysis (count rows)
    println!("\nSTEP 2: Analysis");
    let row_count = content_utf8.lines().count().saturating_sub(1); // Exclude header
    println!("  ✓ Row count: {} (expected: {})", row_count, expected_row_count);
    assert_eq!(row_count, expected_row_count, "Row count should match");

    // STEP 3: Export with UTF-8 BOM (simulating ExportService)
    println!("\nSTEP 3: Export with UTF-8 BOM");
    let export_path = "C:/Users/agiag/Desktop/test-full-pipeline-export.csv";
    let bom = b"\xEF\xBB\xBF";
    let mut output = Vec::new();
    output.extend_from_slice(bom);
    output.extend_from_slice(content_utf8.as_bytes());

    fs::write(&export_path, &output).expect("Failed to write export");
    println!("  ✓ Exported to: {}", export_path);
    println!("  ✓ UTF-8 BOM added");

    // STEP 4: Verification
    println!("\nSTEP 4: Verify Exported File");
    let exported_bytes = fs::read(&export_path).expect("Failed to read exported");

    // Check BOM
    assert!(exported_bytes.starts_with(bom), "Should have UTF-8 BOM");
    println!("  ✓ BOM present (EF BB BF)");

    // Check content
    let exported_content = String::from_utf8(exported_bytes[3..].to_vec())
        .expect("Should be valid UTF-8");

    // Verify all accented characters are present (NOT corrupted to ASCII)
    let accented_chars = vec![
        ("Zöe", "ö in Zöe"),
        ("José", "é in José"),
        ("São", "ã in São"),
        ("Müller", "ü in Müller"),
        ("Chloé", "é in Chloé"),
        ("Olá", "á in Olá"),
        ("München", "ü in München"),
    ];

    println!("  ✓ Checking exported content...");
    for (text, desc) in accented_chars {
        assert!(
            exported_content.contains(text),
            "Should contain '{}' ({}), not corrupted version",
            text, desc
        );
        println!("    ✓ Found: {} ({})", text, desc);
    }

    // Verify NO ASCII-only corruption (e.g., Jos instead of José)
    assert!(!exported_content.contains("Jos,"), "Should NOT have 'Jos' without accent");
    assert!(!exported_content.contains("Zoe,"), "Should NOT have 'Zoe' without accent");
    assert!(!exported_content.contains("So Paulo"), "Should NOT have 'So' without accent");
    println!("  ✓ No ASCII-only corruptions detected");

    // Verify file type detection
    let file_type = std::process::Command::new("file")
        .arg(&export_path)
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).to_string())
        .unwrap_or_default();

    println!("\n  File type check: {}", file_type.trim());
    assert!(
        file_type.contains("UTF-8") || file_type.contains("Unicode"),
        "File should be detected as UTF-8"
    );

    println!("\n=== Full Pipeline Test PASSED ✓ ===\n");
}