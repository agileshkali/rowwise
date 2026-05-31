import { useRef } from 'react'
import { Upload } from 'lucide-react'
import { open } from '@tauri-apps/plugin-dialog'

interface DropZoneProps {
  onFileSelect: (filePath: string) => void
}

export function DropZone({ onFileSelect }: DropZoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dropZoneRef = useRef<HTMLDivElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (dropZoneRef.current) {
      dropZoneRef.current.classList.add('bg-blue-50', 'border-blue-300')
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (dropZoneRef.current) {
      dropZoneRef.current.classList.remove('bg-blue-50', 'border-blue-300')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (dropZoneRef.current) {
      dropZoneRef.current.classList.remove('bg-blue-50', 'border-blue-300')
    }

    const files = e.dataTransfer.files
    if (files.length > 0) {
      const file = files[0]
      if (file.name.endsWith('.csv') || file.name.endsWith('.tsv')) {
        // Convert File to path by reading from file system (Tauri desktop)
        const path = (file as any).path || file.name
        onFileSelect(path)
      }
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files
    if (files && files.length > 0) {
      const path = (files[0] as any).path || files[0].name
      onFileSelect(path)
    }
  }

  const handleButtonClick = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [
          { name: 'CSV Files', extensions: ['csv', 'tsv'] },
          { name: 'All Files', extensions: ['*'] }
        ],
      })
      console.log('File picker result:', selected)
      if (selected && typeof selected === 'string') {
        console.log('Selected path:', selected)
        onFileSelect(selected)
      } else {
        console.log('No file selected or unexpected format')
      }
    } catch (err) {
      console.error('File selection error:', err)
    }
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center px-6">
      <div
        ref={dropZoneRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="w-full max-w-2xl p-12 border-2 border-dashed border-gray-300 rounded-lg text-center transition-colors duration-200 cursor-pointer hover:border-gray-400"
      >
        <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />

        <h1 className="text-3xl font-bold mb-2 text-gray-900">Drop your CSV or TSV</h1>
        <p className="text-lg text-gray-600 mb-8">
          Repair broken spreadsheets instantly — entirely offline
        </p>

        <button
          onClick={handleButtonClick}
          className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          Open File
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.tsv"
          onChange={handleFileInputChange}
          className="hidden"
        />
      </div>

      <div className="mt-12 text-center text-gray-500 max-w-2xl">
        <p className="text-sm">
          🔒 100% offline • No accounts • No uploads
        </p>
      </div>
    </div>
  )
}
