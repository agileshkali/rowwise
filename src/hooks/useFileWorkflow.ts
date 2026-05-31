import { useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import { useApp } from '../context/AppContext'
import { AnalysisResult, PreviewResult, CleanupResult } from '../types/backend'
import { DetectedIssue, IssueType } from '../types/ui-state'

export function useFileWorkflow() {
  const {
    file,
    setFile,
    setPreview,
    setDetectedIssues,
    addFixedIssue,
    removeDetectedIssue,
    setFixing,
    goToScreen,
    detectedIssues,
  } = useApp()

  // ─── Load file: analyze + detect issues ──────────────────────────────────

  const loadFile = useCallback(async (filePath: string) => {
    const filename = filePath.split(/[\\/]/).pop() ?? filePath

    const analysis = await invoke<AnalysisResult>('analyze_file', { filePath })

    setFile({
      filePath,
      filename,
      fileSize: analysis.fileSizeBytes,
      rowCount: analysis.rowCount,
      columnCount: analysis.columnCount,
      delimiter: analysis.delimiter,
      encoding: analysis.encoding,
      encodingConfidence: analysis.encodingConfidence,
    })

    // Detect issues from analysis result
    const issues: DetectedIssue[] = []

    if (analysis.duplicateEstimate > 0) {
      issues.push({
        type: 'duplicates',
        detected: true,
        message: 'Duplicate Rows',
        count: analysis.duplicateEstimate,
        severity: 'warning',
      })
    }

    if (analysis.rowsWithMissingColumns > 0 || analysis.rowsWithExtraColumns > 0) {
      const count = analysis.rowsWithMissingColumns + analysis.rowsWithExtraColumns
      issues.push({
        type: 'structure',
        detected: true,
        message: 'Inconsistent Structure',
        count,
        severity: 'warning',
      })
    }

    if (analysis.encoding !== 'UTF-8' || analysis.encodingConfidence < 1.0) {
      issues.push({
        type: 'encoding',
        detected: true,
        message: `${analysis.encoding} Encoding Detected`,
        severity: 'warning',
      })
    }

    if (analysis.emptyRowCount > 0) {
      issues.push({
        type: 'empty-rows',
        detected: true,
        message: 'Empty Rows',
        count: analysis.emptyRowCount,
        severity: 'warning',
      })
    }

    setDetectedIssues(issues)
    goToScreen('analysis')
  }, [setFile, setDetectedIssues, goToScreen])

  // ─── Load preview ─────────────────────────────────────────────────────────

  const loadPreview = useCallback(async (filePath: string) => {
    setPreview({ isLoading: true, headers: [], rows: [], totalRows: 0, previewRowCount: 0 })
    try {
      const result = await invoke<PreviewResult>('get_preview', {
        filePath,
        limit: 500,
      })
      setPreview({
        isLoading: false,
        headers: result.headers,
        rows: result.rows,
        totalRows: result.totalRows,
        previewRowCount: result.previewRowCount,
      })
    } catch (err) {
      setPreview({
        isLoading: false,
        headers: [],
        rows: [],
        totalRows: 0,
        previewRowCount: 0,
        error: String(err),
      })
    }
  }, [setPreview])

  // ─── Fix helpers ──────────────────────────────────────────────────────────

  const runFix = useCallback(async (
    type: IssueType,
    command: string,
    args: Record<string, unknown>,
    successMessage: (r: CleanupResult) => string,
    rowsAffected: (r: CleanupResult) => number,
  ) => {
    if (!file) return
    setFixing(true, type)
    try {
      const result = await invoke<CleanupResult>(command, {
        filePath: file.filePath,
        ...args,
      })
      if (!result.success) throw new Error('Operation failed')

      // Mark issue as fixed
      addFixedIssue({
        type,
        fixed: true,
        message: successMessage(result),
        rowsAffected: rowsAffected(result),
        timestamp: Date.now(),
      })
      removeDetectedIssue(type)

      // Advance file path to the cleaned temp file so subsequent fixes
      // and export all chain from the latest cleaned version
      setFile({ ...file, filePath: result.tempFilePath })

      // Refresh preview from the cleaned temp file
      await loadPreview(result.tempFilePath)
    } finally {
      setFixing(false)
    }
  }, [file, setFile, setFixing, addFixedIssue, removeDetectedIssue, loadPreview])

  // ─── Individual fix operations ────────────────────────────────────────────

  const fixDuplicates = useCallback(() =>
    runFix(
      'duplicates',
      'remove_duplicates',
      {},
      r => `Removed ${r.rowsProcessed} Duplicate Rows`,
      r => r.rowsProcessed,
    ), [runFix])

  const fixEmptyRows = useCallback(() =>
    runFix(
      'empty-rows',
      'remove_empty_rows',
      {},
      r => `Removed ${r.rowsProcessed} Empty Rows`,
      r => r.rowsProcessed,
    ), [runFix])

  const fixEncoding = useCallback(() =>
    runFix(
      'encoding',
      'repair_encoding',
      { strategy: 'convert' },
      _ => 'Converted File to UTF-8',
      _ => 0,
    ), [runFix])

  const fixStructure = useCallback(() =>
    runFix(
      'structure',
      'repair_structure',
      { strategy: 'normalize' },
      r => `Repaired ${r.rowsProcessed} Rows`,
      r => r.rowsProcessed,
    ), [runFix])

  const fixByType = useCallback((type: IssueType) => {
    switch (type) {
      case 'duplicates': return fixDuplicates()
      case 'empty-rows': return fixEmptyRows()
      case 'encoding':   return fixEncoding()
      case 'structure':  return fixStructure()
    }
  }, [fixDuplicates, fixEmptyRows, fixEncoding, fixStructure])

  // ─── Fix All ──────────────────────────────────────────────────────────────

  const fixAll = useCallback(async () => {
    for (const issue of detectedIssues) {
      await fixByType(issue.type)
    }
  }, [detectedIssues, fixByType])

  // ─── Export ───────────────────────────────────────────────────────────────

  // Navigate to the export/summary screen — no file writing yet.
  const goToExport = useCallback(() => {
    goToScreen('export')
  }, [goToScreen])

  // Open save dialog and write the file — called from the Export screen only.
  const downloadFile = useCallback(async () => {
    if (!file) return

    const defaultFilename = file.filename.replace(/\.csv$/i, '-cleaned.csv')
    const destPath = await save({
      defaultPath: defaultFilename,
      filters: [{ name: 'CSV Files', extensions: ['csv'] }],
    })
    if (!destPath) return // user cancelled

    await invoke('export_file', { sourcePath: file.filePath, destPath })
  }, [file])

  return {
    loadFile,
    loadPreview,
    fixByType,
    fixAll,
    goToExport,
    downloadFile,
  }
}