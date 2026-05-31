/**
 * RowWise Design System Tokens
 * Dark mode only for V1
 */

export const colors = {
  // Backgrounds
  background: '#111315',
  backgroundSecondary: '#181B1F',
  backgroundCard: '#1D2126',

  // Borders & Dividers
  border: '#262B31',
  borderHover: '#3A3F47',

  // Text
  textPrimary: '#F4F4F5',
  textSecondary: '#A1A1AA',
  textTertiary: '#71717A',

  // Semantic
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',

  // Actions
  actionPrimary: '#3B82F6',
  actionPrimaryHover: '#4B92FF',
  actionPrimaryActive: '#2563EB',

  // Status badges
  statusSuccess: 'rgba(34, 197, 94, 0.1)',
  statusWarning: 'rgba(245, 158, 11, 0.1)',
  statusError: 'rgba(239, 68, 68, 0.1)',
}

export const spacing = {
  xs: '8px',
  sm: '12px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  xxl: '48px',
}

export const typography = {
  fontFamily: {
    base: '"Inter", system-ui, sans-serif',
  },
  fontSize: {
    xs: '12px',
    sm: '13px',
    base: '14px',
    lg: '16px',
    xl: '18px',
    '2xl': '20px',
    '3xl': '24px',
  },
  fontWeight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
}

export const layout = {
  maxWidth: '1200px',
  contentMaxWidth: '700px',
}

export const shadows = {
  sm: '0 1px 2px rgba(0, 0, 0, 0.05)',
  md: '0 4px 6px rgba(0, 0, 0, 0.1)',
  lg: '0 10px 15px rgba(0, 0, 0, 0.15)',
}

export const transitions = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  base: '200ms cubic-bezier(0.4, 0, 0.2, 1)',
  slow: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
}