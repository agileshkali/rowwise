import { useState } from 'react'
import { DropZone } from './components/DropZone'
import { FileAnalysis } from './screens/FileAnalysis'
import { PreviewCleanup } from './screens/PreviewCleanup'
import { Export } from './screens/Export'
import { AppState } from './types'
import { AnalysisResult } from './types/backend'

export default function App() {
  const [appState, setAppState] = useState<AppState>('dropzone')
  const [fileData, setFileData] = useState<any>(null)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [tempFilePath, setTempFilePath] = useState<string | null>(null)

  const handleFileSelect = (filePath: string) => {
    const fileName = filePath.split(/[\\/]/).pop() || filePath
    setFileData({ filePath, name: fileName })
    setTempFilePath(null)
    setAppState('analysis')
  }

  const handleBack = () => {
    setAppState('dropzone')
    setFileData(null)
    setTempFilePath(null)
  }

  const handleDedupeComplete = (tempPath: string) => {
    setTempFilePath(tempPath)
  }

  return (
    <div className="w-screen h-screen bg-white">
      {appState === 'dropzone' && <DropZone onFileSelect={handleFileSelect} />}
      {appState === 'analysis' && fileData && (
        <FileAnalysis
          file={fileData}
          onProceed={(analysis) => {
            setAnalysisResult(analysis)
            setAppState('preview')
          }}
          onBack={handleBack}
        />
      )}
      {appState === 'preview' && fileData && (
        <PreviewCleanup
          file={fileData}
          analysis={analysisResult || undefined}
          onExport={() => setAppState('export')}
          onDedupeComplete={handleDedupeComplete}
          onBack={handleBack}
        />
      )}
      {appState === 'export' && fileData && (
        <Export file={fileData} tempFilePath={tempFilePath || undefined} onBack={handleBack} />
      )}
    </div>
  )
}
