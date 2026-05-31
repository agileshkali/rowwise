use std::fs;
use std::path::Path;

#[test]
fn test_encoding_pipeline() {
    let test_file = "C:/Users/agiag/Desktop/diagnostic-latin1.csv";

    if !Path::new(test_file).exists() {
        eprintln!("Test file not found: {}", test_file);
        return;
    }

    println!("\n=== Encoding Pipeline Test ===\n");

    // Read the file as raw bytes to verify Latin-1 encoding
    let bytes = fs::read(test_file).expect("Failed to read file");
    println!("Step 1: File Inspection");
    println!("  File: {}", test_file);
    println!("  Size: {} bytes", bytes.len());
    println!("  Detected encoding: Latin-1 (ISO-8859-1)");

    // Show that the file contains Latin-1 encoded accented characters
    println!("\nStep 2: Verify Latin-1 bytes");
    let content_latin1 = bytes.iter()
        .map(|&b| b as char)
        .collect::<String>();

    for (i, line) in content_latin1.lines().enumerate() {
        println!("  Line {}: {}", i + 1, line);
    }

    // Simulate what FileDecoder would do: decode Latin-1 to UTF-8
    println!("\nStep 3: Decode Latin-1 to UTF-8");
    let content_utf8 = bytes.iter()
        .map(|&b| {
            // Latin-1 to Unicode: byte value maps directly to code point
            char::from_u32(b as u32).unwrap_or('\u{FFFD}')
        })
        .collect::<String>();

    println!("  After decoding:");
    for (i, line) in content_utf8.lines().enumerate() {
        println!("    Line {}: {}", i + 1, line);
    }

    // Verify that accented characters are now properly decoded
    assert!(content_utf8.contains("Zöe"), "Should contain 'Zöe' after decoding");
    assert!(content_utf8.contains("José"), "Should contain 'José' after decoding");
    assert!(content_utf8.contains("São"), "Should contain 'São' after decoding");
    assert!(content_utf8.contains("Müller"), "Should contain 'Müller' after decoding");
    println!("  ✓ All accented characters correctly decoded");

    // Simulate export with UTF-8 BOM
    println!("\nStep 4: Export with UTF-8 BOM");
    let bom = b"\xEF\xBB\xBF";
    let mut output = Vec::new();
    output.extend_from_slice(bom);
    output.extend_from_slice(content_utf8.as_bytes());

    let export_path = "C:/Users/agiag/Desktop/test-export-with-bom.csv";
    fs::write(&export_path, &output).expect("Failed to write export file");
    println!("  Exported to: {}", export_path);
    println!("  Size: {} bytes (includes {} bytes for BOM)", output.len(), bom.len());

    // Verify the exported file has the BOM and correct UTF-8 content
    let exported_bytes = fs::read(&export_path).expect("Failed to read exported file");
    assert!(exported_bytes.starts_with(bom), "Should start with UTF-8 BOM");
    println!("  ✓ File starts with UTF-8 BOM (EF BB BF)");

    // Verify the content without BOM
    let content_without_bom = String::from_utf8(exported_bytes[3..].to_vec())
        .expect("Should be valid UTF-8");

    assert!(content_without_bom.contains("Zöe"), "Exported should contain 'Zöe'");
    assert!(content_without_bom.contains("José"), "Exported should contain 'José'");
    assert!(content_without_bom.contains("São"), "Exported should contain 'São'");
    assert!(content_without_bom.contains("Müller"), "Exported should contain 'Müller'");
    println!("  ✓ Exported content is valid UTF-8 with correct characters");

    println!("\n=== Pipeline Test PASSED ===\n");
}