/**
 * UI State Types for the Refactored UI
 */

export type IssueType = 'duplicates' | 'empty-rows' | 'encoding' | 'structure' | 'delimiter' | 'whitespace' | 'headers' | 'missing-values'

export interface DetectedIssue {
  type: IssueType
  detected: boolean
  message: string
  count?: number
  detail?: string    // sub-line shown below the message (e.g. "2 blank · 1 duplicate")
  severity: 'warning' | 'error'
  fixable?: boolean  // false = informational card only, no Fix button shown
}

export interface FixedIssue {
  type: IssueType
  fixed: boolean
  message: string
  rowsAffected: number
  timestamp: number
}

export interface IssueState {
  detected: DetectedIssue[]
  fixed: FixedIssue[]
  isLoading: boolean
  currentlyFixing?: IssueType
  error?: string
}

export interface PreviewState {
  isLoading: boolean
  headers: string[]
  rows: string[][]
  totalRows: number
  previewRowCount: number
  error?: string
}

export interface FileState {
  filePath: string
  filename: string
  fileSize: number
  rowCount: number
  columnCount: number
  delimiter: string
  encoding: string
  encodingConfidence: number
}

export interface AppState {
  currentScreen: 'upload' | 'analysis' | 'review-fix' | 'export'
  file?: FileState
  preview: PreviewState
  issues: IssueState
  isExporting: boolean
  exportError?: string
}

export interface CleanupOperation {
  id: IssueType
  label: string
  action: string
  description: string
  advanced?: boolean
}