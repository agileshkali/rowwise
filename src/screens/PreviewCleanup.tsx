import { ArrowRight, ArrowLeft, Trash2, FileJson, Zap, Rows, X } from 'lucide-react'
import { useState, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { FileInfo } from '../types'
import { PreviewResult, CleanupResult, AnalysisResult } from '../types/backend'

interface PreviewCleanupProps {
  file: FileInfo
  analysis?: AnalysisResult
  onExport: () => void
  onDedupeComplete: (tempPath: string) => void
  onBack: () => void
}

interface Operation {
  name: string
  icon: React.ComponentType<{ className: string }>
  commandName: string
}

const OPERATIONS: Operation[] = [
  { name: 'Remove Duplicates', icon: Trash2, commandName: 'remove_duplicates' },
  { name: 'Convert to Standard CSV', icon: FileJson, commandName: 'normalize_delimiter' },
  { name: 'Clean Whitespace', icon: Zap, commandName: 'clean_whitespace' },
  { name: 'Remove Empty Rows', icon: Rows, commandName: 'remove_empty_rows' },
]

export function PreviewCleanup({ file, analysis, onExport, onDedupeComplete, onBack }: PreviewCleanupProps) {
  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [appliedOperations, setAppliedOperations] = useState<Map<string, CleanupResult>>(new Map())
  const [loadingOperation, setLoadingOperation] = useState<string | null>(null)
  const [showColumnModal, setShowColumnModal] = useState(false)
  const [selectedColumns, setSelectedColumns] = useState<Set<string>>(new Set())
  const [modalError, setModalError] = useState<string | null>(null)
  const [showRepairModal, setShowRepairModal] = useState(false)
  const [selectedRepairStrategy, setSelectedRepairStrategy] = useState<'normalize' | 'skip'>('normalize')
  const [showEncodingModal, setShowEncodingModal] = useState(false)
  const [selectedEncodingStrategy, setSelectedEncodingStrategy] = useState<'convert' | 'ignore-errors'>('convert')

  const currentFilePath = appliedOperations.size > 0
    ? Array.from(appliedOperations.values()).pop()?.tempFilePath || file.filePath
    : file.filePath

  useEffect(() => {
    const fetchPreview = async () => {
      try {
        setLoading(true)
        const result = await invoke<PreviewResult>('get_preview', {
          filePath: currentFilePath,
          limit: 20,
        })
        setPreview(result)
      } catch (err) {
        console.error('Preview failed:', err)
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setLoading(false)
      }
    }

    fetchPreview()
  }, [currentFilePath])

  const handleOperation = async (op: Operation) => {
    try {
      setLoadingOperation(op.commandName)
      console.log(`Executing ${op.commandName} on:`, currentFilePath)

      const result = await invoke<CleanupResult>(op.commandName as any, {
        filePath: currentFilePath,
      })
      console.log(`${op.name} result:`, result)

      setAppliedOperations(new Map(appliedOperations).set(op.commandName, result))
      onDedupeComplete(result.tempFilePath)

      // Reload preview with the updated file
      const updatedPreview = await invoke<PreviewResult>('get_preview', {
        filePath: result.tempFilePath,
        limit: 20,
      })
      setPreview(updatedPreview)
    } catch (err) {
      console.error(`${op.name} failed:`, err)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingOperation(null)
    }
  }

  const handleDeduplicateByColumns = async () => {
    if (selectedColumns.size === 0) {
      setModalError('Select at least one column')
      return
    }

    try {
      setLoadingOperation('deduplicate_by_columns')
      setShowColumnModal(false)
      setModalError(null)

      const columns = Array.from(selectedColumns)
      console.log('Deduplicating by columns:', columns)

      const result = await invoke<CleanupResult>('deduplicate_by_columns', {
        filePath: currentFilePath,
        columns,
      })
      console.log('Deduplicate by columns result:', result)

      setAppliedOperations(new Map(appliedOperations).set('deduplicate_by_columns', result))
      onDedupeComplete(result.tempFilePath)

      // Reload preview with the updated file
      const updatedPreview = await invoke<PreviewResult>('get_preview', {
        filePath: result.tempFilePath,
        limit: 20,
      })
      setPreview(updatedPreview)
      setSelectedColumns(new Set())
    } catch (err) {
      console.error('Deduplicate by columns failed:', err)
      setError(err instanceof Error ? err.message : String(err))
      setShowColumnModal(true)
    } finally {
      setLoadingOperation(null)
    }
  }

  const toggleColumnSelection = (column: string) => {
    const newSelected = new Set(selectedColumns)
    if (newSelected.has(column)) {
      newSelected.delete(column)
    } else {
      newSelected.add(column)
    }
    setSelectedColumns(newSelected)
  }

  const handleRepairStructure = async () => {
    try {
      setLoadingOperation('repair_structure')
      setShowRepairModal(false)
      console.log('Repairing structure with strategy:', selectedRepairStrategy)

      const result = await invoke<CleanupResult>('repair_structure', {
        filePath: currentFilePath,
        strategy: selectedRepairStrategy,
      })
      console.log('Repair structure result:', result)

      setAppliedOperations(new Map(appliedOperations).set('repair_structure', result))
      onDedupeComplete(result.tempFilePath)

      // Reload preview with the updated file
      const updatedPreview = await invoke<PreviewResult>('get_preview', {
        filePath: result.tempFilePath,
        limit: 20,
      })
      setPreview(updatedPreview)
    } catch (err) {
      console.error('Repair structure failed:', err)
      setError(err instanceof Error ? err.message : String(err))
      setShowRepairModal(true)
    } finally {
      setLoadingOperation(null)
    }
  }

  const handleRepairEncoding = async () => {
    try {
      setLoadingOperation('repair_encoding')
      setShowEncodingModal(false)
      console.log('Repairing encoding with strategy:', selectedEncodingStrategy)

      const result = await invoke<CleanupResult>('repair_encoding', {
        filePath: currentFilePath,
        strategy: selectedEncodingStrategy,
      })
      console.log('Repair encoding result:', result)

      setAppliedOperations(new Map(appliedOperations).set('repair_encoding', result))
      onDedupeComplete(result.tempFilePath)

      // Reload preview with the updated file
      const updatedPreview = await invoke<PreviewResult>('get_preview', {
        filePath: result.tempFilePath,
        limit: 20,
      })
      setPreview(updatedPreview)
    } catch (err) {
      console.error('Repair encoding failed:', err)
      setError(err instanceof Error ? err.message : String(err))
      setShowEncodingModal(true)
    } finally {
      setLoadingOperation(null)
    }
  }

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <p className="text-gray-600">Loading preview...</p>
      </div>
    )
  }

  if (error || !preview) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <p className="text-red-600">Error: {error || 'Failed to load preview'}</p>
      </div>
    )
  }

  const headers = preview.headers
  const previewRows = preview.rows

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 px-8 py-6">
        <button
          onClick={onBack}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Preview & Clean</h1>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-8 py-8">
        <div className="max-w-5xl">
          {/* Applied operations summary */}
          {appliedOperations.size > 0 && (
            <div className="mb-8 space-y-2">
              {Array.from(appliedOperations.entries()).map(([commandName, result]) => {
                const op = OPERATIONS.find(o => o.commandName === commandName)
                const displayName = commandName === 'deduplicate_by_columns'
                  ? `Deduplicate by ${Array.from(selectedColumns).join(', ')}`
                  : op?.name
                const IconComponent = op?.icon || Trash2
                return (
                  <div key={commandName} className="p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                    <IconComponent className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-semibold text-green-900">✓ {displayName}</p>
                      <p className="text-sm text-green-700">Processed {result.rowsProcessed} rows</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Data Table */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {headers.map((h) => (
                    <th key={h} className="px-4 py-3 text-left font-semibold text-gray-900">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="border-b border-gray-200 hover:bg-gray-50">
                    {row.map((cell, cidx) => (
                      <td key={cidx} className="px-4 py-3 text-gray-700">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-sm text-gray-500 mt-4">
            Showing {preview.previewRowCount} rows of {preview.totalRows}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 px-8 py-6 flex justify-between">
        <div className="flex gap-3 flex-wrap">
          {OPERATIONS.map((op) => {
            const IconComponent = op.icon
            const isApplied = appliedOperations.has(op.commandName)
            const isLoading = loadingOperation === op.commandName

            if (isApplied) return null

            return (
              <button
                key={op.commandName}
                onClick={() => handleOperation(op)}
                disabled={isLoading}
                className="flex items-center px-6 py-3 bg-gray-50 text-gray-600 font-medium rounded-lg hover:bg-gray-100 transition-colors border border-gray-200 disabled:opacity-50"
              >
                <IconComponent className="w-5 h-5 mr-2" />
                {isLoading ? 'Processing...' : op.name}
              </button>
            )
          })}

          {!appliedOperations.has('deduplicate_by_columns') && (
            <button
              onClick={() => setShowColumnModal(true)}
              disabled={loadingOperation === 'deduplicate_by_columns'}
              className="flex items-center px-6 py-3 bg-gray-50 text-gray-600 font-medium rounded-lg hover:bg-gray-100 transition-colors border border-gray-200 disabled:opacity-50"
            >
              <Trash2 className="w-5 h-5 mr-2" />
              {loadingOperation === 'deduplicate_by_columns' ? 'Processing...' : 'Deduplicate by Column...'}
            </button>
          )}

          {!appliedOperations.has('repair_structure') && analysis && analysis.malformedRowCount > 0 && (
            <button
              onClick={() => setShowRepairModal(true)}
              disabled={loadingOperation === 'repair_structure'}
              className="flex items-center px-6 py-3 bg-yellow-50 text-yellow-700 font-medium rounded-lg hover:bg-yellow-100 transition-colors border border-yellow-200 disabled:opacity-50"
            >
              ⚠ Fix Structure
            </button>
          )}

          {!appliedOperations.has('repair_encoding') && analysis && analysis.encodingConfidence < 1.0 && analysis.encoding !== 'UTF-8' && (
            <button
              onClick={() => setShowEncodingModal(true)}
              disabled={loadingOperation === 'repair_encoding'}
              className="flex items-center px-6 py-3 bg-red-50 text-red-700 font-medium rounded-lg hover:bg-red-100 transition-colors border border-red-200 disabled:opacity-50"
            >
              ⚠ Fix Encoding
            </button>
          )}
        </div>

        <button
          onClick={onExport}
          className="flex items-center px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
        >
          Export
          <ArrowRight className="w-5 h-5 ml-2" />
        </button>
      </div>

      {/* Column Selection Modal */}
      {showColumnModal && (
        <div className="fixed top-0 left-0 right-0 bottom-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-lg font-bold text-gray-900">Deduplicate by Column</h2>
              <button
                onClick={() => {
                  setShowColumnModal(false)
                  setModalError(null)
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">
                Select which columns identify duplicates. Rows with identical values in these columns will be considered duplicates.
              </p>

              <div className="space-y-2">
                {headers.map((header) => (
                  <label key={header} className="flex items-center gap-3 cursor-pointer p-2 hover:bg-gray-50 rounded">
                    <input
                      type="checkbox"
                      checked={selectedColumns.has(header)}
                      onChange={() => toggleColumnSelection(header)}
                      className="w-4 h-4 accent-blue-600"
                    />
                    <span className="text-sm text-gray-700">{header}</span>
                  </label>
                ))}
              </div>

              {modalError && (
                <p className="text-sm text-red-600 bg-red-50 p-3 rounded">
                  {modalError}
                </p>
              )}
            </div>

            <div className="flex gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => {
                  setShowColumnModal(false)
                  setModalError(null)
                }}
                className="flex-1 px-4 py-2 text-gray-700 font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeduplicateByColumns}
                className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Structure Repair Modal */}
      {showRepairModal && (
        <div className="fixed inset-0 w-screen h-screen bg-black/75 flex items-center justify-center z-50 pointer-events-auto">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full mx-4 p-0">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-lg font-bold text-gray-900">Fix Structure</h2>
              <button
                onClick={() => setShowRepairModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">
                Your CSV has rows with missing or extra columns. Choose how to fix this:
              </p>

              <div className="space-y-3">
                <label className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    checked={selectedRepairStrategy === 'normalize'}
                    onChange={() => setSelectedRepairStrategy('normalize')}
                    className="w-4 h-4 mt-1 accent-blue-600"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Normalize Structure</p>
                    <p className="text-sm text-gray-600 mt-1">Fix all rows to match the header by padding missing values and trimming extra values</p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    checked={selectedRepairStrategy === 'skip'}
                    onChange={() => setSelectedRepairStrategy('skip')}
                    className="w-4 h-4 mt-1 accent-blue-600"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Remove Inconsistent Rows</p>
                    <p className="text-sm text-gray-600 mt-1">Delete any rows that don't match the expected structure</p>
                  </div>
                </label>
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => setShowRepairModal(false)}
                className="flex-1 px-4 py-2 text-gray-700 font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRepairStructure}
                className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Encoding Repair Modal */}
      {showEncodingModal && (
        <div className="fixed inset-0 w-screen h-screen bg-black/75 flex items-center justify-center z-50 pointer-events-auto">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full mx-4 p-0">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-lg font-bold text-gray-900">Fix Encoding</h2>
              <button
                onClick={() => setShowEncodingModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">
                This file is encoded as {analysis?.encoding}, but should be UTF-8. Choose how to fix this:
              </p>

              <div className="space-y-3">
                <label className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    checked={selectedEncodingStrategy === 'convert'}
                    onChange={() => setSelectedEncodingStrategy('convert')}
                    className="w-4 h-4 mt-1 accent-blue-600"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Convert to UTF-8</p>
                    <p className="text-sm text-gray-600 mt-1">Decode from {analysis?.encoding} and re-encode as UTF-8</p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    checked={selectedEncodingStrategy === 'ignore-errors'}
                    onChange={() => setSelectedEncodingStrategy('ignore-errors')}
                    className="w-4 h-4 mt-1 accent-blue-600"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Ignore Invalid Characters</p>
                    <p className="text-sm text-gray-600 mt-1">Keep the file as-is and replace corrupt characters with ?</p>
                  </div>
                </label>
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => setShowEncodingModal(false)}
                className="flex-1 px-4 py-2 text-gray-700 font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRepairEncoding}
                className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}