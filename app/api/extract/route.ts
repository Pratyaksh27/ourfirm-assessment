import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file')

    // validate file exists
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: 'No file provided.' },
        { status: 400 }
      )
    }

    // validate file type
    const filename = (file as File).name
    const ext = filename.split('.').pop()?.toLowerCase()

    if (!ext || !['pdf', 'docx'].includes(ext)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload a PDF or DOCX.' },
        { status: 400 }
      )
    }

    // convert to buffer for processing
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // validate file is not empty
    if (buffer.length === 0) {
      return NextResponse.json(
        { error: 'File is empty or corrupt.' },
        { status: 400 }
      )
    }

    // stub response — we will expand this step by step
    return NextResponse.json({
      filename,
      fileSizeBytes: buffer.length,
      message: 'File received and validated successfully.',
    })

  } catch (err) {
    console.error('Extract route error:', err)
    return NextResponse.json(
      { error: 'Something went wrong processing your file.' },
      { status: 500 }
    )
  }
}