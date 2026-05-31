import { AppProvider, useApp } from './context/AppContext'
import { AppLayout } from './components/AppLayout'
import { UploadScreen } from './screens/UploadScreen'
import { AnalysisScreen } from './screens/AnalysisScreen'
import { ReviewFixScreen } from './screens/ReviewFixScreen'
import { ExportScreen } from './screens/ExportScreen'

function AppContent() {
  const { currentScreen } = useApp()

  const renderScreen = () => {
    switch (currentScreen) {
      case 'upload':    return <UploadScreen />
      case 'analysis':  return <AnalysisScreen />
      case 'review-fix': return <ReviewFixScreen />
      case 'export':    return <ExportScreen />
      default:          return <UploadScreen />
    }
  }

  // upload + review-fix fill the viewport; analysis + export are short scroll pages
  const mode = (currentScreen === 'upload' || currentScreen === 'review-fix') ? 'fill' : 'scroll'

  return (
    <AppLayout mode={mode}>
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
