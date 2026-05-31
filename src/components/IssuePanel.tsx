import React from 'react'
import { DetectedIssue, FixedIssue, IssueType } from '../types/ui-state'
import { colors, spacing } from '../styles/design-tokens'
import { LoadingSpinner } from './LoadingSpinner'

interface IssuePanelProps {
  detectedIssues: DetectedIssue[]
  fixedIssues: FixedIssue[]
  isFixing: boolean
  currentlyFixing?: IssueType
  onFixIssue: (type: IssueType) => void
  onFixAll: () => void
  showAdvanced?: (type: IssueType) => void
}

export function IssuePanel({
  detectedIssues,
  fixedIssues,
  isFixing,
  currentlyFixing,
  onFixIssue,
  onFixAll,
  showAdvanced,
}: IssuePanelProps) {
  const hasMultipleIssues = detectedIssues.length > 1

  return (
    <div
      style={{
        backgroundColor: colors.backgroundCard,
        border: `1px solid ${colors.border}`,
        borderRadius: '8px',
        padding: spacing.lg,
        marginBottom: spacing.lg,
      }}
    >
      {/* Detected Issues */}
      {detectedIssues.length > 0 && (
        <div style={{ marginBottom: spacing.lg }}>
          <h3
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: colors.warning,
              marginBottom: spacing.md,
              display: 'flex',
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            <span>⚠</span>
            Issues Found
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            {detectedIssues.map(issue => (
              <div
                key={issue.type}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: spacing.md,
                  backgroundColor: colors.background,
                  borderRadius: '6px',
                }}
              >
                <div>
                  <p
                    style={{
                      color: colors.textPrimary,
                      fontWeight: 500,
                      margin: 0,
                      marginBottom: '4px',
                    }}
                  >
                    {issue.message}
                    {issue.count !== undefined && ` (${issue.count})`}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: spacing.sm, flexShrink: 0 }}>
                  <button
                    className="btn-primary"
                    onClick={() => onFixIssue(issue.type)}
                    disabled={isFixing}
                    style={{
                      opacity: currentlyFixing === issue.type ? 0.7 : 1,
                    }}
                  >
                    {currentlyFixing === issue.type ? (
                      <>
                        <span
                          style={{
                            display: 'inline-block',
                            animation: 'spin 1s linear infinite',
                            width: '14px',
                            height: '14px',
                            border: '2px solid rgba(255,255,255,0.3)',
                            borderTopColor: 'white',
                            borderRadius: '50%',
                          }}
                        />
                        Fixing...
                      </>
                    ) : (
                      'Fix'
                    )}
                  </button>

                  {showAdvanced && issue.type === 'duplicates' && (
                    <button
                      className="btn-secondary"
                      onClick={() => showAdvanced('duplicates')}
                      style={{ fontSize: '12px' }}
                      title="Advanced options for this issue"
                    >
                      Advanced
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {hasMultipleIssues && (
            <button
              className="btn-primary"
              onClick={onFixAll}
              disabled={isFixing}
              style={{
                width: '100%',
                marginTop: spacing.md,
              }}
            >
              {isFixing ? 'Fixing All...' : 'Fix All'}
            </button>
          )}
        </div>
      )}

      {/* Fixed Issues */}
      {fixedIssues.length > 0 && (
        <div>
          <h3
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: colors.success,
              marginBottom: spacing.md,
              display: 'flex',
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            <span>✓</span>
            Changes Applied
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            {fixedIssues.map(fix => (
              <div
                key={fix.type}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing.sm,
                  padding: spacing.md,
                  backgroundColor: 'rgba(34, 197, 94, 0.05)',
                  borderLeft: `3px solid ${colors.success}`,
                  borderRadius: '4px',
                }}
              >
                <span style={{ color: colors.success, fontWeight: 'bold' }}>✓</span>
                <div>
                  <p
                    style={{
                      color: colors.textPrimary,
                      fontSize: '14px',
                      fontWeight: 500,
                      margin: 0,
                    }}
                  >
                    {fix.message}
                  </p>
                  {fix.rowsAffected > 0 && (
                    <p
                      style={{
                        color: colors.textSecondary,
                        fontSize: '13px',
                        margin: '2px 0 0 0',
                      }}
                    >
                      {fix.rowsAffected} rows affected
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No Issues State */}
      {detectedIssues.length === 0 && fixedIssues.length === 0 && (
        <div
          style={{
            textAlign: 'center',
            padding: spacing.lg,
          }}
        >
          <p
            style={{
              color: colors.textSecondary,
              fontSize: '14px',
            }}
          >
            ✓ No issues detected
          </p>
        </div>
      )}
    </div>
  )
}