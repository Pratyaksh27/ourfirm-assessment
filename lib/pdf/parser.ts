import * as pdfjs from 'pdfjs-dist/legacy/build/pdf'

// disable worker for server-side Node.js usage
const pdfjsWorker = require('pdfjs-dist/legacy/build/pdf.worker.js')
pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker

export type TextItem = {
  text: string
  y: number
  page: number
}

export type ParsedPdf = {
  items: TextItem[]
  pageCount: number
  isReadable: boolean
}

export async function parsePdf(buffer: Buffer): Promise<ParsedPdf> {
  const data = new Uint8Array(buffer)

  const pdf = await pdfjs.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    useSystemFonts: true,
  }).promise

  const pageCount = pdf.numPages
  const items: TextItem[] = []

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: 1 })
    const textContent = await page.getTextContent()

    for (const item of textContent.items) {
      if ('str' in item && item.str.trim().length > 0) {
        const rawY = (item as any).transform[5]
        const y = viewport.height - rawY
        items.push({
          text: item.str.trim(),
          y: Math.round(y),
          page: pageNum,
        })
      }
    }
  }

  return {
    items,
    pageCount,
    isReadable: items.length > 0,
  }
}