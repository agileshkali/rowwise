import React from 'react'
import { colors, spacing } from '../styles/design-tokens'

interface StatusMessageProps {
  type: 'success' | 'warning' | 'error' | 'info'
  title: string
  message?: string
  action?: React.ReactNode
  onDismiss?: () => void
}

export function StatusMessage({
  type,
  title,
  message,
  action,
  onDismiss,
}: StatusMessageProps) {
  const bgColor =
    type === 'success'
      ? 'rgba(34, 197, 94, 0.1)'
      : type === 'warning'
        ? 'rgba(245, 158, 11, 0.1)'
        : type === 'error'
          ? 'rgba(239, 68, 68, 0.1)'
          : 'rgba(59, 130, 246, 0.1)'

  const borderColor =
    type === 'success'
      ? 'rgba(34, 197, 94, 0.3)'
      : type === 'warning'
        ? 'rgba(245, 158, 11, 0.3)'
        : type === 'error'
          ? 'rgba(239, 68, 68, 0.3)'
          : 'rgba(59, 130, 246, 0.3)'

  const textColor =
    type === 'success'
      ? colors.success
      : type === 'warning'
        ? colors.warning
        : type === 'error'
          ? colors.error
          : colors.actionPrimary

  const iconSymbol =
    type === 'success'
      ? '✓'
      : type === 'warning'
        ? '⚠'
        : type === 'error'
          ? '✕'
          : 'ℹ'

  return (
    <div
      style={{
        backgroundColor: bgColor,
        borderColor,
        borderRadius: '6px',
        border: '1px solid',
        padding: spacing.md,
        marginBottom: spacing.md,
        display: 'flex',
        gap: spacing.md,
        alignItems: 'flex-start',
      }}
    >
      <div
        style={{
          color: textColor,
          fontSize: '18px',
          fontWeight: 'bold',
          flexShrink: 0,
          marginTop: '2px',
        }}
      >
        {iconSymbol}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <h3
          style={{
            color: textColor,
            fontSize: '14px',
            fontWeight: 600,
            marginBottom: message ? spacing.xs : 0,
          }}
        >
          {title}
        </h3>
        {message && (
          <p
            style={{
              color: colors.textSecondary,
              fontSize: '13px',
              margin: 0,
            }}
          >
            {message}
          </p>
        )}
      </div>

      {(action || onDismiss) && (
        <div style={{ flexShrink: 0, display: 'flex', gap: spacing.xs }}>
          {action && <div>{action}</div>}
          {onDismiss && (
            <button
              onClick={onDismiss}
              style={{
                background: 'none',
                border: 'none',
                color: colors.textSecondary,
                cursor: 'pointer',
                fontSize: '16px',
                padding: '2px 6px',
                minHeight: 'auto',
              }}
            >
              ×
            </button>
          )}
        </div>
      )}
    </div>
  )
}