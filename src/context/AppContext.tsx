import React, { createContext, useContext, useState, useCallback } from 'react'
import { FileState, PreviewState, DetectedIssue, FixedIssue, IssueType } from '../types/ui-state'

interface AppContextType {
  // Navigation
  currentScreen: 'upload' | 'analysis' | 'review-fix' | 'export'
  goToScreen: (screen: 'upload' | 'analysis' | 'review-fix' | 'export') => void
  goBack: () => void

  // File state
  file: FileState | null
  setFile: React.Dispatch<React.SetStateAction<FileState | null>>

  // Preview state
  preview: PreviewState
  setPreview: (preview: PreviewState) => void

  // Issue state
  detectedIssues: DetectedIssue[]
  fixedIssues: FixedIssue[]
  setDetectedIssues: (issues: DetectedIssue[]) => void
  addFixedIssue: (issue: FixedIssue) => void
  removeDetectedIssue: (type: IssueType) => void

  // UI state
  isFixing: boolean
  currentlyFixing?: IssueType
  setFixing: (isFixing: boolean, type?: IssueType) => void

  // Reset
  reset: () => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentScreen, setCurrentScreen] = useState<'upload' | 'analysis' | 'review-fix' | 'export'>('upload')
  const [file, setFile] = useState<FileState | null>(null)
  const [preview, setPreview] = useState<PreviewState>({
    isLoading: false,
    headers: [],
    rows: [],
    totalRows: 0,
    previewRowCount: 0,
  })
  const [detectedIssues, setDetectedIssues] = useState<DetectedIssue[]>([])
  const [fixedIssues, setFixedIssues] = useState<FixedIssue[]>([])
  const [isFixing, setIsFixingState] = useState(false)
  const [currentlyFixing, setCurrentlyFixing] = useState<IssueType>()

  const goToScreen = useCallback((screen: 'upload' | 'analysis' | 'review-fix' | 'export') => {
    setCurrentScreen(screen)
  }, [])

  const goBack = useCallback(() => {
    setCurrentScreen(prev => {
      switch (prev) {
        case 'analysis':  return 'upload'
        case 'review-fix': return 'analysis'
        case 'export':    return 'review-fix'
        default:          return 'upload'
      }
    })
  }, [])

  const addFixedIssue = useCallback((issue: FixedIssue) => {
    setFixedIssues(prev => [...prev, issue])
  }, [])

  const removeDetectedIssue = useCallback((type: IssueType) => {
    setDetectedIssues(prev => prev.filter(issue => issue.type !== type))
  }, [])

  const setFixing = useCallback((isFixing: boolean, type?: IssueType) => {
    setIsFixingState(isFixing)
    setCurrentlyFixing(type)
  }, [])

  const reset = useCallback(() => {
    setCurrentScreen('upload')
    setFile(null)
    setPreview({
      isLoading: false,
      headers: [],
      rows: [],
      totalRows: 0,
      previewRowCount: 0,
    })
    setDetectedIssues([])
    setFixedIssues([])
    setIsFixingState(false)
    setCurrentlyFixing(undefined)
  }, [])

  const value: AppContextType = {
    currentScreen,
    goToScreen,
    goBack,
    file,
    setFile,
    preview,
    setPreview,
    detectedIssues,
    fixedIssues,
    setDetectedIssues,
    addFixedIssue,
    removeDetectedIssue,
    isFixing,
    currentlyFixing,
    setFixing,
    reset,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextType {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}