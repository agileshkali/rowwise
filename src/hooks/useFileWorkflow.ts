import { useCallback, useRef, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import { useApp } from '../context/AppContext'
import { AnalysisResult, PreviewResult, CleanupResult, HeaderRepairResult } from '../types/backend'
import { DetectedIssue, IssueType } from '../types/ui-state'

// Deterministic order ensures each fix operates on the output of the previous one.
// headers first (schema), then data cleanup, then dedup on the cleanest data.
const FIX_ORDER: IssueType[] = [
  'encoding',
  'delimiter',
  'headers',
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

    const totalHeaderIssues = analysis.blankHeaderCount + analysis.duplicateHeaderCount
    if (totalHeaderIssues > 0) {
      const parts: string[] = []
      if (analysis.blankHeaderCount > 0)
        parts.push(`${analysis.blankHeaderCount} blank ${analysis.blankHeaderCount === 1 ? 'header' : 'headers'}`)
      if (analysis.duplicateHeaderCount > 0)
        parts.push(`${analysis.duplicateHeaderCount} duplicate ${analysis.duplicateHeaderCount === 1 ? 'header' : 'headers'}`)
      issues.push({
        type: 'headers',
        detected: true,
        message: 'Header Issues',
        count: totalHeaderIssues,
        detail: parts.join(' · '),
        severity: 'warning',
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

  const fixHeaders = useCallback(async () => {
    if (!fileRef.current) return
    setFixing(true, 'headers')
    try {
      const result = await invoke<HeaderRepairResult>('repair_headers', {
        filePath: fileRef.current.filePath,
      })
      if (!result.success) throw new Error('Operation failed')

      const parts: string[] = []
      if (result.blankHeadersFixed > 0)
        parts.push(`${result.blankHeadersFixed} blank ${result.blankHeadersFixed === 1 ? 'header' : 'headers'}`)
      if (result.duplicateHeadersFixed > 0)
        parts.push(`${result.duplicateHeadersFixed} duplicate ${result.duplicateHeadersFixed === 1 ? 'header' : 'headers'}`)

      addFixedIssue({
        type: 'headers',
        fixed: true,
        message: `Fixed ${parts.join(', ')}`,
        rowsAffected: 0,
        timestamp: Date.now(),
      })
      removeDetectedIssue('headers')

      fileRef.current = { ...fileRef.current, filePath: result.tempFilePath }
      setFile(prev => prev ? { ...prev, filePath: result.tempFilePath } : null)
      await loadPreview(result.tempFilePath)
    } finally {
      setFixing(false)
    }
  }, [setFile, setFixing, addFixedIssue, removeDetectedIssue, loadPreview])

  const fixByType = useCallback((type: IssueType) => {
    switch (type) {
      case 'duplicates':     return fixDuplicates()
      case 'empty-rows':     return fixEmptyRows()
      case 'encoding':       return fixEncoding()
      case 'structure':      return fixStructure()
      case 'delimiter':      return fixDelimiter()
      case 'whitespace':     return fixWhitespace()
      case 'headers':        return fixHeaders()
      case 'missing-values': return  // informational only — no fix available
    }
  }, [fixDuplicates, fixEmptyRows, fixEncoding, fixStructure, fixDelimiter, fixWhitespace, fixHeaders])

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