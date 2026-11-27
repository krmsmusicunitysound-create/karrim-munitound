import { useEffect, useState } from 'react'

const FALLBACK_COLOR = '#5b3b91'

function useDominantColor(imageUrl: string) {
  const [color, setColor] = useState(FALLBACK_COLOR)

  useEffect(() => {
    let active = true
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 24
        canvas.height = 24
        const context = canvas.getContext('2d')
        if (!context) return
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
        let red = 0
        let green = 0
        let blue = 0
        let samples = 0
        for (let index = 0; index < pixels.length; index += 16) {
          if (pixels[index + 3] < 128) continue
          red += pixels[index]
          green += pixels[index + 1]
          blue += pixels[index + 2]
          samples += 1
        }
        if (!active || samples === 0) return
        setColor(
          `rgb(${Math.round(red / samples)}, ${Math.round(green / samples)}, ${Math.round(blue / samples)})`,
        )
      } catch {
        if (active) setColor(FALLBACK_COLOR)
      }
    }
    image.onerror = () => {
      if (active) setColor(FALLBACK_COLOR)
    }
    image.src = imageUrl

    return () => {
      active = false
      image.onload = null
      image.onerror = null
    }
  }, [imageUrl])

  return color
}

export default useDominantColor
