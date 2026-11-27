export interface Track {
  id: string
  artistId?: string
  albumId?: string
  title: string
  artist: string
  album: string
  cover: string
  duration: number
  audioUrl: string
  source: 'jamendo' | 'local'
}
