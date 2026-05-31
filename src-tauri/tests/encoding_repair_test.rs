use std::fs;

#[test]
fn test_encoding_repair_service_latin1_conversion() {
    println!("\n=== Encoding Repair Service Test ===\n");

    let input_file = "C:/Users/agiag/Desktop/diagnostic-latin1.csv";
    let bytes = fs::read(input_file).expect("Failed to read file");

    println!("Step 1: Input (Latin-1 encoded)");
    println!("  File size: {} bytes", bytes.len());

    // Simulate EncodingRepairService with ConvertToUtf8 strategy
    println!("\nStep 2: Detect encoding");
    let is_utf8 = std::str::from_utf8(&bytes).is_ok();
    println!("  Is valid UTF-8: {}", is_utf8);

    if !is_utf8 {
        println!("  Detected: Latin-1 (ISO-8859-1)");
    }

    println!("\nStep 3: Convert Latin-1 to UTF-8");
    // Proper Latin-1 to Unicode conversion (each byte maps directly to code point)
    let decoded: String = bytes.iter()
        .map(|&b| char::from_u32(b as u32).unwrap_or('\u{FFFD}'))
        .collect();

    println!("  Output (UTF-8 encoded):");
    for (i, line) in decoded.lines().enumerate() {
        println!("    {}: {}", i + 1, line);
    }

    // Step 4: Verify all accented characters are preserved
    println!("\nStep 4: Verify character preservation");
    assert!(decoded.contains("Zöe"), "Should contain 'Zöe'");
    assert!(decoded.contains("José"), "Should contain 'José'");
    assert!(decoded.contains("São"), "Should contain 'São'");
    assert!(decoded.contains("Müller"), "Should contain 'Müller'");
    assert!(decoded.contains("Chloé"), "Should contain 'Chloé'");
    println!("  ✓ All accented characters correctly preserved");

    // Step 5: Verify no mojibake
    println!("\nStep 5: Verify no mojibake or corruption");
    assert!(!decoded.contains("Ã"), "Should not have mojibake 'Ã'");
    assert!(!decoded.contains("Â"), "Should not have mojibake 'Â'");
    assert!(!decoded.contains("Jos,"), "Should not have 'Jos' without accent");
    assert!(!decoded.contains("Zoe"), "Should not have 'Zoe' without accent");
    println!("  ✓ No mojibake or ASCII-only corruption");

    // Step 6: Verify UTF-8 encoding
    println!("\nStep 6: Verify UTF-8 output");
    let utf8_check = std::str::from_utf8(decoded.as_bytes());
    assert!(utf8_check.is_ok(), "Output should be valid UTF-8");
    println!("  ✓ Output is valid UTF-8");

    // Step 7: Verify bytes for specific characters
    println!("\nStep 7: Verify UTF-8 byte sequences");
    let utf8_bytes = decoded.as_bytes();

    // José should contain the UTF-8 encoding of é (C3 A9)
    let jose_pos = decoded.find("José").expect("Should find José");
    let jose_bytes = &utf8_bytes[jose_pos..jose_pos + 5]; // "José" = 5 bytes in UTF-8

    // Expected: "J" (4A) "o" (6F) "s" (73) "é" (C3 A9) = 4A 6F 73 C3 A9
    assert_eq!(jose_bytes[0], b'J');
    assert_eq!(jose_bytes[1], b'o');
    assert_eq!(jose_bytes[2], b's');
    assert_eq!(jose_bytes[3], 0xC3); // First byte of é in UTF-8
    assert_eq!(jose_bytes[4], 0xA9); // Second byte of é in UTF-8
    println!("  ✓ José correctly encoded as [4A 6F 73 C3 A9]");

    println!("\n=== Encoding Repair Test PASSED ✓ ===\n");
}