/// Detects the CSV delimiter by analyzing the first lines of content.
/// Supports: comma, semicolon, tab, pipe
pub fn detect_delimiter(content: &str) -> char {
  let first_lines: Vec<&str> = content.lines().take(50).collect();

  if first_lines.is_empty() {
    return ',';
  }

  // Count occurrences of each potential delimiter in first line
  let first_line = first_lines[0];

  let comma_count = first_line.matches(',').count();
  let semicolon_count = first_line.matches(';').count();
  let tab_count = first_line.matches('\t').count();
  let pipe_count = first_line.matches('|').count();

  // Find the delimiter with the most consistent occurrence across lines
  let delimiters = [(',', comma_count), (';', semicolon_count), ('\t', tab_count), ('|', pipe_count)];

  let (delimiter, _) = delimiters
    .iter()
    .max_by_key(|(_, count)| count)
    .unwrap_or(&(',', 0));

  // Verify consistency: if the top delimiter appears in most lines with similar count
  let top_count = delimiters
    .iter()
    .map(|(_, count)| count)
    .max()
    .copied()
    .unwrap_or(0);

  if top_count == 0 {
    return ','; // Default to comma if no delimiters found
  }

  // Check if the detected delimiter appears in most lines
  let mut consistent_count = 0;
  for line in first_lines.iter() {
    let count = line.matches(*delimiter).count();
    // Allow for some variance (empty lines, headers, etc.)
    if count > 0 {
      consistent_count += 1;
    }
  }

  // If detected delimiter appears in >80% of lines, use it
  let consistency_threshold = (first_lines.len() as f32 * 0.8) as usize;
  if consistent_count > consistency_threshold {
    *delimiter
  } else {
    ','
  }
}

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn test_detect_comma() {
    let content = "id,name,email\n1,John,john@test.com\n2,Jane,jane@test.com";
    assert_eq!(detect_delimiter(content), ',');
  }

  #[test]
  fn test_detect_semicolon() {
    let content = "id;name;email\n1;John;john@test.com\n2;Jane;jane@test.com";
    assert_eq!(detect_delimiter(content), ';');
  }

  #[test]
  fn test_detect_tab() {
    let content = "id\tname\temail\n1\tJohn\tjohn@test.com\n2\tJane\tjane@test.com";
    assert_eq!(detect_delimiter(content), '\t');
  }

  #[test]
  fn test_detect_pipe() {
    let content = "id|name|email\n1|John|john@test.com\n2|Jane|jane@test.com";
    assert_eq!(detect_delimiter(content), '|');
  }
}
