# RowWise

Clean messy CSV files locally — no uploads, no accounts, no cloud. Your data never leaves your machine.

![Review and fix screen](screenshots/03-review-fix.png)

## Download

Download the latest Windows installer from [GitHub Releases](https://github.com/agileshkali/rowwise/releases/latest). No account required.

Windows installer available now. macOS support is planned.

---

## Why RowWise?

Most CSV cleaning tools require uploading your data to a website.

RowWise runs entirely on your machine, so customer records, financial exports, CRM data, and operational reports never leave your computer.

---

## Who It's For

- Data analysts cleaning exports from CRMs, ERPs, or databases
- Operations teams handling CSV feeds from external vendors
- Developers validating data before pipeline ingestion
- Data engineers preparing files for import or transformation
- Anyone who regularly receives messy CSV files

---

## Features

- Remove duplicate rows
- Remove empty rows
- Trim leading and trailing whitespace
- Repair text encoding issues (Latin-1, UTF-8)
- Convert semicolon, tab, and pipe-delimited files to standard CSV
- Repair blank and duplicate column headers automatically
- Identify rows with missing values
- Repair inconsistent row structures
- Export Excel-compatible UTF-8 CSV files
- Tested with files containing 1,000,000+ rows

---

## How It Works

**1. Import** — Drag and drop a CSV file or select it from disk.

![Upload screen](screenshots/01-upload.png)

**2. Review** — RowWise scans the file and lists every issue it finds. Fix issues individually or click Fix All.

![Analysis screen](screenshots/02-analysis.png)

**3. Export** — Download the cleaned file. No account required. Nothing is uploaded.

![Export screen](screenshots/04-export.png)

---

## Supported Formats

| Format | Import | Export |
|--------|--------|--------|
| CSV (comma-separated) | Yes | Yes |
| TSV (tab-separated) | Yes | Yes (converted to CSV) |
| Semicolon-delimited | Yes | Yes (converted to CSV) |
| Pipe-delimited | Yes | Yes (converted to CSV) |
| XLSX / Excel | No | No |

All exports use UTF-8 with BOM for Excel compatibility.

---

## Known Limitations

- CSV and delimited text files only — native XLSX import is not yet supported
- Duplicate detection is exact-match only — fuzzy matching is not available
- Preview is capped at 500 rows for performance on large files
- Windows builds are currently provided — macOS support is planned

---

## Build From Source

**Prerequisites:** Node.js 18+, Rust, Cargo

```bash
# Install dependencies
npm install

# Development mode
npm run tauri:dev

# Run tests
cd src-tauri && cargo test

# Production build
npm run tauri:build
```

The installer will be created at `src-tauri/target/release/bundle/nsis/`.

---

## License

Copyright © 2026 RowWise. All rights reserved.

Source code is publicly visible for evaluation and learning purposes. No license is granted for redistribution or commercial use at this time.