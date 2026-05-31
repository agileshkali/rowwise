import { ArrowLeft, Download } from 'lucide-react'
import { useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import { FileInfo } from '../types'
import { ExportResult } from '../types/backend'

interface ExportProps {
  file: FileInfo
  tempFilePath?: string
  onBack: () => void
}

export function Export({ file, tempFilePath, onBack }: ExportProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleExport = async () => {
    try {
      setIsExporting(true)
      setError(null)

      // Determine source file (temp if deduplicated, else original)
      const sourceFile = tempFilePath || file.filePath

      // Generate suggested filename
      const baseName = file.name.replace(/\.(csv|tsv)$/i, '')
      const suggestedName = `${baseName}-cleaned.csv`

      // Show Save As dialog
      const destPath = await save({
        defaultPath: suggestedName,
        filters: [
          { name: 'CSV', extensions: ['csv'] },
          { name: 'All', extensions: ['*'] },
        ],
      })

      if (!destPath) {
        // User cancelled
        setIsExporting(false)
        return
      }

      console.log('Exporting from', sourceFile, 'to', destPath)

      // Call export
      const result = await invoke<ExportResult>('export_file', {
        sourcePath: sourceFile,
        destPath,
      })

      console.log('Export result:', result)
      setSuccess(true)
    } catch (err) {
      console.error('Export failed:', err)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setIsExporting(false)
    }
  }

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
        <h1 className="text-2xl font-bold text-gray-900">Export Cleaned File</h1>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-8 py-8">
        <div className="max-w-2xl">
          {success && (
            <div className="mb-8 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-900 font-semibold">✓ File exported successfully</p>
            </div>
          )}

          {error && (
            <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-900">Error: {error}</p>
            </div>
          )}

          <h2 className="text-xl font-semibold text-gray-900 mb-6">Ready to Export</h2>

          <div className="p-6 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-900">
              {tempFilePath ? (
                <>
                  <span className="font-semibold">Cleaned file ready for export</span><br />
                  Click "Export File" to choose where to save it.
                </>
              ) : (
                <>
                  <span className="font-semibold">Original file</span><br />
                  Click "Export File" to save it.
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 px-8 py-6 flex justify-end gap-3">
        <button
          onClick={onBack}
          className="px-6 py-3 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleExport}
          disabled={isExporting}
          className="flex items-center px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isExporting ? (
            <>
              <span className="mr-2">Exporting...</span>
            </>
          ) : (
            <>
              <Download className="w-5 h-5 mr-2" />
              Export File
            </>
          )}
        </button>
      </div>
    </div>
  )
}
