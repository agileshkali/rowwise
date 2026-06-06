import { useState, useEffect, useRef } from 'react'
import { DetectedIssue, FixedIssue, IssueType } from '../types/ui-state'
import { colors, spacing } from '../styles/design-tokens'

interface IssuePanelProps {
  detectedIssues: DetectedIssue[]
  fixedIssues: FixedIssue[]
  isFixing: boolean
  currentlyFixing?: IssueType
  onFixIssue: (type: IssueType) => void
  onFixAll: () => void
  showAdvanced?: (type: IssueType) => void
  selectedIssueType?: IssueType | null
  onSelectIssue?: (type: IssueType) => void
  onShowFilteredRows?: () => void
  isPreviewFiltered?: boolean
  isLoadingFilteredRows?: boolean
}

export function IssuePanel({
  detectedIssues,
  fixedIssues,
  isFixing,
  currentlyFixing,
  onFixIssue,
  onFixAll,
  showAdvanced,
  selectedIssueType,
  onSelectIssue,
  onShowFilteredRows,
  isPreviewFiltered,
  isLoadingFilteredRows,
}: IssuePanelProps) {
  const fixableIssues = detectedIssues.filter(i => i.fixable !== false)
  const hasMultipleFixableIssues = fixableIssues.length > 1
  const [showFixed, setShowFixed] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Tracks how many fixes have been dismissed — only fixes after this index are shown
  const acknowledgedRef = useRef(0)

  const dismissFixed = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    acknowledgedRef.current = fixedIssues.length
    setShowFixed(false)
  }

  // Each time a new fix is added: show only the new ones and (re)start the 5-second timer
  useEffect(() => {
    if (fixedIssues.length <= acknowledgedRef.current) return
    setShowFixed(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      acknowledgedRef.current = fixedIssues.length
      setShowFixed(false)
    }, 5000)
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [fixedIssues.length])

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

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md, maxHeight: '180px', overflowY: 'auto' }}>
            {detectedIssues.map(issue => {
              const isSelected = selectedIssueType === issue.type
              return (
                <div
                  key={issue.type}
                  onClick={() => onSelectIssue?.(issue.type)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: spacing.md,
                    backgroundColor: isSelected ? 'rgba(251, 191, 36, 0.06)' : colors.background,
                    borderRadius: '6px',
                    borderLeft: isSelected ? `3px solid rgba(251, 191, 36, 0.8)` : `3px solid transparent`,
                    cursor: onSelectIssue ? 'pointer' : 'default',
                    transition: 'border-left 120ms, background-color 120ms',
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
                    {issue.type === 'delimiter' && (
                      <p style={{ color: colors.textSecondary, fontSize: '12px', margin: 0 }}>
                        This file uses a non-standard delimiter and can be converted to comma-separated format.
                      </p>
                    )}
                    {issue.type === 'duplicate-headers' && (
                      <p style={{ color: colors.textSecondary, fontSize: '12px', margin: 0 }}>
                        Manual review recommended.
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: spacing.sm, flexShrink: 0, minWidth: '110px', justifyContent: 'flex-end' }}>
                    {issue.fixable !== false && (
                      <button
                        className="btn-primary"
                        onClick={e => { e.stopPropagation(); onFixIssue(issue.type) }}
                        disabled={isFixing}
                        style={{ opacity: currentlyFixing === issue.type ? 0.7 : 1 }}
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
                    )}

                    {showAdvanced && issue.type === 'duplicates' && (
                      <button
                        className="btn-secondary"
                        onClick={e => { e.stopPropagation(); showAdvanced('duplicates') }}
                        style={{ fontSize: '12px' }}
                        title="Advanced options for this issue"
                      >
                        Advanced
                      </button>
                    )}

                    {issue.type === 'missing-values' && onShowFilteredRows && (
                      <button
                        className="btn-secondary"
                        onClick={e => { e.stopPropagation(); onShowFilteredRows() }}
                        disabled={isLoadingFilteredRows}
                        style={{ fontSize: '12px', opacity: isLoadingFilteredRows ? 0.6 : 1 }}
                      >
                        {isLoadingFilteredRows
                          ? 'Scanning…'
                          : isPreviewFiltered ? 'Show All Rows' : 'Show Affected Rows'
                        }
                      </button>
                    )}

                    {issue.fixable === false && issue.type !== 'missing-values' && (
                      <span
                        style={{
                          fontSize: '11px',
                          color: colors.textSecondary,
                          border: `1px solid ${colors.border}`,
                          borderRadius: '4px',
                          padding: '4px 10px',
                          userSelect: 'none',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Info
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {hasMultipleFixableIssues && (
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

      {/* Fixed Issues — only shows fixes added since last dismiss */}
      {showFixed && fixedIssues.length > acknowledgedRef.current && (
        <div>
          <h3
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: colors.success,
              marginBottom: spacing.md,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
              <span>✓</span>
              Changes Applied
            </span>
            <button
              onClick={dismissFixed}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: colors.textSecondary,
                fontSize: '16px',
                lineHeight: 1,
                padding: '0 2px',
              }}
              title="Dismiss"
            >
              ×
            </button>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            {fixedIssues.slice(acknowledgedRef.current).map(fix => (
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
                      {fix.rowsAffected} {fix.type === 'whitespace' ? 'cells' : 'rows'} affected
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No Issues State */}
      {detectedIssues.length === 0 && (fixedIssues.length === 0 || !showFixed) && (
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