import { read } from 'jsmediatags/dist/jsmediatags.min.js'
import type { ParsedLocalMetadata } from '../types/localTrack'
import { getDefaultLocalMetadata } from '../utils/localTrackDefaults'

function getCoverDataUrl(picture?: { format: string; data: number[] }) {
  if (!picture?.data.length) return null
  let binary = ''
  for (const byte of picture.data) binary += String.fromCharCode(byte)
  return `data:${picture.format || 'image/jpeg'};base64,${btoa(binary)}`
}

export function readAudioMetadata(file: File): Promise<ParsedLocalMetadata> {
  const fallback = getDefaultLocalMetadata(file.name)

  return new Promise((resolve) => {
    read(file, {
      onSuccess: ({ tags }) => {
        const title = tags.title?.trim()
        const artist = tags.artist?.trim()
        const album = tags.album?.trim()
        const cover = getCoverDataUrl(tags.picture)
        const hasMetadata = Boolean(title || artist || album || cover)

        resolve({
          metadata: {
            title: title || fallback.title,
            artist: artist || fallback.artist,
            album: album || fallback.album,
            cover: cover || fallback.cover,
          },
          warning: hasMetadata ? null : 'Metadata tidak ditemukan; memakai nama file dan cover bawaan.',
        })
      },
      onError: (error) => {
        resolve({
          metadata: fallback,
          warning: `Metadata tidak terbaca; memakai nama file dan cover bawaan. ${error.info}`,
        })
      },
    })
  })
}
