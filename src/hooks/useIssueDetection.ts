import { useState, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { DetectedIssue, FixedIssue, IssueType } from '../types/ui-state'

interface UseIssueDetectionResult {
  detectedIssues: DetectedIssue[]
  fixedIssues: FixedIssue[]
  isFixing: boolean
  currentlyFixing?: IssueType
  detectIssues: (fileInfo: any, previewData: any) => void
  fixIssue: (type: IssueType) => Promise<void>
  fixAll: () => Promise<void>
  reset: () => void
}

export function useIssueDetection(): UseIssueDetectionResult {
  const [detectedIssues, setDetectedIssues] = useState<DetectedIssue[]>([])
  const [fixedIssues, setFixedIssues] = useState<FixedIssue[]>([])
  const [isFixing, setIsFixing] = useState(false)
  const [currentlyFixing, setCurrentlyFixing] = useState<IssueType>()

  const detectIssues = useCallback((fileInfo: any) => {
    const issues: DetectedIssue[] = []

    // Check for encoding issues
    if (fileInfo.encoding !== 'UTF-8' || fileInfo.encoding_confidence < 1.0) {
      issues.push({
        type: 'encoding',
        detected: true,
        message: `${fileInfo.encoding} Detected`,
        severity: 'warning',
      })
    }

    // Check for duplicates (this would come from analysis)
    // For now, we'll assume duplicates if file analysis indicates
    if (fileInfo.columnCount > 0) {
      // This is a placeholder - actual detection happens in backend
      issues.push({
        type: 'duplicates',
        detected: true,
        message: 'Duplicate Rows',
        count: 0, // Will be updated by backend
        severity: 'warning',
      })
    }

    setDetectedIssues(issues)
  }, [])

  const fixIssue = useCallback(async (type: IssueType) => {
    setIsFixing(true)
    setCurrentlyFixing(type)

    try {
      // Call backend to fix the issue
      const commandName = `fix_${type.replace('-', '_')}`
      const response = await invoke<any>(commandName)

      // Add to fixed issues
      setFixedIssues(prev => [
        ...prev,
        {
          type,
          fixed: true,
          message: `Fixed ${type.replace('-', ' ')}`,
          rowsAffected: response.rowsAffected || 0,
          timestamp: Date.now(),
        },
      ])

      // Remove from detected issues
      setDetectedIssues(prev => prev.filter(issue => issue.type !== type))
    } catch (error) {
      console.error(`Failed to fix ${type}:`, error)
    } finally {
      setIsFixing(false)
      setCurrentlyFixing(undefined)
    }
  }, [])

  const fixAll = useCallback(async () => {
    for (const issue of detectedIssues) {
      await fixIssue(issue.type)
    }
  }, [detectedIssues, fixIssue])

  const reset = useCallback(() => {
    setDetectedIssues([])
    setFixedIssues([])
    setIsFixing(false)
    setCurrentlyFixing(undefined)
  }, [])

  return {
    detectedIssues,
    fixedIssues,
    isFixing,
    currentlyFixing,
    detectIssues,
    fixIssue,
    fixAll,
    reset,
  }
}