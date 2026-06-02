'use client'

import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'

const ACCEPTED_TYPES = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
}

const MAX_SIZE_BYTES = 20 * 1024 * 1024 // 20MB

type Props = {
  onFileAccepted: (file: File) => void
  onFileRejected: (reason: string) => void
}

export default function UploadZone({ onFileAccepted, onFileRejected }: Props) {
  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: any[]) => {
      if (rejectedFiles.length > 0) {
        const error = rejectedFiles[0].errors[0]
        if (error.code === 'file-too-large') {
          onFileRejected('File exceeds 20MB limit.')
        } else if (error.code === 'file-invalid-type') {
          onFileRejected('Unsupported file type. Please upload a PDF or DOCX.')
        } else {
          onFileRejected('Could not read file. It may be corrupt.')
        }
        return
      }
      if (acceptedFiles.length > 0) {
        onFileAccepted(acceptedFiles[0])
      }
    },
    [onFileAccepted, onFileRejected]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxSize: MAX_SIZE_BYTES,
    multiple: false,
  })

  return (
    <div
      {...getRootProps()}
      className={`
        border-2 border-dashed rounded-xl px-8 py-12 text-center cursor-pointer transition-colors
        ${isDragActive
          ? 'border-violet-400 bg-violet-50'
          : 'border-gray-200 hover:border-violet-300 hover:bg-gray-50'
        }
      `}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-3">
        <div className="text-4xl text-violet-400">↑</div>
        <div>
          <p className="text-sm font-medium text-gray-800">
            {isDragActive ? 'Drop your document here' : 'Drag and drop your document here'}
          </p>
          <p className="text-sm text-gray-400 mt-1">or click to browse files</p>
        </div>
        <div className="flex gap-2 mt-2">
          {['PDF', 'DOCX', 'Max 20MB'].map((label) => (
            <span
              key={label}
              className="text-xs px-3 py-1 rounded-full bg-gray-100 text-gray-500"
            >
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}