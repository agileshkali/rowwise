import { useState } from 'react'
import { getCurrentWindow } from '@tauri-apps/api/window'

const win = getCurrentWindow()

const TITLE_BAR_BG = '#111315'
const TITLE_BAR_BORDER = '#1A1D21'
const TITLE_BAR_TEXT = '#F5F5F5'
const CONTROL_HOVER = 'rgba(255,255,255,0.08)'
const CLOSE_HOVER = '#C42B1C'

export function TitleBar() {
  const [hovered, setHovered] = useState<'min' | 'max' | 'close' | null>(null)

  return (
    <div
      data-tauri-drag-region
      style={{
        height: '40px',
        minHeight: '40px',
        backgroundColor: TITLE_BAR_BG,
        borderBottom: `1px solid ${TITLE_BAR_BORDER}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingLeft: '16px',
        flexShrink: 0,
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      {/* Left: app name */}
      <span
        data-tauri-drag-region
        style={{
          color: TITLE_BAR_TEXT,
          fontSize: '13px',
          fontWeight: 600,
          letterSpacing: '0.01em',
          pointerEvents: 'none',
        }}
      >
        RowWise
      </span>

      {/* Right: window controls */}
      <div style={{ display: 'flex', height: '40px' }}>
        {/* Minimize */}
        <button
          onClick={() => win.minimize()}
          onMouseEnter={() => setHovered('min')}
          onMouseLeave={() => setHovered(null)}
          style={{
            width: '46px',
            height: '40px',
            background: hovered === 'min' ? CONTROL_HOVER : 'transparent',
            border: 'none',
            color: TITLE_BAR_TEXT,
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 'auto',
            borderRadius: 0,
            transition: 'background 100ms',
          }}
          title="Minimize"
        >
          —
        </button>

        {/* Maximize / Restore */}
        <button
          onClick={() => win.toggleMaximize()}
          onMouseEnter={() => setHovered('max')}
          onMouseLeave={() => setHovered(null)}
          style={{
            width: '46px',
            height: '40px',
            background: hovered === 'max' ? CONTROL_HOVER : 'transparent',
            border: 'none',
            color: TITLE_BAR_TEXT,
            fontSize: '12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 'auto',
            borderRadius: 0,
            transition: 'background 100ms',
          }}
          title="Maximize"
        >
          □
        </button>

        {/* Close */}
        <button
          onClick={() => win.close()}
          onMouseEnter={() => setHovered('close')}
          onMouseLeave={() => setHovered(null)}
          style={{
            width: '46px',
            height: '40px',
            background: hovered === 'close' ? CLOSE_HOVER : 'transparent',
            border: 'none',
            color: TITLE_BAR_TEXT,
            fontSize: '13px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 'auto',
            borderRadius: 0,
            transition: 'background 100ms',
          }}
          title="Close"
        >
          ✕
        </button>
      </div>
    </div>
  )
}