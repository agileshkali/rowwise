import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { useFileWorkflow } from '../hooks/useFileWorkflow'
import { colors, spacing, layout } from '../styles/design-tokens'
import { BackButton } from '../components/BackButton'

export function ExportScreen() {
  const { reset, fixedIssues, file, goBack } = useApp()
  const { downloadFile } = useFileWorkflow()
  const [isDownloading, setIsDownloading] = useState(false)
  const [error, setError] = useState<string>()

  const handleDownload = async () => {
    setIsDownloading(true)
    setError(undefined)
    try {
      await downloadFile()
    } catch (err) {
      setError(String(err))
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '6vh', paddingBottom: '6vh' }}>
    <div
      style={{
        width: '100%',
        maxWidth: layout.contentMaxWidth,
        textAlign: 'center',
      }}
    >
      <div style={{ textAlign: 'left' }}>
        <BackButton onClick={goBack} label="Back to Review" />
      </div>
      {/* Success icon */}
      <div
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          backgroundColor: 'rgba(34, 197, 94, 0.12)',
          border: `2px solid ${colors.success}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: `0 auto ${spacing.lg} auto`,
          fontSize: '28px',
          color: colors.success,
        }}
      >
        ✓
      </div>

      <h1
        style={{
          color: colors.textPrimary,
          fontSize: '24px',
          fontWeight: 700,
          marginBottom: spacing.sm,
        }}
      >
        File Ready
      </h1>

      <p
        style={{
          color: colors.textSecondary,
          fontSize: '15px',
          lineHeight: 1.6,
          marginBottom: spacing.xl,
        }}
      >
        Your file has been cleaned and is ready to export.
      </p>

      {/* Changes summary */}
      <div
        style={{
          backgroundColor: colors.backgroundCard,
          border: `1px solid ${colors.border}`,
          borderRadius: '8px',
          padding: spacing.lg,
          marginBottom: spacing.xl,
          textAlign: 'left',
        }}
      >
        <p
          style={{
            color: colors.success,
            fontWeight: 600,
            fontSize: '13px',
            margin: `0 0 ${spacing.md} 0`,
            display: 'flex',
            alignItems: 'center',
            gap: spacing.sm,
          }}
        >
          <span>✓</span> Changes Applied
        </p>

        {fixedIssues.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            {fixedIssues.map(fix => (
              <div
                key={`${fix.type}-${fix.timestamp}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing.sm,
                  fontSize: '13px',
                  color: colors.textSecondary,
                  padding: `${spacing.xs} 0`,
                }}
              >
                <span style={{ color: colors.success }}>✓</span>
                {fix.message}
                {fix.rowsAffected > 0 && (
                  <span style={{ color: colors.textTertiary }}>
                    — {fix.rowsAffected.toLocaleString()} rows
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: colors.textSecondary, fontSize: '13px', margin: 0 }}>
            No changes — file exported as-is
          </p>
        )}
      </div>

      {/* File name hint */}
      {file && (
        <p
          style={{
            color: colors.textTertiary,
            fontSize: '12px',
            marginBottom: spacing.xl,
          }}
        >
          Suggested filename: {file.filename.replace(/\.csv$/i, '-cleaned.csv')}
        </p>
      )}

      {error && (
        <div
          style={{
            marginBottom: spacing.lg,
            padding: spacing.md,
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '6px',
            color: colors.error,
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      )}

      {/* CTAs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
        <button
          className="btn-primary"
          onClick={handleDownload}
          disabled={isDownloading}
          style={{ width: '100%', minHeight: '44px' }}
        >
          {isDownloading ? 'Saving...' : 'Download File'}
        </button>

        <button
          className="btn-secondary"
          onClick={reset}
          style={{ width: '100%', minHeight: '44px' }}
        >
          Upload Another File
        </button>
      </div>
    </div>
    </div>
  )
}