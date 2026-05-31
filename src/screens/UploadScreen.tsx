import { useState } from 'react'
import { open } from '@tauri-apps/plugin-dialog'
import { useFileWorkflow } from '../hooks/useFileWorkflow'
import { colors, spacing } from '../styles/design-tokens'
import { LoadingSpinner } from '../components/LoadingSpinner'

export function UploadScreen() {
  const { loadFile } = useFileWorkflow()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string>()
  const [isDragging, setIsDragging] = useState(false)

  const handleFilePath = async (filePath: string) => {
    if (!filePath) return
    setError(undefined)
    setIsLoading(true)
    try {
      await loadFile(filePath)
    } catch (err) {
      setError(String(err))
    } finally {
      setIsLoading(false)
    }
  }

  const handleSelectFile = async () => {
    const selected = await open({
      multiple: false,
      filters: [{ name: 'CSV Files', extensions: ['csv', 'tsv'] }],
    })
    if (typeof selected === 'string') await handleFilePath(selected)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const file = e.dataTransfer.files[0]
    if (!file) return

    // In Tauri's webview the File object carries a .path property
    const path = (file as any).path
    if (path) {
      await handleFilePath(path)
    } else {
      setError('Could not read file path. Use the Select File button instead.')
    }
  }

  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 'calc(100vh - 80px)',
        }}
      >
        <LoadingSpinner size="large" message="Analyzing file..." />
      </div>
    )
  }

  return (
    <div
      style={{
        display: 'flex',
        gap: spacing.xxl,
        alignItems: 'center',
        width: '100%',
        minHeight: 'calc(100vh - 80px)',
        boxSizing: 'border-box',
      }}
    >
      {/* Left — Privacy messaging */}
      <div
        style={{
          flexShrink: 0,
          width: '260px',
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.lg,
        }}
      >
        <div>
          <h1
            style={{
              color: colors.textPrimary,
              fontSize: '26px',
              fontWeight: 700,
              marginBottom: spacing.sm,
            }}
          >
            Privacy First
          </h1>
          <p style={{ color: colors.textSecondary, fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
            Your files never leave your device.
          </p>
        </div>

        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          {[
            'No uploads',
            'No cloud processing',
            'No account required',
            'Everything runs locally',
          ].map(item => (
            <li
              key={item}
              style={{
                color: colors.textSecondary,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: spacing.sm,
              }}
            >
              <span style={{ color: colors.success, fontWeight: 700 }}>✓</span>
              {item}
            </li>
          ))}
        </ul>

        <div style={{ paddingTop: spacing.md, borderTop: `1px solid ${colors.border}` }}>
          <p style={{ color: colors.textTertiary, fontSize: '12px', margin: 0, lineHeight: 1.6 }}>
            Supports CSV files.
            <br />
            XLSX support coming soon.
          </p>
        </div>
      </div>

      {/* Right — Drop zone */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          style={{
            padding: `${spacing.xxl} ${spacing.xxl}`,
            border: `2px dashed ${isDragging ? colors.actionPrimary : colors.border}`,
            borderRadius: '12px',
            textAlign: 'center',
            backgroundColor: isDragging ? 'rgba(59, 130, 246, 0.04)' : colors.backgroundCard,
            transition: 'border-color 150ms, background-color 150ms',
          }}
        >
          <h3
            style={{
              color: colors.textPrimary,
              fontSize: '18px',
              fontWeight: 600,
              marginBottom: spacing.md,
            }}
          >
            Upload a CSV File
          </h3>

          <p style={{ color: colors.textSecondary, fontSize: '14px', margin: `0 0 ${spacing.xl} 0` }}>
            Drag and drop your file here
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl }}>
            <div style={{ flex: 1, height: '1px', backgroundColor: colors.border }} />
            <span style={{ color: colors.textTertiary, fontSize: '13px' }}>or</span>
            <div style={{ flex: 1, height: '1px', backgroundColor: colors.border }} />
          </div>

          <button className="btn-primary" onClick={handleSelectFile} style={{ minWidth: '140px' }}>
            Select File
          </button>

          <p style={{ color: colors.textTertiary, fontSize: '12px', margin: `${spacing.md} 0 0 0` }}>
            Accepted: .csv
          </p>

          {error && (
            <div
              style={{
                marginTop: spacing.lg,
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
        </div>
      </div>
    </div>
  )
}