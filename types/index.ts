export type RegionStatus = 'found' | 'not_found' | 'error'

export type RegionName = 'letterhead' | 'signature' | 'footer'

export type Region = {
  name: RegionName
  status: RegionStatus
  imageUrl?: string
  errorMessage?: string
}

export type ExtractionResult = {
  regions: Region[]
  filename: string
  pageCount: number
}

export type UploadStatus = 'idle' | 'uploading' | 'processing' | 'done' | 'error'

export type AppState = {
  uploadStatus: UploadStatus
  file?: File
  result?: ExtractionResult
  errorMessage?: string
}