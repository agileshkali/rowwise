import React from 'react'
import { colors } from '../styles/design-tokens'

interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large'
  message?: string
}

export function LoadingSpinner({ size = 'medium', message }: LoadingSpinnerProps) {
  const sizeMap = {
    small: '24px',
    medium: '40px',
    large: '64px',
  }

  const dimension = sizeMap[size]

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        padding: '24px',
      }}
    >
      <div
        style={{
          width: dimension,
          height: dimension,
          border: `2px solid ${colors.border}`,
          borderTopColor: colors.actionPrimary,
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }}
      />
      {message && (
        <p
          style={{
            color: colors.textSecondary,
            fontSize: '14px',
            margin: 0,
          }}
        >
          {message}
        </p>
      )}
    </div>
  )
}