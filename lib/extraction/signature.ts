import sharp from 'sharp'
import OpenAI from 'openai'
import { RasterizedPage } from './rasterize'
import { BoundingBox } from './regions'

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export type SignatureResult = {
  found: boolean
  buffer?: Buffer
  boundingBox?: BoundingBox
  errorMessage?: string
}

async function findInkBoundingBox(
  imageBuffer: Buffer
): Promise<BoundingBox | null> {
  const { data, info } = await sharp(imageBuffer)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width, height } = info
  const INK_THRESHOLD = 180 // pixels darker than this are considered ink

  let minX = width
  let minY = height
  let maxX = 0
  let maxY = 0
  let inkFound = false

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = data[y * width + x]
      if (pixel < INK_THRESHOLD) {
        inkFound = true
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }

  if (!inkFound) return null

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  }
}

export async function extractSignature(
  page: RasterizedPage
): Promise<SignatureResult> {
  try {
    const base64Image = page.imageBuffer.toString('base64')

    // step 1 — ask GPT-4o only for approximate vertical location
    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 200,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/png;base64,${base64Image}`,
                detail: 'high',
              },
            },
            {
              type: 'text',
              text: `Analyze this document page and find the handwritten signature — the actual ink drawing/mark made by hand.

Return the APPROXIMATE vertical range as a percentage of page height where the handwritten ink strokes are located. Be generous — include a bit above and below to make sure the full signature is captured.

If a handwritten signature exists, return:
{
  "found": true,
  "top_pct": <approximate top of signature area as % of page height>,
  "bottom_pct": <approximate bottom of signature area as % of page height>
}

If no handwritten signature exists, return:
{
  "found": false
}

Respond ONLY with the JSON object, nothing else.`,
            },
          ],
        },
      ],
    })

    const content = response.choices[0].message.content ?? ''
    console.log('GPT-4o signature response:', content)
    const clean = content.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(clean)

    if (!parsed.found) {
      return {
        found: false,
        errorMessage: 'No handwritten signature detected in this document.',
      }
    }

    // step 2 — take a generous full-width crop of the approximate area
    const topY = Math.max(0, Math.round((parsed.top_pct / 100) * page.height) - 20)
    const bottomY = Math.min(page.height, Math.round((parsed.bottom_pct / 100) * page.height) + 20)
    const cropHeight = bottomY - topY

    console.log('Generous crop area:', { topY, bottomY, cropHeight })

    const generousCrop = await sharp(page.imageBuffer)
      .extract({
        left: 0,
        top: topY,
        width: page.width,
        height: cropHeight,
      })
      .png()
      .toBuffer()

    // step 3 — find actual ink bounding box within the crop
    const inkBox = await findInkBoundingBox(generousCrop)
    console.log('Ink bounding box:', inkBox)

    if (!inkBox || inkBox.width < 20 || inkBox.height < 10) {
      return {
        found: false,
        errorMessage: 'No handwritten signature detected in this document.',
      }
    }

    // step 4 — crop precisely to the ink bounding box with padding
    const PADDING = 15
    const finalX = Math.max(0, inkBox.x - PADDING)
    const finalY = Math.max(0, inkBox.y - PADDING)
    const finalWidth = Math.min(page.width - finalX, inkBox.width + PADDING * 2)
    const finalHeight = Math.min(cropHeight - finalY, inkBox.height + PADDING * 2)

    const buffer = await sharp(generousCrop)
      .extract({
        left: finalX,
        top: finalY,
        width: finalWidth,
        height: finalHeight,
      })
      .png()
      .toBuffer()

    console.log('Final signature buffer size:', buffer.length)

    return {
      found: true,
      buffer,
      boundingBox: {
        x: finalX,
        y: topY + finalY,
        width: finalWidth,
        height: finalHeight,
      },
    }

  } catch (err) {
    console.error('Signature extraction error:', err)
    return {
      found: false,
      errorMessage: 'Could not process signature detection.',
    }
  }
}