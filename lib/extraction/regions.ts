import sharp from 'sharp'
import { RasterizedPage } from './rasterize'

export type YBounds = {
  topY: number
  bottomY: number
}

export type BoundingBox = {
  x: number
  y: number
  width: number
  height: number
}

export type RegionImage = {
  buffer: Buffer
  width: number
  height: number
}

const RASTER_SCALE = 2

export async function extractLetterhead(
  page: RasterizedPage,
  letterheadY: number
): Promise<RegionImage | null> {
  try {
    const scaledY = Math.round(letterheadY * RASTER_SCALE)
    if (scaledY <= 0) return null
    const croppedHeight = Math.min(scaledY, page.height)
    const buffer = await sharp(page.imageBuffer)
      .extract({
        left: 0,
        top: 0,
        width: page.width,
        height: croppedHeight,
      })
      .png()
      .toBuffer()
    return { buffer, width: page.width, height: croppedHeight }
  } catch (err) {
    console.error('Letterhead extraction error:', err)
    return null
  }
}

export async function extractFooter(
  page: RasterizedPage,
  footerY: number
): Promise<RegionImage | null> {
  try {
    const scaledY = Math.round(footerY * RASTER_SCALE)
    const croppedHeight = page.height - scaledY
    if (croppedHeight <= 0) return null
    const buffer = await sharp(page.imageBuffer)
      .extract({
        left: 0,
        top: scaledY,
        width: page.width,
        height: croppedHeight,
      })
      .png()
      .toBuffer()
    return { buffer, width: page.width, height: croppedHeight }
  } catch (err) {
    console.error('Footer extraction error:', err)
    return null
  }
}