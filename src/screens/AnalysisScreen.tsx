import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { useFileWorkflow } from '../hooks/useFileWorkflow'
import { colors, spacing, layout } from '../styles/design-tokens'
import { DetectedIssue } from '../types/ui-state'
import { BackButton } from '../components/BackButton'

export function AnalysisScreen() {
  const { file, detectedIssues, goToScreen, goBack } = useApp()
  const { loadPreview } = useFileWorkflow()
  const [isNavigating, setIsNavigating] = useState(false)

  if (!file) return null

  const handleReviewFile = async () => {
    setIsNavigating(true)
    await loadPreview(file.filePath)
    goToScreen('review-fix')
    setIsNavigating(false)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const hasDuplicateIssue = detectedIssues.some(i => i.type === 'duplicates')
  const otherIssues = detectedIssues.filter(i => i.type !== 'duplicates')

  return (
    // Outer wrapper centers the card vertically with slight upward bias
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        paddingTop: '6vh',
        paddingBottom: '6vh',
      }}
    >
      <div style={{ width: '100%', maxWidth: layout.contentMaxWidth }}>
        <BackButton onClick={goBack} label="Upload Another File" />

        {/* File metadata */}
        <div
          style={{
            backgroundColor: colors.backgroundCard,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            padding: spacing.xl,
            marginBottom: spacing.lg,
          }}
        >
          <h2
            style={{
              color: colors.textPrimary,
              fontSize: '18px',
              fontWeight: 600,
              marginBottom: spacing.lg,
              wordBreak: 'break-all',
            }}
          >
            {file.filename}
          </h2>

          <div style={{ height: '1px', backgroundColor: colors.border, marginBottom: spacing.lg }} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.lg }}>
            {[
              { label: 'Rows', value: file.rowCount.toLocaleString() },
              { label: 'Columns', value: String(file.columnCount) },
              {
                label: 'Encoding',
                value:
                  file.encoding +
                  (file.encodingConfidence < 1.0
                    ? ` (${Math.round(file.encodingConfidence * 100)}%)`
                    : ''),
              },
              {
                label: 'Delimiter',
                value:
                  file.delimiter === ',' ? 'Comma'
                  : file.delimiter === ';' ? 'Semicolon'
                  : file.delimiter === '\t' ? 'Tab'
                  : `'${file.delimiter}'`,
              },
            ].map(({ label, value }) => (
              <div key={label}>
                <p
                  style={{
                    color: colors.textSecondary,
                    fontSize: '11px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    margin: '0 0 4px 0',
                  }}
                >
                  {label}
                </p>
                <p style={{ color: colors.textPrimary, fontSize: '16px', fontWeight: 600, margin: 0 }}>
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div style={{ height: '1px', backgroundColor: colors.border, margin: `${spacing.lg} 0 ${spacing.md} 0` }} />
          <p style={{ color: colors.textTertiary, fontSize: '12px', margin: 0 }}>{formatFileSize(file.fileSize)}</p>
        </div>

        {/* Issues */}
        <div
          style={{
            backgroundColor: colors.backgroundCard,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            padding: spacing.xl,
            marginBottom: spacing.lg,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>

            {/* Exact duplicate row result — always shown */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing.sm,
                fontSize: '14px',
              }}
            >
              {hasDuplicateIssue ? (
                <>
                  <span style={{ color: colors.warning }}>⚠</span>
                  <span style={{ color: colors.textPrimary, fontWeight: 500 }}>
                    Exact Duplicate Rows
                  </span>
                  <span style={{ color: colors.textTertiary, fontSize: '12px' }}>
                    ({detectedIssues.find(i => i.type === 'duplicates')?.count?.toLocaleString()})
                  </span>
                </>
              ) : (
                <>
                  <span style={{ color: colors.success }}>✓</span>
                  <span style={{ color: colors.textSecondary }}>Exact Duplicate Rows: None Found</span>
                </>
              )}
            </div>

            {/* Other detected issues */}
            {otherIssues.map((issue: DetectedIssue) => (
              <div key={issue.type} style={{ display: 'flex', alignItems: 'center', gap: spacing.sm, fontSize: '14px' }}>
                <span style={{ color: colors.warning }}>⚠</span>
                <span style={{ color: colors.textPrimary, fontWeight: 500 }}>{issue.message}</span>
                {issue.count !== undefined && issue.count > 0 && (
                  <span style={{ color: colors.textTertiary, fontSize: '12px' }}>
                    ({issue.count.toLocaleString()})
                  </span>
                )}
              </div>
            ))}

          </div>
        </div>

        {/* CTA */}
        <button
          className="btn-primary"
          onClick={handleReviewFile}
          disabled={isNavigating}
          style={{ width: '100%', minHeight: '44px' }}
        >
          {isNavigating ? 'Loading preview...' : 'Review File'}
        </button>

      </div>
    </div>
  )
}