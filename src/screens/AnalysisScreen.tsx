import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { useFileWorkflow } from '../hooks/useFileWorkflow'
import { colors, spacing, layout } from '../styles/design-tokens'
import { DetectedIssue } from '../types/ui-state'

export function AnalysisScreen() {
  const { file, detectedIssues, goToScreen } = useApp()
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

  return (
    <div style={{ maxWidth: layout.contentMaxWidth, margin: '0 auto', paddingBottom: spacing.lg }}>

      {/* File metadata card */}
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

        <div
          style={{
            height: '1px',
            backgroundColor: colors.border,
            marginBottom: spacing.lg,
          }}
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: spacing.lg,
          }}
        >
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
                file.delimiter === ','
                  ? 'Comma'
                  : file.delimiter === ';'
                    ? 'Semicolon'
                    : file.delimiter === '\t'
                      ? 'Tab'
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
              <p
                style={{
                  color: colors.textPrimary,
                  fontSize: '16px',
                  fontWeight: 600,
                  margin: 0,
                }}
              >
                {value}
              </p>
            </div>
          ))}
        </div>

        <div
          style={{
            height: '1px',
            backgroundColor: colors.border,
            margin: `${spacing.lg} 0 ${spacing.md} 0`,
          }}
        />

        <p style={{ color: colors.textTertiary, fontSize: '12px', margin: 0 }}>
          {formatFileSize(file.fileSize)}
        </p>
      </div>

      {/* Issues section */}
      <div
        style={{
          backgroundColor: colors.backgroundCard,
          border: `1px solid ${colors.border}`,
          borderRadius: '8px',
          padding: spacing.xl,
          marginBottom: spacing.lg,
        }}
      >
        {detectedIssues.length === 0 ? (
          <p
            style={{
              color: colors.success,
              fontWeight: 600,
              fontSize: '14px',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            <span>✓</span> No Issues Found
          </p>
        ) : (
          <>
            <p
              style={{
                color: colors.warning,
                fontWeight: 600,
                fontSize: '14px',
                margin: `0 0 ${spacing.md} 0`,
                display: 'flex',
                alignItems: 'center',
                gap: spacing.sm,
              }}
            >
              <span>⚠</span> Issues Found
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              {detectedIssues.map((issue: DetectedIssue) => (
                <div
                  key={issue.type}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: spacing.sm,
                    fontSize: '14px',
                    color: colors.textSecondary,
                  }}
                >
                  <span style={{ color: colors.warning }}>⚠</span>
                  {issue.message}
                  {issue.count !== undefined && issue.count > 0 && (
                    <span style={{ color: colors.textTertiary, fontSize: '12px' }}>
                      ({issue.count.toLocaleString()})
                    </span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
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
  )
}