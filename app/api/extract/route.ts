import { NextRequest, NextResponse } from 'next/server'
import { parsePdf } from '@/lib/pdf/parser'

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

    // Step 2: parse PDF text + Y positions
    const parsed = await parsePdf(buffer)

    return NextResponse.json({
      filename,
      fileSizeBytes: buffer.length,
      pageCount: parsed.pageCount,
      isReadable: parsed.isReadable,
      itemCount: parsed.items.length,
      // show first 10 items for testing
      sampleItems: parsed.items.slice(0, 10),
    })

  } catch (err) {
    console.error('Extract route error:', err)
    return NextResponse.json(
      { error: 'Something went wrong processing your file.' },
      { status: 500 }
    )
  }
}