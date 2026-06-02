import { fromBuffer } from 'pdf2pic'
import fs from 'fs'
import path from 'path'
import os from 'os'

export type RasterizedPage = {
  page: number
  width: number
  height: number
  imageBuffer: Buffer
}

export async function rasterizePdf(buffer: Buffer): Promise<RasterizedPage[]> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-raster-'))

  try {
    const convert = fromBuffer(buffer, {
      density: 150,
      saveFilename: 'page',
      savePath: tmpDir,
      format: 'png',
      width: 1224,
      height: 1584,
    })

    const pageCount = await getPageCount(buffer)
    const pages: RasterizedPage[] = []

    for (let i = 1; i <= pageCount; i++) {
      await convert(i)

      const filePath = path.join(tmpDir, `page.${i}.png`)
      const imageBuffer = fs.readFileSync(filePath)

      pages.push({
        page: i,
        width: 1224,
        height: 1584,
        imageBuffer,
      })
    }

    return pages

  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

async function getPageCount(buffer: Buffer): Promise<number> {
  const pdfjs = require('pdfjs-dist/legacy/build/pdf')
  const pdfjsWorker = require('pdfjs-dist/legacy/build/pdf.worker.js')
  pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker

  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useWorkerFetch: false,
    isEvalSupported: false,
    useSystemFonts: true,
  }).promise

  return pdf.numPages
}