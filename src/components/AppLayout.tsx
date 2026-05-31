import React from 'react'
import { Header } from './Header'
import { Footer } from './Footer'
import { colors } from '../styles/design-tokens'

interface AppLayoutProps {
  children: React.ReactNode
  onLogoClick?: () => void
  showUploadButton?: boolean
  onUploadNewFile?: () => void
}

export function AppLayout({
  children,
  onLogoClick,
  showUploadButton,
  onUploadNewFile,
}: AppLayoutProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        backgroundColor: colors.background,
      }}
    >
      <Header onLogoClick={onLogoClick} showUploadButton={showUploadButton} onUploadNewFile={onUploadNewFile} />

      <main
        style={{
          flex: 1,
          padding: '32px 24px',
          overflow: 'auto',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
          }}
        >
          {children}
        </div>
      </main>

      <Footer />
    </div>
  )
}