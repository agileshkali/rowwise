import { useCallback, useRef, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import { useApp } from '../context/AppContext'
import { AnalysisResult, PreviewResult, CleanupResult } from '../types/backend'
import { DetectedIssue, IssueType } from '../types/ui-state'

// Deterministic order ensures each fix operates on the output of the previous one.
// e.g. whitespace before duplicates so " John" and "John" dedupe correctly.
const FIX_ORDER: IssueType[] = [
  'encoding',
  'delimiter',
  'structure',
  'empty-rows',
  'whitespace',
  'duplicates',
]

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

  // Ref always holds the latest file so runFix reads a live path even when
  // called from a stale closure (e.g. inside the fixAll async loop).
  const fileRef = useRef(file)
  useEffect(() => { fileRef.current = file }, [file])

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

    if (analysis.whitespaceCellCount > 0) {
      issues.push({
        type: 'whitespace',
        detected: true,
        message: 'Whitespace Issues',
        count: analysis.whitespaceCellCount,
        severity: 'warning',
      })
    }

    if (analysis.missingValueCount > 0) {
      issues.push({
        type: 'missing-values',
        detected: true,
        message: 'Missing Values',
        count: analysis.missingValueCount,
        severity: 'warning',
        fixable: false,
      })
    }

    if (analysis.blankHeaderCount > 0) {
      issues.push({
        type: 'blank-headers',
        detected: true,
        message: 'Blank Headers',
        count: analysis.blankHeaderCount,
        severity: 'warning',
        fixable: false,
      })
    }

    if (analysis.duplicateHeaderCount > 0) {
      issues.push({
        type: 'duplicate-headers',
        detected: true,
        message: 'Duplicate Headers Found',
        count: analysis.duplicateHeaderCount,
        severity: 'warning',
        fixable: false,
      })
    }

    if (analysis.delimiter && analysis.delimiter !== ',') {
      const delimiterName =
        analysis.delimiter === ';' ? 'Semicolon (;)' :
        analysis.delimiter === '\t' ? 'Tab' :
        analysis.delimiter === '|' ? 'Pipe (|)' :
        `'${analysis.delimiter}'`
      issues.push({
        type: 'delimiter',
        detected: true,
        message: `Non-Standard Delimiter: ${delimiterName}`,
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
    if (!fileRef.current) return
    setFixing(true, type)
    try {
      const result = await invoke<CleanupResult>(command, {
        filePath: fileRef.current.filePath,
        ...args,
      })
      if (!result.success) throw new Error('Operation failed')

      addFixedIssue({
        type,
        fixed: true,
        message: successMessage(result),
        rowsAffected: rowsAffected(result),
        timestamp: Date.now(),
      })
      removeDetectedIssue(type)

      // Update ref immediately so the next fix in the chain sees the new path
      // before React has had a chance to re-render and fire the useEffect.
      fileRef.current = { ...fileRef.current, filePath: result.tempFilePath }

      // Functional updater avoids spreading a stale file snapshot from a closure.
      setFile(prev => prev ? { ...prev, filePath: result.tempFilePath } : null)

      await loadPreview(result.tempFilePath)
    } finally {
      setFixing(false)
    }
  // file intentionally omitted — fileRef.current is the live source of truth.
  }, [setFile, setFixing, addFixedIssue, removeDetectedIssue, loadPreview])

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

  const fixDelimiter = useCallback(() =>
    runFix(
      'delimiter',
      'normalize_delimiter',
      {},
      r => `Converted to Comma-Separated (${r.rowsProcessed} rows)`,
      r => r.rowsProcessed,
    ), [runFix])

  const fixWhitespace = useCallback(() =>
    runFix(
      'whitespace',
      'clean_whitespace',
      {},
      r => `Trimmed Whitespace from ${r.rowsProcessed} Cells`,
      r => r.rowsProcessed,
    ), [runFix])

  const fixByType = useCallback((type: IssueType) => {
    switch (type) {
      case 'duplicates':        return fixDuplicates()
      case 'empty-rows':        return fixEmptyRows()
      case 'encoding':          return fixEncoding()
      case 'structure':         return fixStructure()
      case 'delimiter':         return fixDelimiter()
      case 'whitespace':        return fixWhitespace()
      case 'blank-headers':
      case 'duplicate-headers':
      case 'missing-values':    return  // informational only — no fix available
    }
  }, [fixDuplicates, fixEmptyRows, fixEncoding, fixStructure, fixDelimiter, fixWhitespace])

  // ─── Fix All ──────────────────────────────────────────────────────────────

  const fixAll = useCallback(async () => {
    const fixableIssues = detectedIssues.filter(i => i.fixable !== false)
    for (const type of FIX_ORDER) {
      if (fixableIssues.find(i => i.type === type)) {
        await fixByType(type)
      }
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