import { NextRequest, NextResponse } from 'next/server'
import { parsePdf } from '@/lib/pdf/parser'
import { detectBoundaries, findYForLine } from '@/lib/llm/boundaries'
import { rasterizePdf } from '@/lib/extraction/rasterize'
import { extractLetterhead, extractFooter } from '@/lib/extraction/regions'
import { extractSignature } from '@/lib/extraction/signature'
import { Region } from '@/types'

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
    const pages = await rasterizePdf(buffer)
    const page1 = pages[0]
    const lastPage = pages[pages.length - 1]

    const regions: Region[] = []

    if (!parsed.isReadable) {
      regions.push({
        name: 'letterhead',
        status: 'not_found',
        errorMessage: 'Could not detect letterhead — document appears to be a scanned PDF.',
      })
      regions.push({
        name: 'footer',
        status: 'not_found',
        errorMessage: 'Could not detect footer — document appears to be a scanned PDF.',
      })
    } else {
      const boundaries = await detectBoundaries(parsed.lines)
      const letterheadY = findYForLine(parsed.lines, boundaries.letterheadLastLine)
      const footerY = findYForLine(parsed.lines, boundaries.footerFirstLine)

      // letterhead
      if (letterheadY) {
        const letterheadImage = await extractLetterhead(page1, letterheadY)
        if (letterheadImage) {
          regions.push({
            name: 'letterhead',
            status: 'found',
            imageUrl: `data:image/png;base64,${letterheadImage.buffer.toString('base64')}`,
          })
        } else {
          regions.push({
            name: 'letterhead',
            status: 'error',
            errorMessage: 'Letterhead detected but could not be extracted.',
          })
        }
      } else {
        regions.push({
          name: 'letterhead',
          status: 'not_found',
          errorMessage: 'No letterhead detected in this document.',
        })
      }

      // footer
      if (footerY) {
        const footerImage = await extractFooter(lastPage, footerY)
        if (footerImage) {
          regions.push({
            name: 'footer',
            status: 'found',
            imageUrl: `data:image/png;base64,${footerImage.buffer.toString('base64')}`,
          })
        } else {
          regions.push({
            name: 'footer',
            status: 'error',
            errorMessage: 'Footer detected but could not be extracted.',
          })
        }
      } else {
        regions.push({
          name: 'footer',
          status: 'not_found',
          errorMessage: 'No footer detected in this document.',
        })
      }
    }

    // signature
    // temporary debug
    const debugLastPage = lastPage.imageBuffer.toString('base64')
    const signatureResult = await extractSignature(lastPage)
    if (signatureResult.found && signatureResult.buffer) {
      regions.push({
        name: 'signature',
        status: 'found',
        imageUrl: `data:image/png;base64,${signatureResult.buffer.toString('base64')}`,
      })
    } else {
      regions.push({
        name: 'signature',
        status: 'not_found',
        errorMessage: signatureResult.errorMessage ?? 'No signature detected.',
      })
    }

    return NextResponse.json({
      filename,
      pageCount: parsed.pageCount,
      regions,
    })

  } catch (err) {
    console.error('Extract route error:', err)
    return NextResponse.json(
      { error: 'Something went wrong processing your file.' },
      { status: 500 }
    )
  }
}