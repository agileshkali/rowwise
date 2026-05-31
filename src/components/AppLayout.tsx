import { TitleBar } from './TitleBar'
import { Footer } from './Footer'
import { colors } from '../styles/design-tokens'

interface AppLayoutProps {
  children: React.ReactNode
  mode?: 'fill' | 'scroll'
}

export function AppLayout({ children, mode = 'scroll' }: AppLayoutProps) {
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
      <TitleBar />

      <main
        style={
          mode === 'fill'
            ? { flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }
            : { flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '32px 24px' }
        }
      >
        {mode === 'fill' ? (
          children
        ) : (
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            {children}
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}