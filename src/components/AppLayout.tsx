import React from 'react'
import { Footer } from './Footer'
import { colors } from '../styles/design-tokens'

interface AppLayoutProps {
  children: React.ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        backgroundColor: colors.background,
        overflow: 'hidden',
      }}
    >
      <main
        style={{
          flex: 1,
          padding: '32px 24px',
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  )
}