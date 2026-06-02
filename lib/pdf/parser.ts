import * as pdfjs from 'pdfjs-dist/legacy/build/pdf'

const pdfjsWorker = require('pdfjs-dist/legacy/build/pdf.worker.js')
pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker

export type TextItem = {
  text: string
  y: number
  page: number
}

export type Line = {
  text: string
  y: number
  page: number
}

export type ParsedPdf = {
  items: TextItem[]
  lines: Line[]
  pageCount: number
  isReadable: boolean
}

function groupItemsIntoLines(items: TextItem[]): Line[] {
  const Y_THRESHOLD = 3 // items within 3px of each other are on the same line

  const lines: Line[] = []

  for (const item of items) {
    const existing = lines.find(
      (l) => l.page === item.page && Math.abs(l.y - item.y) <= Y_THRESHOLD
    )
    if (existing) {
      existing.text = `${existing.text} ${item.text}`.trim()
    } else {
      lines.push({ text: item.text, y: item.y, page: item.page })
    }
  }

  // sort by page then Y position (top to bottom)
  return lines.sort((a, b) => a.page - b.page || a.y - b.y)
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

  const lines = groupItemsIntoLines(items)

  return {
    items,
    lines,
    pageCount,
    isReadable: items.length > 0,
  }
}