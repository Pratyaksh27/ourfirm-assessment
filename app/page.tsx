'use client'

import { useState } from 'react'
import UploadZone from '@/components/upload/UploadZone'

export default function Home() {
  const [error, setError] = useState<string | null>(null)

  const handleFileAccepted = (file: File) => {
    console.log('File accepted:', file.name)
  }

  const handleFileRejected = (reason: string) => {
    setError(reason)
  }

  return (
    <main className="min-h-screen bg-white">
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-violet-500" />
          <span className="text-sm font-medium">OurFirm.ai</span>
        </div>
        <span className="text-sm text-gray-400">Document Extractor</span>
      </nav>

      <div className="max-w-xl mx-auto px-6 pt-16">
        <h1 className="text-2xl font-medium text-gray-900 mb-2">
          Extract document regions
        </h1>
        <p className="text-sm text-gray-400 mb-8">
          Upload a PDF and we will extract the letterhead, footer, and signature as downloadable images.
        </p>
        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
            {error}
          </div>
        )}
        <UploadZone
          onFileAccepted={handleFileAccepted}
          onFileRejected={handleFileRejected}
        />
      </div>
    </main>
  )
}