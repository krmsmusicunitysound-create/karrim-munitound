import type { JamendoAlbum, JamendoArtist } from './jamendo'
import type { Track } from './track'

export type TrackCardLayout = 'card' | 'row'

export interface TrackCardProps {
  track: Track
  onPlay: () => void
  layout?: TrackCardLayout
  playlistId?: string
}

export interface TrackCarouselProps {
  title: string
  tracks: Track[]
  loading: boolean
  error: string | null
  emptyMessage: string
  onPlay: (index: number) => void
}

export interface ArtistCardProps {
  artist: JamendoArtist
}

export interface AlbumCardProps {
  album: JamendoAlbum
}
