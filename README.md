# RowWise

Privacy-first spreadsheet repair utility. Repair broken CSV files entirely offline.

## Project Structure

```
/src                 # React frontend
  /components        # UI components
  /screens          # Full screen views
  /types            # TypeScript types
/src-tauri           # Rust backend
  /src
    /commands       # Tauri command handlers
/test-data           # Sample CSV files for testing
```

## Setup

### Prerequisites
- Node.js 18+
- Rust (for building Tauri)
- Cargo

### Installation

```bash
npm install
```

### Development

```bash
npm run tauri:dev
```

This starts the Vite dev server and opens the Tauri dev window.

### Build

```bash
npm run tauri:build
```

## Architecture

### Frontend
- React + TypeScript
- Tailwind CSS
- shadcn/ui components

### Backend
- Tauri (desktop framework)
- Rust (core logic)
- qsv (CSV operations) - to be integrated

## MVP Phase 1

Current focus: Validate workflow and architecture

- [x] File import UI (drag & drop)
- [x] File analysis screen (mock)
- [x] Preview & cleanup screen (mock)
- [x] Export screen (mock)
- [ ] Wire Rust backend
- [ ] Integrate qsv
- [ ] Real file analysis
- [ ] Real preview extraction
- [ ] Real deduplication
- [ ] Real export

## Test Data

Sample CSV files in `/test-data`:
- `duplicates.csv` - file with duplicate rows
- `semicolon_delimited.csv` - non-standard delimiter
- `malformed_quotes.csv` - quote/escaping issues
