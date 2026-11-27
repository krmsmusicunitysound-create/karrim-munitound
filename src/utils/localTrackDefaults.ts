import type { LocalTrackMetadata } from '../types/localTrack'

const placeholderSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <defs>
    <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8b5cf6"/>
      <stop offset="1" stop-color="#ec4899"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#cover)"/>
  <circle cx="200" cy="200" r="95" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="2"/>
  <circle cx="200" cy="200" r="56" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="2"/>
  <circle cx="200" cy="200" r="12" fill="#fff" fill-opacity=".72"/>
</svg>
`

export const LOCAL_COVER_PLACEHOLDER = `data:image/svg+xml,${encodeURIComponent(placeholderSvg)}`

export function getDefaultLocalMetadata(fileName: string): LocalTrackMetadata {
  return {
    title: fileName.replace(/\.[^.]+$/, '') || fileName,
    artist: 'Artis tidak diketahui',
    album: 'Album tidak diketahui',
    cover: LOCAL_COVER_PLACEHOLDER,
  }
}
