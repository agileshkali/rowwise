import React from 'react'
import { colors, spacing } from '../styles/design-tokens'

export function Footer() {
  return (
    <footer
      style={{
        borderTop: `1px solid ${colors.border}`,
        padding: `${spacing.md} ${spacing.lg}`,
        backgroundColor: colors.background,
        marginTop: 'auto',
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          textAlign: 'center',
        }}
      >
        <p
          style={{
            fontSize: '12px',
            color: colors.textSecondary,
            margin: 0,
          }}
        >
          Files are processed locally • Nothing is uploaded
        </p>
      </div>
    </footer>
  )
}