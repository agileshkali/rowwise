// Backend API contract - defines what Rust returns to frontend
// This is the boundary: if these types don't change, screens keep working

export type AnalysisResult = {
  filename: string
  fileSizeBytes: number
  rowCount: number
  columnCount: number
  delimiter: string
  encoding: string
  encodingConfidence: number
  emptyRowCount: number
  duplicateEstimate: number
  malformedRowCount: number
  rowsWithMissingColumns: number
  rowsWithExtraColumns: number
  whitespaceCellCount: number
  missingValueCount: number
  blankHeaderCount: number
  duplicateHeaderCount: number
  warnings: string[]
}

export type PreviewResult = {
  headers: string[]
  rows: string[][]
  totalRows: number
  previewRowCount: number
  warnings: string[]
}

export type CleanupResult = {
  success: boolean
  tempFilePath: string
  rowsProcessed: number
}

export type FilteredRowsResult = {
  headers: string[]
  rows: string[][]
  totalMatched: number
}

export type HeaderRepairResult = {
  success: boolean
  tempFilePath: string
  blankHeadersFixed: number
  duplicateHeadersFixed: number
}

export type ExportResult = {
  success: boolean
  filename: string
  rowsExported: number
}
