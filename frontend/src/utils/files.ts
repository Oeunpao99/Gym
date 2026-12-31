const MAX_PHOTO_SIDE = 600

/** Shrinks a photo so it loads quickly, and returns it as a JPEG data URL. */
export function toPhotoDataUrl(source: CanvasImageSource, width: number, height: number): string {
  const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d')!
  // JPEG has no transparency; without this, clear areas turn black.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.85)
}

export async function readPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    return toPhotoDataUrl(bitmap, bitmap.width, bitmap.height)
  } finally {
    bitmap.close()
  }
}
