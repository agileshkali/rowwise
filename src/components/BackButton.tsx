interface BackButtonProps {
  onClick: () => void
  label?: string
}

// Secondary CTA — same visual weight as "Deduplicate by Column".
// Used as top-right navigation on every screen except Upload.
export function BackButton({ onClick, label = 'Back' }: BackButtonProps) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
      <button className="btn-secondary" onClick={onClick} style={{ fontSize: '13px' }}>
        ← {label}
      </button>
    </div>
  )
}