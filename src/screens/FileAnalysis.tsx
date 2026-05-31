import { ArrowRight, ArrowLeft } from 'lucide-react'
import { useState, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { FileInfo } from '../types'
import { AnalysisResult } from '../types/backend'

interface FileAnalysisProps {
  file: FileInfo
  onProceed: (analysis: AnalysisResult) => void
  onBack: () => void
}

export function FileAnalysis({ file, onProceed, onBack }: FileAnalysisProps) {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const analyzeFile = async () => {
      try {
        setLoading(true)
        const filePath = file.filePath || file.name
        console.log('Invoking analyze_file with:', { filePath })
        // Call Rust backend with full file path
        const result = await invoke<AnalysisResult>('analyze_file', {
          filePath,
        })
        console.log('Analysis result:', result)
        setAnalysis(result)
      } catch (err) {
        console.error("Analyze failed:", err)
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setLoading(false)
      }
    }

    analyzeFile()
  }, [file.filePath, file.name])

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
        <h1 className="text-2xl font-bold text-gray-900">{file.name}</h1>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-8 py-8">
        <div className="max-w-2xl">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">File Analysis</h2>

          {loading && <p className="text-gray-600">Analyzing file...</p>}
          {error && <p className="text-red-600">Error: {error}</p>}

          {!loading && !error && !analysis && (
            <p className="text-gray-600">No analysis data available</p>
          )}

          {analysis && (
            <>
              <div className="grid grid-cols-2 gap-6 mb-8">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Row Count</p>
                  <p className="text-2xl font-bold text-gray-900">{analysis.rowCount?.toLocaleString() ?? "-"}</p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Columns</p>
                  <p className="text-2xl font-bold text-gray-900">{analysis.columnCount ?? "-"}</p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Delimiter</p>
                  <p className="text-2xl font-bold text-gray-900">{analysis.delimiter ?? "-"}</p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Encoding</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {analysis.encoding ?? "-"}
                    {analysis.encodingConfidence !== undefined && (
                      <span className="text-sm text-gray-500 ml-2">({Math.round(analysis.encodingConfidence * 100)}%)</span>
                    )}
                  </p>
                </div>
              </div>

              {analysis.warnings && analysis.warnings.length > 0 ? (
                <div className="mb-8">
                  <h3 className="font-semibold text-gray-900 mb-3">Warnings</h3>
                  <div className="space-y-2">
                    {analysis.warnings.map((warning, idx) => (
                      <div key={idx} className="flex items-start p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <span className="text-amber-600">⚠</span>
                        <span className="ml-2 text-gray-900">{warning}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 px-8 py-6 flex justify-end">
        <button
          onClick={() => analysis && onProceed(analysis)}
          className="flex items-center px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          Preview & Clean
          <ArrowRight className="w-5 h-5 ml-2" />
        </button>
      </div>
    </div>
  )
}
