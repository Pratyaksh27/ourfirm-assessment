'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { AppState, ExtractionResult } from '@/types'

const UploadZone = dynamic(
  () => import('@/components/upload/UploadZone'),
  { ssr: false }
)

const DocumentPreview = dynamic(
  () => import('@/components/preview/DocumentPreview'),
  { ssr: false }
)

const ResultsPanel = dynamic(
  () => import('@/components/results/ResultsPanel'),
  { ssr: false }
)

export default function Home() {
  const [appState, setAppState] = useState<AppState>({
    uploadStatus: 'idle',
  })

  const handleFileAccepted = async (file: File) => {
    setAppState({
      uploadStatus: 'uploading',
      file,
    })

    const formData = new FormData()
    formData.append('file', file)

    try {
      setAppState((prev) => ({ ...prev, uploadStatus: 'processing' }))

      const response = await fetch('/api/extract', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const { error } = await response.json()
        throw new Error(error ?? 'Extraction failed.')
      }

      const result: ExtractionResult = await response.json()

      setAppState((prev) => ({
        ...prev,
        uploadStatus: 'done',
        result,
      }))

    } catch (err) {
      setAppState((prev) => ({
        ...prev,
        uploadStatus: 'error',
        errorMessage: err instanceof Error ? err.message : 'Something went wrong.',
      }))
    }
  }

  const handleFileRejected = (reason: string) => {
    setAppState({
      uploadStatus: 'error',
      errorMessage: reason,
    })
  }

  const handleReset = () => {
    setAppState({ uploadStatus: 'idle' })
  }

  const { uploadStatus, file, result, errorMessage } = appState

  return (
    <main className="min-h-screen bg-white">
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-violet-500" />
          <span className="text-sm font-medium">OurFirm.ai</span>
        </div>
        {uploadStatus !== 'idle' && (
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400">{file?.name}</span>
            <button
              onClick={handleReset}
              className="text-sm text-gray-400 hover:text-gray-600 flex items-center gap-1"
            >
              ↺ Upload new
            </button>
          </div>
        )}
        {uploadStatus === 'idle' && (
          <span className="text-sm text-gray-400">Document Extractor</span>
        )}
      </nav>

      {/* idle — show upload screen */}
      {uploadStatus === 'idle' && (
        <div className="max-w-xl mx-auto px-6 pt-16">
          <h1 className="text-2xl font-medium text-gray-900 mb-2">
            Extract document regions
          </h1>
          <p className="text-sm text-gray-400 mb-8">
            Upload a PDF and we'll extract the letterhead, footer, and signature as downloadable images.
          </p>
          <UploadZone
            onFileAccepted={handleFileAccepted}
            onFileRejected={handleFileRejected}
          />
        </div>
      )}

      {/* error before file selected */}
      {uploadStatus === 'error' && !file && (
        <div className="max-w-xl mx-auto px-6 pt-16">
          <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
            {errorMessage}
          </div>
          <UploadZone
            onFileAccepted={handleFileAccepted}
            onFileRejected={handleFileRejected}
          />
        </div>
      )}

      {/* split layout — preview + results */}
      {file && uploadStatus !== 'idle' && (
        <div className="grid grid-cols-2 h-[calc(100vh-57px)]">
          <DocumentPreview file={file} />
          <ResultsPanel
            regions={result?.regions}
            isLoading={uploadStatus === 'uploading' || uploadStatus === 'processing'}
          />
        </div>
      )}

      {/* error banner during extraction */}
      {uploadStatus === 'error' && file && (
        <div className="mx-6 mt-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {errorMessage}
        </div>
      )}
    </main>
  )
}