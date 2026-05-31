use std::fs;
use std::path::Path;

fn main() {
    println!("Testing encoding repair pipeline...\n");
    
    let test_file = "C:/Users/agiag/Desktop/diagnostic-latin1.csv";
    
    // Check if test file exists and show encoding
    if Path::new(test_file).exists() {
        println!("✓ Test file exists: {}", test_file);
        
        // Read file as bytes to show actual encoding
        let bytes = fs::read(test_file).expect("Failed to read file");
        println!("  File size: {} bytes", bytes.len());
        println!("  First 100 bytes (hex): {}", 
            bytes[0..100.min(bytes.len())].iter()
                .map(|b| format!("{:02X}", b))
                .collect::<Vec<_>>()
                .join(" ")
        );
        
        // Show content as Latin-1 (ISO-8859-1)
        let latin1_string = bytes.iter()
            .map(|&b| b as char)
            .collect::<String>();
        
        println!("\n  Content as Latin-1:");
        for (i, line) in latin1_string.lines().enumerate().take(5) {
            println!("    Line {}: {}", i + 1, line);
        }
    } else {
        println!("✗ Test file not found: {}", test_file);
    }
    
    println!("\nTest complete.");
}
