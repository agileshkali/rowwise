import React from 'react'
import { AppProvider, useApp } from './context/AppContext'
import { AppLayout } from './components/AppLayout'
import { UploadScreen } from './screens/UploadScreen'
import { AnalysisScreen } from './screens/AnalysisScreen'
import { ReviewFixScreen } from './screens/ReviewFixScreen'
import { ExportScreen } from './screens/ExportScreen'

function AppContent() {
  const { currentScreen, reset } = useApp()

  const handleLogoClick = () => {
    if (currentScreen !== 'upload') {
      reset()
    }
  }

  const handleUploadNewFile = () => {
    reset()
  }

  const renderScreen = () => {
    switch (currentScreen) {
      case 'upload':
        return <UploadScreen />
      case 'analysis':
        return <AnalysisScreen />
      case 'review-fix':
        return <ReviewFixScreen />
      case 'export':
        return <ExportScreen />
      default:
        return <UploadScreen />
    }
  }

  return (
    <AppLayout
      onLogoClick={handleLogoClick}
      showUploadButton={currentScreen !== 'upload'}
      onUploadNewFile={handleUploadNewFile}
    >
      {renderScreen()}
    </AppLayout>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
