import { colors } from '../styles/design-tokens'

interface BackButtonProps {
  onClick: () => void
  label?: string
}

export function BackButton({ onClick, label = 'Back' }: BackButtonProps) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        background: 'none',
        border: 'none',
        color: colors.textSecondary,
        fontSize: '13px',
        fontWeight: 500,
        cursor: 'pointer',
        padding: '4px 0',
        marginBottom: '20px',
        minHeight: 'auto',
        transition: 'color 150ms',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = colors.textPrimary }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = colors.textSecondary }}
    >
      ← {label}
    </button>
  )
}