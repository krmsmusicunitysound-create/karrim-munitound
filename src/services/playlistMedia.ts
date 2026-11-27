export async function createPlaylistCover(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Pilih file gambar untuk cover playlist.')

  const imageData = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Cover gambar tidak dapat dibaca.'))
    }
    reader.onerror = () => reject(new Error('Cover gambar tidak dapat dibaca.'))
    reader.readAsDataURL(file)
  })

  const image = new Image()
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('File gambar tidak valid sebagai cover.'))
    image.src = imageData
  })

  const maxDimension = 480
  const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Cover gambar tidak dapat diproses.')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.82)
}
