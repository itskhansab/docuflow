import { getExtension } from './utils'

export type ImageInfo = {
  width: number
  height: number
  bitmap: ImageBitmap
}

export async function loadImageBitmap(file: File | Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return createImageBitmap(file)
  }
}

export async function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  const bitmap = await loadImageBitmap(file)
  const result = { width: bitmap.width, height: bitmap.height }
  bitmap.close()
  return result
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Your browser could not encode this image.'))),
      type,
      quality,
    )
  })
}

export type ImageOutputFormat = 'jpeg' | 'png' | 'webp'

export function mimeForFormat(format: ImageOutputFormat): string {
  return format === 'jpeg' ? 'image/jpeg' : format === 'png' ? 'image/png' : 'image/webp'
}

export function extensionForFormat(format: ImageOutputFormat): string {
  return format === 'jpeg' ? 'jpg' : format
}

export async function renderImageToBlob(
  file: File,
  options: {
    width?: number
    height?: number
    format: ImageOutputFormat
    quality?: number
    background?: string
    rotate?: number
    flipH?: boolean
    flipV?: boolean
  },
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await loadImageBitmap(file)
  const rotation = ((options.rotate ?? 0) % 360 + 360) % 360
  const swap = rotation === 90 || rotation === 270
  const baseWidth = options.width ?? bitmap.width
  const baseHeight = options.height ?? bitmap.height
  const width = Math.max(1, Math.round(baseWidth))
  const height = Math.max(1, Math.round(baseHeight))
  const canvas = document.createElement('canvas')
  canvas.width = swap ? height : width
  canvas.height = swap ? width : height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not create a canvas.')
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  if (options.background && options.format === 'jpeg') {
    context.fillStyle = options.background
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  context.save()
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate((rotation * Math.PI) / 180)
  context.scale(options.flipH ? -1 : 1, options.flipV ? -1 : 1)
  context.drawImage(bitmap, -width / 2, -height / 2, width, height)
  context.restore()
  bitmap.close()
  const blob = await canvasToBlob(canvas, mimeForFormat(options.format), options.quality)
  return { blob, width: canvas.width, height: canvas.height }
}

export async function cropImage(
  file: File,
  crop: { x: number; y: number; width: number; height: number },
  format: ImageOutputFormat,
  quality = 0.92,
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await loadImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(crop.width))
  canvas.height = Math.max(1, Math.round(crop.height))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not create a canvas.')
  if (format === 'jpeg') {
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    bitmap,
    Math.round(crop.x),
    Math.round(crop.y),
    Math.round(crop.width),
    Math.round(crop.height),
    0,
    0,
    canvas.width,
    canvas.height,
  )
  bitmap.close()
  const blob = await canvasToBlob(canvas, mimeForFormat(format), quality)
  return { blob, width: canvas.width, height: canvas.height }
}

export function guessImageFormat(file: File): ImageOutputFormat {
  const ext = getExtension(file.name)
  if (ext === 'png') return 'png'
  if (ext === 'webp') return 'webp'
  return 'jpeg'
}

export function imageDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read the image preview.'))
    reader.readAsDataURL(blob)
  })
}
