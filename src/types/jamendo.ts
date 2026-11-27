export interface JamendoArtist {
  id: string
  name: string
  image: string
}

export interface JamendoAlbum {
  id: string
  name: string
  artistId: string
  artistName: string
  cover: string
  releaseDate: string
  trackCount: number
}

export interface JamendoCacheEntry {
  expiresAt: number
  results: unknown[]
}

export interface GenreOption {
  tag: string
  label: string
}

export type JamendoSearchTab = 'tracks' | 'artists' | 'albums'

export type JamendoErrorKind = 'configuration' | 'api' | 'network'
