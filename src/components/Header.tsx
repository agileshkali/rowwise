import React from 'react'
import { colors, spacing } from '../styles/design-tokens'

interface HeaderProps {
  onLogoClick?: () => void
  showUploadButton?: boolean
  onUploadNewFile?: () => void
}

export function Header({ onLogoClick, showUploadButton, onUploadNewFile }: HeaderProps) {
  return (
    <header
      style={{
        borderBottom: `1px solid ${colors.border}`,
        padding: `${spacing.md} ${spacing.lg}`,
        backgroundColor: colors.background,
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            cursor: onLogoClick ? 'pointer' : 'default',
            transition: onLogoClick ? 'opacity 200ms' : 'none',
          }}
          onClick={onLogoClick}
          role={onLogoClick ? 'button' : undefined}
        >
          <h1
            style={{
              fontSize: '20px',
              fontWeight: 700,
              color: colors.textPrimary,
              margin: 0,
            }}
          >
            RowWise
          </h1>
          <p
            style={{
              fontSize: '12px',
              color: colors.textSecondary,
              margin: 0,
            }}
          >
            Privacy-First CSV Cleaner
          </p>
        </div>

        {showUploadButton && onUploadNewFile && (
          <button className="btn-secondary" onClick={onUploadNewFile} style={{ fontSize: '13px' }}>
            Upload Another File
          </button>
        )}
      </div>
    </header>
  )
}