import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { useApp as useAppInner } from '../context/AppContext'
import { useFileWorkflow } from '../hooks/useFileWorkflow'
import { colors, spacing } from '../styles/design-tokens'
import { IssuePanel } from '../components/IssuePanel'
import { DataTable } from '../components/DataTable'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { IssueType } from '../types/ui-state'

export function ReviewFixScreen() {
  const {
    detectedIssues,
    fixedIssues,
    isFixing,
    currentlyFixing,
    preview,
    goBack,
  } = useApp()
  const { fixByType, fixAll, goToExport } = useFileWorkflow()
  const [showAdvancedDedupe, setShowAdvancedDedupe] = useState(false)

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
      />

      {/* Preview header — auto height */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h3 style={{ color: colors.textPrimary, fontSize: '14px', fontWeight: 600, margin: 0 }}>
          Preview
        </h3>
        {preview.totalRows > 0 && (
          <span style={{ fontSize: '12px', color: colors.textSecondary }}>
            {preview.totalRows.toLocaleString()} rows · {preview.headers.length} columns
          </span>
        )}
      </div>

      {/* Table — flex: 1 fills all remaining space */}
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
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
            headers={preview.headers}
            rows={preview.rows}
            totalRows={preview.totalRows}
            fillHeight
          />
        )}
      </div>

      {/* Footer row — Export CTA + Dedupe-by-column hint */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: spacing.sm,
          borderTop: `1px solid ${colors.border}`,
        }}
      >
        {detectedIssues.some(i => i.type === 'duplicates') && (
          <button
            className="btn-secondary"
            onClick={() => setShowAdvancedDedupe(true)}
            style={{ fontSize: '12px', color: colors.textSecondary }}
          >
            Deduplicate by Column
          </button>
        )}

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