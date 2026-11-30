/** Maximum long edge for stored full-size images (px). */
export const MAX_LONG_EDGE = 1600

/** Maximum long edge for thumbnails (px). */
export const THUMB_LONG_EDGE = 400

/** JPEG quality for both full and thumbnail output. */
export const JPEG_QUALITY = 0.85

/** Dimensions of an image in pixels. */
export interface ImageSize {
  width: number
  height: number
}

/** Result of processing a source image: both stored blobs plus the full image's dimensions. */
export interface ProcessedImage {
  full: Blob
  thumb: Blob
  width: number
  height: number
}

/**
 * Scale `size` so its long edge is at most `maxEdge`, preserving aspect ratio.
 * Images already within the limit are returned unchanged (never upscaled).
 */
export function scaleToMaxEdge(size: ImageSize, maxEdge: number): ImageSize {
  const longEdge = Math.max(size.width, size.height)
  if (longEdge <= maxEdge) return { width: size.width, height: size.height }

  const scale = maxEdge / longEdge
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  }
}

/** Target size for the full image: long edge at most MAX_LONG_EDGE. */
export function computeFullSize(size: ImageSize): ImageSize {
  return scaleToMaxEdge(size, MAX_LONG_EDGE)
}

/** Target size for the thumbnail: long edge at most THUMB_LONG_EDGE. */
export function computeThumbSize(size: ImageSize): ImageSize {
  return scaleToMaxEdge(size, THUMB_LONG_EDGE)
}

/** Draw a bitmap onto a canvas at the given size and encode it as JPEG. */
async function toJpeg(bitmap: ImageBitmap, size: ImageSize): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context is not available')
  ctx.drawImage(bitmap, 0, 0, size.width, size.height)

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to encode JPEG'))),
      'image/jpeg',
      JPEG_QUALITY,
    )
  })
}

/**
 * Downscale an image file to a full-size JPEG (long edge ≤ 1600px) and a
 * thumbnail (long edge ≤ 400px). EXIF orientation is applied via
 * `imageOrientation: 'from-image'` so the output matches what the user saw.
 */
export async function processImage(file: Blob): Promise<ProcessedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const source = { width: bitmap.width, height: bitmap.height }
    const fullSize = computeFullSize(source)

    const [full, thumb] = await Promise.all([toJpeg(bitmap, fullSize), toJpeg(bitmap, computeThumbSize(source))])
    return { full, thumb, width: fullSize.width, height: fullSize.height }
  } finally {
    bitmap.close()
  }
}
