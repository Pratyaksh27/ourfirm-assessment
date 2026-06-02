import { NextRequest, NextResponse } from 'next/server'
import { parsePdf } from '@/lib/pdf/parser'
import { detectBoundaries, findYForLine } from '@/lib/llm/boundaries'
import { rasterizePdf } from '@/lib/extraction/rasterize'
import { extractLetterhead, extractFooter } from '@/lib/extraction/regions'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file')

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: 'No file provided.' },
        { status: 400 }
      )
    }

    const filename = (file as File).name
    const ext = filename.split('.').pop()?.toLowerCase()

    if (!ext || !['pdf', 'docx'].includes(ext)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload a PDF or DOCX.' },
        { status: 400 }
      )
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    if (buffer.length === 0) {
      return NextResponse.json(
        { error: 'File is empty or corrupt.' },
        { status: 400 }
      )
    }

    const parsed = await parsePdf(buffer)

    if (!parsed.isReadable) {
      return NextResponse.json({
        filename,
        pageCount: parsed.pageCount,
        isReadable: false,
        boundaries: { letterheadLastLine: null, footerFirstLine: null },
      })
    }

    const boundaries = await detectBoundaries(parsed.lines)
    const letterheadY = findYForLine(parsed.lines, boundaries.letterheadLastLine)
    const footerY = findYForLine(parsed.lines, boundaries.footerFirstLine)

    const pages = await rasterizePdf(buffer)
    const page1 = pages[0]
    const lastPage = pages[pages.length - 1]
    const letterheadImage = letterheadY
        ? await extractLetterhead(page1, letterheadY)
        : null

    const footerImage = footerY
        ? await extractFooter(lastPage, footerY)
        : null

    return NextResponse.json({
      filename,
      pageCount: parsed.pageCount,
      isReadable: parsed.isReadable,
      boundaries,
      letterheadY,
      footerY,
      rasterized: pages.map((p) => ({
        page: p.page,
        width: p.width,
        height: p.height,
        sizeBytes: p.imageBuffer.length,
      })),
    })

  } catch (err) {
    console.error('Extract route error:', err)
    return NextResponse.json(
      { error: 'Something went wrong processing your file.' },
      { status: 500 }
    )
  }
}