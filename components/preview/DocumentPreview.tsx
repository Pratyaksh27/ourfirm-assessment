'use client'

import { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
// import type { RenderTask } from 'pdfjs-dist' 

type Props = {
  file: File
}

export default function DocumentPreview({ file }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [numPages, setNumPages] = useState<number>(1)
  const [currentPage, setCurrentPage] = useState<number>(1)

  useEffect(() => {
    pdfjs.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdf.worker.min.js`

    let cancelled = false

    const render = async () => {
      try {
        const buffer = await file.arrayBuffer()
        const copy = buffer.slice(0)
        const pdf = await pdfjs.getDocument({ data: copy }).promise

        if (cancelled) return

        setNumPages(pdf.numPages)

        const page = await pdf.getPage(currentPage)
        const viewport = page.getViewport({ scale: 1.5 })
        const canvas = canvasRef.current
        if (!canvas || cancelled) return
        canvas.height = viewport.height
        canvas.width = viewport.width

        const context = canvas.getContext('2d')
        if (!context) return

        await page.render({ canvasContext: context, viewport }).promise
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error('PDF render error:', err)
        }
      }
    }

    render()

    return () => {
      cancelled = true
    }
  }, [file, currentPage])

  return (
    <div className="flex flex-col gap-3 p-6 border-r border-gray-100 overflow-auto">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
        Document preview
      </p>

      <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
        <span>📄</span>
        <span className="truncate">{file.name}</span>
      </div>

      <div className="flex justify-center rounded-lg border border-gray-100 bg-gray-50 overflow-auto">
        <canvas ref={canvasRef} className="max-w-full" />
      </div>

      {numPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-400">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 rounded border border-gray-100 disabled:opacity-30 hover:bg-gray-50"
          >
            ← Prev
          </button>
          <span>Page {currentPage} of {numPages}</span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, numPages))}
            disabled={currentPage === numPages}
            className="px-3 py-1 rounded border border-gray-100 disabled:opacity-30 hover:bg-gray-50"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  )
}