import { useState, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { useApp } from '../context/AppContext'
import { useApp as useAppInner } from '../context/AppContext'
import { useFileWorkflow } from '../hooks/useFileWorkflow'
import { colors, spacing } from '../styles/design-tokens'
import { IssuePanel } from '../components/IssuePanel'
import { DataTable } from '../components/DataTable'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { IssueType } from '../types/ui-state'
import { FilteredRowsResult } from '../types/backend'

export function ReviewFixScreen() {
  const {
    detectedIssues,
    fixedIssues,
    isFixing,
    currentlyFixing,
    preview,
    file,
    goBack,
  } = useApp()
  const { fixByType, fixAll, goToExport } = useFileWorkflow()
  const [showAdvancedDedupe, setShowAdvancedDedupe] = useState(false)
  const HIGHLIGHTABLE: IssueType[] = ['whitespace', 'empty-rows', 'missing-values']

  const [selectedIssueType, setSelectedIssueType] = useState<IssueType | null>(null)

  // Auto-select the first highlightable issue when issues are first detected
  useEffect(() => {
    if (selectedIssueType !== null) return
    const first = detectedIssues.find(i => HIGHLIGHTABLE.includes(i.type))
    if (first) setSelectedIssueType(first.type)
  }, [detectedIssues])

  // Clear selection when the selected issue is fixed and removed
  useEffect(() => {
    if (selectedIssueType && !detectedIssues.find(i => i.type === selectedIssueType)) {
      const next = detectedIssues.find(i => HIGHLIGHTABLE.includes(i.type))
      setSelectedIssueType(next?.type ?? null)
    }
  }, [detectedIssues, selectedIssueType])

  const [previewFilter, setPreviewFilter] = useState<'all' | 'missing-values'>('all')
  const [filteredRows, setFilteredRows] = useState<FilteredRowsResult | null>(null)
  const [isLoadingFilteredRows, setIsLoadingFilteredRows] = useState(false)

  // Reset filter when missing-values issue is resolved
  useEffect(() => {
    if (previewFilter === 'missing-values' && !detectedIssues.some(i => i.type === 'missing-values')) {
      setPreviewFilter('all')
    }
  }, [detectedIssues, previewFilter])

  // When a fix is applied the file path changes — reset to normal preview so the
  // user isn't left in a filtered view pointing at stale results from the old file.
  useEffect(() => {
    setFilteredRows(null)
    setPreviewFilter('all')
  }, [file?.filePath])

  // Fetch matching rows from backend when filter activates. If results are already
  // cached for the current file, return immediately without re-scanning.
  useEffect(() => {
    if (previewFilter !== 'missing-values' || !file) return
    if (filteredRows !== null) return  // cache hit — no scan needed
    setIsLoadingFilteredRows(true)
    invoke<FilteredRowsResult>('get_filtered_rows', {
      filePath: file.filePath,
      filterType: 'missing-values',
      limit: 200,
    })
      .then(result => setFilteredRows(result))
      .catch(() => setFilteredRows(null))
      .finally(() => setIsLoadingFilteredRows(false))
    // filteredRows intentionally omitted from deps — it's a cache guard, not a
    // reactive dependency. This effect should only re-run when the filter state
    // or the file version changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewFilter, file?.filePath])

  // Use backend-filtered rows when active; fall back to normal preview
  const displayRows = previewFilter === 'missing-values' && filteredRows
    ? filteredRows.rows
    : preview.rows

  const handleFixIssue = async (type: IssueType) => { await fixByType(type) }
  const handleFixAll = async () => { await fixAll() }
  const handleShowAdvanced = (type: IssueType) => {
    if (type === 'duplicates') setShowAdvancedDedupe(true)
  }

  return (
    // Fill the entire available height as a flex column
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: '24px',
        maxWidth: '1200px',
        margin: '0 auto',
        width: '100%',
        boxSizing: 'border-box',
        gap: spacing.md,
      }}
    >
      {/* Top row: back button right-aligned */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
        <button className="btn-secondary" onClick={goBack} style={{ fontSize: '13px' }}>
          ← Back to Analysis
        </button>
      </div>

      {/* Issue summary — auto height */}
      <IssuePanel
        detectedIssues={detectedIssues}
        fixedIssues={fixedIssues}
        isFixing={isFixing}
        currentlyFixing={currentlyFixing}
        onFixIssue={handleFixIssue}
        onFixAll={handleFixAll}
        showAdvanced={handleShowAdvanced}
        selectedIssueType={selectedIssueType}
        onSelectIssue={setSelectedIssueType}
        onShowFilteredRows={() => setPreviewFilter(prev => prev === 'missing-values' ? 'all' : 'missing-values')}
        isPreviewFiltered={previewFilter === 'missing-values'}
        isLoadingFilteredRows={isLoadingFilteredRows}
      />

      {/* Preview header — auto height */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <h3 style={{ color: colors.textPrimary, fontSize: '14px', fontWeight: 600, margin: 0 }}>
            Preview
          </h3>
          {previewFilter === 'missing-values' && filteredRows && (
            <span style={{ fontSize: '12px', color: colors.warning }}>
              {filteredRows.totalMatched === filteredRows.rows.length
                ? `— Showing all ${filteredRows.rows.length.toLocaleString()} rows with missing values`
                : `— Showing ${filteredRows.rows.length.toLocaleString()} of ${filteredRows.totalMatched.toLocaleString()} rows with missing values`
              }
            </span>
          )}
          {previewFilter === 'missing-values' && isLoadingFilteredRows && (
            <span style={{ fontSize: '12px', color: colors.textSecondary }}>
              — Scanning file…
            </span>
          )}
        </div>
        {preview.totalRows > 0 && previewFilter === 'all' && (
          <span style={{ fontSize: '12px', color: colors.textSecondary }}>
            {preview.totalRows.toLocaleString()} rows · {preview.headers.length} columns
          </span>
        )}
      </div>

      {/* Table — flex: 1 fills remaining space, min-height ensures usable size regardless of issue count */}
      <div style={{ flex: 1, minHeight: '280px', overflow: 'hidden' }}>
        {preview.isLoading ? (
          <LoadingSpinner message="Loading preview..." />
        ) : preview.error ? (
          <div
            style={{
              padding: spacing.lg,
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '6px',
              color: colors.error,
              fontSize: '13px',
            }}
          >
            Failed to load preview: {preview.error}
          </div>
        ) : (
          <DataTable
            headers={filteredRows?.headers ?? preview.headers}
            rows={displayRows}
            totalRows={
              previewFilter === 'missing-values' && filteredRows
                ? filteredRows.totalMatched
                : preview.totalRows
            }
            fillHeight
            highlightIssue={previewFilter === 'missing-values' ? 'missing-values' : selectedIssueType}
          />
        )}
      </div>

      {/* Footer row — Export CTA */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingTop: spacing.sm,
          borderTop: `1px solid ${colors.border}`,
        }}
      >
        <button
          className="btn-primary"
          onClick={goToExport}
          disabled={preview.isLoading}
          style={{ minWidth: '160px', minHeight: '40px' }}
        >
          Export
        </button>
      </div>

      {showAdvancedDedupe && (
        <DedupeByColumnModal
          headers={preview.headers}
          onClose={() => setShowAdvancedDedupe(false)}
        />
      )}
    </div>
  )
}

// ─── Dedupe by column modal ───────────────────────────────────────────────────

function DedupeByColumnModal({
  headers,
  onClose,
}: {
  headers: string[]
  onClose: () => void
}) {
  const { file, addFixedIssue, removeDetectedIssue, setPreview } = useAppInner()
  const [selected, setSelected] = useState<string[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string>()

  const toggle = (col: string) =>
    setSelected(prev => prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col])

  const handleApply = async () => {
    if (!file || selected.length === 0) return
    setIsRunning(true)
    setError(undefined)
    try {
      const { invoke } = await import('@tauri-apps/api/core')
      const result = await invoke<{ success: boolean; tempFilePath: string; rowsProcessed: number }>(
        'deduplicate_by_columns',
        { filePath: file.filePath, columns: selected },
      )
      if (!result.success) throw new Error('Operation failed')

      addFixedIssue({
        type: 'duplicates',
        fixed: true,
        message: `Removed duplicates by: ${selected.join(', ')}`,
        rowsAffected: result.rowsProcessed,
        timestamp: Date.now(),
      })
      removeDetectedIssue('duplicates')

      const preview = await invoke<{ headers: string[]; rows: string[][]; totalRows: number; previewRowCount: number }>(
        'get_preview',
        { filePath: result.tempFilePath, limit: 500 },
      )
      setPreview({
        isLoading: false,
        headers: preview.headers,
        rows: preview.rows,
        totalRows: preview.totalRows,
        previewRowCount: preview.previewRowCount,
      })
      onClose()
    } catch (err) {
      setError(String(err))
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        style={{
          backgroundColor: colors.backgroundCard,
          border: `1px solid ${colors.border}`,
          borderRadius: '8px',
          padding: spacing.xl,
          width: '420px',
          maxWidth: '90vw',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.lg,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ color: colors.textPrimary, fontSize: '16px', fontWeight: 600, margin: 0 }}>
            Deduplicate by Column
          </h3>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: colors.textSecondary, fontSize: '20px', cursor: 'pointer', padding: '0 4px', minHeight: 'auto' }}
          >
            ×
          </button>
        </div>

        <p style={{ color: colors.textSecondary, fontSize: '13px', margin: 0 }}>
          Select which columns identify duplicates. Rows with identical values in these columns will be removed.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, overflowY: 'auto', maxHeight: '300px' }}>
          {headers.map(col => (
            <label
              key={col}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing.sm,
                padding: spacing.sm,
                backgroundColor: selected.includes(col) ? 'rgba(59, 130, 246, 0.08)' : colors.background,
                border: `1px solid ${selected.includes(col) ? colors.actionPrimary : colors.border}`,
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                color: colors.textPrimary,
                userSelect: 'none',
                transition: 'all 150ms',
              }}
            >
              <input
                type="checkbox"
                checked={selected.includes(col)}
                onChange={() => toggle(col)}
                style={{ accentColor: colors.actionPrimary }}
              />
              {col}
            </label>
          ))}
        </div>

        {error && <p style={{ color: colors.error, fontSize: '13px', margin: 0 }}>{error}</p>}

        <div style={{ display: 'flex', gap: spacing.md }}>
          <button className="btn-secondary" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
          <button className="btn-primary" onClick={handleApply} disabled={selected.length === 0 || isRunning} style={{ flex: 1 }}>
            {isRunning ? 'Applying...' : 'Apply'}
          </button>
        </div>
      </div>
    </div>
  )
}