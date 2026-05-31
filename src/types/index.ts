export type AppState = 'dropzone' | 'analysis' | 'preview' | 'export'

export interface FileInfo {
  filePath: string
  name: string
}

export interface AnalysisResult {
  rowCount: number
  columnCount: number
  delimiter: string
  encoding: string
  duplicateCount: number
  hasHeaders: boolean
  issues: string[]
}

export interface PreviewData {
  rows: string[][]
  headers: string[]
  totalRows: number
}
